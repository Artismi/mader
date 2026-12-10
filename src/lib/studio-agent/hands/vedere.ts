/**
 * Vedere: davanti a un'immagine qualsiasi (un quadro, una stampa, una foto, un disegno su fondo pulito) trovare il SOGGETTO
 * e le sue PARTI, come fa chi guarda prima di disegnare. Tutto procedurale:
 *  1. lo sfondo si capisce dal bordo dell'immagine (i suoi colori); il soggetto è quello che se ne distingue per colore e per
 *     contorni, e sta verso il centro (si preferisce la macchia che non tocca i bordi);
 *  2. le parti: dentro la sagoma si misura lo spessore (la distanza dal bordo); i punti più spessi sono i nuclei delle parti
 *     (il corpo, la testa), e ogni parte cresce dal suo nucleo finché incontra le strozzature (il collo, l'attaccatura di un'ala);
 *  3. ogni parte ha il suo contorno, il suo posto e la sua grandezza; il nome viene da dove sta e da quanto è grande;
 *  4. le linee interne sono i bordi dentro la sagoma.
 */
import { newCanvas } from './sheet'

type Pt = [number, number]
export type ParteVista = { nome: string; contorno: Pt[]; cx: number; cy: number; area: number }
export type Visto = { soggetto: Pt[]; parti: ParteVista[]; linee: Pt[][]; maschera: Uint8Array; N: number; fiducia: number }

const N0 = 128
function pixel(src: CanvasImageSource, w: number, h: number) {
  const cv = newCanvas(N0, N0), g = cv.getContext('2d', { willReadFrequently: true })!, k = N0 / Math.max(w, h)
  g.fillStyle = '#fff'; g.fillRect(0, 0, N0, N0); g.drawImage(src, (N0 - w * k) / 2, (N0 - h * k) / 2, w * k, h * k)
  return { d: g.getImageData(0, 0, N0, N0).data, box: [(N0 - w * k) / 2, (N0 - h * k) / 2, w * k, h * k] as number[] }
}
const lab = (r: number, g: number, b: number): [number, number, number] => { const f = (x: number) => { x /= 255; return x > 0.04 ? ((x + 0.055) / 1.055) ** 2.4 : x / 12.92 }; const R = f(r), G = f(g), B = f(b), l = Math.cbrt(0.41 * R + 0.54 * G + 0.05 * B), m = Math.cbrt(0.21 * R + 0.68 * G + 0.11 * B), s = Math.cbrt(0.09 * R + 0.28 * G + 0.63 * B); return [0.21 * l + 0.79 * m - 0.004 * s, 1.98 * l - 2.43 * m + 0.45 * s, 0.03 * l + 0.78 * m - 0.81 * s] }

/** traccia il bordo di una regione (vicinato di Moore), in coordinate 0..1 */
function bordo(dentro: (x: number, y: number) => boolean, sx: number, sy: number, N: number): Pt[] {
  const V: Pt[] = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]
  const out: Pt[] = [[sx / N, sy / N]]; let cx = sx, cy = sy, dir = 6
  for (let passi = 0; passi < N * N; passi++) {
    let ok = false
    for (let q = 0; q < 8; q++) { const di = (dir + 6 + q) % 8, nx = cx + V[di][0], ny = cy + V[di][1]; if (dentro(nx, ny)) { cx = nx; cy = ny; dir = di; ok = true; break } }
    if (!ok || (cx === sx && cy === sy)) break
    out.push([cx / N, cy / N])
  }
  return out
}
function componenti(m: Uint8Array, N: number): { eti: Int32Array; aree: Map<number, number> } {
  const eti = new Int32Array(N * N).fill(-1), aree = new Map<number, number>()
  for (let i = 0; i < N * N; i++) if (m[i] && eti[i] < 0) { let n = 0; const st = [i]; eti[i] = i; while (st.length) { const j = st.pop()!; n++; const x = j % N, y = (j / N) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = ny * N + nx; if (nx >= 0 && ny >= 0 && nx < N && ny < N && m[k] && eti[k] < 0) { eti[k] = i; st.push(k) } } } aree.set(i, n) }
  return { eti, aree }
}
/** lo spessore: la distanza dal fuori (chamfer 3-4) */
function spessore(m: Uint8Array, N: number): Float32Array {
  const D = new Float32Array(N * N); for (let i = 0; i < N * N; i++) D[i] = m[i] ? 1e9 : 0
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (!D[i]) continue; const v = (dx: number, dy: number, c: number) => { const X = x + dx, Y = y + dy; return X < 0 || Y < 0 || X >= N || Y >= N ? c : D[Y * N + X] + c }; D[i] = Math.min(D[i], v(-1, 0, 3), v(0, -1, 3), v(-1, -1, 4), v(1, -1, 4)) }
  for (let y = N - 1; y >= 0; y--) for (let x = N - 1; x >= 0; x--) { const i = y * N + x; if (!D[i]) continue; const v = (dx: number, dy: number, c: number) => { const X = x + dx, Y = y + dy; return X < 0 || Y < 0 || X >= N || Y >= N ? c : D[Y * N + X] + c }; D[i] = Math.min(D[i], v(1, 0, 3), v(0, 1, 3), v(1, 1, 4), v(-1, 1, 4)) }
  return D
}

