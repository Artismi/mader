// Prendere una cosa da un'immagine e portarla su un'altra: la sagoma (anche da un disegno a linee), le parti che mancano
// rifatte guardando le parti simili della stessa cosa, i colori rifatti nella tavolozza di chi la riceve.
// La zampa coperta: si vede che la gamba finisce contro qualcosa (un'altra cosa o il bordo del quadro) e non si assottiglia
// come una zampa vera. Allora si cerca una gamba intera della stessa bestia che va nella stessa direzione, se ne prende
// la fine (la zampa), la si gira come la gamba tronca e la si attacca dove la gamba si interrompe, grande quanto lei.
import { capisci, type Forma } from './forme'
type Pt = [number, number]

/** la sagoma di un disegno a linee: quello che il fondo non raggiunge passando per la carta bianca */
export function sagomaDaDisegno(src: CanvasImageSource, w: number, h: number, N = 256): { M: Uint8Array; inchiostro: Uint8Array; N: number; img: ImageData } {
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true })!; g.fillStyle = '#fff'; g.fillRect(0, 0, N, N)
  const k = N / Math.max(w, h); g.drawImage(src, (N - w * k) / 2, (N - h * k) / 2, w * k, h * k); const img = g.getImageData(0, 0, N, N), d = img.data
  const ink = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) ink[i] = d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2] < 3 * 150 ? 1 : 0
  // le linee si chiudono un poco (un contorno disegnato a mano ha dei buchi)
  const rc = Math.max(1, Math.round(N / 90)), chiuso = new Uint8Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; for (let dy = -rc; dy <= rc && !v; dy++) for (let dx = -rc; dx <= rc; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < N && Y < N && ink[Y * N + X]) { v = 1; break } } chiuso[y * N + x] = v }
  const fuori = new Uint8Array(N * N), st: number[] = []; for (let i = 0; i < N; i++) for (const j of [i, (N - 1) * N + i, i * N, i * N + N - 1]) if (!chiuso[j] && !fuori[j]) { fuori[j] = 1; st.push(j) }
  while (st.length) { const i = st.pop()!, x = i % N, y = (i / N) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const j = Y * N + X; if (!fuori[j] && !chiuso[j]) { fuori[j] = 1; st.push(j) } } }
  // si restituisce quello che la chiusura aveva rubato al fondo: la sagoma torna larga quanto il disegno
  const M = Uint8Array.from(fuori, v => v ? 0 : 1), M2 = Uint8Array.from(M)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (!M[i]) continue; let bordo = false; for (let dy = -(rc - 1); dy <= rc - 1 && !bordo; dy++) for (let dx = -(rc - 1); dx <= rc - 1; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= N || Y >= N || (fuori[Y * N + X] && !ink[Y * N + X])) { bordo = true; break } } if (bordo && !ink[i]) M2[i] = 0 }
  return { M: M2, inchiostro: ink, N, img }
}

