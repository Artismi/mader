/**
 * Il cosmo di stateyour, ripreso. Non la vista del simulatore (puntini su nero, riquadri, scritte dell'interfaccia): i suoi
 * dati veri — la rete cosmica (la densità del toro), le galassie con le loro stelle (posizione, massa, temperatura, colore,
 * stato), il buco nero e il suo getto, i sistemi con le orbite e i pianeti — e chi lavora decide come riprenderli:
 *
 *   ripresa   rete (la ragnatela della materia), galassia (il ritratto), stelle (dentro la galassia: un campo di stelle),
 *             sistema (la stella e le orbite: la tavola illustrativa);
 *   dove      il centro del soggetto nell'inquadratura (cx, cy: anche fuori dal foglio, per tagliarlo col bordo);
 *   quanto    la scala (il diametro del soggetto rispetto al lato corto: 0,3 lontano, 1 a tutto foglio, 4 e oltre dentro);
 *   come      inclinazione (di faccia → di taglio), rotazione, colori (i suoi veri, quelli del tono, uno solo), bagliore,
 *             densità (quante stelle), il fondo (nero suo o trasparente sopra il resto), il getto.
 *
 * Niente è inventato: ogni punto è una stella di un universo possibile, a un indirizzo (cosmo, galassia, stella).
 */
import { newCanvas, fullLayer, type Sheet, type Blend } from './sheet'
import type { Tool, ToolCtx } from './tools'

const BASE = '/stateyour/camera/'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const importa = (f: string): Promise<any> => import(/* webpackIgnore: true */ /* turbopackIgnore: true */ BASE + f)

export type Ripresa = 'ragnatela' | 'rete' | 'galassia' | 'stelle' | 'sistema'
export const RIPRESE: Ripresa[] = ['ragnatela', 'rete', 'galassia', 'stelle', 'sistema']
export type Colori = 'veri' | 'tono' | 'uno'
export interface PCosmo {
  ripresa: Ripresa; cosmo: number; galassia: number; stella: number
  cx: number; cy: number; scala: number; incl: number; rot: number
  colori: Colori; bagliore: number; densita: number; fondo: boolean; getto: boolean
  /** il punto della galassia o del toro da guardare (per le stelle e la rete: 0..1) */
  px: number; py: number
  colore: string; accento: string; fondoColore: string
  alpha: number; blend: Blend
}

