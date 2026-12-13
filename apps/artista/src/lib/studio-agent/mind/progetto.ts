// Il progetto di una tavola: prima di toccare il foglio, chi lavora decide che cosa mostrare e come, nei dettagli.
import { trattaVario } from './varia'
//
//  1. il METODO: rappresentare la cosa (la parola nomina un soggetto), farne una METAFORA (un soggetto sta per il concetto),
//     RACCONTARLA (la stessa cosa a tre scale, come in un viaggio dal cosmo all'atomo), ILLUSTRARLA (la tavola scientifica,
//     con la figura e i suoi dati veri), oppure lavorare in ASTRATTO (la forma per sé, uno strumento studiato a fondo);
//  2. il SOGGETTO, dall'iconografia (mind/iconografia.ts): la parola e il suo campo, la sua iconografia personale;
//  3. l'INQUADRATURA: il piano (dal campo lunghissimo al macro), dove sta il soggetto (al centro, sui terzi, tagliato dal
//     bordo), l'angolo e l'inclinazione: dal gusto e dalla firma di chi lavora;
//  4. i COLORI: veri (stateyour li dà) o del suo tono, e allora lo scatto lo dichiara: «colori dell'abitante, non veri»;
//  5. i TRATTAMENTI: pochi, scelti per una ragione, e solo tra gli strumenti che conosce;
//  6. poi lo fa, e GUARDA: per i soggetti di stateyour prova alcune inquadrature in fila e tiene quella che la misura di
//     stateyour (bellezzaImmagine) dice migliore; se il soggetto non si vede (il vuoto), si avvicina. I dati non si
//     ritoccano: si cambia l'inquadratura (le regole di stateyour, PER_COPIBOLO.md §7).
//
// Ogni scelta ha la sua ragione, scritta nel diario della tavola.

import type { AgentState, Features } from '../core/types'
import type { Rnd } from '../core/rng'
import { RECIPES, TONES, defaults, type Tone } from '@/components/studio/genera/recipes'
import { LOOKS } from '@/components/studio/fx/catalog'
import { newCanvas, withLayer, flatten, type Sheet } from '../hands/sheet'
import { applica, textLayer, toolById, type ToolCtx } from '../hands/tools'
import type { Scena, Costruzione } from './scena'
import type { Mano } from './mani'
import { SOGGETTI, PIANI, GRANDEZZA, candidati, aScaleDiverse, soggettoDi, type Soggetto, type Ordine, type Modo, type Piano } from './iconografia'

export interface Trattamento { tool: string; p: Record<string, unknown>; perche: string }
export interface Progetto {
  modo: Modo; soggetto: Soggetto; altri: Soggetto[]; piano: Piano; ordine: Ordine
  trattamenti: Trattamento[]; zona: 'alto' | 'basso'; perche: string[]; dichiara: string[]
}
type ConIcono = Mano & { icono?: Record<string, number> }
const c01 = (x: number) => Math.max(0, Math.min(1, x))
const r2 = (x: number) => Math.round(x * 100) / 100
const pesato = <T,>(r: Rnd, xs: T[], w: (x: T) => number): T => {
  const ws = xs.map(x => Math.max(0, w(x))), s = ws.reduce((a, b) => a + b, 0); if (!(s > 0)) return xs[Math.floor(r() * xs.length)]
  let u = r() * s; for (let i = 0; i < xs.length; i++) { u -= ws[i]; if (u <= 0) return xs[i] } return xs[xs.length - 1]
}
type ConRecenti = AgentState & { soggettiRecenti?: string[] }

/** il gusto di chi lavora, con i valori di mezzo dove non c'è */
const gustoDi = (m?: Mano): Features => ({ vuoto: 0.4, densita: 0.4, contrasto: 0.5, saturazione: 0.4, complessita: 0.5, diagonali: 0.3, terzi: 0.6, squilibrio: 0.3, simmetria: 0.4, linee: 0.4, punti: 0.4, ...(m?.gusto ?? {}) })

/** i soggetti che si possono fare adesso (le foto del cosmo ci sono solo dopo che il fotografo è passato) */
export function disponibile(s: Soggetto, ctx: ToolCtx, sheet: Sheet): boolean {
  const t = toolById(s.tool); if (!t) return false
  try { return t.available(sheet, ctx) } catch { return false }
}

