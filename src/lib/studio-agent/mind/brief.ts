// Il brief della serie: prima di fare la prima tavola, si decide una volta sola cosa si dice (il messaggio), con quale
// idea visiva, e con quali vincoli (due caratteri, tre colori con un ruolo, le fusioni ammesse, quanti livelli, quanto
// vuoto, quanti trattamenti). Un designer umano parte da qui: i vincoli sono quello che fa sembrare una serie una serie.
// Il brief diventa lo stile attivo (hands/stile.ts), che ogni livello e ogni scritta poi rispettano.
import type { FaceId } from '@/components/studio/genera/fonts'
import type { Tone } from '@/components/studio/genera/recipes'
import type { Linguaggio } from './linguaggi'
import type { Fusione, StileSerie } from '../hands/stile'

// la famiglia di ogni carattere: per accoppiare un titolo a un testo che leggi (serif con sans, display con testo)
const SERIF = new Set<FaceId>(['corsivo', 'bodoni', 'fraunces', 'fraunces_corsivo', 'giovane', 'bagnard', 'redaction', 'redaction_corsivo', 'gloock', 'newsreader', 'dmserif', 'kalnia', 'bluu'])
const MONO = new Set<FaceId>(['mono', 'frammento', 'marziano', 'maggiore'])
const ROTTI = new Set<FaceId>(['gotico', 'pirata', 'grenze', 'stretto', 'punti', 'maggiore'])
// i caratteri da testo: si leggono anche piccoli
const TESTO_SANS: FaceId[] = ['lettura', 'lettura', 'familjen']
const TESTO_SERIF: FaceId[] = ['giovane', 'bagnard', 'newsreader']
const TESTO_MONO: FaceId[] = ['frammento']

/** il carattere del testo per un titolo: contrasto di famiglia, non due display */
export function testoPer(display: FaceId, r: () => number, monoOk = false): FaceId {
  const p = <T,>(a: T[]) => a[Math.floor(r() * a.length)]
  if (MONO.has(display)) return p(TESTO_SERIF)
  if (SERIF.has(display)) return monoOk && r() < 0.35 ? p(TESTO_MONO) : p(TESTO_SANS)
  if (ROTTI.has(display)) return p([...TESTO_SANS, ...TESTO_MONO])
  return monoOk && r() < 0.4 ? p(TESTO_MONO) : p(TESTO_SERIF)
}

// le fusioni che un linguaggio ammette: la maggior parte delle serie ne usa una o due
const FUSIONI: Record<string, Fusione[]> = {
  svizzero: ['source-over', 'multiply'], costruttivista: ['source-over', 'multiply'], riso: ['source-over', 'multiply', 'darken'],
  glitch: ['source-over', 'screen', 'lighten'], organico: ['source-over', 'screen', 'soft-light'], collage: ['source-over', 'multiply'],
  concettuale: ['source-over'], datapoesia: ['source-over', 'multiply'], acido: ['source-over', 'screen', 'overlay'],
  brutalista: ['source-over'], ornamento: ['source-over', 'multiply'], minimo: ['source-over'],
}
const RADI = new Set(['minimo', 'concettuale', 'svizzero'])
const FITTI = new Set(['acido', 'glitch', 'collage', 'brutalista', 'ornamento'])

export interface DatiBrief {
  L: Linguaggio
  tone: Tone
  colori: string[]
  display: FaceId
  titolo: string
  domanda?: string
  parole: string[]
  forma: string
  vuoto: number
  trattamento: boolean
}