export function vedi(src: CanvasImageSource, w: number, h: number): Visto | null {
  const N = N0, { d, box } = pixel(src, w, h)
  const L: [number, number, number][] = []; for (let i = 0; i < N * N; i++) L.push(lab(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]))
  // 1. lo sfondo dal bordo dell'immagine vera (dentro il riquadro dove l'immagine sta): i suoi colori, in pochi gruppi
  const [bx, by, bw, bh] = box.map(Math.round), giro: number[] = []
  for (let x = bx; x < bx + bw; x += 2) giro.push(by * N + x, (by + bh - 1) * N + x)
  for (let y = by; y < by + bh; y += 2) giro.push(y * N + bx, y * N + bx + bw - 1)
  let C = [giro[0], giro[Math.floor(giro.length / 3)], giro[Math.floor(giro.length * 2 / 3)]].map(i => L[i] ?? [1, 0, 0])
  for (let it = 0; it < 6; it++) { const s = C.map(() => [0, 0, 0, 0]); for (const i of giro) { const p = L[i]; if (!p) continue; let b = 0, bd = Infinity; C.forEach((c, j) => { const dd = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2; if (dd < bd) { bd = dd; b = j } }); s[b][0] += p[0]; s[b][1] += p[1]; s[b][2] += p[2]; s[b][3]++ } C = s.map((x, j) => x[3] ? [x[0] / x[3], x[1] / x[3], x[2] / x[3]] as [number, number, number] : C[j]) }
  // la differenza dallo sfondo e i contorni, insieme; un po' di preferenza per il centro
  const dif = new Float32Array(N * N)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (x < bx || y < by || x >= bx + bw || y >= by + bh) continue
    const p = L[i], df = Math.sqrt(Math.min(...C.map(c => (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2)))
    const gx = x + 1 < N && x > 0 ? Math.abs(L[i + 1][0] - L[i - 1][0]) : 0, gy = y + 1 < N && y > 0 ? Math.abs(L[i + N][0] - L[i - N][0]) : 0
    const centro = 1 - 0.5 * Math.hypot((x - N / 2) / (N / 2), (y - N / 2) / (N / 2)); dif[i] = (df + 0.5 * (gx + gy)) * (0.6 + 0.4 * centro) }
  // soglia di Otsu
  const mx = Math.max(...dif) || 1, H = new Array(64).fill(0); for (const v of dif) H[Math.min(63, Math.floor(v / mx * 63))]++
  let best = 0, soglia = 0.3, tot = N * N, sum = H.reduce((a, c, i) => a + c * i, 0), wB = 0, sB = 0
  for (let t = 0; t < 64; t++) { wB += H[t]; if (!wB) continue; const wF = tot - wB; if (!wF) break; sB += t * H[t]; const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) ** 2; if (v > best) { best = v; soglia = t / 63 } }
  let m = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) m[i] = +(dif[i] / mx > soglia)
  // chiudere i buchi piccoli: una dilatazione e un'erosione
  const dil = (a: Uint8Array, v: number) => { const b = new Uint8Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0, n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < N && Y < N) { s += a[Y * N + X]; n++ } } b[y * N + x] = +(v ? s > 0 : s === n) } return b }
  m = dil(dil(dil(dil(m, 1), 1), 0), 0)
  // la macchia giusta: grande, verso il centro, che tocca poco i bordi
  const { eti, aree } = componenti(m, N)
  let scelta = -1, voto = 0
  for (const [k, a] of aree) { if (a < N * N * 0.01) continue; let sx = 0, sy = 0, bordoN = 0; for (let i = 0; i < N * N; i++) if (eti[i] === k) { const x = i % N, y = (i / N) | 0; sx += x; sy += y; if (x <= bx + 1 || y <= by + 1 || x >= bx + bw - 2 || y >= by + bh - 2) bordoN++ }
    const c = 1 - Math.hypot(sx / a / N - 0.5, sy / a / N - 0.5) * 1.4, v = a * Math.max(0.1, c) / (1 + bordoN / Math.sqrt(a) * 2); if (v > voto) { voto = v; scelta = k } }
  if (scelta < 0) return null
  const S = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) S[i] = +(eti[i] === scelta)
  // riempire i buchi interni (tutto quello che dal bordo non si raggiunge)
  const fuori = new Uint8Array(N * N), st: number[] = []; for (let x = 0; x < N; x++) st.push(x, (N - 1) * N + x); for (let y = 0; y < N; y++) st.push(y * N, y * N + N - 1)
  while (st.length) { const i = st.pop()!; if (fuori[i] || S[i]) continue; fuori[i] = 1; const x = i % N, y = (i / N) | 0; if (x > 0) st.push(i - 1); if (x < N - 1) st.push(i + 1); if (y > 0) st.push(i - N); if (y < N - 1) st.push(i + N) }
  for (let i = 0; i < N * N; i++) S[i] = +!fuori[i]
  const area = S.reduce((a, b) => a + b, 0); if (area < N * N * 0.02 || area > N * N * 0.92) return null
  // il giudizio: se il «soggetto» riempie quasi tutto il quadro o sta incollato ai bordi, è una scena, non una cosa
  let tocca = 0, giroN = 0; for (let x = bx; x < bx + bw; x++) for (const y of [by + 1, by + bh - 2]) { giroN++; if (S[y * N + x]) tocca++ } for (let y = by; y < by + bh; y++) for (const x of [bx + 1, bx + bw - 2]) { giroN++; if (S[y * N + x]) tocca++ }
  if (area > bw * bh * 0.7 || tocca / giroN > 0.3) return null
  const s0 = S.findIndex(v => v === 1), soggetto = bordo((x, y) => x >= 0 && y >= 0 && x < N && y < N && !!S[y * N + x], s0 % N, (s0 / N) | 0, N)
  const D = spessore(S, N), parti = partiStrutturali(S, N)
  // 4. le linee interne: i bordi forti dentro la sagoma (lontani dal contorno)
  const E = new Uint8Array(N * N); let soglE = 0; const gs: number[] = []
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; if (!S[i] || D[i] < 6) continue; const g = Math.abs(L[i + 1][0] - L[i - 1][0]) + Math.abs(L[i + N][0] - L[i - N][0]); gs.push(g) }
  gs.sort((a, b) => a - b); soglE = gs[Math.floor(gs.length * 0.85)] ?? 1
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; if (!S[i] || D[i] < 6) continue; if (Math.abs(L[i + 1][0] - L[i - 1][0]) + Math.abs(L[i + N][0] - L[i - N][0]) > soglE) E[i] = 1 }
  const ce = componenti(E, N), linee: Pt[][] = []
  for (const [k, a] of [...ce.aree].sort((x, y) => y[1] - x[1]).slice(0, 12)) { if (a < 12) continue; linee.push(bordo((x, y) => x >= 0 && y >= 0 && x < N && y < N && ce.eti[y * N + x] === k, k % N, (k / N) | 0, N)) }
  return { soggetto, parti, linee, maschera: S, N, fiducia: +(best / (tot * tot) * 1e3).toFixed(3) }
}

