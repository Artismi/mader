// Un modello 3D vero (una scansione), affettato in strati 2D come nello sprite stacking: ogni fetta è il disegno piatto
// della cosa a quell'altezza, vista dall'alto; impilate e girate insieme danno la forma vera. Il colore delle fette viene
// dalla luce sulla superficie vera (le normali dei triangoli), nella materia scelta dall'abitante.
import type { Pila } from './pila'
type V3 = [number, number, number]
export type Modello = { v: Float32Array; f: Uint32Array; nome: string }

export function leggiOBJ(testo: string, nome = 'modello'): Modello {
  const v: number[] = [], f: number[] = []
  for (const riga of testo.split('\n')) {
    if (riga.startsWith('v ')) { const p = riga.trim().split(/\s+/); v.push(+p[1], +p[2], +p[3]) }
    else if (riga.startsWith('f ')) { const p = riga.trim().split(/\s+/).slice(1).map(s => parseInt(s.split('/')[0], 10) - 1); for (let k = 1; k + 1 < p.length; k++) f.push(p[0], p[k], p[k + 1]) } }
  return { v: Float32Array.from(v), f: Uint32Array.from(f), nome }
}

/** l'asse in alto: per una statua o un busto, quello lungo cui la cosa è più alta e poggia su una base larga */
export function asseAlto(M: Modello): { asse: 0 | 1 | 2; verso: 1 | -1 } {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < M.v.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], M.v[i + k]); hi[k] = Math.max(hi[k], M.v[i + k]) }
  const asse = [0, 1, 2].reduce((b, k) => hi[k] - lo[k] > hi[b] - lo[b] ? k : b, 0) as 0 | 1 | 2
  // il verso: la cosa poggia su una faccia piana (la base tagliata, la pianta dei piedi): la parte del modello dove c'è
  // tanta superficie piatta che guarda lungo l'asse è il basso
  const span = hi[asse] - lo[asse], piano = [0, 0]
  for (let t = 0; t < M.f.length; t += 3) { const p = [M.f[t], M.f[t + 1], M.f[t + 2]].map(i => [M.v[i * 3], M.v[i * 3 + 1], M.v[i * 3 + 2]])
    const u = [0, 1, 2].map(k => p[1][k] - p[0][k]), w = [0, 1, 2].map(k => p[2][k] - p[0][k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], area = Math.hypot(n[0], n[1], n[2]) / 2
    if (!area || Math.abs(n[asse]) / (area * 2) < 0.9) continue
    const z = (p[0][asse] + p[1][asse] + p[2][asse]) / 3
    if (z < lo[asse] + span * 0.04) piano[0] += area; else if (z > hi[asse] - span * 0.04) piano[1] += area }
  // un busto o una scansione tagliata è aperta dove l'hanno tagliata (lati che appartengono a un triangolo solo): lì è il basso
  const lati = new Map<string, number>(); for (let t = 0; t < M.f.length; t += 3) for (let e = 0; e < 3; e++) { const a = M.f[t + e], b = M.f[t + (e + 1) % 3], k = a < b ? a + ',' + b : b + ',' + a; lati.set(k, (lati.get(k) ?? 0) + 1) }
  const aperto = [0, 0]; for (const [k, c] of lati) { if (c !== 1) continue; const [a, b] = k.split(',').map(Number), z = (M.v[a * 3 + asse] + M.v[b * 3 + asse]) / 2; if (z < lo[asse] + span * 0.1) aperto[0]++; else if (z > hi[asse] - span * 0.1) aperto[1]++ }
  if (aperto[0] > aperto[1] * 3 + 10) return { asse, verso: 1 }
  if (aperto[1] > aperto[0] * 3 + 10) return { asse, verso: -1 }
  if (piano[0] > piano[1] * 2) return { asse, verso: 1 }
  if (piano[1] > piano[0] * 2) return { asse, verso: -1 }
  // senza base piana: la parte più larga sta in basso
  const mezzo = (lo[asse] + hi[asse]) / 2; let sotto = 0, sopra = 0
  for (let i = 0; i < M.v.length; i += 3) { const o = [0, 1, 2].filter(k => k !== asse), r = Math.hypot(M.v[i + o[0]] - (lo[o[0]] + hi[o[0]]) / 2, M.v[i + o[1]] - (lo[o[1]] + hi[o[1]]) / 2); if (M.v[i + asse] < mezzo) sotto += r; else sopra += r }
  return { asse, verso: sotto >= sopra ? 1 : -1 }
}

