// ── la ricerca di un elemento e i messi da parte ──
// Non si producono tavole all'infinito. Chi lavora può anche solo ricercare: prende uno strumento (quello che conosce
// poco, quello che sul banco manca, quello vicino al suo gusto), si dà un'immagine e un modo di guardarla (poetico,
// illustrativo, compositivo, materico) e lavora un elemento solo: una regolazione alla volta, guarda, tiene quello che
// migliora. Oppure prende un elemento di un altro e ne ricerca il trattamento (dither, retino, duotono, grana...).
// Le cose riuscite si mettono da parte. Da lì, con modi da curatore, si sceglie, si abbina, si compone e si migliora:
// non tavole intere, ma elementi fatti con cura da persone diverse, messi in una struttura.
import { formato } from '../core/formato'
import type { AgentState, Features, Intention } from '../core/types'
import type { AlLavoro } from './mani'
import { TOOLS, type Params, type ToolCtx } from '../hands/tools'
import { emptySheet, flatten, newCanvas, sfuma, type Sheet, type Layer } from '../hands/sheet'
import { look } from './studio'
import { ePagina, scontorna, finestra } from '../hands/sagoma'
import { posaRispetto } from '../hands/posa'
import { rasterize, palette } from '../eyes/measure'
import { occhi, piaceA, type Visto } from '../eyes/occhioDi'

export type Poetica = 'poetica' | 'illustrativa' | 'compositiva' | 'materica'
export type Elemento = { workId: string; autore: string; nome: string; tool: string; p: Params; poetica: Poetica; immagine: string; voto: number; f: Features; giorno: number; genitori: string[]; forma: 'figura' | 'campo'; usi: number; v?: Visto }
type Messi = { elementi: Elemento[]; voti: Record<string, number[]> }
export const messiDaParte = (st: AgentState): Messi => ((st as AgentState & { messi?: Messi }).messi ??= { elementi: [], voti: {} })

// generatori: fanno un elemento dal niente; trattamenti: lavorano un elemento che c'è già
const GENERATORI = ['codice', 'shader', 'cristallo', 'camera', 'acqua', 'vetro', 'particelle', 'sciame', 'universo', 'ondine', 'mosaico', 'colata', 'pattern', 'caleido', 'ornato', 'flusso', 'semina', 'traccia', 'geometria', 'luce3d', 'tasselli', 'cosmo', 'atomi', 'roccia', 'ricetta']
const TRATTAMENTI = ['dither', 'retino', 'duotono', 'grana', 'deforma', 'sfasa', 'ombra', 'materia', 'luce', 'stiro', 'affettatore', 'filtro', 'memoria', 'taglia']
const AFFINI: Record<string, string[]> = {
  vuoto: ['traccia', 'geometria', 'luce3d', 'retino', 'ondine'], densita: ['pattern', 'mosaico', 'sciame', 'semina', 'tasselli'], curve: ['flusso', 'ondine', 'acqua', 'ornato', 'deforma'],
  diagonali: ['affettatore', 'stiro', 'traccia', 'sfasa'], simmetria: ['caleido', 'ornato', 'cristallo', 'geometria'], rumore: ['grana', 'dither', 'materia', 'roccia', 'colata'],
  superfici: ['shader', 'codice', 'vetro', 'acqua', 'universo', 'duotono'], contrasto: ['dither', 'retino', 'duotono', 'luce', 'ombra', 'camera'],
}
const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x))
const G = (chi: AlLavoro, k: string) => chi.geni?.[k] ?? 0.5
const gu = (chi: AlLavoro, k: string) => chi.mano.gusto[k] ?? 0.45
const piace = (chi: AlLavoro, f: Features) => { let s = 0, n = 0; for (const k of Object.keys(AFFINI)) if (typeof f[k] === 'number') { s += Math.abs(f[k] - gu(chi, k)); n++ } return n ? 1 - s / n : 0.5 }
/** come lo vede lui: con il suo occhio (le immagini che ama); chi non ne ha ancora uno guarda con i numeri del suo gusto */
export const vedi = (st: AgentState, chi: AlLavoro, v: Visto) => { const o = occhi(st)[chi.id]; return o?.amate.length ? piaceA(o, v) : piace(chi, v.f) }
export const visto = (st: AgentState, s: Sheet, it: Intention): { v: Visto; score: number } => { const l = look(st, s, it); return { v: { words: l.words, palette: palette(rasterize(flatten(s, 0.25))), f: { ...l.f } }, score: l.score } }
const dist = (a: Features, b: Features) => { let s = 0, n = 0; for (const k of Object.keys(AFFINI)) if (typeof a[k] === 'number' && typeof b[k] === 'number') { s += Math.abs(a[k] - b[k]); n++ } return n ? s / n : 0.5 }

