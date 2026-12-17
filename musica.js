/*
  NEXUS ARENA - MUSIC CHALLENGE (v2)
  ---------------------------------------------------------------
  Stesso formato di domande.js, più:
    audio : ["Artista", "Titolo"]  anteprima di 30 secondi da Apple Music
            (se non la trova prova Deezer). Con il titolo vuoto, ["Artista", ""],
            suona un brano a caso di quell'artista.
            REGOLA: l'audio non deve contenere la risposta (es. un titolo
            che la domanda chiede di indovinare).
  Risposta giusta PER PRIMA: le risposte vengono mescolate a ogni partita.
  Ogni genere ha 5 domande per fascia (100 facile, 500 difficile).
*/
const MUSIC_DATA = [
  {
    category: "Rap Italiano",
    questions: [
      { id: "rit01", diff: 100, q: "Da quale città viene Geolier?", options: ["Napoli", "Roma", "Bari", "Palermo"], audio: ["Geolier", "I p' me, tu p' te"] },
      { id: "rit02", diff: 100, q: "Chi canta «Cenere», seconda a Sanremo 2023?", options: ["Lazza", "Ultimo", "Tananai", "Madame"], audio: ["Lazza", "Cenere"] },
      { id: "rit03", diff: 100, q: "Chi ha portato «Casa mia» a Sanremo 2024?", options: ["Ghali", "Geolier", "Mahmood", "Il Tre"], audio: ["Ghali", "Casa mia"] },
      { id: "rit04", diff: 100, q: "Chi canta «Parole di ghiaccio»?", options: ["Emis Killa", "Fedez", "Gemitaiz", "Moreno"], audio: ["Emis Killa", "Parole di ghiaccio"] },
      { id: "rit05", diff: 100, q: "Vero o falso: J-Ax e Fedez hanno cantato insieme «Vorrei ma non posto».", options: ["Vero", "Falso"], answer: 0, audio: ["J-Ax", "Vorrei ma non posto"] },
      { id: "rit06", diff: 200, q: "Qual è il vero nome di Marracash?", options: ["Fabio Bartolo Rizzo", "Fabrizio Tarducci", "Jacopo Lazzarini", "Mattia Balardi"], audio: ["Marracash", "Badabum Cha Cha"] },
      { id: "rit07", diff: 200, q: "Da quale città viene Salmo?", options: ["Olbia", "Cagliari", "Sassari", "Genova"], audio: ["Salmo", "90min"] },
      { id: "rit08", diff: 200, q: "Chi ha vinto Sanremo Giovani 2014 con «Nu juorno buono»?", options: ["Rocco Hunt", "Clementino", "Geolier", "Luchè"], audio: ["Rocco Hunt", "Nu juorno buono"] },
      { id: "rit09", diff: 200, q: "Di quale città è Fabri Fibra?", options: ["Senigallia", "Ancona", "Pesaro", "Bologna"], audio: ["Fabri Fibra", "Applausi per Fibra"] },
      { id: "rit10", diff: 200, q: "Con quale brano Anna ha dominato l'estate 2024?", options: ["30°C", "Mon amour", "Tuta gold", "Sesso e samba"], audio: ["Anna", "30°C"] },
      { id: "rit11", diff: 300, q: "Quale album di Marracash del 2019 è diventato un classico?", options: ["Persona", "Noi, loro, gli altri", "Status", "King del rap"], audio: ["Marracash", "Bravi a cadere"] },
      { id: "rit12", diff: 300, q: "Chi ha pubblicato l'album «Sirio» nel 2022?", options: ["Lazza", "Sfera Ebbasta", "Tedua", "Rkomi"], audio: ["Lazza", ""] },
      { id: "rit13", diff: 300, q: "Di quale città è Tedua?", options: ["Genova", "Milano", "Torino", "La Spezia"], audio: ["Tedua", ""] },
      { id: "rit14", diff: 300, q: "Quale rapper ha fondato il collettivo Machete?", options: ["Salmo", "Nitro", "Gemitaiz", "Dani Faiv"], audio: ["Salmo", "Il cielo nella stanza"] },
      { id: "rit15", diff: 300, q: "Chi ha scritto «Fuori dal tunnel»?", options: ["Caparezza", "Frankie hi-nrg mc", "Fabri Fibra", "Piotta"], audio: ["Caparezza", "Fuori dal tunnel"] },
      { id: "rit16", diff: 400, q: "Quale duo era formato da J-Ax e DJ Jad?", options: ["Articolo 31", "Club Dogo", "Two Fingerz", "Gemelli DiVersi"], audio: ["Articolo 31", "Ohi Maria"] },
      { id: "rit17", diff: 400, q: "Da quale regione viene Kid Yugi?", options: ["Puglia", "Calabria", "Sicilia", "Campania"], audio: ["Kid Yugi", ""] },
      { id: "rit18", diff: 400, q: "In che anno è uscito «Mr. Simpatia» di Fabri Fibra?", options: ["2004", "2000", "2008", "2011"], audio: ["Fabri Fibra", ""] },
      { id: "rit19", diff: 400, q: "Quale rapper napoletano canta «Cos cos cos»?", options: ["Clementino", "Rocco Hunt", "Luchè", "Ntò"], audio: ["Clementino", ""] },
      { id: "rit20", diff: 400, q: "Insieme a Jake La Furia e Don Joe, chi formava i Club Dogo?", options: ["Guè", "Marracash", "Emis Killa", "Fabri Fibra"], audio: ["Club Dogo", ""] },
      { id: "rit21", diff: 500, q: "Come si intitola il primo album dei Club Dogo (2003)?", options: ["Mi Fist", "Penna capitale", "Vile denaro", "Che bello essere noi"], audio: ["Club Dogo", ""] },
      { id: "rit22", diff: 500, q: "Da quale quartiere di Milano viene Ernia?", options: ["QT8", "Barona", "San Siro", "Baggio"], audio: ["Ernia", ""] },
      { id: "rit23", diff: 500, q: "Di chi è «Quelli che benpensano» (1997)?", options: ["Frankie hi-nrg mc", "Articolo 31", "Neffa", "Caparezza"], audio: ["Frankie hi-nrg mc", "Quelli che benpensano"] },
      { id: "rit24", diff: 500, q: "Come si intitola il primo album solista di Neffa (1996)?", options: ["Neffa & i messaggeri della dopa", "107 elementi", "Arrivi e partenze", "Sognando contromano"], audio: ["Neffa", "Aspettando il sole"] },
      { id: "rit25", diff: 500, q: "In che anno è uscito «Tradimento» di Fabri Fibra?", options: ["2006", "2004", "2009", "2002"], audio: ["Fabri Fibra", "Applausi per Fibra"] }
    ]
  },
  {
    category: "Trap",
    questions: [
      { id: "trp01", diff: 100, q: "In quale città degli Stati Uniti è nata la trap?", options: ["Atlanta", "New York", "Los Angeles", "Chicago"], audio: ["Migos", "Walk It Talk It"] },
      { id: "trp02", diff: 100, q: "Qual è il vero nome di Sfera Ebbasta?", options: ["Gionata Boschetti", "Jacopo Lazzarini", "Mattia Barbieri", "Luca Pellegrino"], audio: ["Sfera Ebbasta", "Rockstar"] },
      { id: "trp03", diff: 100, q: "Chi canta «Tran Tran»?", options: ["Sfera Ebbasta", "Ghali", "Capo Plaza", "Tedua"], audio: ["Sfera Ebbasta", "Tran Tran"] },
      { id: "trp04", diff: 100, q: "Chi è il produttore storico di Sfera Ebbasta?", options: ["Charlie Charles", "Shablo", "Don Joe", "Sick Luke"], audio: ["Sfera Ebbasta", "Visiera a becco"] },
      { id: "trp05", diff: 100, q: "Di chi è «Sicko Mode»?", options: ["Travis Scott", "Lil Baby", "Future", "Lil Uzi Vert"], audio: ["Travis Scott", "Sicko Mode"] },
      { id: "trp06", diff: 200, q: "Come si intitola l'album di Sfera Ebbasta uscito nel 2018?", options: ["Rockstar", "Famoso", "XDVR", "Emergenza"], audio: ["Sfera Ebbasta", "Cupido"] },
      { id: "trp07", diff: 200, q: "Quale gruppo romano comprendeva Tony Effe, Wayne Santana e Pyrex?", options: ["Dark Polo Gang", "Truceklan", "Machete", "SLF"], audio: ["Dark Polo Gang", ""] },
      { id: "trp08", diff: 200, q: "Quale drum machine Roland è il cuore del suono trap?", options: ["TR-808", "TR-909", "TB-303", "SP-404"], audio: ["Future", "Mask Off"] },
      { id: "trp09", diff: 200, q: "Chi canta «Bad and Boujee»?", options: ["Migos", "Future", "Young Thug", "Rae Sremmurd"], audio: ["Migos", "Bad and Boujee"] },
      { id: "trp10", diff: 200, q: "Di chi è «Mask Off» (2017)?", options: ["Future", "Lil Uzi Vert", "Playboi Carti", "Young Thug"], audio: ["Future", "Mask Off"] },
      { id: "trp11", diff: 300, q: "Quale rapper di Atlanta pubblicò l'album «Trap Muzik» nel 2003?", options: ["T.I.", "Gucci Mane", "Jeezy", "Ludacris"], audio: ["T.I.", "Rubber Band Man"] },
      { id: "trp12", diff: 300, q: "Da quale provincia viene Capo Plaza?", options: ["Salerno", "Napoli", "Bari", "Roma"], audio: ["Capo Plaza", "Tesla"] },
      { id: "trp13", diff: 300, q: "Come si intitola il primo album di Capo Plaza (2018)?", options: ["20", "Plaza", "Prima di tutto", "Taxi"], audio: ["Capo Plaza", "Giovane fuoriclasse"] },
      { id: "trp14", diff: 300, q: "Come si chiamava il concerto di Travis Scott dentro Fortnite nel 2020?", options: ["Astronomical", "Astroworld", "Utopia", "Rodeo"], audio: ["Travis Scott", "The Scotts"] },
      { id: "trp15", diff: 300, q: "Chi canta «XO Tour Llif3»?", options: ["Lil Uzi Vert", "Lil Pump", "Juice WRLD", "Playboi Carti"], audio: ["Lil Uzi Vert", "XO Tour Llif3"] },
      { id: "trp16", diff: 400, q: "Quale album di Travis Scott prende il nome da un ex parco divertimenti di Houston?", options: ["Astroworld", "Utopia", "Rodeo", "Birds in the Trap Sing McKnight"], audio: ["Travis Scott", "Stargazing"] },
      { id: "trp17", diff: 400, q: "Come si intitola l'album d'esordio di tha Supreme (2019)?", options: ["23 6451", "Carattere speciale", "Supreme", "Le lacrime di un clown"], audio: ["tha Supreme", ""] },
      { id: "trp18", diff: 400, q: "Quale stile, nato a Chicago con Chief Keef, è la versione più cupa della trap?", options: ["Drill", "Grime", "Phonk", "Cloud rap"], audio: ["Chief Keef", "Love Sosa"] },
      { id: "trp19", diff: 400, q: "In quale città è nato 21 Savage?", options: ["Londra", "Atlanta", "Kingston", "Toronto"], audio: ["21 Savage", "a lot"] },
      { id: "trp20", diff: 400, q: "Quale rapper di Atlanta è soprannominato «Guwop»?", options: ["Gucci Mane", "Young Thug", "Jeezy", "Waka Flocka Flame"], audio: ["Gucci Mane", ""] },
      { id: "trp21", diff: 500, q: "Quale artista ha reso l'Auto-Tune un marchio di fabbrica negli anni 2000?", options: ["T-Pain", "Akon", "Future", "Kanye West"], audio: ["T-Pain", "Buy U a Drank"] },
      { id: "trp22", diff: 500, q: "Qual è il primo album di Sfera Ebbasta e Charlie Charles (2015)?", options: ["XDVR", "Rockstar", "Famoso", "Emergenza"], audio: ["Sfera Ebbasta", "Ciny"] },
      { id: "trp23", diff: 500, q: "Chi è il produttore della Dark Polo Gang?", options: ["Sick Luke", "Charlie Charles", "Low Kidd", "Takagi"], audio: ["Dark Polo Gang", ""] },
      { id: "trp24", diff: 500, q: "Come si chiama il collettivo e l'etichetta fondati da Young Thug?", options: ["YSL", "OVO", "TDE", "GOOD Music"], audio: ["Young Thug", "Best Friend"] },
      { id: "trp25", diff: 500, q: "A quale produttore appartiene il celebre tag «…want some more»?", options: ["Metro Boomin", "Southside", "Zaytoven", "Mike WiLL Made-It"] }
    ]
  },
  {
    category: "Hip Hop USA",
    questions: [
      { id: "hip01", diff: 100, q: "In quale distretto di New York è nato l'hip hop?", options: ["Bronx", "Brooklyn", "Queens", "Manhattan"], audio: ["Afrika Bambaataa", "Planet Rock"] },
      { id: "hip02", diff: 100, q: "Qual è il vero nome di Eminem?", options: ["Marshall Mathers", "Shawn Carter", "Curtis Jackson", "Calvin Broadus"], audio: ["Eminem", "Without Me"] },
      { id: "hip03", diff: 100, q: "Da quale film viene «Lose Yourself» di Eminem?", options: ["8 Mile", "Get Rich or Die Tryin'", "Hustle & Flow", "Notorious"], audio: ["Eminem", "Lose Yourself"] },
      { id: "hip04", diff: 100, q: "Da quale città viene Kendrick Lamar?", options: ["Compton", "Detroit", "Houston", "Oakland"], audio: ["Kendrick Lamar", "HUMBLE."] },
      { id: "hip05", diff: 100, q: "Chi canta «In da Club»?", options: ["50 Cent", "Eminem", "Snoop Dogg", "Ja Rule"], audio: ["50 Cent", "In da Club"] },
      { id: "hip06", diff: 200, q: "Quale DJ è considerato il padre dell'hip hop?", options: ["DJ Kool Herc", "Grandmaster Flash", "Afrika Bambaataa", "DJ Premier"], audio: ["Grandmaster Flash", "The Message"] },
      { id: "hip07", diff: 200, q: "Quale gruppo pubblicò «Straight Outta Compton» (1988)?", options: ["N.W.A", "Public Enemy", "Run-DMC", "Cypress Hill"], audio: ["N.W.A", "Express Yourself"] },
      { id: "hip08", diff: 200, q: "Chi pubblicò «All Eyez on Me» nel 1996?", options: ["2Pac", "Snoop Dogg", "Dr. Dre", "Ice Cube"], audio: ["2Pac", "California Love"] },
      { id: "hip09", diff: 200, q: "Con quale band rock i Run-DMC incisero «Walk This Way»?", options: ["Aerosmith", "Led Zeppelin", "AC/DC", "Kiss"], audio: ["Run-DMC", "It's Tricky"] },
      { id: "hip10", diff: 200, q: "Chi canta «Gin and Juice»?", options: ["Snoop Dogg", "Dr. Dre", "Warren G", "Nate Dogg"], audio: ["Snoop Dogg", "Gin and Juice"] },
      { id: "hip11", diff: 300, q: "Quale album di Nas (1994) è considerato uno dei più grandi di sempre?", options: ["Illmatic", "Stillmatic", "It Was Written", "The Lost Tapes"], audio: ["Nas", "N.Y. State of Mind"] },
      { id: "hip12", diff: 300, q: "Quale rapper ha vinto il Premio Pulitzer per la musica nel 2018?", options: ["Kendrick Lamar", "Jay-Z", "J. Cole", "Chance the Rapper"], audio: ["Kendrick Lamar", "DNA."] },
      { id: "hip13", diff: 300, q: "Chi formava gli OutKast insieme ad André 3000?", options: ["Big Boi", "Killer Mike", "Ludacris", "CeeLo Green"], audio: ["OutKast", "Ms. Jackson"] },
      { id: "hip14", diff: 300, q: "Quale rapper ha fondato l'etichetta Shady Records?", options: ["Eminem", "Dr. Dre", "50 Cent", "Jay-Z"], audio: ["Eminem", "Mockingbird"] },
      { id: "hip15", diff: 300, q: "Quale brano di Lil Nas X è rimasto 19 settimane al primo posto di Billboard?", options: ["Old Town Road", "Montero", "Industry Baby", "Panini"], audio: ["Lil Nas X", "Rodeo"] },
      { id: "hip16", diff: 400, q: "«Ready to Die» (1994) è l'album d'esordio di…", options: ["The Notorious B.I.G.", "2Pac", "Nas", "Mobb Deep"], audio: ["The Notorious B.I.G.", "Juicy"] },
      { id: "hip17", diff: 400, q: "Quale etichetta fondarono Jay-Z, Damon Dash e Kareem Burke?", options: ["Roc-A-Fella Records", "Death Row Records", "Bad Boy Records", "Def Jam"], audio: ["Jay-Z", "Hard Knock Life"] },
      { id: "hip18", diff: 400, q: "Di chi è «Rapper's Delight» (1979)?", options: ["The Sugarhill Gang", "Grandmaster Flash", "Kurtis Blow", "Beastie Boys"], audio: ["The Sugarhill Gang", "Rapper's Delight"] },
      { id: "hip19", diff: 400, q: "Quale gruppo ha pubblicato «Fight the Power» (1989)?", options: ["Public Enemy", "N.W.A", "Run-DMC", "Beastie Boys"], audio: ["Public Enemy", "Fight the Power"] },
      { id: "hip20", diff: 400, q: "Qual è il vero nome di Jay-Z?", options: ["Shawn Carter", "Calvin Broadus", "Curtis Jackson", "Dwayne Carter"], audio: ["Jay-Z", "Empire State of Mind"] },
      { id: "hip21", diff: 500, q: "Come si intitola l'album di Dr. Dre del 1992?", options: ["The Chronic", "2001", "Doggystyle", "Compton"], audio: ["Dr. Dre", "Nuthin' but a 'G' Thang"] },
      { id: "hip22", diff: 500, q: "Chi si è esibito nell'intervallo del Super Bowl LIX, nel 2025?", options: ["Kendrick Lamar", "Drake", "Eminem", "Travis Scott"], audio: ["Kendrick Lamar", "Not Like Us"] },
      { id: "hip23", diff: 500, q: "In quale via del Bronx si tenne la festa del 1973 considerata la nascita dell'hip hop?", options: ["Sedgwick Avenue", "Grand Concourse", "Lenox Avenue", "Flatbush Avenue"], audio: ["Grandmaster Flash", "The Message"] },
      { id: "hip24", diff: 500, q: "In che anno uscì «The Message» di Grandmaster Flash and the Furious Five?", options: ["1982", "1979", "1986", "1975"], audio: ["Grandmaster Flash", "The Message"] },
      { id: "hip25", diff: 500, q: "Quanti album in studio pubblicò The Notorious B.I.G. mentre era in vita?", options: ["1", "2", "3", "4"], audio: ["The Notorious B.I.G.", "Big Poppa"] }
    ]
  },
  {
    category: "Pop Internazionale",
    questions: [
      { id: "ppi01", diff: 100, q: "Chi canta «Bad Guy»?", options: ["Billie Eilish", "Olivia Rodrigo", "Dua Lipa", "Lorde"], audio: ["Billie Eilish", "bad guy"] },
      { id: "ppi02", diff: 100, q: "Chi canta «Shape of You»?", options: ["Ed Sheeran", "Shawn Mendes", "Sam Smith", "Lewis Capaldi"], audio: ["Ed Sheeran", "Shape of You"] },
      { id: "ppi03", diff: 100, q: "Chi canta «Blinding Lights»?", options: ["The Weeknd", "Bruno Mars", "Drake", "Post Malone"], audio: ["The Weeknd", "Blinding Lights"] },
      { id: "ppi04", diff: 100, q: "Quale tour di Taylor Swift è il più redditizio della storia?", options: ["The Eras Tour", "Reputation Stadium Tour", "1989 World Tour", "Red Tour"], audio: ["Taylor Swift", "Shake It Off"] },
      { id: "ppi05", diff: 100, q: "Chi canta «Flowers» (2023)?", options: ["Miley Cyrus", "Selena Gomez", "Demi Lovato", "Ariana Grande"], audio: ["Miley Cyrus", "Flowers"] },
      { id: "ppi06", diff: 200, q: "Chi canta «Espresso» (2024)?", options: ["Sabrina Carpenter", "Ariana Grande", "Olivia Rodrigo", "Tate McRae"], audio: ["Sabrina Carpenter", "Espresso"] },
      { id: "ppi07", diff: 200, q: "Da quale isola viene Rihanna?", options: ["Barbados", "Giamaica", "Trinidad", "Bahamas"], audio: ["Rihanna", "Umbrella"] },
      { id: "ppi08", diff: 200, q: "Come si chiama il fratello e produttore di Billie Eilish?", options: ["Finneas", "Jack Antonoff", "Max Martin", "Benny Blanco"], audio: ["Billie Eilish", "ocean eyes"] },
      { id: "ppi09", diff: 200, q: "In quale gruppo è diventato famoso Harry Styles?", options: ["One Direction", "Take That", "The Wanted", "5 Seconds of Summer"], audio: ["Harry Styles", "As It Was"] },
      { id: "ppi10", diff: 200, q: "Chi canta «Rolling in the Deep»?", options: ["Adele", "Amy Winehouse", "Duffy", "Florence Welch"], audio: ["Adele", "Rolling in the Deep"] },
      { id: "ppi11", diff: 300, q: "Chi canta «drivers license» (2021)?", options: ["Olivia Rodrigo", "Billie Eilish", "Gracie Abrams", "Conan Gray"], audio: ["Olivia Rodrigo", "drivers license"] },
      { id: "ppi12", diff: 300, q: "Con chi canta Bruno Mars in «APT.» (2024)?", options: ["Rosé", "Lisa", "Jennie", "Jisoo"], audio: ["ROSÉ", "APT."] },
      { id: "ppi13", diff: 300, q: "Per quale canzone Lady Gaga ha vinto l'Oscar nel 2019?", options: ["Shallow", "Til It Happens to You", "Always Remember Us This Way", "Hold My Hand"], audio: ["Lady Gaga", "Poker Face"] },
      { id: "ppi14", diff: 300, q: "Come si intitola l'album di Dua Lipa del 2020?", options: ["Future Nostalgia", "Radical Optimism", "Dua Lipa", "Levitating"], audio: ["Dua Lipa", "Don't Start Now"] },
      { id: "ppi15", diff: 300, q: "Chi canta «thank u, next»?", options: ["Ariana Grande", "Sabrina Carpenter", "Halsey", "Camila Cabello"], audio: ["Ariana Grande", "thank u, next"] },
      { id: "ppi16", diff: 400, q: "Qual è il vero nome di Lady Gaga?", options: ["Stefani Germanotta", "Robyn Fenty", "Katheryn Hudson", "Alecia Moore"], audio: ["Lady Gaga", "Bad Romance"] },
      { id: "ppi17", diff: 400, q: "Chi canta «...Baby One More Time» (1998)?", options: ["Britney Spears", "Christina Aguilera", "Jessica Simpson", "Mandy Moore"], audio: ["Britney Spears", "...Baby One More Time"] },
      { id: "ppi18", diff: 400, q: "Chi ha vinto per primo 4 Grammy come album dell'anno?", options: ["Taylor Swift", "Adele", "Beyoncé", "Billie Eilish"], audio: ["Taylor Swift", "Anti-Hero"] },
      { id: "ppi19", diff: 400, q: "Di che colore è la copertina dell'album «Brat» di Charli XCX?", options: ["Verde lime", "Rosa", "Nero", "Arancione"], audio: ["Charli xcx", "360"] },
      { id: "ppi20", diff: 400, q: "In quale gruppo K-pop cantano Jungkook e V?", options: ["BTS", "EXO", "Stray Kids", "SEVENTEEN"], audio: ["BTS", "Dynamite"] },
      { id: "ppi21", diff: 500, q: "Chi ha firmato «Uptown Funk» insieme a Bruno Mars?", options: ["Mark Ronson", "Pharrell Williams", "Calvin Harris", "Diplo"], audio: ["Mark Ronson", "Uptown Funk"] },
      { id: "ppi22", diff: 500, q: "Con quale album Beyoncé ha vinto il Grammy come album dell'anno nel 2025?", options: ["Cowboy Carter", "Renaissance", "Lemonade", "Beyoncé"], audio: ["Beyoncé", "Texas Hold 'Em"] },
      { id: "ppi23", diff: 500, q: "In quale serie di Nickelodeon ha recitato Ariana Grande?", options: ["Victorious", "iCarly", "Drake & Josh", "Zoey 101"], audio: ["Ariana Grande", "7 rings"] },
      { id: "ppi24", diff: 500, q: "Qual è stato il primo brano a superare 3 miliardi di ascolti su Spotify?", options: ["Shape of You", "Blinding Lights", "Dance Monkey", "Someone You Loved"] },
      { id: "ppi25", diff: 500, q: "Qual è il vero nome di Bruno Mars?", options: ["Peter Gene Hernandez", "Bruno Mazzeo", "Peter Mars Romano", "Bruno Gene Lopez"], audio: ["Bruno Mars", "Just the Way You Are"] }
    ]
  },
  {
    category: "Pop Italiano",
    questions: [
      { id: "pit01", diff: 100, q: "Chi ha vinto Sanremo 2024 con «La noia»?", options: ["Angelina Mango", "Annalisa", "Geolier", "Loredana Bertè"], audio: ["Angelina Mango", "La noia"] },
      { id: "pit02", diff: 100, q: "Chi ha vinto Sanremo 2023 con «Due vite»?", options: ["Marco Mengoni", "Ultimo", "Lazza", "Tananai"], audio: ["Marco Mengoni", "Due vite"] },
      { id: "pit03", diff: 100, q: "Con quale canzone Laura Pausini vinse tra le Nuove Proposte di Sanremo 1993?", options: ["La solitudine", "Strani amori", "Non c'è", "Incancellabile"], audio: ["Laura Pausini", "Strani amori"] },
      { id: "pit04", diff: 100, q: "Chi canta «Mon amour» (2023)?", options: ["Annalisa", "Elodie", "Emma", "Baby K"], audio: ["Annalisa", "Mon amour"] },
      { id: "pit05", diff: 100, q: "Chi canta «Tuta gold»?", options: ["Mahmood", "Blanco", "Irama", "Tananai"], audio: ["Mahmood", "Tuta gold"] },
      { id: "pit06", diff: 200, q: "Insieme a chi Mahmood ha vinto Sanremo 2022 con «Brividi»?", options: ["Blanco", "Sangiovanni", "Irama", "Rkomi"], audio: ["Mahmood", "Brividi"] },
      { id: "pit07", diff: 200, q: "Con quale brano Mahmood ha vinto Sanremo 2019?", options: ["Soldi", "Brividi", "Tuta gold", "Rapide"], audio: ["Mahmood", "Barrio"] },
      { id: "pit08", diff: 200, q: "Chi ha vinto Sanremo 2025?", options: ["Olly", "Lucio Corsi", "Brunori Sas", "Fedez"], audio: ["Olly", "Balorda nostalgia"] },
      { id: "pit09", diff: 200, q: "In che anno si è tenuto il concerto record di Vasco Rossi a Modena Park?", options: ["2017", "2014", "2019", "2011"], audio: ["Vasco Rossi", "Albachiara"] },
      { id: "pit10", diff: 200, q: "Chi canta «Pensiero stupendo»?", options: ["Patty Pravo", "Mina", "Ornella Vanoni", "Loredana Bertè"], audio: ["Patty Pravo", "Pensiero stupendo"] },
      { id: "pit11", diff: 300, q: "Chi canta «Rosso relativo»?", options: ["Tiziano Ferro", "Nek", "Max Pezzali", "Biagio Antonacci"], audio: ["Tiziano Ferro", "Rosso relativo"] },
      { id: "pit12", diff: 300, q: "Qual è il nome d'arte di Lorenzo Cherubini?", options: ["Jovanotti", "Ligabue", "Vasco", "Cremonini"], audio: ["Jovanotti", "L'ombelico del mondo"] },
      { id: "pit13", diff: 300, q: "Da quale città viene Ultimo?", options: ["Roma", "Napoli", "Firenze", "Bologna"], audio: ["Ultimo", ""] },
      { id: "pit14", diff: 300, q: "In che anno i Måneskin hanno vinto Sanremo?", options: ["2021", "2019", "2020", "2022"], audio: ["Måneskin", "Zitti e buoni"] },
      { id: "pit15", diff: 300, q: "Chi canta «Sesso e samba» (2024)?", options: ["Tony Effe e Gaia", "Elodie e Achille Lauro", "Annalisa e Tananai", "Fedez e Annalisa"], audio: ["Tony Effe", "Sesso e samba"] },
      { id: "pit16", diff: 400, q: "Chi ha scritto «La donna cannone»?", options: ["Francesco De Gregori", "Lucio Dalla", "Fabrizio De André", "Antonello Venditti"], audio: ["Francesco De Gregori", "La donna cannone"] },
      { id: "pit17", diff: 400, q: "In quale città è nata Elodie?", options: ["Roma", "Milano", "Napoli", "Torino"], audio: ["Elodie", "Andromeda"] },
      { id: "pit18", diff: 400, q: "Chi canta «Una vita in vacanza» (2018)?", options: ["Lo Stato Sociale", "Thegiornalisti", "The Kolors", "Ex-Otago"], audio: ["Lo Stato Sociale", "Una vita in vacanza"] },
      { id: "pit19", diff: 400, q: "Con quale brano Marco Mengoni vinse Sanremo 2013?", options: ["L'essenziale", "Due vite", "Guerriero", "Esseri umani"], audio: ["Marco Mengoni", "Guerriero"] },
      { id: "pit20", diff: 400, q: "Chi ha scritto «Caruso» (1986)?", options: ["Lucio Dalla", "Gino Paoli", "Pino Daniele", "Francesco De Gregori"], audio: ["Lucio Dalla", "Caruso"] },
      { id: "pit21", diff: 500, q: "In che anno «Nel blu dipinto di blu» vinse Sanremo?", options: ["1958", "1962", "1955", "1966"], audio: ["Domenico Modugno", "Nel blu dipinto di blu"] },
      { id: "pit22", diff: 500, q: "Chi ha scritto «Il cielo in una stanza»?", options: ["Gino Paoli", "Luigi Tenco", "Bruno Lauzi", "Umberto Bindi"], audio: ["Mina", "Il cielo in una stanza"] },
      { id: "pit23", diff: 500, q: "Quale cantante italiana ha vinto un Grammy nel 2006?", options: ["Laura Pausini", "Elisa", "Giorgia", "Gianna Nannini"], audio: ["Laura Pausini", "Io canto"] },
      { id: "pit24", diff: 500, q: "Con quale canzone Eros Ramazzotti vinse Sanremo 1986?", options: ["Adesso tu", "Terra promessa", "Una storia importante", "Più bella cosa"], audio: ["Eros Ramazzotti", "Cose della vita"] },
      { id: "pit25", diff: 500, q: "In che anno Morandi, Ruggeri e Tozzi vinsero Sanremo con «Si può dare di più»?", options: ["1987", "1984", "1991", "1995"], audio: ["Gianni Morandi", "Si può dare di più"] }
    ]
  },
  {
    category: "Underground",
    questions: [
      { id: "und01", diff: 100, q: "Da quale quartiere di New York viene il Wu-Tang Clan?", options: ["Staten Island", "Bronx", "Queens", "Harlem"], audio: ["Wu-Tang Clan", "Protect Ya Neck"] },
      { id: "und02", diff: 100, q: "Quale rapper si esibiva sempre con una maschera di metallo?", options: ["MF DOOM", "Tyler, the Creator", "Ghostface Killah", "Madlib"], audio: ["MF DOOM", "Rhymes Like Dimes"] },
      { id: "und03", diff: 100, q: "Vero o falso: i Colle der Fomento sono un gruppo hip hop di Roma.", options: ["Vero", "Falso"], answer: 0, audio: ["Colle der Fomento", ""] },
      { id: "und04", diff: 100, q: "Di chi è «C.R.E.A.M.»?", options: ["Wu-Tang Clan", "Mobb Deep", "Gang Starr", "A Tribe Called Quest"], audio: ["Wu-Tang Clan", "C.R.E.A.M."] },
      { id: "und05", diff: 100, q: "Dove girava soprattutto il rap italiano delle origini, nei primi anni '90?", options: ["Nei centri sociali", "Negli stadi", "Nei teatri lirici", "Nei talent show"], audio: ["Assalti Frontali", ""] },
      { id: "und06", diff: 200, q: "Chi è il leader e produttore del Wu-Tang Clan?", options: ["RZA", "GZA", "Method Man", "Raekwon"], audio: ["Wu-Tang Clan", "Bring da Ruckus"] },
      { id: "und07", diff: 200, q: "Quali due rapper formano i Run the Jewels?", options: ["El-P e Killer Mike", "MF DOOM e Madlib", "Mos Def e Talib Kweli", "Guru e DJ Premier"], audio: ["Run the Jewels", "Legend Has It"] },
      { id: "und08", diff: 200, q: "Come si chiama il duo di Mos Def e Talib Kweli?", options: ["Black Star", "Blackalicious", "Black Sheep", "Black Moon"], audio: ["Black Star", "Definition"] },
      { id: "und09", diff: 200, q: "Quale coppia formava i Gang Starr?", options: ["Guru e DJ Premier", "Pete Rock e CL Smooth", "Eric B. e Rakim", "Prodigy e Havoc"], audio: ["Gang Starr", "Mass Appeal"] },
      { id: "und10", diff: 200, q: "Come si chiama il duo di MF DOOM e Madlib?", options: ["Madvillain", "Czarface", "Jaylib", "Run the Jewels"], audio: ["Madvillain", "All Caps"] },
      { id: "und11", diff: 300, q: "Quale album dei Colle der Fomento è uscito nel 1999?", options: ["Odio pieno", "Anima e ghiaccio", "Adversus", "Scienza doppia H"], audio: ["Colle der Fomento", ""] },
      { id: "und12", diff: 300, q: "Da quale città vengono gli Atmosphere?", options: ["Minneapolis", "Chicago", "Detroit", "Seattle"], audio: ["Atmosphere", "Sunshine"] },
      { id: "und13", diff: 300, q: "Su quale etichetta, fondata da Peanut Butter Wolf, è uscito «Madvillainy»?", options: ["Stones Throw", "Rawkus", "Def Jux", "Rhymesayers"], audio: ["Madvillain", "Accordion"] },
      { id: "und14", diff: 300, q: "Da quale crew romana vengono Noyz Narcos e Chicoria?", options: ["Truceklan", "Club Dogo", "Machete", "Cor Veleno"], audio: ["Noyz Narcos", ""] },
      { id: "und15", diff: 300, q: "Come si chiama l'alter ego di Madlib dalla voce acuta?", options: ["Quasimoto", "Viktor Vaughn", "King Geedorah", "Doctor Octagon"], audio: ["Madlib", ""] },
      { id: "und16", diff: 400, q: "Come si intitola il primo album solista di MF DOOM (1999)?", options: ["Operation: Doomsday", "Mm..Food", "Born Like This", "Madvillainy"], audio: ["MF DOOM", "Rapp Snitch Knishes"] },
      { id: "und17", diff: 400, q: "Quale produttore ha realizzato «The Cold Vein» dei Cannibal Ox?", options: ["El-P", "RJD2", "Madlib", "J Dilla"], audio: ["Cannibal Ox", "Iron Galaxy"] },
      { id: "und18", diff: 400, q: "Di quale storico gruppo faceva parte Kaos One?", options: ["Radical Stuff", "Sangue Misto", "Otierre", "Assalti Frontali"], audio: ["Kaos One", ""] },
      { id: "und19", diff: 400, q: "Quale gruppo di Oakland ha pubblicato «93 'til Infinity»?", options: ["Souls of Mischief", "Digital Underground", "Too Short", "The Coup"], audio: ["Souls of Mischief", "93 'til Infinity"] },
      { id: "und20", diff: 400, q: "Quale collettivo di Buffalo comprende Westside Gunn e Conway the Machine?", options: ["Griselda", "Odd Future", "Pro Era", "Flatbush Zombies"], audio: ["Westside Gunn", ""] },
      { id: "und21", diff: 500, q: "Quale rapper underground di Brownsville è stato capitano dei vigili del fuoco di New York?", options: ["Ka", "Roc Marciano", "Billy Woods", "Mach-Hommy"], audio: ["Ka", ""] },
      { id: "und22", diff: 500, q: "Chi comprò nel 2015 l'unica copia dell'album del Wu-Tang «Once Upon a Time in Shaolin»?", options: ["Martin Shkreli", "Elon Musk", "Drake", "Jeff Bezos"], audio: ["Wu-Tang Clan", "Triumph"] },
      { id: "und23", diff: 500, q: "Come si chiamava il gruppo di MF DOOM prima della carriera solista?", options: ["KMD", "Company Flow", "Black Moon", "Organized Konfusion"], audio: ["MF DOOM", "Hey!"] },
      { id: "und24", diff: 500, q: "Quale gruppo era formato da El-P, Bigg Jus e Mr. Len?", options: ["Company Flow", "Cannibal Ox", "Anti-Pop Consortium", "Dälek"], audio: ["Run the Jewels", "Close Your Eyes (And Count to F**k)"] },
      { id: "und25", diff: 500, q: "Di quale città era Joe Cassano, pioniere del rap italiano scomparso nel 1999?", options: ["Bologna", "Milano", "Torino", "Roma"], audio: ["Joe Cassano", ""] }
    ]
  }
];