/** le punte libere: dove una parte finisce assottigliandosi dentro la sagoma (non contro qualcosa) */
export function punteLibere(F: Forma): { p: Pt; dir: Pt; w: number; ti: number }[] {
  const libere: { p: Pt; dir: Pt; w: number; ti: number }[] = []
  F.tubi.forEach((t, ti) => { for (const capo of [0, 1]) { const A = capo ? t.asse.slice().reverse() : t.asse, W = capo ? t.larghezza.slice().reverse() : t.larghezza; if (A.length < 8) continue
      const wm = Math.max(...W); if (W[W.length - 1] > wm * 0.7) continue
      const p = A[A.length - 1], q = A[Math.max(0, A.length - 8)], l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1; libere.push({ p, dir: [(p[0] - q[0]) / l, (p[1] - q[1]) / l], w: W[W.length - 4], ti }) } })
  return libere
}
export type Tronca = { tubo: number; punta: Pt; dir: Pt; larghezza: number; contro: string }
/** le parti tronche: una punta di tubo che tocca una cosa davanti (o il bordo) senza assottigliarsi */
export function tronche(F: Forma, M: Uint8Array, N: number, davanti?: Uint8Array): Tronca[] {
  const out: Tronca[] = []
  F.tubi.forEach((t, ti) => { for (const capo of [0, 1]) { const A = capo ? t.asse.slice().reverse() : t.asse, W = capo ? t.larghezza.slice().reverse() : t.larghezza; if (A.length < 6) continue
      const p = A[A.length - 1], q = A[Math.max(0, A.length - 6)], l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, dir: Pt = [(p[0] - q[0]) / l, (p[1] - q[1]) / l], w = W.slice(Math.floor(W.length * 0.6)).sort((x, y) => x - y)[Math.floor(W.length * 0.2)] ?? W[W.length - 3]
      // si guarda oltre la punta: se oltre la sagoma c'è subito un'altra cosa o il bordo, la parte è coperta
      let contro = ''; for (let s = 1; s < w * 3 + 4; s++) { const x = Math.round(p[0] + dir[0] * s), y = Math.round(p[1] + dir[1] * s); if (x < 1 || y < 1 || x >= N - 1 || y >= N - 1) { contro = 'il bordo'; break } const i = y * N + x; if (davanti?.[i]) { contro = 'una cosa davanti'; break } if (!M[i]) break }
      if (contro) out.push({ tubo: ti, punta: p, dir, larghezza: w, contro }) } })
  // e i tagli che lo scheletro non vede (una parte coperta quasi tutta resta un moncone): dove la sagoma tocca la cosa davanti
  if (davanti) { const tocca = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) { if (!M[i]) continue; const x = i % N, y = (i / N) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < N && Y < N && davanti[Y * N + X]) { tocca[i] = 1; break } } }
    const visto = new Uint8Array(N * N)
    for (let i = 0; i < N * N; i++) { if (!tocca[i] || visto[i]) continue; const g = [i]; visto[i] = 1
      for (let q = 0; q < g.length; q++) { const x = g[q] % N, y = (g[q] / N) | 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const j = Y * N + X; if (tocca[j] && !visto[j]) { visto[j] = 1; g.push(j) } } }
      if (g.length < 3) continue
      let cx = 0, cy = 0, x0 = N, x1 = 0, y0 = N, y1 = 0; for (const j of g) { const x = j % N, y = (j / N) | 0; cx += x; cy += y; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) } cx /= g.length; cy /= g.length
      const w = Math.max(2, Math.hypot(x1 - x0, y1 - y0) / 2)
      if (out.some(t => Math.hypot(t.punta[0] - cx, t.punta[1] - cy) < w * 1.5)) continue
      // la direzione e lo spessore: dalla parte più vicina al taglio (il suo asse, verso il taglio)
      let bt = -1, bj = 0, bd = Infinity; F.tubi.forEach((t, ti) => t.asse.forEach(([x, y], j) => { const d = Math.hypot(x - cx, y - cy); if (d < bd) { bd = d; bt = ti; bj = j } }))
      if (bt < 0) continue
      const A = F.tubi[bt].asse, j1 = Math.max(0, bj - 6), j2 = Math.min(A.length - 1, bj + 6), lon = Math.hypot(A[j1][0] - cx, A[j1][1] - cy) > Math.hypot(A[j2][0] - cx, A[j2][1] - cy) ? A[j1] : A[j2]
      const l = Math.hypot(cx - lon[0], cy - lon[1]) || 1, dir: Pt = [(cx - lon[0]) / l, (cy - lon[1]) / l], ww = Math.max(w, F.tubi[bt].larghezza[bj])
      // se una parte continua oltre la cosa davanti (una punta libera al di là), la cosa la sfiora soltanto: non è tagliata
      if (punteLibere(F).some(L => (L.p[0] - cx) * dir[0] + (L.p[1] - cy) * dir[1] > ww && Math.abs(-(L.p[0] - cx) * dir[1] + (L.p[1] - cy) * dir[0]) < ww * 2)) continue
      if (out.some(t => Math.hypot(t.punta[0] - cx, t.punta[1] - cy) < Math.max(ww, t.larghezza) * 2.5)) continue
      out.push({ tubo: bt, punta: [cx, cy], dir, larghezza: ww, contro: 'una cosa davanti' }) } }
  return out
}

