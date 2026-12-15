// La redazione del reel: prima di montare si decide che reel è. Si sceglie uno stile (le tavole che stanno insieme: lo
// stesso mondo di colore e di luce) e si lascia fuori quello che non c'entra, anche se è bello. Se non ci sono almeno tre
// tavole che stanno insieme, il reel oggi non esce: meglio niente che un mescolone.
import type { Sheet } from '../hands/sheet'
import { redattore } from '../eyes/redattore'

type Lab = [number, number, number]
export function lab(hex: string): Lab {
  const m = hex.replace('#', ''); if (m.length < 6) return [50, 0, 0]
  const lin = (v: number) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4) }
  const [r, g, b] = [0, 2, 4].map(i => lin(parseInt(m.slice(i, i + 2), 16)))
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505, y = 0.2126 * r + 0.7152 * g + 0.0722 * b, z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089
  const f = (t: number) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))]
}
export const dE = (a: Lab, b: Lab) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * 0.8, (a[2] - b[2]) * 0.8)

/** il colore che domina la tavola (il fondo, o il campo pieno che lo copre) */
function tonoDi(f: Sheet): string {
  const piena = f.layers.find(l => l.scale >= 0.99 && l.alpha > 0.7 && l.blend === 'source-over' && !l.meta?.text)
  if (piena) { try { const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d')!; g.fillStyle = f.bg; g.fillRect(0, 0, 1, 1); g.drawImage(piena.canvas, 0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return '#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join('') } catch { /* il fondo */ } }
  return f.bg
}

/** tolleranza: quanto due tavole possono essere diverse di colore e restare «uno stile» (ΔE); quante: al più quante
 *  tavole. Le decide il tavolo della serie (day.ts): l'impalcatura qui misura soltanto */
export function redigiReel(fogli: Sheet[], interesse: number[], o: { tolleranza?: number; quante?: number } = {}): { tieni: number[]; perche: string } | null {
  const tol = o.tolleranza ?? 28, quante = o.quante ?? 5
  const n = fogli.length; if (n < 3) return null
  // si sceglie per qualità di redazione, non per "interesse": l'interesse non distingue la tavola bella dalla generica
  const Q = fogli.map((f, i) => { try { return redattore(f).qualita } catch { return interesse[i] ?? 0.5 } }); interesse = Q
  const L = fogli.map(f => lab(tonoDi(f)))
  // ogni tavola propone il suo mondo: chi le sta vicino (stessa luce, colore vicino) ci entra
  let meglio: { i: number; con: number[]; v: number } | null = null
  for (let i = 0; i < n; i++) {
    const con = fogli.map((_, j) => j).filter(j => dE(L[i], L[j]) < tol && Math.abs(L[i][0] - L[j][0]) < tol * 0.8)
    const v = con.length + con.reduce((a, j) => a + (interesse[j] ?? 0.5), 0) * 0.5
    if (!meglio || v > meglio.v) meglio = { i, con, v }
  }
  if (!meglio || meglio.con.length < 3) return null
  // al più cinque: le più interessanti, nell'ordine in cui sono nate
  const tieni = meglio.con.slice().sort((a, b) => (interesse[b] ?? 0.5) - (interesse[a] ?? 0.5)).slice(0, quante).sort((a, b) => a - b)
  const fuori = n - tieni.length, luce = L[meglio.i][0] > 55 ? 'chiaro' : 'scuro'
  return { tieni, perche: `uno stile solo (${luce}, sul tono ${tonoDi(fogli[meglio.i])}): tengo ${tieni.length} tavole${fuori ? `, ne lascio fuori ${fuori} che non c'entrano` : ''}` }
}

/** quanto lontano può andare il colore di una tavola dal mondo della serie (ΔE), e quante tavole: lo dicono le menti
 *  sedute al tavolo della serie (chi ama novità e complessità tollera mondi lontani, chi ama l'ordine li vuole vicini) */
export function tolleranzaDi(geni: Record<string, number>[]): { tolleranza: number; quante: number } {
  const med = (xs: number[]) => xs.slice().sort((a, b) => a - b)[Math.floor(xs.length / 2)]
  return { tolleranza: med(geni.map(x => 20 + 14 * (x.novita ?? 0.5) + 8 * (x.complessita ?? 0.5) - 8 * (x.ordine ?? 0.5) + 4)), quante: Math.max(3, Math.min(6, Math.round(med(geni.map(x => 3 + 3 * (1 - (x.vuoto ?? 0.5))))))) }
}
