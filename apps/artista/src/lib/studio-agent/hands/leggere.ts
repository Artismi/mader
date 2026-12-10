/**
 * Leggere un'immagine come la legge un pittore: non un soggetto contro uno sfondo, ma zone e piani.
 *  - ZONE: aree di colore diverso sono cose diverse; ma un'ombra o una sfumatura non spezzano una cosa: le zone crescono
 *    unendo i punti vicini simili (così un passaggio graduale resta una zona) e contano più la tinta che la luce;
 *  - TRAMA: il rumore visivo (fogliame, tessuto, grana) è una qualità della zona, non tante zone: zone vicine con la
 *    stessa trama e una tinta simile si uniscono;
 *  - VOLUME: dentro una zona la luce che cresce regolare in una direzione dice che è un volume illuminato da lì;
 *  - PROFONDITÀ e PIANI: chi è racchiuso sta davanti a chi lo racchiude; più in basso di solito è più vicino; il lontano
 *    è meno contrastato, più chiaro e più azzurro (la prospettiva aerea); il vicino è più nitido e saturo;
 *  - INQUADRATURA: l'orizzonte (la linea orizzontale più forte e lunga) e dove sta, quanto prende il soggetto, dove sta.
 */
import { newCanvas } from './sheet'
import { partiStrutturali, type ParteVista } from './vedere'
import { ritaglia } from './ritaglio'

type Pt = [number, number]
export type Zona = { id: number; area: number; cx: number; cy: number; colore: string; L: number; a: number; b: number; trama: number; /** la direzione dei segni della trama (radianti) */ direzione: number; volume: { forza: number; luce: string } | null; profondita: number; piano: number; davantiA: number[]; bordo: boolean; contorno: Pt[] }
export type Cosa = { zone: number[]; parti: number[]; dettagli: number[]; area: number; cx: number; cy: number; contorno: Pt[]; /** le parti di struttura (collo, corpo, piede…), dalla sagoma intera */ struttura: ParteVista[] }
export type Lettura = { /** la maschera del soggetto ritagliato (N×N) e dove sta l'immagine nella griglia */ ritaglio?: Uint8Array; /** la stessa, con i buchi (l'occhiello di un'ansa) */ grezzo?: Uint8Array; quadro: { ox: number; oy: number; W: number; H: number }; cose: Cosa[]; zone: Zona[]; piani: number[][]; orizzonte: number | null; puntoDiVista: string; campo: string; soggetto: number | null; posizione: string; N: number; mappa: Int32Array }

const N = 192
const lab = (r: number, g: number, b: number): [number, number, number] => { const f = (x: number) => { x /= 255; return x > 0.04 ? ((x + 0.055) / 1.055) ** 2.4 : x / 12.92 }; const R = f(r), G = f(g), B = f(b), l = Math.cbrt(0.41 * R + 0.54 * G + 0.05 * B), m = Math.cbrt(0.21 * R + 0.68 * G + 0.11 * B), s = Math.cbrt(0.09 * R + 0.28 * G + 0.63 * B); return [0.21 * l + 0.79 * m - 0.004 * s, 1.98 * l - 2.43 * m + 0.45 * s, 0.03 * l + 0.78 * m - 0.81 * s] }
function bordo(dentro: (x: number, y: number) => boolean, sx: number, sy: number): Pt[] {
  const V: Pt[] = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], out: Pt[] = [[sx / N, sy / N]]; let cx = sx, cy = sy, dir = 6
  for (let k = 0; k < N * N; k++) { let ok = false; for (let q = 0; q < 8; q++) { const di = (dir + 6 + q) % 8, nx = cx + V[di][0], ny = cy + V[di][1]; if (dentro(nx, ny)) { cx = nx; cy = ny; dir = di; ok = true; break } } if (!ok || (cx === sx && cy === sy)) break; out.push([cx / N, cy / N]) }
  return out
}

