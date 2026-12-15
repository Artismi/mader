// La stampa: un'immagine non entra in un modello grafico così com'è uscita dal generatore. Ogni stile del libro la stampa
// a modo suo, con i colori della tavola: la bicromia (la luce letta su inchiostro, accento e carta), la sovrastampa (due
// lastre, inchiostro e accento, che si moltiplicano e non sono mai perfettamente a registro, con la loro grana), il retino
// (punti che crescono col buio, due colori a angoli diversi), la carta (la tinta che si abbassa e la fibra che si vede).
// La stampa la sceglie la serie (una per tutte le tavole: è la sua materia), lo stile la propone.
import { newCanvas } from './sheet'

export type Stampa = 'bicromia' | 'sovrastampa' | 'retino' | 'carta' | 'nessuna'
const PER_STILE: Record<string, Stampa[]> = {
  svizzero: ['bicromia', 'retino', 'bicromia'], minimal: ['bicromia', 'carta'], editoriale: ['bicromia', 'carta', 'retino'],
  bauhaus: ['retino', 'bicromia', 'sovrastampa'], poster: ['sovrastampa', 'retino'], brutalista: ['retino', 'bicromia'],
  riso: ['sovrastampa', 'retino', 'sovrastampa'], retro: ['sovrastampa', 'carta', 'retino'], tech: ['retino', 'bicromia'],
  neon: ['bicromia', 'nessuna'], cromo: ['bicromia', 'nessuna'], organico: ['carta', 'bicromia', 'sovrastampa'], morbido: ['carta', 'bicromia'],
  galleria: ['carta', 'bicromia', 'retino', 'sovrastampa'], lusso: ['bicromia', 'carta'],
}
export const stampaPer = (stile: string, r: () => number): Stampa => { const l = PER_STILE[stile] ?? ['bicromia', 'carta', 'retino', 'sovrastampa']; return l[Math.floor(r() * l.length)] }

const rgb = (h: string): [number, number, number] => { const m = h.replace('#', ''); return m.length >= 6 ? [0, 2, 4].map(i => parseInt(m.slice(i, i + 2), 16)) as [number, number, number] : [128, 128, 128] }
const lumH = (c: [number, number, number]) => (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255

/** il rumore della carta: deterministico, a due scale (la fibra e le nuvole dell'inchiostro) */
function grana(W: number, H: number, seme: number): Float32Array {
  const g = new Float32Array(W * H), cw = 24, nx = Math.ceil(W / cw) + 2, ny = Math.ceil(H / cw) + 2, nub = new Float32Array(nx * ny)
  let s = (seme * 2654435761) >>> 0; const rnd = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 10000) / 10000 }
  for (let i = 0; i < nub.length; i++) nub[i] = rnd()
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const fx = x / cw, fy = y / cw, ix = fx | 0, iy = fy | 0, tx = fx - ix, ty = fy - iy
    const a = nub[iy * nx + ix], b = nub[iy * nx + ix + 1], c = nub[(iy + 1) * nx + ix], d = nub[(iy + 1) * nx + ix + 1]
    g[y * W + x] = (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty - 0.5 + (rnd() - 0.5) * 0.9
  }
  return g
}