export function progettaTavola(st: AgentState, r: Rnd, sc: Scena, ctx: ToolCtx, sheet: Sheet, chi?: { nome: string; mano: Mano } | null, metodo?: string): Progetto {
  const M = chi?.mano as ConIcono | undefined, g = gustoDi(M), icono = M?.icono ?? {}
  const perche: string[] = [], dichiara: string[] = []
  const recenti = (st as ConRecenti).soggettiRecenti ?? []
  // 1. i soggetti possibili per questa parola, poi il metodo
  const cand = candidati(sc.word, sc.campo, sc.q, icono, s => disponibile(s, ctx, sheet))
    .map(c => ({ ...c, peso: c.peso * (recenti.slice(-6).includes(c.s.id) ? 0.25 : 1) }))
  const top = cand.slice(0, 8)
  const pesoModo = (m: Modo) => {
    const mio = 1 + (icono[`modo:${m}`] ?? 0)
    const base = m === 'rappresentativo' ? (top.some(c => c.modo === 'rappresentativo') ? 1.6 : 0.1)
      : m === 'metaforico' ? 1.2 + (g.complessita ?? 0.5) * 0.4
        : m === 'narrativo' ? (sc.forma === 'racconto' ? 1.4 : 0.45) + (g.complessita ?? 0.5) * 0.3
          : m === 'illustrativo' ? (sc.forma === 'mappa' ? 1 : 0.4) + (g.terzi ?? 0.5) * 0.4
            : (sc.forma === 'sensazione' ? 1.1 : 0.35) + (metodo === 'libero' ? 0.4 : 0) + (g.vuoto ?? 0.4) * 0.3
    return base * mio
  }
  const modo = pesato(r, ['rappresentativo', 'metaforico', 'narrativo', 'illustrativo', 'astratto'] as Modo[], pesoModo)
  // 2. il soggetto
  const scelti = modo === 'rappresentativo' ? top.filter(c => c.modo === 'rappresentativo') : modo === 'astratto' ? top.filter(c => ['moto', 'ornamento', 'codice', 'particelle', 'atomi', 'inchiostro'].includes(c.s.famiglia)) : top
  const pool = scelti.length ? scelti : top.length ? top : SOGGETTI.filter(s => disponibile(s, ctx, sheet)).map(s => ({ s, modo, peso: 1, perche: `${s.nome}, per gusto` }))
  const c0 = pesato(r, pool.slice(0, 5), c => c.peso ** 1.5)
  const soggetto = c0.s
  ;(st as ConRecenti).soggettiRecenti = [...recenti, soggetto.id].slice(-20)
  perche.push(`metodo ${modo}: ${c0.perche}`)
  // 3. l'inquadratura: il piano dal suo gusto (chi ama il vuoto si allontana, chi ama la densità si avvicina), dal metodo
  const vicino = c01(0.45 + 0.5 * ((g.densita ?? 0.4) - (g.vuoto ?? 0.4)) + (modo === 'astratto' ? 0.3 : modo === 'illustrativo' ? -0.15 : 0))
  const iPiano = Math.max(0, Math.min(PIANI.length - 1, Math.round(vicino * (PIANI.length - 1) + (r() - 0.5) * 2)))
  let piano = PIANI[iPiano]
  if (soggetto.id === 'campo di stelle') piano = 'campo lungo' // le stelle si guardano da lontano: vicino restano poche
  if (soggetto.famiglia === 'moto' || soggetto.famiglia === 'ornamento' || soggetto.famiglia === 'codice') piano = 'totale'
  const [gmin, gmax] = GRANDEZZA[piano]
  const grandezza = gmin + (gmax - gmin) * c01(r() * 0.5 + (g.densita ?? 0.4) * 0.5)
  // dove: la simmetria e l'illustrazione vogliono il centro; i terzi e lo squilibrio lo spostano; la firma dice l'angolo
  const angolo = M?.firma.angolo ?? 'br'
  const alCentro = modo === 'illustrativo' || (g.simmetria ?? 0.4) > 0.6 || soggetto.q.simmetria !== undefined && (soggetto.q.simmetria ?? 0) > 0.7 && r() < 0.6
  const taglio = !alCentro && grandezza > 1 && (g.squilibrio ?? 0.3) > 0.35
  const sx = angolo.endsWith('r') ? 1 : -1, sy = angolo.startsWith('b') ? 1 : -1
  const cx = alCentro ? 0.5 : 0.5 + sx * (taglio ? 0.22 + 0.12 * (g.squilibrio ?? 0.3) : 1 / 6)
  const cy = alCentro ? 0.44 : 0.5 + sy * (taglio ? 0.2 : 1 / 6) - 0.04
  const zona: 'alto' | 'basso' = cy > 0.5 ? 'alto' : 'basso'
  perche.push(`${piano} (${r2(grandezza)} del lato), ${alCentro ? 'al centro' : taglio ? 'tagliato dal bordo' : 'sui terzi'}`)
  const rot = (g.diagonali ?? 0.3) > 0.45 ? (sx * sy) * (0.25 + (g.diagonali ?? 0.3) * 0.5) : r() * Math.PI * 2 * (soggetto.famiglia === 'cosmo' || soggetto.famiglia === 'atomi' ? 1 : 0.02)
  const incl = c01(0.15 + (g.diagonali ?? 0.3) * 0.6 + (r() - 0.5) * 0.3)
  // 4. i colori: veri, a meno che la sua firma non sia forte (allora il tono) o il suo gusto non voglia un colore solo
  const colori: Ordine['colori'] = (g.saturazione ?? 0.4) < 0.18 ? 'uno' : (M?.firma.forza ?? 0.3) > 0.45 && r() < 0.6 ? 'tono' : 'veri'
  if (colori !== 'veri') dichiara.push('colori dell\'abitante, non veri')
  if (soggetto.tool === 'atomi' && colori === 'veri') dichiara.push('colori convenzionali degli elementi (CPK)')
  // 5. quanta materia, quanto dettaglio, quanta luce: dal gusto e dalla parola (le sue radici di luce e di peso)
  const ordine: Ordine = {
    piano, grandezza, cx, cy, rot, incl, tono: { bg: ctx.tone.bg, ink: ctx.tone.ink, acc: ctx.tone.acc, dark: ctx.tone.dark }, gusto: g,
    pieno: soggetto.fondo === 'suo' || modo === 'astratto', densita: c01((g.densita ?? 0.4) * 0.7 + Math.max(0, sc.q.densita ?? 0) * 0.3 + 0.15),
    dettaglio: c01((g.complessita ?? 0.5) * 0.8 + Math.max(0, sc.q.complessita ?? 0) * 0.2), luce: c01(0.5 + 0.35 * (sc.q.luminosita ?? 0) + 0.25 * ((g.contrasto ?? 0.5) - 0.5)),
    profondita: c01(0.3 + (g.complessita ?? 0.5) * 0.4), colori, seme: 1 + Math.floor(r() * 1e9),
  }
  if (soggetto.tool === 'semina') ordine.ricetta = regolaRicetta(soggetto.regola(ordine).recipe as string, ordine, ctx.tone)
  // il racconto: la stessa cosa a tre scale, dalla più grande alla più piccola (o al contrario, per chi ama rompere l'ordine)
  let altri: Soggetto[] = []
  if (modo === 'narrativo') {
    altri = aScaleDiverse(soggetto, 3).filter(s => disponibile(s, ctx, sheet))
    if (altri.length < 3) altri = [soggetto, ...SOGGETTI.filter(s => s.id !== soggetto.id && s.fondo === 'suo' && disponibile(s, ctx, sheet) && s.scala !== 'nessuna')].slice(0, 3)
    const SC = ['cosmica', 'galattica', 'stellare', 'planetaria', 'paesaggio', 'umana', 'minuta', 'atomica', 'nessuna']
    altri.sort((a, b) => SC.indexOf(a.scala) - SC.indexOf(b.scala))
    if ((g.squilibrio ?? 0.3) > 0.5) altri.reverse()
    perche.push(`racconto in tre scale: ${altri.map(s => s.nome).join(' → ')}`)
  }
  // 6. i trattamenti: solo tra quelli che conosce, al più due, ognuno per una ragione
  const conosce = (t: string) => !M || (M.tools[t]?.uses ?? 0) > 0 || r() < 0.15
  const trattamenti: Trattamento[] = []
  const vuole = (tool: string, p: Record<string, unknown>, ragione: string) => { if (trattamenti.length < 2 && conosce(tool) && toolById(tool)) trattamenti.push({ tool, p, perche: ragione }) }
  if (modo !== 'illustrativo') {
    if ((g.rumore ?? 0) > 0.25 || (g.complessita ?? 0.5) > 0.7) vuole('grana', { amount: r2(0.04 + 0.12 * (g.rumore ?? 0.3)), size: 1 + Math.round((g.densita ?? 0.4) * 2), seed: ordine.seme % 100000, blend: ctx.tone.dark ? 'screen' : 'multiply' }, 'la grana, perché gli piace la materia sporca')
    if (colori === 'uno' && (g.contrasto ?? 0.5) > 0.55) vuole('duotono', { a: ctx.tone.bg, b: ctx.tone.ink, soglia: r2(0.4 + 0.2 * (ordine.luce - 0.5)) }, 'il duotono, perché vuole un colore solo e contrasto')
    else if ((g.contrasto ?? 0.5) > 0.7 && !ctx.tone.dark) vuole('retino', { passo: Math.round(14 - 8 * ordine.densita), angolo: Math.round(15 + 60 * (g.diagonali ?? 0.3)), colore: ctx.tone.ink, sostituisci: false, alpha: 0.85 }, 'il retino, per dare la stampa al contrasto')
    const look = LOOKS.find(l => (l.adjust.exposure ?? 0) * (ordine.luce - 0.5) > 0 && (l.adjust.contrast ?? 0) * ((g.contrasto ?? 0.5) - 0.5) >= 0)
    if (look && r() < 0.5) vuole('luce', { look: look.id, amount: Math.round(40 + 50 * Math.abs(ordine.luce - 0.5) * 2) }, `il look «${look.label}», per la luce della parola`)
  }
  if (trattamenti.length) perche.push(trattamenti.map(t => t.perche).join('; '))
  return { modo, soggetto, altri, piano, ordine, trattamenti, zona: modo === 'narrativo' ? 'basso' : zona, perche, dichiara }
}

