// Il cantiere della tavola: la città fa una tavola sola, insieme. La pianta ne ha dato lo scheletro (dove sta la figura,
// dove la parola, quanto vuoto); da qui la tavola si costruisce a turni, con tutta la creatività procedurale che la città
// ha: ognuno al tavolo, quando ha la parola, mette le mani sulla tavola con un gesto vero (uno degli strumenti della città:
// una materia, una trama, una luce, una ripetizione, un filtro, un taglio), o riporta un pezzo che la giornata aveva fatto
// e la pianta aveva lasciato fuori, o porta un lavoro della sua ricerca, o sposta, scala, allinea come un designer.
// Non è una regola a decidere: la mossa si prova davvero, la tavola provata la guardano tutti (ognuno col suo gusto,
// ricavato dai geni), la guarda l'occhio che conosce le tavole storiche, e si controlla che il titolo si legga ancora.
// Si tiene se nessuno ci perde troppo e se chi stava peggio sta meglio (o tutti insieme stanno meglio). Chi propone e non
// convince, al turno dopo prova un'altra strada; chi non ha più obiezioni tace. I testi stanno sempre sopra: si costruisce
// l'immagine, la parola resta leggibile. Il verbale dice chi ha fatto cosa: la tavola è il frutto del lavoro svolto.
import type { Sheet, Layer } from './sheet'
import { flatten } from './sheet'
import type { Tool, ToolCtx } from './tools'
import { guarda, giudica as giudicaSeduto, prova as manoDesigner, gustoDi, QUANTITA, type Seduto, type Pezzo, type Vista } from './seduta'
import { rasterize, measure } from '../eyes/measure'
import type { Features } from '../core/types'
import { ratio } from '../eyes/judgement'
import { righe } from './tipo'
import { superficie, type Superficie } from './pianta'
import { FACES } from '@/components/studio/genera/fonts'
import type { Face } from '@/components/studio/genera/raster'
import { misuraCanvas, giudica as giudicaOcchio, corpus, type Corpus } from '../eyes/occhioVero'

type Rnd = () => number
const TXT = (l: Layer) => !!l.meta?.text || /testo|tipografia|etichette|firma|piastra|fascia/.test(l.kind)
const cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))

// quali nature di gesto spingono una quantità su o giù (per chi vuole più complessità: materia, segno, ripetizione…)
const SPINGE: Record<string, { su: Tool['nature'][]; giu: Tool['nature'][] }> = {
  complessita: { su: ['materia', 'segno', 'ripetizione', 'struttura'], giu: ['vuoto', 'trasformazione'] },
  vuoto: { su: ['vuoto', 'trasformazione'], giu: ['materia', 'ripetizione', 'struttura', 'segno'] },
  contrasto: { su: ['luce', 'segno', 'trasformazione'], giu: ['materia', 'vuoto'] },
  macchie: { su: ['ripetizione', 'segno', 'materia'], giu: ['vuoto', 'trasformazione'] },
  rumore: { su: ['materia', 'trasformazione'], giu: ['vuoto'] },
  dominio: { su: ['luce', 'struttura'], giu: ['ripetizione', 'segno'] },
  gerarchia: { su: ['luce', 'struttura', 'vuoto'], giu: ['ripetizione'] },
  squilibrio: { su: ['segno', 'trasformazione'], giu: ['struttura', 'ripetizione'] },
  simmetria: { su: ['struttura', 'ripetizione'], giu: ['segno', 'trasformazione'] },
}

export interface Esito { tavola: Sheet; verbale: string[]; tenute: string[]; provate: number; prima: number; dopo: number; occhio: [number, number] }

/** il titolo si legge? il contrasto fra il suo colore e quello che ha sotto (senza i testi), sulla tavola ridotta */
function leggibile(s: Sheet): number {
  const tl = s.layers.find(l => l.meta?.ruolo === 'titolo') ?? s.layers.find(l => !!l.meta?.text)
  if (!tl || /evid/.test(JSON.stringify(tl.meta ?? {}))) return 9
  const sotto = flatten({ ...s, layers: s.layers.filter(l => !TXT(l)) }, 0.2), g = sotto.getContext('2d', { willReadFrequently: true })!
  const k = Math.min(s.W, s.H), w = (tl.canvas.width * tl.scale * k / Math.max(tl.canvas.width, tl.canvas.height)) / s.W, h = (tl.canvas.height * tl.scale * k / Math.max(tl.canvas.width, tl.canvas.height)) / s.H
  const x0 = Math.floor(cl(tl.x - w / 2) * sotto.width), y0 = Math.floor(cl(tl.y - h / 2) * sotto.height), x1 = Math.max(x0 + 1, Math.ceil(cl(tl.x + w / 2) * sotto.width)), y1 = Math.max(y0 + 1, Math.ceil(cl(tl.y + h / 2) * sotto.height))
  const d = g.getImageData(x0, y0, x1 - x0, y1 - y0).data; let rr = 0, gg = 0, bb = 0, n = 0
  for (let i = 0; i < d.length; i += 4) { rr += d[i]; gg += d[i + 1]; bb += d[i + 2]; n++ }
  const hx = (v: number) => Math.round(v / Math.max(1, n)).toString(16).padStart(2, '0')
  const col = tl.meta?.color ?? '#111111'
  return ratio(col, `#${hx(rr)}${hx(gg)}${hx(bb)}`)
}

