// Il volume dalla luce. In una foto il chiaro e lo scuro dicono da che parte guarda la superficie: dove guarda la luce è
// chiara, dove le volta le spalle è scura. Prima si capisce da dove viene la luce, guardando il bordo della sagoma (lì la
// superficie gira di fianco, e si sa da che parte guarda: fuori dal bordo). Poi, lungo la direzione della luce, ogni
// passo più chiaro del solito vuol dire che la superficie sale verso la luce, più scuro che scende: sommando i passi si
// ha il rilievo (il metodo lineare di Pentland). Le forme grandi si prendono dalla sagoma (gonfiata), i dettagli dalla luce.
// Il retro non si vede: si immagina come la sagoma gonfiata, più piatto.
type Pt = [number, number]
export type Volume = { davanti: Float32Array; dietro: Float32Array; luce: [number, number, number]; N: number; dice: string[] }

const blur = (A: Float32Array, N: number, r: number) => { const t = new Float32Array(N * N), o = new Float32Array(N * N)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0, c = 0; for (let k = -r; k <= r; k++) { const X = x + k; if (X >= 0 && X < N) { s += A[y * N + X]; c++ } } t[y * N + x] = s / c }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0, c = 0; for (let k = -r; k <= r; k++) { const Y = y + k; if (Y >= 0 && Y < N) { s += t[Y * N + x]; c++ } } o[y * N + x] = s / c }
  return o }

export function volumeDallaLuce(img: ImageData, M: Uint8Array, N: number, o: { dettaglio?: number } = {}): Volume {
  const d = img.data, dice: string[] = [], L = new Float32Array(N * N); for (let i = 0; i < N * N; i++) L[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255
  // la distanza dal bordo: la forma grande (gonfiata come un cuscino)
  const D = new Float32Array(N * N); for (let i = 0; i < N * N; i++) D[i] = M[i] ? 1e9 : 0
  const v = (x: number, y: number) => x < 0 || y < 0 || x >= N || y >= N ? 0 : D[y * N + x]
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (D[i]) D[i] = Math.min(D[i], v(x - 1, y) + 1, v(x, y - 1) + 1, v(x - 1, y - 1) + 1.414, v(x + 1, y - 1) + 1.414) }
  for (let y = N - 1; y >= 0; y--) for (let x = N - 1; x >= 0; x--) { const i = y * N + x; if (D[i]) D[i] = Math.min(D[i], v(x + 1, y) + 1, v(x, y + 1) + 1, v(x + 1, y + 1) + 1.414, v(x - 1, y + 1) + 1.414) }
  const dmax = Math.max(...D) || 1, gonfio = new Float32Array(N * N); for (let i = 0; i < N * N; i++) gonfio[i] = M[i] ? Math.sqrt(D[i] * dmax) : 0
  // la luce: sul bordo la normale è nel piano, verso fuori; la luce è la direzione che meglio spiega chiaro e scuro lì
  let a11 = 0, a12 = 0, a22 = 0, b1 = 0, b2 = 0, n = 0, sI = 0
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; if (!M[i] || D[i] > 2.5) continue
    const nx = -(D[i + 1] - D[i - 1]), ny = -(D[i + N] - D[i - N]), l = Math.hypot(nx, ny); if (!l) continue
    // la luce di un punto appena dentro (sul bordo esatto c'è il contorno disegnato o lo sfondo)
    const xi = Math.round(x - nx / l * 2), yi = Math.round(y - ny / l * 2); if (xi < 0 || yi < 0 || xi >= N || yi >= N) continue
    const I = L[yi * N + xi], ux = nx / l, uy = ny / l; a11 += ux * ux; a12 += ux * uy; a22 += uy * uy; b1 += ux * I; b2 += uy * I; sI += I; n++ }
  const det = a11 * a22 - a12 * a12 || 1, mI = sI / Math.max(1, n)
  let lx = (a22 * (b1 - mI * 0) - a12 * b2) / det, ly = (a11 * b2 - a12 * b1) / det
  // (si toglie la parte costante: conta solo dove il bordo è più chiaro)
  { let c1 = 0, c2 = 0, cn = 0; for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; if (!M[i] || D[i] > 2.5) continue; const nx = -(D[i + 1] - D[i - 1]), ny = -(D[i + N] - D[i - N]), l = Math.hypot(nx, ny); if (!l) continue; const xi = Math.round(x - nx / l * 2), yi = Math.round(y - ny / l * 2); if (xi < 0 || yi < 0 || xi >= N || yi >= N) continue; const I = L[yi * N + xi] - mI; c1 += nx / l * I; c2 += ny / l * I; cn++ } lx = c1 / Math.max(1, cn); ly = c2 / Math.max(1, cn) }
  const lxy = Math.hypot(lx, ly) || 1e-6, ux = lx / lxy, uy = ly / lxy, lz = 0.6, s = Math.sqrt(1 - lz * lz)
  const luce: [number, number, number] = [ux * s, uy * s, lz]
  const da = Math.round(Math.atan2(-uy, ux) * 180 / Math.PI)
  dice.push(`la luce viene da ${Math.abs(da) < 30 ? 'destra' : Math.abs(da) > 150 ? 'sinistra' : da > 0 ? (da < 60 ? 'in alto a destra' : da > 120 ? 'in alto a sinistra' : 'sopra') : (da > -60 ? 'in basso a destra' : da < -120 ? 'in basso a sinistra' : 'sotto')} (la vedo sul bordo: è più chiaro da quella parte)`)
  // il rilievo dalla luce: lungo la luce, la pendenza è (I/ρ − lz)/|l_xy|; ρ (quanto chiara è la materia) dai punti più chiari
  const Ls: number[] = []; for (let i = 0; i < N * N; i++) if (M[i]) Ls.push(L[i]); Ls.sort((a, b) => a - b)
  const rho = Math.max(0.05, Ls[Math.floor(Ls.length * 0.95)] ?? 1), basso = blur(L, N, Math.max(2, Math.round(dmax * 0.6)))
  // si integra la parte fine della luce (la grossa la dà già la sagoma), lungo la luce e anche al contrario, e si fa la media
  const fine = new Float32Array(N * N); for (let i = 0; i < N * N; i++) fine[i] = M[i] ? (L[i] - basso[i]) / rho / s : 0
  // dalle pendenze al rilievo: la pendenza lungo la luce è nota, quella di traverso no (si lascia zero). Invece di sommare
  // lungo righe (che lascia strisce), si cerca il rilievo le cui pendenze somigliano di più a queste (equazione di Poisson)
  const div = new Float32Array(N * N)
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; if (!M[i]) continue; div[i] = ((fine[i + 1] - fine[i - 1]) * ux + (fine[i + N] - fine[i - N]) * uy) / 2 }
  let rel = new Float32Array(N * N)
  for (let it = 0; it < 400; it++) { const nx2 = new Float32Array(N * N); for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; if (!M[i]) continue
      nx2[i] = (rel[i - 1] + rel[i + 1] + rel[i - N] + rel[i + N] - div[i]) / 4 } rel = nx2 }
  // il rilievo fine si tiene solo fine (togliendo la sua deriva larga)
  const relb = blur(rel, N, Math.max(2, Math.round(dmax * 0.5))), k = o.dettaglio ?? 0.6
  const davanti = new Float32Array(N * N), dietro = new Float32Array(N * N)
  let relmax = 1e-6; for (let i = 0; i < N * N; i++) if (M[i]) relmax = Math.max(relmax, Math.abs(rel[i] - relb[i]))
  for (let i = 0; i < N * N; i++) { if (!M[i]) continue; davanti[i] = gonfio[i] + (rel[i] - relb[i]) / relmax * dmax * 0.35 * k; dietro[i] = -gonfio[i] * 0.85 }
  dice.push('le forme grandi vengono dalla sagoma, i rilievi (muscoli, pieghe, occhi, pelo) dal chiaro e scuro lungo la luce; il retro lo immagino più semplice')
  return { davanti, dietro, luce, N, dice }
}

