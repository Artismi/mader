/**
 * La superficie in tre dimensioni. Da una sagoma si «gonfia» una superficie (più alta al centro, che scende verso il bordo:
 * l'altezza come la radice della distanza dal bordo, come un palloncino), poi le normali: dove guarda ogni punto. Da lì la
 * luce e la curvatura. Un disegno messo sulla superficie la segue: a ogni riga si misura dove la cosa comincia e finisce, e il
 * disegno si avvolge come su un cilindro (verso i bordi si comprime e scappa dietro), prende la luce della superficie e sparisce
 * oltre il bordo. Non è incollato: è dipinto sopra la cosa.
 */
export type Rilievo = { H: Float32Array; nx: Float32Array; ny: Float32Array; nz: Float32Array; N: number }

/** gonfiare una sagoma (N×N): altezza e normali */
export function gonfia(M: Uint8Array, N: number): Rilievo {
  const D = new Float32Array(N * N); for (let i = 0; i < N * N; i++) D[i] = M[i] ? 1e9 : 0
  const v = (x: number, y: number) => x < 0 || y < 0 || x >= N || y >= N ? 0 : D[y * N + x]
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (D[i]) D[i] = Math.min(D[i], v(x - 1, y) + 1, v(x, y - 1) + 1, v(x - 1, y - 1) + 1.41, v(x + 1, y - 1) + 1.41) }
  for (let y = N - 1; y >= 0; y--) for (let x = N - 1; x >= 0; x--) { const i = y * N + x; if (D[i]) D[i] = Math.min(D[i], v(x + 1, y) + 1, v(x, y + 1) + 1, v(x + 1, y + 1) + 1.41, v(x - 1, y + 1) + 1.41) }
  const mx = Math.max(...D) || 1, H = new Float32Array(N * N); for (let i = 0; i < N * N; i++) H[i] = Math.sqrt(D[i] / mx) * mx * 0.9
  const nx = new Float32Array(N * N), ny = new Float32Array(N * N), nz = new Float32Array(N * N)
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; if (!M[i]) continue; const dx = (H[i + 1] - H[i - 1]) / 2, dy = (H[i + N] - H[i - N]) / 2, l = Math.hypot(dx, dy, 1); nx[i] = -dx / l; ny[i] = -dy / l; nz[i] = 1 / l }
  return { H, nx, ny, nz, N }
}

/** la luce sulla superficie (per vedere che l'ha capita: un rilievo in grigio) */
export function luceDi(R: Rilievo, M: Uint8Array, S: number, luce: [number, number, number] = [-0.5, -0.6, 0.62]): HTMLCanvasElement {
  const N = R.N, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d')!, d = g.createImageData(N, N)
  for (let i = 0; i < N * N; i++) { if (!M[i]) continue; const l = Math.max(0, R.nx[i] * luce[0] + R.ny[i] * luce[1] + R.nz[i] * luce[2]), v = Math.round(40 + 215 * l); d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255 }
  g.putImageData(d, 0, 0); const out = document.createElement('canvas'); out.width = out.height = S; out.getContext('2d')!.drawImage(cv, 0, 0, S, S); return out
}

/** avvolgere un disegno sulla superficie: `fascia` dice tra quali altezze (0..1 della sagoma) sta il disegno, `giro` quanto è ruotato */
export function avvolgi(dest: CanvasRenderingContext2D, M: Uint8Array, N: number, R: Rilievo, disegno: HTMLCanvasElement, o: { S: number; fascia: [number, number]; giro?: number; luce?: [number, number, number]; giri?: number }) {
  const S = o.S, k = S / N, src = disegno.getContext('2d')!.getImageData(0, 0, disegno.width, disegno.height).data, Wd = disegno.width, Hd = disegno.height
  let top = N, bot = 0; for (let i = 0; i < N * N; i++) if (M[i]) { const y = (i / N) | 0; if (y < top) top = y; if (y > bot) bot = y }
  const y0 = top + (bot - top) * o.fascia[0], y1 = top + (bot - top) * o.fascia[1], luce = o.luce ?? [-0.5, -0.6, 0.62], giri = o.giri ?? 1
  const out = dest.getImageData(0, 0, S, S)
  for (let Y = 0; Y < S; Y++) { const y = Y / k; if (y < y0 || y > y1) continue; const yy = Math.floor(y)
    // la riga della cosa: dove comincia e dove finisce (il cilindro di questa altezza)
    let l = -1, r = -1; for (let x = 0; x < N; x++) if (M[yy * N + x]) { if (l < 0) l = x; r = x } if (l < 0) continue
    const c = (l + r + 1) / 2, hw = (r - l + 1) / 2, v = (y - y0) / (y1 - y0)
    for (let X = Math.round(l * k); X < Math.round((r + 1) * k); X++) { const t = (X / k - c) / hw; if (Math.abs(t) >= 1) continue
      // sulla superficie: l'angolo attorno all'asse (si comprime ai bordi), più il giro
      const u = ((Math.asin(t) / Math.PI + 0.5) * 0.5 / giri + (o.giro ?? 0)) % 1, sx = Math.floor(((u + 1) % 1) * Wd), sy = Math.floor(v * (Hd - 1)), si = (sy * Wd + sx) * 4
      const a = src[si + 3] / 255; if (a < 0.05) continue
      const i = Math.floor(yy) * N + Math.min(N - 1, Math.max(0, Math.floor(X / k))), lam = Math.max(0.15, R.nx[i] * luce[0] + R.ny[i] * luce[1] + R.nz[i] * luce[2]), bordo = Math.sqrt(1 - t * t)
      const o4 = (Y * S + X) * 4, f = a * Math.min(1, bordo * 1.6)
      for (let q = 0; q < 3; q++) out.data[o4 + q] = out.data[o4 + q] * (1 - f) + src[si + q] * Math.min(1.25, 0.35 + lam) * f }
  }
  dest.putImageData(out, 0, 0)
}

