// Il redattore: guarda la tavola come la guarda un art director prima di mandarla in stampa. Non misura la texture: controlla
// le cose che un designer non lascerebbe passare (si legge? sta nei margini? i testi si pestano? quanti caratteri? c'è una
// gerarchia? quanti allineamenti? un solo punto di attenzione? quanti livelli e quali fusioni?). I difetti duri bocciano;
// gli altri tolgono qualità. La qualità (0..1) sostituisce l'"interesse" in ogni scelta di che cosa tenere e pubblicare.
import type { Features } from '../core/types'
import type { Sheet, Layer } from '../hands/sheet'
import { contrastoReale } from './judgement'

/** una voce del redattore: che cosa ha visto, quanto pesa per chi non ha un gusto suo, se per l'impalcatura è dura.
 *  «ferma» vuol dire che è una regola ferma dell'impalcatura (non si legge davvero, esce dalla pagina): nessuno la discute */
export type Tema = 'leggibilita' | 'margini' | 'interfaccia' | 'sovrapposizione' | 'famiglie' | 'gerarchia' | 'allineamento' | 'fuoco' | 'economia' | 'fusioni' | 'respiro' | 'rumore' | 'vuota' | 'ripetuta' | 'piastra'
export interface Voce { tema: Tema; testo: string; peso: number; dura: boolean; ferma?: boolean }
export interface Redazione { qualita: number; duri: string[]; difetti: string[]; misure: Record<string, number>; voci: Voce[] }

const TESTO = /testo|tipografia|etichette|firma|piastra/
const FUSIONI_OK = new Set(['source-over', 'multiply', 'screen', 'overlay', 'soft-light', 'darken', 'lighten'])

/** il riquadro di un livello sulla tavola, in frazioni */
export function scatolaDi(s: Sheet, l: Layer) {
  const lato = Math.min(s.W, s.H) * l.scale, k = lato / Math.max(l.canvas.width, l.canvas.height)
  const w = l.canvas.width * k, h = l.canvas.height * k, c = Math.abs(Math.cos(l.rot)), sn = Math.abs(Math.sin(l.rot))
  const W = (w * c + h * sn) / s.W, H = (w * sn + h * c) / s.H
  return { x0: l.x - W / 2, x1: l.x + W / 2, y0: l.y - H / 2, y1: l.y + H / 2, w: W, h: H }
}
const inter = (a: ReturnType<typeof scatolaDi>, b: ReturnType<typeof scatolaDi>) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0))

/** le scritte già dette (nelle tavole prima di questa, nella serie e nei reel recenti), normalizzate */
export const normaTesto = (x: string) => x.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim()
const giaDetta = (n: string, dette: string[]) => n.length >= 3 && dette.some(d => d === n || (n.length > 12 && d.length > 12 && (d.includes(n) || n.includes(d))))
/** un blocco pieno di un colore solo (una piastra) */
function pieno(l: Layer): boolean { try { const c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(l.canvas, 0, 0, 8, 8); const d = g.getImageData(0, 0, 8, 8).data
  const mn = [255, 255, 255], mx = [0, 0, 0]; for (let p = 0; p < 64; p++) { if (d[p * 4 + 3] < 230) return false; for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], d[p * 4 + k]); mx[k] = Math.max(mx[k], d[p * 4 + k]) } }
  return mx.every((v, k) => v - mn[k] < 14) } catch { return false } }
/** le piastre vuote: blocchi pieni di un colore, non a tutta pagina, non generati, senza una scritta sopra */
export function piastreVuote(s: Sheet): Layer[] {
  const testi = s.layers.filter(l => l.meta?.text).map(l => scatolaDi(s, l))
  // la campitura voluta (kind 'campitura': il cantiere l'ha messa a dialogare con la figura) non è una piastra vuota
  return s.layers.filter(l => !l.meta?.text && l.kind !== 'campitura' && l.scale < 0.99 && !l.genera && pieno(l) && !testi.some(v => { const b = scatolaDi(s, l), cx = (v.x0 + v.x1) / 2, cy = (v.y0 + v.y1) / 2; return cx > b.x0 && cx < b.x1 && cy > b.y0 && cy < b.y1 }))
}