/** le fette dal volume (per la pila): ogni riga dell'immagine è una fetta vista dall'alto, fra il retro e il davanti */
export function fetteDaVolume(V: Volume, M: Uint8Array, img: ImageData, D = 96): { fette: HTMLCanvasElement[]; D: number; passo: number } {
  const N = V.N; let top = N, bot = 0, x0 = N, x1 = 0, zmax = 1; for (let i = 0; i < N * N; i++) if (M[i]) { const x = i % N, y = (i / N) | 0; top = Math.min(top, y); bot = Math.max(bot, y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); zmax = Math.max(zmax, Math.abs(V.davanti[i]), Math.abs(V.dietro[i])) }
  const cx = (x0 + x1) / 2, est = Math.max((x1 - x0) / 2, zmax) * 1.08, sc = D / (2 * est), fette: HTMLCanvasElement[] = [], d = img.data
  for (let y = top; y <= bot; y++) { const c = document.createElement('canvas'); c.width = c.height = D; const g = c.getContext('2d')!, id = g.createImageData(D, D)
    for (let X = 0; X < D; X++) { const x = Math.round(cx + (X - D / 2) / sc); if (x < 0 || x >= N || !M[y * N + x]) continue; const i = y * N + x
      const zf = V.davanti[i], zb = V.dietro[i]
      for (let Y = 0; Y < D; Y++) { const z = (D / 2 - Y) / sc; if (z > zf || z < zb) continue; const k4 = (Y * D + X) * 4
        // davanti il colore della foto, dietro lo stesso più scuro (non lo vedo), dentro più scuro ancora
        const f = z > zf - 1.5 ? 1 : z < zb + 1.5 ? 0.7 : 0.55
        id.data[k4] = d[i * 4] * f; id.data[k4 + 1] = d[i * 4 + 1] * f; id.data[k4 + 2] = d[i * 4 + 2] * f; id.data[k4 + 3] = 255 } }
    g.putImageData(id, 0, 0); fette.push(c) }
  return { fette, D, passo: 1 }
}
export type { Pt }
