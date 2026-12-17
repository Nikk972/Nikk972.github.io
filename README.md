# NEXUS ARENA // TRIVIA

Quiz per browser, pensato per telefono e per schermo condiviso. Si gioca su https://nikk972.github.io

## Modalità
- **Singolo**: Classica (difficoltà che sale da 100 a 500), Survival (3 vite) o Blitz (60 secondi), con combo, bonus rapidità e power-up 50/50 e +10s.
- **Torneo**: tabellone da 2, 4 o 8 giocatori, con morte improvvisa in caso di pareggio.
- **Jeopardy**: da 2 a 6 argomenti su 13, oppure una combinazione consigliata, con 2 Daily Double.
- **Music Challenge**: 6 generi (rap italiano, trap, hip hop USA, pop internazionale, pop italiano, underground), da soli o mischiati, con anteprime audio da 30 secondi.
- **Sfida RT**: 1 contro 1 online. Inviti un amico per nome o #tag, giocate le stesse domande nello stesso momento e una barra mostra i suoi progressi in tempo reale.

## File
| File | Contenuto |
|---|---|
| `index.html`, `style.css`, `game.js` | interfaccia e motore di gioco |
| `domande.js` | 780 domande, 60 per ognuna delle 13 categorie, più le combinazioni Jeopardy |
| `musica.js` | 360 domande musicali, 60 per genere |
| `sfida.js` | Sfida RT: inviti, partita in tempo reale, risultato |
| `online.js` | indirizzo e chiave pubblica di Supabase per le classifiche online |

## Classifica online (Supabase, gratis e open source)
Le classifiche sono solo online e uguali su ogni dispositivo. Niente account né email: al primo avvio ogni giocatore sceglie un nome e una parola segreta. Con la stessa coppia ritrova il suo profilo su qualsiasi dispositivo. Il database è **Supabase**, che è open source e ha un piano gratuito. Si configura una volta sola e solo tu ti registri.

1. Vai su https://supabase.com, registrati (anche con GitHub) e crea un **New project** (piano Free, regione Europa).
2. Nel menu a sinistra apri **SQL Editor**, incolla tutto il codice qui sotto e premi **Run**:

```sql
-- Classifiche per modalità: un record per dispositivo e modalità
create table public.scores (
  player_id text not null check (player_id ~ '^p[a-z0-9]{6,40}$'),
  mode text not null check (mode ~ '^(single|music)_(classic|survival|blitz)$'),
  name text not null check (char_length(name) between 1 and 20),
  score integer not null check (score between 1 and 200000),
  updated_at timestamptz not null default now(),
  primary key (player_id, mode)
);
-- Vittorie di Torneo e Jeopardy
create table public.wins (
  name text primary key check (char_length(name) between 1 and 20),
  wins integer not null default 0 check (wins >= 0),
  updated_at timestamptz not null default now()
);

alter table public.scores enable row level security;
alter table public.wins enable row level security;
create policy "classifiche leggibili da tutti" on public.scores for select to anon using (true);
create policy "vittorie leggibili da tutti" on public.wins for select to anon using (true);
grant select on public.scores, public.wins to anon;

-- Scrittura solo tramite queste due funzioni: il record non può mai scendere
create or replace function public.submit_score(p_player text, p_mode text, p_name text, p_score integer)
returns integer language plpgsql security definer set search_path = public as $$
declare v_best integer;
begin
  insert into public.scores (player_id, mode, name, score)
  values (p_player, p_mode, left(btrim(p_name), 20), p_score)
  on conflict (player_id, mode) do update
    set score = greatest(public.scores.score, excluded.score),
        name = excluded.name,
        updated_at = now()
  returning score into v_best;
  return v_best;
end; $$;

create or replace function public.add_win(p_name text)
returns integer language plpgsql security definer set search_path = public as $$
declare v integer;
begin
  insert into public.wins (name, wins) values (left(btrim(p_name), 20), 1)
  on conflict (name) do update set wins = public.wins.wins + 1, updated_at = now()
  returning wins into v;
  return v;
end; $$;

revoke all on function public.submit_score(text, text, text, integer) from public;
revoke all on function public.add_win(text) from public;
grant execute on function public.submit_score(text, text, text, integer) to anon;
grant execute on function public.add_win(text) to anon;
```

2b. **Profili con parola segreta** (stesso giocatore su telefono e PC). In **SQL Editor** apri una **New query**, incolla questo e premi **Run**. Se hai già lanciato lo script sopra, ti basta questo:

