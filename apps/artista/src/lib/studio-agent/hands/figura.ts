// Capire una figura per parti e ridisegnarla col proprio tratto (non ricalcarla).
// Dal riferimento si prende solo quello che serve a capire: le parti (tubi dello scheletro), quanto sono lunghe e spesse,
// dove si attaccano, quali appoggiano a terra, dove il segno dell'originale è fitto (pelo, criniera, chioma). Poi si
// ridisegna: la sagoma rifatta dalle parti, la posa scelta piegando le parti attorno all'attacco, le parti coperte
// rifatte con quello che si sa delle parti sorelle (una zampa come le altre zampe, lunga fino a terra), il segno interno
// messo dove l'originale era fitto ma col tratto dell'abitante.
import { capisci, pulisciSagoma, type Forma } from './forme'
type Pt = [number, number]
type Tubo = Forma['tubi'][number]
export type Ruolo = 'corpo' | 'appoggio' | 'appendice' | 'tramite'
export type Parte = { t: Tubo; ruolo: Ruolo; /** l'indice del capo libero (0 o fine), -1 se nessuno */ libero: number }
export type Figura = { parti: Parte[]; N: number; fitto: Float32Array; terra: number; dice: string[]; /** la sagoma capita */ M: Uint8Array; /** a quale parte appartiene ogni punto della sagoma */ chi: Int16Array; /** dove va a finire, nella posa, un punto della figura capita */ muovi?: (p: Pt) => Pt }

const lung = (A: Pt[]) => A.reduce((s, p, i) => i ? s + Math.hypot(p[0] - A[i - 1][0], p[1] - A[i - 1][1]) : 0, 0)
const media = (a: number[]) => a.reduce((s, v) => s + v, 0) / (a.length || 1)

/** capire: le parti e il loro ruolo, guardando solo la geometria (niente nomi scritti per un animale) */
export function capisciFigura(M: Uint8Array, N: number, inchiostro?: Uint8Array): Figura {
  const F = capisci(M, N, { correggi: false }), dice: string[] = []
  // un capo è libero se lì vicino non comincia un'altra parte
  const vicino = (p: Pt, salta: number) => F.tubi.some((t, j) => j !== salta && [t.asse[0], t.asse[t.asse.length - 1]].some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 4))
  const massa = (t: Tubo) => media(t.larghezza) ** 2 * lung(t.asse)
  const corpo = F.tubi.reduce((b, t, i) => massa(t) > massa(F.tubi[b]) ? i : b, 0)
  let cy = 0; { const A = F.tubi[corpo].asse; cy = media(A.map(p => p[1])) }
  const parti: Parte[] = F.tubi.map((t, i) => {
    const a = t.asse, l0 = !vicino(a[0], i), l1 = !vicino(a[a.length - 1], i), libero = i === corpo ? -1 : l1 ? a.length - 1 : l0 ? 0 : -1
    if (i === corpo) return { t, ruolo: 'corpo', libero }
    if (libero < 0) return { t, ruolo: 'tramite', libero }
    const p = a[libero], q = a[libero ? Math.max(0, libero - 8) : Math.min(a.length - 1, 8)], dy = (p[1] - q[1]) / (Math.hypot(p[0] - q[0], p[1] - q[1]) || 1)
    return { t, ruolo: dy > 0.55 && p[1] > cy ? 'appoggio' : 'appendice', libero } })
  const app = parti.filter(p => p.ruolo === 'appoggio'), terra = app.length ? Math.max(...app.map(p => p.t.asse[p.libero][1] + p.t.larghezza[p.libero])) : N * 0.9
  dice.push(`${parti.length} parti: ${app.length} appoggiano a terra, ${parti.filter(p => p.ruolo === 'appendice').length} restano libere, il corpo è la più grossa`)
  // dove il segno dell'originale è fitto (lo si guarda, non lo si copia)
  const fitto = new Float32Array(N * N); if (inchiostro) { const r = 4; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (!M[y * N + x]) continue; let s = 0, n = 0; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < N && Y < N) { s += inchiostro[Y * N + X]; n++ } } fitto[y * N + x] = s / n } }
  // ogni punto della sagoma appartiene alla parte che lo spiega meglio (la più vicina, rispetto al suo spessore):
  // così piegando una parte si piega la sua carne, e la sagoma resta quella capita (anche dove lo scheletro non arriva)
  const Mp = pulisciSagoma(M, N), chi = new Int16Array(N * N).fill(-1)
  for (let i = 0; i < N * N; i++) { if (!Mp[i]) continue; const x = i % N, y = (i / N) | 0; let b = -1, bd = Infinity
    parti.forEach((P, pi) => { const A = P.t.asse, W = P.t.larghezza; for (let j = 0; j < A.length; j += 2) { const d = Math.hypot(A[j][0] - x, A[j][1] - y) - W[j] * 0.8; if (d < bd) { bd = d; b = pi } } })
    chi[i] = b }
  return { parti, N, fitto, terra, dice, M: Mp, chi }
}

