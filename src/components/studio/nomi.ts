/**
 * Il dizionario dell'editor: un nome semplice per ogni strumento e comando, una frase su «a cosa serve» e una su
 * «come si usa», più il tasto se c'è. L'interfaccia legge i nomi da qui, così si chiamano allo stesso modo
 * nella barra, nei suggerimenti, nei menù e nella guida.
 *
 * Regole di scrittura: parole di tutti i giorni, niente inglese se c'è l'italiano, frasi corte all'imperativo
 * («Trascina…», «Clicca…»). Un tasto si scrive solo se funziona davvero (vedi la tastiera in creative-studio.tsx).
 */

export interface Voce {
  nome: string
  /** a cosa serve, in una frase */
  serve: string
  /** come si usa, in una frase */
  uso?: string
  /** scorciatoia da tastiera, se esiste */
  tasto?: string
}

export type StrumentoId = 'select' | 'lasso' | 'text' | 'rect' | 'circle' | 'polygon' | 'star' | 'line' | 'pen' | 'pencil' | 'eraser' | 'image' | 'scissors'

export const STRUMENTI: Record<StrumentoId, Voce> = {
  select: { nome: 'Seleziona', serve: 'Prendi, sposta, ingrandisci e ruota quello che c’è sul foglio.', uso: 'Clicca su un oggetto. Trascina gli angoli per cambiare misura.', tasto: 'V' },
  lasso: { nome: 'Lazo', serve: 'Seleziona più oggetti disegnando un contorno libero attorno.', uso: 'Tieni premuto e disegna un giro attorno agli oggetti.', tasto: 'A' },
  rect: { nome: 'Rettangolo', serve: 'Disegna rettangoli e quadrati.', uso: 'Trascina sul foglio. Con Maiuscolo resta un quadrato.', tasto: 'R' },
  circle: { nome: 'Cerchio', serve: 'Disegna cerchi ed ellissi.', uso: 'Trascina sul foglio.', tasto: 'C' },
  polygon: { nome: 'Poligono', serve: 'Disegna triangoli, esagoni e altre forme con i lati dritti.', uso: 'Trascina sul foglio. Il numero dei lati si cambia nel pannello Forme.' },
  star: { nome: 'Stella', serve: 'Disegna stelle con quante punte vuoi.', uso: 'Trascina sul foglio. Punte e rientro si cambiano nel pannello Forme.' },
  line: { nome: 'Linea', serve: 'Disegna linee dritte e frecce.', uso: 'Trascina da un punto all’altro.', tasto: 'L' },
  pen: { nome: 'Penna', serve: 'Disegna curve precise, punto per punto.', uso: 'Clicca per mettere un punto, trascina per curvare. Invio per finire.', tasto: 'F' },
  pencil: { nome: 'Pennello', serve: 'Disegna a mano libera, come su carta.', uso: 'Tieni premuto e disegna. Pennelli e spessore in alto.', tasto: 'P' },
  eraser: { nome: 'Gomma', serve: 'Cancella parti di un disegno fatto a mano.', uso: 'Passa sopra quello che vuoi togliere.', tasto: 'E' },
  scissors: { nome: 'Forbici', serve: 'Taglia una linea o una forma in due pezzi.', uso: 'Clicca sul bordo nel punto in cui tagliare.', tasto: 'X' },
  text: { nome: 'Testo', serve: 'Scrivi titoli e paragrafi.', uso: 'Clicca sul foglio e scrivi. Carattere e misura in alto.', tasto: 'T' },
  image: { nome: 'Immagine', serve: 'Metti una tua foto o un disegno sul foglio.', uso: 'Scegli un file, oppure trascinalo direttamente sul foglio.', tasto: 'I' },
}

/** la barra degli strumenti, a gruppi: il nome del gruppo è scritto per intero */
export const GRUPPI_STRUMENTI: { nome: string; strumenti: StrumentoId[] }[] = [
  { nome: 'Seleziona', strumenti: ['select', 'lasso'] },
  { nome: 'Forme', strumenti: ['rect', 'circle', 'polygon', 'star', 'line'] },
  { nome: 'Disegna', strumenti: ['pen', 'pencil', 'eraser', 'scissors'] },
  { nome: 'Aggiungi', strumenti: ['text', 'image'] },
]

