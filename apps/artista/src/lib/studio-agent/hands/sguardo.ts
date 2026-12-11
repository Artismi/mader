import { ritaglia } from './ritaglio'
// Lo sguardo di chi disegna: davanti a un'immagine trovata, decide se è una cosa che si può disegnare guardandola.
// Serve un soggetto solo, intero, staccato da un fondo uniforme (la carta di un disegno, il fondale di una foto di museo),
// che non sia un riquadro (un quadro, una copertina, una pagina) e non sia una scena. Se no, la lascia: meglio guardare
// meno immagini ma leggibili. Restituisce anche la sagoma, nella griglia N×N, per chi poi la vuole capire.
export type Giudizio = { ok: boolean; motivo: string; M?: Uint8Array; N: number; fondo?: [number, number, number]; /** se la cosa è dentro un foglio: il foglio (da guardare al posto dell'immagine intera) */ foglio?: HTMLCanvasElement; /** la sagoma fine, senza la chiusura (i vuoti stretti, come fra le gambe, restano vuoti) */ fine?: Uint8Array }

export function leggibile(src: CanvasImageSource, w: number, h: number, N = 192, dentro = 0): Giudizio {
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true })!
  const k = N / Math.max(w, h), W = Math.round(w * k), H = Math.round(h * k), ox = Math.floor((N - W) / 2), oy = Math.floor((N - H) / 2)
  g.drawImage(src, ox, oy, W, H); const d = g.getImageData(0, 0, N, N).data
  const px = (x: number, y: number) => { const i = (y * N + x) * 4; return [d[i], d[i + 1], d[i + 2]] }
  // il fondo: i bordi in alto e ai lati (in basso c'è spesso il piano su cui la cosa poggia), come una sfumatura di colore
  // (il fondale di una foto di museo passa dal chiaro allo scuro): un piano di colore c = a + b·x + c·y
  const bordo: [number, number, number[]][] = []; for (let x = ox; x < ox + W; x++) bordo.push([x, oy + 1, px(x, oy + 1)]); for (let y = oy; y < oy + H * 0.8; y++) { bordo.push([ox + 1, y, px(ox + 1, y)]); bordo.push([ox + W - 2, y, px(ox + W - 2, y)]) }
  // una superficie curva (il fondale è più chiaro al centro e più scuro ai bordi): c = a + bx + cy + dx² + ey² + fxy
  const piano = [0, 1, 2].map(q => { const A = Array.from({ length: 6 }, () => new Array(7).fill(0))
    for (const [x0, y0, p] of bordo) { const x = x0 / N - 0.5, y = y0 / N - 0.5, f = [1, x, y, x * x, y * y, x * y]; for (let i = 0; i < 6; i++) { for (let j = 0; j < 6; j++) A[i][j] += f[i] * f[j]; A[i][6] += f[i] * p[q] } }
    for (let i = 0; i < 6; i++) A[i][i] += 1e-6
    for (let i = 0; i < 6; i++) { let m = i; for (let r2 = i + 1; r2 < 6; r2++) if (Math.abs(A[r2][i]) > Math.abs(A[m][i])) m = r2; [A[i], A[m]] = [A[m], A[i]]; for (let r2 = 0; r2 < 6; r2++) if (r2 !== i) { const f = A[r2][i] / (A[i][i] || 1e-9); for (let c = i; c < 7; c++) A[r2][c] -= f * A[i][c] } }
    const w = A.map((r2, i) => r2[6] / (r2[i] || 1e-9)); return (x0: number, y0: number) => { const x = x0 / N - 0.5, y = y0 / N - 0.5; return w[0] + w[1] * x + w[2] * y + w[3] * x * x + w[4] * y * y + w[5] * x * y } })
  const dist = (x: number, y: number, p: number[]) => Math.hypot(p[0] - piano[0](x, y), p[1] - piano[1](x, y), p[2] - piano[2](x, y))
  const med = [0, 1, 2].map(q => piano[q](N / 2, N / 2)) as [number, number, number]
  const fuori = bordo.filter(([x, y, p]) => dist(x, y, p) > 38).length / bordo.length
  if (fuori > 0.2) return { ok: false, motivo: 'il fondo non è uniforme: è una scena, o la cosa esce dal quadro', N }
  // la cosa: quello che si stacca dal fondo (soglia dalla varietà del fondo stesso)
  const vb = Math.sqrt(bordo.reduce((s, [x, y, p]) => s + dist(x, y, p) ** 2, 0) / bordo.length), soglia = Math.max(26, vb * 3)
  const F = new Uint8Array(N * N); for (let y = oy; y < oy + H; y++) for (let x = ox; x < ox + W; x++) if (dist(x, y, px(x, y)) > soglia) F[y * N + x] = 1
  // il piano d'appoggio in basso: righe intere che si staccano dal fondale ma sono di un colore solo (il pavimento) non sono la cosa
  for (let y = oy + Math.floor(H * 0.7); y < oy + H; y++) { let n = 0; for (let x = ox; x < ox + W; x++) n += F[y * N + x]; if (n > W * 0.92) for (let x = ox; x < ox + W; x++) F[y * N + x] = 0 }
  // il bordo si rifinisce col taglio a grafo (colori della cosa contro colori del fondo), partendo da quello che si stacca
  if (!dentro) { const lab3: [number, number, number][] = []; for (let i = 0; i < N * N; i++) { const p = px(i % N, (i / N) | 0); lab3.push([p[0] / 2.55, (p[0] - p[1]) / 2, (p[1] - p[2]) / 2]) }
    const prima = F.reduce((a, v) => a + v, 0); if (prima > W * H * 0.03) { const T = ritaglia(lab3, N, F, { ox, oy, W, H }, 2), dopo = T.reduce((a, v) => a + v, 0); if (dopo > prima * 0.3 && dopo < W * H * 0.85) for (let i = 0; i < N * N; i++) F[i] = T[i] } }
  // chiusa un poco (un disegno a linee è fatto di fili: si uniscono), poi i pezzi
  const C = new Uint8Array(N * N); for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { let v = 0; for (let dy = -2; dy <= 2 && !v; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < N && Y < N && F[Y * N + X]) { v = 1; break } } C[y * N + x] = v }
  const lab = new Int32Array(N * N).fill(-1), dim: number[] = []
  for (let i = 0; i < N * N; i++) { if (!C[i] || lab[i] >= 0) continue; const id = dim.length, st = [i]; lab[i] = id; let n = 0; while (st.length) { const j = st.pop()!; n++; const x = j % N, y = (j / N) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const q = Y * N + X; if (C[q] && lab[q] < 0) { lab[q] = id; st.push(q) } } } dim.push(n) }
  if (!dim.length) return { ok: false, motivo: 'non c\'è niente che si stacchi dal fondo', N }
  const tot = dim.reduce((s, v) => s + v, 0), big = dim.indexOf(Math.max(...dim)), area = dim[big] / (W * H)
  if (dim[big] < tot * 0.8) return { ok: false, motivo: 'ci sono più cose sparse, non una sola', N }
  if (area < 0.06) return { ok: false, motivo: 'la cosa è troppo piccola per vederla bene', N }
  if (area > 0.7) return { ok: false, motivo: 'la cosa riempie tutto: non vedo il suo contorno', N }
  // riempire i buchi (dentro la cosa il disegno ha spazi bianchi)
  const M = Uint8Array.from(lab, v => v === big ? 1 : 0), est = new Uint8Array(N * N), st: number[] = []
  for (let x = 0; x < N; x++) for (const y of [0, N - 1]) { const i = y * N + x; if (!M[i]) { est[i] = 1; st.push(i) } } for (let y = 0; y < N; y++) for (const x of [0, N - 1]) { const i = y * N + x; if (!M[i] && !est[i]) { est[i] = 1; st.push(i) } }
  while (st.length) { const i = st.pop()!, x = i % N, y = (i / N) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const j = Y * N + X; if (!M[j] && !est[j]) { est[j] = 1; st.push(j) } } }
  // si riempiono solo i buchi piccoli (gli spazi bianchi dentro un disegno); quelli grandi (fra le zampe e la base, dentro
  // un'ansa) sono vuoto vero
  { const lab2 = new Int32Array(N * N).fill(-1), dim2: number[] = []
    for (let i = 0; i < N * N; i++) { if (est[i] || M[i] || lab2[i] >= 0) continue; const id = dim2.length, s2 = [i]; lab2[i] = id; let c = 0; while (s2.length) { const j = s2.pop()!; c++; const x = j % N, y = (j / N) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const q = Y * N + X; if (!est[q] && !M[q] && lab2[q] < 0) { lab2[q] = id; s2.push(q) } } } dim2.push(c) }
    const area0 = M.reduce((a, v) => a + v, 0); for (let i = 0; i < N * N; i++) if (!est[i] && !M[i] && dim2[lab2[i]] < area0 * 0.03) M[i] = 1 }
  // un riquadro (un quadro, una pagina, una copertina, una piastrella): la sagoma riempie quasi tutta la sua scatola
  let x0 = N, x1 = 0, y0 = N, y1 = 0, n = 0, tb = 0; for (let i = 0; i < N * N; i++) if (M[i]) { n++; const x = i % N, y = (i / N) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); if (x <= ox + 1 || x >= ox + W - 2 || y <= oy + 1) tb++ /* (il fondo, dove la cosa poggia, non conta) */ }
  if (n / ((x1 - x0 + 1) * (y1 - y0 + 1)) > 0.88) {
    // un foglio (un disegno fotografato col suo bordo): si guarda dentro il foglio, una volta
    if (!dentro && (x1 - x0) > W * 0.4 && (y1 - y0) > H * 0.4) { const m = 0.04, sx = ((x0 - ox) / k) + (x1 - x0) / k * m, sy = ((y0 - oy) / k) + (y1 - y0) / k * m, sw = (x1 - x0) / k * (1 - 2 * m), sh = (y1 - y0) / k * (1 - 2 * m)
      const c2 = document.createElement('canvas'); c2.width = Math.max(8, Math.round(sw)); c2.height = Math.max(8, Math.round(sh)); c2.getContext('2d')!.drawImage(src, sx, sy, sw, sh, 0, 0, c2.width, c2.height)
      const G = leggibile(c2, c2.width, c2.height, N, 1); return G.ok ? { ...G, motivo: 'un disegno su un foglio: guardo dentro il foglio', foglio: c2 } : { ...G, motivo: 'un foglio, e dentro: ' + G.motivo } }
    return { ok: false, motivo: 'è un riquadro (un quadro, una pagina, una copertina), non una cosa', N } }
  // una scena su un tavolo (una natura morta): la cosa occupa tutta la larghezza per molte righe
  { let piene = 0; for (let y = y0; y <= y1; y++) { let l = -1, r2 = -1; for (let x = ox; x < ox + W; x++) if (M[y * N + x]) { if (l < 0) l = x; r2 = x } if (l >= 0 && r2 - l > W * 0.9) piene++ } if (piene > H * 0.12) return { ok: false, motivo: 'è una scena su un piano (una natura morta, un paesaggio), non una cosa sola', N } }
  if (tb > (W + H) * 0.15) return { ok: false, motivo: 'la cosa esce dal quadro: ne vedo un pezzo', N }
  return { ok: true, motivo: 'una cosa sola, intera, su un fondo uniforme', M, N, fondo: med, fine: Uint8Array.from(M, (v, i) => v && F[i] ? 1 : 0) }
}