/** le parti di struttura di una sagoma: i nuclei più spessi e le strozzature che li separano (collo, corpo, piede, anse) */
export function partiStrutturali(S: Uint8Array, N: number): ParteVista[] {
  const area = S.reduce((a, b) => a + b, 0); if (!area) return []
  // 2. le parti: nuclei (i punti più spessi, lontani tra loro) e crescita dal più spesso verso il sottile
  const D = spessore(S, N), Dm = Math.max(...D), nuclei: number[] = []
  const ord = [...Array(N * N).keys()].filter(i => S[i] && D[i] > Dm * 0.35).sort((a, b) => D[b] - D[a])
  for (const i of ord) { const x = i % N, y = (i / N) | 0; if (nuclei.every(j => Math.hypot(j % N - x, ((j / N) | 0) - y) * 3 > (D[i] + D[j]) * 1.05)) nuclei.push(i); if (nuclei.length >= 7) break }
  const P = new Int32Array(N * N).fill(-1); nuclei.forEach((j, k) => { P[j] = k })
  const coda = [...Array(N * N).keys()].filter(i => S[i]).sort((a, b) => D[b] - D[a])
  for (let giri = 0; giri < 4; giri++) for (const i of coda) { if (P[i] >= 0) continue; const x = i % N, y = (i / N) | 0; let b = -1, bd = -1; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (y + dy) * N + x + dx; if (x + dx >= 0 && y + dy >= 0 && x + dx < N && y + dy < N && P[k] >= 0 && D[k] > bd) { bd = D[k]; b = P[k] } } if (b >= 0) P[i] = b }
  // 3. le parti con un posto e un nome
  const parti: ParteVista[] = []
  nuclei.forEach((_, k) => { let n = 0, sx = 0, sy = 0, s0 = -1; for (let i = 0; i < N * N; i++) if (P[i] === k) { n++; sx += i % N; sy += (i / N) | 0; if (s0 < 0) s0 = i }
    if (n < area * 0.04) return
    parti.push({ nome: '', contorno: bordo((x, y) => x >= 0 && y >= 0 && x < N && y < N && P[y * N + x] === k, s0 % N, (s0 / N) | 0, N), cx: sx / n / N, cy: sy / n / N, area: n / area }) })
  const gc = parti.reduce((a, p) => [a[0] + p.cx * p.area, a[1] + p.cy * p.area], [0, 0])
  parti.sort((a, b) => b.area - a.area).forEach((p, i) => { if (i === 0) { p.nome = 'il corpo'; return }
    const dx = p.cx - gc[0], dy = p.cy - gc[1], dove = Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 'in alto' : 'in basso') : (dx < 0 ? 'a sinistra' : 'a destra')
    p.nome = `la parte ${dove}${p.area < 0.08 ? ', piccola' : ''}` })
  return parti
}

