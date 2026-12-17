/**
 * Copibolo al servizio di chi usa il software. L'Artista Osservatore, in migliaia di giornate, ha imparato a fare
 * tavole: com'è andato ogni strumento con ogni regolazione (il quaderno), che effetto ha sull'immagine, che cosa gli
 * piace (il gusto e i criteri), quali tavole sono le sue migliori e con quali gesti le ha fatte, quali caratteri e
 * accenti funzionano (il bandito). Tutto questo sta in /copibolo/sapere.json (scripts/sapere-copibolo.mjs) e qui
 * torna al lavoro: Copibolo parte da una delle sue tavole migliori (rifatta con i tuoi colori, variata), ci lavora sopra
 * con lo studio (sceglie lo strumento e le regolazioni dal quaderno, guarda la tavola dopo ogni gesto e tiene solo
 * quello che la migliora), poi la rifinisce con l'occhio del designer. Niente rete, niente IA: solo il suo mestiere.
 */
import type { AgentState, Intention } from './core/types'
import { rng, type Rnd } from './core/rng'
import { flatten, type Sheet } from './hands/sheet'
import type { ToolCtx } from './hands/tools'
import { replay, runStudio } from './mind/studio'
import { occhio } from './hands/occhio'
import { initialState } from './mind/poetics'
import { TONES, type Tone } from '@/components/studio/genera/recipes'
import { FACES } from '@/components/studio/genera/fonts'

export interface Genoma { id: string; tone: string; interest: number; quality?: number; cell?: string; gestures: { tool: string; params: Record<string, unknown> }[] }
type Beta = { a: number; b: number; n: number }
export interface PezzoCollezione { indirizzo: string; voto: number; nicchia: string }
export interface Sapere {
  nome: string
  giorni: number
  stato: Partial<AgentState> & Record<string, unknown>
  bandito: Record<string, Record<string, Beta>>
  brief?: { nome?: string; palette?: Record<string, string>; vuoto?: number; perche?: string[] }
  firma?: { face?: string; tone?: string; margine?: number; regole?: string[] }
  migliori: Genoma[]
  repertorio: Genoma[]
  /** gli indirizzi più belli dei due mondi dei pattern, col voto */
  collezione?: { cristallo: PezzoCollezione[]; camera: PezzoCollezione[] }
}

let promessa: Promise<Sapere | null> | null = null
/** il sapere di Copibolo (si scarica una volta; offline sta nella cache dello Studio) */
export function sapere(): Promise<Sapere | null> {
  return (promessa ??= fetch('/copibolo/sapere.json').then(r => (r.ok ? r.json() : null)).catch(() => null))
}

/** uno stato di lavoro con il suo sapere (copia nuova a ogni tavola: quello che impara qui non torna nel file) */
function statoDi(S: Sapere, seme: number): AgentState {
  const st = { ...initialState(seme), ...JSON.parse(JSON.stringify(S.stato)) } as AgentState
  st.name = S.nome
  st.mood = 'curioso'
  return st
}

const nomeCasella = (cell?: string) => {
  if (!cell) return 'una delle sue tavole'
  const [d, dom, luce] = cell.split('·')
  const densita = ['rada', 'leggera', 'piena', 'fitta'][Number(d)] ?? ''
  return `una sua tavola ${luce ?? ''} ${densita}, fatta di ${dom ?? 'segni'}`.replace(/\s+/g, ' ')
}

/** i colori di una tavola rifatta: quelli del tono di Copibolo diventano i tuoi */
function ricolora(g: Genoma['gestures'], da: Tone, a: Tone) {
  const mappa = new Map([[da.bg, a.bg], [da.ink, a.ink], [da.acc, a.acc]].map(([x, y]) => [x.toLowerCase(), y]))
  const giro = (v: unknown): unknown => typeof v === 'string' ? (mappa.get(v.toLowerCase()) ?? v) : Array.isArray(v) ? v.map(giro) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, giro(x)])) : v
  return g.map(x => ({ tool: x.tool, params: giro(x.params) as Record<string, unknown> }))
}

const scuro = (hex: string) => { const h = hex.replace('#', ''); const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h.slice(0, 6), 16); return ((n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) < 128 }

