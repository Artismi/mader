// Ridisegnare un'immagine come fa un pittore, a strati: prima le masse grandi (intere, anche dove poi verranno coperte),
// poi le forme medie, poi i dettagli e le luci. Ogni forma ha la sua sfumatura (il colore cambia dentro la forma come
// nell'immagine: è l'ombra e la luce), e si aggiunge una forma solo dove il disegno fatto finora sbaglia ancora.
// Niente modelli: sfocare, confrontare, riempire, misurare la sfumatura, seguire il bordo.
type Pt = [number, number]
export type Forma = { path: Pt[]; da: Pt; a: Pt; c1: [number, number, number]; c2: [number, number, number]; livello: number; alfa: number }
export type Ridisegno = { forme: Forma[]; W: number; H: number; errore: number; fondo: [number, number, number] }

const sfoca = (src: Float32Array, W: number, H: number, r: number) => { if (r < 1) return Float32Array.from(src)
  const t = new Float32Array(src.length), o = new Float32Array(src.length)
  for (let pass = 0; pass < 2; pass++) { const A = pass ? t : src, B = pass ? o : t
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) { let s = 0, n = 0
      for (let k = -r; k <= r; k++) { const X = pass ? x : Math.min(W - 1, Math.max(0, x + k)), Y = pass ? Math.min(H - 1, Math.max(0, y + k)) : y; s += A[(Y * W + X) * 3 + c]; n++ }
      B[(y * W + x) * 3 + c] = s / n } }
  return o }

const lab = (A: Float32Array) => { const B = new Float32Array(A.length), f = (t: number) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, lin = (v: number) => { v /= 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92 }
  for (let i = 0; i < A.length; i += 3) { const r = lin(A[i]), g = lin(A[i + 1]), b = lin(A[i + 2]), X = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505), Y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), Z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089)
    B[i] = 116 * Y - 16; B[i + 1] = 500 * (X - Y); B[i + 2] = 200 * (Y - Z) } return B }
/** il bordo esterno di una maschera (si segue il contorno girando sempre a destra) */
function bordo(M: Uint8Array, W: number, H: number): Pt[] {
  let s = -1; for (let i = 0; i < W * H; i++) if (M[i]) { s = i; break } if (s < 0) return []
  const at = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && M[y * W + x] === 1
  const D = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]
  let x = s % W, y = (s / W) | 0, d = 6; const out: Pt[] = [[x, y]], x0 = x, y0 = y
  for (let n = 0; n < W * H * 2; n++) { let k = 0; for (; k < 8; k++) { const dd = (d + 6 + k) % 8; if (at(x + D[dd][0], y + D[dd][1])) { d = dd; break } } if (k === 8) break
    x += D[d][0]; y += D[d][1]; if (x === x0 && y === y0) break; out.push([x, y]) }
  return out }
function semplifica(p: Pt[], eps: number): Pt[] { if (p.length < 4) return p
  const rdp = (a: number, b: number, o: number[]) => { let m = -1, mi = -1; const [x1, y1] = p[a], [x2, y2] = p[b], L = Math.hypot(x2 - x1, y2 - y1) || 1
    for (let i = a + 1; i < b; i++) { const d = Math.abs((x2 - x1) * (y1 - p[i][1]) - (x1 - p[i][0]) * (y2 - y1)) / L; if (d > m) { m = d; mi = i } }
    if (m > eps) { rdp(a, mi, o); o.push(mi); rdp(mi, b, o) } }
  const h = p.length >> 1, o = [0]; rdp(0, h, o); o.push(h); rdp(h, p.length - 1, o); o.push(p.length - 1); return o.map(i => p[i]) }

/** disegnare una forma (bordo lisciato con curve) con la sua sfumatura */
export function traccia(g: CanvasRenderingContext2D, f: Forma, k = 1) {
  const p = f.path, n = p.length; if (n < 3) return
  g.beginPath(); g.moveTo((p[0][0] + p[1][0]) / 2 * k, (p[0][1] + p[1][1]) / 2 * k)
  for (let i = 1; i <= n; i++) { const a = p[i % n], b = p[(i + 1) % n]; g.quadraticCurveTo(a[0] * k, a[1] * k, (a[0] + b[0]) / 2 * k, (a[1] + b[1]) / 2 * k) }
  g.closePath(); const gr = g.createLinearGradient(f.da[0] * k, f.da[1] * k, f.a[0] * k, f.a[1] * k), col = (c: number[]) => `rgba(${c.map(v => Math.round(Math.max(0, Math.min(255, v)))).join(',')},${f.alfa})`
  gr.addColorStop(0, col(f.c1)); gr.addColorStop(1, col(f.c2)); g.fillStyle = gr; g.fill() }

