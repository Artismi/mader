// Dove si mette una cosa. Non a caso e non in uno schema fisso: guardando quello che c'è già. Ogni pezzo si posa in un
// rapporto con gli altri (accanto, appoggiato, in parte sopra, sulla stessa linea, nel vuoto che resta) e il rapporto si
// sceglie col gusto di chi lo mette: chi ama la densità sovrappone, chi ama il vuoto lascia aria, chi ama l'ordine allinea,
// chi ama lo squilibrio non rimette il peso al centro. Il rapporto scelto si dice, così chi guarda sa perché è lì.
import type { Layer, Sheet } from './sheet'

export type Scatola = { x0: number; y0: number; x1: number; y1: number }
const TXT = (l: Layer) => !!l.meta?.text || /testo|tipografia|etichette|firma|piastra/.test(l.kind)
const pagina = (s: Sheet, l: Layer) => l.scale >= 0.98 * Math.max(s.W, s.H) / Math.min(s.W, s.H) - 0.02 || l.kind === 'fondo'

/** il riquadro di un livello sul foglio, in frazioni della pagina (senza contare la rotazione) */
export function scatola(s: Sheet, l: Pick<Layer, 'x' | 'y' | 'scale' | 'canvas'>): Scatola {
  const side = Math.min(s.W, s.H) * l.scale, m = Math.max(l.canvas.width, l.canvas.height), w = side * l.canvas.width / m / s.W, h = side * l.canvas.height / m / s.H
  return { x0: l.x - w / 2, y0: l.y - h / 2, x1: l.x + w / 2, y1: l.y + h / 2 }
}
const area = (b: Scatola) => Math.max(0, b.x1 - b.x0) * Math.max(0, b.y1 - b.y0)
const inter = (a: Scatola, b: Scatola) => area({ x0: Math.max(a.x0, b.x0), y0: Math.max(a.y0, b.y0), x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1) })
const nomeDi = (l: Layer) => l.kind.replace(/^elemento:|^pelle:/, '')

export type Posa = { x: number; y: number; detto: string; rapporto: string }

/** dove posare `l` su `s`, guardando i pezzi che ci sono (e i testi, che non si coprono) */
export function posaRispetto(s: Sheet, l: Layer, gusto: Record<string, number>, r: () => number, escludi: Set<string> = new Set()): Posa {
  const g = (k: string) => gusto[k] ?? 0.5
  const altri = s.layers.filter(x => x !== l && x.id !== l.id && !escludi.has(x.id) && !pagina(s, x))
  const fig = altri.filter(x => !TXT(x)), testi = altri.filter(TXT)
  const B = scatola(s, l), w = B.x1 - B.x0, h = B.y1 - B.y0
  const cand: Posa[] = []
  const vuole = 0.02 + 0.35 * g('densita') - 0.2 * g('vuoto') // quanto vuole sovrapporsi (frazione della sua area)
  const aria = 0.01 + 0.05 * g('vuoto')
  for (const o of fig.slice(-6)) { const b = scatola(s, o), n = nomeDi(o)
    const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2
    // accanto (con un filo d'aria), appoggiato (si toccano), in parte sopra (un angolo che entra)
    for (const [dx, dy, dove] of [[1, 0, 'a destra'], [-1, 0, 'a sinistra'], [0, 1, 'sotto'], [0, -1, 'sopra']] as const) {
      const gx = dx * ((b.x1 - b.x0) / 2 + w / 2), gy = dy * ((b.y1 - b.y0) / 2 + h / 2)
      cand.push({ x: cx + gx + dx * aria, y: cy + gy + dy * aria, detto: `${dove} del ${n}, con un filo d'aria`, rapporto: 'accanto' })
      cand.push({ x: cx + gx * 0.72 + (dy ? (r() - 0.5) * w * 0.4 : 0), y: cy + gy * 0.72 + (dx ? (r() - 0.5) * h * 0.4 : 0), detto: `${dove} del ${n}, che ci entra un poco`, rapporto: 'sopra' })
    }
    // sulla stessa linea: stesso asse orizzontale o verticale, a una distanza scelta
    const d = 0.18 + 0.25 * r()
    cand.push({ x: cx + (cx < 0.5 ? d : -d), y: cy, detto: `sulla stessa linea del ${n}`, rapporto: 'allineato' })
    cand.push({ x: cx, y: cy + (cy < 0.5 ? d : -d), detto: `in colonna col ${n}`, rapporto: 'allineato' })
  }
  // il vuoto più grande che resta (su una griglia), e i punti forti dei terzi
  for (let i = 1; i < 6; i++) for (let j = 1; j < 6; j++) { const x = i / 6, y = j / 6, b = { x0: x - w / 2, y0: y - h / 2, x1: x + w / 2, y1: y + h / 2 }
    if (!fig.some(o => inter(scatola(s, o), b) > 0)) cand.push({ x, y, detto: `nel vuoto ${y < 0.4 ? 'in alto' : y > 0.6 ? 'in basso' : 'a metà'}${x < 0.4 ? ' a sinistra' : x > 0.6 ? ' a destra' : ''}`, rapporto: 'vuoto' }) }
  for (const [x, y] of [[1 / 3, 1 / 3], [2 / 3, 1 / 3], [1 / 3, 2 / 3], [2 / 3, 2 / 3]]) cand.push({ x, y, detto: 'su un punto forte dei terzi', rapporto: 'terzi' })
  if (!cand.length) return { x: l.x, y: l.y, detto: 'dove era', rapporto: 'resta' }
  // il peso di quello che c'è: dove sta il baricentro, e dove lo vorrebbe chi posa
  let mx = 0, my = 0, ma = 0; for (const o of fig) { const b = scatola(s, o), a = area(b); mx += a * (b.x0 + b.x1) / 2; my += a * (b.y0 + b.y1) / 2; ma += a }
  const voglia: Record<string, number> = { accanto: 0.4 + g('ordine') * 0.3, sopra: 0.2 + g('densita') * 0.6, allineato: 0.2 + g('ordine') * 0.7 + g('simmetria') * 0.3, vuoto: 0.2 + g('vuoto') * 0.7, terzi: 0.2 + g('terzi') * 0.6, resta: 0 }
  const val = (p: Posa) => {
    const b = { x0: p.x - w / 2, y0: p.y - h / 2, x1: p.x + w / 2, y1: p.y + h / 2 }
    const fuori = Math.max(0, 0.04 - b.x0) + Math.max(0, b.x1 - 0.96) + Math.max(0, 0.04 - b.y0) + Math.max(0, b.y1 - 0.96)
    const sov = fig.reduce((a, o) => a + inter(scatola(s, o), b), 0) / Math.max(1e-6, area(b))
    const suTesto = testi.reduce((a, o) => a + inter(scatola(s, o), b), 0) / Math.max(1e-6, area(b))
    const a = area(b), bx = (mx + a * p.x) / (ma + a), by = (my + a * p.y) / (ma + a)
    const equilibrio = Math.hypot(bx - 0.5, by - 0.5) * (1 - g('squilibrio'))
    return voglia[p.rapporto] - 6 * fuori - 1.5 * Math.abs(sov - vuole) - 3 * suTesto - 1.2 * equilibrio + 0.25 * r()
  }
  return cand.map(p => ({ p, v: val(p) })).sort((a, b) => b.v - a.v)[0].p
}