/** rifare una parte coperta: si allunga lungo la sua direzione fino alla lunghezza delle sorelle (o fino a terra),
 *  e la fine prende il profilo di spessore delle sorelle intere (come si allarga una zampa) */
export function ricostruisci(G: Figura, vicinoA: Pt): string | null {
  const app = G.parti.filter(p => p.ruolo === 'appoggio' || p.ruolo === 'appendice')
  let bi = -1, bd = Infinity; G.parti.forEach((p, i) => { if (p.ruolo === 'corpo') return; const a = p.t.asse; for (const q of [a[0], a[a.length - 1]]) { const d = Math.hypot(q[0] - vicinoA[0], q[1] - vicinoA[1]); if (d < bd) { bd = d; bi = i } } })
  if (bi < 0) return null
  const P = G.parti[bi], a = P.t.asse, fineVicina = Math.hypot(a[a.length - 1][0] - vicinoA[0], a[a.length - 1][1] - vicinoA[1]) < Math.hypot(a[0][0] - vicinoA[0], a[0][1] - vicinoA[1])
  if (!fineVicina) { P.t.asse.reverse(); P.t.larghezza.reverse() }
  const A = P.t.asse, W = P.t.larghezza, p = A[A.length - 1], q = A[Math.max(0, A.length - 10)], l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, dir: Pt = [(p[0] - q[0]) / l, (p[1] - q[1]) / l]
  const sorelle = app.filter(s => s !== P && s.libero >= 0).map(s => { const sa = s.libero ? s.t.asse : s.t.asse.slice().reverse(), sw = s.libero ? s.t.larghezza : s.t.larghezza.slice().reverse(); return { A: sa, W: sw, dy: sa[sa.length - 1][1] - sa[0][1] } })
    .filter(s => { const n = s.A.length - 1, d0 = s.A[n], d1 = s.A[Math.max(0, n - 10)], ll = Math.hypot(d0[0] - d1[0], d0[1] - d1[1]) || 1; return ((d0[0] - d1[0]) * dir[0] + (d0[1] - d1[1]) * dir[1]) / ll > 0.5 })
  if (!sorelle.length) return null
  // quanto allungare: fino a terra se le sorelle ci arrivano, altrimenti quanto sono lunghe in media
  const quanto = dir[1] > 0.4 ? Math.max(0, (G.terra - media(sorelle.map(s => s.W[s.W.length - 1]))) - p[1]) / dir[1] : Math.max(0, media(sorelle.map(s => lung(s.A))) - lung(A))
  if (quanto < 2) return null
  // il profilo della fine: come cambia lo spessore nell'ultimo tratto delle sorelle, rispetto allo spessore prima
  const prof = (s: { W: number[] }, t: number) => { const n = s.W.length, base = media(s.W.slice(Math.floor(n * 0.5), Math.floor(n * 0.7))) || 1, i = Math.min(n - 1, Math.floor(n * 0.7 + t * (n * 0.3 - 1))); return s.W[i] / base }
  const w0 = media(W.slice(-6)), passi = Math.round(quanto)
  for (let s = 1; s <= passi; s++) { const t = s / passi; A.push([p[0] + dir[0] * s, p[1] + dir[1] * s]); W.push(w0 * media(sorelle.map(x => prof(x, t)))) }
  // la punta: le sorelle finiscono girando un poco in avanti (il piede); si fa lo stesso
  const avanti = media(sorelle.map(s => { const n = s.A.length - 1; return s.A[n][0] - s.A[Math.max(0, n - 4)][0] }))
  for (let s = 1; s <= Math.round(w0 * 1.2); s++) { const e = A[A.length - 1]; A.push([e[0] + Math.sign(avanti || 1) * 1, e[1] + 0.15]); W.push(W[W.length - 1] * 0.97) }
  P.libero = A.length - 1
  const pi = G.parti.indexOf(P), N = G.N; for (let j = 0; j < A.length; j++) { const [x, y] = A[j], w = W[j]; for (let yy = Math.floor(y - w); yy <= y + w; yy++) for (let xx = Math.floor(x - w); xx <= x + w; xx++) { if (xx < 0 || yy < 0 || xx >= N || yy >= N || (xx - x) ** 2 + (yy - y) ** 2 > w * w) continue; const i = yy * N + xx; if (!G.M[i]) { G.M[i] = 1; G.chi[i] = pi } } }
  return `la parte che finiva contro la cosa davanti la rifaccio io: la allungo di ${passi} lungo la sua direzione ${dir[1] > 0.4 ? 'fino a terra, dove poggiano le altre' : 'quanto le sorelle'}, e la fine si allarga e gira in avanti come fanno le altre`
}

