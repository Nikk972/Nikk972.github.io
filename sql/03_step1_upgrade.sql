-- =====================================================================
-- NEXUS ARENA · STEP 1: banca domande su Supabase, domande viste,
-- filtri, spiegazioni, segnalazioni, classifica settimanale e serie.
-- Non cancella niente: giocatori, punteggi, vittorie e sfide restano.
-- Si può rilanciare senza problemi.
-- Ordine: password (01) -> sfida (02) -> questo (03) -> import domande (04)
-- =====================================================================

do $$
begin
  if to_regclass('public.players') is null or to_regclass('public.matches') is null then
    raise exception 'Prima lancia gli script della password e della Sfida RT (01 e 02)';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. BANCA DOMANDE
-- ---------------------------------------------------------------------
create table if not exists public.questions (
  id text primary key check (id ~ '^[a-z0-9_-]{2,40}$'),
  section text not null default 'quiz' check (section in ('quiz', 'music')),
  category text not null check (char_length(category) between 2 and 40),
  subcategory text check (subcategory is null or char_length(subcategory) <= 60),
  difficulty smallint not null check (difficulty between 1 and 3),       -- 1 facile, 2 media, 3 difficile
  points smallint check (points is null or points in (100, 200, 300, 400, 500)),
  question text not null check (char_length(question) between 10 and 300),
  options text[] not null check (array_length(options, 1) in (2, 4)),
  correct smallint not null,
  explanation text check (explanation is null or char_length(explanation) <= 280),
  img text check (img is null or char_length(img) <= 120),
  audio jsonb check (audio is null or (jsonb_typeof(audio) = 'array' and jsonb_array_length(audio) = 2)),
  active boolean not null default true,
  report_count integer not null default 0,
  needs_review boolean not null default false,
  source text,                                          -- es. 'v1', 'step2-lotto-012'
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint questions_correct_ok check (correct >= 0 and correct < array_length(options, 1)),
  constraint questions_tf_ok check (array_length(options, 1) = 4 or options = array['Vero', 'Falso'])
);
-- niente doppioni esatti (stesso testo senza maiuscole, accenti e punteggiatura)
create or replace function public._norm(t text) returns text
language sql immutable set search_path = public, extensions as $$
  select regexp_replace(lower(translate(coalesce(t, ''),
    'àáâäèéêëìíîïòóôöùúûüçñÀÁÂÄÈÉÊËÌÍÎÏÒÓÔÖÙÚÛÜÇÑ', 'aaaaeeeeiiiioooouuuucnAAAAEEEEIIIIOOOOUUUUCN')), '[^a-z0-9]+', '', 'g')
$$;
create unique index if not exists questions_text_unique on public.questions (section, public._norm(question));
create index if not exists questions_pick_idx on public.questions (section, category, difficulty) where active;
alter table public.questions enable row level security;   -- lettura solo tramite le funzioni qui sotto
revoke all on public.questions from anon, authenticated;

create or replace function public._q_json(q public.questions) returns jsonb
language sql stable as $$
  select jsonb_build_object('id', q.id, 'section', q.section, 'category', q.category, 'subcategory', q.subcategory,
    'difficulty', q.difficulty, 'points', q.points, 'q', q.question, 'options', to_jsonb(q.options),
    'correct', q.correct, 'explanation', q.explanation, 'img', q.img, 'audio', q.audio)
$$;
revoke all on function public._q_json(public.questions) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 2. DOMANDE GIÀ VISTE (per giocatore): niente ripetizioni finché il
--    filtro scelto non è esaurito, poi quel gruppo ricomincia da capo
-- ---------------------------------------------------------------------
create table if not exists public.seen_questions (
  player_id text not null references public.players (player_id) on delete cascade,
  question_id text not null references public.questions (id) on delete cascade,
  seen_at timestamptz not null default now(),
  primary key (player_id, question_id)
);
alter table public.seen_questions enable row level security;
revoke all on public.seen_questions from anon, authenticated;

