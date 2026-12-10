/**
 * Sapere che cosa si guarda. Chi disegna un vaso sa com'è fatto un vaso: tornito attorno a un asse, simmetrico, con
 * un'imboccatura ovale, un collo, una pancia, un piede, a volte due anse uguali. Dal riferimento prende solo quello che
 * distingue QUEL vaso (il profilo: quanto è largo a ogni altezza), poi lo disegna da vaso: il profilo lisciato e rispecchiato,
 * l'imboccatura come ellisse, un'ansa sola ripetuta uguale dall'altra parte, il volume come quello di un cilindro con la luce
 * da dove viene. Le macchie, i riflessi e le storture della foto non sono del vaso, e spariscono. Non si copia: si capisce.
 *
 * Gli schemi: TORNITO (vasi, anfore, bottiglie, brocche, coppe, colonne…); poi BILATERALE (una foglia, un volto, un animale
 * di fronte) e RADIALE (un fiore, una ruota) con lo stesso principio.
 */
type Pt = [number, number]
export type Schema = 'tornito' | 'bilaterale' | 'radiale' | 'libero'
const TORNITI = /^(vas|anfor|bottigli|brocc|copp|calic|bicchier|tazz|caraff|urn|ampoll|orci|lampad|colonn|bocc|giar|pentol|teier|vaso|amphora|vase|bottle|jug|cup|urn|jar|pot|teapot)/i
export function schemaDi(cosa: string, simmetria: number): Schema { if (TORNITI.test(cosa)) return 'tornito'; if (simmetria > 0.9) return 'bilaterale'; return 'libero' }

/** quanto una maschera è simmetrica attorno all'asse verticale migliore (0..1), e dove sta l'asse */
export function simmetria(M: Uint8Array, N: number): { valore: number; asse: number } {
  let best = { valore: 0, asse: N / 2 }
  let x0 = N, x1 = 0; for (let i = 0; i < N * N; i++) if (M[i]) { const x = i % N; if (x < x0) x0 = x; if (x > x1) x1 = x }
  for (let a2 = (x0 + x1) - 8; a2 <= (x0 + x1) + 8; a2++) { let inter = 0, uni = 0
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const xr = a2 - x; const p = M[y * N + x], q = xr >= 0 && xr < N ? M[y * N + xr] : 0; if (p && q) inter++; if (p || q) uni++ }
    const v = uni ? inter / uni : 0; if (v > best.valore) best = { valore: v, asse: a2 / 2 } }
  return best
}