/** quanto spesso uno ricerca invece di fare una tavola: chi è curioso e ostinato, e chi ha ordine (il metodo) */
export const pRicerca = (chi: AlLavoro) => cl(0.25 + 0.3 * G(chi, 'curiosita') + 0.2 * G(chi, 'ostinazione') + 0.15 * G(chi, 'ordine'), 0.2, 0.8)

const POETICHE: Record<Poetica, { targets: Features; detto: string }> = {
  poetica: { targets: { vuoto: 0.7, contrasto: 0.35, curve: 0.6 }, detto: 'poco, sospeso, che lasci spazio' },
  illustrativa: { targets: { vuoto: 0.4, contrasto: 0.65, superfici: 0.6 }, detto: 'una cosa che si riconosce, ben disegnata' },
  compositiva: { targets: { simmetria: 0.6, diagonali: 0.45, vuoto: 0.5 }, detto: 'equilibrio, pesi, misura' },
  materica: { targets: { rumore: 0.65, superfici: 0.7, densita: 0.6 }, detto: 'la materia, la grana, il fatto a mano' },
}
function poeticaDi(chi: AlLavoro, r: () => number): Poetica {
  const w: Record<Poetica, number> = { poetica: gu(chi, 'vuoto') + gu(chi, 'curve') + G(chi, 'novita') * 0.5, illustrativa: gu(chi, 'contrasto') + gu(chi, 'superfici') + G(chi, 'imitazione') * 0.5, compositiva: gu(chi, 'simmetria') + G(chi, 'ordine') * 1.5, materica: gu(chi, 'rumore') + gu(chi, 'densita') + G(chi, 'temperamento') * 0.5 }
  const ks = Object.keys(w) as Poetica[], tot = ks.reduce((a, k) => a + w[k] ** 2, 0); let x = r() * tot
  for (const k of ks) if ((x -= w[k] ** 2) <= 0) return k
  return 'poetica'
}

/** l'inchiostro di un foglio rispetto al suo fondo: dove sta (riquadro) e quanto copre */
export function ingombro(s: Sheet): { x0: number; y0: number; x1: number; y1: number; copre: number } {
  const c = flatten({ ...s, bg: 'rgba(0,0,0,0)' }, 0.125), g = c.getContext('2d')!, d = g.getImageData(0, 0, c.width, c.height).data
  let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1, n = 0
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 24) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
  if (x1 < 0) return { x0: 0, y0: 0, x1: 0, y1: 0, copre: 0 }
  return { x0: x0 / c.width, y0: y0 / c.height, x1: (x1 + 1) / c.width, y1: (y1 + 1) / c.height, copre: n / (c.width * c.height) }
}