/** la posa: le parti libere si piegano attorno al loro attacco (il passo alterna gli appoggi), e la figura può guardare dall'altra parte */
export function posa(G: Figura, o: { passo?: number; libere?: number; specchio?: boolean }, r: () => number): Figura {
  const N = G.N, cx = media(G.parti.flatMap(p => p.t.asse.map(q => q[0])))
  let alterna = 1
  const giri = G.parti.map(P => { const ang = P.ruolo === 'appoggio' ? (o.passo ?? 0) * (alterna = -alterna) : P.ruolo === 'appendice' ? (o.libere ?? 0) * (r() - 0.5) * 2 : 0
    const A = P.t.asse, att = P.libero > 0 ? A[0] : A[A.length - 1]; return { ang: P.libero >= 0 ? ang : 0, att } })
  const muovi = (pi: number, [x, y]: Pt): Pt => { const { ang, att } = giri[pi]; let X = x, Y = y; if (ang) { const c = Math.cos(ang), s = Math.sin(ang); X = att[0] + (x - att[0]) * c - (y - att[1]) * s; Y = att[1] + (x - att[0]) * s + (y - att[1]) * c } return [o.specchio ? 2 * cx - X : X, Y] }
  const parti = G.parti.map((P, pi) => ({ ...P, t: { asse: P.t.asse.map(q => muovi(pi, q)), larghezza: P.t.larghezza.slice() } }))
  // la carne segue la sua parte (si sposta ogni punto, a gocce di 2×2 per non lasciare buchi)
  const M = new Uint8Array(N * N), chi = new Int16Array(N * N).fill(-1), fitto = new Float32Array(N * N)
  for (let i = 0; i < N * N; i++) { if (!G.M[i] || G.chi[i] < 0) continue; const [X, Y] = muovi(G.chi[i], [i % N, (i / N) | 0])
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x = Math.round(X - 0.5) + dx, y = Math.round(Y - 0.5) + dy; if (x < 0 || y < 0 || x >= N || y >= N) continue; const j = y * N + x; M[j] = 1; chi[j] = G.chi[i]; fitto[j] = Math.max(fitto[j], G.fitto[i]) } }
  // per i dettagli: un punto qualunque segue la parte della carne su cui sta (la più vicina, se cade appena fuori)
  const parteDi = (p: Pt) => { const x0 = Math.round(p[0]), y0 = Math.round(p[1]); for (let rr = 0; rr < 6; rr++) for (let dy = -rr; dy <= rr; dy++) for (let dx = -rr; dx <= rr; dx++) { const x = x0 + dx, y = y0 + dy; if (x >= 0 && y >= 0 && x < N && y < N && G.chi[y * N + x] >= 0) return G.chi[y * N + x] } return -1 }
  const prima = G.muovi ?? ((p: Pt) => p)
  return { ...G, parti, M, chi, fitto, muovi: (p: Pt) => { const pi = parteDi(p); const q = pi >= 0 ? muovi(pi, p) : (o.specchio ? [2 * cx - p[0], p[1]] as Pt : p); return prima === undefined ? q : q } }
}

