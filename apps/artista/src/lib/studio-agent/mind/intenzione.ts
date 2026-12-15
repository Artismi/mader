// ── l'intenzione e la sua procedura ──
// La radice di un'opera non è un copione (prima la scena, poi il pattern, poi lo shader, poi la luce...), è
// un'intenzione aperta: dei soggetti, quello che succede tra loro (uno emerge dall'altro, lo contiene, ci si scioglie
// dentro, lo attraversa...), una luce, una materia, un peso, un ritmo, i colori di quello che ama. L'intenzione nasce
// dalle sue parole, da quello che ha letto e da quello che guarda, e non ripete quelle che ha avuto da poco.
// Da lì chi lavora scrive una procedura completa: con che strumento fare ogni soggetto e con quali regolazioni, come
// metterli in relazione, quali trattamenti per la luce e la materia. Ne scrive più d'una (interpretazioni diverse), le fa,
// le guarda con il suo occhio, tiene la migliore e la rivede un passo alla volta.
import { formato } from '../core/formato'
import type { AgentState, Intention } from '../core/types'
import type { AlLavoro } from './mani'
import { TOOLS, type Params, type ToolCtx } from '../hands/tools'
import { emptySheet, flatten, newCanvas, type Sheet, type Layer } from '../hands/sheet'
import { look } from './studio'
import { rasterize, palette as paletteDi } from '../eyes/measure'
import { occhi, type Visto } from '../eyes/occhioDi'
import { ingombro, vedi } from './messi'
import { deriva, componiStrati, varia, imparaGrammatica, type Derivazione } from './grammatica'

export type Aspetto = 'figura' | 'campo' | 'segno' | 'folla'
export type Relazione = 'emerge da' | 'contiene' | 'si scioglie in' | 'attraversa' | 'fa ombra a' | 'si ripete in' | 'si oppone a' | 'resta solo in'
export type Soggetto = { parola: string; aspetto: Aspetto }
export type Qualita = { luce: 'alba' | 'notte' | 'piena' | 'radente'; materia: 'liscia' | 'granulosa' | 'liquida' | 'cristallina' | 'bruciata'; peso: 'leggero' | 'pesante'; ritmo: 'fermo' | 'pulsante' | 'disperso'; scala: 'intima' | 'monumentale' }
export type Intenzione = { idea: string; soggetti: Soggetto[]; rel: { a: number; r: Relazione; b: number } | null; q: Qualita; colori: string[] }

const uno = <T,>(r: () => number, xs: readonly T[]) => xs[Math.floor(r() * xs.length)]
const pesato = <T extends string>(r: () => number, w: Record<T, number>): T => { const ks = Object.keys(w) as T[], t = ks.reduce((a, k) => a + Math.max(0, w[k]), 0); let x = r() * t; for (const k of ks) if ((x -= Math.max(0, w[k])) <= 0) return k; return ks[0] }
const G = (chi: AlLavoro, k: string) => chi.geni?.[k] ?? 0.5
const gu = (chi: AlLavoro, k: string) => chi.mano.gusto[k] ?? 0.45
const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x))

