// L'occhio vero: guarda la tavola finita (i pixel, non i livelli) come la guarda chi ha fatto le tavole del 25 novembre –
// 10 dicembre, e dice quanto le somiglia per costruzione (non per soggetto). Misura il fondo, il vuoto, la massa e la sua
// scala, i rettangoli (il segno della macchina: un'immagine incollata col suo riquadro), il taglio al vivo, il colore.
// Il confronto è con un corpus: le tavole storiche e quelle che Andrea approva (in positivo), le rifiutate (in negativo).
// Una sola implementazione, usata sia per misurare il corpus sia per giudicare le tavole nuove.

export type Pixels = { data: Uint8ClampedArray | Uint8Array; width: number; height: number }
export type Misure = Record<string, number>
export interface Corpus { n: number; media: Misure; sd: Misure; neg?: { n: number; media: Misure; sd: Misure } }

const W0 = 72, H0 = 90 // la tavola si guarda piccola, come un provino: la costruzione si vede meglio da lontano

/** da sRGB a Lab (D65) */
function lab(r: number, g: number, b: number): [number, number, number] {
  const f = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4) }
  const R = f(r), G = f(g), B = f(b)
  const X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047, Y = R * 0.2126 + G * 0.7152 + B * 0.0722, Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883
  const h = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)
  return [116 * h(Y) - 16, 500 * (h(X) - h(Y)), 200 * (h(Y) - h(Z))]
}

/** riduce a W0×H0 con la media dei pixel (l'immagine può essere di qualunque misura) */
function riduci(p: Pixels): Float32Array {
  const out = new Float32Array(W0 * H0 * 3), cnt = new Float32Array(W0 * H0)
  for (let y = 0; y < p.height; y++) { const Y = Math.min(H0 - 1, Math.floor(y * H0 / p.height))
    for (let x = 0; x < p.width; x++) { const X = Math.min(W0 - 1, Math.floor(x * W0 / p.width)), i = (y * p.width + x) * 4, o = Y * W0 + X
      out[o * 3] += p.data[i]; out[o * 3 + 1] += p.data[i + 1]; out[o * 3 + 2] += p.data[i + 2]; cnt[o]++ } }
  for (let o = 0; o < W0 * H0; o++) { const c = Math.max(1, cnt[o]); out[o * 3] /= c; out[o * 3 + 1] /= c; out[o * 3 + 2] /= c }
  return out
}