create or replace function public.mark_seen(p_name text, p_secret text, p_ids text[])
returns integer language plpgsql security definer set search_path = public, extensions as $$
declare me public.players; n integer;
begin
  me := public._auth(p_name, p_secret);
  if coalesce(array_length(p_ids, 1), 0) > 120 then raise exception 'TOO_MANY'; end if;
  insert into public.seen_questions (player_id, question_id)
    select me.player_id, q.id from public.questions q where q.id = any(p_ids)
    on conflict do nothing;
  get diagnostics n = row_count;
  return n;
end; $$;

-- p_plan: [{"section":"quiz","categories":["Sport"],"difficulty":[1,2],"n":10}, ...]
-- categorie o difficoltà vuote = tutte. Senza nome (ospite) niente memoria lato server:
-- il gioco manda in p_exclude le ultime domande viste su quel dispositivo.
create or replace function public.get_questions(p_name text, p_secret text, p_plan jsonb, p_exclude text[] default '{}')
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  me public.players; pid text; e jsonb; n integer; total integer := 0;
  sec text; cats text[]; diffs smallint[]; picked text[]; more text[];
  chosen text[] := '{}'; cycled text[] := '{}'; excl text[] := coalesce(p_exclude, '{}');
begin
  if coalesce(btrim(p_name), '') <> '' then
    me := public._auth(p_name, p_secret);
    pid := me.player_id;
  end if;
  if p_plan is null or jsonb_typeof(p_plan) <> 'array' or jsonb_array_length(p_plan) > 40 then raise exception 'BAD_PLAN'; end if;
  if array_length(excl, 1) > 400 then excl := excl[1:400]; end if;
  for e in select * from jsonb_array_elements(p_plan) loop
    n := least(greatest(coalesce((e ->> 'n')::integer, 0), 0), 60);
    total := total + n;
    if total > 300 then raise exception 'BAD_PLAN'; end if;
    continue when n = 0;
    sec := coalesce(e ->> 'section', 'quiz');
    cats := case when jsonb_typeof(e -> 'categories') = 'array' and jsonb_array_length(e -> 'categories') > 0
                 then array(select jsonb_array_elements_text(e -> 'categories')) end;
    diffs := case when jsonb_typeof(e -> 'difficulty') = 'array' and jsonb_array_length(e -> 'difficulty') > 0
                  then array(select (jsonb_array_elements_text(e -> 'difficulty'))::smallint) end;
    picked := array(
      select q.id from public.questions q
      where q.active and q.section = sec
        and (cats is null or q.category = any(cats)) and (diffs is null or q.difficulty = any(diffs))
        and not (q.id = any(chosen)) and not (q.id = any(excl))
        and (pid is null or not exists (select 1 from public.seen_questions s where s.player_id = pid and s.question_id = q.id))
      order by random() limit n);
    if coalesce(array_length(picked, 1), 0) < n then
      -- domande finite per questo filtro: si completa con quelle viste da più tempo
      more := array(
        select q.id from public.questions q
        left join public.seen_questions s on s.question_id = q.id and s.player_id = pid
        where q.active and q.section = sec
          and (cats is null or q.category = any(cats)) and (diffs is null or q.difficulty = any(diffs))
          and not (q.id = any(chosen)) and not (q.id = any(picked))
        order by (q.id = any(excl)), s.seen_at asc nulls first, random()
        limit n - coalesce(array_length(picked, 1), 0));
      if pid is not null then
        -- e il giro ricomincia: si azzera la memoria di questo gruppo
        delete from public.seen_questions s using public.questions q
          where s.player_id = pid and q.id = s.question_id and q.section = sec
            and (cats is null or q.category = any(cats)) and (diffs is null or q.difficulty = any(diffs));
        cycled := cycled || coalesce(cats, array[sec]);
      end if;
      picked := picked || more;
    end if;
    chosen := chosen || picked;
  end loop;
  return jsonb_build_object(
    'questions', coalesce((select jsonb_agg(public._q_json(q) order by array_position(chosen, q.id))
                           from public.questions q where q.id = any(chosen)), '[]'::jsonb),
    'cycled', to_jsonb(cycled));
