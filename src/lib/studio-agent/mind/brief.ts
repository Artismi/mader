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
  /** il carattere di ognuno al tavolo (chi → carattere): ognuno propone il suo per i titoli */
  caratteri?: Record<string, FaceId>
  titolo: string
  domanda?: string
  parole: string[]
  forma: string
  vuoto: number
  trattamento: boolean
}

/** il brief: non lo scrive una regola. È un'impalcatura di domande (che carattere per i titoli, quale per il testo, che
 *  accento, quanta economia, come si muove, che scala, che sagoma, quante colonne, che passaggio, che messaggio, che idea),
 *  ognuna con le sue opzioni e con il legame fra opzioni e geni (chi ama il vuoto tende all'essenziale, chi ha temperamento
 *  al movimento vivo). A rispondere sono le menti sedute al tavolo, ognuna col suo gusto e con la memoria di quello che le
 *  ha funzionato; il linguaggio della serie è un'inclinazione per tutti, non un ordine. */
export type Geni = Record<string, number>
export type Affinita = (g: Geni, chi: string, opzione: string) => number
/** chi risponde alle domande: il tavolo (mind/tavolo.ts); senza tavolo, il bandito o il caso */
export type Sceglitore = (domanda: string, cosa: string, opzioni: string[], affinita: Affinita) => string
const g_ = (g: Geni, k: string) => g[k] ?? 0.5
const sat = (h: string) => { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255 || 0); return Math.max(...v) - Math.min(...v) }
const lumH = (h: string) => { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255 || 0); return 0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2] }