function variaUno(r: () => number, p: Params, alt: Params, gia: Set<string>): { p: Params; k: string; da: unknown; a: unknown } | null {
  const ks = Object.keys(p).filter(k => k !== 'perche' && (typeof p[k] === 'number' || typeof p[k] === 'boolean' || (typeof p[k] === 'string' && alt[k] !== undefined && alt[k] !== p[k])))
  if (!ks.length) return null
  const nuove = ks.filter(k => !gia.has(k)), da = nuove.length && r() < 0.7 ? nuove : ks, k = da[Math.floor(r() * da.length)]
  const v = p[k]; let a: unknown
  if (typeof v === 'number') { const passo = Math.max(Math.abs(v) * (0.15 + 0.35 * r()), 0.05); a = v + (r() < 0.5 ? -passo : passo); if (v >= 0 && v <= 1 && !/seed|seme|time|tempo/.test(k)) a = cl(a as number); if (Number.isInteger(v) && Math.abs(v) > 1) a = Math.round(a as number) }
  else if (typeof v === 'boolean') a = !v
  else a = alt[k]
  return { p: { ...p, [k]: a }, k, da: v, a }
}
const mostra = (x: unknown) => typeof x === 'number' ? (Math.abs(x) < 10 ? x.toFixed(2) : String(Math.round(x))) : String(x)

export type Prova = { sheet: Sheet; tool: string; p: Params; poetica: Poetica; immagine: string; voto: number; f: Features; v: Visto; righe: { tool: string; params: Params; kept: boolean; delta: number }[]; genitori: string[]; forma: 'figura' | 'campo'; tiene: boolean }

/** una ricerca: uno strumento, un'immagine, una serie di prove (una regolazione alla volta), il migliore */
export async function ricercaElemento(st: AgentState, r: () => number, chi: AlLavoro, ctx: ToolCtx, immagine: string, base: { el: Elemento; sheet: Sheet } | null, log: (m: string) => void): Promise<Prova | null> {
  const M = messiDaParte(st)
  const poet = poeticaDi(chi, r)
  const it: Intention = { ...ctx.intention, word: immagine, targets: { ...POETICHE[poet].targets }, tools: [] }
  for (const [k, x] of Object.entries(chi.mano.gusto)) if (Math.abs(x - 0.45) > 0.2) it.targets[k] = it.targets[k] !== undefined ? (it.targets[k] + x) / 2 : x
  const c: ToolCtx = { ...ctx, intention: it, noText: true }
  const start = base ? base.sheet : emptySheet(formato.W, formato.H, ctx.tone.bg)
  const lista = base ? TRATTAMENTI : GENERATORI
  const pool = TOOLS.filter(t => lista.includes(t.id)).filter(t => { try { return t.available(start, c) } catch { return false } })
  if (!pool.length) return null
  // la scelta: chi è curioso va dove ha poca esperienza; tutti vanno un po' dove sul banco manca; e dove porta il gusto
  const contati: Record<string, number> = {}; for (const e of M.elementi) contati[e.tool] = (contati[e.tool] ?? 0) + 1
  const peso = (id: string) => {
    const usi = chi.mano.tools[id]?.uses ?? 0, aff = Object.entries(AFFINI).reduce((a, [k, ts]) => a + (ts.includes(id) ? Math.max(0, gu(chi, k) - 0.4) * 2 : 0), 0)
    return (0.4 + aff) * (1 + 2 * G(chi, 'curiosita') * Math.max(0, 1 - usi / 10)) * (1 + 1.5 / (1 + (contati[id] ?? 0)))
  }
  let x = r() * pool.reduce((a, t) => a + peso(t.id), 0), tool = pool[0]
  for (const t of pool) if ((x -= peso(t.id)) <= 0) { tool = t; break }
  const usi = chi.mano.tools[tool.id]?.uses ?? 0
  log(`${chi.nome} ricerca${base ? ` sul ${base.el.forma === 'campo' ? 'campo' : 'segno'} di ${base.el.nome} (${base.el.tool})` : ''}: ${tool.id} su «${immagine}», in modo ${poet} — ${POETICHE[poet].detto}${usi < 3 ? '; lo conosce poco' : ''}.`)
  // il voto: soprattutto il suo occhio (somiglia a quello che ama?), poi la materia che Copibolo sa vedere
  const vota = (s: Sheet) => { const x = visto(st, s, it), ing = ingombro(s); return { v: 0.35 * x.score + 0.65 * vedi(st, chi, x.v) - (ing.copre < 0.01 ? 0.5 : 0), f: x.v.f, vis: x.v } }
  const righe: Prova['righe'] = []
  let p = tool.propose(start, c), best: Sheet
  try { best = await tool.apply(start, p, c) } catch (e) { log(`Ricerca: ${tool.id} non parte (${e instanceof Error ? e.message : e}).`); return null }
  let bv = vota(best); righe.push({ tool: `${tool.id} (prima prova)`, params: { ...p, perche: (p.perche as string) ?? 'la proposta da cui parte' }, kept: true, delta: 0 })
  const K = 3 + Math.round(5 * G(chi, 'ostinazione') + 2 * G(chi, 'ordine')), gia = new Set<string>()
  for (let k = 0; k < K; k++) {
    const alt = tool.propose(start, c), v = variaUno(r, p, alt, gia); if (!v) break
    gia.add(v.k)
    let s2: Sheet; try { s2 = await tool.apply(start, v.p, c) } catch { continue }
    const nv = vota(s2), meglio = nv.v > bv.v + 0.005
    righe.push({ tool: `${tool.id}: ${v.k} ${mostra(v.da)}→${mostra(v.a)}`, params: { perche: meglio ? `meglio (${bv.v.toFixed(2)}→${nv.v.toFixed(2)})` : `no, non migliora (${nv.v.toFixed(2)})` }, kept: meglio, delta: nv.v - bv.v })
    if (meglio) { p = v.p; best = s2; bv = nv }
  }
  const tenute = righe.filter(x => x.kept).length - 1
  // si mette da parte se regge rispetto a quello che lui stesso ha già messo da parte (la sua misura, non una soglia fissa)
  const miei = (M.voti[chi.id] ??= []), media = miei.length ? miei.reduce((a, b) => a + b, 0) / miei.length : -1
  const vuoto0 = ingombro(best).copre < 0.01 || bv.v <= 0 // un foglio vuoto non è un elemento, nemmeno alla prima ricerca
  const tiene = !vuoto0 && bv.v >= media - 0.02 * (1 + G(chi, 'novita'))
  miei.push(bv.v); if (miei.length > 20) miei.shift()
  const ing = ingombro(best)
  log(`${chi.nome}: ${righe.length - 1} prove, ${tenute} migliorano (voto ${bv.v.toFixed(2)}${media >= 0 ? `, la sua media ${media.toFixed(2)}` : ''}) → ${tiene ? 'lo mette da parte' : 'non lo tiene'}.`)
  return { sheet: best, tool: tool.id, p, poetica: poet, immagine, voto: bv.v, f: bv.f, v: bv.vis, righe, genitori: base ? [base.el.workId] : [], forma: ing.copre > 0.7 ? 'campo' : 'figura', tiene }
}