end; $$;

-- domande precise (serve all'avversario nella Sfida RT)
create or replace function public.questions_by_ids(p_ids text[])
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(public._q_json(q) order by array_position(p_ids, q.id)), '[]'::jsonb)
  from public.questions q where q.id = any(p_ids[1:60])
$$;

-- quante domande ci sono per sezione, categoria e difficoltà (per i filtri)
create or replace function public.question_counts()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('section', section, 'category', category, 'difficulty', difficulty, 'n', n)), '[]'::jsonb)
  from (select section, category, difficulty, count(*)::integer as n
        from public.questions where active group by 1, 2, 3 order by 1, 2, 3) t
$$;

-- ---------------------------------------------------------------------
-- 3. SEGNALAZIONI ("Segnala errore")
-- ---------------------------------------------------------------------
create table if not exists public.reports (
  id bigint generated always as identity primary key,
  question_id text not null references public.questions (id) on delete cascade,
  player_id text references public.players (player_id) on delete set null,
  reason text not null check (reason in ('risposta_sbagliata', 'domanda_ambigua', 'refuso', 'immagine', 'audio', 'altro')),
  note text check (note is null or char_length(note) <= 300),
  status text not null default 'aperta' check (status in ('aperta', 'corretta', 'respinta')),
  created_at timestamptz not null default now()
);
create unique index if not exists reports_one_per_player on public.reports (question_id, player_id) where player_id is not null;
create index if not exists reports_open_idx on public.reports (status, created_at desc);
alter table public.reports enable row level security;
revoke all on public.reports from anon, authenticated;