/** le manopole di una ricetta del laboratorio, comandate per quello che la loro etichetta dice di essere */
export function regolaRicetta(id: string, o: Ordine, tone: Tone): Record<string, number | string | boolean> {
  const rc = RECIPES.find(x => x.id === id); if (!rc) return {}
  const v = { ...defaults(rc) }
  const tIdx = Math.max(0, TONES.findIndex(t => t.bg === tone.bg && t.ink === tone.ink))
  for (const p of rc.params) {
    const L = p.label.toLowerCase()
    if (p.type === 'range') {
      const at = (x: number) => Math.round(p.min + (p.max - p.min) * c01(x))
      if (/celle|nodi|legami|stelle|punti|gocce|foglie|rami|numero|quant|spine|densit|bacche|schizzi|cerchi/.test(L)) v[p.key] = at(o.densita)
      else if (/dettaglio|variet|tessuto|fini|frastagl|tentacoli|artigli/.test(L)) v[p.key] = at(o.dettaglio)
      else if (/grana/.test(L)) v[p.key] = at((o.gusto.rumore ?? 0.2) * 0.8)
      else if (/peso|spessore|tratto/.test(L)) v[p.key] = at(0.3 + 0.5 * (o.gusto.contrasto ?? 0.5))
      else if (/allungo|lunghezza|ampiezza|apertura/.test(L)) v[p.key] = at(0.3 + 0.5 * (o.gusto.diagonali ?? 0.3) + 0.2 * o.profondita)
    } else if (p.type === 'select') {
      if (p.key === 'tone') v[p.key] = tIdx
      else if (p.key === 'mat') v[p.key] = o.luce < 0.45 ? 0 : 1 + (o.seme % (p.options.length - 1))
      else if (p.key !== 'face') v[p.key] = o.seme % p.options.length // la sua scelta, una volta
    } else if (p.type === 'toggle') {
      if (p.key === 'caps') v[p.key] = false // le didascalie della ricetta no: le parole della tavola sono sue
      else if (p.key === 'glow') v[p.key] = o.luce > 0.62
      else if (/simmetr|specchi/.test(L)) v[p.key] = (o.gusto.simmetria ?? 0.4) > 0.45
    }
  }
  return v
}