export function metti(st: AgentState, e: Elemento) { const M = messiDaParte(st); M.elementi = [...M.elementi, e].slice(-90) }
/** un elemento di un altro su cui ricercare un trattamento (chi imita ci va di più) */
export function daTrattare(st: AgentState, chi: AlLavoro, r: () => number): Elemento | null {
  const c = messiDaParte(st).elementi.filter(e => e.autore !== chi.id && !e.genitori.length).slice(-30)
  if (!c.length || r() > 0.3 + 0.4 * G(chi, 'imitazione')) return null
  return c.map(e => ({ e, w: (0.3 + (e.v ? vedi(st, chi, e.v) : piace(chi, e.f))) * r() })).sort((a, b) => b.w - a.w)[0].e
}

// ── il curatore: sceglie, abbina, compone, migliora ──
export type Struttura = 'asse' | 'terzi' | 'diagonale' | 'griglia' | 'costellazione' | 'libera'
export function puoComporre(st: AgentState, usati: Set<string>) { const el = messiDaParte(st).elementi.filter(e => !usati.has(e.workId)); return el.length >= 3 && new Set(el.map(e => e.autore)).size >= 2 }

export async function componiElementi(st: AgentState, r: () => number, chi: AlLavoro, ctx: ToolCtx, usati: Set<string>, carica: (id: string) => Promise<Sheet | null>, log: (m: string) => void): Promise<{ base: Sheet; usati: Elemento[]; struttura: Struttura; perche: string } | null> {
  const el = messiDaParte(st).elementi.filter(e => !usati.has(e.workId)).slice(-40)
  const figure = el.filter(e => e.forma === 'figura'), campi = el.filter(e => e.forma === 'campo')
  if (!el.length) return null
  // il protagonista: quello che gli piace di più tra quelli riusciti (meno se già usato tante volte)
  const val = (e: Elemento) => (0.5 + e.voto) * (0.4 + (e.v ? vedi(st, chi, e.v) : piace(chi, e.f))) / (1 + e.usi * 0.5)
  const prot = (figure.length ? figure : campi).slice().sort((a, b) => val(b) - val(a))[0]
  // abbinare: per affinità (chi ama l'ordine) o per contrasto (chi ha temperamento); meglio se di mani diverse
  const contrasto = G(chi, 'temperamento') > 0.55 || r() < 0.2
  const quanti = Math.max(1, Math.min(4, Math.round(1 + 3 * gu(chi, 'densita') - gu(chi, 'vuoto'))))
  const comp = figure.filter(e => e !== prot).map(e => ({ e, w: (contrasto ? dist(e.f, prot.f) : 1 - dist(e.f, prot.f)) + (e.autore !== prot.autore ? 0.3 : 0) + 0.15 * r() })).sort((a, b) => b.w - a.w).slice(0, quanti).map(x => x.e)
  const campo = campi.length && r() < 0.35 + 0.4 * gu(chi, 'superfici') ? campi.filter(e => e !== prot).sort((a, b) => val(b) - val(a))[0] : undefined
  const struttura: Struttura = r() < 0.35 + 0.4 * G(chi, 'novita') ? 'libera' : gu(chi, 'simmetria') > 0.6 ? 'asse' : G(chi, 'ordine') > 0.62 ? 'griglia' : gu(chi, 'diagonali') > 0.58 ? 'diagonale' : G(chi, 'curiosita') > 0.62 ? 'costellazione' : 'terzi'
  // gli elementi scontornati dal loro foglio: la figura sola, col bordo morbido, senza il suo fondo; i trattamenti a tutta
  // pagina (grana, shader, retino, duotono...) restano a parte e tornano dopo, come pelle di tutta la tavola
  const pelli: { kind: string; canvas: HTMLCanvasElement; blend: Layer['blend']; alpha: number }[] = []
  const ritaglia = async (e: Elemento): Promise<HTMLCanvasElement | null> => {
    const s = await carica(e.workId); if (!s) return null
    if (e.forma === 'campo') return sfuma(flatten({ ...s, bg: 'rgba(0,0,0,0)' }, 1), 0.18)
    const fig = s.layers.filter(l => !ePagina(s, l))
    for (const l of s.layers) if (ePagina(s, l) && l.kind !== 'fondo') pelli.push({ kind: l.kind, canvas: l.canvas, blend: l.blend, alpha: l.alpha })
    // se il foglio era tutto un trattamento (un duotono che ha fuso tutto), la figura si cerca dentro l'immagine intera
    const c = flatten({ ...s, layers: fig.length ? fig : s.layers, bg: 'rgba(0,0,0,0)' }, 1)
    return scontorna(c, s.bg)
  }
  const vuoto = gu(chi, 'vuoto')
  const posti = (n: number): { x: number; y: number; s: number }[] => {
    const P = 0.62 - 0.25 * vuoto, q = 0.28 - 0.1 * vuoto
    if (struttura === 'asse') return [{ x: 0.5, y: 0.42, s: P }, ...Array.from({ length: n }, (_, k) => ({ x: k % 2 ? 0.27 : 0.73, y: 0.72 + 0.1 * Math.floor(k / 2), s: q }))]
    if (struttura === 'griglia') { const g = Math.ceil(Math.sqrt(n + 1)); return Array.from({ length: n + 1 }, (_, k) => ({ x: (k % g + 0.5) / g, y: 0.12 + 0.76 * (Math.floor(k / g) + 0.5) / g, s: 0.8 / g })) }
    if (struttura === 'diagonale') return Array.from({ length: n + 1 }, (_, k) => ({ x: 0.3 + 0.45 * k / Math.max(1, n), y: 0.3 + 0.45 * k / Math.max(1, n), s: P * Math.pow(0.6, k) }))
    if (struttura === 'costellazione') return [{ x: 0.35 + 0.3 * r(), y: 0.35 + 0.3 * r(), s: P }, ...Array.from({ length: n }, () => ({ x: 0.15 + 0.7 * r(), y: 0.15 + 0.7 * r(), s: q * (0.5 + r()) }))]
    // libera: come gli pare, ma con un peso che regge (il protagonista vicino a un punto forte, gli altri gli girano
    // intorno a distanze diverse, sovrapponendosi un poco: un assemblaggio, non un'esposizione)
    if (struttura === 'libera') { const cx = [1 / 3, 2 / 3, 0.5][Math.floor(r() * 3)], cy = [0.38, 0.5, 0.62][Math.floor(r() * 3)], a0 = r() * 6.28
      return [{ x: cx, y: cy, s: P * (0.9 + 0.3 * r()) }, ...Array.from({ length: n }, (_, k) => { const a = a0 + k * 2.4 + (r() - 0.5) * 0.6, d = 0.16 + 0.14 * r()
        return { x: cl(cx + Math.cos(a) * d, 0.18, 0.82), y: cl(cy + Math.sin(a) * d * 1.1, 0.15, 0.8), s: q * (0.7 + 0.8 * r()) } })] }
    return [{ x: 2 / 3, y: 1 / 3, s: P }, ...Array.from({ length: n }, (_, k) => ({ x: k % 2 ? 1 / 3 : 0.25 + 0.15 * k, y: 2 / 3 + 0.08 * (k % 2), s: q }))]
  }
  const scelti = [prot, ...comp], P = posti(comp.length), layers: Layer[] = [], presi: Elemento[] = [], relazioni: string[] = []
  if (campo) { const cv = await ritaglia(campo); if (cv) { layers.push({ id: `el-${campo.workId}`, kind: 'elemento:campo', canvas: cv, x: 0.5, y: 0.5, scale: struttura === 'griglia' ? 1.25 : 0.95, rot: 0, alpha: 0.5 + 0.4 * gu(chi, 'superfici'), blend: 'source-over' }); presi.push(campo) } }
  for (let k = 0; k < scelti.length; k++) {
    const cv = await ritaglia(scelti[k]); if (!cv) continue
    const pt = P[k] ?? P[P.length - 1]
    const rot = struttura === 'costellazione' || struttura === 'libera' ? (r() - 0.5) * 0.4 * (0.3 + gu(chi, 'diagonali')) : 0
    // la finestra: il protagonista fatto della materia del campo di un altro, sotto la sua figura (due mani in una)
    if (k === 0 && layers[0]?.kind === 'elemento:campo' && r() < 0.3 + 0.5 * gu(chi, 'superfici')) layers.push({ id: `fin-${scelti[k].workId}`, kind: 'elemento:finestra', canvas: finestra(cv, layers[0].canvas), x: pt.x, y: pt.y, scale: pt.s, rot, alpha: 0.85, blend: 'source-over' })
    // le figure si posano come inchiostri: si sovrappongono e si vedono attraverso (in moltiplica sulla carta chiara, in luce sulla scura)
    const inchiostro: Layer['blend'] = ctx.tone.dark ? 'screen' : 'multiply'
    const nuovo: Layer = { id: `el-${scelti[k].workId}`, kind: `elemento:${scelti[k].tool}`, canvas: cv, x: pt.x, y: pt.y, scale: pt.s, rot, alpha: k ? 0.8 + 0.2 * r() : 1, blend: k === 0 && !layers.some(l => l.kind === 'elemento:finestra') && gu(chi, 'contrasto') > 0.5 ? 'source-over' : inchiostro }
    // fuori dalle strutture rigide (asse, griglia) ogni pezzo dopo il primo si posa guardando quelli che ci sono già
    if (k > 0 && struttura !== 'griglia' && struttura !== 'asse') { const P2 = posaRispetto({ W: formato.W, H: formato.H, bg: ctx.tone.bg, layers }, nuovo, chi.mano.gusto as Record<string, number>, r); nuovo.x = P2.x; nuovo.y = P2.y; relazioni.push(`il ${scelti[k].tool} di ${scelti[k].nome} ${P2.detto}`) }
    layers.push(nuovo)
    presi.push(scelti[k])
  }
  if (presi.length < 2) return null
  // la pelle comune: uno o due dei trattamenti che le mani avevano messo sui loro fogli tornano su tutta la tavola, sopra a
  // tutte le figure insieme, così la materia (grana, luce, retino, colore) le lega invece di restare chiusa nei rettangoli
  const nP = Math.min(pelli.length, Math.round(0.6 + gu(chi, 'rumore') + gu(chi, 'superfici') + 0.5 * gu(chi, 'densita')))
  const SOFT: Record<string, Layer['blend']> = { grana: 'overlay', shader: 'soft-light', retino: 'multiply', duotono: 'color', sfasa: 'screen', pattern: 'soft-light', luce: 'screen', materia: 'overlay', dither: 'multiply' }
  for (const pl of pelli.sort(() => r() - 0.5).slice(0, nP)) { const k0 = Object.keys(SOFT).find(k => pl.kind.startsWith(k))
    layers.push({ id: `pelle-${pl.kind}-${layers.length}`, kind: `pelle:${pl.kind}`, canvas: pl.canvas, x: 0.5, y: 0.5, scale: formato.H / formato.W, rot: 0, alpha: cl(0.25 + 0.45 * gu(chi, 'rumore') + 0.2 * r(), 0.2, 0.8), blend: k0 ? SOFT[k0] : 'soft-light' }) }
  let base: Sheet = { W: formato.W, H: formato.H, bg: ctx.tone.bg, layers }
  // migliorare: qualche ritocco di posto e misura, tenuto se il suo occhio la vede meglio
  const it: Intention = { ...ctx.intention, targets: Object.fromEntries(Object.entries(chi.mano.gusto).filter(([, x]) => Math.abs(x - 0.45) > 0.15)) }
  const guarda = (s: Sheet) => { const x = visto(st, s, it); return 0.4 * x.score + vedi(st, chi, x.v) }
  let bv = guarda(base), ritocchi = 0
  for (let k = 0; k < 4 + Math.round(4 * G(chi, 'ordine')); k++) {
    const mob = base.layers.map((l, j) => l.kind.startsWith('pelle:') ? -1 : j).filter(j => j >= 0), i = mob[Math.floor(r() * mob.length)], l = base.layers[i]
    const nl = { ...l, x: cl(l.x + (r() - 0.5) * 0.12, 0.1, 0.9), y: cl(l.y + (r() - 0.5) * 0.12, 0.1, 0.9), scale: l.scale * (0.85 + 0.3 * r()) }
    const prova = { ...base, layers: base.layers.map((x, j) => j === i ? nl : x) }, v = guarda(prova)
    if (v > bv) { base = prova; bv = v; ritocchi++ }
  }
  for (const e of presi) e.usi++
  const perche = `${struttura}, ${contrasto ? 'per contrasto' : 'per affinità'}: ${presi.map(e => `${e.tool} di ${e.nome}`).join(', ')}${relazioni.length ? `; ${relazioni.join('; ')}` : ''}${nP ? `; sopra, la pelle di ${pelli.slice(0, nP).map(x => x.kind).join(' e ')}` : ''}; ${ritocchi} ritocchi`
  log(`${chi.nome} compone dai messi da parte (${new Set(presi.map(e => e.nome)).size} mani): ${perche}.`)
  return { base, usati: presi, struttura, perche }
}