create or replace function public.report_question(p_name text, p_secret text, p_question text, p_reason text, p_note text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare me public.players; pid text; guest_today integer;
begin
  if coalesce(btrim(p_name), '') <> '' then
    me := public._auth(p_name, p_secret);
    pid := me.player_id;
  else
    select count(*) into guest_today from public.reports
      where question_id = p_question and player_id is null and created_at > now() - interval '1 day';
    if guest_today >= 3 then return 'già_segnalata'; end if;
  end if;
  if not exists (select 1 from public.questions where id = p_question) then raise exception 'NOT_FOUND'; end if;
  insert into public.reports (question_id, player_id, reason, note)
    values (p_question, pid, p_reason, nullif(left(btrim(coalesce(p_note, '')), 300), ''))
    on conflict do nothing;
  if not found then return 'già_segnalata'; end if;
  update public.questions
    set report_count = report_count + 1, needs_review = (report_count + 1) >= 3, updated_at = now()
    where id = p_question;
  return 'ok';
end; $$;

-- vista comoda per te nel Table Editor: segnalazioni aperte con il testo della domanda
create or replace view public.reports_da_controllare with (security_invoker = true) as
  select r.id, r.created_at, r.reason, r.note, q.id as question_id, q.category, q.question,
         q.options[q.correct + 1] as risposta_giusta, q.report_count, p.name as giocatore
  from public.reports r
  join public.questions q on q.id = r.question_id
  left join public.players p on p.player_id = r.player_id
  where r.status = 'aperta'
  order by q.report_count desc, r.created_at desc;
revoke all on public.reports_da_controllare from anon, authenticated;

-- ---------------------------------------------------------------------
-- 4. CLASSIFICA DELLA SETTIMANA E MIGLIOR SERIE
-- ---------------------------------------------------------------------
alter table public.players add column if not exists best_streak integer not null default 0;

create table if not exists public.score_events (
  id bigint generated always as identity primary key,
  player_id text not null references public.players (player_id) on delete cascade,
  mode text not null check (mode ~ '^(single|music)_(classic|survival|blitz)$'),
  score integer not null check (score between 0 and 200000),
  streak integer not null default 0 check (streak between 0 and 500),
  created_at timestamptz not null default now()
);
create index if not exists score_events_week_idx on public.score_events (mode, created_at desc);
create index if not exists score_events_player_idx on public.score_events (player_id, created_at desc);
alter table public.score_events enable row level security;
revoke all on public.score_events from anon, authenticated;

-- inizio della settimana: lunedì alle 00:00, ora italiana
create or replace function public._week_start() returns timestamptz
language sql stable as $$
  select date_trunc('week', now() at time zone 'Europe/Rome') at time zone 'Europe/Rome'
$$;

create or replace function public.submit_score_v3(p_name text, p_secret text, p_mode text, p_score integer, p_streak integer)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare me public.players; v_best integer; v_week integer; v_streak integer;
begin
  me := public._auth(p_name, p_secret);
  p_streak := greatest(0, least(coalesce(p_streak, 0), 500));
  delete from public.score_events where created_at < now() - interval '400 days';
  insert into public.score_events (player_id, mode, score, streak) values (me.player_id, p_mode, greatest(p_score, 0), p_streak);
  if p_score > 0 then
    insert into public.scores (player_id, mode, name, score)
      values (me.player_id, p_mode, me.name, p_score)
      on conflict (player_id, mode) do update
        set score = greatest(public.scores.score, excluded.score), name = excluded.name, updated_at = now();
  end if;
  update public.players set best_streak = greatest(best_streak, p_streak) where player_id = me.player_id
    returning best_streak into v_streak;
  select coalesce(max(score), 0) into v_best from public.scores where player_id = me.player_id and mode = p_mode;
  select coalesce(max(score), 0) into v_week from public.score_events
    where player_id = me.player_id and mode = p_mode and created_at >= public._week_start();
  return jsonb_build_object('best', v_best, 'week_best', v_week, 'best_streak', v_streak);
end; $$;

create or replace function public.weekly_board(p_mode text, p_limit integer default 50)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by x.score desc, x.at asc), '[]'::jsonb) from (
    select p.player_id as id, p.name, p.tag, max(e.score) as score, min(e.created_at) as at
    from public.score_events e join public.players p on p.player_id = e.player_id
    where e.mode = p_mode and e.created_at >= public._week_start() and e.score > 0
    group by p.player_id, p.name, p.tag
    order by max(e.score) desc, min(e.created_at) asc
    limit least(greatest(coalesce(p_limit, 50), 1), 100)
  ) x
$$;

-- p_scope: 'sempre' oppure 'settimana'
create or replace function public.streak_board(p_scope text, p_limit integer default 50)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by x.score desc), '[]'::jsonb) from (
    select p.player_id as id, p.name, p.tag,
      case when p_scope = 'settimana'
           then (select max(e.streak) from public.score_events e where e.player_id = p.player_id and e.created_at >= public._week_start())
           else p.best_streak end as score
    from public.players p
  ) x where coalesce(x.score, 0) > 0
  limit least(greatest(coalesce(p_limit, 50), 1), 100)
$$;

-- ---------------------------------------------------------------------
-- 5. PASSWORD: il gioco ora manda l'hash SHA-256 invece della password.
--    Gli account vecchi si aggiornano da soli al primo accesso (p_legacy).
-- ---------------------------------------------------------------------
drop function if exists public.claim_name(text, text, text);
create or replace function public.claim_name(p_name text, p_secret text, p_player text, p_legacy text default null)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare v_name text := left(btrim(coalesce(p_name, '')), 20); r public.players;
begin
  if char_length(v_name) < 1 then raise exception 'NAME_INVALID'; end if;
  if p_secret is null or char_length(p_secret) not between 4 and 128 then raise exception 'SECRET_INVALID'; end if;
  select * into r from public.players where lower(name) = lower(v_name);
  if found then
    if r.secret_hash = crypt(p_secret, r.secret_hash) then return r.player_id; end if;
    -- account creato prima dell'hash: si controlla la vecchia password e si passa all'hash
    if p_legacy is not null and r.secret_hash = crypt(p_legacy, r.secret_hash) then
      update public.players set secret_hash = crypt(p_secret, gen_salt('bf')) where player_id = r.player_id;
      return r.player_id;
    end if;
    perform pg_sleep(0.5);
    raise exception 'WRONG_SECRET';
  end if;
  if p_player is null or p_player !~ '^p[a-z0-9]{6,40}$'
     or exists (select 1 from public.players where player_id = p_player) then
    p_player := 'p' || replace(gen_random_uuid()::text, '-', '');
  end if;
  insert into public.players (player_id, name, secret_hash)
    values (p_player, v_name, crypt(p_secret, gen_salt('bf')));
  update public.scores set name = v_name where player_id = p_player;
  return p_player;
