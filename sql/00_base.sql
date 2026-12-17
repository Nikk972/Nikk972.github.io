-- NEXUS ARENA · tabelle base (classifiche e vittorie)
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