/** comandi fuori dalla barra degli strumenti */
export const COMANDI = {
  tavola: { nome: 'Tavola', serve: 'Aggiungi un foglio nuovo con una misura pronta: post, storia, A4, presentazione…', uso: 'Scegli il formato dall’elenco.' },
  nuovo: { nome: 'Nuovo', serve: 'Inizia un progetto nuovo, vuoto.', tasto: 'Ctrl+N' },
  progetti: { nome: 'I tuoi progetti', serve: 'Apri un progetto salvato o cambiane il nome.' },
  salva: { nome: 'Salva', serve: 'Salva il progetto in questo dispositivo.', tasto: 'Ctrl+S' },
  esporta: { nome: 'Esporta', serve: 'Scarica il lavoro come immagine (PNG, JPG), vettoriale (SVG), PDF o video.', uso: 'Scegli il formato e la qualità.' },
  pubblica: { nome: 'Pubblica', serve: 'Prepara le tavole per social, newsletter e video, con i testi già pronti.', uso: 'Serve almeno una tavola sul foglio.' },
  aiuto: { nome: 'Aiuto', serve: 'La guida: cosa c’è nello Studio e come si usa ogni parte.' },
  annulla: { nome: 'Annulla', serve: 'Torna indietro di un passo.', tasto: 'Ctrl+Z' },
  ripeti: { nome: 'Ripeti', serve: 'Rifai il passo che hai annullato.', tasto: 'Ctrl+Y' },
  zoomMeno: { nome: 'Rimpicciolisci', serve: 'Vedi il foglio più piccolo.' },
  zoomPiu: { nome: 'Ingrandisci', serve: 'Vedi il foglio più grande.' },
  adatta: { nome: 'Adatta allo schermo', serve: 'Mostra tutte le tavole intere.', tasto: 'Ctrl+0' },
  griglia: { nome: 'Griglia', serve: 'Mostra una quadrettatura per allineare a occhio.', tasto: 'G' },
  aggancia: { nome: 'Calamita', serve: 'Gli oggetti si attaccano alla griglia quando li sposti.', uso: 'Accendila e sposta un oggetto: scatta da un quadretto all’altro.' },
  righelli: { nome: 'Righelli', serve: 'Mostra i righelli con le misure sui bordi.' },
  colonne: { nome: 'Colonne', serve: 'Mostra le colonne e i margini della tavola, come in una rivista.' },
  organico: { nome: 'A mano', serve: 'Fa sembrare la forma selezionata disegnata a mano, con il tratto un po’ irregolare.', uso: 'Seleziona una forma e accendilo.' },
  gravita: { nome: 'Gravità', serve: 'Gli oggetti cadono e rimbalzano come oggetti veri. Per giocare o per composizioni casuali.', uso: 'Accendila e guarda cadere gli oggetti; spegnila per fermarli.' },
  animazione: { nome: 'Animazione', serve: 'Apre la linea del tempo per far muovere gli oggetti.', uso: 'Scegli un oggetto, poi un movimento pronto o registra i tuoi.' },
  livelli: { nome: 'Livelli', serve: 'L’elenco di tutto quello che c’è sul foglio, dal più alto al più basso.', uso: 'Trascina per cambiare l’ordine; l’occhio nasconde, il lucchetto blocca.' },
  proprieta: { nome: 'Modifica', serve: 'Colori, misure ed effetti dell’oggetto selezionato.' },
  libreria: { nome: 'Libreria', serve: 'Modelli pronti, generatori, forme, icone, caratteri e texture da mettere sul foglio.' },
} satisfies Record<string, Voce>
export type ComandoId = keyof typeof COMANDI