/** le misure di una tavola */
export function misura(p: Pixels): Misure {
  const rgb = riduci(p), N = W0 * H0
  const L = new Float32Array(N), A = new Float32Array(N), B = new Float32Array(N)
  for (let o = 0; o < N; o++) { const [l, a, b] = lab(rgb[o * 3], rgb[o * 3 + 1], rgb[o * 3 + 2]); L[o] = l; A[o] = a; B[o] = b }
  // il fondo: la mediana del bordo (il colore più comune ai margini)
  const bordo: number[] = []
  for (let x = 0; x < W0; x++) bordo.push(x, (H0 - 1) * W0 + x)
  for (let y = 0; y < H0; y++) bordo.push(y * W0, y * W0 + W0 - 1)
  const med = (v: number[]) => v.slice().sort((a, b) => a - b)[Math.floor(v.length / 2)]
  const bL = med(bordo.map(o => L[o])), bA = med(bordo.map(o => A[o])), bB = med(bordo.map(o => B[o]))
  // l'inchiostro: dove la tavola si stacca dal fondo
  const d = new Float32Array(N), ink = new Uint8Array(N)
  let nInk = 0, sx = 0, sy = 0
  for (let o = 0; o < N; o++) { d[o] = Math.hypot(L[o] - bL, A[o] - bA, B[o] - bB); if (d[o] > 16) { ink[o] = 1; nInk++; sx += o % W0; sy += Math.floor(o / W0) } }
  const m: Misure = {}
  m.inchiostro = nInk / N
  m.fondoLuce = bL / 100
  m.fondoCroma = Math.hypot(bA, bB) / 100
  // il fondo è un campo (uniforme) o è materia (varia)? la varianza del fondo stesso, dove non c'è inchiostro
  { let s = 0, s2 = 0, n = 0; for (let o = 0; o < N; o++) if (!ink[o]) { s += L[o]; s2 += L[o] * L[o]; n++ } m.fondoMateria = n ? Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2)) / 20 : 0 }
  // il vuoto: le celle (6×6) quasi senza inchiostro
  { let v = 0; const cx = W0 / 6, cy = H0 / 6
    for (let gy = 0; gy < 6; gy++) for (let gx = 0; gx < 6; gx++) { let n = 0, c = 0
      for (let y = Math.floor(gy * cy); y < Math.floor((gy + 1) * cy); y++) for (let x = Math.floor(gx * cx); x < Math.floor((gx + 1) * cx); x++) { n++; c += ink[y * W0 + x] }
      if (c / Math.max(1, n) < 0.06) v++ }
    m.vuoto = v / 36 }
  // dove sta la massa
  m.massaX = nInk ? sx / nInk / W0 : 0.5
  m.massaY = nInk ? sy / nInk / H0 : 0.5
  m.squilibrio = Math.hypot(m.massaX - 0.5, m.massaY - 0.5)
  // il taglio al vivo: inchiostro sul bordo
  m.vivo = bordo.reduce((t, o) => t + ink[o], 0) / bordo.length
  // le macchie (componenti connesse dell'inchiostro): la più grande, quante, il contrasto di scala, i rettangoli
  const lab2 = new Int32Array(N).fill(-1), aree: number[] = [], box: [number, number, number, number][] = []
  for (let o = 0; o < N; o++) if (ink[o] && lab2[o] < 0) {
    const k = aree.length, st = [o]; lab2[o] = k; let a = 0, x0 = W0, y0 = H0, x1 = 0, y1 = 0
    while (st.length) { const q = st.pop()!, x = q % W0, y = (q - x) / W0; a++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W0 || Y >= H0) continue; const q2 = Y * W0 + X; if (ink[q2] && lab2[q2] < 0) { lab2[q2] = k; st.push(q2) } } }
    aree.push(a); box.push([x0, y0, x1, y1]) }
  const ord = aree.map((a, k) => ({ a, k })).filter(x => x.a >= 3).sort((p, q) => q.a - p.a)
  m.macchie = Math.min(1, ord.length / 40)
  m.massa = ord.length ? ord[0].a / N : 0
  m.scala = ord.length > 1 ? Math.min(1, Math.log(ord[0].a / Math.max(3, ord[Math.min(ord.length - 1, 4)].a)) / Math.log(200)) : 0
  // rettangolarità: le macchie grandi che riempiono il loro riquadro e hanno lati diritti (un'immagine incollata)
  { let rett = 0, tot = 0
    for (const { a, k } of ord.slice(0, 6)) { if (a < N * 0.01) continue
      const [x0, y0, x1, y1] = box[k], bw = x1 - x0 + 1, bh = y1 - y0 + 1
      if (bw >= W0 - 1 && bh >= H0 - 1) continue // tutta la pagina: è il fondo che cambia, non un riquadro
      const pieno = a / (bw * bh)
      const lato = (n: number, at: (j: number) => number) => { let c = 0; for (let j = 0; j < n; j++) c += lab2[at(j)] === k ? 1 : 0; return c / n }
      const lati = [lato(bw, j => y0 * W0 + x0 + j), lato(bw, j => y1 * W0 + x0 + j), lato(bh, j => (y0 + j) * W0 + x0), lato(bh, j => (y0 + j) * W0 + x1)].filter(v => v > 0.85).length
      tot += a; if (pieno > 0.8 && lati >= 3) rett += a }
    m.rettangoli = tot ? rett / tot : 0 }
  // i riquadri: lati diritti lunghi (orizzontali o verticali) dentro la pagina, che non arrivano al bordo. Un fondo diviso in
  // due campi ha lati che vanno da bordo a bordo; un'immagine incollata ha quattro lati che si fermano prima
  { const W1 = 144, H1 = 180, lum = new Float32Array(W1 * H1)
    const acc = new Float32Array(W1 * H1), cnt = new Float32Array(W1 * H1)
    for (let y = 0; y < p.height; y++) { const Y = Math.min(H1 - 1, Math.floor(y * H1 / p.height)); for (let x = 0; x < p.width; x++) { const X = Math.min(W1 - 1, Math.floor(x * W1 / p.width)), i = (y * p.width + x) * 4; acc[Y * W1 + X] += 0.3 * p.data[i] + 0.59 * p.data[i + 1] + 0.11 * p.data[i + 2]; cnt[Y * W1 + X]++ } }
    for (let o = 0; o < W1 * H1; o++) lum[o] = acc[o] / Math.max(1, cnt[o])
    let lati = 0
    const corsa = (n: number, forte: (j: number) => boolean) => { let run = 0, inizio = 0, trovati = 0
      for (let j = 0; j <= n; j++) { if (j < n && forte(j)) { if (!run) inizio = j; run++ } else { if (run >= n * 0.2 && inizio > 2 && inizio + run < n - 3) trovati++; run = 0 } }
      return trovati }
    for (let y = 3; y < H1 - 4; y++) lati += corsa(W1, x => Math.abs(lum[(y + 1) * W1 + x] - lum[y * W1 + x]) > 14 && Math.abs(lum[(y + 1) * W1 + x] - lum[(y - 1) * W1 + x]) > 14)
    for (let x = 3; x < W1 - 4; x++) lati += corsa(H1, y => Math.abs(lum[y * W1 + x + 1] - lum[y * W1 + x]) > 14 && Math.abs(lum[y * W1 + x + 1] - lum[y * W1 + x - 1]) > 14)
    m.riquadri = Math.min(1, lati / 12) }
  // il colore: contrasto di luce, quante tinte vive, se c'è un accento (una tinta forte su poca superficie)
  { let s = 0, s2 = 0; for (let o = 0; o < N; o++) { s += L[o]; s2 += L[o] * L[o] } m.contrasto = Math.sqrt(Math.max(0, s2 / N - (s / N) ** 2)) / 40 }
  { const bins = new Array(12).fill(0); let nc = 0
    for (let o = 0; o < N; o++) { const c = Math.hypot(A[o], B[o]); if (c > 22) { bins[Math.floor(((Math.atan2(B[o], A[o]) + Math.PI) / (2 * Math.PI)) * 12) % 12]++; nc++ } }
    m.cromia = nc / N
    m.tinte = bins.filter(b => b > N * 0.02).length / 6
    m.accento = bins.some(b => b > N * 0.004 && b < N * 0.08) && nc < N * 0.5 ? 1 : 0 }
  return m
}