const conTempo = <T>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<null>(ok => setTimeout(() => ok(null), ms))])

// ── le dimensioni del lavoro: ognuno sente necessarie cose diverse (dai suoi geni) e guarda cosa manca alla tavola ──
export type Dimensione = 'allineamento' | 'impaginazione' | 'contenuto' | 'testo' | 'carattere' | 'texture' | 'palette'
const DIM: Dimensione[] = ['allineamento', 'impaginazione', 'contenuto', 'testo', 'carattere', 'texture', 'palette']
const DETTO: Record<Dimensione, string> = { allineamento: 'gli allineamenti', impaginazione: "l'impaginazione", contenuto: 'il contenuto', testo: 'il testo', carattere: 'il carattere', texture: 'la materia', palette: 'la tavolozza' }
function necessita(p: Seduto, v: Vista): Record<Dimensione, number> {
  const G = (k: string) => p.geni[k] ?? 0.5, x = (k: string) => (v as Record<string, number>)[k] ?? 0.5
  const affine: Record<Dimensione, number> = { allineamento: G('simmetria') * 0.8 + (1 - G('novita')) * 0.4, impaginazione: G('forza') * 0.7 + G('vuoto') * 0.4, contenuto: G('complessita') * 0.6 + G('novita') * 0.5,
    testo: G('testi'), carattere: G('testi') * 0.6 + G('novita') * 0.5, texture: G('complessita') * 0.7 + (1 - G('vuoto')) * 0.3, palette: G('contrasto') * 0.8 + G('novita') * 0.3 }
  const manca: Record<Dimensione, number> = { allineamento: Math.abs(x('terzi') - 0.5) + x('squilibrio') * 0.5, impaginazione: x('coperto') + Math.abs(x('vuoto') - 0.45), contenuto: Math.max(0, 0.5 - x('macchie')) + Math.max(0, 0.45 - x('dominio')),
    testo: Math.max(0, 0.8 - x('leggi')) + x('coperto') * 0.5, carattere: 0.25, texture: Math.max(0, 0.35 - x('rumore')) * 2 + Math.max(0, 0.4 - x('complessita')), palette: Math.abs(x('contrasto') - 0.6) }
  return Object.fromEntries(DIM.map(d => [d, (0.3 + affine[d]) * (0.35 + manca[d])])) as Record<Dimensione, number>
}
const scat = (s: Sheet, l: Layer) => { const M = Math.min(s.W, s.H), k = l.scale * M / Math.max(l.canvas.width, l.canvas.height); return { w: l.canvas.width * k / s.W, h: l.canvas.height * k / s.H } }
/** rifà un testo con un altro carattere, corpo, colore o maiuscolo, tenendo fermo l'angolo in alto a sinistra */
function rifaiTesto(s: Sheet, l: Layer, o: { face?: Face; size?: number; color?: string; upper?: boolean; maxW?: number }): Layer | null {
  const F0 = l.meta?.font as unknown as Face | undefined
  if (!l.meta?.text || !F0 || typeof F0 !== 'object') return null
  const F = o.face ?? F0, size = o.size ?? l.meta.size, color = o.color ?? l.meta.color, b = scat(s, l)
  const txt = o.upper === undefined ? l.meta.text : o.upper ? l.meta.text.toUpperCase() : l.meta.text
  const R = righe(txt, F, size, (o.maxW ?? Math.max(b.w * 1.05, 0.5)) * s.W, color, { lead: 0.92 })
  const M = Math.min(s.W, s.H), x0 = l.x - b.w / 2, y0 = l.y - b.h / 2, w = R.cv.width / s.W, h = R.cv.height / s.H
  return { ...l, id: l.id + '~', canvas: R.cv, scale: Math.max(R.cv.width, R.cv.height) / M, x: x0 + w / 2, y: y0 + h / 2, meta: { ...l.meta, text: txt, font: F as never, size, color } }
}
const sost = (s: Sheet, vecchio: Layer, nuovo: Layer): Sheet => ({ ...s, layers: s.layers.map(l => l === vecchio ? nuovo : l) })

