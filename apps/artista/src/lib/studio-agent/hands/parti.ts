// Capire le parti come le capisce l'occhio: una forma si divide dove il suo contorno rientra (la regola dei minimi:
// l'ascella, il collo, l'incavo tra coscia e pancia). Si cercano i punti dove il contorno piega verso dentro, si uniscono
// a coppie col taglio più corto che resta dentro la forma (e che stacca una sporgenza, non un pezzo di pancia), e i tagli
// dividono la sagoma in parti. Le parti non si ridisegnano: servono a capire. Ogni macchia e ogni segno sta in una
// parte; le parti si toccano nei giunti, e l'albero delle parti (dal corpo, la più grande, in fuori) dà a ognuna il suo
// indirizzo. Per cambiare posa si gira una parte (con le sue figlie) attorno al suo giunto: le macchie la seguono intere.
type Pt = [number, number]
export type Parte = { id: number; area: number; c: Pt; /** l'ellisse che la riassume: assi e inclinazione */ a: number; b: number; ang: number; madre: number; giunto: Pt | null; indirizzo: string }
export type Parti = { N: number; M: Uint8Array; lab: Int16Array; parti: Parte[]; tagli: [Pt, Pt][]; radice: number }

function contorno(M: Uint8Array, N: number): Pt[] {
  let s = -1; for (let i = 0; i < N * N; i++) if (M[i]) { s = i; break } if (s < 0) return []
  const at = (x: number, y: number) => x >= 0 && y >= 0 && x < N && y < N && M[y * N + x] === 1, D = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]
  let x = s % N, y = (s / N) | 0, d = 6; const out: Pt[] = [[x, y]], x0 = x, y0 = y
  for (let n = 0; n < N * N; n++) { let k = 0; for (; k < 8; k++) { const dd = (d + 6 + k) % 8; if (at(x + D[dd][0], y + D[dd][1])) { d = dd; break } } if (k === 8) break; x += D[d][0]; y += D[d][1]; if (x === x0 && y === y0) break; out.push([x, y]) }
  return out
}
const dentroSeg = (M: Uint8Array, N: number, a: Pt, b: Pt) => { const l = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])); let fuori = 0; for (let q = 1; q < l; q++) { const x = Math.round(a[0] + (b[0] - a[0]) * q / l), y = Math.round(a[1] + (b[1] - a[1]) * q / l); if (!M[y * N + x]) fuori++ } return fuori <= Math.max(1, l * 0.04) }

