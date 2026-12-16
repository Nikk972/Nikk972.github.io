/*
  NEXUS ARENA - BANCA DOMANDE
  ---------------------------------------------------------------
  Formato di ogni domanda:
    id      : codice unico (non cambiarlo dopo averlo pubblicato)
    diff    : 100 / 200 / 300 / 400 / 500 (difficolta e valore in Jeopardy)
    q       : testo della domanda
    options : risposte. Scrivi la GIUSTA PER PRIMA: il gioco le mescola da solo
              a ogni partita. Per Vero/Falso usa ["Vero","Falso"] e indica answer.
    answer  : (facoltativo) indice della risposta giusta, di default 0
    img     : (facoltativo) titolo di una pagina di Wikipedia inglese:
              il gioco ne scarica la foto libera da Wikimedia Commons
    image   : (facoltativo) percorso di una tua foto, es. "img/castello.jpg"
              (ha la precedenza su img)

  Per Jeopardy servono almeno una domanda per ogni fascia 100-500
  in ogni categoria (qui 3 per fascia, 15 per categoria).

  Le combinazioni consigliate per Jeopardy sono in JEOPARDY_PRESETS, in fondo.
*/
const QUIZ_DATA = [
  {
    category: "Cinema & Serie TV",
    questions: [
      { id: "cin01", diff: 100, q: "Chi ha diretto la trilogia de Il Signore degli Anelli?", options: ["Peter Jackson", "Steven Spielberg", "George Lucas", "Ridley Scott"], img: "Hobbiton Movie Set" },
      { id: "cin02", diff: 100, q: "Vero o falso: il film Avatar (2009) è stato diretto da James Cameron.", options: ["Vero", "Falso"], answer: 0, img: "Motion capture" },
      { id: "cin03", diff: 100, q: "In quale città è ambientata la serie Friends?", options: ["New York", "Los Angeles", "Chicago", "Boston"], img: "Coffeehouse" },
      { id: "cin04", diff: 200, q: "Qual è il vero nome di Heisenberg in Breaking Bad?", options: ["Walter White", "Jesse Pinkman", "Saul Goodman", "Hank Schrader"], img: "Albuquerque, New Mexico" },
      { id: "cin05", diff: 200, q: "In quale saga si dice «Che la Forza sia con te»?", options: ["Star Wars", "Star Trek", "Dune", "Interstellar"], img: "Milky Way" },
      { id: "cin06", diff: 200, q: "Quale studio d'animazione ha prodotto La città incantata?", options: ["Studio Ghibli", "Pixar", "DreamWorks", "Toei Animation"], img: "Ghibli Museum" },
      { id: "cin07", diff: 300, q: "In che anno è uscito il primo film di Matrix?", options: ["1999", "1997", "2001", "2003"], img: "Source code" },
      { id: "cin08", diff: 300, q: "Quale serie è ambientata nella cittadina immaginaria di Hawkins, Indiana?", options: ["Stranger Things", "Dark", "Twin Peaks", "The OA"], img: "Indiana" },
      { id: "cin09", diff: 300, q: "Quale film di Christopher Nolan racconta la nascita della bomba atomica?", options: ["Oppenheimer", "Interstellar", "Tenet", "Dunkirk"], img: "Los Alamos National Laboratory" },
      { id: "cin10", diff: 400, q: "Quale film condivide con Ben-Hur e Il ritorno del re il record di 11 Oscar?", options: ["Titanic", "Avatar", "Forrest Gump", "Il padrino"], img: "Dolby Theatre" },
      { id: "cin11", diff: 400, q: "Quale regista ha vinto l'Oscar con La grande bellezza?", options: ["Paolo Sorrentino", "Gabriele Salvatores", "Giuseppe Tornatore", "Roberto Benigni"], img: "Colosseum" },
      { id: "cin12", diff: 400, q: "Nel Trono di Spade, su quale continente si trova Approdo del Re?", options: ["Westeros", "Essos", "Valyria", "Sothoryos"], img: "Dubrovnik" },
      { id: "cin13", diff: 500, q: "Qual è stato il primo film d'animazione candidato all'Oscar come miglior film?", options: ["La Bella e la Bestia (1991)", "Biancaneve e i sette nani", "Il Re Leone", "Toy Story"], img: "Traditional animation" },
      { id: "cin14", diff: 500, q: "Quale film vinse il primo Oscar come miglior film della storia?", options: ["Ali (Wings)", "Via col vento", "Il cantante di jazz", "Metropolis"], img: "Biplane" },
      { id: "cin15", diff: 500, q: "Qual è il primo film non in lingua inglese ad aver vinto l'Oscar come miglior film?", options: ["Parasite", "Old Boy", "Burning", "Train to Busan"], img: "Seoul" }
    ]
  },
  {
    category: "Videogiochi",
    questions: [
      { id: "vid01", diff: 100, q: "Come si chiama il protagonista della saga The Legend of Zelda?", options: ["Link", "Zelda", "Ganon", "Epona"], img: "Kyoto" },
      { id: "vid02", diff: 100, q: "Vero o falso: Mario è apparso per la prima volta in Donkey Kong (1981).", options: ["Vero", "Falso"], answer: 0, img: "Arcade cabinet" },
      { id: "vid03", diff: 100, q: "In Minecraft, quale blocco serve per costruire il portale del Nether?", options: ["Ossidiana", "Diamante", "Pietrarossa", "Smeraldo"], img: "Volcano" },
      { id: "vid04", diff: 200, q: "Quale studio ha sviluppato The Witcher 3: Wild Hunt?", options: ["CD Projekt Red", "Ubisoft", "Bethesda", "BioWare"], img: "Warsaw" },
      { id: "vid05", diff: 200, q: "Come si chiama la console ibrida lanciata da Nintendo nel 2017?", options: ["Nintendo Switch", "Wii U", "Nintendo 3DS", "Game Boy Advance"], img: "Handheld game console" },
      { id: "vid06", diff: 200, q: "In quale gioco compare il celebre mostro esplosivo chiamato Creeper?", options: ["Minecraft", "Terraria", "Roblox", "Fortnite"], img: "Pixel art" },
      { id: "vid07", diff: 300, q: "In quale città immaginaria è ambientato GTA V?", options: ["Los Santos", "Liberty City", "Vice City", "San Fierro"], img: "Los Angeles" },
      { id: "vid08", diff: 300, q: "In che anno è uscita in Giappone la prima PlayStation?", options: ["1994", "1992", "1996", "1998"], img: "Akihabara" },
      { id: "vid09", diff: 300, q: "In Tetris, da quanti quadratini è formato ogni pezzo?", options: ["4", "3", "5", "6"], img: "Saint Basil's Cathedral" },
      { id: "vid10", diff: 400, q: "Qual è il videogioco più venduto di tutti i tempi?", options: ["Minecraft", "GTA V", "Tetris", "Wii Sports"], img: "Video game" },
      { id: "vid11", diff: 400, q: "Chi ha creato Super Mario e The Legend of Zelda?", options: ["Shigeru Miyamoto", "Hideo Kojima", "Satoru Iwata", "Hironobu Sakaguchi"], img: "Nintendo Entertainment System" },
      { id: "vid12", diff: 400, q: "Quale gioco arcade del 1972 fu il primo grande successo commerciale?", options: ["Pong", "Space Invaders", "Pac-Man", "Asteroids"], img: "Table tennis" },
      { id: "vid13", diff: 500, q: "In Dark Souls, quale cavaliere è famoso per il gesto «Praise the Sun»?", options: ["Solaire di Astora", "Artorias", "Siegmeyer", "Ornstein"], img: "Sun" },
      { id: "vid14", diff: 500, q: "Quale studio ha sviluppato Elden Ring?", options: ["FromSoftware", "Bandai Namco", "Capcom", "Square Enix"], img: "Castle" },
      { id: "vid15", diff: 500, q: "Con quale nome uscì Pac-Man in Giappone nel 1980?", options: ["Puck-Man", "Paku-Man", "Pac-Kun", "Munch-Man"], img: "Pizza" }
    ]
  },
  {
    category: "Storia & Geografia",
    questions: [
      { id: "sto01", diff: 100, q: "Qual è la capitale dell'Australia?", options: ["Canberra", "Sydney", "Melbourne", "Perth"], img: "Sydney Opera House" },
      { id: "sto02", diff: 100, q: "Vero o falso: il Nilo sfocia nel Mar Rosso.", options: ["Vero", "Falso"], answer: 1, img: "Nile" },
      { id: "sto03", diff: 100, q: "Qual è l'oceano più grande del mondo?", options: ["Pacifico", "Atlantico", "Indiano", "Artico"], img: "Ocean" },
      { id: "sto04", diff: 200, q: "In che anno è caduto il Muro di Berlino?", options: ["1989", "1987", "1991", "1985"], img: "Berlin Wall" },
      { id: "sto05", diff: 200, q: "In che anno Cristoforo Colombo arrivò in America?", options: ["1492", "1488", "1498", "1504"], img: "Caravel" },
      { id: "sto06", diff: 200, q: "Qual è il Paese più grande del mondo per superficie?", options: ["Russia", "Canada", "Cina", "Stati Uniti"], img: "Globe" },
      { id: "sto07", diff: 300, q: "Quale fiume attraversa il maggior numero di Paesi?", options: ["Danubio", "Nilo", "Reno", "Rio delle Amazzoni"], img: "Iron Gates" },
      { id: "sto08", diff: 300, q: "In quale città fu firmata la Dichiarazione d'indipendenza americana?", options: ["Filadelfia", "Boston", "New York", "Washington"], img: "Liberty Bell" },
      { id: "sto09", diff: 300, q: "In quale catena montuosa si trova l'Everest?", options: ["Himalaya", "Ande", "Karakorum", "Alpi"], img: "Mount Everest" },
      { id: "sto10", diff: 400, q: "Quale imperatore romano fece costruire il Vallo in Britannia che porta il suo nome?", options: ["Adriano", "Traiano", "Augusto", "Claudio"], img: "Hadrian's Wall" },
      { id: "sto11", diff: 400, q: "Quale città fu sepolta con Ercolano dall'eruzione del Vesuvio del 79 d.C.?", options: ["Pompei", "Ostia", "Paestum", "Cuma"], img: "Mount Vesuvius" },
      { id: "sto12", diff: 400, q: "Qual è il deserto caldo più grande del mondo?", options: ["Sahara", "Gobi", "Kalahari", "Deserto arabico"], img: "Dune" },
      { id: "sto13", diff: 500, q: "Quale di queste città si trova su due continenti?", options: ["Istanbul", "Il Cairo", "Atene", "Baku"], img: "Bosphorus" },
      { id: "sto14", diff: 500, q: "Chi fu l'ultima sovrana del regno tolemaico d'Egitto?", options: ["Cleopatra VII", "Nefertiti", "Hatshepsut", "Berenice II"], img: "Alexandria" },
      { id: "sto15", diff: 500, q: "Quale Paese, contando i territori d'oltremare, ha più fusi orari?", options: ["Francia", "Russia", "Stati Uniti", "Regno Unito"], img: "Time zone" }
    ]
  },
  {
    category: "Scienza & Tech",
    questions: [
      { id: "sci01", diff: 100, q: "Qual è il simbolo chimico dell'oro?", options: ["Au", "Ag", "Fe", "Or"], img: "Gold" },
      { id: "sci02", diff: 100, q: "Vero o falso: il suono viaggia più veloce nell'acqua che nell'aria.", options: ["Vero", "Falso"], answer: 0, img: "Dolphin" },
      { id: "sci03", diff: 100, q: "Qual è il pianeta più vicino al Sole?", options: ["Mercurio", "Venere", "Marte", "Terra"], img: "Solar System" },
      { id: "sci04", diff: 200, q: "Quale pianeta ha il maggior numero di lune conosciute?", options: ["Saturno", "Giove", "Urano", "Nettuno"], img: "Moon" },
      { id: "sci05", diff: 200, q: "Qual è il gas più abbondante nell'atmosfera terrestre?", options: ["Azoto", "Ossigeno", "Anidride carbonica", "Argon"], img: "Atmosphere of Earth" },
      { id: "sci06", diff: 200, q: "Quante zampe ha un ragno?", options: ["8", "6", "10", "12"], img: "Spider web" },
      { id: "sci07", diff: 300, q: "Chi ha creato il kernel Linux nel 1991?", options: ["Linus Torvalds", "Richard Stallman", "Dennis Ritchie", "Bill Gates"], img: "Data center" },
      { id: "sci08", diff: 300, q: "Qual è l'organo più grande del corpo umano?", options: ["La pelle", "Il fegato", "Il cervello", "I polmoni"], img: "Fingerprint" },
      { id: "sci09", diff: 300, q: "Che cosa misura la scala Richter?", options: ["La magnitudo dei terremoti", "La velocità del vento", "L'acidità di un liquido", "La durezza dei minerali"], img: "Seismometer" },
      { id: "sci10", diff: 400, q: "Quante ossa ha il corpo umano adulto?", options: ["206", "186", "212", "230"], img: "Human skeleton" },
      { id: "sci11", diff: 400, q: "Chi ha formulato le tre leggi della dinamica?", options: ["Isaac Newton", "Galileo Galilei", "Albert Einstein", "Giovanni Keplero"], img: "Apple" },
      { id: "sci12", diff: 400, q: "Qual è, circa, la velocità della luce nel vuoto?", options: ["300.000 km/s", "30.000 km/s", "3.000.000 km/s", "150.000 km/s"], img: "Laser" },
      { id: "sci13", diff: 500, q: "Quale particella è stata scoperta al CERN nel 2012?", options: ["Bosone di Higgs", "Quark top", "Neutrino tau", "Gluone"], img: "Large Hadron Collider" },
      { id: "sci14", diff: 500, q: "Qual è l'unico metallo liquido a temperatura ambiente?", options: ["Mercurio", "Gallio", "Cesio", "Piombo"], img: "Thermometer" },
      { id: "sci15", diff: 500, q: "In che anno fu inviato il primo messaggio su ARPANET, l'antenato di Internet?", options: ["1969", "1975", "1983", "1991"], img: "Mainframe computer" }
    ]
  },
  {
    category: "Musica",
    questions: [
      { id: "mus01", diff: 100, q: "Chi era il frontman dei Queen?", options: ["Freddie Mercury", "David Bowie", "Elton John", "Robert Plant"], img: "Wembley Stadium" },
      { id: "mus02", diff: 100, q: "Vero o falso: una chitarra classica standard ha 6 corde.", options: ["Vero", "Falso"], answer: 0, img: "Classical guitar" },
      { id: "mus03", diff: 100, q: "Quante note ha la scala musicale do-re-mi-fa-sol-la-si?", options: ["7", "5", "8", "12"], img: "Sheet music" },
      { id: "mus04", diff: 200, q: "Quale band ha pubblicato The Dark Side of the Moon?", options: ["Pink Floyd", "Led Zeppelin", "The Beatles", "The Doors"], img: "Prism" },
      { id: "mus05", diff: 200, q: "Da quale città provenivano i Beatles?", options: ["Liverpool", "Londra", "Manchester", "Birmingham"], img: "Abbey Road Studios" },
      { id: "mus06", diff: 200, q: "Quale band italiana ha vinto l'Eurovision nel 2021?", options: ["Måneskin", "Il Volo", "Negramaro", "Modà"], img: "Rotterdam" },
      { id: "mus07", diff: 300, q: "In quale città è nato il movimento grunge?", options: ["Seattle", "Los Angeles", "Chicago", "Detroit"], img: "Space Needle" },
      { id: "mus08", diff: 300, q: "Quale compositore scrisse la Nona Sinfonia quando era ormai sordo?", options: ["Ludwig van Beethoven", "Wolfgang Amadeus Mozart", "Johann Sebastian Bach", "Fryderyk Chopin"], img: "Vienna" },
      { id: "mus09", diff: 300, q: "Quanti tasti ha un pianoforte standard?", options: ["88", "76", "92", "64"], img: "Piano" },
      { id: "mus10", diff: 400, q: "Di chi è Thriller, l'album più venduto di tutti i tempi?", options: ["Michael Jackson", "Prince", "Madonna", "Whitney Houston"], img: "Phonograph record" },
      { id: "mus11", diff: 400, q: "Quale compositore italiano ha scritto Le quattro stagioni?", options: ["Antonio Vivaldi", "Giuseppe Verdi", "Giacomo Puccini", "Gioachino Rossini"], img: "Venice" },
      { id: "mus12", diff: 400, q: "Chi ha composto l'opera La traviata?", options: ["Giuseppe Verdi", "Giacomo Puccini", "Gioachino Rossini", "Gaetano Donizetti"], img: "La Fenice" },
      { id: "mus13", diff: 500, q: "Quale chitarrista ha suonato l'assolo di Beat It di Michael Jackson?", options: ["Eddie Van Halen", "Slash", "Brian May", "Jimmy Page"], img: "Electric guitar" },
      { id: "mus14", diff: 500, q: "Quale band ha pubblicato l'album OK Computer nel 1997?", options: ["Radiohead", "Oasis", "Blur", "Muse"], img: "Oxford" },
      { id: "mus15", diff: 500, q: "In che anno si è tenuto il festival di Woodstock?", options: ["1969", "1967", "1971", "1973"], img: "Bethel, New York" }
    ]
  },
  {
    category: "Cultura Pop & Web",
    questions: [
      { id: "pop01", diff: 100, q: "Come si chiamava la cagnolina protagonista del meme Doge?", options: ["Kabosu", "Cheems", "Hachiko", "Laika"], img: "Shiba Inu" },
      { id: "pop02", diff: 100, q: "Vero o falso: il primo video caricato su YouTube si intitola «Me at the zoo».", options: ["Vero", "Falso"], answer: 0, img: "San Diego Zoo" },
      { id: "pop03", diff: 100, q: "Quale social è famoso per i video verticali brevi e la pagina «Per te»?", options: ["TikTok", "LinkedIn", "Pinterest", "Tumblr"], img: "Smartphone" },
      { id: "pop04", diff: 200, q: "Qual è il video più visto nella storia di YouTube?", options: ["Baby Shark Dance", "Despacito", "Gangnam Style", "Shape of You"], img: "Shark" },
      { id: "pop05", diff: 200, q: "In che anno Steve Jobs ha presentato il primo iPhone?", options: ["2007", "2005", "2008", "2010"], img: "Mobile phone" },
      { id: "pop06", diff: 200, q: "Che cosa significa l'acronimo LOL?", options: ["Laughing Out Loud", "Lots Of Love", "Lack Of Logic", "Look Over Life"], img: "Laughter" },
      { id: "pop07", diff: 300, q: "Nella Guida galattica per gli autostoppisti, qual è la risposta alla domanda fondamentale?", options: ["42", "7", "101", "0"], img: "Galaxy" },
      { id: "pop08", diff: 300, q: "Nel Monopoly italiano classico, qual è la proprietà più costosa?", options: ["Parco della Vittoria", "Viale dei Giardini", "Corso Magellano", "Vicolo Corto"], img: "Board game" },
      { id: "pop09", diff: 300, q: "In che anno è nata Wikipedia?", options: ["2001", "1998", "2004", "2006"], img: "Encyclopedia" },
      { id: "pop10", diff: 400, q: "Chi ha fondato Facebook?", options: ["Mark Zuckerberg", "Jack Dorsey", "Larry Page", "Evan Spiegel"], img: "Harvard University" },
      { id: "pop11", diff: 400, q: "In quale gioco da tavolo compare il Colonnello Mustard?", options: ["Cluedo", "Risiko", "Monopoly", "Trivial Pursuit"], img: "Mansion" },
      { id: "pop12", diff: 400, q: "Chi ha inventato il World Wide Web nel 1989?", options: ["Tim Berners-Lee", "Bill Gates", "Vint Cerf", "Steve Jobs"], img: "CERN" },
      { id: "pop13", diff: 500, q: "Chi propose per primo l'emoticon :-) nel 1982?", options: ["Scott Fahlman", "Ray Tomlinson", "Tim Berners-Lee", "Steve Wozniak"], img: "Carnegie Mellon University" },
      { id: "pop14", diff: 500, q: "Qual è stato il primo dominio .com mai registrato, nel 1985?", options: ["symbolics.com", "apple.com", "ibm.com", "xerox.com"], img: "Personal computer" },
      { id: "pop15", diff: 500, q: "In che anno fu inventato il Cubo di Rubik?", options: ["1974", "1968", "1980", "1985"], img: "Rubik's Cube" }
    ]
  },  {
    category: "Sport",
    questions: [
      { id: "spo01", diff: 100, q: "Quanti giocatori per squadra scendono in campo in una partita di calcio?", options: ["11", "10", "9", "12"], img: "Ball (association football)" },
      { id: "spo02", diff: 100, q: "Vero o falso: le Olimpiadi estive moderne si tengono ogni 4 anni.", options: ["Vero", "Falso"], answer: 0, img: "Olympic flame" },
      { id: "spo03", diff: 100, q: "In quale sport si usano racchetta e volano?", options: ["Badminton", "Squash", "Tennis", "Padel"], img: "Shuttlecock" },
      { id: "spo04", diff: 200, q: "Quanti anelli compongono il simbolo olimpico?", options: ["5", "4", "6", "7"], img: "Olympic flag" },
      { id: "spo05", diff: 200, q: "Quanto dura una partita di calcio regolamentare, senza recuperi?", options: ["90 minuti", "80 minuti", "100 minuti", "120 minuti"], img: "Stopwatch" },
      { id: "spo06", diff: 200, q: "Su quale circuito si corre il Gran Premio d'Italia di Formula 1?", options: ["Monza", "Imola", "Mugello", "Misano"], img: "Racing flags" },
      { id: "spo07", diff: 300, q: "Quante buche ha un percorso da golf standard?", options: ["18", "9", "12", "21"], img: "Golf ball" },
      { id: "spo08", diff: 300, q: "Quale nazionale ha vinto più Mondiali di calcio maschili?", options: ["Brasile", "Germania", "Italia", "Argentina"], img: "Maracanã Stadium" },
      { id: "spo09", diff: 300, q: "In quale sport si assegna la Stanley Cup?", options: ["Hockey su ghiaccio", "Baseball", "Football americano", "Basket"], img: "Ice rink" },
      { id: "spo10", diff: 400, q: "In quale città si sono svolte le prime Olimpiadi moderne, nel 1896?", options: ["Atene", "Parigi", "Londra", "Roma"], img: "Panathenaic Stadium" },
      { id: "spo11", diff: 400, q: "Quanto è lunga una maratona?", options: ["42,195 km", "40 km", "45 km", "38,5 km"], img: "Running" },
      { id: "spo12", diff: 400, q: "Di che colore è la maglia del leader della classifica al Giro d'Italia?", options: ["Rosa", "Gialla", "Verde", "Azzurra"], img: "Road bicycle" },
      { id: "spo13", diff: 500, q: "In che anno l'Italia ha vinto il suo primo Mondiale di calcio?", options: ["1934", "1938", "1950", "1982"], img: "Trophy" },
      { id: "spo14", diff: 500, q: "Nell'NBA, quanti secondi ha una squadra per tentare il tiro?", options: ["24", "30", "20", "35"], img: "Basketball" },
      { id: "spo15", diff: 500, q: "Quale pugile era soprannominato «The Greatest»?", options: ["Muhammad Ali", "Mike Tyson", "Joe Frazier", "Rocky Marciano"], img: "Boxing glove" }
    ]
  },
  {
    category: "Cibo & Cucina",
    questions: [
      { id: "cuc01", diff: 100, q: "Qual è l'ingrediente principale del guacamole?", options: ["Avocado", "Pomodoro", "Peperone", "Lime"], img: "Tortilla chip" },
      { id: "cuc02", diff: 100, q: "Vero o falso: il sushi contiene sempre pesce crudo.", options: ["Vero", "Falso"], answer: 1, img: "Chopsticks" },
      { id: "cuc03", diff: 100, q: "Da quale Paese viene la paella?", options: ["Spagna", "Portogallo", "Messico", "Italia"], img: "Saffron" },
      { id: "cuc04", diff: 200, q: "Quale formaggio si usa nella pizza Margherita?", options: ["Mozzarella", "Parmigiano", "Gorgonzola", "Ricotta"], img: "Naples" },
      { id: "cuc05", diff: 200, q: "Qual è la città d'origine del pesto?", options: ["Genova", "Napoli", "Torino", "Bologna"], img: "Basil" },
      { id: "cuc06", diff: 200, q: "Qual è l'ingrediente base dell'hummus?", options: ["Ceci", "Lenticchie", "Fagioli", "Fave"], img: "Sesame" },
      { id: "cuc07", diff: 300, q: "Qual è la spezia più costosa al mondo?", options: ["Zafferano", "Vaniglia", "Cardamomo", "Pepe nero"], img: "Spice" },
      { id: "cuc08", diff: 300, q: "Di quale vitamina sono ricchi gli agrumi?", options: ["Vitamina C", "Vitamina A", "Vitamina D", "Vitamina K"], img: "Orange (fruit)" },
      { id: "cuc09", diff: 300, q: "Quale di questi formaggi è francese?", options: ["Camembert", "Pecorino", "Feta", "Manchego"], img: "Normandy" },
      { id: "cuc10", diff: 400, q: "Quale formaggio si usa nel tiramisù tradizionale?", options: ["Mascarpone", "Ricotta", "Robiola", "Stracchino"], img: "Coffee" },
      { id: "cuc11", diff: 400, q: "Con quale frutta secca si prepara il marzapane?", options: ["Mandorle", "Nocciole", "Pistacchi", "Noci"], img: "Lübeck" },
      { id: "cuc12", diff: 400, q: "Da quale Paese ha origine il kimchi?", options: ["Corea", "Giappone", "Cina", "Thailandia"], img: "Napa cabbage" },
      { id: "cuc13", diff: 500, q: "Come si chiama la scala che misura la piccantezza dei peperoncini?", options: ["Scoville", "Richter", "Beaufort", "Mohs"], img: "Chili pepper" },
      { id: "cuc14", diff: 500, q: "Da che cosa prende il nome lo Champagne?", options: ["Da una regione francese", "Da un monaco", "Da una città belga", "Da un vitigno"], img: "Vineyard" },
      { id: "cuc15", diff: 500, q: "Qual è il maggior produttore di caffè al mondo?", options: ["Brasile", "Colombia", "Vietnam", "Etiopia"], img: "Coffee bean" }
    ]
  },
  {
    category: "Arte & Letteratura",
    questions: [
      { id: "art01", diff: 100, q: "Chi ha dipinto la Gioconda?", options: ["Leonardo da Vinci", "Michelangelo", "Raffaello", "Caravaggio"], img: "Louvre" },
      { id: "art02", diff: 100, q: "Vero o falso: la Divina Commedia è stata scritta da Dante Alighieri.", options: ["Vero", "Falso"], answer: 0, img: "Florence" },
      { id: "art03", diff: 100, q: "Chi ha scritto Romeo e Giulietta?", options: ["William Shakespeare", "Charles Dickens", "Molière", "Goethe"], img: "Verona" },
      { id: "art04", diff: 200, q: "Chi ha affrescato la volta della Cappella Sistina?", options: ["Michelangelo", "Leonardo da Vinci", "Giotto", "Botticelli"], img: "Vatican City" },
      { id: "art05", diff: 200, q: "Chi ha scritto I promessi sposi?", options: ["Alessandro Manzoni", "Giovanni Verga", "Ugo Foscolo", "Giacomo Leopardi"], img: "Lake Como" },
      { id: "art06", diff: 200, q: "In quale città si trova il Museo del Prado?", options: ["Madrid", "Barcellona", "Lisbona", "Siviglia"], img: "Museo del Prado" },
      { id: "art07", diff: 300, q: "Quale pittore si tagliò parte di un orecchio nel 1888?", options: ["Vincent van Gogh", "Paul Gauguin", "Claude Monet", "Pablo Picasso"], img: "Sunflower" },
      { id: "art08", diff: 300, q: "Chi ha scritto il romanzo 1984?", options: ["George Orwell", "Aldous Huxley", "Ray Bradbury", "H. G. Wells"], img: "Closed-circuit television" },
      { id: "art09", diff: 300, q: "A quale movimento artistico appartiene Salvador Dalí?", options: ["Surrealismo", "Cubismo", "Impressionismo", "Futurismo"], img: "Clock" },
      { id: "art10", diff: 400, q: "Chi ha scolpito il David conservato alla Galleria dell'Accademia di Firenze?", options: ["Michelangelo", "Donatello", "Gian Lorenzo Bernini", "Antonio Canova"], img: "Carrara" },
      { id: "art11", diff: 400, q: "Chi ha scritto Il piccolo principe?", options: ["Antoine de Saint-Exupéry", "Jules Verne", "Victor Hugo", "Albert Camus"], img: "Asteroid" },
      { id: "art12", diff: 400, q: "In quale città è ambientato l'Ulisse di James Joyce?", options: ["Dublino", "Londra", "Parigi", "Trieste"], img: "River Liffey" },
      { id: "art13", diff: 500, q: "Chi ha dipinto La nascita di Venere?", options: ["Sandro Botticelli", "Tiziano", "Raffaello", "Piero della Francesca"], img: "Uffizi" },
      { id: "art14", diff: 500, q: "Quale premio ha vinto Dario Fo nel 1997?", options: ["Nobel per la letteratura", "Premio Strega", "Premio Pulitzer", "Booker Prize"], img: "Stockholm" },
      { id: "art15", diff: 500, q: "Quale poeta ha scritto L'infinito?", options: ["Giacomo Leopardi", "Ugo Foscolo", "Giosuè Carducci", "Giovanni Pascoli"], img: "Recanati" }
    ]
  },
  {
    category: "Natura & Animali",
    questions: [
      { id: "nat01", diff: 100, q: "Qual è l'animale terrestre più veloce?", options: ["Ghepardo", "Leone", "Antilope", "Cavallo"], img: "Savanna" },
      { id: "nat02", diff: 100, q: "Vero o falso: i pipistrelli sono mammiferi.", options: ["Vero", "Falso"], answer: 0, img: "Cave" },
      { id: "nat03", diff: 100, q: "Qual è il mammifero più grande del mondo?", options: ["Balenottera azzurra", "Elefante africano", "Capodoglio", "Orca"], img: "Krill" },
      { id: "nat04", diff: 200, q: "Di che cosa si nutre principalmente il panda gigante?", options: ["Bambù", "Eucalipto", "Pesce", "Frutta"], img: "Sichuan" },
      { id: "nat05", diff: 200, q: "Quanti cuori ha un polpo?", options: ["3", "1", "2", "4"], img: "Coral reef" },
      { id: "nat06", diff: 200, q: "Quale albero produce le ghiande?", options: ["Quercia", "Faggio", "Castagno", "Pino"], img: "Forest" },
      { id: "nat07", diff: 300, q: "Per quale fiore sono famosi i Paesi Bassi?", options: ["Tulipano", "Rosa", "Girasole", "Orchidea"], img: "Windmill" },
      { id: "nat08", diff: 300, q: "Come si chiama il cucciolo del canguro?", options: ["Joey", "Cub", "Kit", "Calf"], img: "Outback" },
      { id: "nat09", diff: 300, q: "Quale di questi uccelli non sa volare?", options: ["Kiwi", "Rondine", "Falco pellegrino", "Gufo"], img: "New Zealand" },
      { id: "nat10", diff: 400, q: "Quale specie comprende gli alberi più alti del mondo?", options: ["Sequoia sempervirens", "Baobab", "Eucalyptus regnans", "Abete rosso"], img: "Redwood National and State Parks" },
      { id: "nat11", diff: 400, q: "Quanto può vivere una tartaruga gigante delle Galápagos?", options: ["Oltre 100 anni", "Circa 30 anni", "Circa 50 anni", "Circa 15 anni"], img: "Galápagos Islands" },
      { id: "nat12", diff: 400, q: "Quale animale è il simbolo del WWF?", options: ["Panda gigante", "Tigre", "Elefante", "Gorilla"], img: "Nature reserve" },
      { id: "nat13", diff: 500, q: "Qual è l'unico mammifero capace di volare davvero, non solo planare?", options: ["Pipistrello", "Scoiattolo volante", "Colugo", "Petauro dello zucchero"], img: "Night sky" },
      { id: "nat14", diff: 500, q: "Quale animale ha impronte digitali quasi identiche a quelle umane?", options: ["Koala", "Scimpanzé", "Gorilla", "Lemure"], img: "Eucalyptus" },
      { id: "nat15", diff: 500, q: "Qual è il pesce più grande del mondo?", options: ["Squalo balena", "Squalo bianco", "Pesce luna", "Manta"], img: "Plankton" }
    ]
  },
  {
    category: "Mitologia & Leggende",
    questions: [
      { id: "mit01", diff: 100, q: "Chi è il re degli dei nella mitologia greca?", options: ["Zeus", "Ade", "Poseidone", "Apollo"], img: "Mount Olympus" },
      { id: "mit02", diff: 100, q: "Vero o falso: Thor è il dio del tuono nella mitologia norrena.", options: ["Vero", "Falso"], answer: 0, img: "Lightning" },
      { id: "mit03", diff: 100, q: "Quale creatura ha testa di toro e corpo d'uomo?", options: ["Minotauro", "Centauro", "Ciclope", "Satiro"], img: "Knossos" },
      { id: "mit04", diff: 200, q: "Quale eroe uccise Medusa?", options: ["Perseo", "Ercole", "Teseo", "Achille"], img: "Shield" },
      { id: "mit05", diff: 200, q: "Qual è il dio romano corrispondente al greco Ares?", options: ["Marte", "Giove", "Mercurio", "Vulcano"], img: "Mars" },
      { id: "mit06", diff: 200, q: "Quante fatiche compì Ercole?", options: ["12", "7", "10", "9"], img: "Peloponnese" },
      { id: "mit07", diff: 300, q: "Chi è il fabbro degli dei greci?", options: ["Efesto", "Ermes", "Dioniso", "Apollo"], img: "Anvil" },
      { id: "mit08", diff: 300, q: "Come si chiama il castello di Re Artù nella leggenda?", options: ["Camelot", "Avalon", "Tintagel", "Lyonesse"], img: "Cornwall" },
      { id: "mit09", diff: 300, q: "Nella mitologia norrena, che animale è Fenrir?", options: ["Un lupo", "Un serpente", "Un cavallo", "Un corvo"], img: "Norway" },
      { id: "mit10", diff: 400, q: "Il tallone era l'unico punto debole di quale eroe?", options: ["Achille", "Ettore", "Ulisse", "Aiace"], img: "Troy" },
      { id: "mit11", diff: 400, q: "Chi aprì il vaso che liberò tutti i mali del mondo?", options: ["Pandora", "Elena", "Penelope", "Arianna"], img: "Amphora" },
      { id: "mit12", diff: 400, q: "Quale dea egizia è raffigurata con la testa di gatto?", options: ["Bastet", "Iside", "Hathor", "Nut"], img: "Cat" },
      { id: "mit13", diff: 500, q: "Chi traghetta le anime dei morti nell'Ade?", options: ["Caronte", "Cerbero", "Minosse", "Tanato"], img: "Fog" },
      { id: "mit14", diff: 500, q: "Chi risolse l'enigma della Sfinge di Tebe?", options: ["Edipo", "Teseo", "Giasone", "Perseo"], img: "Great Sphinx of Giza" },
      { id: "mit15", diff: 500, q: "Come si chiama l'albero cosmico che unisce i nove mondi norreni?", options: ["Yggdrasil", "Bifröst", "Midgard", "Asgard"], img: "Fraxinus excelsior" }
    ]
  },
  {
    category: "Italia",
    questions: [
      { id: "ita01", diff: 100, q: "Qual è il fiume più lungo d'Italia?", options: ["Po", "Tevere", "Adige", "Arno"], img: "Po Valley" },
      { id: "ita02", diff: 100, q: "Vero o falso: la Torre di Pisa si trova in Toscana.", options: ["Vero", "Falso"], answer: 0, img: "Leaning Tower of Pisa" },
      { id: "ita03", diff: 100, q: "In quale città si trova Piazza San Marco?", options: ["Venezia", "Firenze", "Milano", "Roma"], img: "Gondola" },
      { id: "ita04", diff: 200, q: "Qual è la montagna più alta d'Italia?", options: ["Monte Bianco", "Cervino", "Monte Rosa", "Gran Paradiso"], img: "Aosta Valley" },
      { id: "ita05", diff: 200, q: "Quante sono le regioni italiane?", options: ["20", "18", "21", "22"], img: "Regions of Italy" },
      { id: "ita06", diff: 200, q: "In che anno, con un referendum, è nata la Repubblica Italiana?", options: ["1946", "1948", "1945", "1950"], img: "Quirinal Palace" },
      { id: "ita07", diff: 300, q: "Qual è l'isola più grande d'Italia?", options: ["Sicilia", "Sardegna", "Elba", "Capri"], img: "Mediterranean Sea" },
      { id: "ita08", diff: 300, q: "In quale città si trova il Cenacolo di Leonardo?", options: ["Milano", "Firenze", "Roma", "Venezia"], img: "Fresco" },
      { id: "ita09", diff: 300, q: "Qual è il lago più grande d'Italia?", options: ["Lago di Garda", "Lago di Como", "Lago Maggiore", "Lago Trasimeno"], img: "Lake Iseo" },
      { id: "ita10", diff: 400, q: "Quale città fu la prima capitale del Regno d'Italia, nel 1861?", options: ["Torino", "Firenze", "Roma", "Milano"], img: "Piedmont" },
      { id: "ita11", diff: 400, q: "In quale regione si trova Matera?", options: ["Basilicata", "Puglia", "Calabria", "Campania"], img: "Sassi di Matera" },
      { id: "ita12", diff: 400, q: "Quale di questi vulcani si trova in Sicilia?", options: ["Etna", "Vesuvio", "Campi Flegrei", "Monte Amiata"], img: "Lava" },
      { id: "ita13", diff: 500, q: "Quale repubblica marinara aveva come simbolo il leone di San Marco?", options: ["Venezia", "Genova", "Pisa", "Amalfi"], img: "Venetian Arsenal" },
      { id: "ita14", diff: 500, q: "Quale città ospita l'università più antica del mondo occidentale, fondata nel 1088?", options: ["Bologna", "Padova", "Salerno", "Parigi"], img: "University" },
      { id: "ita15", diff: 500, q: "Quale piccolo Stato, interamente circondato dall'Italia, si dice sia la repubblica più antica del mondo?", options: ["San Marino", "Città del Vaticano", "Monaco", "Liechtenstein"], img: "Apennine Mountains" }
    ]
  }
];

// Combinazioni consigliate per Jeopardy (da 2 a 6 categorie, nomi esatti)
const JEOPARDY_PRESETS = [
  { name: "Classico", cats: ["Cinema & Serie TV", "Videogiochi", "Storia & Geografia", "Scienza & Tech", "Musica", "Cultura Pop & Web"] },
  { name: "Serata nerd", cats: ["Videogiochi", "Cinema & Serie TV", "Scienza & Tech", "Cultura Pop & Web", "Mitologia & Leggende", "Musica"] },
  { name: "Cultura generale", cats: ["Storia & Geografia", "Arte & Letteratura", "Scienza & Tech", "Natura & Animali", "Sport", "Italia"] },
  { name: "Made in Italy", cats: ["Italia", "Cibo & Cucina", "Arte & Letteratura", "Storia & Geografia", "Musica", "Sport"] },
  { name: "In famiglia", cats: ["Natura & Animali", "Cibo & Cucina", "Sport", "Cinema & Serie TV", "Cultura Pop & Web", "Mitologia & Leggende"] },
  { name: "Sfida lampo", cats: ["Cultura Pop & Web", "Sport", "Cibo & Cucina"] }
];
