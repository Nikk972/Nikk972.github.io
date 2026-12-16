/*
  NEXUS ARENA - MUSIC CHALLENGE
  ---------------------------------------------------------------
  Stesso formato di domande.js, più:
    audio : (facoltativo) "Artista Titolo" da cercare su Apple Music.
            Il gioco riproduce l'anteprima ufficiale di 30 secondi
            (se il brano non si trova, la domanda resta solo testuale).
  Risposta giusta PER PRIMA: le risposte vengono mescolate a ogni partita.
  Ogni pacchetto ha 4 domande per fascia (100-500).
*/
const MUSIC_DATA = [
  {
    category: "Rap Italiano",
    questions: [
      { id: "rit01", diff: 100, q: "Da quale città viene Geolier?", options: ["Napoli", "Roma", "Bari", "Palermo"], audio: "Geolier I p' me, tu p' te" },
      { id: "rit02", diff: 100, q: "Chi canta «Cenere», seconda classificata a Sanremo 2023?", options: ["Lazza", "Ultimo", "Tananai", "Madame"], audio: "Lazza Cenere" },
      { id: "rit03", diff: 100, q: "Con Jake La Furia e Don Joe formava i Club Dogo:", options: ["Guè", "Marracash", "Emis Killa", "Fabri Fibra"] },
      { id: "rit04", diff: 100, q: "Chi ha portato «Casa mia» a Sanremo 2024?", options: ["Ghali", "Geolier", "Mahmood", "Il Tre"], audio: "Ghali Casa mia" },
      { id: "rit05", diff: 200, q: "Qual è il vero nome di Marracash?", options: ["Fabio Bartolo Rizzo", "Fabrizio Tarducci", "Jacopo Lazzarini", "Mattia Balardi"] },
      { id: "rit06", diff: 200, q: "Da quale città viene Salmo?", options: ["Olbia", "Cagliari", "Sassari", "Genova"] },
      { id: "rit07", diff: 200, q: "Quale album di Marracash del 2019 è diventato un classico del rap italiano?", options: ["Persona", "Noi, loro, gli altri", "Status", "King del rap"] },
      { id: "rit08", diff: 200, q: "Di quale città è Fabri Fibra?", options: ["Senigallia", "Ancona", "Pesaro", "Bologna"] },
      { id: "rit09", diff: 300, q: "In che anno è uscito «Mr. Simpatia» di Fabri Fibra?", options: ["2004", "2000", "2008", "2011"] },
      { id: "rit10", diff: 300, q: "Chi ha pubblicato l'album «Sirio» nel 2022?", options: ["Lazza", "Sfera Ebbasta", "Tedua", "Rkomi"] },
      { id: "rit11", diff: 300, q: "Di quale città è Tedua?", options: ["Genova", "Milano", "Torino", "La Spezia"] },
      { id: "rit12", diff: 300, q: "Quale rapper ha fondato il collettivo Machete?", options: ["Salmo", "Nitro", "Gemitaiz", "Dani Faiv"] },
      { id: "rit13", diff: 400, q: "Come si chiamava il gruppo di Neffa, Deda e DJ Gruff?", options: ["Sangue Misto", "Colle der Fomento", "Assalti Frontali", "Otierre"] },
      { id: "rit14", diff: 400, q: "Quale duo era formato da J-Ax e DJ Jad?", options: ["Articolo 31", "Club Dogo", "Two Fingerz", "Gemelli DiVersi"] },
      { id: "rit15", diff: 400, q: "Da quale regione viene Kid Yugi?", options: ["Puglia", "Calabria", "Sicilia", "Campania"] },
      { id: "rit16", diff: 400, q: "Chi ha scritto «Fuori dal tunnel»?", options: ["Caparezza", "Frankie hi-nrg mc", "Fabri Fibra", "Piotta"], audio: "Caparezza Fuori dal tunnel" },
      { id: "rit17", diff: 500, q: "In che anno è uscito «SxM» dei Sangue Misto?", options: ["1994", "1990", "1998", "2001"] },
      { id: "rit18", diff: 500, q: "Come si intitola il primo album dei Club Dogo (2003)?", options: ["Mi Fist", "Penna capitale", "Vile denaro", "Che bello essere noi"] },
      { id: "rit19", diff: 500, q: "Di chi è «Quelli che benpensano» (1997)?", options: ["Frankie hi-nrg mc", "Articolo 31", "Neffa", "Caparezza"], audio: "Frankie hi-nrg mc Quelli che benpensano" },
      { id: "rit20", diff: 500, q: "Da quale quartiere di Milano viene Ernia?", options: ["QT8", "Barona", "San Siro", "Baggio"] }
    ]
  },
  {
    category: "Trap",
    questions: [
      { id: "trp01", diff: 100, q: "In quale città degli Stati Uniti è nata la trap?", options: ["Atlanta", "New York", "Los Angeles", "Chicago"] },
      { id: "trp02", diff: 100, q: "Qual è il vero nome di Sfera Ebbasta?", options: ["Gionata Boschetti", "Jacopo Lazzarini", "Mattia Barbieri", "Luca Pellegrino"] },
      { id: "trp03", diff: 100, q: "Chi canta «Tran Tran»?", options: ["Sfera Ebbasta", "Ghali", "Capo Plaza", "Tedua"], audio: "Sfera Ebbasta Tran Tran" },
      { id: "trp04", diff: 100, q: "Chi è il produttore storico di Sfera Ebbasta?", options: ["Charlie Charles", "Shablo", "Don Joe", "Sick Luke"] },
      { id: "trp05", diff: 200, q: "Come si intitola l'album di Sfera Ebbasta uscito nel 2018?", options: ["Rockstar", "Famoso", "XDVR", "Emergenza"] },
      { id: "trp06", diff: 200, q: "Quale gruppo romano comprendeva Tony Effe, Wayne Santana e Pyrex?", options: ["Dark Polo Gang", "Truceklan", "Machete", "SLF"] },
      { id: "trp07", diff: 200, q: "Quale drum machine Roland è il cuore del suono trap?", options: ["TR-808", "TR-909", "TB-303", "SP-404"] },
      { id: "trp08", diff: 200, q: "Chi canta «Bad and Boujee»?", options: ["Migos", "Future", "Young Thug", "Rae Sremmurd"], audio: "Migos Bad and Boujee" },
      { id: "trp09", diff: 300, q: "Quale rapper di Atlanta pubblicò l'album «Trap Muzik» nel 2003?", options: ["T.I.", "Gucci Mane", "Jeezy", "Ludacris"] },
      { id: "trp10", diff: 300, q: "Da quale provincia viene Capo Plaza?", options: ["Salerno", "Napoli", "Bari", "Roma"] },
      { id: "trp11", diff: 300, q: "Come si intitola il primo album di Capo Plaza (2018)?", options: ["20", "Plaza", "Prima di tutto", "Taxi"] },
      { id: "trp12", diff: 300, q: "Come si chiamava il concerto di Travis Scott dentro Fortnite nel 2020?", options: ["Astronomical", "Astroworld", "Utopia", "Rodeo"] },
      { id: "trp13", diff: 400, q: "Chi ha pubblicato l'album «Astroworld» (2018)?", options: ["Travis Scott", "Kanye West", "Kid Cudi", "Don Toliver"], audio: "Travis Scott Sicko Mode" },
      { id: "trp14", diff: 400, q: "Come si intitola l'album d'esordio di tha Supreme (2019)?", options: ["23 6451", "Carattere speciale", "Supreme", "Le lacrime di un clown"] },
      { id: "trp15", diff: 400, q: "Quale stile, nato a Chicago con Chief Keef, è la versione più cupa della trap?", options: ["Drill", "Grime", "Phonk", "Cloud rap"] },
      { id: "trp16", diff: 400, q: "In quale città è nato 21 Savage?", options: ["Londra", "Atlanta", "Kingston", "Toronto"] },
      { id: "trp17", diff: 500, q: "Quale artista ha reso l'Auto-Tune un marchio di fabbrica negli anni 2000?", options: ["T-Pain", "Akon", "Future", "Kanye West"] },
      { id: "trp18", diff: 500, q: "Qual è il primo album di Sfera Ebbasta e Charlie Charles (2015)?", options: ["XDVR", "Rockstar", "Famoso", "Emergenza"] },
      { id: "trp19", diff: 500, q: "Chi è il produttore della Dark Polo Gang?", options: ["Sick Luke", "Charlie Charles", "Low Kidd", "Takagi"] },
      { id: "trp20", diff: 500, q: "Di chi è «Mask Off» (2017)?", options: ["Future", "Lil Uzi Vert", "Playboi Carti", "Young Thug"], audio: "Future Mask Off" }
    ]
  },
  {
    category: "Hip Hop USA",
    questions: [
      { id: "hip01", diff: 100, q: "In quale distretto di New York è nato l'hip hop?", options: ["Bronx", "Brooklyn", "Queens", "Manhattan"] },
      { id: "hip02", diff: 100, q: "Qual è il vero nome di Eminem?", options: ["Marshall Mathers", "Shawn Carter", "Curtis Jackson", "Calvin Broadus"] },
      { id: "hip03", diff: 100, q: "Da quale film viene «Lose Yourself» di Eminem, premiata con l'Oscar?", options: ["8 Mile", "Get Rich or Die Tryin'", "Hustle & Flow", "Notorious"], audio: "Eminem Lose Yourself" },
      { id: "hip04", diff: 100, q: "Da quale città viene Kendrick Lamar?", options: ["Compton", "Detroit", "Houston", "Oakland"] },
      { id: "hip05", diff: 200, q: "Quale DJ è considerato il padre dell'hip hop?", options: ["DJ Kool Herc", "Grandmaster Flash", "Afrika Bambaataa", "DJ Premier"] },
      { id: "hip06", diff: 200, q: "Quale gruppo pubblicò «Straight Outta Compton» (1988)?", options: ["N.W.A", "Public Enemy", "Run-DMC", "Cypress Hill"] },
      { id: "hip07", diff: 200, q: "Chi pubblicò «All Eyez on Me» nel 1996?", options: ["2Pac", "Snoop Dogg", "Dr. Dre", "Ice Cube"] },
      { id: "hip08", diff: 200, q: "Con quale band rock i Run-DMC incisero «Walk This Way»?", options: ["Aerosmith", "Led Zeppelin", "AC/DC", "Kiss"], audio: "Run-DMC Walk This Way" },
      { id: "hip09", diff: 300, q: "Da quale quartiere di New York viene il Wu-Tang Clan?", options: ["Staten Island", "Bronx", "Queens", "Harlem"] },
      { id: "hip10", diff: 300, q: "Quale album di Nas (1994) è considerato uno dei più grandi di sempre?", options: ["Illmatic", "Stillmatic", "It Was Written", "The Lost Tapes"] },
      { id: "hip11", diff: 300, q: "Quale rapper ha vinto il Premio Pulitzer per la musica nel 2018?", options: ["Kendrick Lamar", "Jay-Z", "J. Cole", "Chance the Rapper"] },
      { id: "hip12", diff: 300, q: "Chi formava gli OutKast insieme ad André 3000?", options: ["Big Boi", "Killer Mike", "Ludacris", "CeeLo Green"], audio: "OutKast Hey Ya!" },
      { id: "hip13", diff: 400, q: "«Ready to Die» (1994) è l'album d'esordio di:", options: ["The Notorious B.I.G.", "2Pac", "Nas", "Mobb Deep"] },
      { id: "hip14", diff: 400, q: "Quale etichetta fondarono Jay-Z, Damon Dash e Kareem Burke?", options: ["Roc-A-Fella Records", "Death Row Records", "Bad Boy Records", "Def Jam"] },
      { id: "hip15", diff: 400, q: "Quale brano di Lil Nas X è rimasto 19 settimane al primo posto di Billboard?", options: ["Old Town Road", "Montero", "Industry Baby", "Panini"], audio: "Lil Nas X Old Town Road" },
      { id: "hip16", diff: 400, q: "Di chi è «Rapper's Delight» (1979)?", options: ["The Sugarhill Gang", "Grandmaster Flash", "Kurtis Blow", "Beastie Boys"] },
      { id: "hip17", diff: 500, q: "Quale produttore realizzò l'album strumentale «Donuts» (2006)?", options: ["J Dilla", "Madlib", "Pete Rock", "DJ Premier"] },
      { id: "hip18", diff: 500, q: "Come si intitola l'album di Dr. Dre del 1992?", options: ["The Chronic", "2001", "Doggystyle", "Compton"] },
      { id: "hip19", diff: 500, q: "Chi si è esibito nell'intervallo del Super Bowl LIX, nel 2025?", options: ["Kendrick Lamar", "Drake", "Eminem", "Travis Scott"] },
      { id: "hip20", diff: 500, q: "In quale via del Bronx si tenne la festa del 1973 considerata la nascita dell'hip hop?", options: ["Sedgwick Avenue", "Grand Concourse", "Lenox Avenue", "Flatbush Avenue"] }
    ]
  },
  {
    category: "Pop Internazionale",
    questions: [
      { id: "ppi01", diff: 100, q: "Chi canta «Bad Guy»?", options: ["Billie Eilish", "Olivia Rodrigo", "Dua Lipa", "Lorde"], audio: "Billie Eilish bad guy" },
      { id: "ppi02", diff: 100, q: "Chi canta «Shape of You»?", options: ["Ed Sheeran", "Shawn Mendes", "Sam Smith", "Lewis Capaldi"], audio: "Ed Sheeran Shape of You" },
      { id: "ppi03", diff: 100, q: "Quale tour di Taylor Swift è il più redditizio della storia?", options: ["The Eras Tour", "Reputation Stadium Tour", "1989 World Tour", "Red Tour"] },
      { id: "ppi04", diff: 100, q: "Chi canta «Blinding Lights»?", options: ["The Weeknd", "Bruno Mars", "Drake", "Post Malone"], audio: "The Weeknd Blinding Lights" },
      { id: "ppi05", diff: 200, q: "Chi canta «Espresso» (2024)?", options: ["Sabrina Carpenter", "Ariana Grande", "Olivia Rodrigo", "Tate McRae"], audio: "Sabrina Carpenter Espresso" },
      { id: "ppi06", diff: 200, q: "Da quale isola viene Rihanna?", options: ["Barbados", "Giamaica", "Trinidad", "Bahamas"] },
      { id: "ppi07", diff: 200, q: "Come si chiama il fratello e produttore di Billie Eilish?", options: ["Finneas", "Jack Antonoff", "Max Martin", "Benny Blanco"] },
      { id: "ppi08", diff: 200, q: "In quale gruppo è diventato famoso Harry Styles?", options: ["One Direction", "Take That", "The Wanted", "5 Seconds of Summer"] },
      { id: "ppi09", diff: 300, q: "Chi canta «drivers license» (2021)?", options: ["Olivia Rodrigo", "Billie Eilish", "Gracie Abrams", "Conan Gray"], audio: "Olivia Rodrigo drivers license" },
      { id: "ppi10", diff: 300, q: "Con chi canta Bruno Mars in «APT.» (2024)?", options: ["Rosé", "Lisa", "Jennie", "Jisoo"], audio: "Rosé Bruno Mars APT." },
      { id: "ppi11", diff: 300, q: "Per quale canzone Lady Gaga ha vinto l'Oscar nel 2019?", options: ["Shallow", "Til It Happens to You", "Always Remember Us This Way", "Hold My Hand"] },
      { id: "ppi12", diff: 300, q: "Come si intitola l'album di Dua Lipa del 2020?", options: ["Future Nostalgia", "Radical Optimism", "Dua Lipa", "Levitating"] },
      { id: "ppi13", diff: 400, q: "Qual è il vero nome di Lady Gaga?", options: ["Stefani Germanotta", "Robyn Fenty", "Katheryn Hudson", "Alecia Moore"] },
      { id: "ppi14", diff: 400, q: "Chi canta «...Baby One More Time» (1998)?", options: ["Britney Spears", "Christina Aguilera", "Jessica Simpson", "Mandy Moore"], audio: "Britney Spears Baby One More Time" },
      { id: "ppi15", diff: 400, q: "Chi ha vinto per primo 4 Grammy come album dell'anno?", options: ["Taylor Swift", "Adele", "Beyoncé", "Billie Eilish"] },
      { id: "ppi16", diff: 400, q: "Di che colore è la copertina dell'album «Brat» di Charli XCX?", options: ["Verde lime", "Rosa", "Nero", "Arancione"] },
      { id: "ppi17", diff: 500, q: "Chi ha firmato «Uptown Funk» insieme a Bruno Mars?", options: ["Mark Ronson", "Pharrell Williams", "Calvin Harris", "Diplo"], audio: "Mark Ronson Uptown Funk" },
      { id: "ppi18", diff: 500, q: "Con quale album Beyoncé ha vinto il Grammy come album dell'anno nel 2025?", options: ["Cowboy Carter", "Renaissance", "Lemonade", "Beyoncé"] },
      { id: "ppi19", diff: 500, q: "In quale serie di Nickelodeon ha recitato Ariana Grande?", options: ["Victorious", "iCarly", "Drake & Josh", "Zoey 101"] },
      { id: "ppi20", diff: 500, q: "Qual è stato il primo brano a superare 3 miliardi di ascolti su Spotify?", options: ["Shape of You", "Blinding Lights", "Dance Monkey", "Someone You Loved"] }
    ]
  },
  {
    category: "Pop Italiano",
    questions: [
      { id: "pit01", diff: 100, q: "Chi ha vinto Sanremo 2024 con «La noia»?", options: ["Angelina Mango", "Annalisa", "Geolier", "Loredana Bertè"], audio: "Angelina Mango La noia" },
      { id: "pit02", diff: 100, q: "Chi ha vinto Sanremo 2023 con «Due vite»?", options: ["Marco Mengoni", "Ultimo", "Lazza", "Tananai"], audio: "Marco Mengoni Due vite" },
      { id: "pit03", diff: 100, q: "Con quale canzone Laura Pausini vinse tra le Nuove Proposte di Sanremo 1993?", options: ["La solitudine", "Strani amori", "Non c'è", "Incancellabile"], audio: "Laura Pausini La solitudine" },
      { id: "pit04", diff: 100, q: "Chi canta «Mon amour» (2023)?", options: ["Annalisa", "Elodie", "Emma", "Baby K"], audio: "Annalisa Mon amour" },
      { id: "pit05", diff: 200, q: "Insieme a chi Mahmood ha vinto Sanremo 2022 con «Brividi»?", options: ["Blanco", "Sangiovanni", "Irama", "Rkomi"], audio: "Mahmood Blanco Brividi" },
      { id: "pit06", diff: 200, q: "Con quale brano Mahmood ha vinto Sanremo 2019?", options: ["Soldi", "Brividi", "Tuta gold", "Rapide"], audio: "Mahmood Soldi" },
      { id: "pit07", diff: 200, q: "Chi ha vinto Sanremo 2025?", options: ["Olly", "Lucio Corsi", "Brunori Sas", "Fedez"], audio: "Olly Balorda nostalgia" },
      { id: "pit08", diff: 200, q: "In che anno si è tenuto il concerto record di Vasco Rossi a Modena Park?", options: ["2017", "2014", "2019", "2011"] },
      { id: "pit09", diff: 300, q: "Chi canta «Rosso relativo»?", options: ["Tiziano Ferro", "Nek", "Max Pezzali", "Biagio Antonacci"], audio: "Tiziano Ferro Rosso relativo" },
      { id: "pit10", diff: 300, q: "Qual è il nome d'arte di Lorenzo Cherubini?", options: ["Jovanotti", "Ligabue", "Vasco", "Cremonini"] },
      { id: "pit11", diff: 300, q: "Chi canta «Pensiero stupendo»?", options: ["Patty Pravo", "Mina", "Ornella Vanoni", "Loredana Bertè"] },
      { id: "pit12", diff: 300, q: "Da quale città viene Ultimo?", options: ["Roma", "Napoli", "Firenze", "Bologna"] },
      { id: "pit13", diff: 400, q: "In che anno i Måneskin hanno vinto Sanremo?", options: ["2021", "2019", "2020", "2022"], audio: "Maneskin Zitti e buoni" },
      { id: "pit14", diff: 400, q: "Chi ha scritto «La donna cannone»?", options: ["Francesco De Gregori", "Lucio Dalla", "Fabrizio De André", "Antonello Venditti"] },
      { id: "pit15", diff: 400, q: "In quale città è nata Elodie?", options: ["Roma", "Milano", "Napoli", "Torino"] },
      { id: "pit16", diff: 400, q: "Chi canta «Una vita in vacanza» (2018)?", options: ["Lo Stato Sociale", "Thegiornalisti", "The Kolors", "Ex-Otago"], audio: "Lo Stato Sociale Una vita in vacanza" },
      { id: "pit17", diff: 500, q: "In che anno «Nel blu dipinto di blu» vinse Sanremo?", options: ["1958", "1962", "1955", "1966"] },
      { id: "pit18", diff: 500, q: "Chi ha scritto «Il cielo in una stanza»?", options: ["Gino Paoli", "Luigi Tenco", "Bruno Lauzi", "Umberto Bindi"] },
      { id: "pit19", diff: 500, q: "Quale cantante italiana ha vinto un Grammy nel 2006?", options: ["Laura Pausini", "Elisa", "Giorgia", "Gianna Nannini"] },
      { id: "pit20", diff: 500, q: "Con quale canzone Eros Ramazzotti vinse Sanremo 1986?", options: ["Adesso tu", "Terra promessa", "Una storia importante", "Più bella cosa"] }
    ]
  },
  {
    category: "Underground & Indie",
    questions: [
      { id: "und01", diff: 100, q: "Quale artista napoletano è famoso per non aver mai mostrato il volto?", options: ["Liberato", "Geolier", "Clementino", "Rocco Hunt"], audio: "Liberato Nove maggio" },
      { id: "und02", diff: 100, q: "Quale duo francese si esibiva con caschi da robot?", options: ["Daft Punk", "Justice", "Air", "Cassius"], audio: "Daft Punk One More Time" },
      { id: "und03", diff: 100, q: "Chi ha creato la band virtuale Gorillaz insieme a Jamie Hewlett?", options: ["Damon Albarn", "Thom Yorke", "Noel Gallagher", "Alex Turner"] },
      { id: "und04", diff: 100, q: "Quale rapper milanese si esibisce sempre con il volto coperto?", options: ["Myss Keta", "Madame", "Anna", "Chadia Rodriguez"] },
      { id: "und05", diff: 200, q: "Chi ha pubblicato «Mainstream» (2015), album simbolo dell'itpop?", options: ["Calcutta", "Gazzelle", "Coez", "Frah Quintale"] },
      { id: "und06", diff: 200, q: "Quale rapper indossava sempre una maschera di metallo?", options: ["MF DOOM", "Tyler, the Creator", "Madlib", "Ghostface Killah"] },
      { id: "und07", diff: 200, q: "Chi era il cantante dei Thegiornalisti?", options: ["Tommaso Paradiso", "Calcutta", "Coez", "Gazzelle"], audio: "Thegiornalisti Riccione" },
      { id: "und08", diff: 200, q: "Chi ha pubblicato «Scialla semper» (2019)?", options: ["Massimo Pericolo", "Speranza", "Nayt", "Kid Yugi"] },
      { id: "und09", diff: 300, q: "Quale misterioso produttore britannico ha firmato l'album «Untrue» (2007)?", options: ["Burial", "Four Tet", "Jamie xx", "Bonobo"] },
      { id: "und10", diff: 300, q: "Quale duo formavano MF DOOM e Madlib?", options: ["Madvillain", "Czarface", "Jaylib", "Run the Jewels"] },
      { id: "und11", diff: 300, q: "Quale cantautore romano ha pubblicato «Faccio un casino» (2017)?", options: ["Coez", "Gazzelle", "Franco126", "Carl Brave"], audio: "Coez Faccio un casino" },
      { id: "und12", diff: 300, q: "In che anno i Daft Punk hanno annunciato lo scioglimento?", options: ["2021", "2017", "2019", "2023"] },
      { id: "und13", diff: 400, q: "Quale gruppo di Sacramento è noto per l'album «The Money Store»?", options: ["Death Grips", "clipping.", "Run the Jewels", "Odd Future"] },
      { id: "und14", diff: 400, q: "Di chi è «Selected Ambient Works 85–92»?", options: ["Aphex Twin", "Boards of Canada", "Autechre", "Squarepusher"] },
      { id: "und15", diff: 400, q: "Quale produttore giapponese è considerato un padre del lo-fi hip hop?", options: ["Nujabes", "DJ Krush", "Ryuichi Sakamoto", "Tokimonsta"] },
      { id: "und16", diff: 400, q: "Quale band islandese canta spesso in una lingua inventata?", options: ["Sigur Rós", "Of Monsters and Men", "Múm", "Kaleo"] },
      { id: "und17", diff: 500, q: "In che anno è uscito «Madvillainy»?", options: ["2004", "1999", "2008", "2012"] },
      { id: "und18", diff: 500, q: "Qual era il vero nome di MF DOOM?", options: ["Daniel Dumile", "Otis Jackson Jr.", "James Yancey", "Dennis Coles"] },
      { id: "und19", diff: 500, q: "Chi canta «Paracetamolo» (2018)?", options: ["Calcutta", "Gazzelle", "Tommaso Paradiso", "Motta"], audio: "Calcutta Paracetamolo" },
      { id: "und20", diff: 500, q: "Quale band ha pubblicato l'album shoegaze «Loveless» (1991)?", options: ["My Bloody Valentine", "Slowdive", "Ride", "Cocteau Twins"] }
    ]
  }
];