/** il tono: uno dei suoi o i tuoi tre colori (fondo, inchiostro, accento) */
export function tonoDa(colori?: { bg: string; ink: string; accent: string }, id?: string): Tone {
  if (colori) return { id: 'tuoi', label: 'I tuoi colori', bg: colori.bg, ink: colori.ink, acc: colori.accent, dark: scuro(colori.bg) }
  return TONES.find(t => t.id === id) ?? TONES[1]
}

export interface Arte {
  /** l'immagine finita (JPEG) */
  url: string
  /** i gesti che Copibolo ha tenuto, in ordine */
  passi: string[]
  /** come ci è arrivato, detto in chiaro */
  perche: string[]
}

export interface RichiestaArte {
  W: number; H: number
  /** le parole del progetto: guidano il quaderno (com'è andato ogni strumento con parole simili) */
  parole?: string[]
  colori?: { bg: string; ink: string; accent: string }
  tono?: string
  seme?: number
  /** quanti gesti dopo la partenza (predefinito 9) */
  gesti?: number
  /** da quale tavola partire: un id fra le migliori, 'caso' (predefinito) o 'vuoto' */
  partenza?: string
  /** dopo ogni gesto (per mostrare l'avanzamento) */
  passo?: (i: number, quanti: number, cosa: string) => void
}

/** un'arte fatta da Copibolo, nella misura chiesta */
export async function arteDiCopibolo(q: RichiestaArte): Promise<Arte | null> {
  const S = await sapere(); if (!S) return null
  const seme = q.seme ?? Math.floor(Math.random() * 1e9), r: Rnd = rng(seme)
  const st = statoDi(S, seme)
  const tone = tonoDa(q.colori, q.tono)
  const parole = (q.parole ?? []).map(p => p.trim()).filter(Boolean)
  const intention: Intention = { word: parole[0]?.toLowerCase() ?? '', register: 'silenzio', targets: {}, tools: [], why: 'una tavola per chi usa il software' }
  const tctx: ToolCtx = { r, tone, intention, mood: 'curioso', say: () => '', shaders: st.shaders ?? [], quality: 0.5, noText: true, colori: [tone.bg, tone.ink, tone.acc], liberta: 0.3 }
  // lavora alla sua misura (il lato lungo a 1000, come nelle sue giornate) e consegna in quella chiesta
  const k = 1000 / Math.max(q.W, q.H)
  let sheet: Sheet = { W: Math.round(q.W * k), H: Math.round(q.H * k), bg: tone.bg, layers: [] }
  const perche: string[] = [], passi: string[] = []
  // la partenza: una delle sue tavole migliori (le più riuscite pesano di più), rifatta con i tuoi colori e variata
  const tutte = [...S.migliori, ...S.repertorio]
  const g = q.partenza === 'vuoto' ? null : tutte.find(x => x.id === q.partenza) ?? scegliPesato(r, S.migliori, x => 0.2 + (x.quality ?? x.interest ?? 0.5))
  if (g) {
    const da = TONES.find(t => t.id === g.tone) ?? tone
    const rp = await replay(st, r, sheet, ricolora(g.gestures, da, tone), tctx, 0.35)
    if (rp.sheet.layers.length) {
      sheet = rp.sheet
      passi.push(...rp.gestures.map(x => x.tool))
      perche.push(`Parte da ${nomeCasella(g.cell)}: ${g.gestures.length === 1 ? 'il suo gesto, rifatto' : `i suoi ${g.gestures.length} gesti, rifatti`} con i tuoi colori e variati.`)
      q.passo?.(0, 1, 'la tavola di partenza')
    }
  }
  // lo studio: sceglie lo strumento e le regolazioni dal suo quaderno, guarda dopo ogni gesto, tiene solo quello che migliora
  // (gesti 0: solo la tavola di partenza, per le anteprime)
  const quanti = q.gesti === 0 ? 0 : Math.max(3, q.gesti ?? 9)
  if (quanti) {
    let i = 0
    const res = await runStudio(st, r, sheet, intention, tctx, quanti, (_s, ge) => { i++; q.passo?.(i, quanti, NOMI_GESTI[ge.tool.split(' ')[0]] ?? ge.tool.split(' ')[0]) })
    sheet = res.sheet
    const tenuti = res.gestures.filter(x => x.kept).map(x => NOMI_GESTI[x.tool.split(' ')[0]] ?? x.tool.split(' ')[0])
    passi.push(...tenuti)
    perche.push(`Ci lavora sopra: prova ${res.gestures.length} gesti e ne tiene ${tenuti.length}${tenuti.length ? ` (${[...new Set(tenuti)].join(', ')})` : ''}; gli altri peggioravano la tavola e li toglie.`)
  }
  if (!sheet.layers.length) return null
  // l'occhio del designer: margini, figure che si coprono, protagonista sperduto
  try { const oc = occhio(sheet); sheet = oc.sheet; if (oc.note.length) perche.push(`Alla fine la guarda da designer e sistema ${oc.note.length === 1 ? 'una cosa' : `${oc.note.length} cose`}: margini, figure che si coprono, posizioni.`) } catch { /* l'occhio non riesce: resta com'è */ }
  const out = flatten(sheet, 1 / k)
  return { url: out.toDataURL('image/jpeg', 0.92), passi, perche }
}

