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
  bottega: { nome: 'Generatori', serve: 'Immagini che si creano da sole: pattern, cosmo, cristalli, flussi… Mettile una dopo l’altra come una ricetta.' },
  genera: { nome: 'Effetti speciali', serve: 'Sigilli, scritte gotiche, cromo, inchiostri e decori in alta risoluzione.' },
  shapes: { nome: 'Forme', serve: 'Frecce, stelle, fumetti, cornici e altre forme pronte.' },
  icons: { nome: 'Icone', serve: 'Piccoli disegni semplici: cuori, case, telefoni, frecce…' },
  fonts: { nome: 'Caratteri', serve: 'Centinaia di caratteri per i testi. Clicca per usarne uno.' },
  textures: { nome: 'Texture', serve: 'Superfici come carta, grana e metallo, da mettere sopra o dentro gli oggetti.' },
  bricolage: { nome: 'Ritagli', serve: 'Macchie, strappi e pezzi di carta per fare collage.' },
  pack: { nome: 'Pack', serve: 'Raccolte di immagini aggiunte da te.' },
}