export function capisciParti(M: Uint8Array, N: number, o: { scala?: number } = {}): Parti {
  const C = contorno(M, N), n = C.length
  // la piega del contorno a una certa scala; il verso (dentro/fuori) si decide con l'area firmata
  let area2 = 0; for (let i = 0; i < n; i++) { const p = C[i], q = C[(i + 1) % n]; area2 += p[0] * q[1] - q[0] * p[1] }
  const sg = Math.sign(area2) || 1, k = Math.max(3, Math.round(o.scala ?? n / 60))
  // i punti dove rientra, guardati a più scale (una rientranza leggera ma lunga, come fra coscia e pancia, si vede solo da lontano)
  const minimi: number[] = []
  for (const kk of [Math.max(3, Math.round(k * 0.6)), k, Math.round(k * 1.7)]) {
    const piega = C.map((_, i) => { const a = C[(i - kk + n) % n], p = C[i], b = C[(i + kk) % n], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]]; return sg * (u[0] * v[1] - u[1] * v[0]) / ((Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1])) || 1) })
    for (let i = 0; i < n; i++) { if (piega[i] > (kk > k ? -0.25 : -0.35)) continue; let min = true; for (let j = -kk; j <= kk; j++) if (piega[(i + j + n) % n] < piega[i]) { min = false; break }
      if (min && !minimi.some(m => Math.min(Math.abs(m - i), n - Math.abs(m - i)) < k)) minimi.push(i) } }
  // le coppie: il taglio più corto che resta dentro e stacca una sporgenza (l'arco dalla parte corta è ben più lungo del taglio)
  const tagli: [Pt, Pt][] = [], usato = new Set<number>()
  const cand: { a: number; b: number; l: number }[] = []
  for (let x = 0; x < minimi.length; x++) for (let y = x + 1; y < minimi.length; y++) { const i = minimi[x], j = minimi[y], l = Math.hypot(C[i][0] - C[j][0], C[i][1] - C[j][1]), arco = Math.min(Math.abs(i - j), n - Math.abs(i - j))
    if (l < 3 || arco < l * 1.8 || !dentroSeg(M, N, C[i], C[j])) continue; cand.push({ a: i, b: j, l: l / Math.sqrt(arco) }) }
  cand.sort((p, q) => p.l - q.l)
  for (const c of cand) { if (usato.has(c.a) || usato.has(c.b)) continue; usato.add(c.a); usato.add(c.b); tagli.push([C[c.a], C[c.b]]) }
  // un punto che rientra rimasto solo: taglio al punto di contorno più vicino che stacca una sporgenza
  for (const i of minimi) { if (usato.has(i)) continue; let best = -1, bl = Infinity
    for (let j = 0; j < n; j++) { const arco = Math.min(Math.abs(i - j), n - Math.abs(i - j)); if (arco < k * 3) continue; const l = Math.hypot(C[i][0] - C[j][0], C[i][1] - C[j][1]); if (l < bl && arco > l * 2 && dentroSeg(M, N, C[i], C[j])) { bl = l; best = j } }
    if (best >= 0 && bl < Math.sqrt(n) * 2.2) { tagli.push([C[i], C[best]]); usato.add(i) } }
  // i tagli dividono la sagoma: si disegnano come muretti, poi si contano i pezzi
  const W = Uint8Array.from(M); for (const [a, b] of tagli) { const l = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])) * 2; for (let q = 0; q <= l; q++) { const x = a[0] + (b[0] - a[0]) * q / l, y = a[1] + (b[1] - a[1]) * q / l; for (const [dx, dy] of [[0, 0], [1, 0], [0, 1]]) { const X = Math.round(x) + dx, Y = Math.round(y) + dy; if (X >= 0 && Y >= 0 && X < N && Y < N) W[Y * N + X] = 0 } } }
  const lab = new Int16Array(N * N).fill(-1), dim: number[] = []
  for (let i = 0; i < N * N; i++) { if (!W[i] || lab[i] >= 0) continue; const id = dim.length, st = [i]; lab[i] = id; let c = 0
    while (st.length) { const j = st.pop()!; c++; const x = j % N, y = (j / N) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const q = Y * N + X; if (W[q] && lab[q] < 0) { lab[q] = id; st.push(q) } } } dim.push(c) }
  // i pezzi troppo piccoli e i muretti vanno al vicino più grande
  const tot = dim.reduce((s, v) => s + v, 0)
  for (let giro = 0; giro < 4; giro++) for (let i = 0; i < N * N; i++) { if (!M[i]) continue; const l = lab[i]; if (l >= 0 && dim[l] >= tot * 0.01) continue
    const x = i % N, y = (i / N) | 0; let b = -1; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const q = lab[Y * N + X]; if (q >= 0 && dim[q] >= tot * 0.01 && (b < 0 || dim[q] > dim[b])) b = q } if (b >= 0) lab[i] = b }
  // rinumerare, e riassumere ogni parte con un'ellisse (i momenti)
  const vive = [...new Set(Array.from(lab).filter((v, i) => v >= 0 && M[i]))], map = new Map(vive.map((v, i) => [v, i] as [number, number])); for (let i = 0; i < N * N; i++) lab[i] = M[i] && lab[i] >= 0 ? map.get(lab[i])! : -1
  const parti: Parte[] = vive.map((_, id) => { let s = 0, sx = 0, sy = 0; for (let i = 0; i < N * N; i++) if (lab[i] === id) { s++; sx += i % N; sy += (i / N) | 0 } const cx = sx / s, cy = sy / s
    let xx = 0, yy = 0, xy = 0; for (let i = 0; i < N * N; i++) if (lab[i] === id) { const dx = i % N - cx, dy = ((i / N) | 0) - cy; xx += dx * dx; yy += dy * dy; xy += dx * dy } xx /= s; yy /= s; xy /= s
    const tr = xx + yy, de = Math.sqrt(Math.max(0, (xx - yy) ** 2 / 4 + xy * xy)), l1 = tr / 2 + de, l2 = tr / 2 - de
    return { id, area: s / tot, c: [cx, cy], a: 2 * Math.sqrt(l1), b: 2 * Math.sqrt(Math.max(0, l2)), ang: 0.5 * Math.atan2(2 * xy, xx - yy), madre: -1, giunto: null, indirizzo: '' } })
  // l'albero: dal pezzo più grande in fuori, attraverso i giunti (il punto medio di un taglio fra due parti)
  const giunti: { a: number; b: number; p: Pt }[] = []
  for (const [a, b] of tagli) { const m: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], dx = b[1] - a[1], dy = -(b[0] - a[0]), l = Math.hypot(dx, dy) || 1, la = (s: number) => { const x = Math.round(m[0] + dx / l * s), y = Math.round(m[1] + dy / l * s); return x >= 0 && y >= 0 && x < N && y < N ? lab[y * N + x] : -1 }
    const p = la(3), q = la(-3); if (p >= 0 && q >= 0 && p !== q) giunti.push({ a: p, b: q, p: m }) }
  // il corpo: la parte a cui si attaccano più parti (pesata per grandezza), non solo la più grande
  const grado = parti.map(p => giunti.filter(g => g.a === p.id || g.b === p.id).length), radice = parti.reduce((b, p) => p.area * (1 + grado[p.id]) > parti[b].area * (1 + grado[b]) ? p.id : b, 0)
  const coda = [radice]; parti[radice].indirizzo = 'corpo'
  while (coda.length) { const m = coda.shift()!; for (const g of giunti) { const f = g.a === m ? g.b : g.b === m ? g.a : -1; if (f < 0 || parti[f].madre >= 0 || f === radice) continue
      const P = parti[f], dx = P.c[0] - parti[m].c[0], dy = P.c[1] - parti[m].c[1], dove = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'a destra' : 'a sinistra') : (dy > 0 ? 'sotto' : 'sopra')
      P.madre = m; P.giunto = g.p; P.indirizzo = `${parti[m].indirizzo} › ${dove}`; coda.push(f) } }
  // indirizzi uguali: si numerano
  const visti: Record<string, number> = {}; for (const p of parti) { if (!p.indirizzo) continue; visti[p.indirizzo] = (visti[p.indirizzo] ?? 0) + 1; if (visti[p.indirizzo] > 1) p.indirizzo += ` ${visti[p.indirizzo]}` }
  return { N, M, lab, parti, tagli, radice }
}