export function ridisegna(src: CanvasImageSource, w: number, h: number, o: { lato?: number; massimo?: number; livelli?: number } = {}): Ridisegno {
  const lato = o.lato ?? 256, k = lato / Math.max(w, h), W = Math.round(w * k), H = Math.round(h * k), massimo = o.massimo ?? 900
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true })!; g.drawImage(src, 0, 0, W, H)
  const px = g.getImageData(0, 0, W, H).data, I = new Float32Array(W * H * 3); for (let i = 0; i < W * H; i++) for (let c = 0; c < 3; c++) I[i * 3 + c] = px[i * 4 + c]
  // il fondo: il colore medio del bordo
  const fondo: [number, number, number] = [0, 0, 0]; let nb = 0; for (let x = 0; x < W; x++) for (const y of [0, H - 1]) { for (let c = 0; c < 3; c++) fondo[c] += I[(y * W + x) * 3 + c]; nb++ } for (let c = 0; c < 3; c++) fondo[c] /= nb
  const tela = document.createElement('canvas'); tela.width = W; tela.height = H; const t = tela.getContext('2d', { willReadFrequently: true })!; t.fillStyle = `rgb(${fondo.map(Math.round).join(',')})`; t.fillRect(0, 0, W, H)
  const forme: Forma[] = []
  // i livelli: dal largo al fine. Per ognuno: quanto sfocare, quanto può variare il colore dentro una forma, quanto deve essere grande, quanto deve sbagliare il disegno per meritare una forma
  const LIV = [{ r: 10, tol: 16, min: 0.012, err: 22 }, { r: 5, tol: 13, min: 0.003, err: 20 }, { r: 2, tol: 10, min: 0.0008, err: 15 }, { r: 1, tol: 7, min: 0.00015, err: 11 }].slice(0, o.livelli ?? 4)
  const errMap = () => { const d = t.getImageData(0, 0, W, H).data, E = new Float32Array(W * H); let tot = 0; for (let i = 0; i < W * H; i++) { const e = Math.hypot(d[i * 4] - I[i * 3], d[i * 4 + 1] - I[i * 3 + 1], d[i * 4 + 2] - I[i * 3 + 2]); E[i] = e; tot += e } return { E, media: tot / (W * H) } }
  for (let l = 0; l < LIV.length && forme.length < massimo; l++) {
    // le regioni si fanno nel colore come lo vede l'occhio (Lab): un verde spento e un grigio della stessa luce sono diversi
    const L = LIV[l], T = lab(sfoca(I, W, H, L.r)), { E } = errMap(), Es = new Float32Array(W * H)
    // l'errore guardato alla scala del livello (un pixel sbagliato da solo non conta)
    { const e3 = new Float32Array(W * H * 3); for (let i = 0; i < W * H; i++) e3[i * 3] = E[i]; const s = sfoca(e3, W, H, Math.max(1, L.r >> 1)); for (let i = 0; i < W * H; i++) Es[i] = s[i * 3] }
    const preso = new Uint8Array(W * H), cand: { M: Uint8Array; n: number; peso: number; ids: number[] }[] = []
    // le regioni: si cresce da un seme finché il colore (sfocato) resta vicino alla media della regione
    const ordine = Array.from({ length: W * H }, (_, i) => i).filter(i => Es[i] > L.err).sort((a, b) => Es[b] - Es[a])
    for (const s0 of ordine) { if (preso[s0]) continue
      const ids = [s0], m = [T[s0 * 3], T[s0 * 3 + 1], T[s0 * 3 + 2]]; preso[s0] = 1; let peso = 0
      for (let q = 0; q < ids.length; q++) { const i = ids[q], x = i % W, y = (i / W) | 0; peso += Es[i]
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (preso[j]) continue
          if (Math.hypot(T[j * 3] - m[0], T[j * 3 + 1] - m[1], T[j * 3 + 2] - m[2]) > L.tol) continue
          preso[j] = 1; ids.push(j); const n = ids.length; for (let c = 0; c < 3; c++) m[c] += (T[j * 3 + c] - m[c]) / n } }
      if (ids.length < L.min * W * H) { for (const i of ids) if (Es[i] <= L.err) preso[i] = 0; continue }
      const M = new Uint8Array(W * H); for (const i of ids) M[i] = 1
      cand.push({ M, n: ids.length, peso, ids }) }
    // prima le grandi: le piccole ci vanno sopra
    cand.sort((a, b) => b.n - a.n)
    for (const C of cand) { if (forme.length >= massimo) break
      // la forma intera: i buchi si riempiono (quello che sta nel buco verrà disegnato sopra, come una forma che continua sotto)
      const fuori = new Uint8Array(W * H), st: number[] = []; for (let x = 0; x < W; x++) for (const y of [0, H - 1]) { const i = y * W + x; if (!C.M[i] && !fuori[i]) { fuori[i] = 1; st.push(i) } } for (let y = 0; y < H; y++) for (const x of [0, W - 1]) { const i = y * W + x; if (!C.M[i] && !fuori[i]) { fuori[i] = 1; st.push(i) } }
      while (st.length) { const i = st.pop()!, x = i % W, y = (i / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (!fuori[j] && !C.M[j]) { fuori[j] = 1; st.push(j) } } }
      const P = Uint8Array.from(fuori, v => v ? 0 : 1)
      // la sfumatura: il colore come piano (c = a + bx + cy) sui pixel veri della forma, sull'immagine poco sfocata
      const Tf = l < 2 ? sfoca(I, W, H, 2) : I; let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, n = 0; const sc = [0, 0, 0], sxc = [0, 0, 0], syc = [0, 0, 0]
      for (const i of C.ids) { const x = i % W, y = (i / W) | 0; n++; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; for (let c = 0; c < 3; c++) { const v = Tf[i * 3 + c]; sc[c] += v; sxc[c] += x * v; syc[c] += y * v } }
      const mx = sx / n, my = sy / n, vxx = sxx / n - mx * mx, vyy = syy / n - my * my, vxy = sxy / n - mx * my, det = vxx * vyy - vxy * vxy || 1
      const G = [0, 1, 2].map(c => { const m = sc[c] / n, cx = sxc[c] / n - mx * m, cy = syc[c] / n - my * m; return { m, gx: (cx * vyy - cy * vxy) / det, gy: (cy * vxx - cx * vxy) / det } })
      let dx = G.reduce((s, q, c) => s + q.gx * [0.3, 0.59, 0.11][c], 0), dy = G.reduce((s, q, c) => s + q.gy * [0.3, 0.59, 0.11][c], 0); const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl
      let t0 = Infinity, t1 = -Infinity; for (const i of C.ids) { const v = (i % W - mx) * dx + (((i / W) | 0) - my) * dy; if (v < t0) t0 = v; if (v > t1) t1 = v }
      const colA = G.map(q => q.m + (q.gx * dx + q.gy * dy) * t0) as [number, number, number], colB = G.map(q => q.m + (q.gx * dx + q.gy * dy) * t1) as [number, number, number]
      // una forma che tocca il bordo del quadro continua oltre (così l'angolo resta pieno, senza aloni)
      const W2 = W + 6, H2 = H + 6, P2 = new Uint8Array(W2 * H2); for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) P2[y * W2 + x] = P[Math.min(H - 1, Math.max(0, y - 3)) * W + Math.min(W - 1, Math.max(0, x - 3))]
      const path = semplifica(bordo(P2, W2, H2), l < 2 ? 1.2 : 0.8).map(([x, y]) => [x - 3, y - 3] as Pt); if (path.length < 3) continue
      const f: Forma = { path, da: [mx + dx * t0, my + dy * t0], a: [mx + dx * t1, my + dy * t1], c1: colA, c2: colB, livello: l, alfa: 1 }
      traccia(t, f); forme.push(f) }
  }
  return { forme, W, H, errore: +errMap().media.toFixed(1), fondo }
}

