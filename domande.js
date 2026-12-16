const QUIZ_DATA = [
  {
    category: "Cinema & Serie TV",
    questions: [
      { id: "cin_1", diff: 100, type: "choice", q: "Chi ha diretto la trilogia de Il Signore degli Anelli?", options: ["Steven Spielberg", "Peter Jackson", "George Lucas", "Ridley Scott"], answer: 1 },
      { id: "cin_2", diff: 100, type: "choice", q: "Vero o Falso: Il film 'Avatar' (2009) e stato diretto da James Cameron.", options: ["Vero", "Falso"], answer: 0 },
      { id: "cin_3", diff: 200, type: "choice", q: "Qual e il vero nome di Heisenberg in Breaking Bad?", options: ["Jesse Pinkman", "Saul Goodman", "Walter White", "Hank Schrader", "Gustavo Fring"], answer: 2 },
      { id: "cin_4", diff: 300, type: "choice", q: "In quale anno e uscito il primo film di Matrix?", options: ["1997", "1998", "1999", "2000", "2001", "2003"], answer: 2 },
      { id: "cin_5", diff: 400, type: "open", q: "Quale film detiene il record di 11 Premi Oscar vinti insieme a Ben-Hur e Il Ritorno del Re?", answerText: "Titanic (1997)" },
      { id: "cin_6", diff: 500, type: "choice", q: "Qual e stato il primo lungometraggio d'animazione della storia candidato all'Oscar come Miglior Film?", options: ["Biancaneve e i sette nani", "La Bella e la Bestia (1991)", "Il Re Leone", "Toy Story 3", "Up", "Shrek"], answer: 1 }
    ]
  },
  {
    category: "Videogiochi",
    questions: [
      { id: "vid_1", diff: 100, type: "choice", q: "Come si chiama il protagonista della saga di The Legend of Zelda?", options: ["Zelda", "Ganon", "Link", "Epona"], answer: 2 },
      { id: "vid_2", diff: 100, type: "choice", q: "Vero o Falso: Mario e apparso per la prima volta nel gioco 'Donkey Kong' del 1981.", options: ["Vero", "Falso"], answer: 0 },
      { id: "vid_3", diff: 200, type: "choice", q: "Quale studio ha sviluppato The Witcher 3: Wild Hunt?", options: ["Ubisoft", "CD Projekt Red", "Bethesda", "BioWare", "FromSoftware"], answer: 1 },
      { id: "vid_4", diff: 300, type: "choice", q: "In quale citta e ambientato Grand Theft Auto: Vice City?", options: ["Liberty City", "Los Santos", "Vice City", "San Fierro", "Las Venturas", "Carcer City"], answer: 2 },
      { id: "vid_5", diff: 400, type: "open", q: "Qual e il videogioco piu venduto di tutti i tempi con oltre 300 milioni di copie?", answerText: "Minecraft" },
      { id: "vid_6", diff: 500, type: "choice", q: "In Dark Souls, come si chiama il cavaliere celebre per il gesto 'Praise the Sun'?", options: ["Artorias", "Solaire di Astora", "Siegmeyer", "Ornstein", "Lautrec", "Andre"], answer: 1 }
    ]
  },
  {
    category: "Storia & Geografia",
    questions: [
      { id: "sto_1", diff: 100, type: "choice", q: "Qual e la capitale dell'Australia?", options: ["Sydney", "Melbourne", "Canberra", "Perth"], answer: 2 },
      { id: "sto_2", diff: 100, type: "choice", q: "Vero o Falso: Il Nilo sfocia nel Mar Rosso.", options: ["Vero", "Falso"], answer: 1 },
      { id: "sto_3", diff: 200, type: "choice", q: "In che anno e caduto il Muro di Berlino?", options: ["1985", "1987", "1989", "1991", "1993"], answer: 2 },
      { id: "sto_4", diff: 300, type: "choice", q: "Quale fiume attraversa il maggior numero di Paesi al mondo?", options: ["Nilo", "Rio delle Amazzoni", "Danubio", "Reno", "Mekong", "Volga"], answer: 2 },
      { id: "sto_5", diff: 400, type: "open", q: "Quale imperatore romano fece costruire il Vallo che segna il confine in Britannia?", answerText: "Adriano" },
      { id: "sto_6", diff: 500, type: "choice", q: "Quale tra queste citta si trova su due continenti diversi?", options: ["Il Cairo", "Istanbul", "Baku", "Tbilisi", "Atene", "Nicosia"], answer: 1 }
    ]
  },
  {
    category: "Scienza & Tech",
    questions: [
      { id: "sci_1", diff: 100, type: "choice", q: "Qual e il simbolo chimico dell'Oro?", options: ["Ag", "Au", "Fe", "Or"], answer: 1 },
      { id: "sci_2", diff: 100, type: "choice", q: "Vero o Falso: Il suono viaggia piu velocemente nell'acqua che nell'aria.", options: ["Vero", "Falso"], answer: 0 },
      { id: "sci_3", diff: 200, type: "choice", q: "Quale pianeta del Sistema Solare ha il maggior numero di lune conosciute?", options: ["Giove", "Saturno", "Urano", "Nettuno", "Marte"], answer: 1 },
      { id: "sci_4", diff: 300, type: "choice", q: "Chi ha creato il kernel Linux nel 1991?", options: ["Richard Stallman", "Linus Torvalds", "Ken Thompson", "Dennis Ritchie", "Bill Gates", "Tim Berners-Lee"], answer: 1 },
      { id: "sci_5", diff: 400, type: "open", q: "Quante ossa ci sono approssimativamente nel corpo umano adulto?", answerText: "206 ossa" },
      { id: "sci_6", diff: 500, type: "choice", q: "Quale particella subatomica e stata scoperta al CERN di Ginevra nel 2012?", options: ["Quark Top", "Bosone di Higgs", "Neutrino Tau", "Positrone", "Gluone", "Muone"], answer: 1 }
    ]
  },
  {
    category: "Musica",
    questions: [
      { id: "mus_1", diff: 100, type: "choice", q: "Chi era il frontman dei Queen?", options: ["David Bowie", "Freddie Mercury", "Elton John", "Robert Plant"], answer: 1 },
      { id: "mus_2", diff: 100, type: "choice", q: "Vero o Falso: Una chitarra classica standard ha 6 corde.", options: ["Vero", "Falso"], answer: 0 },
      { id: "mus_3", diff: 200, type: "choice", q: "Quale band ha pubblicato l'album 'The Dark Side of the Moon'?", options: ["Led Zeppelin", "The Beatles", "Pink Floyd", "The Rolling Stones", "The Doors"], answer: 2 },
      { id: "mus_4", diff: 300, type: "choice", q: "In quale citta e nato il movimento Grunge negli anni '90?", options: ["Los Angeles", "Seattle", "Chicago", "Detroit", "Boston", "Austin"], answer: 1 },
      { id: "mus_5", diff: 400, type: "open", q: "Quale artista detiene il record di album piu venduto di tutti i tempi con 'Thriller'?", answerText: "Michael Jackson" },
      { id: "mus_6", diff: 500, type: "choice", q: "Quale celebre chitarrista ha suonato l'assolo nel brano 'Beat It' di Michael Jackson?", options: ["Slash", "Eddie Van Halen", "Brian May", "Jimmy Page", "Eric Clapton", "David Gilmour"], answer: 1 }
    ]
  },
  {
    category: "Cultura Pop & Web",
    questions: [
      { id: "pop_1", diff: 100, type: "choice", q: "Come si chiama il cane protagonista del celebre meme 'Doge'?", options: ["Kabosu", "Cheems", "Hachiko", "Rex"], answer: 0 },
      { id: "pop_2", diff: 100, type: "choice", q: "Vero o Falso: Il primo video caricato su YouTube si intitolava 'Me at the zoo'.", options: ["Vero", "Falso"], answer: 0 },
      { id: "pop_3", diff: 200, type: "choice", q: "Qual e il video piu visualizzato nella storia di YouTube?", options: ["Despacito", "Gangnam Style", "Baby Shark Dance", "Shape of You", "See You Again"], answer: 2 },
      { id: "pop_4", diff: 300, type: "choice", q: "In che anno e stato lanciato il primo iPhone da Steve Jobs?", options: ["2005", "2006", "2007", "2008", "2009", "2010"], answer: 2 },
      { id: "pop_5", diff: 400, type: "open", q: "Qual e la risposta alla 'Domanda fondamentale sulla vita, l'universo e tutto quanto' nella Guida galattica per gli autostoppisti?", answerText: "42" },
      { id: "pop_6", diff: 500, type: "choice", q: "Quale gioco da tavolo classico usa la valuta 'M' e permette di comprare Parco della Vittoria?", options: ["Risiko", "Monopoly", "Cluedo", "Scarabeo", "Hotel", "Taboo"], answer: 1 }
    ]
  }
];