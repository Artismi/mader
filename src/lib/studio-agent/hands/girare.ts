// Girare una cosa in profondità senza il 3D: la cosa letta a macchie viene pensata come una pila di fette ellittiche
// (ogni riga della sagoma è un'ellisse larga quanto la sagoma, profonda quanto l'abitante immagina lo spessore).
// Girandola, le macchie della superficie scivolano sulle fette, si stringono verso il bordo e spariscono dietro;
// la sagoma si stringe (se la cosa è piatta) o resta (se è tornita). Inclinandola, le fette si schiacciano e si spostano.
// È tutto 2D: i punti delle macchie si spostano sul piano, i colori e le trame restano quelli letti.
import type { Scena, Strato } from './vettori'
type Pt = [number, number]

export type Giro = { /** girare attorno all'asse verticale (radianti) */ gira?: number; /** inclinare verso chi guarda */ inclina?: number; /** spessore rispetto alla larghezza: 1 tornito, 0.2 una lastra */ spessore?: number; /** prospettiva: 0 nessuna */ prospettiva?: number }

/** le fette della sagoma: per ogni riga, centro e mezza larghezza (in unità d'altezza) */
function fette(path: Pt[], asp: number, G = 240) {
  const ys = path.map(p => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), c = new Float64Array(G), a = new Float64Array(G)
  for (let r = 0; r < G; r++) { const y = y0 + (y1 - y0) * (r + 0.5) / G, xs: number[] = []
    for (let i = 0; i < path.length; i++) { const [xa, ya] = path[i], [xb, yb] = path[(i + 1) % path.length]; if ((ya <= y) !== (yb <= y)) xs.push((xa + (y - ya) / (yb - ya) * (xb - xa)) * asp) }
    if (xs.length >= 2) { const l = Math.min(...xs), rr = Math.max(...xs); c[r] = (l + rr) / 2; a[r] = Math.max(1e-4, (rr - l) / 2) } else { c[r] = r ? c[r - 1] : 0.5 * asp; a[r] = r ? a[r - 1] : 1e-3 } }
  const riga = (y: number) => Math.max(0, Math.min(G - 1, Math.floor((y - y0) / ((y1 - y0) || 1) * G)))
  return { c, a, riga, yc: (y0 + y1) / 2 }
}

/** quanto la cosa sembra tornita: il centro delle fette sta su una linea dritta */
export function tornitura(path: Pt[], asp = 1): number {
  const F = fette(path, asp), n = F.c.length, m = F.c.reduce((s, v) => s + v, 0) / n, amax = Math.max(...F.a)
  const dev = Math.sqrt(F.c.reduce((s, v) => s + (v - m) ** 2, 0) / n) / (amax || 1)
  return Math.max(0, 1 - dev * 4)
}

export function gira(S: Scena, o: Giro, asp = 1): Scena {
  const base = S.strati.find(s => s.id === -1); if (!base) return S
  const F = fette(base.path, asp), phi = o.gira ?? 0, th = o.inclina ?? 0, sp = o.spessore ?? (0.35 + 0.65 * tornitura(base.path, asp)), f = o.prospettiva ? 1 / o.prospettiva : 0
  const cf = Math.cos(phi), sf = Math.sin(phi), ct = Math.cos(th), st = Math.sin(th)
  const proietta = (X: number, Y: number, Z: number, c: number): Pt => {
    // gira, poi inclina, poi la prospettiva
    const X1 = X * cf + Z * sf, Z1 = -X * sf + Z * cf, Y2 = Y * ct - Z1 * st, Z2 = Y * st + Z1 * ct, k = f ? f / (f - Z2) : 1
    return [(c + X1 * k) / asp, F.yc + Y2 * k] }
  // un punto della superficie davanti: dove sta sull'ellisse della sua fetta, e se dopo il giro si vede ancora
  const punto = (p: Pt): { q: Pt; visto: boolean } => { const r = F.riga(p[1]), a = F.a[r], b = a * sp, c = F.c[r]
    let t = Math.asin(Math.max(-1, Math.min(1, (p[0] * asp - c) / a)))
    const d = Math.atan2(b * sf, a * cf), visto = Math.abs(t + d) < Math.PI / 2
    // dietro: il punto si ferma sul bordo visibile (la macchia si stringe contro il contorno, come quando gira via)
    if (!visto) t = Math.sign(t + d) * (Math.PI / 2 - 1e-3) - d
    return { q: proietta(a * Math.sin(t), p[1] - F.yc, b * Math.cos(t), c), visto } }
  const strati: Strato[] = S.strati.map(s => {
    if (s.id === -1) {
      // la sagoma: ogni fetta, girata, è larga sqrt(a²cos²φ + b²sin²φ)
      return { ...s, path: s.path.map(p => { const r = F.riga(p[1]), a = F.a[r], b = a * sp, c = F.c[r], lato = Math.sign(p[0] * asp - c) || 1, w = Math.sqrt(a * a * cf * cf + b * b * sf * sf)
        return proietta(lato * w * cf, p[1] - F.yc, lato * w * sf, c) }) }
    }
    if (!s.nome.includes('soggetto')) return s
    const P = s.path.map(punto), vis = P.filter(x => x.visto).length / (P.length || 1)
    // una macchia quasi tutta dietro non si vede più
    return { ...s, path: P.map(x => x.q), nascosto: s.nascosto || vis < 0.25 }
  })
  const nome = [phi ? `giro di ${Math.round(phi * 180 / Math.PI)}°` : '', th ? `inclino di ${Math.round(th * 180 / Math.PI)}°` : ''].filter(Boolean).join(' e ')
  return { ...S, strati, mosse: [...S.mosse, `${nome} (spessore ${sp.toFixed(2)})`] }
}