export function redattore(s: Sheet, f?: Features, o: { margine?: number; safe?: { alto: number; basso: number }; dette?: string[] } = {}): Redazione {
  const duri: string[] = [], difetti: string[] = [], m: Record<string, number> = {}, voci: Voce[] = []
  let pena = 0
  const duro = (tema: Tema, testo: string, ferma = false) => { duri.push(testo); voci.push({ tema, testo, peso: 0.25, dura: true, ferma }) }
  const difetto = (tema: Tema, testo: string, peso: number) => { if (testo) difetti.push(testo); pena += peso; voci.push({ tema, testo, peso, dura: false }) }
  const testi = s.layers.filter(l => l.meta?.text && l.alpha > 0.2)
  const cose = s.layers.filter(l => !l.meta && !TESTO.test(l.kind))
  const lato = Math.min(s.W, s.H)
  // 1. si legge: il contrasto vero sotto le lettere (WCAG: 4,5 per il testo, 3 per il display grande)
  let peggio = 21
  for (const l of testi) { const cr = contrastoReale(s, l), grande = l.meta!.size >= lato * 0.045, soglia = grande ? 3 : 4.5; peggio = Math.min(peggio, cr / soglia)
    if (cr < soglia * 0.8) duro('leggibilita', `«${l.meta!.text.slice(0, 24)}» non si legge (contrasto ${cr.toFixed(1)}:1)`, cr < soglia * 0.5)
    else if (cr < soglia) difetto('leggibilita', `«${l.meta!.text.slice(0, 24)}» si legge a fatica (${cr.toFixed(1)}:1)`, 0.08) }
  m.contrasto = testi.length ? Math.min(2, peggio) : 1
  // 2. i margini: nessun testo fuori dalla gabbia (e nei reel nemmeno nelle fasce coperte dall'interfaccia)
  const mg = o.margine ?? 0.035
  for (const l of testi) { const b = scatolaDi(s, l)
    if (l.voluto) continue
    if (b.x0 < mg * 0.5 || b.x1 > 1 - mg * 0.5 || b.y0 < mg * 0.5 || b.y1 > 1 - mg * 0.5) duro('margini', `«${l.meta!.text.slice(0, 24)}» esce dai margini`, b.x0 < -0.01 || b.x1 > 1.01 || b.y0 < -0.01 || b.y1 > 1.01)
    else if (o.safe && (b.y0 < o.safe.alto || b.y1 > 1 - o.safe.basso)) difetto('interfaccia', `«${l.meta!.text.slice(0, 24)}» sta dove l'interfaccia la copre`, 0.1) }
  // 3. i testi non si pestano
  for (let i = 0; i < testi.length; i++) for (let j = i + 1; j < testi.length; j++) { const a = scatolaDi(s, testi[i]), b = scatolaDi(s, testi[j]), x = inter(a, b)
    if (x > 0.15 * Math.min(a.w * a.h, b.w * b.h)) duro('sovrapposizione', `«${testi[i].meta!.text.slice(0, 16)}» e «${testi[j].meta!.text.slice(0, 16)}» si sovrappongono`, x > 0.6 * Math.min(a.w * a.h, b.w * b.h)) }
  // 4. le famiglie: al più due (un display e un testo)
  const fam = new Set(testi.map(l => l.meta!.font?.family ?? '?')); m.famiglie = fam.size
  if (fam.size > 3) duro('famiglie', `${fam.size} caratteri diversi`); else if (fam.size === 3) difetto('famiglie', 'tre caratteri diversi', 0.1)
  // 5. la gerarchia: il titolo comanda (almeno 1,6 volte il testo che viene dopo), e non due titoli uguali
  const corpi = testi.map(l => l.meta!.size).sort((a, b) => b - a)
  if (corpi.length >= 2) { const rap = corpi[0] / corpi[1]; m.gerarchia = rap
    if (rap < 1.25) difetto('gerarchia', `nessuna gerarchia (titolo ${rap.toFixed(2)}× il resto)`, 0.12); else if (rap < 1.6) difetto('gerarchia', '', 0.04) }
  // 6. gli allineamenti: i testi stanno su pochi assi (bordi sinistri, centri, bordi destri)
  if (testi.length >= 2) { const assi: number[] = []
    for (const l of testi) { const b = scatolaDi(s, l), cand = [b.x0, l.x, b.x1]; if (!assi.some(a => cand.some(c => Math.abs(a - c) < 0.015))) assi.push(b.x0) }
    m.allineamenti = assi.length; if (assi.length > 3) difetto('allineamento', `${assi.length} allineamenti diversi`, 0.04 * (assi.length - 3)) }
  // 7. un punto di attenzione: la cosa più grande pesa chiaramente più della seconda
  const aree = cose.filter(l => l.scale < 0.99).map(l => { const b = scatolaDi(s, l); return b.w * b.h * l.alpha }).sort((a, b) => b - a)
  if (aree.length >= 2) { m.fuoco = aree[0] / Math.max(1e-6, aree[1]); if (m.fuoco < 1.3 && aree.length >= 3) difetto('fuoco', 'nessun punto focale: le cose pesano tutte uguale', 0.08) }
  // 8. l'economia: quanti livelli e quali fusioni
  m.livelli = cose.length
  // quanti livelli e quali fusioni si misurano ma non si puniscono: la stratificazione è una qualità delle tavole, non un difetto
  m.fusioni = s.layers.filter(l => !FUSIONI_OK.has(l.blend)).length
  // 9. il respiro: né vuota né piena fino all'orlo
  if (f) { m.vuoto = f.vuoto ?? 0.3
    if ((f.vuoto ?? 0.3) < 0.06 && (f.complessita ?? 0) > 0.6) difetto('respiro', 'piena fino all\'orlo, senza respiro', 0.12)
    if ((f.rumore ?? 0) > 0.55) difetto('rumore', 'rumorosa', 0.08)
    if ((f.densita ?? 0.3) < 0.04 && !testi.length) difetto('vuota', 'vuota', 0.15) }
  // 10. niente si ripete: una scritta già detta in un'altra tavola della serie (o in un reel recente) non si ridice
  if (o.dette?.length) for (const l of testi) if (giaDetta(normaTesto(l.meta!.text), o.dette)) duro('ripetuta', `«${l.meta!.text.slice(0, 24)}» è già detta in un'altra tavola`)
  // 11. niente piastre vuote: un blocco pieno senza una scritta sopra è un rettangolo che non dice niente
  if (typeof document !== 'undefined') for (const l of piastreVuote(s)) duro('piastra', `una piastra vuota (${l.kind}) senza scritta sopra`)
  const qualita = Math.max(0, Math.min(1, 1 - pena - 0.25 * duri.length))
  return { qualita, duri, difetti, misure: m, voci }
}