/** le statistiche di un insieme di misure */
export function statistiche(xs: Misure[]): { n: number; media: Misure; sd: Misure } {
  const media: Misure = {}, sd: Misure = {}
  const ks = Object.keys(xs[0] ?? {})
  for (const k of ks) { const v = xs.map(x => x[k]), mu = v.reduce((a, b) => a + b, 0) / v.length
    media[k] = mu; sd[k] = Math.max(0.04, Math.sqrt(v.reduce((a, b) => a + (b - mu) ** 2, 0) / v.length)) }
  return { n: xs.length, media, sd }
}

/** quanto pesa ogni misura nel giudizio: la costruzione (vuoto, massa, rettangoli, vivo) più del colore */
const PESO: Misure = { riquadri: 3, rettangoli: 2, vuoto: 1.5, massa: 1.5, scala: 1.2, vivo: 1, fondoCroma: 1, fondoMateria: 0.8, inchiostro: 1, macchie: 0.8, squilibrio: 0.6, contrasto: 0.8, cromia: 0.6, tinte: 0.5, accento: 0.4, fondoLuce: 0.3, massaX: 0.2, massaY: 0.3 }

/** il giudizio: 0..1, vicino al corpus buono e lontano da quello cattivo; con le misure più lontane, per dire perché */
export function giudica(m: Misure, C: Corpus): { voto: number; lontane: { k: string; z: number; dir: 'più' | 'meno' }[] } {
  let s = 0, w = 0; const zs: { k: string; z: number; dir: 'più' | 'meno' }[] = []
  for (const k of Object.keys(C.media)) { if (typeof m[k] !== 'number') continue
    const z = (m[k] - C.media[k]) / C.sd[k], p = PESO[k] ?? 0.5
    s += p * Math.min(9, z * z); w += p; zs.push({ k, z: Math.abs(z), dir: z > 0 ? 'più' : 'meno' }) }
  let voto = Math.exp(-0.5 * s / Math.max(1e-6, w))
  // il corpus cattivo: somigliargli toglie
  if (C.neg) { let s2 = 0, w2 = 0
    for (const k of Object.keys(C.neg.media)) { if (typeof m[k] !== 'number') continue; const z = (m[k] - C.neg.media[k]) / C.neg.sd[k], p = PESO[k] ?? 0.5; s2 += p * Math.min(9, z * z); w2 += p }
    voto *= 1 - 0.5 * Math.exp(-0.5 * s2 / Math.max(1e-6, w2)) }
  // i rettangoli sono un difetto in sé, comunque stia il corpus
  voto *= 1 - 0.6 * Math.min(1, Math.max(m.rettangoli ?? 0, (m.riquadri ?? 0) * 1.2))
  return { voto, lontane: zs.sort((a, b) => b.z - a.z).slice(0, 3) }
}

