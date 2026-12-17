-- NEXUS ARENA: Sfida RT (inviti per nome o #tag) + statistiche giocatori (partite, ore, argomenti)
-- Da lanciare UNA volta in Supabase > SQL Editor > New query > Run
-- Richiede lo script "password" già lanciato (tabella players).

-- ---------- TAG GIOCATORE (#12345) ----------
create or replace function public._new_tag() returns integer
language plpgsql set search_path = public as $$
declare t integer;
begin
  loop
    t := 10000 + floor(random() * 90000)::integer;
    exit when not exists (select 1 from public.players where tag = t);
  end loop;
  return t;
end; $$;

alter table public.players add column if not exists tag integer;
update public.players set tag = public._new_tag() where tag is null;
alter table public.players alter column tag set default public._new_tag();
alter table public.players alter column tag set not null;
create unique index if not exists players_tag_key on public.players (tag);

-- controllo username + password usato da tutte le funzioni (non chiamabile da fuori)
create or replace function public._auth(p_name text, p_secret text) returns public.players
language plpgsql security definer set search_path = public, extensions as $$
declare r public.players;
begin
  select * into r from public.players where lower(name) = lower(btrim(coalesce(p_name, '')));
  if not found or r.secret_hash <> crypt(coalesce(p_secret, ''), r.secret_hash) then
    perform pg_sleep(0.3);
    raise exception 'WRONG_SECRET';
  end if;
  return r;
end; $$;
revoke all on function public._auth(text, text) from public, anon, authenticated;
revoke all on function public._new_tag() from public, anon, authenticated;

-- ---------- PARTITE IN TEMPO REALE ----------
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  host_id text not null references public.players (player_id) on delete cascade,
  guest_id text not null references public.players (player_id) on delete cascade,
  status text not null default 'invited' check (status in ('invited', 'live', 'done', 'declined', 'cancelled')),
  opts jsonb not null default '{}',
  questions text[] not null,
  host_state jsonb not null default '{}',
  guest_state jsonb not null default '{}',
  host_seen timestamptz not null default now(),
  guest_seen timestamptz,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  updated_at timestamptz not null default now()
);
create index if not exists matches_guest_idx on public.matches (guest_id, status);
create index if not exists matches_host_idx on public.matches (host_id, status);
alter table public.matches enable row level security;   -- nessuna policy: si usa solo tramite le funzioni
revoke all on public.matches from anon, authenticated;

create or replace function public._match_json(m public.matches, me text) returns jsonb
language sql stable set search_path = public as $$
  select jsonb_build_object(
    'id', m.id, 'status', m.status, 'opts', m.opts, 'questions', to_jsonb(m.questions),
    'role', case when m.host_id = me then 'host' else 'guest' end,
    'started_at', m.started_at, 'now', now(),
    'me', case when m.host_id = me then m.host_state else m.guest_state end,
    'opp', jsonb_build_object(
      'name', p.name, 'tag', p.tag,
      'state', case when m.host_id = me then m.guest_state else m.host_state end,
      'idle', extract(epoch from now() - coalesce(case when m.host_id = me then m.guest_seen else m.host_seen end, m.created_at))::integer))
  from public.players p
  where p.player_id = case when m.host_id = me then m.guest_id else m.host_id end
$$;
revoke all on function public._match_json(public.matches, text) from public, anon, authenticated;

-- invia una sfida a un nome o a un #tag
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
     or exists (select 1 from unnest(p_questions) q where q !~ '^[a-z]{2,4}[0-9]{2,3}$') then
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

-- inviti in arrivo + stato della propria sfida (chiamata ogni pochi secondi)
create or replace function public.rt_inbox(p_name text, p_secret text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare me public.players; inc jsonb; act public.matches;
begin
  me := public._auth(p_name, p_secret);
  update public.matches set status = 'cancelled', updated_at = now()
    where status = 'invited' and created_at < now() - interval '3 minutes'
      and (host_id = me.player_id or guest_id = me.player_id);
  update public.matches set host_seen = now() where host_id = me.player_id and status = 'invited';
  select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'name', p.name, 'tag', p.tag, 'opts', m.opts, 'n', array_length(m.questions, 1)) order by m.created_at desc), '[]')
    into inc
    from public.matches m join public.players p on p.player_id = m.host_id
    where m.guest_id = me.player_id and m.status = 'invited'
      and m.host_seen > now() - interval '20 seconds';
  select * into act from public.matches m
    where (m.host_id = me.player_id and m.status in ('invited', 'live', 'declined') and m.updated_at > now() - interval '2 minutes')
       or (m.guest_id = me.player_id and m.status = 'live' and m.updated_at > now() - interval '2 minutes')
    order by m.updated_at desc limit 1;
  return jsonb_build_object('tag', me.tag, 'incoming', inc,
    'active', case when act.id is null then null else public._match_json(act, me.player_id) end);
end; $$;

create or replace function public.rt_respond(p_name text, p_secret text, p_match uuid, p_accept boolean)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare me public.players; m public.matches;
begin
  me := public._auth(p_name, p_secret);
  select * into m from public.matches where id = p_match and guest_id = me.player_id for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if m.status <> 'invited' then raise exception 'EXPIRED'; end if;
  update public.matches
    set status = case when p_accept then 'live' else 'declined' end,
        started_at = case when p_accept then now() + interval '5 seconds' end,
        guest_seen = now(), host_seen = now(), updated_at = now()
    where id = p_match returning * into m;
  return public._match_json(m, me.player_id);
end; $$;