// ── fare e guardare ─────────────────────────────────────────────────────────────────────────────────────────────────

/** quanto del foglio il soggetto occupa davvero: i punti che differiscono dal fondo (sul foglio rimpicciolito) */
function presenza(s: Sheet): number {
  const cv = flatten(s, 0.12), g = cv.getContext('2d')!, d = g.getImageData(0, 0, cv.width, cv.height).data
  const bg = d.slice(0, 3)
  let n = 0, k = 0
  for (let i = 0; i < d.length; i += 4) { k++; if (Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) > 40) n++ }
  return n / Math.max(1, k)
}
// la misura di stateyour per un'immagine qualunque: il disegno dei suoi contorni (né vuoto né saturo, sparso, con ordine)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let SEZIONE: any = null
async function bellezza(s: Sheet): Promise<number> {
  try {
    SEZIONE ??= await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ '/stateyour/camera/sezione.js' as string)
    const cv = flatten(s, 0.2), d = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data
    const b = SEZIONE.bellezzaImmagine(d, cv.width, cv.height)
    if (typeof b === 'number') return b
    // una trama che riempie tutto (sedimento, granito, bagno di molecole) per la misura è "troppo piena" e vale 0 in
    // ogni inquadratura: lì contano solo le sue altre componenti (equilibrio, simmetria, ripetizione), nella stessa formula
    if (b && !(b.totale > 0.01) && b.pieno > 0.35) return 0.5 * (0.35 + 0.65 * b.equilibrio) * (0.25 + 1.2 * b.simmetria + 0.8 * b.ripetizione)
    return Number(b?.totale ?? 0)
  } catch { return presenza(s) }
}

