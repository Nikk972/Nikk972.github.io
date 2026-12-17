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
Le classifiche sono solo online e uguali su ogni dispositivo. I giocatori non fanno login: scelgono un nome al primo avvio e basta. Il database è **Supabase**, che è open source e ha un piano gratuito. Si configura una volta sola e solo tu ti registri.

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
