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

type Pt = [number, number]
export type Zona = { id: number; area: number; cx: number; cy: number; colore: string; L: number; a: number; b: number; trama: number; volume: { forza: number; luce: string } | null; profondita: number; piano: number; davantiA: number[]; bordo: boolean; contorno: Pt[] }
export type Lettura = { zone: Zona[]; piani: number[][]; orizzonte: number | null; puntoDiVista: string; campo: string; soggetto: number | null; posizione: string; N: number; mappa: Int32Array }

const N = 96
const lab = (r: number, g: number, b: number): [number, number, number] => { const f = (x: number) => { x /= 255; return x > 0.04 ? ((x + 0.055) / 1.055) ** 2.4 : x / 12.92 }; const R = f(r), G = f(g), B = f(b), l = Math.cbrt(0.41 * R + 0.54 * G + 0.05 * B), m = Math.cbrt(0.21 * R + 0.68 * G + 0.11 * B), s = Math.cbrt(0.09 * R + 0.28 * G + 0.63 * B); return [0.21 * l + 0.79 * m - 0.004 * s, 1.98 * l - 2.43 * m + 0.45 * s, 0.03 * l + 0.78 * m - 0.81 * s] }
function bordo(dentro: (x: number, y: number) => boolean, sx: number, sy: number): Pt[] {
  const V: Pt[] = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], out: Pt[] = [[sx / N, sy / N]]; let cx = sx, cy = sy, dir = 6
  for (let k = 0; k < N * N; k++) { let ok = false; for (let q = 0; q < 8; q++) { const di = (dir + 6 + q) % 8, nx = cx + V[di][0], ny = cy + V[di][1]; if (dentro(nx, ny)) { cx = nx; cy = ny; dir = di; ok = true; break } } if (!ok || (cx === sx && cy === sy)) break; out.push([cx / N, cy / N]) }
  return out
}