/** le famiglie degli effetti (FX_CATS in fx/catalog.ts): nome e spiegazione per chi non le conosce */
export const FAMIGLIE_EFFETTI: Record<string, Voce> = {
  '3D': { nome: '3D', serve: 'La forma diventa un oggetto solido: cromo, oro, vetro, plastica.' },
  Generativo: { nome: 'Fondi generati', serve: 'Riempimenti di colore che si creano da soli: sfumature, aurore, marmo.' },
  Stile: { nome: 'Ombre e bordi', serve: 'Ombre, bagliori, contorni e rilievi, come gli stili di Photoshop.' },
  Testo: { nome: 'Effetti per testo', serve: 'Neon, eco, scritte vuote, ombre lunghe e glitch per i titoli.' },
  Luce: { nome: 'Luce', serve: 'Bagliori, raggi e luci che entrano nella foto.' },
  Ottica: { nome: 'Sfocature', serve: 'Sfocature come in fotografia: miniatura, movimento, zoom.' },
  Stampa: { nome: 'Stampa', serve: 'L’aspetto della stampa vera: retino, risograph, serigrafia, puntini.' },
  Colore: { nome: 'Colore', serve: 'Cambia i colori: mappa di colori, pochi colori piatti.' },
  Foto: { nome: 'Foto', serve: 'Effetti fotografici e materici.' },
  Distorsione: { nome: 'Deforma', serve: 'Onde, vortici, lenti, mosaici e colori sfasati.' },
  Schermo: { nome: 'Vecchi schermi', serve: 'L’aspetto di videocassette e televisori a tubo.' },
}

/** le schede della Libreria, nell'ordine in cui si mostrano */
export type SchedaLibreria = 'modelli' | 'bottega' | 'genera' | 'shapes' | 'icons' | 'fonts' | 'textures' | 'bricolage' | 'pack'
export const SCHEDE_LIBRERIA: Record<SchedaLibreria, Voce> = {
  modelli: { nome: 'Modelli', serve: 'Tavole già impaginate: scrivi il tuo testo e premi «Crea».' },
  bottega: { nome: 'Generatori', serve: 'Immagini ed elementi che si creano da soli: ornamenti e rosoni a tratto continuo, muffa, alberi, e altri ancora… Apri una scheda: solo l’elemento o con il fondo, il seme e tutte le regolazioni. In cima, Copibolo fa una tavola intera da un titolo.' },
  genera: { nome: 'Effetti speciali', serve: 'Sigilli, scritte gotiche, cromo, inchiostri e decori in alta risoluzione.' },
  shapes: { nome: 'Forme', serve: 'Frecce, stelle, fumetti, cornici e altre forme pronte.' },
  icons: { nome: 'Icone', serve: 'Piccoli disegni semplici: cuori, case, telefoni, frecce…' },
  fonts: { nome: 'Caratteri', serve: 'Centinaia di caratteri per i testi. Clicca per usarne uno.' },
  textures: { nome: 'Texture', serve: 'Superfici come carta, grana e metallo, da mettere sopra o dentro gli oggetti.' },
  bricolage: { nome: 'Ritagli', serve: 'Macchie, strappi e pezzi di carta per fare collage.' },
  pack: { nome: 'Pack', serve: 'Raccolte di immagini aggiunte da te.' },
}