export function leggi(src: CanvasImageSource, w: number, h: number, soglia = 0.12): Lettura {
  // 1. guardare grande; la luce e la tinta di ogni punto
  const k = N / Math.max(w, h), cv = newCanvas(N, N), g = cv.getContext('2d', { willReadFrequently: true })!
  const W = Math.round(w * k), H = Math.round(h * k), ox = Math.round((N - W) / 2), oy = Math.round((N - H) / 2)
  g.fillStyle = '#fff'; g.fillRect(0, 0, N, N); g.drawImage(src, ox, oy, W, H)
  const d = g.getImageData(0, 0, N, N).data, R0: [number, number, number][] = [], dentroQuadro = (x: number, y: number) => x >= ox && y >= oy && x < ox + W && y < oy + H
  for (let i = 0; i < N * N; i++) R0.push(lab(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]))
  // la trama, dall'immagine vera: energia dei segni e loro direzione (quattro orientamenti), in un intorno 5x5
  const gxA = new Float32Array(N * N), gyA = new Float32Array(N * N)
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; gxA[i] = R0[i + 1][0] - R0[i - 1][0]; gyA[i] = R0[i + N][0] - R0[i - N][0] }
  const TX = Array.from({ length: N * N }, () => new Float32Array(5)), T = new Float32Array(N * N)
  for (let y = 2; y < N - 2; y++) for (let x = 2; x < N - 2; x++) { const t = TX[y * N + x]
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const j = (y + dy) * N + x + dx, m = Math.hypot(gxA[j], gyA[j]); t[0] += m; const o = Math.floor(((Math.atan2(gyA[j], gxA[j]) + Math.PI) / Math.PI * 4) % 4); t[1 + o] += m }
    for (let q = 0; q < 5; q++) t[q] /= 25; T[y * N + x] = t[0] }
  // 2. calmare la trama tenendo i bordi (filtro bilaterale, due passate): dentro una zona il rumore si attenua, i contorni no
  let P = R0.map(p => [...p] as [number, number, number])
  for (let pass = 0; pass < 2; pass++) { const Q = P.map(p => [...p] as [number, number, number])
    for (let y = 2; y < N - 2; y++) for (let x = 2; x < N - 2; x++) { const i = y * N + x; let wS = 0, a0 = 0, a1 = 0, a2 = 0
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const j = (y + dy) * N + x + dx, dc = (P[i][0] - P[j][0]) ** 2 + (P[i][1] - P[j][1]) ** 2 * 3 + (P[i][2] - P[j][2]) ** 2 * 3, wgt = Math.exp(-(dx * dx + dy * dy) / 8 - dc / 0.004); wS += wgt; a0 += P[j][0] * wgt; a1 += P[j][1] * wgt; a2 += P[j][2] * wgt }
      Q[i] = [a0 / wS, a1 / wS, a2 / wS] }
    P = Q }
  // 3. i superpixel (SLIC): piccole zone compatte che seguono i contorni veri
  const S = 10, cs: { x: number; y: number; l: number; a: number; b: number }[] = []
  for (let y = oy + S / 2; y < oy + H; y += S) for (let x = ox + S / 2; x < ox + W; x += S) { const i = Math.round(y) * N + Math.round(x); cs.push({ x, y, l: P[i][0], a: P[i][1], b: P[i][2] }) }
  const lb = new Int32Array(N * N).fill(-1), dist = new Float32Array(N * N)
  for (let it = 0; it < 6; it++) { dist.fill(1e9)
    cs.forEach((c, ci) => { for (let y = Math.max(oy, Math.round(c.y - S)); y < Math.min(oy + H, c.y + S); y++) for (let x = Math.max(ox, Math.round(c.x - S)); x < Math.min(ox + W, c.x + S); x++) { const i = y * N + x, p = P[i]
      const dc = (p[0] - c.l) ** 2 + ((p[1] - c.a) ** 2 + (p[2] - c.b) ** 2) * 3, ds = ((x - c.x) ** 2 + (y - c.y) ** 2) / (S * S), D = dc / 0.01 + ds * 0.6; if (D < dist[i]) { dist[i] = D; lb[i] = ci } } })
    const acc0 = cs.map(() => [0, 0, 0, 0, 0, 0]); for (let i = 0; i < N * N; i++) { const c = lb[i]; if (c < 0) continue; const q = acc0[c]; q[0] += i % N; q[1] += (i / N) | 0; q[2] += P[i][0]; q[3] += P[i][1]; q[4] += P[i][2]; q[5]++ }
    acc0.forEach((q, ci) => { if (q[5]) cs[ci] = { x: q[0] / q[5], y: q[1] / q[5], l: q[2] / q[5], a: q[3] / q[5], b: q[4] / q[5] } }) }
  for (let y = oy; y < oy + H; y++) for (let x = ox; x < ox + W; x++) { const i = y * N + x; if (lb[i] < 0) lb[i] = x > ox ? lb[i - 1] : 0 }
  // 4. unire: ogni volta le due zone vicine più simili (tinta più che luce, trama, e un confine debole tra loro), finché il
  //    confine diventa un bordo vero
  const nz = cs.length, st = Array.from({ length: nz }, () => ({ n: 0, l: 0, a: 0, b: 0, t: new Float64Array(5) })), adj = Array.from({ length: nz }, () => new Map<number, { n: number; g: number }>())
  for (let i = 0; i < N * N; i++) { const z = lb[i]; if (z < 0) continue; const q = st[z]; q.n++; q.l += P[i][0]; q.a += P[i][1]; q.b += P[i][2]; for (let t = 0; t < 5; t++) q.t[t] += TX[i][t] }
  const lato = (i: number, j: number) => { const a = lb[i], b = lb[j]; if (a < 0 || b < 0 || a === b) return; const gg = Math.hypot(P[i][0] - P[j][0], (P[i][1] - P[j][1]) * 1.7, (P[i][2] - P[j][2]) * 1.7); for (const [u, v] of [[a, b], [b, a]]) { const e = adj[u].get(v) ?? { n: 0, g: 0 }; e.n++; e.g += gg; adj[u].set(v, e) } }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (x + 1 < N) lato(i, i + 1); if (y + 1 < N) lato(i, i + N) }
  const vivo = new Uint8Array(nz).fill(1), dove = new Int32Array(nz).map((_, i) => i)
  const costo = (a: number, b: number) => { const A = st[a], B = st[b], e = adj[a].get(b)!
    const col = Math.hypot((A.l / A.n - B.l / B.n) * 0.5, (A.a / A.n - B.a / B.n) * 1.7, (A.b / A.n - B.b / B.n) * 1.7)
    let tx = 0; const ea = A.t[0] / A.n, eb = B.t[0] / B.n; for (let t = 1; t < 5; t++) { const pa = A.t[t] / (A.t[0] || 1), pb = B.t[t] / (B.t[0] || 1); tx += Math.abs(pa - pb) } tx = tx * 0.5 * Math.min(1, (ea + eb) * 10) + Math.abs(ea - eb) * 2
    const conf = e.g / e.n, piccolo = Math.min(A.n, B.n) < S * S * 1.5 ? 0.6 : 1
    // in una zona agitata (trama) il colore conta meno: le foglie restano una chioma
    const agitata = Math.min(1, Math.min(ea, eb) * 12)
    return (col * (1 - 0.5 * agitata) + tx * 0.6 + conf * 0.8) * piccolo }
  for (;;) { let best = Infinity, ba = -1, bb = -1
    for (let a = 0; a < nz; a++) if (vivo[a]) for (const b of adj[a].keys()) if (b > a && vivo[b]) { const c = costo(a, b); if (c < best) { best = c; ba = a; bb = b } }
    if (ba < 0 || best > soglia) break
    // b entra in a
    const A = st[ba], B = st[bb]; A.n += B.n; A.l += B.l; A.a += B.a; A.b += B.b; for (let t = 0; t < 5; t++) A.t[t] += B.t[t]; vivo[bb] = 0; dove[bb] = ba
    for (const [v, e] of adj[bb]) { if (v === ba) continue; const x = adj[ba].get(v) ?? { n: 0, g: 0 }; x.n += e.n; x.g += e.g; adj[ba].set(v, x); const y2 = adj[v].get(ba) ?? { n: 0, g: 0 }; y2.n += e.n; y2.g += e.g; adj[v].set(ba, y2); adj[v].delete(bb) }
    adj[ba].delete(bb); adj[bb].clear() }
  const radice = (z: number) => { while (dove[z] !== z) z = dove[z]; return z }
  // 5. i bordi lisciati: ogni punto va con la maggioranza dei vicini (due passate)
  let M = new Int32Array(N * N).fill(-1); for (let i = 0; i < N * N; i++) if (lb[i] >= 0) M[i] = radice(lb[i])
  for (let pass = 0; pass < 2; pass++) { const M2 = M.slice(); for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; if (M[i] < 0) continue; const c = new Map<number, number>(); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const v = M[i + dy * N + dx]; if (v >= 0) c.set(v, (c.get(v) ?? 0) + 1) } let mv = M[i], mc = 0; for (const [v, n] of c) if (n > mc) { mc = n; mv = v } if (mc >= 5) M2[i] = mv } M = M2 }
  const radici = new Map<number, number>(), mappa = new Int32Array(N * N).fill(-1)
  for (let i = 0; i < N * N; i++) { if (M[i] < 0) continue; if (!radici.has(M[i])) radici.set(M[i], radici.size); mappa[i] = radici.get(M[i])! }
  const sp: [number, number, number][] = []
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (x + 1 < N) sp.push([0, i, i + 1]); if (y + 1 < N) sp.push([0, i, i + N]) }
  const Z = radici.size, acc = Array.from({ length: Z }, () => ({ n: 0, x: 0, y: 0, L: 0, a: 0, b: 0, t: 0, xL: 0, yL: 0, xx: 0, yy: 0, bordo: 0, lati: 0, s0: -1, ymax: 0, o: [0, 0, 0, 0] }))
  for (let i = 0; i < N * N; i++) { const z = mappa[i]; if (z < 0) continue; const x = i % N, y = (i / N) | 0, q = acc[z], p = P[i]; q.n++; q.x += x; q.y += y; q.L += p[0]; q.a += p[1]; q.b += p[2]; q.t += T[i]; for (let o2 = 0; o2 < 4; o2++) q.o[o2] += TX[i][1 + o2]; q.xL += x * p[0]; q.yL += y * p[0]; q.xx += x * x; q.yy += y * y; if (q.s0 < 0) q.s0 = i; if (y > q.ymax) q.ymax = y; if (x <= ox || y <= oy || x >= ox + W - 1 || y >= oy + H - 1) { q.bordo++; q.lati |= (x <= ox ? 1 : 0) | (y <= oy ? 2 : 0) | (x >= ox + W - 1 ? 4 : 0) | (y >= oy + H - 1 ? 8 : 0) } }
  // chi tocca chi (per il racchiudere)
  const vicini = Array.from({ length: Z }, () => new Map<number, number>())
  for (const [, i, j] of sp) { const a = mappa[i], b = mappa[j]; if (a >= 0 && b >= 0 && a !== b) { vicini[a].set(b, (vicini[a].get(b) ?? 0) + 1); vicini[b].set(a, (vicini[b].get(a) ?? 0) + 1) } }
  const zone: Zona[] = acc.map((q, id) => {
    const n = q.n, cx = q.x / n, cy = q.y / n, L = q.L / n, a = q.a / n, b = q.b / n
    // il volume: la regressione della luce sulla posizione (quanto e da dove cresce)
    const vx = q.xx / n - cx * cx, vy = q.yy / n - cy * cy, gx = vx > 1 ? (q.xL / n - cx * L) / vx : 0, gy = vy > 1 ? (q.yL / n - cy * L) / vy : 0, forza = Math.hypot(gx, gy) * Math.sqrt(n)
    const luce = Math.abs(gx) > Math.abs(gy) ? (gx > 0 ? 'da destra' : 'da sinistra') : (gy > 0 ? 'dal basso' : "dall'alto")
    const rgb = [d[q.s0 * 4], d[q.s0 * 4 + 1], d[q.s0 * 4 + 2]]
    return { id, area: n / (W * H), cx: (cx - ox) / W, cy: (cy - oy) / H, colore: '#' + rgb.map(v => v.toString(16).padStart(2, '0')).join(''), L, a, b, trama: q.t / n, direzione: (() => { const o = q.o, k2 = o.indexOf(Math.max(...o)); return k2 * Math.PI / 4 + Math.PI / 2 })(), volume: forza > 0.25 ? { forza: +forza.toFixed(2), luce } : null, profondita: 0, piano: 0, davantiA: [], bordo: q.bordo > 0, contorno: [] }
  })
  // la profondità: più in basso, più nitida (trama), più satura, più contrastata = più vicina; azzurra e chiara = lontana
  const cMed = zone.reduce((s, z) => s + z.L * z.area, 0)
  for (const z of zone) { const sat = Math.hypot(z.a, z.b), blu = Math.max(0, -z.b) * 2, contr = Math.abs(z.L - cMed)
    z.profondita = +(1 - (0.35 * (acc[z.id].ymax - oy) / H + 0.2 * Math.min(1, z.trama * 8) + 0.25 * Math.min(1, sat * 4) + 0.2 * Math.min(1, contr * 3) - 0.25 * Math.min(1, blu * 4))).toFixed(3) }
  // racchiuso: una zona che non tocca il quadro e confina quasi solo con una è davanti a lei
  for (const z of zone) { if (z.bordo) continue; const v = [...vicini[z.id]].sort((a, b) => b[1] - a[1]), tot = v.reduce((s, x) => s + x[1], 0)
    if (v.length && v[0][1] / tot > 0.7) { z.davantiA.push(v[0][0]); z.profondita = Math.min(z.profondita, zone[v[0][0]].profondita - 0.15) } }
  // i piani: tre, dal vicino al lontano
  const ord = zone.slice().sort((a, b) => a.profondita - b.profondita), piani: number[][] = [[], [], []]
  let cum = 0; for (const z of ord) { cum += z.area; z.piano = cum < 0.34 ? 0 : cum < 0.67 ? 1 : 2; piani[z.piano].push(z.id) }
  // l'orizzonte: la riga con il salto di luce più forte e più lungo (se è abbastanza netto)
  let oriz: number | null = null, best = 0
  for (let y = oy + 3; y < oy + H - 3; y++) { let s = 0; for (let x = ox; x < ox + W; x++) s += Math.abs(P[(y + 1) * N + x][0] - P[(y - 1) * N + x][0]); s /= W; if (s > best) { best = s; oriz = (y - oy) / H } }
  if (best < 0.06) oriz = null
  // le cose: lo sfondo sono le zone che toccano il quadro e quelle simili attaccate a loro; ogni gruppo di zone collegate
  // che non è sfondo è una cosa intera. Dentro la cosa, le zone grandi sono le parti, le piccole sono dettagli (decorazioni,
  // trame, riflessi): stanno dentro e non la spezzano
  // lo sfondo tocca il quadro su più lati, o per un tratto lungo; una cosa appoggiata sul bordo di sotto non è sfondo
  const lati = (z: Zona) => { const l = acc[z.id].lati; return (l & 1) + ((l >> 1) & 1) + ((l >> 2) & 1) + ((l >> 3) & 1) }
  const sfondo = new Set(zone.filter(z => z.bordo && z.area > 0.015 && (lati(z) >= 2 || acc[z.id].bordo > (W + H) * 0.35)).map(z => z.id))
  const simile = (a: Zona, b: Zona) => Math.hypot((a.L - b.L) * 0.6, (a.a - b.a) * 1.7, (a.b - b.b) * 1.7) < 0.07
  for (let cambiato = true; cambiato;) { cambiato = false; for (const z of zone) if (!sfondo.has(z.id) && [...vicini[z.id].keys()].some(v => sfondo.has(v) && simile(z, zone[v]))) { sfondo.add(z.id); cambiato = true } }
  const visto = new Set<number>(), cose: Cosa[] = []
  for (const z of zone) { if (sfondo.has(z.id) || visto.has(z.id)) continue; const gr: number[] = [], st2 = [z.id]; visto.add(z.id)
    while (st2.length) { const q = st2.pop()!; gr.push(q); for (const v of vicini[q].keys()) if (!sfondo.has(v) && !visto.has(v)) { visto.add(v); st2.push(v) } }
    const area = gr.reduce((s2, q) => s2 + zone[q].area, 0); if (area < 0.01) continue
    const cx = gr.reduce((s2, q) => s2 + zone[q].cx * zone[q].area, 0) / area, cy = gr.reduce((s2, q) => s2 + zone[q].cy * zone[q].area, 0) / area
    const parti = gr.filter(q => zone[q].area >= area * 0.08).sort((a, b) => zone[b].area - zone[a].area), dettagli = gr.filter(q => !parti.includes(q))
    cose.push({ zone: gr, parti, dettagli, area, cx, cy, contorno: [], struttura: [] }) }
  for (const c of cose) { const dentro = new Uint8Array(N * N), set = new Set(c.zone); for (let i2 = 0; i2 < N * N; i2++) if (set.has(mappa[i2])) dentro[i2] = 1
    const fuori = new Uint8Array(N * N), stk: number[] = []; for (let x = 0; x < N; x++) stk.push(x, (N - 1) * N + x); for (let y = 0; y < N; y++) stk.push(y * N, y * N + N - 1)
    while (stk.length) { const i2 = stk.pop()!; if (fuori[i2] || dentro[i2]) continue; fuori[i2] = 1; const x = i2 % N, y = (i2 / N) | 0; if (x > 0) stk.push(i2 - 1); if (x < N - 1) stk.push(i2 + 1); if (y > 0) stk.push(i2 - N); if (y < N - 1) stk.push(i2 + N) }
    const pieno = new Uint8Array(N * N); for (let i2 = 0; i2 < N * N; i2++) pieno[i2] = fuori[i2] ? 0 : 1
    if (c.area > 0.03) c.struttura = partiStrutturali(pieno, N)
    const s0 = fuori.findIndex(v => v === 0); if (s0 >= 0) c.contorno = bordo((x, y) => x >= 0 && y >= 0 && x < N && y < N && !fuori[y * N + x], s0 % N, (s0 / N) | 0) }
  // il soggetto: la cosa più grande e più centrale, davanti
  const prof = (c: Cosa) => c.zone.reduce((s2, q) => s2 + zone[q].profondita * zone[q].area, 0) / c.area
  const voto = (c: Cosa) => c.area * (1.2 - Math.hypot(c.cx - 0.5, c.cy - 0.5)) * (1.3 - prof(c))
  let ritaglio: Uint8Array | undefined, grezzo: Uint8Array | undefined
  let sc: Cosa | undefined = cose.slice().sort((a, b) => voto(b) - voto(a))[0]
  // il ritaglio: la sagoma del soggetto si rifinisce con un taglio di grafo, partendo dalla cosa trovata (un po' allargata)
  // o, se non c'è o è quasi tutto il quadro, dal centro dell'inquadratura
  { // due partenze (la cosa trovata, e il centro dell'inquadratura): si tiene il ritaglio dal contorno più netto
    const partenze: Uint8Array[] = []
    if (sc && sc.area < 0.75) { const f = new Uint8Array(N * N), set = new Set(sc.zone); for (let i2 = 0; i2 < N * N; i2++) if (set.has(mappa[i2])) { const x = i2 % N, y = (i2 / N) | 0; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < N && Y < N) f[Y * N + X] = 1 } } partenze.push(f) }
    { const f = new Uint8Array(N * N); for (let y = oy + Math.round(H * 0.08); y < oy + H - Math.round(H * 0.04); y++) for (let x = ox + Math.round(W * 0.12); x < ox + W - Math.round(W * 0.12); x++) f[y * N + x] = 1; partenze.push(f) }
    const netto = (M2: Uint8Array) => { let c = 0, n2 = 0, quadroN = 0, area3 = 0; for (let i2 = 0; i2 < N * N; i2++) { if (!M2[i2]) continue; area3++; const x = i2 % N, y = (i2 / N) | 0; if (x <= ox + 1 || y <= oy + 1 || x >= ox + W - 2) quadroN++ // il bordo di sotto no: le cose ci poggiano
        for (const j of [i2 + 1, i2 - 1, i2 + N, i2 - N]) if (j >= 0 && j < N * N && !M2[j]) { n2++; c += Math.hypot(P[i2][0] - P[j][0], (P[i2][1] - P[j][1]) * 1.5, (P[i2][2] - P[j][2]) * 1.5) } }
      return area3 < W * H * 0.02 || area3 > W * H * 0.9 ? -1 : (c / Math.max(1, n2)) * (1 - Math.min(0.9, quadroN / Math.max(1, Math.sqrt(area3)) * 0.5)) * (0.6 + 0.4 * Math.sqrt(area3 / (W * H))) }
    const Mr = partenze.map(f => ritaglia(P, N, f, { ox, oy, W, H })).reduce((a, b) => netto(b) > netto(a) ? b : a)
    // la macchia più grande, coi buchi chiusi
    const lab2 = new Int32Array(N * N).fill(-1); let migliore = -1, area2 = 0
    for (let i2 = 0; i2 < N * N; i2++) if (Mr[i2] && lab2[i2] < 0) { let n2 = 0; const st3 = [i2]; lab2[i2] = i2; while (st3.length) { const j = st3.pop()!; n2++; const x = j % N, y = (j / N) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy, q = Y * N + X; if (X >= 0 && Y >= 0 && X < N && Y < N && Mr[q] && lab2[q] < 0) { lab2[q] = i2; st3.push(q) } } } if (n2 > area2) { area2 = n2; migliore = i2 } }
    if (migliore >= 0 && area2 > W * H * 0.02) {
      const fuori = new Uint8Array(N * N), stk: number[] = []; for (let x = 0; x < N; x++) stk.push(x, (N - 1) * N + x); for (let y = 0; y < N; y++) stk.push(y * N, y * N + N - 1)
      while (stk.length) { const i2 = stk.pop()!; if (fuori[i2] || lab2[i2] === migliore) continue; fuori[i2] = 1; const x = i2 % N, y = (i2 / N) | 0; if (x > 0) stk.push(i2 - 1); if (x < N - 1) stk.push(i2 + 1); if (y > 0) stk.push(i2 - N); if (y < N - 1) stk.push(i2 + N) }
      const pieno = new Uint8Array(N * N); let n3 = 0, sx = 0, sy = 0; for (let i2 = 0; i2 < N * N; i2++) if (!fuori[i2]) { pieno[i2] = 1; n3++; sx += i2 % N; sy += (i2 / N) | 0 }
      const zoneDentro = [...new Set([...Array(N * N).keys()].filter(i2 => pieno[i2] && mappa[i2] >= 0).map(i2 => mappa[i2]))].filter(z => { let a3 = 0, d3 = 0; for (let i2 = 0; i2 < N * N; i2++) if (mappa[i2] === z) { a3++; if (pieno[i2]) d3++ } return d3 > a3 * 0.6 })
      const area = n3 / (W * H), s0 = pieno.findIndex(v => v === 1)
      const nuova: Cosa = { zone: zoneDentro, parti: zoneDentro.filter(z => zone[z].area >= area * 0.08).sort((a, b) => zone[b].area - zone[a].area), dettagli: zoneDentro.filter(z => zone[z].area < area * 0.08), area, cx: (sx / n3 - ox) / W, cy: (sy / n3 - oy) / H, contorno: bordo((x, y) => x >= 0 && y >= 0 && x < N && y < N && !!pieno[y * N + x], s0 % N, (s0 / N) | 0), struttura: partiStrutturali(pieno, N) }
      if (sc) cose.splice(cose.indexOf(sc), 1, nuova); else cose.push(nuova)
      sc = nuova; ritaglio = pieno; grezzo = Uint8Array.from(lab2, v => v === migliore ? 1 : 0) } }
  const sg = sc ? zone[sc.parti[0] ?? sc.zone[0]] : null
  for (const z of zone) { const s0 = acc[z.id].s0; z.contorno = bordo((x, y) => x >= 0 && y >= 0 && x < N && y < N && mappa[y * N + x] === z.id, s0 % N, (s0 / N) | 0) }
  const campo = !sc ? 'nessun soggetto' : sc.area > 0.35 ? 'primo piano' : sc.area > 0.1 ? 'campo medio' : 'campo lungo'
  const terzi = (v: number) => v < 0.4 ? 'a sinistra' : v > 0.6 ? 'a destra' : 'al centro'
  if (sc) { cose.splice(cose.indexOf(sc), 1); cose.unshift(sc) }
  return { ritaglio, grezzo, quadro: { ox, oy, W, H }, cose, zone, piani, orizzonte: oriz === null ? null : +oriz.toFixed(2), puntoDiVista: oriz === null ? 'nessun orizzonte' : oriz < 0.35 ? "dall'alto" : oriz > 0.65 ? 'dal basso' : "all'altezza degli occhi", campo, soggetto: sg?.id ?? null, posizione: sg ? `${terzi(sg.cx)}, ${sg.cy < 0.4 ? 'in alto' : sg.cy > 0.6 ? 'in basso' : 'a metà'}` : '', N, mappa }
}
