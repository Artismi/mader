// Disegnare a mano, non ritagliare. Dall'immagine si prende solo quello che si è capito: le parti (con la loro direzione),
// il contorno, dove è chiaro e dove è scuro, i segni che contano (occhi, pieghe, strisce). Poi la mano traccia tutto da
// capo, a tratti: prima le linee di costruzione leggere lungo le parti, poi il contorno in pochi tratti (cercato,
// ripassato, con la pressione che cala alle punte), poi i segni interni, poi l'ombra a tratteggio che gira attorno alle
// parti (più fitto e incrociato dove è più scuro), e se vuole una velatura di colore. Nessun pixel del riferimento va
// sul foglio.
import type { Parti } from './parti'
import { tratto as trattoMotorio, type ManoMotoria } from './manoCorpo'
type Pt = [number, number]
export type ManoDisegno = { /** quanto la mano trema */ tremito: number; /** quanto semplifica il contorno (0 fedele, 1 sintetico) */ sintesi: number; /** quanto pesa il segno */ peso: number; /** quanto è fitto il tratteggio (0 rado, 1 fitto) */ fitto: number; /** quante volte cerca la linea prima di fissarla */ ricerca: number; /** quanto si allontana dal vero nelle ombre (0 segue il chiaroscuro, 1 lo inventa) */ invenzione: number; inchiostro: string; carta: string; velature?: string[]; /** il tipo di segno della mano: penna (netto), pennello (si gonfia e si asciuga), carbone (grana larga) */ segno?: 'penna' | 'pennello' | 'carbone'; /** senza foglio sotto (per comporre più figure) */ trasparente?: boolean; /** la mano come corpo (hands/movimento.ts): se c'è, il tratto segue le sue leggi del movimento */ motoria?: ManoMotoria }

const liscia = (P: Pt[], w: number, chiuso = true): Pt[] => { const n = P.length; return P.map((_, i) => { let x = 0, y = 0, c = 0; for (let j = -w; j <= w; j++) { const k = chiuso ? (i + j + n) % n : Math.max(0, Math.min(n - 1, i + j)); x += P[k][0]; y += P[k][1]; c++ } return [x / c, y / c] }) }
function contorno(M: Uint8Array, N: number): Pt[] {
  let s = -1; for (let i = 0; i < N * N; i++) if (M[i]) { s = i; break } if (s < 0) return []
  const at = (x: number, y: number) => x >= 0 && y >= 0 && x < N && y < N && M[y * N + x] === 1, D = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]
  let x = s % N, y = (s / N) | 0, d = 6; const out: Pt[] = [[x, y]], x0 = x, y0 = y
  for (let n = 0; n < N * N; n++) { let k = 0; for (; k < 8; k++) { const dd = (d + 6 + k) % 8; if (at(x + D[dd][0], y + D[dd][1])) { d = dd; break } } if (k === 8) break; x += D[d][0]; y += D[d][1]; if (x === x0 && y === y0) break; out.push([x, y]) }
  return out
}

