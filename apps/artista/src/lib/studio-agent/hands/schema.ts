// Lo schema di una cosa: quello che un abitante sa di come è fatta, imparato guardando. Non è un'immagine: è un albero di
// parti, e per ogni parte la sua forma (il contorno, nel suo sistema: centro, asse, lunghezza), dove si attacca alla madre
// (a che punto e con che angolo, nel sistema della madre), quanto è grande rispetto al corpo, il suo tono e i suoi segni
// (occhi, pieghe, pelo: nel sistema della parte). E cosa si sa fare con la cosa: dove si tiene, dove poggia.
// Ogni immagine guardata diventa un esemplare; gli esemplari si confrontano parte per parte (quale parte corrisponde a
// quale) e da lì lo schema sa quanto ogni parte può girare o cambiare. Per disegnare non serve più l'immagine: si prende
// l'esemplare più tipico e lo si mette nella posa che si vuole, dentro (o oltre, se si osa) la varietà vista.
import type { Parti } from './parti'
type Pt = [number, number]
export type ParteSchema = { id: number; madre: number; forma: Pt[]; /** i vuoti dentro la parte (fra le zampe, dentro un'ansa) */ buchi?: Pt[][]; a: number; b: number; /** dove si attacca, nel sistema della madre */ attacco: Pt; /** l'angolo rispetto alla madre */ ang: number; tono: number; segni: Pt[][] }
export type Esemplare = { parti: ParteSchema[]; radice: number; fonte: string; /** la sagoma piccola (24×24, nella sua scatola), per confrontare gli esemplari */ sagoma?: number[] }
export type Schema = { cosa: string; esemplari: Esemplare[]; corrisp: number[][]; varieta: { ang: number; scala: number }[]; prove: number }

const rot = ([x, y]: Pt, a: number): Pt => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]
const media = (a: number[]) => a.reduce((s, v) => s + v, 0) / (a.length || 1)
const sd = (a: number[]) => { const m = media(a); return Math.sqrt(media(a.map(v => (v - m) ** 2))) }
const angd = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b))

function contornoParte(P: Parti, id: number, lab?: Int16Array): Pt[] {
  const N = P.N, LB = lab ?? P.lab, M = (x: number, y: number) => x >= 0 && y >= 0 && x < N && y < N && LB[y * N + x] === id
  let s = -1; for (let i = 0; i < N * N; i++) if (LB[i] === id) { s = i; break } if (s < 0) return []
  const D = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]; let x = s % N, y = (s / N) | 0, d = 6; const out: Pt[] = [[x, y]], x0 = x, y0 = y
  for (let n = 0; n < N * N; n++) { let k = 0; for (; k < 8; k++) { const dd = (d + 6 + k) % 8; if (M(x + D[dd][0], y + D[dd][1])) { d = dd; break } } if (k === 8) break; x += D[d][0]; y += D[d][1]; if (x === x0 && y === y0) break; out.push([x, y]) }
  // ricampionato a 32 punti (la forma, non i pixel)
  const L: number[] = [0]; for (let i = 1; i < out.length; i++) L.push(L[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1])); const tot = L[L.length - 1] || 1, res: Pt[] = []
  for (let q = 0; q < 32; q++) { const t = q / 32 * tot; let j = 0; while (j < L.length - 1 && L[j + 1] < t) j++; res.push(out[j]) } return res
}