/** una mossa su una dimensione; `su` è il pezzo toccato dalla proposta di prima (se si rilancia, si lavora su quello) */
function mossa(d: Dimensione, s: Sheet, r: Rnd, colori: string[], facce: string[], su?: string): { s: Sheet; detto: string; tocca: string[] } | null {
  const L = s.layers, titolo = L.find(l => l.meta?.ruolo === 'titolo'), testi = L.filter(l => !!l.meta?.text), fig = L.filter(l => !TXT(l) && l.kind !== 'fondo' && scat(s, l).w < 0.95)
  const princ = fig.slice().sort((a, b) => scat(s, b).w * scat(s, b).h - scat(s, a).w * scat(s, a).h)[0], dove = su ? L.find(l => l.id === su || l.id + '~' === su || l.id === su + '~') : undefined
  const pick = <T>(a: T[]) => a[Math.floor(r() * a.length)]
  switch (d) {
    case 'allineamento': {
      const ops: (() => { s: Sheet; detto: string; tocca: string[] } | null)[] = [
        () => { if (!titolo || !princ) return null; const bt = scat(s, titolo), bp = scat(s, princ), x0 = cl(princ.x - bp.w / 2, 0.04, 0.96 - bt.w); return { s: { ...s, layers: L.map(l => l === titolo ? { ...l, x: x0 + bt.w / 2 } : l) }, detto: 'allinea il titolo al filo sinistro della figura', tocca: [titolo.id] } },
        () => { if (!titolo || testi.length < 2) return null; const bt = scat(s, titolo), x0 = titolo.x - bt.w / 2; return { s: { ...s, layers: L.map(l => l.meta?.text && l !== titolo && l.meta.ruolo === 'corpo' ? { ...l, x: x0 + scat(s, l).w / 2 } : l) }, detto: 'mette il corpo a filo col titolo', tocca: testi.map(l => l.id) } },
        () => { const f = (dove && !TXT(dove) ? dove : princ); if (!f) return null; const c = [1 / 3, 0.5, 2 / 3].sort((a, b) => Math.abs(a - f.x) - Math.abs(b - f.x))[r() < 0.6 ? 0 : 1]; return { s: { ...s, layers: L.map(l => l === f ? { ...l, x: c } : l) }, detto: `porta ${f.kind === 'disegno' ? 'il disegno' : 'la figura'} sull'asse ${c === 0.5 ? 'centrale' : 'di un terzo'}`, tocca: [f.id] } },
        () => { if (!titolo) return null; const bt = scat(s, titolo), lato = titolo.x < 0.5 ? 0.07 : 0.93 - bt.w; return { s: { ...s, layers: L.map(l => l.meta?.text ? { ...l, x: (l === titolo ? lato : titolo.x < 0.5 ? 0.07 : 0.93 - scat(s, l).w) + scat(s, l).w / 2 } : l) }, detto: 'mette tutti i testi sullo stesso margine', tocca: testi.map(l => l.id) } },
      ]
      return pick(ops)() }
    case 'impaginazione': {
      const ops: (() => { s: Sheet; detto: string; tocca: string[] } | null)[] = [
        () => { if (!titolo) return null; const bt = scat(s, titolo), sopra = titolo.y < 0.5, dy = sopra ? (0.93 - bt.h / 2) - titolo.y : (0.07 + bt.h / 2) - titolo.y
          return { s: { ...s, layers: L.map(l => l.meta?.text && l.meta.ruolo !== 'numero' && l.meta.ruolo !== 'fonte' ? { ...l, y: cl(l.y + dy, 0.04, 0.96) } : l) }, detto: `porta il blocco del testo ${sopra ? 'in basso' : 'in alto'}, la figura respira`, tocca: testi.map(l => l.id) } },
        () => { const f = (dove && !TXT(dove) ? dove : princ); if (!f) return null; const k = r() < 0.55 ? 1.35 : 1 / 1.35; return { s: { ...s, layers: L.map(l => l === f ? { ...l, scale: cl(l.scale * k, 0.1, 2.2) } : l) }, detto: `${k > 1 ? 'ingrandisce' : 'riduce'} la figura di un gradino: la scala si sente`, tocca: [f.id] } },
        () => { if (!princ) return null; return { s: { ...s, layers: L.map(l => l === princ ? { ...l, x: 1 - l.x } : l) }, detto: 'specchia il peso: la figura passa dall\'altra parte', tocca: [princ.id] } },
      ]
      return pick(ops)() }
    case 'testo': {
      if (!titolo) return null
      const ops: (() => { s: Sheet; detto: string; tocca: string[] } | null)[] = [
        () => { const n = rifaiTesto(s, titolo, { size: titolo.meta!.size * (r() < 0.55 ? 1.25 : 0.8), maxW: 0.88 }); return n ? { s: sost(s, titolo, n), detto: 'cambia il corpo del titolo: deve comandare (o lasciare spazio)', tocca: [n.id] } : null },
        () => { const up = titolo.meta!.text !== titolo.meta!.text.toUpperCase(); const n = rifaiTesto(s, titolo, { upper: up, maxW: 0.88 }); return n ? { s: sost(s, titolo, n), detto: up ? 'mette il titolo in maiuscolo' : 'riporta il titolo in minuscolo, come una voce', tocca: [n.id] } : null },
        () => { const c = testi.find(l => l.meta?.ruolo === 'corpo'); if (!c) return null; const bt = scat(s, titolo), bc = scat(s, c), y = titolo.y < 0.5 ? titolo.y + bt.h / 2 + 0.02 + bc.h / 2 : titolo.y - bt.h / 2 - 0.02 - bc.h / 2; return { s: { ...s, layers: L.map(l => l === c ? { ...l, y: cl(y, 0.05, 0.95), x: titolo.x - bt.w / 2 + bc.w / 2 } : l) }, detto: 'tiene il corpo vicino al titolo: si legge come una cosa sola', tocca: [c.id] } },
      ]
      return pick(ops)() }
    case 'carattere': {
      const bersaglio = dove?.meta?.text ? dove : r() < 0.75 ? titolo : testi.find(l => l.meta?.ruolo === 'corpo'); if (!bersaglio) return null
      const nomi = facce.filter(f => (FACES as Record<string, Face>)[f] && (FACES as Record<string, Face>)[f] !== (bersaglio.meta?.font as unknown)); if (!nomi.length) return null
      const nome = pick(nomi), n = rifaiTesto(s, bersaglio, { face: (FACES as Record<string, Face>)[nome], maxW: bersaglio === titolo ? 0.88 : 0.5 })
      return n ? { s: sost(s, bersaglio, n), detto: `rifà ${bersaglio === titolo ? 'il titolo' : 'il corpo'} in ${nome}`, tocca: [n.id] } : null }
    case 'texture': {
      const gia = L.filter(l => /superficie|carta|grana|velatura/.test(l.kind))
      if (dove && /superficie|carta|grana/.test(dove.kind) || (gia.length && r() < 0.4)) { const t = dove && /superficie|carta|grana/.test(dove.kind) ? dove : pick(gia); const k = r() < 0.5 ? 1.5 : 0.6
        return { s: { ...s, layers: L.map(l => l === t ? { ...l, alpha: cl(l.alpha * k, 0.05, 0.9), blend: r() < 0.3 ? (l.blend === 'multiply' ? 'overlay' : 'multiply') : l.blend } : l) }, detto: `${k > 1 ? 'spinge' : 'abbassa'} la materia che c'è (${t.kind.replace('superficie:', '')})`, tocca: [t.id] } }
      const tipi: Superficie[] = ['retino', 'righe', 'statico', 'sfumato', 'puntini'], tipo = pick(tipi)
      const cs = colori.filter(c => c !== s.bg).sort((a, b) => ratio(b, s.bg) - ratio(a, s.bg)), cv = superficie(tipo, Math.round(s.W / 2), Math.round(s.H / 2), cs[0] ?? '#111111', cs[1] ?? cs[0] ?? '#111111', r)
      const scura = ratio(s.bg, '#000000') < 5, at = Math.max(1, L.findIndex(l => !TXT(l) && l.kind !== 'fondo' && !/superficie|carta|velatura/.test(l.kind)))
      const nuovo: Layer = { id: `sup${Math.floor(r() * 1e9)}`, kind: `superficie:${tipo}`, canvas: cv, x: 0.5, y: 0.5, scale: Math.max(s.W, s.H) / Math.min(s.W, s.H), rot: 0, nudo: true, alpha: tipo === 'sfumato' ? 0.55 : 0.3, blend: tipo === 'sfumato' ? 'source-over' : scura ? 'screen' : 'multiply' }
      const N = L.slice(); N.splice(at < 0 ? 1 : at, 0, nuovo); return { s: { ...s, layers: N }, detto: `ci stende ${tipo === 'retino' ? 'un retino che cresce' : tipo === 'righe' ? 'una fascia di righe' : tipo === 'statico' ? 'una grana da schermo' : tipo === 'sfumato' ? 'una sfumatura' : 'una fascia di punti'} sotto le figure`, tocca: [nuovo.id] } }
    case 'palette': {
      const ops: (() => { s: Sheet; detto: string; tocca: string[] } | null)[] = [
        () => { if (!titolo) return null; const c = colori.filter(c => c !== titolo.meta!.color && ratio(c, s.bg) > 3); if (!c.length) return null; const n = rifaiTesto(s, titolo, { color: pick(c), maxW: 0.88 }); return n ? { s: sost(s, titolo, n), detto: 'dà al titolo il colore d\'accento della serie', tocca: [n.id] } : null },
        () => { const c = pick(colori.filter(c => c !== s.bg)); if (!c) return null; const v = document.createElement('canvas'); v.width = 8; v.height = 8; const g = v.getContext('2d')!; g.fillStyle = c; g.fillRect(0, 0, 8, 8)
          const at = Math.max(1, L.findIndex(l => !TXT(l) && l.kind !== 'fondo' && !/superficie|carta|velatura/.test(l.kind))), nuovo: Layer = { id: `tin${Math.floor(r() * 1e9)}`, kind: 'velatura', canvas: v, x: 0.5, y: 0.5, scale: Math.max(s.W, s.H) / Math.min(s.W, s.H), rot: 0, nudo: true, alpha: 0.25 + r() * 0.2, blend: 'color' }
          const N = L.slice(); N.splice(at, 0, nuovo); return { s: { ...s, layers: N }, detto: `vela il fondo verso ${c}: la tavolozza si stringe`, tocca: [nuovo.id] } },
        () => { const f = (dove && !TXT(dove) ? dove : princ); if (!f) return null; const b = f.blend === 'multiply' ? 'luminosity' : r() < 0.5 ? 'multiply' : 'hard-light'; return { s: { ...s, layers: L.map(l => l === f ? { ...l, blend: b as Layer['blend'] } : l) }, detto: `fa entrare la figura nel colore della carta (${b})`, tocca: [f.id] } },
      ]
      return pick(ops)() }
  }
  return null
}