export type Vaso = { asse: number; top: number; bottom: number; profilo: { y: number; r: number }[]; bocca: { y: number; rx: number; ry: number }; ansa: Pt[] | null; luce: number }
/** capire un vaso dalla sua sagoma: il profilo (senza le anse), l'imboccatura, un'ansa */
export function capisciVaso(M: Uint8Array, N: number, luce = -1): Vaso | null {
  // prima di tutto: è davvero una cosa tornita? Una sagoma che riempie tutto il suo rettangolo con i fianchi dritti è un foglio, non un vaso
  { let x0 = N, x1 = 0, y0 = N, y1 = 0, n = 0; for (let i = 0; i < N * N; i++) if (M[i]) { n++; const x = i % N, y = (i / N) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
    if (n / ((x1 - x0 + 1) * (y1 - y0 + 1)) > 0.9 || (x1 - x0) > (y1 - y0) * 1.6) return null }
  const { asse } = simmetria(M, N), righe: { y: number; r: number }[] = []
  let top = -1, bottom = -1
  for (let y = 0; y < N; y++) {
    // il corpo a questa altezza: il tratto pieno che contiene l'asse (le anse stanno fuori, staccate)
    const xa = Math.round(asse); if (!M[y * N + xa]) { if (top >= 0 && bottom < 0 && righe.length > 4) { /* un vuoto sull'asse: si salta */ } continue }
    let l = xa, r = xa; while (l > 0 && M[y * N + l - 1]) l--; while (r < N - 1 && M[y * N + r + 1]) r++
    if (top < 0) top = y; bottom = y; righe.push({ y, r: (r - l + 1) / 2 })
  }
  if (righe.length < 10) return null
  // il profilo: la mediana su una finestra (via i dentini) e poi una media (liscio), su punti a passo regolare
  const med = righe.map((p, i) => { const w = righe.slice(Math.max(0, i - 3), i + 4).map(q => q.r).sort((a, b) => a - b); return { y: p.y, r: w[w.length >> 1] } })
  const liscio = med.map((p, i) => { const w = med.slice(Math.max(0, i - 4), i + 5); return { y: p.y, r: w.reduce((t, q) => t + q.r, 0) / w.length } })
  const passo = Math.max(1, Math.floor(liscio.length / 40)), profilo = liscio.filter((_, i) => i % passo === 0 || i === liscio.length - 1)
  // l'imboccatura: un'ellisse larga quanto il profilo in cima, schiacciata dalla prospettiva (un vaso si guarda poco dall'alto)
  const bocca = { y: profilo[0].y, rx: profilo[0].r, ry: Math.max(1.5, profilo[0].r * 0.22) }
  // l'ansa: i punti pieni fuori dal corpo, dalla parte dove ce ne sono di più; si tiene il loro bordo esterno
  const fuori = (lato: 1 | -1) => { const pts: Pt[] = []; for (const p of righe) { const x0 = Math.round(asse + lato * (p.r + 2)); for (let k = 0; k < N * 0.4; k++) { const x = x0 + lato * k; if (x < 0 || x >= N) break; if (M[p.y * N + x]) { pts.push([x, p.y]); break } } } return pts }
  const dx = fuori(1), sx = fuori(-1), lato = dx.length >= sx.length ? dx : sx
  const ansa = lato.length > righe.length * 0.12 ? lato.map(([x, y]) => [Math.abs(x - asse), y] as Pt) : null
  return { asse, top, bottom, profilo, bocca, ansa, luce }
}

/** disegnare il vaso capito: simmetrico, liscio, col volume di un solido tornito */
export function disegnaVaso(V: Vaso, S: number, colore: string, o: { scuro?: string; chiaro?: string; linea?: string; N: number }): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d')!
  const h = V.bottom - V.top || 1, rmax = Math.max(...V.profilo.map(p => p.r)), k = S * 0.82 / Math.max(h, rmax * 2.6), cx = S / 2, cy0 = (S - h * k) / 2
  const Y = (y: number) => cy0 + (y - V.top) * k, R = (r: number) => r * k
  // la sagoma: il profilo da una parte, poi lo stesso rispecchiato
  const corpo = () => { g.beginPath(); V.profilo.forEach((p, i) => i ? g.lineTo(cx + R(p.r), Y(p.y)) : g.moveTo(cx + R(p.r), Y(p.y))); for (const p of V.profilo.slice().reverse()) g.lineTo(cx - R(p.r), Y(p.y)); g.closePath() }
  // il volume: un gradiente orizzontale come su un cilindro, con la luce da un lato
  const gr = g.createLinearGradient(cx - R(rmax), 0, cx + R(rmax), 0), L = V.luce < 0
  gr.addColorStop(0, L ? (o.chiaro ?? colore) : (o.scuro ?? colore)); gr.addColorStop(L ? 0.3 : 0.7, colore); gr.addColorStop(1, L ? (o.scuro ?? colore) : (o.chiaro ?? colore))
  // le anse, uguali dalle due parti, dietro il corpo
  if (V.ansa) for (const lato of [1, -1]) { g.beginPath(); V.ansa.forEach(([x, y], i) => i ? g.lineTo(cx + lato * R(x), Y(y)) : g.moveTo(cx + lato * R(x), Y(y))); g.strokeStyle = o.scuro ?? colore; g.lineWidth = Math.max(3, S * 0.022); g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke() }
  corpo(); g.fillStyle = gr; g.fill(); g.strokeStyle = o.linea ?? '#141414'; g.lineWidth = Math.max(1, S * 0.004); g.stroke()
  // l'imboccatura: un'ellisse scura dentro, col bordo
  g.beginPath(); g.ellipse(cx, Y(V.bocca.y), R(V.bocca.rx), R(V.bocca.ry), 0, 0, Math.PI * 2); g.fillStyle = o.scuro ?? '#222'; g.fill(); g.stroke()
  return cv
}