export function rendiRidisegno(R: Ridisegno, lato: number): HTMLCanvasElement {
  const k = lato / Math.max(R.W, R.H), c = document.createElement('canvas'); c.width = Math.round(R.W * k); c.height = Math.round(R.H * k); const g = c.getContext('2d')!
  g.fillStyle = `rgb(${R.fondo.map(Math.round).join(',')})`; g.fillRect(0, 0, c.width, c.height); for (const f of R.forme) traccia(g, f, k); return c }

/** il codice: un SVG con una sfumatura per forma, a gruppi per livello */
export function svgDi(R: Ridisegno): string {
  const hex = (c: number[]) => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join(''), defs: string[] = [], gr: string[][] = [[], [], [], []]
  R.forme.forEach((f, i) => { const p = f.path, n = p.length; let d = `M${((p[0][0] + p[1][0]) / 2).toFixed(1)} ${((p[0][1] + p[1][1]) / 2).toFixed(1)}`
    for (let j = 1; j <= n; j++) { const a = p[j % n], b = p[(j + 1) % n]; d += `Q${a[0]} ${a[1]} ${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}` }
    defs.push(`<linearGradient id="g${i}" gradientUnits="userSpaceOnUse" x1="${f.da[0].toFixed(1)}" y1="${f.da[1].toFixed(1)}" x2="${f.a[0].toFixed(1)}" y2="${f.a[1].toFixed(1)}"><stop offset="0" stop-color="${hex(f.c1)}"/><stop offset="1" stop-color="${hex(f.c2)}"/></linearGradient>`)
    gr[f.livello].push(`<path d="${d}Z" fill="url(#g${i})"/>`) })
  const nomi = ['masse', 'forme', 'dettagli', 'luci e segni']
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${R.W} ${R.H}"><defs>${defs.join('')}</defs><rect width="100%" height="100%" fill="${hex(R.fondo)}"/>${gr.map((g, i) => g.length ? `<g id="${nomi[i]}">${g.join('')}</g>` : '').join('')}</svg>`
}