/** una posa: ogni parte girata attorno al suo giunto (e con lei le sue figlie). Restituisce la sagoma nuova e dove va ogni punto */
export function posaParti(P: Parti, angoli: Record<number, number>, scale: Record<number, number> = {}): { M: Uint8Array; lab: Int16Array; muovi: (p: Pt) => Pt } {
  const N = P.N
  // la trasformazione di ogni parte: la composizione dei giri lungo la catena fino al corpo
  const tr = P.parti.map(() => ({ a: 0, tx: 0, ty: 0 }))
  const ordine: number[] = [P.radice]; for (let i = 0; i < ordine.length; i++) for (const p of P.parti) if (p.madre === ordine[i]) ordine.push(p.id)
  for (const id of ordine) { const p = P.parti[id], m = p.madre >= 0 ? tr[p.madre] : { a: 0, tx: 0, ty: 0 }, ang = angoli[id] ?? 0
    // prima si gira attorno al giunto (nella posa originale), poi si applica quello che ha fatto la madre
    const g = p.giunto ?? p.c, c = Math.cos(ang), s = Math.sin(ang), ex = g[0] - (g[0] * c - g[1] * s), ey = g[1] - (g[0] * s + g[1] * c)
    const cm = Math.cos(m.a), sm = Math.sin(m.a); tr[id] = { a: m.a + ang, tx: ex * cm - ey * sm + m.tx, ty: ex * sm + ey * cm + m.ty } }
  // una parte può anche crescere o calare attorno al suo giunto
  const applica = (id: number, [x0, y0]: Pt): Pt => { const k = scale[id] ?? 1, g = P.parti[id].giunto ?? P.parti[id].c, x = g[0] + (x0 - g[0]) * k, y = g[1] + (y0 - g[1]) * k, t = tr[id], c = Math.cos(t.a), s = Math.sin(t.a); return [x * c - y * s + t.tx, x * s + y * c + t.ty] }
  const parteDi = (p: Pt) => { const x0 = Math.round(p[0]), y0 = Math.round(p[1]); for (let r = 0; r < 8; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = x0 + dx, y = y0 + dy; if (x >= 0 && y >= 0 && x < N && y < N && P.lab[y * N + x] >= 0) return P.lab[y * N + x] } return P.radice }
  const M = new Uint8Array(N * N), lab = new Int16Array(N * N).fill(-1); for (let i = 0; i < N * N; i++) { if (P.lab[i] < 0) continue; const [X, Y] = applica(P.lab[i], [i % N, (i / N) | 0]); for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x = Math.round(X - 0.5) + dx, y = Math.round(Y - 0.5) + dy; if (x >= 0 && y >= 0 && x < N && y < N) { M[y * N + x] = 1; lab[y * N + x] = P.lab[i] } } }
  return { M, lab, muovi: (p: Pt) => applica(parteDi(p), p) }
}

/** la posa applicata a tutto quello che si è capito: la sagoma, le parti, il tono e i segni (per disegnare nella posa nuova) */
export function inPosa(P: Parti, tono: Float32Array, segni: { pts: Pt[]; w: number[] }[], angoli: Record<number, number>, scale: Record<number, number> = {}): { P: Parti; tono: Float32Array; segni: { pts: Pt[]; w: number[] }[] } {
  const N = P.N, Q = posaParti(P, angoli, scale), T = new Float32Array(N * N).fill(1)
  for (let i = 0; i < N * N; i++) { if (P.lab[i] < 0) continue; const [X, Y] = Q.muovi([i % N, (i / N) | 0]); for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x = Math.round(X - 0.5) + dx, y = Math.round(Y - 0.5) + dy; if (x >= 0 && y >= 0 && x < N && y < N) T[y * N + x] = tono[i] } }
  const parti = P.parti.map(p => ({ ...p, c: Q.muovi(p.c), giunto: p.giunto ? Q.muovi(p.giunto) : null, ang: p.ang + (angoli[p.id] ?? 0) }))
  return { P: { ...P, M: Q.M, lab: Q.lab, parti }, tono: T, segni: segni.map(s => ({ pts: s.pts.map(Q.muovi), w: s.w })) }
}