end; $$;

-- ---------------------------------------------------------------------
-- 6. SFIDA RT: accetta anche i codici delle nuove domande
-- ---------------------------------------------------------------------
create or replace function public.rt_invite(p_name text, p_secret text, p_target text, p_opts jsonb, p_questions text[])
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare me public.players; them public.players; t text := btrim(coalesce(p_target, '')); m public.matches;
begin
  me := public._auth(p_name, p_secret);
  if t ~ '^#?[0-9]{5}$' then
    select * into them from public.players where tag = replace(t, '#', '')::integer;
  else
    select * into them from public.players where lower(name) = lower(t);
  end if;
  if not found then raise exception 'NOT_FOUND'; end if;
  if them.player_id = me.player_id then raise exception 'SELF'; end if;
  if coalesce(array_length(p_questions, 1), 0) not between 3 and 30
     or exists (select 1 from unnest(p_questions) q where q !~ '^[a-z0-9_-]{2,40}$') then
    raise exception 'BAD_QUESTIONS';
  end if;
  if length(coalesce(p_opts, '{}')::text) > 300 then raise exception 'BAD_OPTS'; end if;
  delete from public.matches where created_at < now() - interval '2 days';
  update public.matches set status = 'cancelled', updated_at = now()
    where host_id = me.player_id and status = 'invited';
  insert into public.matches (host_id, guest_id, opts, questions)
    values (me.player_id, them.player_id, coalesce(p_opts, '{}'), p_questions)
    returning * into m;
  return public._match_json(m, me.player_id);
end; $$;

-- ---------------------------------------------------------------------
-- 7. PERMESSI: il gioco può chiamare solo queste funzioni
-- ---------------------------------------------------------------------
revoke all on function public._norm(text) from anon, authenticated;
revoke all on function public._week_start() from anon, authenticated;
revoke all on function public.mark_seen(text, text, text[]) from public;
revoke all on function public.get_questions(text, text, jsonb, text[]) from public;
revoke all on function public.questions_by_ids(text[]) from public;
revoke all on function public.question_counts() from public;
revoke all on function public.report_question(text, text, text, text, text) from public;
revoke all on function public.submit_score_v3(text, text, text, integer, integer) from public;
revoke all on function public.weekly_board(text, integer) from public;
revoke all on function public.streak_board(text, integer) from public;
revoke all on function public.claim_name(text, text, text, text) from public;
revoke all on function public.rt_invite(text, text, text, jsonb, text[]) from public;
grant execute on function public.mark_seen(text, text, text[]) to anon;
grant execute on function public.get_questions(text, text, jsonb, text[]) to anon;
grant execute on function public.questions_by_ids(text[]) to anon;
grant execute on function public.question_counts() to anon;
grant execute on function public.report_question(text, text, text, text, text) to anon;
grant execute on function public.submit_score_v3(text, text, text, integer, integer) to anon;
grant execute on function public.weekly_board(text, integer) to anon;
grant execute on function public.streak_board(text, integer) to anon;
grant execute on function public.claim_name(text, text, text, text) to anon;
grant execute on function public.rt_invite(text, text, text, jsonb, text[]) to anon;

notify pgrst, 'reload schema';