/** un esemplare da una figura capita: tutto nel sistema del corpo (lungo 1), girato in modo che il davanti sia a destra */
export function esemplareDa(P: Parti, tono: Float32Array, segni: { pts: Pt[] }[], fonte: string): Esemplare {
  const R = P.parti[P.radice], N = P.N
  // il davanti: dove sta la parte libera più grande (la testa, di solito); se è a sinistra, si specchia
  const figlie = P.parti.filter(p => p.madre === P.radice), grande = figlie.sort((a, b) => b.area - a.area)[0], spec = grande && grande.c[0] < R.c[0] ? -1 : 1
  const asseC = 0 // (si tiene l'orizzonte dell'immagine: la cosa sta come stava, solo col davanti a destra)
  const scala = 1 / Math.max(1, R.a * 2)
  const nel = ([x, y]: Pt): Pt => { const p = rot([(x - R.c[0]) * spec, y - R.c[1]], -asseC * spec); return [p[0] * scala, p[1] * scala] }
  const parti: ParteSchema[] = P.parti.map(p => {
    const c = nel(p.c), ang = (spec > 0 ? p.ang : Math.PI - p.ang) - asseC, forma = contornoParte(P, p.id).map(q => { const z = nel(q); return rot([z[0] - c[0], z[1] - c[1]], -ang) })
    let t = 0, n = 0; for (let i = 0; i < N * N; i++) if (P.lab[i] === p.id) { t += tono[i]; n++ }
    // i vuoti dentro la parte: i pezzi di non-parte che dal bordo del foglio non si raggiungono passando fuori dalla parte
    const fuori = new Uint8Array(N * N), st: number[] = []; for (let i = 0; i < N; i++) for (const j of [i, (N - 1) * N + i, i * N, i * N + N - 1]) if (P.lab[j] !== p.id && !fuori[j]) { fuori[j] = 1; st.push(j) }
    while (st.length) { const j = st.pop()!, x = j % N, y = (j / N) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const q = Y * N + X; if (!fuori[q] && P.lab[q] !== p.id) { fuori[q] = 1; st.push(q) } } }
    const hl = new Int16Array(N * N).fill(-1); let nb = 0; for (let i = 0; i < N * N; i++) if (!fuori[i] && P.lab[i] !== p.id && hl[i] < 0) { const s2 = [i]; hl[i] = nb; let c = 0; while (s2.length) { const j = s2.pop()!; c++; const x = j % N, y = (j / N) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const q = Y * N + X; if (!fuori[q] && P.lab[q] !== p.id && hl[q] < 0) { hl[q] = nb; s2.push(q) } } } if (c < n * 0.02) for (let j = 0; j < N * N; j++) if (hl[j] === nb) hl[j] = -2; nb++ }
    const sg = segni.filter(s => { const m = s.pts[s.pts.length >> 1]; return P.lab[Math.round(m[1]) * N + Math.round(m[0])] === p.id }).slice(0, 12).map(s => s.pts.filter((_, i) => i % 2 === 0).map(q => { const z = nel(q); return rot([z[0] - c[0], z[1] - c[1]], -ang) }))
    const buchi = Array.from({ length: nb }, (_, b) => contornoParte(P, b, hl).map(q => { const z = nel(q); return rot([z[0] - c[0], z[1] - c[1]], -ang) })).filter(b => b.length > 4)
    return { id: p.id, madre: p.madre, forma, buchi, a: p.a * scala, b: p.b * scala, attacco: c, ang, tono: n ? t / n : 0.6, segni: sg } })
  // l'attacco e l'angolo nel sistema della madre
  // (dalle posizioni assolute, copiate prima: la madre potrebbe essere già stata resa relativa)
  const assC = parti.map(p => p.attacco), assA = parti.map(p => p.ang)
  for (const p of parti) if (p.madre >= 0) { p.attacco = rot([assC[p.id][0] - assC[p.madre][0], assC[p.id][1] - assC[p.madre][1]], -assA[p.madre]); p.ang = angd(assA[p.id], assA[p.madre]) }
  // la sagoma piccola, col davanti a destra
  let x0 = N, x1 = 0, y0 = N, y1 = 0; for (let i = 0; i < N * N; i++) if (P.M[i]) { const x = i % N, y = (i / N) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  // (la proporzione conta: un cavallo è più lungo che alto; si centra e si scala sul lato più lungo)
  const L = Math.max(x1 - x0, y1 - y0) || 1, mx = (x0 + x1) / 2, my = (y0 + y1) / 2
  const sagoma = Array.from({ length: 24 * 24 }, (_, j) => { const u = (j % 24 + 0.5) / 24 - 0.5, v = (Math.floor(j / 24) + 0.5) / 24 - 0.5, x = Math.round(mx + (spec > 0 ? u : -u) * L), y = Math.round(my + v * L); return x >= 0 && y >= 0 && x < N && y < N && P.M[y * N + x] ? 1 : 0 })
  return { parti, radice: P.radice, fonte, sagoma }
}
const iou = (a?: number[], b?: number[]) => { if (!a || !b) return 0; let i = 0, u = 0; for (let k = 0; k < a.length; k++) { if (a[k] && b[k]) i++; if (a[k] || b[k]) u++ } return u ? i / u : 0 }