type RGB = [number, number, number]
const hex = (h: string): RGB => { const m = (h ?? '#000').replace('#', ''); const v = parseInt(m.length === 3 ? m.split('').map(x => x + x).join('') : m.slice(0, 6), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255] }
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const css = (c: RGB, a = 1) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`
const lum = (c: RGB) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255

// la luce che si spande: copie sfocate dello stesso disegno sommate (come l'alone di una lastra lunga)
function bagliore(src: HTMLCanvasElement, quanto: number, M: number) {
  if (quanto <= 0.01) return src
  const out = newCanvas(src.width, src.height), g = out.getContext('2d')!
  g.drawImage(src, 0, 0)
  g.globalCompositeOperation = 'lighter'
  for (const [k, a] of [[0.006, 0.9], [0.02, 0.6], [0.06, 0.45]] as const) {
    g.filter = `blur(${Math.max(1, M * k * (0.5 + quanto))}px)`; g.globalAlpha = a * quanto; g.drawImage(src, 0, 0)
  }
  g.filter = 'none'; g.globalAlpha = 1
  return out
}

// lo scheletro della ragnatela (ragnatela.js: i filamenti e i nodi in tre dimensioni) costa qualche secondo: si tiene
const SCHELETRI = new Map<number, { pos: Float64Array; dens: Float32Array; classe: Uint8Array; seg: Int32Array; nseg: number; n: number; vuoti: { pos: Float64Array; raggio: Float64Array | number[]; n: number } }>()
async function scheletroDi(cosmo: number) {
  const s0 = SCHELETRI.get(cosmo); if (s0) return s0
  const R = await importa('ragnatela.js'), sc = R.scenaRagnatela(cosmo)
  const s = { pos: sc.punti.pos, dens: sc.punti.densita, classe: sc.punti.classe, seg: sc.segmenti.coppie, nseg: sc.segmenti.n, n: sc.punti.n, vuoti: sc.vuoti }
  SCHELETRI.set(cosmo, s); if (SCHELETRI.size > 3) SCHELETRI.delete(SCHELETRI.keys().next().value as number)
  return s
}

/** la ragnatela cosmica in tre dimensioni: i filamenti e i nodi veri, ripresi da un punto (rot: girare attorno,
 * incl: alzare o abbassare lo sguardo, scala: avvicinarsi, px/py: dove si guarda), in prospettiva */
async function ragnatela(W: number, H: number, p: PCosmo) {
  const S = await scheletroDi(p.cosmo)
  const out = newCanvas(W, H), g = out.getContext('2d')!
  if (p.fondo) { g.fillStyle = p.fondoColore; g.fillRect(0, 0, W, H) }
  const ink = hex(p.colore), acc = hex(p.accento), M = Math.min(W, H)
  // il cubo della regione portato a [-0.5, 0.5]
  let mn = Infinity, mx = -Infinity
  for (let i = 0; i < S.n * 3; i++) { const v = S.pos[i]; if (v < mn) mn = v; if (v > mx) mx = v }
  const L = Math.max(1e-30, mx - mn), cen = (mn + mx) / 2
  const ya = p.rot, pi = (p.incl - 0.5) * 1.6, cy = Math.cos(ya), sy = Math.sin(ya), cp = Math.cos(pi), sp = Math.sin(pi)
  const lx = (p.px - 0.5) * 0.8, ly = (p.py - 0.5) * 0.8, dist = 1.6 / Math.max(0.3, p.scala)
  const P = new Float32Array(S.n * 3), sfera = new Float32Array(S.n)
  for (let i = 0; i < S.n; i++) {
    let x = (S.pos[i * 3] - cen) / L - lx, y = (S.pos[i * 3 + 1] - cen) / L - ly, z = (S.pos[i * 3 + 2] - cen) / L
    // una finestra sferica che sfuma: la regione non è una scatola
    const rr = Math.hypot(x + lx, y + ly, z); sfera[i] = Math.max(0, Math.min(1, (0.48 - rr) / 0.14))
    const x1 = x * cy - z * sy, z1 = x * sy + z * cy; x = x1; z = z1
    const y1 = y * cp - z * sp, z2 = y * sp + z * cp; y = y1; z = z2
    const d = Math.max(0.05, dist + z), f = M * 0.9 / d
    P[i * 3] = p.cx * W + x * f; P[i * 3 + 1] = p.cy * H + y * f; P[i * 3 + 2] = d
  }
  const linee = newCanvas(W, H), gl = linee.getContext('2d')!
  gl.globalCompositeOperation = 'lighter'; gl.lineCap = 'round'
  const lw = Math.max(0.6, M * 0.0011)
  for (let k = 0; k < S.nseg; k++) {
    const a = S.seg[k * 2], b = S.seg[k * 2 + 1]
    const za = P[a * 3 + 2], zb = P[b * 3 + 2]; if (za < 0.1 || zb < 0.1) continue
    const dn = Math.min(1, Math.log10(1 + (S.dens[a] + S.dens[b]) / 2) / 1.4), vicino = Math.min(1.6, dist / ((za + zb) / 2)) * sfera[a]
    if (vicino < 0.02) continue
    const c = p.colori === 'uno' ? ink : mix(acc, ink, dn)
    gl.strokeStyle = css(c, Math.min(1, (0.1 + 0.8 * dn * (0.4 + p.densita)) * vicino)); gl.lineWidth = lw * (0.7 + 1.6 * dn) * Math.min(1.4, vicino + 0.3)
    gl.beginPath(); gl.moveTo(P[a * 3], P[a * 3 + 1]); gl.lineTo(P[b * 3], P[b * 3 + 1]); gl.stroke()
  }
  // i nodi: dove i filamenti si incontrano stanno gli ammassi di galassie
  // (tutti i nodi: i dati passano interi; la loro luce è la loro densità, l'esposizione la sceglie chi riprende)
  for (let i = 0; i < S.n; i++) if (S.classe[i] === 3) {
    const z = P[i * 3 + 2]; if (z < 0.1 || sfera[i] < 0.05) continue
    const ln = Math.min(1, Math.log10(1 + S.dens[i]) / 1.6)
    const r = Math.max(0.6, M * 0.0016 * Math.sqrt(Math.min(40, S.dens[i])) * dist / z)
    gl.fillStyle = css(mix(ink, [255, 255, 255], 0.3), Math.min(1, ln * ln * (0.5 + p.densita)) * sfera[i]); gl.beginPath(); gl.arc(P[i * 3], P[i * 3 + 1], r, 0, Math.PI * 2); gl.fill()
  }
  g.globalCompositeOperation = p.fondo && lum(hex(p.fondoColore)) > 0.5 ? 'multiply' : 'source-over'
  g.drawImage(bagliore(linee, p.bagliore, M), 0, 0)
  g.globalCompositeOperation = 'source-over'
  return out
}

/** la rete cosmica vista dall'alto: la densità del toro in una finestra (px, py il centro, 1/scala la sua larghezza),
 * colorata dal tono (le onde lunghe del cosmo: una materia morbida, più che una rete) */
async function rete(W: number, H: number, p: PCosmo) {
  const C = await importa('cosmo.js'), K = C.cosmo(p.cosmo)
  const cv = newCanvas(W, H), g = cv.getContext('2d')!
  const fondo = hex(p.fondoColore), ink = hex(p.colore), acc = hex(p.accento)
  // la finestra: con scala 1 il toro intero sul lato corto; di più, dentro
  const M = Math.min(W, H), lato = 1 / Math.max(0.2, p.scala), w = 220, h = Math.round(w * H / W)
  const im = new ImageData(w, h)
  let mn = Infinity, mx = -Infinity
  const D = new Float32Array(w * h)
  const cs = Math.cos(p.rot), sn = Math.sin(p.rot)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = (i / w - 0.5) * (W / M) * lato, v = (j / h - 0.5) * (H / M) * lato
    const x = p.px + u * cs - v * sn, y = p.py + u * sn + v * cs
    const d = (K.densita(((x % 1) + 1) % 1, ((y % 1) + 1) % 1) - K.media) / K.sigma
    D[j * w + i] = d; if (d < mn) mn = d; if (d > mx) mx = d
  }
  for (let k = 0; k < D.length; k++) {
    // la materia si accumula sui filamenti: il contrasto lo decide la densità chiesta
    const t = Math.max(0, Math.min(1, (D[k] - mn) / Math.max(1e-9, mx - mn))) ** (1.6 - p.densita)
    const c = p.colori === 'uno' ? mix(fondo, ink, t) : t < 0.6 ? mix(fondo, acc, t / 0.6) : mix(acc, ink, (t - 0.6) / 0.4)
    im.data[k * 4] = c[0]; im.data[k * 4 + 1] = c[1]; im.data[k * 4 + 2] = c[2]; im.data[k * 4 + 3] = p.fondo ? 255 : Math.round(255 * Math.min(1, t * 1.4))
  }
  const piccola = newCanvas(w, h); piccola.getContext('2d')!.putImageData(im, 0, 0)
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(piccola, 0, 0, W, H)
  // le galassie: dove la rete si annoda
  const luci = newCanvas(W, H), gl = luci.getContext('2d')!
  for (const G of K.galassie) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const dx = G.pos[0] + a - p.px, dy = G.pos[1] + b - p.py, u = dx * cs + dy * sn, v = -dx * sn + dy * cs
    const X = W / 2 + u / lato * M, Y = H / 2 + v / lato * M
    if (X < -20 || Y < -20 || X > W + 20 || Y > H + 20) continue
    const r = Math.max(1.2, Math.sqrt(G.peso ?? 1) * M * 0.004 * Math.sqrt(p.scala))
    gl.fillStyle = css(ink, 0.95); gl.beginPath(); gl.arc(X, Y, r, 0, Math.PI * 2); gl.fill()
  }
  g.drawImage(bagliore(luci, p.bagliore, M), 0, 0)
  return cv
}

/** la galassia: le sue stelle proiettate (inclinazione, rotazione), con il nucleo, il buco nero e il getto */
async function galassia(W: number, H: number, p: PCosmo, campo: boolean) {
  const C = await importa('cosmo.js'), K = C.cosmo(p.cosmo)
  const gi = Math.abs(Math.round(p.galassia)) % Math.max(1, K.galassie.length)
  const G = C.galassia(p.cosmo, gi)
  const stelle = G.stelle as { pos: [number, number]; massa: number; colore: RGB; T: number; stato: string; componente?: string }[]
  const raggi = stelle.map(s => Math.hypot(s.pos[0], s.pos[1])).sort((a, b) => a - b)
  const R = raggi[Math.floor(raggi.length * 0.96)] || 1
  const M = Math.min(W, H), k = p.scala * M / 2 / R
  const cs = Math.cos(p.rot), sn = Math.sin(p.rot), schiaccia = 1 - Math.min(0.92, p.incl)
  // il centro: la galassia nel suo punto (ritratto), oppure un punto dentro di lei portato al centro (campo di stelle)
  // per il campo la finestra si punta dove le stelle ci sono (si cambia l'inquadratura, non i dati): le celle della
  // galassia più fitte (dal 70° percentile in su), e tra queste quella che px sceglie
  let ox = 0, oy = 0
  if (campo) {
    const N = 20, conta = new Float32Array(N * N), cella = (x: number) => Math.max(0, Math.min(N - 1, Math.floor((x / R + 1) / 2 * N)))
    for (const s of stelle) conta[cella(s.pos[1]) * N + cella(s.pos[0])]++
    const soglia = [...conta].filter(x => x > 0).sort((a, b) => a - b)
    const s70 = soglia[Math.floor(soglia.length * 0.7)] ?? 1
    const fitte = [...conta.keys()].filter(i => conta[i] >= s70)
    const i = fitte[Math.min(fitte.length - 1, Math.floor(p.px * fitte.length))] ?? 0
    ox = ((i % N + 0.5) / N * 2 - 1) * R; oy = ((Math.floor(i / N) + 0.5) / N * 2 - 1) * R
  }
  const CX = p.cx * W, CY = p.cy * H
  const ink = hex(p.colore), acc = hex(p.accento)
  const luci = newCanvas(W, H), g = luci.getContext('2d')!
  // il chiarore diffuso del disco e del nucleo (la luce delle stelle che non si vedono una per una)
  const diff = newCanvas(W, H), gd = diff.getContext('2d')!
  const tinta = (s: { colore: RGB; T: number }): RGB => p.colori === 'veri' ? s.colore : p.colori === 'uno' ? ink : mix(acc, ink, Math.max(0, Math.min(1, (s.T - 3000) / 9000)))
  // l'esposizione: quanta luce raccoglie la lastra (tutte le stelle ci sono sempre: i dati non si sfoltiscono)
  const espo = 0.35 + 0.65 * Math.max(0, Math.min(1, p.densita))
  let n = 0
  for (let i = 0; i < stelle.length; i++) {
    const s = stelle[i]
    const x0 = s.pos[0] - ox, y0 = s.pos[1] - oy
    const u = x0 * cs - y0 * sn, v = (x0 * sn + y0 * cs) * schiaccia
    const X = CX + u * k, Y = CY + v * k
    if (X < -40 || Y < -40 || X > W + 40 || Y > H + 40) continue
    const morta = /nana bianca|neutroni|buco/.test(s.stato)
    const r = Math.max(0.7, M * 0.0022 * Math.pow(Math.max(0.08, s.massa), 0.35) * Math.pow(Math.max(0.5, p.scala), 0.35) * (morta ? 0.6 : 1))
    const c = tinta(s)
    g.fillStyle = css(c, (morta ? 0.7 : 1) * espo); g.beginPath(); g.arc(X, Y, r, 0, Math.PI * 2); g.fill()
    // la luce diffusa: ogni stella vale per le tante che le stanno attorno e non si vedono
    gd.fillStyle = css(c, (campo ? 0.05 : 0.16) * espo); gd.beginPath(); gd.arc(X, Y, Math.max(r * 4, M * 0.012 * Math.sqrt(p.scala)), 0, Math.PI * 2); gd.fill()
    n++
  }
  const out = newCanvas(W, H), go = out.getContext('2d')!
  if (p.fondo) { go.fillStyle = p.fondoColore; go.fillRect(0, 0, W, H) }
  go.globalCompositeOperation = p.fondo && lum(hex(p.fondoColore)) > 0.5 ? 'multiply' : 'lighter'
  go.filter = `blur(${Math.max(2, M * 0.018)}px)`; go.drawImage(diff, 0, 0); go.drawImage(diff, 0, 0); go.filter = 'none'
  // il nucleo e il buco nero
  if (!campo) {
    const nucleo = go.createRadialGradient(CX, CY, 0, CX, CY, Math.max(4, R * k * 0.22))
    nucleo.addColorStop(0, css(mix(ink, [255, 245, 225], 0.5), 0.85 * (0.4 + p.bagliore * 0.6))); nucleo.addColorStop(1, css(ink, 0))
    go.fillStyle = nucleo; go.fillRect(0, 0, W, H)
    const getto = (G.sorgenti ?? []).find((x: { tipo: string }) => x.tipo === 'getto') as { angolo: number; potenza: number } | undefined
    if (p.getto && getto) {
      const a = getto.angolo + p.rot, L = R * k * (0.8 + 0.25 * Math.min(4, getto.potenza)), dx = Math.cos(a) * L, dy = Math.sin(a) * L * schiaccia
      const lg = go.createLinearGradient(CX - dx, CY - dy, CX + dx, CY + dy)
      lg.addColorStop(0, css(acc, 0)); lg.addColorStop(0.5, css(acc, 0.9)); lg.addColorStop(1, css(acc, 0))
      go.strokeStyle = lg; go.lineWidth = Math.max(1, M * 0.0025); go.beginPath(); go.moveTo(CX - dx, CY - dy); go.lineTo(CX + dx, CY + dy); go.stroke()
    }
  }
  go.drawImage(bagliore(luci, p.bagliore, M), 0, 0)
  go.globalCompositeOperation = 'source-over'
  return { cv: out, n }
}

/** il sistema: la stella, le orbite vere (semiasse, eccentricità), i pianeti col loro colore; in scala vera o leggibile */
async function sistema(W: number, H: number, p: PCosmo) {
  const C = await importa('cosmo.js'), K = C.cosmo(p.cosmo)
  const gi = Math.abs(Math.round(p.galassia)) % Math.max(1, K.galassie.length)
  const G = C.galassia(p.cosmo, gi), si = Math.abs(Math.round(p.stella)) % Math.max(1, G.stelle.length)
  let S = C.sistema(p.cosmo, gi, si)
  // una stella senza pianeti non fa un sistema: si cerca la vicina che ne ha
  for (let k = 1; k < 40 && !(S.pianeti?.length >= 2); k++) S = C.sistema(p.cosmo, gi, (si + k * 7) % G.stelle.length)
  const P = (S.pianeti ?? []) as { a: number; eccentricita?: number; fase: number; raggioM: number; colore: RGB; tipo: string }[]
  const M = Math.min(W, H), out = newCanvas(W, H), g = out.getContext('2d')!
  if (p.fondo) { g.fillStyle = p.fondoColore; g.fillRect(0, 0, W, H) }
  const ink = hex(p.colore), acc = hex(p.accento)
  const aMax = Math.max(...P.map(x => x.a), 1e-9)
  // la scala leggibile (logaritmica) quando la densità chiesta è alta: i pianeti interni non si schiacciano sulla stella
  const leggibile = p.densita > 0.5, a0 = Math.min(...P.map(x => x.a), aMax)
  const scalaA = (a: number) => leggibile ? (0.12 + 0.88 * Math.log(a / a0 + 1) / Math.log(aMax / a0 + 1)) : a / aMax
  const Rpx = p.scala * M / 2, CX = p.cx * W, CY = p.cy * H, schiaccia = 1 - Math.min(0.92, p.incl)
  const stellaC: RGB = p.colori === 'veri' ? (S.stella?.colore ?? [255, 240, 220]) : acc
  const sole = g.createRadialGradient(CX, CY, 0, CX, CY, Math.max(6, Rpx * 0.12))
  sole.addColorStop(0, css(mix(stellaC, [255, 255, 255], 0.5), 1)); sole.addColorStop(0.35, css(stellaC, 0.8)); sole.addColorStop(1, css(stellaC, 0))
  g.fillStyle = sole; g.fillRect(0, 0, W, H)
  g.save(); g.translate(CX, CY); g.rotate(p.rot); g.scale(1, schiaccia)
  for (const x of P) {
    const a = scalaA(x.a) * Rpx, e = Math.min(0.9, x.eccentricita ?? 0), b = a * Math.sqrt(1 - e * e)
    g.strokeStyle = css(ink, 0.55); g.lineWidth = Math.max(0.8, M * 0.0012) / Math.max(0.3, schiaccia)
    g.beginPath(); g.ellipse(-a * e, 0, a, b, 0, 0, Math.PI * 2); g.stroke()
  }
  g.restore()
  for (const x of P) {
    const a = scalaA(x.a) * Rpx, e = Math.min(0.9, x.eccentricita ?? 0), b = a * Math.sqrt(1 - e * e)
    const u = -a * e + a * Math.cos(x.fase), v = b * Math.sin(x.fase) * schiaccia
    const X = CX + u * Math.cos(p.rot) - v * Math.sin(p.rot), Y = CY + u * Math.sin(p.rot) + v * Math.cos(p.rot)
    const r = Math.max(2, M * 0.006 * Math.pow(x.raggioM / 6.4e6, 0.45) * Math.sqrt(p.scala))
    const c: RGB = p.colori === 'veri' ? x.colore : p.colori === 'uno' ? ink : x.tipo === 'gassoso' ? acc : ink
    const gr = g.createRadialGradient(X - r * 0.35, Y - r * 0.35, r * 0.1, X, Y, r)
    gr.addColorStop(0, css(mix(c, [255, 255, 255], 0.35))); gr.addColorStop(1, css(mix(c, [0, 0, 0], 0.45)))
    g.fillStyle = gr; g.beginPath(); g.arc(X, Y, r, 0, Math.PI * 2); g.fill()
  }
  return { cv: p.bagliore > 0.3 ? bagliore(out, p.bagliore * 0.5, M) : out, n: P.length }
}

export async function riprendiCosmo(W: number, H: number, p: PCosmo): Promise<{ cv: HTMLCanvasElement; n: number }> {
  if (p.ripresa === 'ragnatela') return { cv: await ragnatela(W, H, p), n: 1 }
  if (p.ripresa === 'rete') return { cv: await rete(W, H, p), n: 1 }
  if (p.ripresa === 'sistema') return sistema(W, H, p)
  return galassia(W, H, p, p.ripresa === 'stelle')
}

/** una proposta qualunque (per chi non ha un progetto): ma sempre una ripresa intera, non un mucchio */
export function proponiCosmo(c: ToolCtx, s?: Sheet): PCosmo {
  const r = c.r, ripresa = RIPRESE[Math.floor(r() * RIPRESE.length)]
  return {
    ripresa, cosmo: 1 + Math.floor(r() * 40), galassia: Math.floor(r() * 60), stella: Math.floor(r() * 2500),
    cx: 0.5, cy: 0.45, scala: ripresa === 'stelle' ? 4 + r() * 6 : ripresa === 'rete' ? 1 + r() * 3 : 0.8 + r() * 0.6,
    incl: r() * 0.7, rot: r() * Math.PI * 2, colori: (['veri', 'tono', 'uno'] as Colori[])[Math.floor(r() * 3)], bagliore: 0.3 + r() * 0.6,
    densita: 0.5 + r() * 0.5, fondo: !(s?.layers.length), getto: r() < 0.5, px: r(), py: r(),
    colore: c.tone.ink, accento: c.tone.acc, fondoColore: c.tone.dark ? c.tone.bg : '#07080c', alpha: 1, blend: 'source-over',
  }
}

export const cosmoTool: Tool = {
  id: 'cosmo', label: 'Cosmo: la rete, una galassia, un campo di stelle, un sistema', nature: 'luce',
  pushes: { punti: 0.4, luminosita: -0.2, complessita: 0.2 },
  available: () => typeof window !== 'undefined',
  propose: (s, c) => proponiCosmo(c, s) as unknown as Record<string, unknown>,
  apply: async (s: Sheet, q, c) => {
    const p = { ...proponiCosmo(c, s), ...(q as Partial<PCosmo>) } as PCosmo
    const { cv } = await riprendiCosmo(Math.round(s.W), Math.round(s.H), p)
    const lay = { ...fullLayer(s, `k${Date.now().toString(36)}`, 'cosmo', cv, p.blend, p.alpha), genera: { tool: 'cosmo', p: q as Record<string, unknown> } }
    const TXT = /testo|tipografia|etichette|firma|piastra/
    const i = s.layers.findIndex(l => TXT.test(l.kind))
    return { ...s, layers: i < 0 ? [...s.layers, lay] : [...s.layers.slice(0, i), lay, ...s.layers.slice(i)] }
  },
}