/** i nomi dei gesti per chi legge (quelli degli strumenti nel software) */
const NOMI_GESTI: Record<string, string> = {
  semina: 'ricetta', materia: 'effetto', luce: 'look fotografico', geometria: 'forma geometrica', traccia: 'pennellata', scrivi: 'testo',
  taglia: 'taglio', ripeti: 'ripetizione', disponi: 'disposizione', togli: 'togliere', fondo: 'fondo', schiaccia: 'unire i livelli',
  caleido: 'caleidoscopio', ornato: 'ornato', sfasa: 'fuori registro', deforma: 'deformazione', duotono: 'duotono', retino: 'retino',
  grana: 'grana', flusso: 'campo di flusso', epicicli: 'cerchi di Fourier', universo: 'pattern infinito', tipografia: 'parola come immagine',
  camera: 'bolle', ombra: 'ombra', tasselli: 'tasselli', dither: 'dither', vetro: 'vetro', stiro: 'pixel stretch', sciame: 'sciame',
}

function scegliPesato<T>(r: Rnd, xs: T[], w: (x: T) => number): T | null {
  if (!xs.length) return null
  const ws = xs.map(w), tot = ws.reduce((a, b) => a + b, 0)
  let t = r() * tot
  for (let i = 0; i < xs.length; i++) { t -= ws[i]; if (t <= 0) return xs[i] }
  return xs[xs.length - 1]
}

/** una scelta dal bandito: per ogni opzione un'estrazione dalla sua Beta (quello che ha funzionato esce di più, ma non sempre) */
function dalBandito(S: Sapere, domanda: string, r: Rnd, ok: (k: string) => boolean = () => true): string | null {
  const B = S.bandito?.[domanda]; if (!B) return null
  let best: string | null = null, bv = -1
  for (const [k, { a, b }] of Object.entries(B)) {
    if (!ok(k)) continue
    const m = a / (a + b), sd = Math.sqrt((a * b) / ((a + b) ** 2 * (a + b + 1)))
    const v = m + (r() * 2 - 1) * sd * 1.7
    if (v > bv) { bv = v; best = k }
  }
  return best
}

/** le scelte di design che Copibolo ha imparato, per una tavola: caratteri (nomi del catalogo) e accento */
export async function scelteDiCopibolo(seme = Math.floor(Math.random() * 1e9)): Promise<{ displayFont?: string; textFont?: string; accento?: string; perche: string[] }> {
  const S = await sapere(); if (!S) return { perche: [] }
  const r = rng(seme), fam = (id: string | null) => (id && id in FACES ? (FACES as Record<string, { family: string }>)[id].family : undefined)
  const d = dalBandito(S, 'display', r, k => k in FACES), t = dalBandito(S, 'testo', r, k => k in FACES), acc = dalBandito(S, 'accento', r, k => /^#[0-9a-f]{6}$/i.test(k))
  const perche: string[] = []
  if (d) perche.push(`Titolo in ${fam(d)}: fra i caratteri che ha provato è uno di quelli che gli sono riusciti meglio.`)
  if (t && fam(t) !== fam(d)) perche.push(`Testo in ${fam(t)}.`)
  return { displayFont: fam(d), textFont: fam(t) !== fam(d) ? fam(t) : undefined, accento: acc ?? undefined, perche }
}

/** le sue tavole migliori, per sceglierne una da cui partire */
export async function miglioriDiCopibolo(): Promise<(Genoma & { nome: string })[]> {
  const S = await sapere(); if (!S) return []
  return S.migliori.map((g, i) => ({ ...g, nome: `${nomeCasella(g.cell).replace(/^una sua tavola /, 'Tavola ')} · n. ${i + 1}` }))
}