/** quale parte di un esemplare corrisponde a quale del primo: stessa madre corrispondente, posto e grandezza più vicini */
function corrispondi(A: Esemplare, B: Esemplare): number[] {
  const m = A.parti.map(() => -1); m[A.radice] = B.radice; const usate = new Set([B.radice])
  const coda = [A.radice]; while (coda.length) { const pa = coda.shift()!, pb = m[pa]; const fa = A.parti.filter(p => p.madre === pa), fb = B.parti.filter(p => p.madre === pb && !usate.has(p.id))
    const coppie = fa.flatMap(x => fb.map(y => ({ x, y, c: Math.hypot(x.attacco[0] - y.attacco[0], x.attacco[1] - y.attacco[1]) + Math.abs(Math.log((x.a || 1e-3) / (y.a || 1e-3))) * 0.3 }))).sort((p, q) => p.c - q.c)
    for (const { x, y, c } of coppie) if (m[x.id] < 0 && !usate.has(y.id) && c < 0.8) { m[x.id] = y.id; usate.add(y.id); coda.push(x.id) } }
  return m
}

/** imparare: aggiungere un esemplare, rifare le corrispondenze e la varietà (quanto ogni parte gira e cresce) */
export function impara(S: Schema | null, E: Esemplare, cosa: string): Schema {
  const s: Schema = S ?? { cosa, esemplari: [], corrisp: [], varieta: [], prove: 0 }
  s.esemplari.push(E)
  // l'esemplare tipico: quello che corrisponde meglio a tutti gli altri (il centro di quello che si è visto)
  // (per sagoma: il cavallo tipico è quello che somiglia di più agli altri cavalli visti)
  const punt = s.esemplari.map(A => s.esemplari.reduce((t, B) => t + (A === B ? 0 : iou(A.sagoma, B.sagoma) + 0.03 * corrispondi(A, B).filter(x => x >= 0).length / A.parti.length), 0))
  const tipico = punt.indexOf(Math.max(...punt)); if (tipico > 0) { const [t] = s.esemplari.splice(tipico, 1); s.esemplari.unshift(t) }
  const T = s.esemplari[0]; s.corrisp = s.esemplari.map(B => corrispondi(T, B))
  // la varietà si misura solo su quelli che somigliano al tipico (un cavallo cubista non dice come si piega una zampa)
  s.varieta = T.parti.map(p => { const angs: number[] = [], sc: number[] = []; s.esemplari.forEach((B, k) => { if (k && iou(T.sagoma, B.sagoma) < 0.45) return; const j = s.corrisp[k][p.id]; if (j >= 0) { angs.push(angd(B.parti[j].ang, p.ang)); sc.push(B.parti[j].a / (p.a || 1e-3)) } }); return { ang: Math.max(0.08, sd(angs)), scala: Math.max(0.04, sd(sc.map(Math.log))) } })
  return s
}

/** immaginare la cosa: l'esemplare tipico nella posa scelta (angoli in più per parte, in unità della varietà vista) e alla
 *  grandezza voluta; ne esce una figura capita (parti, tono, segni) pronta per la mano, in una griglia N×N */