/** un tratto: una linea con la pressione che sale e cala, appena mossa dalla mano; il segno cambia con lo strumento */
function tratto(g: CanvasRenderingContext2D, P: Pt[], k: number, peso: number, mano: ManoDisegno, r: () => number, alfa = 1) {
  if (P.length < 2) return
  // la mano come corpo: la linea pensata diventa il movimento vero della punta (velocità dalla curvatura, tremore,
  // rumore che cresce con la velocità) e lo spessore segue la pressione di quel movimento
  let pm: number[] | null = null
  if (mano.motoria) { const T = trattoMotorio(mano.motoria, P.map(([x, y]) => [x * k, y * k] as Pt), Math.floor(r() * 1e9)); if (T.length >= 2) { P = T.map(t => [t.x / k, t.y / k] as Pt); const m = mano.motoria.spessore * mano.motoria.pressione; pm = T.map(t => t.w / m) } }
  const n = P.length, mv = mano.motoria ? 0 : 1, ox = (r() - 0.5) * mano.tremito * mv, oy = (r() - 0.5) * mano.tremito * mv, st = mano.segno ?? 'penna'
  // il pennello: più carico all'inizio (una goccia), si gonfia nelle curve lente e si asciuga in fondo
  if (st === 'pennello' && peso > 0.6 && r() < 0.35) { g.globalAlpha = alfa * 0.8; g.beginPath(); g.arc((P[0][0] + ox) * k, (P[0][1] + oy) * k, peso * k * 0.9, 0, 7); g.fillStyle = g.strokeStyle as string; g.fill() }
  for (let i = 1; i < n; i++) { const t = i / (n - 1), pr = Math.sin(Math.PI * Math.min(1, t * 1.15)) ** 0.6, a = P[i - 1], b = P[i], j = mano.tremito * 0.35 * mv
    let w = Math.max(0.3, peso * (0.35 + 0.65 * pr) * (pm ? pm[i] : 1)), al = alfa
    if (st === 'pennello') { const c = i > 1 ? Math.abs(Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.atan2(a[1] - P[i - 2][1], a[0] - P[i - 2][0])) : 0; w *= 1.3 + Math.min(1, c * 3) * 0.8 - t * 0.7; al *= 0.95 - t * 0.35 }
    const x1 = (a[0] + ox + (r() - 0.5) * j) * k, y1 = (a[1] + oy + (r() - 0.5) * j) * k, x2 = (b[0] + ox + (r() - 0.5) * j) * k, y2 = (b[1] + oy + (r() - 0.5) * j) * k
    if (st === 'carbone') { for (let q = 0; q < 3; q++) { g.globalAlpha = al * (0.18 + r() * 0.22); g.lineWidth = Math.max(0.4, w * k * (0.6 + r() * 0.9)); const d = (r() - 0.5) * w * k * 1.2; g.beginPath(); g.moveTo(x1 + d, y1 - d); g.lineTo(x2 + d, y2 - d); g.stroke() } continue }
    g.globalAlpha = Math.max(0.05, al); g.lineWidth = w * k; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke() }
  g.globalAlpha = 1
}