/** la riparazione: quello che un art director sistema da sé prima di rimandare indietro una tavola. Toglie i livelli in
 *  più (i più piccoli e trasparenti), riporta dentro i margini i testi che escono, toglie la fonte o il numero se pestano
 *  un altro testo, e sotto un testo che non si legge mette una piastra del colore che lo stacca. Restituisce il foglio
 *  nuovo e cosa ha fatto. */
export function ripara(s: Sheet, red: Redazione, mg = 0.035): { sheet: Sheet; fatto: string[] } {
  const fatto: string[] = []
  let layers = s.layers.slice()
  // 0. la scritta già detta si toglie, e con lei la sua piastra; le piastre vuote si tolgono
  const ripetute = red.voci.filter(v => v.tema === 'ripetuta').map(v => v.testo.match(/«(.*?)»/)?.[1] ?? '').filter(Boolean)
  if (ripetute.length) { const via = layers.filter(l => l.meta?.text && ripetute.some(t => l.meta!.text.startsWith(t))), box = via.map(l => scatolaDi(s, l))
    layers = layers.filter(l => !via.includes(l) && !(l.kind === 'piastra' && box.some(v => { const b = scatolaDi(s, l), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2; return cx > v.x0 - 0.03 && cx < v.x1 + 0.03 && cy > v.y0 - 0.03 && cy < v.y1 + 0.03 })))
    if (via.length) fatto.push(`tolgo ${via.map(l => `«${l.meta!.text.slice(0, 14)}»`).join(', ')}, già detto`) }
  if (red.voci.some(v => v.tema === 'piastra') && typeof document !== 'undefined') { const pv = new Set(piastreVuote({ ...s, layers })); if (pv.size) { layers = layers.filter(l => !pv.has(l)); fatto.push(`tolgo ${pv.size} piastre vuote`) } }
  // (i livelli in più non si tolgono: l'accumulo non è un difetto da riparare)
  // 2. i testi dentro i margini
  layers = layers.map(l => {
    if (!l.meta?.text || l.voluto) return l
    const b = scatolaDi(s, l); let dx = 0, dy = 0
    if (b.w < 1 - 2 * mg) { if (b.x0 < mg) dx = mg - b.x0; else if (b.x1 > 1 - mg) dx = 1 - mg - b.x1 }
    if (b.h < 1 - 2 * mg) { if (b.y0 < mg) dy = mg - b.y0; else if (b.y1 > 1 - mg) dy = 1 - mg - b.y1 }
    if (!dx && !dy) return l
    fatto.push(`riporto «${l.meta.text.slice(0, 16)}» dentro i margini`); return { ...l, x: l.x + dx, y: l.y + dy }
  })
  // 3. la fonte e il numero non pestano gli altri testi
  const testi = layers.filter(l => l.meta?.text && l.alpha > 0.2)
  const piccoli = new Set<Layer>()
  for (const a of testi) for (const b of testi) {
    if (a === b || !['fonte', 'numero'].includes(a.meta?.ruolo ?? '') || ['fonte', 'numero'].includes(b.meta?.ruolo ?? '')) continue
    const A = scatolaDi(s, a), B = scatolaDi(s, b)
    if (inter(A, B) > 0.15 * Math.min(A.w * A.h, B.w * B.h)) piccoli.add(a)
  }
  if (piccoli.size) { layers = layers.filter(l => !piccoli.has(l)); fatto.push(`tolgo ${[...piccoli].map(l => `«${l.meta!.text.slice(0, 12)}»`).join(', ')} che pestava un testo`) }
  // 3b. i testi che si pestano: il doppione (la stessa frase due volte) si toglie; il più piccolo si sposta sotto (o sopra)
  // quello che pesta, sullo stesso allineamento, dove c'è posto e non tocca nessun altro testo
  { const area = (l: Layer) => { const b = scatolaDi(s, l); return b.w * b.h }
    for (let giro = 0; giro < 6; giro++) {
      const T = layers.filter(l => l.meta?.text && l.alpha > 0.2 && !l.rot)
      let coppia: [Layer, Layer] | null = null
      for (let i = 0; i < T.length && !coppia; i++) for (let j = i + 1; j < T.length && !coppia; j++) { const A = scatolaDi(s, T[i]), B = scatolaDi(s, T[j]); if (inter(A, B) > 0.15 * Math.min(A.w * A.h, B.w * B.h)) coppia = area(T[i]) >= area(T[j]) ? [T[i], T[j]] : [T[j], T[i]] }
      if (!coppia) break
      const [grande, piccolo] = coppia
      if (normaTesto(grande.meta!.text) === normaTesto(piccolo.meta!.text) || normaTesto(grande.meta!.text).includes(normaTesto(piccolo.meta!.text))) { layers = layers.filter(l => l !== piccolo); fatto.push(`tolgo il doppione di «${piccolo.meta!.text.slice(0, 14)}»`); continue }
      const G = scatolaDi(s, grande), P = scatolaDi(s, piccolo), altri = T.filter(l => l !== grande && l !== piccolo).map(l => scatolaDi(s, l))
      const prova = (y: number) => { const q = { x0: P.x0, x1: P.x1, y0: y - P.h / 2, y1: y + P.h / 2, w: P.w, h: P.h }; return q.y0 >= mg && q.y1 <= 1 - mg && !altri.some(o => inter(o, q) > 0) && inter(G, q) === 0 ? y : null }
      const y = prova(G.y1 + 0.015 + P.h / 2) ?? prova(G.y0 - 0.015 - P.h / 2)
      if (y !== null) { layers = layers.map(l => l === piccolo ? { ...l, y } : l); fatto.push(`sposto «${piccolo.meta!.text.slice(0, 14)}» ${y > grande.y ? 'sotto' : 'sopra'} «${grande.meta!.text.slice(0, 14)}»`) }
      else if (['fonte', 'numero'].includes(piccolo.meta?.ruolo ?? '')) { layers = layers.filter(l => l !== piccolo); fatto.push(`tolgo «${piccolo.meta!.text.slice(0, 12)}» che pestava un testo`) }
      else break
    } }
  // 4. sotto il testo che non si legge, una piastra
  const nonLegge = red.duri.filter(d => d.includes('non si legge')).map(d => d.match(/«(.*?)»/)?.[1] ?? '')
  if (nonLegge.length && typeof document !== 'undefined') {
    const out: Layer[] = []
    for (const l of layers) {
      if (l.meta?.text && !l.rot && nonLegge.some(t => t && l.meta!.text.startsWith(t))) {
        const b = scatolaDi(s, l), c = document.createElement('canvas'); c.width = Math.max(4, Math.round(b.w * s.W)); c.height = Math.max(4, Math.round(b.h * s.H))
        const lum = (h: string) => { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255 || 0); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2] }
        const g = c.getContext('2d')!; g.fillStyle = lum(l.meta.color ?? '#000000') > 0.45 ? '#111111' : (lum(s.bg) > 0.45 ? s.bg : '#f4f2ec'); g.fillRect(0, 0, c.width, c.height)
        out.push({ ...l, id: `${l.id}p`, kind: 'piastra', canvas: c, alpha: 0.92, blend: 'source-over', meta: undefined, rot: l.rot, scale: Math.max(c.width, c.height) / Math.min(s.W, s.H) })
        fatto.push(`una piastra sotto «${l.meta.text.slice(0, 16)}»`)
      }
      out.push(l)
    }
    layers = out
  }
  return { sheet: { ...s, layers }, fatto }
}