/** voci della barra dei menù (menu/costruisci.ts): nome, a cosa serve, tasto solo se funziona */
export const VOCI_MENU = {
  // File
  nuovo: { nome: 'Nuovo progetto', serve: 'Comincia un progetto vuoto, con una tavola bianca.' },
  progetti: { nome: 'I miei progetti…', serve: 'Apri un progetto salvato in questo computer.' },
  salva: { nome: 'Salva', serve: 'Salva il progetto in questo computer.', tasto: 'Ctrl+S' },
  tavolaNuova: { nome: 'Aggiungi una tavola', serve: 'Un foglio nuovo con una misura pronta: post, storia, A4, biglietto…' },
  ordinaTavole: { nome: 'Metti in ordine le tavole', serve: 'Allinea tutte le tavole in fila o in griglia.' },
  importaImmagine: { nome: 'Importa un’immagine…', serve: 'Metti sul foglio una foto o un disegno dal computer (PNG, JPG, SVG, WebP).' },
  esporta: { nome: 'Esporta…', serve: 'Salva le tavole come immagine o PDF: scegli cosa, il tipo di file e la dimensione.' },
  esportaSubito: { nome: 'Esporta subito tutte le tavole', serve: 'Un clic: tutte le tavole nel tipo di file scelto, a dimensione doppia.' },
  pubblica: { nome: 'Pubblica…', serve: 'Prepara le tavole per i social, il sito o la newsletter.' },
  // Modifica
  annulla: { nome: 'Annulla', serve: 'Torna indietro di un passo.', tasto: 'Ctrl+Z' },
  ripeti: { nome: 'Ripeti', serve: 'Rifai il passo che hai annullato.', tasto: 'Ctrl+Y' },
  taglia: { nome: 'Taglia', serve: 'Toglie l’elemento e lo tiene da parte per incollarlo altrove.', tasto: 'Ctrl+X' },
  copia: { nome: 'Copia', serve: 'Tiene da parte una copia dell’elemento.', tasto: 'Ctrl+C' },
  incolla: { nome: 'Incolla', serve: 'Mette sul foglio quello che hai copiato o tagliato.', tasto: 'Ctrl+V' },
  duplica: { nome: 'Duplica', serve: 'Fa subito una copia accanto all’originale.', tasto: 'Ctrl+D' },
  elimina: { nome: 'Elimina', serve: 'Toglie gli elementi scelti.', tasto: 'Canc' },
  selezionaTutto: { nome: 'Seleziona tutto', serve: 'Sceglie tutti gli elementi del foglio.', tasto: 'Ctrl+A' },
  deseleziona: { nome: 'Deseleziona', serve: 'Non scegliere più niente.', tasto: 'Esc' },
  // Oggetto
  ordine: { nome: 'Sopra e sotto', serve: 'Porta un elemento davanti o dietro agli altri.' },
  primo: { nome: 'Porta davanti a tutto', serve: 'L’elemento va sopra tutti gli altri.', tasto: 'Ctrl+]' },
  avanti: { nome: 'Porta avanti di uno', serve: 'L’elemento sale di un posto.', tasto: ']' },
  indietro: { nome: 'Porta indietro di uno', serve: 'L’elemento scende di un posto (mai sotto la tavola).', tasto: '[' },
  fondo: { nome: 'Porta dietro a tutto', serve: 'L’elemento va sotto gli altri, appena sopra la tavola.', tasto: 'Ctrl+[' },
  allinea: { nome: 'Allinea', serve: 'Un elemento si allinea alla tavola; più elementi si allineano fra loro.' },
  alSinistra: { nome: 'A sinistra', serve: 'Allinea i bordi di sinistra.' },
  alCentroO: { nome: 'Al centro (in orizzontale)', serve: 'Allinea i centri, da sinistra a destra.' },
  alDestra: { nome: 'A destra', serve: 'Allinea i bordi di destra.' },
  alAlto: { nome: 'In alto', serve: 'Allinea i bordi in alto.' },
  alCentroV: { nome: 'Al centro (in verticale)', serve: 'Allinea i centri, dall’alto in basso.' },
  alBasso: { nome: 'In basso', serve: 'Allinea i bordi in basso.' },
  distribuisci: { nome: 'Distribuisci', serve: 'Mette spazi uguali fra tre o più elementi.' },
  distO: { nome: 'Spazi uguali in orizzontale', serve: 'Stessa distanza fra gli elementi, da sinistra a destra.' },
  distV: { nome: 'Spazi uguali in verticale', serve: 'Stessa distanza fra gli elementi, dall’alto in basso.' },
  raggruppa: { nome: 'Raggruppa', serve: 'Unisce gli elementi scelti: si spostano insieme.', tasto: 'Ctrl+G' },
  separa: { nome: 'Separa il gruppo', serve: 'Divide il gruppo nei suoi elementi.', tasto: 'Ctrl+Maiusc+G' },
  maschera: { nome: 'Usa come ritaglio', serve: 'La forma più in alto diventa una finestra: si vede solo quello che c’è dentro.' },
  togliMaschera: { nome: 'Togli il ritaglio', serve: 'Rimette gli elementi come prima del ritaglio.' },
  capovolgi: { nome: 'Capovolgi', serve: 'Specchia l’elemento.' },
  capO: { nome: 'Da sinistra a destra', serve: 'Specchia in orizzontale.' },
  capV: { nome: 'Dall’alto in basso', serve: 'Specchia in verticale.' },
  ruota: { nome: 'Ruota', serve: 'Gira l’elemento di un quarto o di mezzo giro.' },
  ruotaD: { nome: '90° a destra', serve: 'Un quarto di giro in senso orario.' },
  ruotaS: { nome: '90° a sinistra', serve: 'Un quarto di giro in senso antiorario.' },
  ruota180: { nome: '180°', serve: 'Mezzo giro.' },
  blocca: { nome: 'Blocca', serve: 'L’elemento non si sposta più per sbaglio.' },
  sblocca: { nome: 'Sblocca', serve: 'L’elemento si può di nuovo spostare e ridimensionare.' },
  nascondi: { nome: 'Nascondi', serve: 'L’elemento non si vede (lo ritrovi in Livelli).' },
  mostraTutto: { nome: 'Mostra tutto', serve: 'Rimostra gli elementi nascosti.' },
  tracciato: { nome: 'Forme e linee', serve: 'Unisci, sottrai e intreccia forme; ammorbidisci le linee.' },
  unisci: { nome: 'Unisci le forme', serve: 'Due o più forme diventano una sola.' },
  sottrai: { nome: 'Sottrai', serve: 'La forma in alto buca quella sotto.' },
  interseca: { nome: 'Tieni solo l’incrocio', serve: 'Resta solo la parte dove le forme si sovrappongono.' },
  rilassa: { nome: 'Ammorbidisci la linea…', serve: 'Rende più morbida e regolare una linea disegnata a mano o con la penna.' },
  aMano: { nome: 'Aspetto disegnato a mano', serve: 'La forma sembra tracciata a mano, con un tratto irregolare.' },
  // Testo
  testoNuovo: { nome: 'Aggiungi un testo', serve: 'Poi clicca sul foglio e scrivi.', tasto: 'T' },
  carattere: { nome: 'Carattere e paragrafo…', serve: 'Carattere, grandezza, interlinea, allineamento del testo scelto.' },
  stiliTesto: { nome: 'Stili di testo pronti…', serve: 'Neon, cromo, gonfio, timbro… con un clic.' },
  impilato: { nome: 'Testo a blocchi…', serve: 'Parole una sopra l’altra che riempiono la tavola, come un manifesto.' },
  suLinea: { nome: 'Scrivi lungo una linea', serve: 'Il testo segue la forma di una linea: scegli un testo e una linea insieme.' },
  // Immagine
  ritaglia: { nome: 'Ritaglia la foto', serve: 'Tieni solo una parte della foto: trascina i bordi, poi Invio (anche col doppio clic sulla foto).' },
  togliSfondo: { nome: 'Togli lo sfondo', serve: 'Lascia solo il soggetto della foto, senza sfondo (funziona senza internet).' },
  vettoriale: { nome: 'Trasforma in disegno', serve: 'Ricava forme vettoriali dalla foto: si ingrandiscono senza sgranare.' },
  filtriFoto: { nome: 'Filtri pronti…', serve: 'Un clic cambia l’atmosfera dei colori.' },
  regolaFoto: { nome: 'Luce e colore…', serve: 'Esposizione, contrasto, calore, saturazione a mano.' },
  importaVideo: { nome: 'Importa un video…', serve: 'Metti sul foglio un video dal computer (MP4, WebM, MOV).' },
  modificaVideo: { nome: 'Modifica il video…', serve: 'Taglia, sistema l’audio e i sottotitoli del video scelto (anche col doppio clic sul video).' },
  esportaVideo: { nome: 'Esporta un video…', serve: 'Registra le tavole animate come video per Reel, Storie o YouTube: si apre «Pubblica».' },
  sottotitoli: { nome: 'Sottotitoli automatici', serve: 'Scrive i sottotitoli ascoltando l’audio del video (senza internet).' },
  // Effetti
  fxElemento: { nome: 'Effetti sull’elemento…', serve: 'Ombre, bagliori, 3D, retino… solo sull’elemento scelto.' },
  fxTavola: { nome: 'Effetti su tutta la tavola…', serve: 'Gli effetti valgono per tutta la tavola, in un livello a parte che puoi togliere quando vuoi.' },
  filtriSu: { nome: 'Filtri pronti', serve: 'Bianco e nero, pellicola, seppia… sull’elemento o su tutta la tavola.' },
  regolaSu: { nome: 'Luce e colore', serve: 'Esposizione, contrasto, colore a mano, sull’elemento o su tutta la tavola.' },
  suElemento: { nome: 'Sull’elemento scelto', serve: 'Solo sull’elemento selezionato.' },
  suTavola: { nome: 'Su tutta la tavola', serve: 'Su tutto quello che sta nella tavola, in un livello a parte.' },
  togliFxTavola: { nome: 'Togli gli effetti dalla tavola', serve: 'Elimina il livello «Effetti della tavola»: tutto torna com’era.' },
  laboratorio: { nome: 'Laboratorio (shader)…', serve: 'Effetti sperimentali in tempo reale con la scheda grafica.' },
  // Genera (Libreria)
  genModelli: { nome: 'Modelli pronti…', serve: 'Scegli uno stile e il tuo testo: le tavole si impaginano da sole.' },
  genGeneratori: { nome: 'Generatori…', serve: 'Ornamenti e rosoni (palmette, acanto, girali, stelle…), muffa, alberi e gli altri: ognuno con il seme e le sue regolazioni.' },
  genSpeciali: { nome: 'Effetti speciali…', serve: 'Ricette pronte: scritte, fondi e decorazioni generate.' },
  genForme: { nome: 'Forme…', serve: 'Forme geometriche, frecce, stelle e decorazioni.' },
  genIcone: { nome: 'Icone…', serve: 'Simboli semplici per spiegare al volo.' },
  genTexture: { nome: 'Texture…', serve: 'Carta, grana, metallo, sopra o dentro gli oggetti.' },
  genRitagli: { nome: 'Ritagli…', serve: 'Macchie, strappi e pezzi di carta per i collage.' },
  genPack: { nome: 'Pack…', serve: 'Le raccolte di immagini aggiunte da te.' },
  // Vista
  zoomPiu: { nome: 'Ingrandisci', serve: 'Avvicina il foglio.' },
  zoomMeno: { nome: 'Rimpicciolisci', serve: 'Allontana il foglio.' },
  adatta: { nome: 'Adatta allo schermo', serve: 'Mostra tutte le tavole per intero.', tasto: 'Ctrl+0' },
  realeVista: { nome: 'Grandezza reale (100%)', serve: 'Un pixel del foglio è un pixel dello schermo.' },
  schermoIntero: { nome: 'Schermo intero', serve: 'Usa tutto lo schermo; Esc per uscire.' },
  // Finestra
  pModifica: { nome: 'Modifica', serve: 'Il pannello per cambiare colori, misure ed effetti di quello che scegli.' },
  pLivelli: { nome: 'Livelli', serve: 'L’elenco di tutti gli elementi, dal più in alto al più in basso.' },
  pLibreria: { nome: 'Libreria', serve: 'Modelli, generatori, forme, icone, caratteri, texture.' },
  // Aiuto
  guida: { nome: 'Guida', serve: 'Come si usa lo Studio: strumenti, dove trovare cosa, tasti.' },
  benvenuto: { nome: 'Rivedi il benvenuto', serve: 'Le quattro pagine del primo avvio.' },
  tasti: { nome: 'Tasti utili…', serve: 'Tutti i tasti che funzionano, in un foglio solo.' },
  cerca: { nome: 'Cerca un comando…', serve: 'Scrivi cosa vuoi fare e premi Invio.', tasto: 'Ctrl+K' },
} satisfies Record<string, Voce>
export type VoceMenuId = keyof typeof VOCI_MENU
