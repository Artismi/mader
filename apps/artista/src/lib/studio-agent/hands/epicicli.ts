/**
 * Gli epicicli: disegnare qualunque cosa con una catena di cerchi che ruotano. Un contorno chiuso, preso come numeri complessi
 * z(t), si scompone con la trasformata discreta di Fourier in cerchi: ognuno ha un raggio, una fase e una velocità (k giri
 * mentre il disegno ne fa uno), e il centro di ognuno sta sul bordo del precedente. La punta dell'ultimo ricalca la forma.
 * Il numero di cerchi è il grado di complessità: pochi (5–15) danno una forma morbida, una sagoma, quasi un simbolo; tanti
 * (30–80) una cosa riconoscibile; oltre 150 un ricalco quasi fedele. Chi disegna sceglie quanti, e se far vedere la macchina
 * (i cerchi, i bracci) o solo il segno che lascia.
 *
 * Il contorno viene da un disegno immaginato (i doodle: Quick, Draw! Dataset — Google, CC BY 4.0, via disegno.ts) oppure da
 * un'immagine di riferimento qualsiasi (la sagoma più grande, seguita lungo il bordo).
 */
import type { Tool, Params } from './tools'
import { withLayer, fullLayer, newCanvas, type Blend } from './sheet'
import { caricaCose, immagina, type PezzoImmaginato } from './disegno'

type Pt = [number, number]
export type Termine = { k: number; re: number; im: number; r: number; fase: number }

/** cuce i tratti in un solo percorso chiuso: ogni tratto attaccato al più vicino, nel verso che serve */
export function cuci(pz: PezzoImmaginato[]): Pt[] {
  const rest = pz.map(p => p.pts.slice()).filter(p => p.length > 1)
  if (!rest.length) return []
  const out: Pt[] = rest.shift()!
  while (rest.length) {
    const fine = out[out.length - 1]
    let best = 0, rov = false, d0 = Infinity
    rest.forEach((p, i) => { const a = Math.hypot(p[0][0] - fine[0], p[0][1] - fine[1]), b = Math.hypot(p[p.length - 1][0] - fine[0], p[p.length - 1][1] - fine[1]); if (a < d0) { d0 = a; best = i; rov = false } if (b < d0) { d0 = b; best = i; rov = true } })
    const p = rest.splice(best, 1)[0]; out.push(...(rov ? p.reverse() : p))
  }
  return out
}
/** ricampiona un percorso in M punti a distanza uguale (chiudendolo) */
export function ricampiona(p: Pt[], M: number): Pt[] {
  const q = [...p, p[0]], L: number[] = [0]
  for (let i = 1; i < q.length; i++) L.push(L[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]))
  const tot = L[L.length - 1] || 1, out: Pt[] = []
  let j = 1
  for (let n = 0; n < M; n++) { const s = (n / M) * tot; while (j < L.length - 1 && L[j] < s) j++; const f = (s - L[j - 1]) / ((L[j] - L[j - 1]) || 1); out.push([q[j - 1][0] + (q[j][0] - q[j - 1][0]) * f, q[j - 1][1] + (q[j][1] - q[j - 1][1]) * f]) }
  return out
}
/** la trasformata: i cerchi da -N a N, ordinati dal più grande */
export function fourier(z: Pt[], N: number): Termine[] {
  const M = z.length, out: Termine[] = []
  for (let k = -N; k <= N; k++) {
    let re = 0, im = 0
    for (let n = 0; n < M; n++) { const a = -2 * Math.PI * k * n / M, c = Math.cos(a), s = Math.sin(a); re += z[n][0] * c - z[n][1] * s; im += z[n][0] * s + z[n][1] * c }
    re /= M; im /= M; out.push({ k, re, im, r: Math.hypot(re, im), fase: Math.atan2(im, re) })
  }
  return out.sort((a, b) => (a.k === 0 ? -1 : b.k === 0 ? 1 : b.r - a.r))
}
/** dove sono i centri della catena al tempo t (0..1): l'ultimo punto è la punta che disegna */
export function catena(T: Termine[], t: number): Pt[] {
  let x = 0, y = 0; const out: Pt[] = [[0, 0]]
  for (const c of T) { const a = c.fase + 2 * Math.PI * c.k * t; x += c.r * Math.cos(a); y += c.r * Math.sin(a); out.push([x, y]) }
  return out
}
export const traccia = (T: Termine[], passi = 600): Pt[] => Array.from({ length: passi + 1 }, (_, i) => { const c = catena(T, i / passi); return c[c.length - 1] })