/** rifare la parte che manca: la fine di una parte intera simile, girata e attaccata alla punta tronca */
export function completa(F: Forma, M: Uint8Array, img: ImageData, N: number, T: Tronca, davanti?: Uint8Array): { M: Uint8Array; img: ImageData; dice: string } | null {
  const libere = punteLibere(F).filter(L => L.ti !== T.tubo)
  const simile = libere.filter(L => L.dir[0] * T.dir[0] + L.dir[1] * T.dir[1] > Math.cos(0.9)).map(L => ({ L, c: Math.acos(Math.max(-1, Math.min(1, L.dir[0] * T.dir[0] + L.dir[1] * T.dir[1]))) + Math.abs(Math.log((L.w || 1) / (T.larghezza || 1))) * 2.5 })).sort((a, b) => a.c - b.c)[0]
  if (!simile || simile.c > 1.3) return null
  const D = simile.L, k = T.larghezza / (D.w || 1), lung = D.w * 5
  // la zampa del donatore: i pixel della sagoma nella fine della sua parte (da lung prima della punta fino alla punta e oltre)
  const P0: Pt = [D.p[0] - D.dir[0] * lung * 0.6, D.p[1] - D.dir[1] * lung * 0.6], ang = Math.atan2(T.dir[1], T.dir[0]) - Math.atan2(D.dir[1], D.dir[0]), c = Math.cos(ang), s = Math.sin(ang)
  const M2 = Uint8Array.from(M), out = new ImageData(new Uint8ClampedArray(img.data), N, N)
  // dove si attacca: un poco prima della punta tronca, così la zampa entra nella gamba
  const att: Pt = [T.punta[0] - T.dir[0] * T.larghezza * 0.6, T.punta[1] - T.dir[1] * T.larghezza * 0.6]
  let messi = 0
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    // ogni punto di arrivo si chiede da dove viene (all'indietro: niente buchi)
    const dx = (x - att[0]) / k, dy = (y - att[1]) / k, sx = P0[0] + dx * c + dy * s, sy = P0[1] - dx * s + dy * c
    const along = (sx - P0[0]) * D.dir[0] + (sy - P0[1]) * D.dir[1], side = Math.abs(-(sx - P0[0]) * D.dir[1] + (sy - P0[1]) * D.dir[0])
    if (along < 0 || along > lung * 1.6 || side > D.w * 2.6) continue
    const X = Math.round(sx), Y = Math.round(sy); if (X < 0 || Y < 0 || X >= N || Y >= N || !M[Y * N + X]) continue
    const j = y * N + x; if (M[j] && !davanti?.[j]) continue
    M2[j] = 1; for (let q = 0; q < 4; q++) out.data[j * 4 + q] = img.data[(Y * N + X) * 4 + q]; messi++ }
  if (messi < 4) return null
  const gradi = Math.round(ang * 180 / Math.PI)
  return { M: M2, img: out, dice: `la parte finisce contro ${T.contro}: la rifaccio come la fine della parte ${D.ti}, ${Math.abs(gradi) > 4 ? `girata di ${gradi}°, ` : ''}${Math.abs(k - 1) > 0.1 ? `${k > 1 ? 'più grande' : 'più piccola'} (×${k.toFixed(2)}), ` : ''}attaccata dove la parte si interrompe` }
}

/** ricolorare nella tavolozza di chi riceve: il chiaro va al chiaro, lo scuro allo scuro (per ranghi di luce) */
export function inTavolozza(img: ImageData, M: Uint8Array, tavolozza: string[]): ImageData {
  const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), L = (r: number, g: number, b: number) => 0.3 * r + 0.59 * g + 0.11 * b
  const tav = tavolozza.map(hex).sort((a, b) => L(a[0], a[1], a[2]) - L(b[0], b[1], b[2])), out = new ImageData(img.width, img.height), d = img.data
  const lum: number[] = []; for (let i = 0; i < M.length; i++) if (M[i]) lum.push(L(d[i * 4], d[i * 4 + 1], d[i * 4 + 2])); lum.sort((a, b) => a - b)
  const rango = (v: number) => { let lo = 0, hi = lum.length; while (lo < hi) { const m = (lo + hi) >> 1; if (lum[m] < v) lo = m + 1; else hi = m } return lo / Math.max(1, lum.length) }
  for (let i = 0; i < M.length; i++) { if (!M[i]) continue; const t = rango(L(d[i * 4], d[i * 4 + 1], d[i * 4 + 2])) * (tav.length - 1), a = Math.floor(t), b = Math.min(tav.length - 1, a + 1), f = t - a
    for (let q = 0; q < 3; q++) out.data[i * 4 + q] = tav[a][q] * (1 - f) + tav[b][q] * f; out.data[i * 4 + 3] = 255 }
  return out
}

export { capisci }