type ConIntenzioni = AgentState & { intenzioni?: Record<string, string[]> }
/** l'intenzione: aperta, sua. parole = quelle che ha in mente (sua, del giorno, delle letture, delle cose che ama) */
export function immagina(st: AgentState, r: () => number, chi: AlLavoro, parole: string[]): Intenzione {
  const P = [...new Set(parole.map(w => (w ?? '').trim().toLowerCase().replace(/[«»"'.,;:!?]/g, '')).filter(w => w.length > 2))] // la stessa parola scritta in due modi è una parola sola
  const recenti = ((st as ConIntenzioni).intenzioni ??= {})[chi.id] ??= []
  let best: Intenzione | null = null
  for (let k = 0; k < 6; k++) { // ne pensa qualcuna e tiene la prima che non ha già avuto
    const n = r() < 0.25 + 0.4 * gu(chi, 'vuoto') ? 1 : r() < 0.7 ? 2 : 3
    const mescolate = P.slice().sort(() => r() - 0.5) // parole diverse per ogni soggetto: due soggetti uguali non sono una relazione
    const n2 = Math.min(n, Math.max(1, mescolate.length))
    const soggetti: Soggetto[] = Array.from({ length: n2 }, (_, i) => ({ parola: mescolate[i] ?? 'cosa', aspetto: pesato<Aspetto>(r, { figura: 1 + gu(chi, 'superfici'), campo: i === 0 ? 0.4 + gu(chi, 'superfici') : 0.3, segno: 0.5 + gu(chi, 'curve') + gu(chi, 'vuoto') * 0.5, folla: 0.3 + gu(chi, 'densita') }) }))
    const rel: Intenzione['rel'] = n2 >= 2 ? { a: 0, b: 1, r: pesato<Relazione>(r, {
      'emerge da': 0.5 + G(chi, 'curiosita'), 'contiene': 0.4 + G(chi, 'ordine'), 'si scioglie in': 0.4 + gu(chi, 'curve') + G(chi, 'novita') * 0.5, 'attraversa': 0.3 + gu(chi, 'diagonali') + G(chi, 'temperamento') * 0.5,
      'fa ombra a': 0.3 + gu(chi, 'contrasto'), 'si ripete in': 0.3 + gu(chi, 'densita') + G(chi, 'ostinazione') * 0.5, 'si oppone a': 0.3 + G(chi, 'temperamento') + gu(chi, 'simmetria') * 0.5, 'resta solo in': 0.2 + gu(chi, 'vuoto'),
    }) } : null
    const q: Qualita = {
      luce: pesato(r, { alba: 0.5 + G(chi, 'novita') * 0.5, notte: 0.4 + gu(chi, 'contrasto') * 0.6, piena: 0.4 + gu(chi, 'superfici') * 0.5, radente: 0.3 + gu(chi, 'diagonali') * 0.6 }),
      materia: pesato(r, { liscia: 0.3 + gu(chi, 'vuoto') * 0.5, granulosa: 0.3 + gu(chi, 'rumore'), liquida: 0.3 + gu(chi, 'curve'), cristallina: 0.3 + gu(chi, 'simmetria'), bruciata: 0.2 + G(chi, 'temperamento') * 0.6 }),
      peso: r() < 0.5 + 0.4 * (gu(chi, 'contrasto') - gu(chi, 'vuoto')) ? 'pesante' : 'leggero',
      ritmo: pesato(r, { fermo: 0.3 + G(chi, 'ordine') * 0.5, pulsante: 0.3 + G(chi, 'temperamento') * 0.5, disperso: 0.3 + G(chi, 'curiosita') * 0.5 }),
      scala: r() < 0.4 + 0.4 * gu(chi, 'vuoto') ? 'intima' : 'monumentale',
    }
    // i colori: quelli delle immagini che ama (il suo occhio), non una tavolozza di regola
    const o = occhi(st)[chi.id], amate = o?.amate ?? []
    const da = amate.length ? amate[Math.floor(r() * amate.length)].palette : []
    const colori = da.length >= 2 ? da.slice() : ['#111111', '#ebe6dc', '#e3361b']
    const s0 = soggetti[0], s1 = soggetti[1]
    const LUCE = { alba: 'in una luce d\'alba', notte: 'di notte', piena: 'in piena luce', radente: 'con una luce radente' }[q.luce]
    const idea = `${s0.parola}${rel && s1 ? ` che ${rel.r} ${s1.parola}` : ' da solo'}${soggetti[2] ? `, e ${soggetti[2].parola} intorno` : ''}, ${LUCE}, materia ${q.materia}, ${q.peso}, ${q.ritmo}`
    const it = { idea, soggetti, rel, q, colori }
    if (!recenti.includes(idea.split(',')[0])) { best = it; break }
    best ??= it
  }
  recenti.push(best!.idea.split(',')[0]); if (recenti.length > 30) recenti.shift()
  return best!
}

// gli strumenti per fare un soggetto di un certo aspetto, e quelli che danno una luce o una materia
const PER_ASPETTO: Record<Aspetto, string[]> = {
  figura: ['cristallo', 'atomi', 'roccia', 'cosmo', 'semina', 'geometria', 'ornato', 'caleido', 'luce3d', 'camera', 'ricetta'],
  campo: ['shader', 'codice', 'acqua', 'vetro', 'universo', 'ondine', 'pattern', 'mosaico', 'flusso', 'colata'],
  segno: ['traccia', 'flusso', 'ondine', 'geometria', 'ornato'],
  folla: ['sciame', 'particelle', 'semina', 'atomi', 'mosaico', 'tasselli'],
}
const PER_MATERIA: Record<Qualita['materia'], string[]> = { liscia: [], granulosa: ['grana', 'dither', 'retino'], liquida: ['deforma', 'sfasa', 'stiro'], cristallina: ['duotono', 'affettatore', 'retino'], bruciata: ['ombra', 'materia', 'filtro', 'memoria'] }
const PER_LUCE: Record<Qualita['luce'], string[]> = { alba: ['luce'], notte: ['duotono', 'ombra'], piena: [], radente: ['luce', 'ombra'] }

type Passo = { tool: string; p: Params; dove: number | 'tutto'; perche: string }
type Procedura = { genera: Passo[]; posti: { x: number; y: number; s: number; rot: number; alpha: number; blend: GlobalCompositeOperation }[]; tratta: Passo[]; fondo: string }
export type Opera = { sheet: Sheet; intenzione: Intenzione; voto: number; v: Visto; passi: { tool: string; params: Params; kept: boolean; delta: number }[] }

const TOOL = (id: string) => TOOLS.find(t => t.id === id)
/** il posto di ogni soggetto: dalla relazione, dalla scala, dal ritmo (una geometria che viene dall'idea, non da un menù) */
function posti(it: Intenzione, r: () => number): Procedura['posti'] {
  const big = it.q.scala === 'monumentale' ? 0.95 : 0.55, j = () => (r() - 0.5) * 0.12
  const out: Procedura['posti'] = it.soggetti.map((s, i) => ({ x: 0.5 + j(), y: 0.5 + j(), s: s.aspetto === 'campo' ? 1.3 : i === 0 ? big : big * 0.55, rot: it.q.ritmo === 'disperso' ? (r() - 0.5) * 0.6 : 0, alpha: 1, blend: 'source-over' as GlobalCompositeOperation }))
  const R = it.rel?.r, a = out[0], b = out[1]
  if (b) switch (R) {
    case 'emerge da': b.x = a.x + j(); b.y = a.y - a.s * 0.35; break
    case 'contiene': b.x = a.x; b.y = a.y; b.s = a.s * 0.4; break
    case 'si scioglie in': b.x = a.x + 0.15; b.y = a.y + 0.1; b.alpha = 0.55; b.blend = 'soft-light'; break
    case 'attraversa': b.s = 1.2; b.rot = (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.4); b.x = 0.5; b.y = 0.5; break
    case 'fa ombra a': b.x = a.x + 0.06; b.y = a.y + 0.08; b.s = a.s; b.alpha = 0.45; b.blend = 'multiply'; break
    case 'si ripete in': b.s = a.s * 0.25; break
    case 'si oppone a': a.x = 0.3; b.x = 0.7; a.y = 0.4 + j(); b.y = 0.6 + j(); b.s = a.s; break
    case 'resta solo in': a.s = 0.25; a.x = 0.3 + r() * 0.4; a.y = 0.3 + r() * 0.4; b.s = 1.3; b.alpha = 0.7; break
  }
  if (out[2]) { out[2].s = big * 0.3; out[2].x = r() < 0.5 ? 0.2 : 0.8; out[2].y = 0.2 + r() * 0.6 }
  return out
}

/** una procedura per l'intenzione: uno strumento per ogni soggetto (dove porta il suo gusto e la sua esperienza), i trattamenti per luce e materia */
function scrivi(st0: AgentState, it: Intenzione, chi: AlLavoro, r: () => number, c: ToolCtx, vuoto: Sheet): Procedura {
  // l'esperienza conta, ma quello che ha appena usato lo stanca (e la curiosità porta dove ha usato poco)
  const stanco = (st0 as ConIntenzioni & { usati?: Record<string, string[]> }).usati?.[chi.id] ?? []
  const esp = (id: string) => (1 + Math.max(0, chi.mano.tools[id]?.gain ?? 0) * 2 + G(chi, 'curiosita') * 2 * Math.max(0, 1 - (chi.mano.tools[id]?.uses ?? 0) / 15)) / (1 + 1.5 * stanco.filter(x => x === id).length)
  const genera: Passo[] = it.soggetti.map((s, i) => {
    const cand = PER_ASPETTO[s.aspetto].filter(id => { const t = TOOL(id); try { return !!t && t.available(vuoto, c) } catch { return false } })
    const tool = pesato(r, Object.fromEntries(cand.map(id => [id, esp(id) * (0.5 + r())])) as Record<string, number>)
    const t = TOOL(tool)!, p = t.propose(vuoto, c)
    return { tool, p, dove: i, perche: `«${s.parola}» come ${s.aspetto}` }
  })
  const tratta: Passo[] = []
  for (const [lista, cosa] of [[PER_MATERIA[it.q.materia], `materia ${it.q.materia}`], [PER_LUCE[it.q.luce], `luce ${it.q.luce}`]] as [string[], string][]) {
    const ok = lista.filter(id => TOOL(id)); if (!ok.length || r() < 0.2) continue
    const tool = uno(r, ok), dove: number | 'tutto' = r() < 0.5 ? 'tutto' : Math.floor(r() * it.soggetti.length)
    tratta.push({ tool, p: {}, dove, perche: `${cosa}${dove === 'tutto' ? ', su tutto' : `, su «${it.soggetti[dove].parola}»`}` })
  }
  const lum = (h: string) => { const n = parseInt(h.replace('#', '').slice(0, 6), 16); return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 }
  const ord = it.colori.slice().sort((a, b) => lum(a) - lum(b))
  const fondo = it.q.luce === 'notte' ? ord[0] : it.q.luce === 'alba' || it.q.peso === 'leggero' ? ord[ord.length - 1] : uno(r, it.colori)
  return { genera, posti: posti(it, r), tratta, fondo }
}

/** fare la procedura: ogni soggetto sul suo foglio (ritagliato se è una figura), messo al suo posto; poi i trattamenti */
async function fai(pr: Procedura, it: Intenzione, c0: ToolCtx, dim = 1): Promise<Sheet | null> {
  const Wd = Math.round(formato.W * dim), Hd = Math.round(formato.H * dim) // dim < 1: un bozzetto, piccolo e veloce
  const c: ToolCtx = { ...c0, tone: { ...c0.tone, bg: pr.fondo }, colori: it.colori, noText: true }
  const layers: Layer[] = []
  for (let i = 0; i < pr.genera.length; i++) {
    const g = pr.genera[i], t = TOOL(g.tool); if (!t) continue
    let s: Sheet; try { s = await t.apply(emptySheet(Wd, Hd, pr.fondo), g.p, c) } catch { continue }
    const cv0 = flatten({ ...s, bg: 'rgba(0,0,0,0)' }, 1), ing = ingombro(s)
    if (ing.copre < 0.004) continue
    let cv = cv0
    if (it.soggetti[i].aspetto !== 'campo' && ing.copre < 0.75) { const x0 = Math.max(0, ing.x0 - 0.02) * Wd, y0 = Math.max(0, ing.y0 - 0.02) * Hd, w = Math.min(1, ing.x1 + 0.02) * Wd - x0, h = Math.min(1, ing.y1 + 0.02) * Hd - y0; if (w > 8 && h > 8) { cv = newCanvas(Math.round(w), Math.round(h)); cv.getContext('2d')!.drawImage(cv0, x0, y0, w, h, 0, 0, w, h) } }
    const P = pr.posti[i]
    if (it.rel?.r === 'si ripete in' && i === 1) { for (let k = 0; k < 7; k++) layers.push({ id: `s${i}-${k}`, kind: `elemento:${g.tool}`, canvas: cv, x: 0.15 + 0.7 * ((k * 0.618) % 1), y: 0.15 + 0.7 * ((k * 0.382 + 0.1) % 1), scale: P.s * (0.7 + 0.6 * ((k * 0.73) % 1)), rot: P.rot, alpha: P.alpha, blend: P.blend }) }
    else layers.push({ id: `s${i}`, kind: `elemento:${g.tool}`, canvas: cv, x: P.x, y: P.y, scale: P.s, rot: P.rot, alpha: P.alpha, blend: P.blend })
    // emergere: il primo soggetto copre la parte bassa del secondo (che ne esce)
    if (it.rel?.r === 'emerge da' && i === 1 && layers.length >= 2) { const a = layers.find(l => l.id === 's0'); if (a) { layers.splice(layers.indexOf(a), 1); layers.push(a) } }
  }
  if (!layers.length) return null
  let s: Sheet = { W: Wd, H: Hd, bg: pr.fondo, layers }
  for (const tp of pr.tratta) {
    const t = TOOL(tp.tool); if (!t) continue
    try {
      if (tp.dove === 'tutto') { const p = Object.keys(tp.p).length ? tp.p : t.propose(s, c); tp.p = p; s = await t.apply(s, p, c) }
      else { const l = s.layers.find(x => x.id === `s${tp.dove}`); if (!l) continue; const sub: Sheet = { W: Wd, H: Hd, bg: 'rgba(0,0,0,0)', layers: [{ ...l, x: 0.5, y: 0.5, rot: 0, scale: 1, alpha: 1, blend: 'source-over' }] }; const p = Object.keys(tp.p).length ? tp.p : t.propose(sub, c); tp.p = p; const s2 = await t.apply(sub, p, c); const cv = flatten({ ...s2, bg: 'rgba(0,0,0,0)' }, 1); const g = newCanvas(l.canvas.width, l.canvas.height).getContext('2d')!; g.drawImage(cv, 0, 0, g.canvas.width, g.canvas.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(l.canvas, 0, 0); s = { ...s, layers: s.layers.map(x => x.id === l.id ? { ...x, canvas: g.canvas } : x) } }
    } catch { /* il trattamento non prende: resta com'era */ }
  }
  return s
}

const mostra = (x: unknown) => typeof x === 'number' ? (Math.abs(x) < 10 ? x.toFixed(2) : String(Math.round(x))) : String(x)
/** l'opera: un'intenzione, più procedure (interpretazioni), la migliore per il suo occhio, poi rivista passo per passo */
export async function opera(st: AgentState, r: () => number, chi: AlLavoro, ctx: ToolCtx, it: Intenzione, log: (m: string) => void): Promise<Opera | null> {
  const intent: Intention = { ...ctx.intention, word: it.soggetti[0]?.parola ?? ctx.intention.word, targets: { vuoto: it.q.scala === 'intima' ? 0.6 : 0.3, contrasto: it.q.peso === 'pesante' ? 0.7 : 0.35, rumore: it.q.materia === 'granulosa' || it.q.materia === 'bruciata' ? 0.6 : 0.3, curve: it.q.materia === 'liquida' ? 0.65 : 0.4 }, tools: [] }
  const vuoto = emptySheet(formato.W, formato.H, it.colori[0]), c: ToolCtx = { ...ctx, intention: intent, colori: it.colori, noText: true }
  // il mestiere nel giudizio: l'occhio ama la ricchezza, il designer l'economia. Oltre quattro cose sulla pagina (fondo e
  // grana non contano) ogni strato in più costa; una pagina che ha una regia (il motivo disposto, le parole con il loro
  // posto) vale di più di un accumulo
  const mestiere = (d?: Derivazione) => { if (!d) return 0; const cose = d.nodi.filter(n => !['fondo', 'grana'].includes(n.ruolo)).length
    return -0.045 * Math.max(0, cose - 4) + (d.regole.some(x => x.startsWith('tavola composta')) ? 0.12 : d.regole.some(x => x.startsWith('regia della pagina')) ? 0.06 : 0) }
  const guarda = (s: Sheet, d?: Derivazione) => { const l = look(st, s, intent), v: Visto = { words: l.words, palette: paletteDi(rasterize(flatten(s, 0.25))), f: { ...l.f } }; return { voto: 0.35 * l.score + 0.65 * vedi(st, chi, v) + mestiere(d), v } }
  log(`${chi.nome} ha in mente: ${it.idea}.`)
  // più interpretazioni dell'intenzione (chi è curioso ne prova di più)
  // i bozzetti: prima tante idee piccole (un quarto di lato, veloci), come i thumbnail di un designer; poi le due migliori
  // si fanno in grande e si sceglie fra quelle. Prima si facevano 2–4 interpretazioni già in grande
  const N = 6 + Math.round(4 * G(chi, 'curiosita'))
  // la procedura viene dalla grammatica delle tavole (mind/grammatica.ts): strati con un ruolo, regole pesate dal suo gusto,
  // rotture consapevoli. Prima era uno strumento per soggetto, ritagliato e posato su un fondo pieno
  const bozzetti: { d: Derivazione; voto: number }[] = []
  for (let k = 0; k < N; k++) {
    const d = deriva(st, it, chi, r, c, vuoto), s = await componiStrati(JSON.parse(JSON.stringify(d)), c, 200, 250, it.colori, r).catch(() => null); if (!s) continue
    bozzetti.push({ d, voto: guarda(s, d).voto })
  }
  bozzetti.sort((a, b) => b.voto - a.voto)
  let best: { d: Derivazione; s: Sheet; voto: number; v: Visto } | null = null
  for (const b of bozzetti.slice(0, 2)) {
    const s = await componiStrati(b.d, c, formato.W, formato.H, it.colori, r).catch(() => null); if (!s) continue
    const g = guarda(s, b.d)
    if (!best || g.voto > best.voto) best = { d: b.d, s, ...g }
  }
  if (!best) return null
  const descr = (d: Derivazione) => d.nodi.map(n => `${n.ruolo} ${n.tool}`).join(' + ')
  const passi: Opera['passi'] = [
    ...best.d.nodi.map(n => ({ tool: n.tool, params: { ...n.p, ruolo: n.ruolo, perche: n.perche, ...(n.rotta ? { rompe: n.rotta } : {}) }, kept: true, delta: 0 })),
    ...(it.rel ? [{ tool: `relazione: ${it.rel.r}`, params: { perche: `${it.soggetti[it.rel.a].parola} ${it.rel.r} ${it.soggetti[it.rel.b].parola}` }, kept: true, delta: 0 }] : []),
  ]
  log(`${chi.nome}: ${N} bozzetti, due in grande, tiene ${descr(best.d)} (voto ${best.voto.toFixed(2)}).`)
  for (const x of best.d.regole.filter(x => x.startsWith('rompe'))) log(`${chi.nome} ${x.replace(/^rompe: /, 'rompe la ricetta: ')}.`)
  // la revisione: un passo alla volta sulla derivazione (regolazioni, posti, fusioni, fonti, strati in più o in meno)
  const K = 3 + Math.round(4 * G(chi, 'ostinazione') + 2 * G(chi, 'ordine'))
  let migliora = 0
  for (let k = 0; k < K; k++) {
    const { d, cosa } = varia(st, best.d, it, chi, r, c, vuoto); if (cosa === 'niente') continue
    const s = await componiStrati(d, c, formato.W, formato.H, it.colori, r).catch(() => null); if (!s) continue
    const g = guarda(s, d), meglio = g.voto > best.voto + 0.004
    passi.push({ tool: `rivede: ${cosa}`, params: { perche: meglio ? `meglio (${best.voto.toFixed(2)}→${g.voto.toFixed(2)})` : `no (${g.voto.toFixed(2)})` }, kept: meglio, delta: g.voto - best.voto })
    if (meglio) { best = { d, s, ...g }; migliora++ }
  }
  imparaGrammatica(st, chi.id, best.d, best.voto)
  { const U = ((st as ConIntenzioni & { usati?: Record<string, string[]> }).usati ??= {}); const u = (U[chi.id] ??= []); u.push(...best.d.nodi.filter(n => !['fondo', 'campo', 'materia', 'luce', 'grana'].includes(n.ruolo)).map(n => n.tool)); if (u.length > 12) u.splice(0, u.length - 12) }
  log(`${chi.nome} rivede: ${K} passi, ${migliora} tenuti (voto ${best.voto.toFixed(2)}).`)
  return { sheet: best.s, intenzione: it, voto: best.voto, v: best.v, passi }
}