// ── capire per inventare: il vaso capito è un insieme di numeri con cui giocare ──
// Lo schema non pulisce soltanto: dà le manopole. Il profilo, l'imboccatura e le anse si possono esagerare (la caricatura:
// quello che rende QUESTO vaso diverso dal vaso medio, spinto oltre), incrociare (la pancia di uno e il collo di un altro),
// rompere (la simmetria rotta apposta), prendere da un'altra cosa (la metafora: il profilo di un cavallo, di un cervello),
// ripetere (impilati, uno dentro l'altro). Quanto spingere lo decide la creatività di chi disegna.
const campiona = (V: Vaso, n = 48) => Array.from({ length: n }, (_, i) => { const y = V.top + (V.bottom - V.top) * i / (n - 1); const p = V.profilo.reduce((b, q) => Math.abs(q.y - y) < Math.abs(b.y - y) ? q : b); return p.r / Math.max(1, (V.bottom - V.top)) })
const daRaggi = (base: Vaso, R: number[]): Vaso => { const h = base.bottom - base.top; return { ...base, profilo: R.map((r, i) => ({ y: base.top + h * i / (R.length - 1), r: Math.max(0.5, r * h) })), bocca: { ...base.bocca, rx: Math.max(1, R[0] * h), ry: Math.max(1, R[0] * h * 0.22) } } }
export function caricatura(V: Vaso, tutti: Vaso[], quanto: number): Vaso { const m = tutti.map(x => campiona(x)), med = m[0].map((_, i) => m.reduce((a, x) => a + x[i], 0) / m.length), mio = campiona(V); return daRaggi(V, mio.map((r, i) => med[i] + (r - med[i]) * (1 + quanto * 2.5))) }
export function incrocia(A: Vaso, B: Vaso, dove = 0.45): Vaso { const a = campiona(A), b = campiona(B), n = a.length, k = Math.round(n * dove); return { ...daRaggi(A, a.map((r, i) => i < k ? b[i] * (a[k] / Math.max(1e-3, b[k])) : r)), ansa: B.ansa } }
export function metafora(V: Vaso, M: Uint8Array, N: number): Vaso { const righe: number[] = []; for (let y = 0; y < N; y++) { let l = -1, r = -1; for (let x = 0; x < N; x++) if (M[y * N + x]) { if (l < 0) l = x; r = x } if (l >= 0) righe.push((r - l + 1) / 2) } const h = righe.length || 1, R = Array.from({ length: 48 }, (_, i) => (righe[Math.floor(i / 47 * (h - 1))] ?? 1) / h); return { ...daRaggi(V, R), ansa: null } }
/** la simmetria rotta: il lato sinistro di un vaso, il destro di un altro */
export function disegnaRotto(A: Vaso, B: Vaso, S: number, colore: string, scuro: string): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d')!, a = campiona(A), b = campiona(B), n = a.length, H = S * 0.8, cx = S / 2, y0 = S * 0.1
  g.beginPath(); a.forEach((r, i) => i ? g.lineTo(cx - r * H, y0 + H * i / (n - 1)) : g.moveTo(cx - r * H, y0)); for (let i = n - 1; i >= 0; i--) g.lineTo(cx + b[i] * H, y0 + H * i / (n - 1)); g.closePath()
  const gr = g.createLinearGradient(cx - H * 0.4, 0, cx + H * 0.4, 0); gr.addColorStop(0, scuro); gr.addColorStop(0.35, colore); gr.addColorStop(1, scuro); g.fillStyle = gr; g.fill(); g.strokeStyle = '#141414'; g.lineWidth = 1.2; g.stroke()
  return cv
}