/** affettare: R fette, ognuna una griglia G×G vista dall'alto, colorata con la luce sulla superficie */
export function affettaModello(M: Modello, o: { R?: number; G?: number; asse?: 0 | 1 | 2; verso?: 1 | -1; materia: [number, number, number]; luce?: V3; D?: number }): Pila {
  const A = o.asse ?? asseAlto(M).asse, verso = o.verso ?? asseAlto(M).verso, [ax, ay] = [0, 1, 2].filter(k => k !== A), R = o.R ?? 160, G = o.G ?? 128, D = o.D ?? 128
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < M.v.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], M.v[i + k]); hi[k] = Math.max(hi[k], M.v[i + k]) }
  const ext = Math.max(hi[ax] - lo[ax], hi[ay] - lo[ay]) * 1.04, cx = (hi[ax] + lo[ax]) / 2, cy = (hi[ay] + lo[ay]) / 2
  const luce = o.luce ?? [-0.45, -0.5, 0.74], L = Math.hypot(...luce), lu = luce.map(v => v / L)
  // i segmenti di ogni fetta, con la normale del loro triangolo
  const seg: { a: [number, number]; b: [number, number]; n: V3 }[][] = Array.from({ length: R }, () => [])
  const P = (i: number): V3 => [M.v[i * 3 + ax], M.v[i * 3 + ay], M.v[i * 3 + A]]
  for (let t = 0; t < M.f.length; t += 3) { const p = [P(M.f[t]), P(M.f[t + 1]), P(M.f[t + 2])]
    const u = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], w = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]]
    let n: V3 = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const nl = Math.hypot(...n) || 1; n = [n[0] / nl, n[1] / nl, n[2] / nl * verso]
    const zmin = Math.min(p[0][2], p[1][2], p[2][2]), zmax = Math.max(p[0][2], p[1][2], p[2][2])
    const r0 = Math.max(0, Math.ceil(((verso > 0 ? zmin - lo[A] : hi[A] - zmax) / (hi[A] - lo[A])) * R - 0.5)), r1 = Math.min(R - 1, Math.floor(((verso > 0 ? zmax - lo[A] : hi[A] - zmin) / (hi[A] - lo[A])) * R - 0.5))
    for (let r = r0; r <= r1; r++) { const z = verso > 0 ? lo[A] + (r + 0.5) / R * (hi[A] - lo[A]) : hi[A] - (r + 0.5) / R * (hi[A] - lo[A]), pts: [number, number][] = []
      for (let e = 0; e < 3; e++) { const a = p[e], b = p[(e + 1) % 3]; if ((a[2] <= z) !== (b[2] <= z)) { const s = (z - a[2]) / (b[2] - a[2]); pts.push([a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s]) } }
      if (pts.length === 2) seg[r].push({ a: pts[0], b: pts[1], n }) } }
  const toG = (x: number, y: number): [number, number] => [(x - cx) / ext * G + G / 2, (y - cy) / ext * G + G / 2]
  const fette: HTMLCanvasElement[] = [], pieni: Uint8Array[] = []
  for (let r = 0; r < R; r++) { const F = new Uint8Array(G * G); const S = seg[r].map(s => ({ a: toG(...s.a), b: toG(...s.b), n: s.n }))
    // dentro: pari/dispari lungo ogni riga
    for (let j = 0; j < G; j++) { const y = j + 0.5, xs: number[] = []; for (const s of S) if ((s.a[1] <= y) !== (s.b[1] <= y)) xs.push(s.a[0] + (y - s.a[1]) / (s.b[1] - s.a[1]) * (s.b[0] - s.a[0])); xs.sort((a, b) => a - b)
      for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.max(0, Math.ceil(xs[k] - 0.5)); i <= Math.min(G - 1, Math.floor(xs[k + 1] - 0.5)); i++) F[j * G + i] = 1 }
    pieni.push(F)
    // la normale di ogni cella del bordo: quella del segmento che ci passa
    const N3 = new Float32Array(G * G * 3); for (const s of S) { const l = Math.max(1, Math.ceil(Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) * 2)); for (let q = 0; q <= l; q++) { const x = Math.floor(s.a[0] + (s.b[0] - s.a[0]) * q / l), y = Math.floor(s.a[1] + (s.b[1] - s.a[1]) * q / l); if (x < 0 || y < 0 || x >= G || y >= G) continue; const k = (y * G + x) * 3; N3[k] = s.n[0]; N3[k + 1] = s.n[1]; N3[k + 2] = s.n[2] } }
    const c = document.createElement('canvas'); c.width = c.height = D; const g = c.getContext('2d')!, id = g.createImageData(D, D)
    for (let Y = 0; Y < D; Y++) for (let X = 0; X < D; X++) { const i = Math.floor(X / D * G), j = Math.floor(Y / D * G); if (!F[j * G + i]) continue
      let n: number[] = [N3[(j * G + i) * 3], N3[(j * G + i) * 3 + 1], N3[(j * G + i) * 3 + 2]]
      if (!n[0] && !n[1] && !n[2]) n = [0, 0, 1] // dentro: si vede solo se è il tetto della fetta, e guarda in su
      const lam = Math.max(0, n[0] * lu[0] + n[1] * lu[1] + n[2] * lu[2]), amb = 0.28, k4 = (Y * D + X) * 4, f = amb + (1 - amb) * lam
      for (let q = 0; q < 3; q++) id.data[k4 + q] = Math.min(255, o.materia[q] * f + 40 * lam ** 12); id.data[k4 + 3] = 255 }
    g.putImageData(id, 0, 0); fette.push(c) }
  return { fette: fette.reverse(), D, passo: 1 }
}
