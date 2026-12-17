# NEXUS ARENA // TRIVIA

Quiz per browser, pensato per telefono e per schermo condiviso. Si gioca su https://nikk972.github.io

## Modalità
- **Singolo**: Classica (difficoltà che sale da 100 a 500), Survival (3 vite) o Blitz (60 secondi), con combo, bonus rapidità e power-up 50/50 e +10s.
- **Torneo**: tabellone da 2, 4 o 8 giocatori, con morte improvvisa in caso di pareggio.
- **Jeopardy**: da 2 a 6 argomenti su 13, oppure una combinazione consigliata, con 2 Daily Double.
- **Music Challenge**: 6 generi (rap italiano, trap, hip hop USA, pop internazionale, pop italiano, underground), da soli o mischiati, con anteprime audio da 30 secondi.

## File
| File | Contenuto |
|---|---|
| `index.html`, `style.css`, `game.js` | interfaccia e motore di gioco |
| `domande.js` | 780 domande, 60 per ognuna delle 13 categorie, più le combinazioni Jeopardy |
| `musica.js` | 360 domande musicali, 60 per genere |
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