export async function cantiere(o: {
  tavola: Sheet; scarti: Layer[]; pezzi: Pezzo[]; seduti: Seduto[]; autore?: string
  tools: Tool[]; ctx: ToolCtx; preferiti?: string[]; r: Rnd; gusto: (f: Features) => number
  giri?: number; tenere?: number; carta?: string; colori?: string[]; facce?: string[]
}): Promise<Esito> {
  const { r } = o, verbale: string[] = [], tenute: string[] = []
  const P = o.seduti.filter((p, i, l) => l.findIndex(q => q.id === p.id) === i)
  const C: Corpus | null = await corpus().catch(() => null)
  const testi = o.tavola.layers.filter(TXT)
  const conTesti = (img: Sheet): Sheet => ({ ...img, layers: [...img.layers.filter(l => !TXT(l)), ...testi] })
  const soloImg = (s: Sheet): Sheet => ({ ...s, layers: s.layers.filter(l => !TXT(l)) })
  // per gli occhi del tavolo la materia a tutta pagina (superfici, carta, velature, fondi riportati) è fondo, non figura:
  // un retino sotto il titolo non è un testo che copre una figura
  const comeFondo = (s: Sheet): Sheet => { const max = Math.max(s.W, s.H) / Math.min(s.W, s.H)
    return { ...s, layers: s.layers.map(l => !TXT(l) && (/superficie|carta|velatura|grana|registro|materia/.test(l.kind) || l.scale >= 0.98 * max - 0.02) ? { ...l, kind: 'fondo' } : l) } }
  const valuta = (s: Sheet) => {
    const v = guarda(comeFondo(s)), c = o.gusto(measure(rasterize(flatten(s, 0.2))))
    const occ = C ? giudicaOcchio(misuraCanvas(flatten(s, 0.25)), C).voto : 0.5
    return { v, g: P.map(p => giudicaSeduto(p, v, c)), occ, legge: leggibile(s) }
  }
  let cur = conTesti(soloImg(o.tavola)), stato = valuta(cur)
  type Stato = ReturnType<typeof valuta>
  const minimo = (g: { voto: number }[]) => Math.min(...g.map(x => x.voto)), somma = (g: { voto: number }[]) => g.reduce((s, x) => s + x.voto, 0)
  const prima = minimo(stato.g), occ0 = stato.occ, legge0 = stato.legge
  const carta = o.carta ?? cur.bg ?? '#efe9dd'
  const scarti = o.scarti.filter(l => !TXT(l) && l.alpha > 0.08).slice()
  const usati = new Map<string, number>(), strade = new Map<string, number>(), dimUsate = new Map<string, number>()
  let provate = 0
  const idx = (p: Seduto) => P.indexOf(p)
  const quantita = (p: Seduto, st: Stato) => { const gu = gustoDi(p), mv = (Object.keys(SPINGE) as (keyof Vista)[]).filter(q => q in st.v)
    const k = mv.map(q => ({ q, d: gu.peso[q] * (st.v[q] - gu.vuole[q]) ** 2 })).sort((a, b) => b.d - a.d)[0]?.q ?? (st.g[idx(p)].peggio.k as keyof Vista)
    return { k, vuole: gu.vuole[k], su: st.v[k] < gu.vuole[k], dice: `${QUANTITA[k]} è a ${Math.round(st.v[k] * 100)}, la vorrei a ${Math.round(gu.vuole[k] * 100)}` } }

  // ── le proposte: sulla tavola del gruppo, in una dimensione (se si elabora la proposta di un altro, sul pezzo che ha toccato) ──
  const proponi = async (p: Seduto, dim: Dimensione, base: Sheet, st: Stato, su?: string): Promise<{ s: Sheet; detto: string; tocca?: string[] }[]> => {
    const C2: { s: Sheet; detto: string; tocca?: string[] }[] = []
    const gestoMateria = dim === 'texture' && r() < 0.5
    if (dim !== 'contenuto' && !gestoMateria) { for (let q = 0; q < 5 && C2.length < 2; q++) { const m = mossa(dim, base, r, o.colori ?? [], o.facce ?? [], su); provate++; if (m) C2.push(m) } return C2 }
    const { k, su: alza } = quantita(p, st), img = soloImg(base)
    const pesiStrada: Record<string, number> = { gesto: 3, ritorno: scarti.length ? 2.2 : 0, ricerca: o.pezzi.some(z => z.chi === p.id) ? 1.4 : o.pezzi.length ? 0.5 : 0, mano: 1.2 }
    for (const [x, n] of strade) if (x.startsWith(p.id + ':')) pesiStrada[x.slice(p.id.length + 1)] *= Math.pow(0.35, n)
    const tot = Object.values(pesiStrada).reduce((a, b) => a + b, 0); let t = r() * tot, strada = 'gesto'
    for (const [x, w] of Object.entries(pesiStrada)) { t -= w; if (t <= 0) { strada = x; break } }
    if (gestoMateria) strada = 'gesto'
    strade.set(`${p.id}:${strada}`, (strade.get(`${p.id}:${strada}`) ?? 0) + 1)
    if (strada === 'gesto') {
      const nature: Tool['nature'][] = gestoMateria ? ['materia', 'luce', 'struttura'] : (SPINGE[k] ?? { su: [], giu: [] })[alza ? 'su' : 'giu']
      const pool = o.tools.filter(tl => { try { return tl.available(img, o.ctx) } catch { return false } })
      const peso = (tl: Tool) => (nature.includes(tl.nature) ? 3 : 0.6) * ((o.preferiti ?? []).includes(tl.id) ? 2.5 : 1) * Math.pow(0.3, usati.get(tl.id) ?? 0)
      for (let q = 0; q < 2 && pool.length; q++) {
        const tw = pool.reduce((a, x) => a + peso(x), 0); let u = r() * tw, tl = pool[0]
        for (const x of pool) { u -= peso(x); if (u <= 0) { tl = x; break } }
        pool.splice(pool.indexOf(tl), 1)
        try { const pr = tl.propose(img, o.ctx), s2 = await conTempo(tl.apply(img, pr, o.ctx), 9000); provate++
          const prima = new Set(img.layers.map(l => l.id))
          if (s2) C2.push({ s: conTesti(s2), detto: `ci mette ${tl.label.toLowerCase()}`, tocca: s2.layers.filter(l => !prima.has(l.id)).map(l => l.id) }); usati.set(tl.id, (usati.get(tl.id) ?? 0) + 1) } catch { /* il gesto non riesce */ }
      }
    } else if (strada === 'ritorno') {
      const l = scarti.splice(Math.floor(r() * scarti.length), 1)[0]
      if (l) { const max = Math.max(img.W, img.H) / Math.min(img.W, img.H), intera = l.scale >= 0.98 * max - 0.02
        const nuovo: Layer = { ...l, id: `rit:${l.id}`, alpha: intera ? Math.min(l.alpha, 0.35 + r() * 0.3) : l.alpha, scale: intera ? l.scale : Math.min(l.scale, 0.75) }
        const L = img.layers.slice(); L.splice(intera ? Math.min(1, L.length) : L.length, 0, nuovo); provate++
        C2.push({ s: conTesti({ ...img, layers: L }), detto: `riporta ${intera ? 'sotto tutto' : 'sulla tavola'} il ${l.genera?.tool ?? l.kind} che la giornata aveva fatto e la pianta aveva lasciato fuori`, tocca: [nuovo.id] }) }
    } else {
      for (let q = 0; q < 6 && C2.length < 2; q++) { const m = manoDesigner(img, p, strada === 'ricerca' ? o.pezzi.filter(z => z.chi === p.id || r() < 0.3) : [], r, carta); provate++
        if (m && (strada !== 'ricerca' || /ricerca/.test(m.detto))) C2.push({ s: conTesti(m.s), detto: m.detto }) }
    }
    return C2
  }

  // ── il giudizio di un gruppo (o della plenaria): ognuno dice la sua, non solo un voto ──
  const giudizio = (chi: Seduto[], st0: Stato, N: Stato, proponente?: Seduto) => {
    const perde = chi.filter(q => N.g[idx(q)].voto < st0.g[idx(q)].voto - 0.06)
    const gm = (st: Stato) => chi.map(q => st.g[idx(q)])
    const meglio = minimo(gm(N)) > minimo(gm(st0)) + 0.003 || (minimo(gm(N)) >= minimo(gm(st0)) - 0.01 && somma(gm(N)) > somma(gm(st0)) + 0.01) || (N.occ > st0.occ + 0.02 && minimo(gm(N)) >= minimo(gm(st0)) - 0.02)
    const occhioNo = N.occ < st0.occ - 0.025, illeggibile = N.legge < Math.min(2.6, legge0 - 0.2)
    const voci = chi.filter(q => q !== proponente).map(q => { const d = N.g[idx(q)].voto - st0.g[idx(q)].voto, pg = QUANTITA[N.g[idx(q)].peggio.k as keyof typeof QUANTITA]
      return d > 0.02 ? `${q.nome}: «ci sto, mi torna»` : d < -0.06 ? `${q.nome}: «no, così ${pg} mi va peggio»` : d < -0.015 ? `${q.nome}: «si può, ma attenti a ${pg}»` : `${q.nome}: «per me è uguale»` })
    if (illeggibile) voci.push('«così il titolo non si legge più»'); else if (occhioNo) voci.push("«ci allontana dalle tavole vere»")
    // in orizzontale: si tiene se nessuno ci perde e chi propone ci guadagna davvero (la sua necessità conta), o se migliora l'insieme
    const suo = proponente ? N.g[idx(proponente)].voto - st0.g[idx(proponente)].voto : 0, nessunoContro = !perde.length && !occhioNo && !illeggibile
    return { ok: nessunoContro && (meglio || suo > 0.01), nessunoContro, voci }
  }

  // ── la differenza fra due stati della tavola (per restituire il lavoro di un gruppo sulla tavola comune) ──
  type Diff = { agg: { l: Layer; dopo?: string }[]; cam: Map<string, Layer>; tolti: Set<string> }
  const diff = (a: Sheet, b: Sheet): Diff => {
    const A = new Map(a.layers.map(l => [l.id, l])), d: Diff = { agg: [], cam: new Map(), tolti: new Set() }, visti = new Set<string>()
    b.layers.forEach((l, i) => { const base = A.has(l.id) ? l.id : l.id.endsWith('~') && A.has(l.id.replace(/~+$/, '')) ? l.id.replace(/~+$/, '') : null
      if (base) { visti.add(base); if (A.get(base) !== l) d.cam.set(base, l) } else d.agg.push({ l, dopo: b.layers[i - 1]?.id }) })
    for (const id of A.keys()) if (!visti.has(id)) d.tolti.add(id)
    return d }
  const applica = (s: Sheet, d: Diff): Sheet => {
    let L = s.layers.filter(l => !d.tolti.has(l.id)).map(l => d.cam.get(l.id) ?? l)
    for (const { l, dopo } of d.agg) { if (L.some(x => x.id === l.id)) continue; const k = dopo ? L.findIndex(x => x.id === dopo || x.id === dopo.replace(/~+$/, '')) : -1
      const primoTesto = L.findIndex(TXT), at = TXT(l) ? L.length : k >= 0 ? k + 1 : primoTesto < 0 ? L.length : primoTesto; L.splice(Math.min(at, TXT(l) ? L.length : primoTesto < 0 ? L.length : primoTesto), 0, l) }
    L = [...L.filter(l => !TXT(l)), ...L.filter(TXT)]
    return { ...s, layers: L } }

  if (!P.length) return { tavola: cur, verbale, tenute, provate, prima, dopo: prima, occhio: [occ0, occ0] }
  // ── l'assemblea d'apertura: ognuno dice cosa sente necessario ──
  const AREE: Record<string, Dimensione[]> = { impaginazione: ['impaginazione', 'allineamento'], tipografia: ['testo', 'carattere'], 'materia e colore': ['texture', 'palette'], contenuto: ['contenuto'] }
  verbale.push(`Assemblea: ${P.map(p => p.nome).join(', ')}. La pianta c'è; si decide insieme come costruirla, in orizzontale: ognuno dice cosa è necessario.`)
  const quale = new Map<string, string>(), pesoArea = (p: Seduto, a: string) => { const n = necessita(p, stato.v); return AREE[a].reduce((x, d) => x + n[d], 0) / AREE[a].length }
  for (const p of P) { const a = Object.keys(AREE).sort((x, y) => pesoArea(p, y) - pesoArea(p, x) + (r() - 0.5) * 0.05)[0]; quale.set(p.id, a)
    verbale.push(`${p.nome}: «per me la cosa necessaria è ${DETTO[AREE[a].slice().sort((x, y) => necessita(p, stato.v)[y] - necessita(p, stato.v)[x])[0]]}: ${quantita(p, stato).dice}».`) }
  // nessuna area resta sola a fare tutto: se tutti vogliono la stessa, chi ci tiene meno va alla sua seconda
  if (P.length >= 3 && new Set(quale.values()).size === 1) { const a0 = [...quale.values()][0], m = P.slice().sort((x, y) => pesoArea(x, a0) - pesoArea(y, a0))[0]
    quale.set(m.id, Object.keys(AREE).filter(a => a !== a0).sort((x, y) => pesoArea(m, y) - pesoArea(m, x))[0]) }
  // il contenuto (i gesti della città, i pezzi della giornata, le ricerche) ha sempre qualcuno che ci lavora
  if (P.length >= 3 && ![...quale.values()].includes('contenuto')) { const conti = Object.keys(AREE).map(a => ({ a, n: P.filter(p => quale.get(p.id) === a).length })), piena = conti.sort((x, y) => y.n - x.n)[0].a
    const m = P.filter(p => quale.get(p.id) === piena).sort((x, y) => pesoArea(y, 'contenuto') - pesoArea(x, 'contenuto'))[0]; if (m) { quale.set(m.id, 'contenuto'); verbale.push(`${m.nome}: «allora io sto sul contenuto: qualcuno deve portare i gesti e i pezzi della città».`) } }
  const gruppi = Object.keys(AREE).map(a => ({ area: a, chi: P.filter(p => quale.get(p.id) === a) })).filter(g => g.chi.length)
  verbale.push(`Ci si divide per area: ${gruppi.map(g => `${g.area} (${g.chi.map(p => p.nome).join(', ')})`).join('; ')}. Ogni gruppo lavora sulla stessa tavola, poi restituisce a tutti.`)

  const richieste = new Map<string, Dimensione[]>() // quello che gli altri gruppi chiedono a questo
  for (let giro = 0; giro < 2; giro++) {
    const base = cur, stBase = stato, esiti: { area: string; chi: Seduto[]; s: Sheet; st: Stato; fatte: string[]; deduce: string; chiede?: { area: string; dim: Dimensione } }[] = []
    for (const G of gruppi) {
      let gs = base, gst = stBase, ultima: { chi: Seduto; dim: Dimensione; tocca: string[]; detto: string } | null = null
      const fatte: string[] = [], rich = richieste.get(G.area) ?? []
      verbale.push(`Gruppo ${G.area}${rich.length ? ` (gli altri gli chiedono ${rich.map(d => DETTO[d]).join(' e ')})` : ''}:`)
      const turni = (giro === 0 ? 3 : 2) * Math.max(1, Math.min(2, G.chi.length))
      for (let t = 0; t < turni && fatte.length < (giro === 0 ? 3 : 2); t++) {
        const p = G.chi[t % G.chi.length], nec = necessita(p, gst.v)
        for (const [x, n] of dimUsate) if (x.startsWith(p.id + ':')) nec[x.slice(p.id.length + 1) as Dimensione] *= Math.pow(0.6, n)
        let dim: Dimensione = AREE[G.area][0], elabora: typeof ultima = null
        if (ultima && ultima.chi !== p && r() < 0.45 + (p.geni.curiosita ?? 0.5) * 0.3) { dim = ultima.dim; elabora = ultima }
        else if (rich.length && r() < 0.6) dim = rich[Math.floor(r() * rich.length)]
        else dim = AREE[G.area].slice().sort((x, y) => nec[y] - nec[x])[0]
        dimUsate.set(`${p.id}:${dim}`, (dimUsate.get(`${p.id}:${dim}`) ?? 0) + 1)
        const C2 = await proponi(p, dim, gs, gst, elabora?.tocca[0])
        if (!C2.length) { verbale.push(`  ${p.nome} prova su ${DETTO[dim]}, non gli viene niente; passa la parola.`); continue }
        let best: { s: Sheet; detto: string; tocca?: string[]; st: Stato; v: number } | null = null
        for (const c of C2) { const st = valuta(c.s), gm = G.chi.map(q => st.g[idx(q)]), v = minimo(gm) * 0.5 + somma(gm) / G.chi.length * 0.3 + st.occ * 0.6; if (!best || v > best.v) best = { ...c, st, v } }
        const Gd = giudizio(G.chi.length > 1 ? G.chi : P, gst, best!.st, p)
        const apre = elabora ? `guarda la proposta di ${elabora.chi.nome} (${elabora.detto}) e la elabora: ` : `${quantita(p, gst).dice}; propone: `
        verbale.push(`  ${p.nome}: «${apre}${best!.detto}». ${Gd.voci.join(' ')} ${Gd.ok ? '→ si tiene.' : '→ no, si cerca altro.'}`)
        if (Gd.ok) { gs = best!.s; gst = best!.st; fatte.push(`${p.nome} ${best!.detto}`); ultima = { chi: p, dim, tocca: best!.tocca ?? [], detto: best!.detto } }
      }
      // la deduzione del gruppo: cosa ha imparato, e cosa chiede agli altri (la dimensione fuori dalla sua area che più gli manca)
      const fuori = DIM.filter(d => !AREE[G.area].includes(d)), bisogno = fuori.map(d => ({ d, n: G.chi.reduce((x, q) => x + necessita(q, gst.v)[d], 0) })).sort((a, b) => b.n - a.n)[0]
      const area2 = Object.keys(AREE).find(a => AREE[a].includes(bisogno.d) && gruppi.some(g => g.area === a))
      const cosa = fatte.map(f => f.replace(new RegExp('^(' + G.chi.map(q => q.nome.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ') '), '')).join('; poi ')
      const deduce = fatte.length ? `abbiamo fatto questo: ${cosa}. ${gst.occ > stBase.occ + 0.005 ? "L'occhio dice che la tavola si avvicina a quelle vere" : gst.occ < stBase.occ - 0.005 ? "L'occhio la sente un po' più lontana, ma a noi serviva" : "L'occhio la vede uguale, per noi è più chiara"}` : 'abbiamo provato, ma niente migliorava senza togliere a qualcuno'
      esiti.push({ area: G.area, chi: G.chi, s: gs, st: gst, fatte, deduce, chiede: area2 && area2 !== G.area ? { area: area2, dim: bisogno.d } : undefined })
    }
    // ── il coordinamento: ogni gruppo restituisce, la plenaria prova i lavori insieme sulla tavola comune ──
    verbale.push(`Coordinamento ${giro === 0 ? 'di metà lavoro' : 'finale'}: ogni gruppo restituisce e si allinea con gli altri.`)
    richieste.clear()
    for (const E of esiti.sort((a, b) => (b.st.occ - stBase.occ) - (a.st.occ - stBase.occ))) {
      const portav = E.chi[0]
      verbale.push(`  ${E.area}, per bocca di ${portav.nome}: «${E.deduce}${E.chiede ? `; al gruppo ${E.chiede.area} chiediamo ancora lavoro su ${DETTO[E.chiede.dim]}` : ''}».`)
      if (E.chiede) richieste.set(E.chiede.area, [...(richieste.get(E.chiede.area) ?? []), E.chiede.dim])
      if (!E.fatte.length) continue
      const prova = applica(cur, diff(base, E.s)), N = valuta(prova), Gd = giudizio(P.filter(q => !E.chi.includes(q)).length ? P : E.chi, stato, N)
      const guadagno = E.chi.reduce((x, q) => x + E.st.g[idx(q)].voto - stBase.g[idx(q)].voto, 0)
      if (Gd.ok || (Gd.nessunoContro && guadagno > 0.01) || (N.occ > stato.occ + 0.01 && minimo(N.g) >= minimo(stato.g) - 0.03 && N.legge >= Math.min(2.6, legge0 - 0.2))) { cur = prova; stato = N; tenute.push(...E.fatte); verbale.push(`  La plenaria: ${Gd.voci.slice(0, 3).join(' ')} → il lavoro di ${E.area} entra nella tavola comune.`) }
      else verbale.push(`  La plenaria: ${Gd.voci.slice(0, 3).join(' ')} → ${E.area} rivede: per ora resta fuori.`)
    }
  }
  const dopo = minimo(stato.g)
  verbale.push(`L'assemblea chiude: ${tenute.length} gesti nella tavola comune su ${provate} provati (il più scontento dal ${Math.round(prima * 100)}% al ${Math.round(dopo * 100)}%, l'occhio da ${Math.round(occ0 * 100)} a ${Math.round(stato.occ * 100)}).`)
  return { tavola: cur, verbale, tenute, provate, prima, dopo, occhio: [occ0, stato.occ] }
}