export function faiBrief(d: DatiBrief, r: () => number, sceglie?: Sceglitore): StileSerie {
  const scelte: Record<string, string> = {}
  const radici = [d.L.id, ...(d.L.radici ?? [])]
  const fitto = radici.some(x => FITTI.has(x)), rado = radici.some(x => RADI.has(x)) && !fitto
  const monoOk = radici.some(x => ['brutalista', 'datapoesia', 'glitch', 'svizzero'].includes(x))
  // l'inclinazione del linguaggio: un piccolo vantaggio, uguale per tutti, alle opzioni che gli somigliano
  const inclina = (k: string) => (rado && /essenziale|fermo|1\.618|colonna|dissolvenza|segno|^4$/.test(k) ? 0.15 : 0) + (fitto && /ricca|vivo|1\.333|1\.25|gigante|impilato|scorrimento|invade|^8$/.test(k) ? 0.15 : 0)
  const decidi = (dom: string, cosa: string, opz: string[], aff: Affinita) => {
    const A: Affinita = (g, chi, k) => aff(g, chi, k) + inclina(k)
    const x = opz.length < 2 ? opz[0] : sceglie ? sceglie(dom, cosa, opz, A) : opz.slice().sort((a, b) => A({}, '', b) - A({}, '', a) + (r() - 0.5) * 0.2)[0]
    scelte[dom] = x; return x
  }
  // 1. i caratteri: ognuno propone il suo per i titoli; per il testo, uno che legge e contrasta con il titolo
  const propDisplay = [...new Set([d.display, d.L.tipo.face, ...Object.values(d.caratteri ?? {})])].filter(Boolean) as FaceId[]
  const display = decidi('display', 'il carattere dei titoli', propDisplay, (g, chi, k) => (d.caratteri?.[chi] === k ? 0.7 : 0.25) + (k === d.display ? 0.2 * g_(g, 'imitazione') + 0.1 : 0) + (k === d.L.tipo.face ? 0.1 : 0)) as FaceId
  const cand = [...new Set(Array.from({ length: 10 }, () => testoPer(display, r, monoOk)))]
  const testo = decidi('testo', 'il carattere del testo', cand, (g, _c, k) => 0.2 + (SERIF.has(k as FaceId) ? 0.5 * g_(g, 'testi') : MONO.has(k as FaceId) ? 0.5 * g_(g, 'codice') : 0.5 * g_(g, 'ordine'))) as FaceId
  // fusioni: quelle del linguaggio (o delle sue radici), mai più di tre (è la grammatica del linguaggio, non una scelta)
  const fus = [...new Set(radici.flatMap(x => FUSIONI[x] ?? []))]
  const fusioni = (fus.length ? fus : ['source-over', 'multiply'] as Fusione[]).slice(0, 3)
  if (!fusioni.includes('source-over')) fusioni.unshift('source-over')
  // 2. l'accento: fra i colori della tavolozza, chi ama la saturazione lo vuole acceso, chi ama il contrasto lontano dal fondo
  const accenti = [...new Set([d.tone.acc, ...d.colori])].filter(c => c && c.toLowerCase() !== d.tone.bg.toLowerCase() && c.toLowerCase() !== d.tone.ink.toLowerCase())
  const accento = accenti.length ? decidi('accento', "il colore d'accento", accenti, (g, _c, k) => 0.2 + sat(k) * 0.5 * g_(g, 'saturazione') + Math.abs(lumH(k) - lumH(d.tone.bg)) * 0.5 * g_(g, 'contrasto')) : d.tone.acc
  // la coerenza: le domande dopo vedono le risposte di prima (l'impalcatura lo ricorda a tutti, ognuno ci tiene quanto
  // tiene all'ordine): un'idea «un segno solo» con un'economia ricca non sta in piedi
  const coerente = (g: Geni, k: string, atteso?: string) => atteso && k === atteso ? 0.15 + 0.25 * g_(g, 'ordine') : 0
  // 3. l'economia: quante cose stanno in una tavola, quanti trattamenti sopra
  const eco = decidi('economia', "l'economia della tavola", ['essenziale', 'misurata', 'ricca'], (g, _c, k) => k === 'essenziale' ? 0.6 * g_(g, 'vuoto') + 0.3 * (1 - g_(g, 'complessita')) : k === 'ricca' ? 0.6 * g_(g, 'complessita') + 0.25 * g_(g, 'novita') : 0.35 + 0.3 * g_(g, 'ordine'))
  const livelliMax = eco === 'essenziale' ? 4 : eco === 'ricca' ? 8 : 6
  const trattamenti = Math.min(d.trattamento ? 2 : 1, eco === 'essenziale' ? 0 : eco === 'ricca' ? 2 : 1)
  const vuoto = Math.max(d.vuoto, eco === 'essenziale' ? 0.45 : eco === 'ricca' ? 0.12 : 0.28)
  // 4. il movimento (nei reel e nelle tavole vive)
  const movimento = decidi('movimento', 'come si muove', ['fermo', 'lento', 'vivo'], (g, _c, k) => (k === 'fermo' ? 0.5 * g_(g, 'vuoto') + 0.4 * (1 - g_(g, 'temperamento')) : k === 'vivo' ? 0.5 * g_(g, 'temperamento') + 0.3 * g_(g, 'forza') : 0.45) + coerente(g, k, { essenziale: 'fermo', ricca: 'vivo' }[eco])) as StileSerie['movimento']
  // 5. la gabbia: la scala dei corpi e le colonne
  const SC = ['1.25', '1.333', '1.5', '1.618']
  const scala = Number(decidi('scala', 'la scala dei corpi', SC, (g, _c, k) => { const t = SC.indexOf(k) / 3; return 0.3 + t * (0.5 * g_(g, 'contrasto') + 0.3 * g_(g, 'forza')) + (1 - Math.abs(t - 0.66) * 1.5) * 0.3 * g_(g, 'ordine') }))
  const colonne = Number(decidi('colonne', 'quante colonne', ['4', '6', '8'], (g, _c, k) => k === '4' ? 0.5 * g_(g, 'vuoto') + 0.3 * (1 - g_(g, 'ordine')) : k === '8' ? 0.6 * g_(g, 'ordine') + 0.2 * g_(g, 'complessita') : 0.45))
  // 6. la sagoma: due impaginazioni che si alternano negli interni
  const SAG = ['colonna/blocco', 'divaricato/blocco', 'blocco/colonna', 'colonna/divaricato', 'gigante/impilato', 'divaricato/gigante', 'impilato/colonna']
  // ogni impaginazione della coppia ha i suoi geni; la coppia vale la media delle due
  const MODO: Record<string, (g: Geni) => number> = { gigante: g => 0.45 * g_(g, 'forza') + 0.35 * g_(g, 'temperamento'), impilato: g => 0.4 * g_(g, 'forza') + 0.3 * g_(g, 'novita'), blocco: g => 0.7 * g_(g, 'ordine'), colonna: g => 0.5 * g_(g, 'ordine') + 0.3 * g_(g, 'testi'), divaricato: g => 0.45 * g_(g, 'vuoto') + 0.3 * g_(g, 'curiosita') }
  const modi = decidi('sagoma', 'la sagoma delle tavole', SAG, (g, _c, k) => 0.1 + k.split('/').reduce((t, m) => t + (MODO[m]?.(g) ?? 0.3), 0) / 2).split('/')
  // 7. il passaggio fra le tavole del reel
  const passaggio = decidi('passaggio', 'il passaggio fra le tavole', ['dissolvenza', 'taglio', 'scorrimento'], (g, _c, k) => (k === 'dissolvenza' ? 0.4 * g_(g, 'vuoto') + 0.4 * (1 - g_(g, 'temperamento')) : k === 'taglio' ? 0.4 * g_(g, 'forza') + 0.3 * g_(g, 'ordine') : 0.4 * g_(g, 'curiosita') + 0.3 * g_(g, 'temperamento')) + (movimento === 'fermo' && k === 'dissolvenza' ? 0.15 : movimento === 'vivo' && k !== 'dissolvenza' ? 0.1 : 0)) as StileSerie['passaggio']
  // 8. il messaggio e l'idea: che cosa dice la serie in una frase, e la cosa sola che torna in tutte le tavole
  const messaggio = (d.domanda && decidi('messaggio', 'il messaggio', ['titolo', 'domanda'], (g, _c, k) => k === 'domanda' ? 0.2 + 0.5 * g_(g, 'curiosita') : 0.3 + 0.4 * g_(g, 'ordine')) === 'domanda' ? d.domanda : d.titolo).trim()
  const chiave = d.parole.find(w => w.length > 3) ?? d.titolo.split(/\s+/).find(w => w.length > 4) ?? 'segno'
  const IDEE: Record<string, string> = { segno: 'un segno solo, molto vuoto attorno', invade: 'una materia che invade la pagina, il testo la attraversa', torna: 'una figura che torna in ogni tavola, cambiando scala' }
  const idk = decidi('idea', "l'idea visiva", Object.keys(IDEE), (g, _c, k) => (k === 'segno' ? 0.6 * g_(g, 'vuoto') + 0.2 : k === 'invade' ? 0.5 * g_(g, 'complessita') + 0.3 * g_(g, 'forza') : 0.3 + 0.3 * g_(g, 'ordine')) + coerente(g, k, { essenziale: 'segno', ricca: 'invade', misurata: 'torna' }[eco]))
  const idea = `${chiave}: ${IDEE[idk]}`
  const perche = [
    `il linguaggio è ${d.L.nome}${fitto ? ' (fitto)' : rado ? ' (rado)' : ''}`,
    `${display} per i titoli, ${testo} per il testo (${SERIF.has(display) ? 'serif' : MONO.has(display) ? 'mono' : 'display'} con ${SERIF.has(testo) ? 'serif' : MONO.has(testo) ? 'mono' : 'grotesk'})`,
    `fondo ${d.tone.bg}, inchiostro ${d.tone.ink}, accento ${accento}`,
    `gabbia a ${colonne} colonne e scala ${scala}, sagoma ${modi.join('/')}`,
    `economia ${eco}: fusioni ${fusioni.join('/')}, al più ${livelliMax} livelli, ${trattamenti ? `${trattamenti} trattament${trattamenti > 1 ? 'i' : 'o'}` : 'nessun trattamento'}; movimento ${movimento}, passaggi a ${passaggio}`,
  ]
  return {
    nome: `${d.L.nome} · ${d.tone.label}`, display, testo,
    palette: { fondo: d.tone.bg, inchiostro: d.tone.ink, accento, servizio: d.colori.find(c => ![d.tone.bg, d.tone.ink, accento].includes(c)) },
    fusioni, livelliMax, vuoto, trattamenti, movimento, messaggio, idea, perche, scala, modi, passaggio, scelte, colonne,
  }
}