/** stampa l'immagine coi colori della tavola */
export function stampa(src: HTMLCanvasElement, modo: Stampa, col: { bg: string; ink: string; accent: string }, seme = 1): HTMLCanvasElement {
  if (modo === 'nessuna') return src
  const W = src.width, H = src.height, g0 = src.getContext('2d', { willReadFrequently: true })!, d = g0.getImageData(0, 0, W, H).data
  const out = newCanvas(W, H), go = out.getContext('2d', { willReadFrequently: true })!
  const BG = rgb(col.bg), INK = rgb(col.ink), ACC = rgb(col.accent), scura = lumH(BG) < 0.4
  const L = new Float32Array(W * H), SAT = new Float32Array(W * H)
  for (let i = 0; i < W * H; i++) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b); L[i] = (r * 0.3 + g * 0.59 + b * 0.11) / 255; SAT[i] = mx ? (mx - mn) / mx : 0 }
  // i livelli: la luce si stende fra il 2% più scuro e il 2% più chiaro (un'immagine chiara stampata così com'è esce slavata)
  { const h = new Uint32Array(256); for (let i = 0; i < W * H; i++) h[Math.min(255, (L[i] * 255) | 0)]++
    let a = 0, lo = 0, hi = 255; for (let k = 0; k < 256; k++) { a += h[k]; if (a > W * H * 0.02) { lo = k; break } }
    a = 0; for (let k = 255; k >= 0; k--) { a += h[k]; if (a > W * H * 0.02) { hi = k; break } }
    if (hi - lo > 8 && hi - lo < 235) { const l0 = lo / 255, k = 255 / (hi - lo); for (let i = 0; i < W * H; i++) L[i] = Math.max(0, Math.min(1, (L[i] - l0) * k)) } }
  // su carta scura la luce è l'inchiostro: si legge al contrario
  const dens = (i: number) => scura ? L[i] : 1 - L[i]
  if (modo === 'retino') {
    go.fillStyle = col.bg; go.fillRect(0, 0, W, H)
    const cella = Math.max(5, Math.round(Math.min(W, H) / 95))
    const lastra = (ang: number, colore: string, peso: (i: number) => number, dx = 0, dy = 0) => {
      go.fillStyle = colore; const c = Math.cos(ang), s = Math.sin(ang), R = Math.hypot(W, H)
      for (let v = -R; v < R; v += cella) for (let u = -R; u < R; u += cella) {
        const x = W / 2 + u * c - v * s + dx, y = H / 2 + u * s + v * c + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue
        const p = peso((y | 0) * W + (x | 0)); if (p < 0.04) continue
        go.beginPath(); go.arc(x, y, cella * 0.56 * Math.sqrt(Math.min(1, p)), 0, Math.PI * 2); go.fill()
      }
    }
    go.globalCompositeOperation = scura ? 'screen' : 'multiply'
    lastra(0.26, col.accent, i => SAT[i] * 0.9 * (0.4 + 0.6 * dens(i)), cella * 0.25, -cella * 0.2)
    lastra(0.79, col.ink, i => Math.pow(dens(i), 1.15))
    go.globalCompositeOperation = 'source-over'
    return out
  }
  const o = go.createImageData(W, H), od = o.data, gr = grana(W, H, seme)
  if (modo === 'bicromia') {
    // tre fermate ordinate per luce: il più scuro, l'accento, il più chiaro (inchiostro e carta, quale sia quale)
    const ferm = [INK, ACC, BG].sort((a, b) => lumH(a) - lumH(b))
    for (let i = 0; i < W * H; i++) { const l = Math.max(0, Math.min(1, L[i] + gr[i] * 0.03)), p = l * 2, a = Math.min(1, p | 0), f = p - a, c0 = ferm[a], c1 = ferm[a + 1]
      for (let q = 0; q < 3; q++) od[i * 4 + q] = c0[q] + (c1[q] - c0[q]) * f; od[i * 4 + 3] = 255 }
  } else if (modo === 'sovrastampa') {
    // due lastre: l'inchiostro porta il buio, l'accento il colore; la seconda è fuori registro e ha la sua grana
    const ox = Math.round(Math.min(W, H) * 0.006), oy = -Math.round(Math.min(W, H) * 0.004)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, j = Math.min(H - 1, Math.max(0, y - oy)) * W + Math.min(W - 1, Math.max(0, x - ox))
      const d1 = Math.max(0, Math.min(1, Math.pow(dens(i), 1.2) * 0.92 + gr[i] * 0.12)), d2 = Math.max(0, Math.min(1, (SAT[j] * 0.75 + dens(j) * 0.35) * 0.85 + gr[j] * 0.16))
      for (let q = 0; q < 3; q++) { const b = BG[q] / 255, k1 = INK[q] / 255, k2 = ACC[q] / 255
        const v = scura ? 1 - (1 - b) * (1 - d1 * k1) * (1 - d2 * k2) : b * (1 - d1 * (1 - k1)) * (1 - d2 * (1 - k2)); od[i * 4 + q] = v * 255 }
      od[i * 4 + 3] = 255 }
  } else { // carta: la tinta si abbassa, i chiari diventano la carta, la fibra si vede
    for (let i = 0; i < W * H; i++) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], l = L[i] * 255, chiaro = Math.max(0, (L[i] - 0.7) / 0.3)
      for (let q = 0; q < 3; q++) { const v0 = [r, g, b][q], v = (v0 * 0.72 + l * 0.28) * (1 - chiaro) + BG[q] * chiaro; od[i * 4 + q] = Math.max(0, Math.min(255, v * (1 + gr[i] * 0.09))) }
      od[i * 4 + 3] = 255 }
  }
  go.putImageData(o, 0, 0); return out
}

/** il riquadro di quello che c'è sopra la carta (in pixel), per dare al modello la composizione e non la pagina vuota
 *  intorno. null se l'immagine occupa (quasi) tutta la pagina */
export function riquadroSuCarta(cv: HTMLCanvasElement, carta: string): { x: number; y: number; w: number; h: number } | null {
  const S = 128, t = newCanvas(S, S), g = t.getContext('2d', { willReadFrequently: true })!; g.drawImage(cv, 0, 0, S, S)
  const d = g.getImageData(0, 0, S, S).data, B = rgb(carta)
  let x0 = S, y0 = S, x1 = -1, y1 = -1
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4; if (Math.abs(d[i] - B[0]) + Math.abs(d[i + 1] - B[1]) + Math.abs(d[i + 2] - B[2]) < 40) continue
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
  if (x1 < 0) return null
  const m = 3; x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(S - 1, x1 + m); y1 = Math.min(S - 1, y1 + m)
  if ((x1 - x0 + 1) * (y1 - y0 + 1) > S * S * 0.82) return null
  const kx = cv.width / S, ky = cv.height / S
  return { x: Math.round(x0 * kx), y: Math.round(y0 * ky), w: Math.round((x1 - x0 + 1) * kx), h: Math.round((y1 - y0 + 1) * ky) }
}