/** quanto è lunga la circonferenza della fascia rispetto alla sua altezza: per fare un fregio che non si stira */
export function proporzioneFascia(M: Uint8Array, N: number, fascia: [number, number]): number {
  let top = N, bot = 0; for (let i = 0; i < N * N; i++) if (M[i]) { const y = (i / N) | 0; if (y < top) top = y; if (y > bot) bot = y }
  const y0 = Math.round(top + (bot - top) * fascia[0]), y1 = Math.round(top + (bot - top) * fascia[1]); let s = 0, n = 0
  for (let y = y0; y <= y1; y++) { let l = -1, r = -1; for (let x = 0; x < N; x++) if (M[y * N + x]) { if (l < 0) l = x; r = x } if (l >= 0) { s += (r - l + 1) / 2; n++ } }
  return n ? (2 * Math.PI * s / n) / Math.max(1, y1 - y0) : 3
}

/** togliere quello che c'era su una fascia della cosa (il decoro vecchio): la si ridipinge col colore della cosa sfocato
 *  (la luce resta, il disegno sparisce), sfocando solo dentro la sagoma, e si chiude la fascia con due righe incise.
 *  Restituisce il colore medio della fascia (serve per scegliere i colori di quello che ci va sopra). */
export function pulisciFascia(dest: CanvasRenderingContext2D, M: Uint8Array, N: number, S: number, fascia: [number, number], o: { righe?: boolean } = {}): [number, number, number] {
  const k = S / N, img = dest.getImageData(0, 0, S, S), d = img.data
  let top = N, bot = 0; for (let i = 0; i < N * N; i++) if (M[i]) { const y = (i / N) | 0; if (y < top) top = y; if (y > bot) bot = y }
  const Y0 = (top + (bot - top) * fascia[0]) * k, Y1 = (top + (bot - top) * fascia[1]) * k, dentro = (X: number, Y: number) => M[Math.min(N - 1, Math.floor(Y / k)) * N + Math.min(N - 1, Math.floor(X / k))]
  // sfocatura normalizzata (solo i pixel della cosa contano), su una banda un po' più alta della fascia
  const r = Math.max(3, Math.round(S / 28)), ya = Math.max(0, Math.floor(Y0 - r)), yb = Math.min(S, Math.ceil(Y1 + r)), H = yb - ya
  const acc = new Float32Array(S * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < S; x++) { const m = dentro(x, y + ya) ? 1 : 0, i = ((y + ya) * S + x) * 4, j = (y * S + x) * 4; acc[j] = d[i] * m; acc[j + 1] = d[i + 1] * m; acc[j + 2] = d[i + 2] * m; acc[j + 3] = m }
  const pass = (A: Float32Array, oriz: boolean) => { const B = new Float32Array(A.length); for (let y = 0; y < H; y++) for (let x = 0; x < S; x++) { const s = [0, 0, 0, 0]; for (let t = -r; t <= r; t++) { const X = oriz ? x + t : x, Yy = oriz ? y : y + t; if (X < 0 || X >= S || Yy < 0 || Yy >= H) continue; const j = (Yy * S + X) * 4; for (let q = 0; q < 4; q++) s[q] += A[j + q] } const j = (y * S + x) * 4; for (let q = 0; q < 4; q++) B[j + q] = s[q] } return B }
  let B = pass(pass(acc, true), false); B = pass(pass(B.map(v => v / (2 * r + 1) ** 2), true), false)
  const media = [0, 0, 0]; let n = 0
  for (let Y = Math.ceil(Y0); Y < Y1; Y++) for (let X = 0; X < S; X++) { if (!dentro(X, Y)) continue; const j = ((Y - ya) * S + X) * 4, w = B[j + 3] || 1, i = (Y * S + X) * 4
    // ai bordi della fascia si sfuma (così non si vede la toppa)
    const f = Math.min(1, (Y - Y0) / 3, (Y1 - Y) / 3)
    for (let q = 0; q < 3; q++) { const v = B[j + q] / w; d[i + q] = d[i + q] * (1 - f) + v * f; media[q] += v } n++ }
  dest.putImageData(img, 0, 0)
  const m = media.map(v => v / Math.max(1, n)) as [number, number, number]
  if (o.righe !== false) { dest.strokeStyle = `rgb(${m.map(v => Math.round(v * 0.6)).join(',')})`; dest.lineWidth = Math.max(1, S / 260)
    for (const Y of [Y0 + 2, Y1 - 2]) { let l = -1, rr = -1; for (let X = 0; X < S; X++) if (dentro(X, Y)) { if (l < 0) l = X; rr = X } if (l < 0) continue
      // la riga gira attorno al vaso: vista un po' dall'alto è un arco
      const c = (l + rr) / 2, hw = (rr - l) / 2; dest.beginPath(); for (let X = l + 1; X < rr; X++) { const t = (X - c) / hw, yy = Y + Math.sqrt(Math.max(0, 1 - t * t)) * hw * 0.06; X === l + 1 ? dest.moveTo(X, yy) : dest.lineTo(X, yy) } dest.stroke() } }
  return m
}
