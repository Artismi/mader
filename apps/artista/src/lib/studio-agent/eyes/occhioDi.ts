// ── l'occhio di ognuno ──
// Il gusto non è una manciata di numeri (quanto vuoto, quanto contrasto) confrontati con le misure di una tavola: così
// tutti giudicano quasi uguale e niente migliora mai. Qui ognuno ha un occhio fatto di immagini: quelle che ha amato
// (le sue moodboard, le sue cose riuscite, quelle che ha votato), viste come le vede Copibolo — il vocabolario visivo
// (i pezzetti d'immagine che ha imparato a riconoscere), la tavolozza, le misure. Una cosa gli piace quando somiglia a
// qualcosa che ama senza esserne la copia (la copia annoia). Le soglie sono sue: relative a quello che ha visto.
// Il gusto si sposta con quello che vede e che sceglie. Puro: niente DOM.
import type { AgentState, Features } from '../core/types'

export type Visto = { words: number[]; palette: string[]; f: Features; id?: string }
export type Occhio = { amate: Visto[]; giudizi: number[]; nato: number }
type ConOcchi = AgentState & { occhi?: Record<string, Occhio> }
export const occhi = (st: AgentState) => ((st as ConOcchi).occhi ??= {})

const cos = (a: number[], b: number[]) => { let d = 0, x = 0, y = 0; for (let i = 0; i < Math.min(a.length, b.length); i++) { d += a[i] * b[i]; x += a[i] ** 2; y += b[i] ** 2 } return x && y ? d / Math.sqrt(x * y) : 0 }
const rgb = (h: string) => { const n = parseInt(h.replace('#', '').slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] }
// una distanza tra colori vicina a come li vede l'occhio (pesi «redmean»)
const dc = (a: string, b: string) => { const [r1, g1, b1] = rgb(a), [r2, g2, b2] = rgb(b), rm = (r1 + r2) / 2; return Math.sqrt((2 + rm / 256) * (r1 - r2) ** 2 + 4 * (g1 - g2) ** 2 + (2 + (255 - rm) / 256) * (b1 - b2) ** 2) }
const simPal = (a: string[], b: string[]) => { if (!a.length || !b.length) return 0.5; const d = a.reduce((s, c) => s + Math.min(...b.map(x => dc(c, x))), 0) / a.length; return Math.exp(-d / 120) }
const simF = (a: Features, b: Features) => { let s = 0, n = 0; for (const k of Object.keys(a)) if (typeof b[k] === 'number' && isFinite(a[k]) && isFinite(b[k]) && Math.abs(a[k]) <= 1.5) { s += Math.abs(a[k] - b[k]); n++ } return n ? Math.max(0, 1 - 2 * s / n) : 0.5 }
export const somiglia = (a: Visto, b: Visto) => 0.5 * cos(a.words, b.words) + 0.25 * simPal(a.palette, b.palette) + 0.25 * simF(a.f, b.f)

/** quanto gli piace (0-1): le tre cose amate più vicine; se è quasi la copia di una, annoia */
export function piaceA(o: Occhio | undefined, v: Visto): number {
  if (!o?.amate.length) return 0.5
  const s = o.amate.map(a => somiglia(v, a)).sort((x, y) => y - x)
  const top = s.slice(0, 3), m = top.reduce((a, b) => a + b, 0) / top.length
  return Math.max(0, Math.min(1, m * (s[0] > 0.97 ? 0.8 : 1)))
}
/** gli piace davvero? rispetto a come giudica di solito lui (la sua soglia: sopra il suo 60° percentile) */
export function loSceglie(o: Occhio | undefined, v: Visto, esigenza = 0.6): { si: boolean; p: number } {
  const p = piaceA(o, v)
  if (!o) return { si: p > 0.6, p }
  const g = o.giudizi.slice().sort((a, b) => a - b), soglia = g.length >= 6 ? g[Math.min(g.length - 1, Math.floor(g.length * esigenza))] : 0.55
  o.giudizi.push(p); if (o.giudizi.length > 40) o.giudizi.shift()
  return { si: p >= soglia, p }
}
/** si ama una cosa: entra tra le immagini dell'occhio (le più vecchie e le più ripetute escono) */
export function ama(st: AgentState, chi: string, v: Visto, max = 24) {
  const o = (occhi(st)[chi] ??= { amate: [], giudizi: [], nato: Date.now() })
  if (v.id && o.amate.some(a => a.id === v.id)) return
  o.amate.push(v)
  if (o.amate.length > max) { let k = 0, best = -1; for (let i = 0; i < o.amate.length - 1; i++) { const s = Math.max(...o.amate.filter((_, j) => j !== i).map(b => somiglia(o.amate[i], b))); if (s > best) { best = s; k = i } } o.amate.splice(k, 1) }
}
export const vistoDa = (w: { id?: string; visual?: { words?: number[]; palette?: string[]; features?: Features } }): Visto | null => w.visual?.words?.length ? { words: w.visual.words, palette: w.visual.palette ?? [], f: w.visual.features ?? {}, id: w.id } : null
/** l'occhio nasce dalle immagini che ha scelto (moodboard, aree che cura) e dalle sue cose riuscite */
export function apriOcchio(st: AgentState, chi: string, opere: { id: string; kept?: boolean; interest?: number; autore?: { id: string }; visual?: { words?: number[]; palette?: string[]; features?: Features } }[], scelte: string[]) {
  const o = occhi(st)[chi]; if (o && o.amate.length >= 4) return o
  const per = new Map(opere.map(w => [w.id, w]))
  for (const id of scelte) { const v = per.get(id) && vistoDa(per.get(id)!); if (v) ama(st, chi, v) }
  for (const w of opere.filter(w => w.autore?.id === chi && w.kept !== false).sort((a, b) => (b.interest ?? 0) - (a.interest ?? 0)).slice(0, 8)) { const v = vistoDa(w); if (v) ama(st, chi, v) }
  return occhi(st)[chi]
}