const NOMI: Record<string, [string, string]> = {
  rettangoli: ['ha figure chiuse nel loro riquadro', 'troppo libera'], riquadri: ['ha immagini incollate col loro rettangolo', 'nessun riquadro'], vuoto: ['troppo vuota', 'troppo piena'], massa: ['la figura è troppo grande', 'la figura è troppo piccola'],
  scala: ['troppo salto di scala', 'nessun salto di scala fra le cose'], vivo: ['troppo tagliata al bordo', 'niente tocca il bordo'], fondoCroma: ['fondo troppo acceso', 'fondo spento'],
  fondoMateria: ['fondo troppo agitato', 'fondo piatto, senza materia'], inchiostro: ['troppo inchiostro', 'poco inchiostro'], macchie: ['troppe cose sparse', 'troppo poche cose'],
  squilibrio: ['massa sbilanciata', 'tutto al centro'], contrasto: ['contrasto eccessivo', 'contrasto debole'], cromia: ['troppo colore', 'poco colore'], tinte: ['troppe tinte', 'una tinta sola'],
  accento: ['un accento di troppo', 'nessun accento'], fondoLuce: ['fondo troppo chiaro', 'fondo troppo scuro'], massaX: ['massa a destra', 'massa a sinistra'], massaY: ['massa in basso', 'massa in alto'],
}
/** perché, a parole */
export function perche(g: ReturnType<typeof giudica>): string { return g.lontane.filter(x => x.z > 1).map(x => NOMI[x.k]?.[x.dir === 'più' ? 0 : 1] ?? x.k).join(', ') || 'costruita come le tavole di riferimento' }

/** le misure di un canvas */
export function misuraCanvas(cv: HTMLCanvasElement): Misure {
  const k = Math.min(1, 240 / Math.max(cv.width, cv.height)), w = Math.max(1, Math.round(cv.width * k)), h = Math.max(1, Math.round(cv.height * k))
  const t = document.createElement('canvas'); t.width = w; t.height = h; const g = t.getContext('2d', { willReadFrequently: true })!; g.drawImage(cv, 0, 0, w, h)
  const id = g.getImageData(0, 0, w, h); return misura({ data: id.data, width: w, height: h })
}

let CORPUS: Corpus | null = null
/** il corpus: calcolato una volta dalle immagini di riferimento servite dall'app (public/corpus), poi tenuto */
export async function corpus(): Promise<Corpus | null> {
  if (CORPUS) return CORPUS
  try {
    const idx = await (await fetch('/corpus/indice.json')).json() as { buone: string[]; cattive?: string[] }
    const carica = async (u: string) => { const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d')!.drawImage(im, 0, 0); return misuraCanvas(c) }
    // i giudizi di Andrea (memoria/giudizi.json, portati dal giro come immagini): le approvate contano tre volte
    const GZ = typeof window !== 'undefined' ? (window as unknown as { __giudizi?: { buone?: string[]; cattive?: string[] } }).__giudizi : undefined
    const sue = await Promise.all((GZ?.buone ?? []).map(u => carica(u).catch(() => null))), sueNo = await Promise.all((GZ?.cattive ?? []).map(u => carica(u).catch(() => null)))
    const buone = [...await Promise.all(idx.buone.map(u => carica(`/corpus/${u}`).catch(() => null))), ...sue, ...sue, ...sue]
    const cattive = [...(idx.cattive ? await Promise.all(idx.cattive.map(u => carica(`/corpus/${u}`).catch(() => null))) : []), ...sueNo, ...sueNo]
    const B = buone.filter(Boolean) as Misure[], Cc = cattive.filter(Boolean) as Misure[]
    if (B.length < 10) return null
    CORPUS = { ...statistiche(B), ...(Cc.length >= 6 ? { neg: statistiche(Cc) } : {}) }
    return CORPUS
  } catch { return null }
}
