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
| `sql/` | script del database da lanciare su Supabase |
| `tools/` | controllo doppioni e anomalie, creazione dei lotti |
| `domande_nuove/` | archivio delle domande aggiunte a lotti |
| `copertine.js` | copertine disegnate delle modalità |
| `banca.js` | domande da Supabase, filtri, domande già viste |
| `online.js` | indirizzo e chiave pubblica di Supabase per le classifiche online |

## Database Supabase (gratis e open source)

Le domande, i profili e le classifiche stanno su **Supabase**. Il sito resta tutto su GitHub Pages: il browser parla direttamente con Supabase usando la chiave pubblica in `online.js`. Se Supabase non risponde, il gioco usa le domande di `domande.js` e `musica.js`.

Gli script sono nella cartella `sql/` e vanno lanciati **in ordine**, una volta sola ciascuno, da Supabase → **SQL Editor** → **New query** → incolla → **Run**. Si possono rilanciare: non cancellano dati.

| File | Cosa fa |
|---|---|
| `00_base.sql` | classifiche e vittorie (il primo script) |
| `01_password.sql` | profili con username e password |
| `02_sfida.sql` | Sfida RT, #tag, statistiche giocatori |
| `03_step1_upgrade.sql` | banca domande online, domande già viste per giocatore, filtri difficoltà, spiegazioni, segnalazioni, classifica della settimana, serie migliore, password con hash |
| `04_import_domande.sql` | carica le domande di `domande.js` e `musica.js` (generato da `tools/esporta_sql.py`) |
| `06_sfida_domande_nuove.sql` | Sfida RT: domande mai viste da nessuno dei due giocatori |
| `lotti/lotto-001.sql` … | i lotti di domande nuove |

Chiavi: in `online.js` va solo il **Project URL** e la chiave **anon / publishable**. La chiave `service_role` / `secret` non va mai nel sito né su GitHub.

Il piano gratuito mette in pausa il progetto dopo circa una settimana senza visite: si riattiva da Supabase con **Restore**, i dati restano.

### Segnalazioni
I giocatori segnalano gli errori dal tasto **Segnala errore** dopo ogni risposta. Le trovi in Supabase → **Table Editor** → vista `reports_da_controllare` (domanda, risposta giusta, motivo, nota). Le domande con 3 o più segnalazioni hanno `needs_review = true`. Per togliere una domanda dal gioco senza cancellarla: `active = false`.

## Controllo delle domande (doppioni e anomalie)

Serve **Python 3** (da python.org, nessun pacchetto da installare). Dalla cartella del progetto:

```
python tools/controlla_domande.py
```

Controlla domande.js e musica.js (o file JSON) e segnala:
- **errori** (codici E): id ripetuti, risposte vuote o uguali, Vero/Falso scritti male, difficoltà non valida, doppioni esatti;
- **avvisi** (codici A): quasi-doppioni (anche riformulati), stesso fatto chiesto due volte, risposta che compare nella domanda, risposta giusta molto più lunga delle altre, formato.

Le segnalazioni controllate e lasciate così vanno in `tools/eccezioni.txt`, così non ricompaiono. Opzioni: `--json report.json` salva tutto, `--soglia 0.6` è più severo sui quasi-doppioni, `--solo-errori`.

Dopo aver cambiato le domande: `python tools/esporta_sql.py` rigenera `sql/04_import_domande.sql` (rifiuta di farlo se ci sono errori).

## Domande nuove a lotti (senza API, senza chiavi)

Le domande nuove si scrivono a mano a lotti. Ogni lotto ha tre file:
- `domande_nuove/sorgenti/lotto_001.py`: le domande come vengono scritte (categoria, difficoltà 1-3, testo, risposta giusta, 3 sbagliate, spiegazione);
- `domande_nuove/lotto-001.json`: l'archivio, con gli id assegnati;
- `sql/lotti/lotto-001.sql`: da incollare in Supabase → SQL Editor → New query → Run. Si può rilanciare: non crea doppioni.

`python tools/nuovo_lotto.py 001` crea JSON e SQL e prima confronta il lotto con **tutte** le domande esistenti (domande.js, musica.js e i lotti precedenti): se trova doppioni o errori si ferma. Le quote di riferimento per categoria e difficoltà sono in `tools/piano.json`.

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