```sql
-- Nome + parola segreta: stessa coppia su un altro dispositivo = stesso giocatore
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.players (
  player_id text primary key check (player_id ~ '^p[a-z0-9]{6,40}$'),
  name text not null check (char_length(name) between 1 and 20),
  secret_hash text not null,
  created_at timestamptz not null default now()
);
create unique index if not exists players_name_lower on public.players (lower(name));
alter table public.players enable row level security;   -- nessuna policy: tabella invisibile da fuori
revoke all on public.players from anon, authenticated;

create or replace function public.claim_name(p_name text, p_secret text, p_player text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare v_name text := left(btrim(coalesce(p_name, '')), 20); r public.players;
begin
  if char_length(v_name) < 1 then raise exception 'NAME_INVALID'; end if;
  if p_secret is null or char_length(p_secret) not between 4 and 64 then raise exception 'SECRET_INVALID'; end if;
  select * into r from public.players where lower(name) = lower(v_name);
  if found then
    if r.secret_hash = crypt(p_secret, r.secret_hash) then return r.player_id; end if;
    perform pg_sleep(0.5);
    raise exception 'WRONG_SECRET';
  end if;
  -- nome libero: il dispositivo tiene i suoi record; se ha già un altro profilo ne nasce uno nuovo
  if p_player is null or p_player !~ '^p[a-z0-9]{6,40}$'
     or exists (select 1 from public.players where player_id = p_player) then
    p_player := 'p' || replace(gen_random_uuid()::text, '-', '');
  end if;
  insert into public.players (player_id, name, secret_hash)
  values (p_player, v_name, crypt(p_secret, gen_salt('bf')));
  update public.scores set name = v_name where player_id = p_player;
  return p_player;
end; $$;

create or replace function public.submit_score_v2(p_name text, p_secret text, p_mode text, p_score integer)
returns integer language plpgsql security definer set search_path = public, extensions as $$
declare r public.players; v_best integer;
begin
  select * into r from public.players where lower(name) = lower(btrim(coalesce(p_name, '')));
  if not found or r.secret_hash <> crypt(coalesce(p_secret, ''), r.secret_hash) then
    perform pg_sleep(0.5);
    raise exception 'WRONG_SECRET';
  end if;
  insert into public.scores (player_id, mode, name, score)
  values (r.player_id, p_mode, r.name, p_score)
  on conflict (player_id, mode) do update
    set score = greatest(public.scores.score, excluded.score),
        name = excluded.name,
        updated_at = now()
  returning score into v_best;
  update public.scores set name = r.name where player_id = r.player_id and name <> r.name;
  return v_best;
end; $$;

revoke all on function public.claim_name(text, text, text) from public;
revoke all on function public.submit_score_v2(text, text, text, integer) from public;
grant execute on function public.claim_name(text, text, text) to anon;
grant execute on function public.submit_score_v2(text, text, text, integer) to anon;

-- la vecchia funzione senza parola segreta non serve più
drop function if exists public.submit_score(text, text, text, integer);

-- aggiorna subito le API di Supabase
notify pgrst, 'reload schema';
```

2c. **Sfida RT e statistiche giocatori** (inviti per nome o #tag, partite, ore di gioco, argomenti). Dopo il 2b, apri un'altra **New query**, incolla e premi **Run**:

```sql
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
```

3. Apri **Project Settings → API** (o il pulsante **Connect**) e copia:
   - **Project URL**, tipo `https://abcdefgh.supabase.co`
   - la chiave pubblica: **anon public**, oppure la nuova **publishable** (`sb_publishable_...`). Non usare mai la chiave `service_role` o `secret`.
4. Incollali in `online.js` e carica il file su GitHub:

```js
const ONLINE_CONFIG = {
  supabaseUrl: "https://abcdefgh.supabase.co",
  supabaseAnonKey: "la-tua-chiave-pubblica"
};
```

Da quel momento ogni partita in Singolo e Music Challenge invia il punteggio, ogni vittoria a Torneo o Jeopardy finisce nelle Vittorie, e la pagina **Classifiche** mostra il podio con la premiazione animata.

Come funziona: ogni dispositivo ha un codice anonimo creato in automatico e online tiene il suo record migliore per modalità. La chiave pubblica permette solo di leggere e di usare le due funzioni, che accettano solo valori validi e non abbassano mai un record. Senza login qualcuno molto esperto potrebbe comunque inviare un punteggio inventato: tra amici va bene, e da **Table Editor** puoi cancellare le righe sospette. Nota: sul piano gratuito Supabase mette in pausa i progetti inattivi per una settimana; si riattivano dalla dashboard con un clic.

## Aggiungere domande
Scrivi la risposta giusta per prima: il gioco mescola le risposte a ogni partita e non mette mai la giusta nella stessa posizione due volte di fila.

```js
{ id: "cin61", diff: 300, q: "Testo della domanda?", options: ["Giusta", "Sbagliata 1", "Sbagliata 2", "Sbagliata 3"], img: "Titolo pagina Wikipedia inglese" }
```

- `diff`: 100 facile → 500 difficile. Tieni lo stesso numero di domande per fascia, così il Jeopardy resta bilanciato.
- `img`: foto libera da Wikipedia / Wikimedia Commons. Deve mostrare l'argomento della domanda, **mai la risposta o un indizio**.
- `image`: una tua immagine, ad esempio `"img/foto.jpg"`.
- `audio` (solo `musica.js`): `["Artista", "Titolo"]` per l'anteprima di 30 secondi (Apple Music, con Deezer come riserva). Non usare un brano il cui titolo è la risposta.

Dalla console del browser, `nexusCheckImages()` elenca le domande rimaste senza foto.