/** il contorno della sagoma più grande di un'immagine (dove c'è inchiostro o colore), seguito lungo il bordo */
export function contornoDaImmagine(src: HTMLCanvasElement, soglia = 0.5, N = 160): Pt[] {
  const g = newCanvas(N, N), x = g.getContext('2d', { willReadFrequently: true })!; x.drawImage(src, 0, 0, N, N)
  const d = x.getImageData(0, 0, N, N).data, pieno = new Uint8Array(N * N)
  // l'inchiostro: scuro su chiaro o opaco su trasparente, quello che c'è meno
  let scuri = 0; for (let i = 0; i < N * N; i++) { const a = d[i * 4 + 3] / 255, l = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 765; if (a > 0.5 && l < soglia) scuri++ }
  const usaAlfa = [...Array(N * N).keys()].some(i => d[i * 4 + 3] < 128)
  for (let i = 0; i < N * N; i++) { const a = d[i * 4 + 3] / 255, l = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 765; pieno[i] = usaAlfa ? +(a > 0.5) : scuri < N * N / 2 ? +(l < soglia) : +(l >= soglia) }
  // la macchia più grande
  const eti = new Int32Array(N * N).fill(-1); let migliore = -1, area = 0
  for (let i = 0; i < N * N; i++) if (pieno[i] && eti[i] < 0) { let n = 0; const st = [i]; eti[i] = i; while (st.length) { const j = st.pop()!; n++; const jx = j % N, jy = (j / N) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = jx + dx, ny = jy + dy, k = ny * N + nx; if (nx >= 0 && ny >= 0 && nx < N && ny < N && pieno[k] && eti[k] < 0) { eti[k] = i; st.push(k) } } } if (n > area) { area = n; migliore = i } }
  if (migliore < 0) return []
  const dentro = (px: number, py: number) => px >= 0 && py >= 0 && px < N && py < N && eti[py * N + px] === migliore
  // il bordo, seguito col vicinato di Moore
  const s0 = migliore, sx = s0 % N, sy = (s0 / N) | 0, V: Pt[] = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]
  const out: Pt[] = [[sx / N, sy / N]]; let cx = sx, cy = sy, dir = 6
  for (let passi = 0; passi < N * N; passi++) {
    let trovato = false
    for (let q = 0; q < 8; q++) { const di = (dir + 6 + q) % 8, nx = cx + V[di][0], ny = cy + V[di][1]; if (dentro(nx, ny)) { cx = nx; cy = ny; dir = di; trovato = true; break } }
    if (!trovato || (cx === sx && cy === sy)) break
    out.push([cx / N, cy / N])
  }
  return out
}

/** disegna: il segno lasciato dalla punta e, se si vuole, la macchina (i cerchi e i bracci a un istante) */
export function disegnaEpicicli(T: Termine[], S: number, colore: string, o: { macchina?: boolean; t?: number; spessore?: number; accento?: string; ruota?: number } = {}): HTMLCanvasElement {
  const cv = newCanvas(S, S), g = cv.getContext('2d')!, pts = traccia(T, 900)
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), w = Math.max(...xs) - Math.min(...xs) || 1, h = Math.max(...ys) - Math.min(...ys) || 1
  const sc = S * 0.78 / Math.max(w, h), cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2
  const ru = o.ruota ?? 0, P = (p: Pt): Pt => { const x = (p[0] - cx) * sc, y = (p[1] - cy) * sc; return [S / 2 + x * Math.cos(ru) - y * Math.sin(ru), S / 2 + x * Math.sin(ru) + y * Math.cos(ru)] }
  g.lineCap = 'round'; g.lineJoin = 'round'
  if (o.macchina) {
    const c = catena(T, o.t ?? 0.37); g.strokeStyle = o.accento ?? colore; g.globalAlpha = 0.35; g.lineWidth = Math.max(1, S * 0.0025)
    // il primo termine (k = 0) è il centro, non un cerchio: la macchina parte da lì
    for (let i = 2; i < c.length && i < 121; i++) { const [x0, y0] = P(c[i - 1]); g.beginPath(); g.arc(x0, y0, T[i - 1].r * sc, 0, Math.PI * 2); g.stroke() }
    g.globalAlpha = 0.6; g.beginPath(); c.slice(1, 121).forEach((p, i) => { const [x, y] = P(p); if (i) g.lineTo(x, y); else g.moveTo(x, y) }); g.stroke(); g.globalAlpha = 1
  }
  g.strokeStyle = colore; g.lineWidth = S * (o.spessore ?? 0.006); g.beginPath()
  pts.forEach((p, i) => { const [x, y] = P(p); if (i) g.lineTo(x, y); else g.moveTo(x, y) }); g.stroke()
  return cv
}

/** dal disegno immaginato di una cosa ai suoi cerchi */
export async function epicicliDi(cosa: string, N: number, r: () => number, creativita = 0.4): Promise<Termine[] | null> {
  const C = await caricaCose(), c = C[cosa]; if (!c) return null
  const p = cuci(immagina(c, r, creativita)); if (p.length < 4) return null
  return fourier(ricampiona(p, 256), N)
}

/** lo strumento: una cosa disegnata con N cerchi; chi cerca semplicità ne usa pochi, chi cerca il dettaglio tanti */
export const epicicli: Tool = {
  id: 'epicicli', label: 'cerchi che ruotano (Fourier)', nature: 'struttura',
  pushes: { complessita: 0.15, elementi: 0.1, bordi: 0.1 },
  available: () => true,
  propose: (s, c) => {
    const comp = (c.intention.targets as unknown as Record<string, number>).complessita ?? 0.5
    const N = Math.max(3, Math.round(3 + Math.pow(c.r(), 1.4) * 60 * (0.4 + comp)))
    return { N, macchina: c.r() < 0.45, t: c.r(), ruota: (c.r() - 0.5) * 0.6, seme: c.r(), cosa: c.intention.word, blend: ['source-over', 'multiply', 'screen'][Math.floor(c.r() * 3)], alpha: 0.6 + c.r() * 0.4 }
  },
  apply: async (s, p: Params, c) => {
    const C = await caricaCose(), nomi = Object.keys(C); if (!nomi.length) return s
    const cosa = C[p.cosa as string] ? p.cosa as string : nomi[Math.floor((p.seme as number) * nomi.length)]
    const T = await epicicliDi(cosa, p.N as number, c.r); if (!T) return s
    const S = Math.min(s.W, s.H), img = disegnaEpicicli(T, S, c.tone.ink, { macchina: p.macchina as boolean, t: p.t as number, accento: c.tone.acc, ruota: p.ruota as number })
    const big = newCanvas(s.W, s.H); big.getContext('2d')!.drawImage(img, (s.W - S) / 2, (s.H - S) / 2)
    return withLayer(s, fullLayer(s, `ep${Date.now().toString(36)}${Math.floor(c.r() * 1e4)}`, 'epicicli', big, p.blend as Blend, p.alpha as number))
  },
}
