-- NEXUS ARENA · profili con username e password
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
