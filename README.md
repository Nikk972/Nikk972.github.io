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
| `online.js` | indirizzo del database per la classifica online (facoltativo) |

## Classifica online (senza login per i giocatori)
Il gioco salva sempre le classifiche sul dispositivo. Per una classifica **comune a tutti i dispositivi** serve un database gratuito Firebase. Si configura una volta sola, e solo tu hai bisogno di un account Google.

1. Vai su https://console.firebase.google.com e crea un progetto (Google Analytics non serve).
2. Nel menu a sinistra apri **Build → Realtime Database** e premi **Crea database**. Scegli una località (per esempio Europa) e avvia in **modalità bloccata**.
3. Apri la scheda **Regole**, cancella tutto, incolla queste regole e premi **Pubblica**:

```json
{
  "rules": {
    "scores": {
      "$mode": {
        ".read": true,
        ".indexOn": ["score"],
        "$pid": {
          ".write": "$mode.matches(/^(single|music)_(classic|survival|blitz)$/)",
          ".validate": "newData.hasChildren(['name', 'score', 'ts']) && newData.child('name').isString() && newData.child('name').val().length > 0 && newData.child('name').val().length <= 20 && newData.child('score').isNumber() && newData.child('score').val() > 0 && newData.child('score').val() <= 200000 && newData.child('ts').val() == now && (!data.exists() || newData.child('score').val() >= data.child('score').val())"
        }
      }
    }
  }
}
```

4. Torna alla scheda **Dati**, copia l'indirizzo in alto (finisce con `firebasedatabase.app` oppure `firebaseio.com`).
5. Incollalo in `online.js`:

```js
const ONLINE_CONFIG = {
  databaseURL: "https://IL-TUO-PROGETTO-default-rtdb.europe-west1.firebasedatabase.app"
};
```

6. Carica `online.js` su GitHub. Da quel momento ogni partita in Singolo e Music Challenge manda il punteggio online, e in «Classifiche → Online» tutti vedono la stessa classifica.

Come funziona: ogni dispositivo ha un codice anonimo generato in automatico e tiene online il suo record migliore per modalità, con il nome scelto al primo avvio. Le regole accettano solo punteggi plausibili e non permettono di abbassare un record. Senza login un giocatore molto esperto potrebbe comunque inviare un punteggio falso: per un gioco tra amici va bene, e dalla console Firebase puoi cancellare a mano le voci sospette.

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