export function immagina(S: Schema, posa: Record<number, number>, N: number, o: { osa?: number; specchio?: boolean } = {}): { P: Parti; tono: Float32Array; segni: { pts: Pt[]; w: number[] }[] } {
  const T = S.esemplari[0], osa = o.osa ?? 1
  // la posizione assoluta di ogni parte (dal corpo in fuori)
  const abs = T.parti.map(() => ({ c: [0, 0] as Pt, ang: 0 })), ordine = [T.radice]; for (let i = 0; i < ordine.length; i++) for (const p of T.parti) if (p.madre === ordine[i]) ordine.push(p.id)
  abs[T.radice] = { c: T.parti[T.radice].attacco, ang: T.parti[T.radice].ang }
  for (const id of ordine.slice(1)) { const p = T.parti[id], m = abs[p.madre], v = S.varieta[id] ?? { ang: 0.2, scala: 0.1 }, a = m.ang + p.ang + (posa[id] ?? 0) * v.ang * osa
    // la parte gira attorno al suo attacco: il suo centro si sposta con lei
    const att = rot(p.attacco, m.ang); abs[id] = { c: [m.c[0] + att[0], m.c[1] + att[1]], ang: a } }
  // nella griglia: il corpo al centro, lungo metà del foglio
  const xs: number[] = [], ys: number[] = []; for (const id of ordine) { const p = T.parti[id]; for (const q of p.forma) { const z = rot(q, abs[id].ang); xs.push(z[0] + abs[id].c[0]); ys.push(z[1] + abs[id].c[1]) } }
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), k = N * 0.84 / Math.max(x1 - x0, y1 - y0)
  const sp = o.specchio ? -1 : 1, inG = ([x, y]: Pt): Pt => [N / 2 + sp * (x - (x0 + x1) / 2) * k, N / 2 + (y - (y0 + y1) / 2) * k]
  const lab = new Int16Array(N * N).fill(-1), M = new Uint8Array(N * N), tono = new Float32Array(N * N).fill(1), segni: { pts: Pt[]; w: number[] }[] = []
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d', { willReadFrequently: true })!
  for (const id of ordine) { const p = T.parti[id], A = abs[id], pts = p.forma.map(q => { const z = rot(q, A.ang); return inG([z[0] + A.c[0], z[1] + A.c[1]]) })
    g.clearRect(0, 0, N, N); g.fillStyle = '#000'; g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath()
    for (const b of p.buchi ?? []) { b.map(q => { const z = rot(q, A.ang); return inG([z[0] + A.c[0], z[1] + A.c[1]]) }).forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath() }
    g.fill('evenodd')
    const d = g.getImageData(0, 0, N, N).data; for (let i = 0; i < N * N; i++) if (d[i * 4 + 3] > 100 && (lab[i] < 0 || p.madre >= 0)) { lab[i] = id; M[i] = 1; tono[i] = p.tono }
    for (const s of p.segni) segni.push({ pts: s.map(q => { const z = rot(q, A.ang); return inG([z[0] + A.c[0], z[1] + A.c[1]]) }), w: s.map(() => 1) }) }
  // il tono: un poco di luce dall'alto a sinistra su ogni parte (il volume che lo schema ricorda solo come media)
  for (let i = 0; i < N * N; i++) if (M[i]) { const l = lab[i], c = inG(abs[l].c), r = Math.max(4, T.parti[l].a * k), dx = (i % N - c[0]) / r, dy = (((i / N) | 0) - c[1]) / r; tono[i] = Math.min(1, Math.max(0, tono[i] + (-dx * 0.15 - dy * 0.2))) }
  const parti = T.parti.map(p => ({ id: p.id, area: 0, c: inG(abs[p.id].c), a: p.a * k, b: p.b * k, ang: abs[p.id].ang * sp, madre: p.madre, giunto: p.madre >= 0 ? inG(abs[p.id].c) : null, indirizzo: '' }))
  for (let i = 0; i < N * N; i++) if (lab[i] >= 0) parti[lab[i]].area++
  return { P: { N, M, lab, parti, tagli: [], radice: T.radice }, tono, segni }
}