type Passo = Costruzione['passi'][number]
const compatta = (p: Record<string, unknown>) => Object.fromEntries(Object.entries(p).filter(([, v]) => typeof v !== 'object' || v === null).map(([k, v]) => [k, typeof v === 'number' ? r2(v) : v]))

export async function eseguiProgetto(st: AgentState, r: Rnd, pr: Progetto, start: Sheet, ctx: ToolCtx, log: (s: string) => void): Promise<Costruzione & { dichiara: string[] }> {
  let s = start
  const passi: Passo[] = []
  const usa = async (sh: Sheet, id: string, p: Record<string, unknown>, ruolo: string): Promise<Sheet> => {
    const t = toolById(id); if (!t) return sh
    const base = (() => { try { return t.propose(sh, ctx) } catch { return {} } })()
    try { const out = await applica(t, sh, { ...base, ...p }, ctx); passi.push({ tool: `progetto:${ruolo}:${id}`, params: compatta(p), kept: true, delta: 0 }); return out } catch (e) { log(`Progetto: ${id} non ha funzionato (${e instanceof Error ? e.message : e}).`); return sh }
  }
  const o = pr.ordine
  if (pr.modo === 'narrativo' && pr.altri.length >= 2) {
    // tre fasce, una per scala: ogni scala ripresa intera (col suo fondo) e poi messa nella sua fascia
    const n = pr.altri.length, alto = 0.8, out = newCanvas(s.W, s.H), g = out.getContext('2d')!
    for (let i = 0; i < n; i++) {
      const sg = pr.altri[i], oi: Ordine = { ...o, pieno: true, cx: 0.5, cy: 0.5, grandezza: Math.max(0.9, o.grandezza), seme: o.seme + i * 7919 }
      if (sg.tool === 'semina') oi.ricetta = regolaRicetta(sg.regola(oi).recipe as string, oi, ctx.tone)
      const tmp = await usa({ ...s, layers: [] }, sg.tool, sg.regola(oi), `scala ${i + 1}`)
      const img = flatten(tmp, 1), y0 = (i * alto / n) * s.H, h = (alto / n) * s.H
      g.drawImage(img, 0, (img.height - h) / 2, img.width, h, 0, y0, s.W, h)
      if (i) { g.fillStyle = ctx.tone.bg; g.fillRect(0, y0 - 2, s.W, 4) }
    }
    s = withLayer(s, { id: `pn${Date.now().toString(36)}`, kind: 'pannelli', canvas: out, x: 0.5, y: 0.5, scale: 1, rot: 0, alpha: 1, blend: 'source-over' })
    for (let i = 0; i < n; i++) s = await textLayer(s, { text: `${['I', 'II', 'III'][i]} · ${pr.altri[i].nome}`, face: 'mono' as never, sizePx: Math.round(Math.min(s.W, s.H) * 0.018), color: ctx.tone.ink, x: 0.04, y: (i * alto / n) + 0.03, align: 'left', kind: 'etichette' })
  } else {
    // il soggetto: per quelli di stateyour, tre inquadrature in fila (quella progettata e due varianti) e si tiene la migliore
    const varianti: Ordine[] = [o]
    if (['cosmo', 'atomi', 'roccia'].includes(pr.soggetto.tool)) varianti.push({ ...o, rot: o.rot + 0.9, incl: c01(o.incl + 0.2) }, { ...o, grandezza: o.grandezza * 1.35, rot: o.rot - 0.6 })
    let meglio: { s: Sheet; v: number; k: number } | null = null
    for (let k = 0; k < varianti.length; k++) {
      const ov = varianti[k], prima = passi.length
      const sk = await usa(s, pr.soggetto.tool, pr.soggetto.regola(ov), 'soggetto')
      if (sk === s) continue
      let pres = presenza(sk), sv = sk, oo = ov
      // il vuoto: se il soggetto quasi non si vede, ci si avvicina (si cambia l'inquadratura, non i dati)
      // (per il cosmo prima si espone di più — la lastra raccoglie più luce — e solo dopo ci si avvicina)
      for (let t = 0; t < 2 && pres < 0.03; t++) { const esponi = t === 0 && pr.soggetto.tool === 'cosmo'; oo = esponi ? { ...oo, densita: c01(oo.densita + 0.35), luce: c01(oo.luce + 0.25) } : { ...oo, grandezza: oo.grandezza * 1.8 }; passi.splice(prima); sv = await usa(s, pr.soggetto.tool, pr.soggetto.regola(oo), esponi ? 'soggetto più esposto' : 'soggetto più vicino'); pres = presenza(sv) }
      const v = (await bellezza(sv)) * (pres < 0.03 ? 0.2 : 1)
      if (!meglio || v > meglio.v) { meglio = { s: sv, v, k } } else passi.splice(prima)
      if (varianti.length > 1 && passi.length > prima) passi[passi.length - 1].params = { ...passi[passi.length - 1].params, variante: k, misura: r2(v) }
    }
    if (meglio) { s = meglio.s; if (varianti.length > 1) log(`Progetto: tra ${varianti.length} inquadrature in fila tiene la ${meglio.k + 1}ª (misura di stateyour ${r2(meglio.v)}).`) }
    // nell'illustrazione: la figura, il suo nome e i suoi dati
    if (pr.modo === 'illustrativo') {
      s = await textLayer(s, { text: `fig. — ${pr.soggetto.nome}${pr.dichiara.length ? ` (${pr.dichiara.join('; ')})` : ''}`, face: 'mono' as never, sizePx: Math.round(Math.min(s.W, s.H) * 0.017), color: ctx.tone.ink, x: Math.max(0.06, o.cx - 0.3), y: Math.min(0.9, o.cy + o.grandezza * 0.42 + 0.03), align: 'left', kind: 'etichette' })
      passi.push({ tool: 'progetto:didascalia', params: { soggetto: pr.soggetto.id }, kept: true, delta: 0 })
    }
  }
  for (const t of pr.trattamenti) s = await usa(s, t.tool, t.p, 'trattamento')
  s = await trattaVario(r, s, ctx, 1 + Math.floor(r() * 1.8), id => { passi.push({ tool: `progetto:${id}`, params: {}, kept: true, delta: 0 }); log(`Progetto: aggiunge ${id}.`) })
  log(`Progetto: ${pr.perche.join('. ')}.${pr.dichiara.length ? ` Dichiara: ${pr.dichiara.join('; ')}.` : ''}`)
  return { sheet: s, passi, soggettoY: pr.modo === 'narrativo' ? 0.4 : o.cy, zona: pr.zona, dichiara: pr.dichiara }
}

/** com'è andata torna nella sua iconografia: il soggetto e il metodo che gli sono riusciti li riprende più volentieri */
export function imparaProgetto(M: Mano | undefined, pr: Progetto, interesse: number, tenuta: boolean) {
  if (!M) return
  const I = ((M as ConIcono).icono ??= {})
  const e = (tenuta ? interesse : interesse * 0.4) - 0.5
  for (const k of [pr.soggetto.id, `modo:${pr.modo}`]) I[k] = r2(Math.max(-1, Math.min(2, (I[k] ?? 0) * 0.95 + 0.3 * e)))
  // l'iconografia resta piccola: si dimentica quello che pesa poco
  const ks = Object.keys(I); if (ks.length > 40) for (const k of ks.sort((a, b) => Math.abs(I[a]) - Math.abs(I[b])).slice(0, ks.length - 40)) delete I[k]
}

export const soggettoPerId = soggettoDi