/** disegnare: P le parti capite, tono la luce del riferimento (0 scuro, 1 chiaro) nella stessa griglia, segni i segni interni */
export function disegnaAMano(P: Parti, tono: Float32Array, segni: { pts: Pt[]; w: number[] }[], mano: ManoDisegno, S: number, r: () => number): HTMLCanvasElement {
  const N = P.N, k = S / N, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d')!
  if (!mano.trasparente) { g.fillStyle = mano.carta; g.fillRect(0, 0, S, S) } g.strokeStyle = mano.inchiostro; g.lineCap = 'round'; g.lineJoin = 'round'
  // il tono visto da lontano (masse, non pixel); se la mano inventa, spinto verso una luce sua (dall'alto a sinistra)
  const T = new Float32Array(N * N), rr = 3; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (!P.M[i]) continue; let s = 0, c = 0; for (let dy = -rr; dy <= rr; dy++) for (let dx = -rr; dx <= rr; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < N && Y < N && P.M[Y * N + X]) { s += tono[Y * N + X]; c++ } } T[i] = s / c }
  if (mano.invenzione > 0) for (const p of P.parti) for (let i = 0; i < N * N; i++) if (P.lab[i] === p.id) { const dx = (i % N - p.c[0]) / (p.a || 1), dy = (((i / N) | 0) - p.c[1]) / (p.a || 1), luce = 0.5 + 0.5 * (-dx * 0.6 - dy * 0.8); T[i] = T[i] * (1 - mano.invenzione) + luce * mano.invenzione }
  // le velature: il colore va col tono (lo scuro prende il colore più scuro della tavolozza), a pennellate larghe e leggere
  if (mano.velature?.length) { const V = mano.velature; g.globalAlpha = 0.22
    for (let i = 0; i < N * N; i += 2) { if (!P.M[i] || T[i] > 0.88) continue; const j = Math.min(V.length - 1, Math.floor((1 - T[i]) * V.length)); g.fillStyle = V[V.length - 1 - j]; g.beginPath(); g.arc((i % N) * k, ((i / N) | 0) * k, k * 1.7, 0, 7); g.fill() }
    g.globalAlpha = 1 }
  // 1. costruzione: per ogni parte, l'asse e un ovale leggero
  g.strokeStyle = mano.inchiostro
  for (const p of P.parti) { const c = Math.cos(p.ang), s = Math.sin(p.ang); tratto(g, [[p.c[0] - c * p.a, p.c[1] - s * p.a], [p.c[0] + c * p.a, p.c[1] + s * p.a]], k, mano.peso * 0.25, mano, r, 0.25)
    const ov: Pt[] = []; for (let q = 0; q <= 30; q++) { const t = q / 30 * Math.PI * 2; ov.push([p.c[0] + Math.cos(t) * p.a * c - Math.sin(t) * p.b * s, p.c[1] + Math.cos(t) * p.a * s + Math.sin(t) * p.b * c]) } tratto(g, ov, k, mano.peso * 0.2, mano, r, 0.18) }
  // 2. il contorno: lisciato quanto vuole la sintesi, spezzato in tratti dove piega forte; prima cercato leggero, poi deciso
  const C0 = contorno(P.M, N); if (C0.length > 10) { const C = liscia(C0, Math.round(1 + mano.sintesi * 6)), n = C.length, w = Math.max(3, Math.round(n / 80))
    const piega = C.map((_, i) => { const a = C[(i - w + n) % n], b = C[(i + w) % n], u = [C[i][0] - a[0], C[i][1] - a[1]], v = [b[0] - C[i][0], b[1] - C[i][1]]; return Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1])) })
    const tagli: number[] = []; for (let i = 0; i < n; i++) if (piega[i] > 0.7 - mano.sintesi * 0.3 && (!tagli.length || i - tagli[tagli.length - 1] > w * 2)) tagli.push(i)
    if (!tagli.length) tagli.push(0); tagli.push(tagli[0] + n)
    for (let t = 0; t + 1 < tagli.length; t++) { const pezzo: Pt[] = []; for (let i = tagli[t]; i <= tagli[t + 1]; i++) pezzo.push(C[i % n])
      for (let q = 0; q < mano.ricerca; q++) tratto(g, pezzo.map(([x, y]) => [x + (r() - 0.5) * 1.6, y + (r() - 0.5) * 1.6] as Pt), k, mano.peso * 0.45, mano, r, 0.35)
      tratto(g, pezzo, k, mano.peso * (1.1 + r() * 0.5), mano, r) } }
  // 3. i segni interni che contano: i lunghi (la sintesi taglia i corti), lisciati e ritracciati
  const minimo = 4 + mano.sintesi * 14
  for (const s of segni) { if (s.pts.length < minimo) continue; const L = liscia(s.pts, 2, false); tratto(g, L, k, mano.peso * Math.min(1.2, 0.5 + s.w.reduce((a, b) => a + b, 0) / s.w.length * 0.4), mano, r, 0.9) }
  // 4. l'ombra a tratteggio: per ogni parte, linee di traverso alla parte; più scuro → più fitto, poi strati incrociati
  const passo = Math.max(1.6, 4.2 - mano.fitto * 2.6)
  for (const p of P.parti) for (const [soglia, dAng] of [[0.62, Math.PI / 2], [0.42, Math.PI / 2 + 0.9], [0.25, Math.PI / 2 - 0.9]] as [number, number][]) {
    const a = p.ang + dAng + (r() - 0.5) * 0.15, c = Math.cos(a), s = Math.sin(a), R = Math.max(p.a, p.b) * 2.4
    for (let o = -R; o <= R; o += passo) { let cur: Pt[] = []
      const chiudi = () => { if (cur.length > 2) tratto(g, cur, k, mano.peso * 0.45, mano, r, 0.85); cur = [] }
      for (let u = -R; u <= R; u += 0.8) { const x = p.c[0] + c * u - s * o, y = p.c[1] + s * u + c * o, X = Math.round(x), Y = Math.round(y)
        const ok = X >= 0 && Y >= 0 && X < N && Y < N && P.lab[Y * N + X] === p.id && T[Y * N + X] < soglia + (r() - 0.5) * 0.06
        if (ok) cur.push([x, y]); else chiudi() }
      chiudi() } }
  return cv
}