export function leggi(src: CanvasImageSource, w: number, h: number, K = 0.2): Lettura {
  // l'immagine piccola, un po' ammorbidita (il rumore fine non deve fare zone)
  const k = N / Math.max(w, h), cv = newCanvas(N, N), g = cv.getContext('2d', { willReadFrequently: true })!
  const W = Math.round(w * k), H = Math.round(h * k), ox = Math.round((N - W) / 2), oy = Math.round((N - H) / 2)
  g.fillStyle = '#fff'; g.fillRect(0, 0, N, N); g.filter = 'blur(0.6px)'; g.drawImage(src, ox, oy, W, H); g.filter = 'none'
  const d = g.getImageData(0, 0, N, N).data, P: [number, number, number][] = [], dentroQuadro = (x: number, y: number) => x >= ox && y >= oy && x < ox + W && y < oy + H
  for (let i = 0; i < N * N; i++) P.push(lab(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]))
  // la trama: quanto varia la luce intorno (3x3)
  const T = new Float32Array(N * N)
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { let s = 0, s2 = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const v = P[(y + dy) * N + x + dx][0]; s += v; s2 += v * v } T[y * N + x] = Math.sqrt(Math.max(0, s2 / 9 - (s / 9) ** 2)) }
  // la distanza tra vicini: la tinta pesa più della luce (le ombre e le sfumature non spezzano); nelle zone agitate si è più tolleranti
  const diff = (i: number, j: number) => Math.hypot((P[i][0] - P[j][0]) * 0.45, (P[i][1] - P[j][1]) * 1.6, (P[i][2] - P[j][2]) * 1.6) / (1 + 6 * Math.min(T[i], T[j]))
  // crescita delle zone: si uniscono i vicini simili (union-find sugli spigoli dal più simile, con una soglia che dipende dalla zona)
  const par = new Int32Array(N * N).map((_, i) => i), dim = new Int32Array(N * N).fill(1), inner = new Float32Array(N * N)
  const find = (x: number): number => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x] } return x }
  const sp: [number, number, number][] = []
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (!dentroQuadro(x, y)) continue; const i = y * N + x; if (x + 1 < N && dentroQuadro(x + 1, y)) sp.push([diff(i, i + 1), i, i + 1]); if (y + 1 < N && dentroQuadro(x, y + 1)) sp.push([diff(i, i + N), i, i + N]) }
  sp.sort((a, b) => a[0] - b[0])
  // quanto una zona tollera al suo bordo (Felzenszwalb e Huttenlocher): la sua varietà interna più K diviso la sua grandezza
  for (const [w0, i, j] of sp) { const a = find(i), b = find(j); if (a === b) continue; if (w0 <= Math.min(inner[a] + K / dim[a], inner[b] + K / dim[b])) { par[b] = a; dim[a] += dim[b]; inner[a] = Math.max(inner[a], inner[b], w0) } }
  // le zone piccole finiscono nella vicina più simile
  for (const [, i, j] of sp) { const a = find(i), b = find(j); if (a !== b && (dim[a] < 20 || dim[b] < 20)) { if (dim[a] >= dim[b]) { par[b] = a; dim[a] += dim[b] } else { par[a] = b; dim[b] += dim[a] } } }
  const radici = new Map<number, number>(), mappa = new Int32Array(N * N).fill(-1)
  for (let i = 0; i < N * N; i++) { const y = (i / N) | 0, x = i % N; if (!dentroQuadro(x, y)) continue; const r = find(i); if (!radici.has(r)) radici.set(r, radici.size); mappa[i] = radici.get(r)! }
  const Z = radici.size, acc = Array.from({ length: Z }, () => ({ n: 0, x: 0, y: 0, L: 0, a: 0, b: 0, t: 0, xL: 0, yL: 0, xx: 0, yy: 0, bordo: 0, s0: -1, ymax: 0 }))
  for (let i = 0; i < N * N; i++) { const z = mappa[i]; if (z < 0) continue; const x = i % N, y = (i / N) | 0, q = acc[z], p = P[i]; q.n++; q.x += x; q.y += y; q.L += p[0]; q.a += p[1]; q.b += p[2]; q.t += T[i]; q.xL += x * p[0]; q.yL += y * p[0]; q.xx += x * x; q.yy += y * y; if (q.s0 < 0) q.s0 = i; if (y > q.ymax) q.ymax = y; if (x <= ox || y <= oy || x >= ox + W - 1 || y >= oy + H - 1) q.bordo++ }
  // chi tocca chi (per il racchiudere)
  const vicini = Array.from({ length: Z }, () => new Map<number, number>())
  for (const [, i, j] of sp) { const a = mappa[i], b = mappa[j]; if (a >= 0 && b >= 0 && a !== b) { vicini[a].set(b, (vicini[a].get(b) ?? 0) + 1); vicini[b].set(a, (vicini[b].get(a) ?? 0) + 1) } }
  const zone: Zona[] = acc.map((q, id) => {
    const n = q.n, cx = q.x / n, cy = q.y / n, L = q.L / n, a = q.a / n, b = q.b / n
    // il volume: la regressione della luce sulla posizione (quanto e da dove cresce)
    const vx = q.xx / n - cx * cx, vy = q.yy / n - cy * cy, gx = vx > 1 ? (q.xL / n - cx * L) / vx : 0, gy = vy > 1 ? (q.yL / n - cy * L) / vy : 0, forza = Math.hypot(gx, gy) * Math.sqrt(n)
    const luce = Math.abs(gx) > Math.abs(gy) ? (gx > 0 ? 'da destra' : 'da sinistra') : (gy > 0 ? 'dal basso' : "dall'alto")
    const rgb = [d[q.s0 * 4], d[q.s0 * 4 + 1], d[q.s0 * 4 + 2]]
    return { id, area: n / (W * H), cx: (cx - ox) / W, cy: (cy - oy) / H, colore: '#' + rgb.map(v => v.toString(16).padStart(2, '0')).join(''), L, a, b, trama: q.t / n, volume: forza > 0.25 ? { forza: +forza.toFixed(2), luce } : null, profondita: 0, piano: 0, davantiA: [], bordo: q.bordo > 0, contorno: [] }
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
  // il soggetto: la zona del primo piano più grande che non è il fondo (non tocca molto i bordi), meglio se al centro
  const cand = zone.filter(z => z.area > 0.02 && z.area < 0.6).sort((a, b) => (a.profondita + (a.bordo ? 0.3 : 0) + Math.hypot(a.cx - 0.5, a.cy - 0.5) * 0.4 - a.area) - (b.profondita + (b.bordo ? 0.3 : 0) + Math.hypot(b.cx - 0.5, b.cy - 0.5) * 0.4 - b.area))
  const sg = cand[0] ?? null
  for (const z of zone) { const s0 = acc[z.id].s0; z.contorno = bordo((x, y) => x >= 0 && y >= 0 && x < N && y < N && mappa[y * N + x] === z.id, s0 % N, (s0 / N) | 0) }
  const campo = !sg ? 'nessun soggetto' : sg.area > 0.35 ? 'primo piano' : sg.area > 0.1 ? 'campo medio' : 'campo lungo'
  const terzi = (v: number) => v < 0.4 ? 'a sinistra' : v > 0.6 ? 'a destra' : 'al centro'
  return { zone, piani, orizzonte: oriz === null ? null : +oriz.toFixed(2), puntoDiVista: oriz === null ? 'nessun orizzonte' : oriz < 0.35 ? "dall'alto" : oriz > 0.65 ? 'dal basso' : "all'altezza degli occhi", campo, soggetto: sg?.id ?? null, posizione: sg ? `${terzi(sg.cx)}, ${sg.cy < 0.4 ? 'in alto' : sg.cy > 0.6 ? 'in basso' : 'a metà'}` : '', N, mappa }
}