/** il brief: una decisione, le sue ragioni dette */
/** chi sceglie fra opzioni equivalenti: il bandito (mind/bandito.ts) se c'è, altrimenti il caso */
export type Sceglitore = (decisione: string, opzioni: string[]) => string
export function faiBrief(d: DatiBrief, r: () => number, sceglie?: Sceglitore): StileSerie {
  const scelte: Record<string, string> = {}
  const decidi = (dec: string, opz: string[]) => { const x = sceglie ? sceglie(dec, opz) : opz[Math.floor(r() * opz.length)]; scelte[dec] = x; return x }
  const radici = [d.L.id, ...(d.L.radici ?? [])]
  const fitto = radici.some(x => FITTI.has(x)), rado = radici.some(x => RADI.has(x)) && !fitto
  const monoOk = radici.some(x => ['brutalista', 'datapoesia', 'glitch', 'svizzero'].includes(x))
  const display = d.display
  // il carattere del testo: la famiglia la decide il contrasto con il titolo, quale dentro la famiglia lo decide il bandito
  const cand = [...new Set(Array.from({ length: 8 }, () => testoPer(display, r, monoOk)))]
  const testo = decidi('testo', cand) as FaceId
  // fusioni: quelle del linguaggio (o delle sue radici), mai più di tre
  const fus = [...new Set(radici.flatMap(x => FUSIONI[x] ?? []))]
  const fusioni = (fus.length ? fus : ['source-over', 'multiply'] as Fusione[]).slice(0, 3)
  if (!fusioni.includes('source-over')) fusioni.unshift('source-over')
  // l'accento: uno dei colori della tavolozza lontano dal fondo, altrimenti quello del tono
  const accento = d.colori.find(c => c.toLowerCase() !== d.tone.bg.toLowerCase() && c.toLowerCase() !== d.tone.ink.toLowerCase()) ?? d.tone.acc
  const livelliMax = rado ? 4 : fitto ? 7 : 5 + Math.round(r())
  const vuoto = Math.max(d.vuoto, rado ? 0.45 : fitto ? 0.15 : 0.3)
  const trattamenti = !d.trattamento ? 0 : fitto ? 2 : rado ? 0 : 1
  const movimento: StileSerie['movimento'] = rado ? 'fermo' : fitto ? 'vivo' : 'lento'
  const scala = Number(decidi(`scala:${rado ? 'rado' : fitto ? 'fitto' : 'medio'}`, rado ? ['1.5', '1.618'] : fitto ? ['1.25', '1.333', '1.5'] : ['1.333', '1.5', '1.618']))
  // la sagoma: due impaginazioni per gli interni, che si alternano (un carosello ha un modello, non sette idee)
  const SAG: string[][] = rado ? [['colonna', 'blocco'], ['divaricato', 'blocco']] : fitto ? [['gigante', 'impilato'], ['divaricato', 'gigante'], ['impilato', 'colonna']] : [['blocco', 'divaricato'], ['colonna', 'divaricato'], ['blocco', 'colonna']]
  const modi = decidi(`sagoma:${rado ? 'rado' : fitto ? 'fitto' : 'medio'}`, SAG.map(x => x.join('/'))).split('/')
  // il passaggio fra le tavole del reel: uno per serie
  const passaggio = decidi(`passaggio:${movimento}`, movimento === 'fermo' ? ['dissolvenza', 'taglio'] : movimento === 'vivo' ? ['taglio', 'scorrimento'] : ['dissolvenza', 'taglio', 'scorrimento']) as StileSerie['passaggio']
  const messaggio = (d.domanda && r() < 0.5 ? d.domanda : d.titolo).trim()
  // l'idea visiva: una cosa sola che torna in tutte le tavole, presa dalle parole della serie
  const chiave = d.parole.find(w => w.length > 3) ?? d.titolo.split(/\s+/).find(w => w.length > 4) ?? 'segno'
  const idea = `${chiave}: ${rado ? 'un segno solo, molto vuoto attorno' : fitto ? 'una materia che invade la pagina, il testo la attraversa' : 'una figura che torna in ogni tavola, cambiando scala'}`
  const perche = [
    `il linguaggio è ${d.L.nome}${fitto ? ' (fitto)' : rado ? ' (rado)' : ''}`,
    `${display} per i titoli, ${testo} per il testo (${SERIF.has(display) ? 'serif' : MONO.has(display) ? 'mono' : 'display'} con ${SERIF.has(testo) ? 'serif' : MONO.has(testo) ? 'mono' : 'grotesk'})`,
    `fondo ${d.tone.bg}, inchiostro ${d.tone.ink}, accento ${accento}`,
    `gabbia a scala ${scala}, sagoma ${modi.join('/')}`,
    `fusioni ${fusioni.join('/')}, al più ${livelliMax} livelli, ${trattamenti ? `${trattamenti} trattament${trattamenti > 1 ? 'i' : 'o'}` : 'nessun trattamento'}`,
  ]
  return {
    nome: `${d.L.nome} · ${d.tone.label}`, display, testo,
    palette: { fondo: d.tone.bg, inchiostro: d.tone.ink, accento, servizio: d.colori.find(c => ![d.tone.bg, d.tone.ink, accento].includes(c)) },
    fusioni, livelliMax, vuoto, trattamenti, movimento, messaggio, idea, perche, scala, modi, passaggio, scelte,
  }
}