create or replace function public.rt_cancel(p_name text, p_secret text, p_match uuid)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare me public.players;
begin
  me := public._auth(p_name, p_secret);
  update public.matches set status = 'cancelled', updated_at = now()
    where id = p_match and host_id = me.player_id and status = 'invited';
end; $$;

-- durante la partita: invia il proprio stato e riceve quello dell'avversario
create or replace function public.rt_sync(p_name text, p_secret text, p_match uuid, p_state jsonb)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare me public.players; m public.matches; is_host boolean;
begin
  me := public._auth(p_name, p_secret);
  select * into m from public.matches where id = p_match and (host_id = me.player_id or guest_id = me.player_id) for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  is_host := m.host_id = me.player_id;
  if p_state is not null and m.status = 'live' then
    if length(p_state::text) > 400 then raise exception 'BAD_STATE'; end if;
    if is_host then
      update public.matches set host_state = p_state, host_seen = now(), updated_at = now() where id = m.id returning * into m;
    else
      update public.matches set guest_state = p_state, guest_seen = now(), updated_at = now() where id = m.id returning * into m;
    end if;
  elsif is_host then
    update public.matches set host_seen = now() where id = m.id returning * into m;
  else
    update public.matches set guest_seen = now() where id = m.id returning * into m;
  end if;
  if m.status = 'live' and (m.host_state ->> 'done') = 'true' and (m.guest_state ->> 'done') = 'true' then
    update public.matches set status = 'done', updated_at = now() where id = m.id returning * into m;
  end if;
  return public._match_json(m, me.player_id);
end; $$;

-- ---------- STATISTICHE PER ARGOMENTO ----------
create table if not exists public.cat_stats (
  player_id text not null references public.players (player_id) on delete cascade,
  category text not null check (char_length(category) between 1 and 40),
  correct integer not null default 0 check (correct >= 0),
  total integer not null default 0 check (total >= 0),
  updated_at timestamptz not null default now(),
  primary key (player_id, category)
);
alter table public.cat_stats enable row level security;
revoke all on public.cat_stats from anon, authenticated;

-- contatori per giocatore: partite giocate e tempo di gioco
alter table public.players add column if not exists games integer not null default 0;
alter table public.players add column if not exists play_seconds integer not null default 0;

-- a fine partita. p_stats: {"Sport": [giuste, totali], ...}; p_seconds: durata della partita
create or replace function public.add_game_stats(p_name text, p_secret text, p_stats jsonb, p_seconds integer)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare me public.players; k text; v jsonb; c integer; t integer;
begin
  me := public._auth(p_name, p_secret);
  update public.players
    set games = games + 1,
        play_seconds = play_seconds + greatest(0, least(coalesce(p_seconds, 0), 7200))
    where player_id = me.player_id;
  if p_stats is null or jsonb_typeof(p_stats) <> 'object' then return; end if;
  if (select count(*) from jsonb_object_keys(p_stats)) > 20 then raise exception 'BAD_STATS'; end if;
  for k, v in select * from jsonb_each(p_stats) loop
    c := (v ->> 0)::integer; t := (v ->> 1)::integer;
    if t is null or c is null or t < 1 or t > 60 or c < 0 or c > t then continue; end if;
    insert into public.cat_stats (player_id, category, correct, total)
      values (me.player_id, left(k, 40), c, t)
      on conflict (player_id, category) do update
        set correct = public.cat_stats.correct + excluded.correct,
            total = public.cat_stats.total + excluded.total,
            updated_at = now();
  end loop;
end; $$;

-- lettura pubblica: per ogni giocatore partite, tempo e risultati per argomento
create or replace function public.player_board()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by x.games desc), '[]'::jsonb) from (
    select p.name, p.tag, p.games, p.play_seconds as seconds,
      coalesce((select jsonb_object_agg(s.category, jsonb_build_array(s.correct, s.total))
                from public.cat_stats s where s.player_id = p.player_id and s.total > 0), '{}'::jsonb) as cats
    from public.players p
    where p.games > 0
    order by p.games desc
    limit 300
  ) x
$$;

-- permessi: solo queste funzioni sono chiamabili dal gioco
revoke all on function public.rt_invite(text, text, text, jsonb, text[]) from public;
revoke all on function public.rt_inbox(text, text) from public;
revoke all on function public.rt_respond(text, text, uuid, boolean) from public;
revoke all on function public.rt_cancel(text, text, uuid) from public;
revoke all on function public.rt_sync(text, text, uuid, jsonb) from public;
revoke all on function public.add_game_stats(text, text, jsonb, integer) from public;
revoke all on function public.player_board() from public;
grant execute on function public.rt_invite(text, text, text, jsonb, text[]) to anon;
grant execute on function public.rt_inbox(text, text) to anon;
grant execute on function public.rt_respond(text, text, uuid, boolean) to anon;
grant execute on function public.rt_cancel(text, text, uuid) to anon;
grant execute on function public.rt_sync(text, text, uuid, jsonb) to anon;
grant execute on function public.add_game_stats(text, text, jsonb, integer) to anon;
grant execute on function public.player_board() to anon;

-- il proprio #tag (per mostrarlo nel gioco)
create or replace function public.my_tag(p_name text, p_secret text)
returns integer language plpgsql security definer set search_path = public, extensions as $$
begin
  return (public._auth(p_name, p_secret)).tag;
end; $$;
revoke all on function public.my_tag(text, text) from public;
grant execute on function public.my_tag(text, text) to anon;

notify pgrst, 'reload schema';