// ── la struttura: da più cose viste, le parti che tornano, assemblate ──
// Ogni parte vista si misura rispetto al corpo (il suo riquadro): dove sta, quanto è grande. Le parti di riferimenti diversi
// che stanno nello stesso posto sono la stessa parte; si tengono quelle che tornano in almeno metà dei riferimenti (la
// struttura vera della cosa) e si cancellano le altre (il di più: un ramo, un'ombra, la base). Ogni parte prende la sua
// forma più tipica e va nel suo posto medio: l'immagine mentale, assemblata.
export type ParteStrutturata = { nome: string; pts: Pt[]; chiuso: boolean; peso: number; volte: number }
export function struttura(visti: Visto[]): ParteStrutturata[] {
  const vs = visti.filter(v => v.parti.length); if (!vs.length) return []
  type Rel = { v: number; p: ParteVista; rx: number; ry: number; rs: number; dim: number }
  const rel: Rel[] = []
  vs.forEach((V, v) => { const c = V.parti[0], xs = c.contorno.map(q => q[0]), ys = c.contorno.map(q => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0 || 0.1, h = Math.max(...ys) - y0 || 0.1
    for (const p of V.parti) rel.push({ v, p, rx: (p.cx - x0) / w, ry: (p.cy - y0) / h, rs: Math.sqrt(p.area), dim: Math.max(w, h) }) })
  // gruppi: stessa posizione relativa e grandezza simile, al più una parte per riferimento
  const gruppi: Rel[][] = []
  for (const r of rel.sort((a, b) => b.p.area - a.p.area)) { const g = gruppi.find(G => !G.some(x => x.v === r.v) && Math.hypot(G[0].rx - r.rx, G[0].ry - r.ry) < 0.35 && Math.abs(G[0].rs - r.rs) < 0.3); if (g) g.push(r); else gruppi.push([r]) }
  const minimo = Math.max(1, Math.ceil(vs.length / 2))
  const tenuti = gruppi.filter(G => G.length >= minimo)
  // il corpo comune: grandezza e posto medi; ogni parte la sua forma più tipica (quella più vicina alla media), al suo posto
  const out: ParteStrutturata[] = []
  for (const G of tenuti) {
    const mx = G.reduce((a, x) => a + x.rx, 0) / G.length, my = G.reduce((a, x) => a + x.ry, 0) / G.length, ms = G.reduce((a, x) => a + x.rs, 0) / G.length
    const tip = G.reduce((b, x) => Math.hypot(x.rx - mx, x.ry - my) + Math.abs(x.rs - ms) < Math.hypot(b.rx - mx, b.ry - my) + Math.abs(b.rs - ms) ? x : b)
    const xs = tip.p.contorno.map(q => q[0]), ys = tip.p.contorno.map(q => q[1]), cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2, k = ms / (tip.rs || 1) * 0.64 / tip.dim
    const X = 0.18 + mx * 0.64, Y = 0.18 + my * 0.64
    out.push({ nome: tip.p.nome, pts: tip.p.contorno.map(q => [X + (q[0] - cx) * k, Y + (q[1] - cy) * k] as Pt), chiuso: true, peso: Math.min(1, ms * 1.5), volte: G.length })
  }
  return out
}