/** ridisegnare col proprio tratto: la sagoma dalle parti (un contorno unico), il segno interno dove l'originale era fitto */
export function ridisegnaFigura(G: Figura, S: number, st: { fondo?: string; pieno: string; linea: string; segno: string; spessore?: number }, r: () => number): HTMLCanvasElement {
  const N = G.N, k = S / N, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d')!
  if (st.fondo) { g.fillStyle = st.fondo; g.fillRect(0, 0, S, S) }
  // la sagoma capita, ingrandita liscia; il contorno è la stessa sagoma appena più larga, sotto
  const sag = (colore: string) => { const c = document.createElement('canvas'); c.width = c.height = N; const cg = c.getContext('2d')!, id = cg.createImageData(N, N), [R, Gr, B] = [1, 3, 5].map(q => parseInt(colore.slice(q, q + 2), 16)); for (let i = 0; i < N * N; i++) if (G.M[i]) { id.data[i * 4] = R; id.data[i * 4 + 1] = Gr; id.data[i * 4 + 2] = B; id.data[i * 4 + 3] = 255 } cg.putImageData(id, 0, 0)
    // liscia: si sfoca e si ritaglia a metà (il bordo a scalini diventa una curva)
    const big = document.createElement('canvas'); big.width = big.height = S; const bg = big.getContext('2d')!; bg.filter = `blur(${k * 0.9}px)`; bg.drawImage(c, 0, 0, S, S); const bd = bg.getImageData(0, 0, S, S); for (let i = 0; i < S * S; i++) { const a = bd.data[i * 4 + 3]; bd.data[i * 4 + 3] = a > 110 ? 255 : 0; if (a > 0) { bd.data[i * 4] = R; bd.data[i * 4 + 1] = Gr; bd.data[i * 4 + 2] = B } } bg.putImageData(bd, 0, 0); return big }
  const sp = (st.spessore ?? 1.4) * k, lin = sag(st.linea), pie = sag(st.pieno)
  for (let a = 0; a < 12; a++) g.drawImage(lin, Math.cos(a * Math.PI / 6) * sp, Math.sin(a * Math.PI / 6) * sp)
  g.drawImage(pie, 0, 0)
  // dentro: i segni dove l'originale era fitto, di traverso alla parte (come si incide il pelo), col tratto dell'abitante
  g.strokeStyle = st.segno; g.lineCap = 'round'
  // il segno va dove l'originale era più fitto del solito (non dappertutto)
  const fs: number[] = []; for (let i = 0; i < N * N; i++) if (G.M[i]) fs.push(G.fitto[i]); fs.sort((a, b) => a - b); const soglia = fs[Math.floor(fs.length * 0.55)] ?? 0, tetto = fs[Math.floor(fs.length * 0.95)] ?? 1
  for (const P of G.parti) { const A = P.t.asse, W = P.t.larghezza
    for (let i = 1; i < A.length; i += 1) { const [x, y] = A[i], dx = A[i][0] - A[i - 1][0], dy = A[i][1] - A[i - 1][1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l
      for (let j = 0; j < 3; j++) { const off = (r() * 2 - 1) * W[i] * 0.85, px = x + nx * off, py = y + ny * off, f = G.fitto[Math.min(N - 1, Math.max(0, Math.round(py))) * N + Math.min(N - 1, Math.max(0, Math.round(px)))]
        if (r() > (f - soglia) / Math.max(1e-3, tetto - soglia) * 1.2 || !G.M[Math.min(N - 1, Math.max(0, Math.round(py))) * N + Math.min(N - 1, Math.max(0, Math.round(px)))]) continue
        // un segno corto, verso il fuori della parte, appena storto
        const L = W[i] * (0.25 + r() * 0.35), sgn = Math.sign(off) || 1, a = Math.atan2(ny * sgn, nx * sgn) + (r() - 0.5) * 0.6
        g.lineWidth = (0.5 + r() * 0.6) * k; g.beginPath(); g.moveTo(px * k, py * k); g.quadraticCurveTo((px + Math.cos(a) * L * 0.5 + dx / l * L * 0.3) * k, (py + Math.sin(a) * L * 0.5 + dy / l * L * 0.3) * k, (px + Math.cos(a) * L) * k, (py + Math.sin(a) * L) * k); g.stroke() } }
    // e una linea lungo la parte, a un terzo dello spessore: dice il volume (il muscolo, la piega)
    if (P.ruolo !== 'corpo' && A.length > 8) { g.lineWidth = 0.8 * k; g.beginPath(); for (let i = 2; i < A.length - 2; i++) { const dx = A[i + 1][0] - A[i - 1][0], dy = A[i + 1][1] - A[i - 1][1], l = Math.hypot(dx, dy) || 1, X = A[i][0] - dy / l * W[i] * 0.35, Y = A[i][1] + dx / l * W[i] * 0.35; i === 2 ? g.moveTo(X * k, Y * k) : g.lineTo(X * k, Y * k) } g.stroke() } }
  return cv
}
