# NEXUS ARENA // TRIVIA

Quiz per browser, pensato per schermo condiviso e telefono. Si gioca qui: https://nikk972.github.io

## Modalità
- **Singolo**: difficoltà crescente, combo (x1.5 da 3 risposte di fila, x2 da 5), bonus rapidità, power-up 50/50 e +10s.
- **Torneo**: tabellone da 2, 4 o 8 giocatori, con morte improvvisa in caso di pareggio.
- **Jeopardy**: da 2 a 6 argomenti scelti tra 12, oppure combinazioni consigliate; 2 Daily Double per partita.
- **Music Challenge**: 6 generi (rap italiano, trap, hip hop USA, pop internazionale, pop italiano, underground & indie), sfida mista, modalità Classica o Survival (3 vite), anteprime audio da Apple Music.

## File
- `index.html`, `style.css`, `game.js`: interfaccia e motore.
- `domande.js`: 180 domande in 12 categorie + combinazioni Jeopardy (`JEOPARDY_PRESETS`).
- `musica.js`: 120 domande della Music Challenge.

## Aggiungere domande
Scrivi la risposta giusta per prima: il gioco mescola le risposte a ogni partita.

```js
{ id: "cin16", diff: 300, q: "Testo della domanda?", options: ["Giusta", "Sbagliata 1", "Sbagliata 2", "Sbagliata 3"], img: "Titolo pagina Wikipedia inglese" }
```

- `img`: foto libera presa da Wikipedia / Wikimedia Commons.
- `image`: una tua immagine, ad esempio `"img/foto.jpg"`.
- `audio` (solo musica): `"Artista Titolo"` per l'anteprima di 30 secondi.

Dalla console del browser, `nexusCheckImages()` elenca le domande rimaste senza foto.# Jeopardy quiz

Here's the code ;)
