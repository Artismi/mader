// Imparare la cosa giusta: le decisioni alte (la sagoma della serie, la scala dei corpi, l'accoppiata dei caratteri, il
// passaggio del reel) sono bracci di un bandito; ognuno ha una Beta(a, b) di successi e insuccessi. Si sceglie campionando
// (Thompson): quello che ha funzionato esce più spesso, quello che non si è provato ha ancora le sue possibilità. Il
// premio viene due volte: subito dal redattore (la qualità media delle tavole della serie) e dopo dal pubblico (lo z del
// post, quando i numeri si sono assestati), con un peso più alto. Si dimentica piano: i gusti cambiano.
import type { AgentState } from '../core/types'

type Beta = { a: number; b: number; n: number }
type Banco = Record<string, Record<string, Beta>>
type ConBanco = AgentState & { bandito?: Banco }

const banco = (st: AgentState): Banco => ((st as ConBanco).bandito ??= {})

function normale(r: () => number) { let u = 0, v = 0; while (u === 0) u = r(); while (v === 0) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) }
/** Gamma(k, 1) con Marsaglia–Tsang (e il trucco per k < 1) */
function gamma(k: number, r: () => number): number {
  if (k < 1) return gamma(k + 1, r) * Math.pow(r() || 1e-9, 1 / k)
  const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d)
  for (;;) {
    let x: number, v: number
    do { x = normale(r); v = 1 + c * x } while (v <= 0)
    v = v * v * v; const u = r()
    if (u < 1 - 0.0331 * x ** 4 || Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v
  }
}
const campiona = (B: Beta, r: () => number) => { const x = gamma(B.a, r), y = gamma(B.b, r); return x / (x + y) }

/** sceglie fra le opzioni campionando dalla Beta di ognuna (prima volta: Beta(1,1), tutte alla pari) */
export function scegliBraccio(st: AgentState, decisione: string, opzioni: string[], r: () => number): string {
  const D = (banco(st)[decisione] ??= {})
  let best = opzioni[0], bv = -1
  for (const o of opzioni) { const B = D[o] ?? { a: 1, b: 1, n: 0 }, v = campiona(B, r); if (v > bv) { bv = v; best = o } }
  return best
}

/** il premio (0..1) di una scelta; peso 1 per il redattore, di più per il pubblico. Ogni aggiornamento dimentica un poco */
export function premiaBraccio(st: AgentState, decisione: string, scelta: string, x: number, peso = 1) {
  const D = (banco(st)[decisione] ??= {})
  for (const B of Object.values(D)) { B.a = 1 + (B.a - 1) * 0.985; B.b = 1 + (B.b - 1) * 0.985 }
  const B = (D[scelta] ??= { a: 1, b: 1, n: 0 }), v = Math.max(0, Math.min(1, x))
  B.a += v * peso; B.b += (1 - v) * peso; B.n++
}

/** premia tutte le scelte di una serie (quelle scritte nel brief) */
export function premiaScelte(st: AgentState, scelte: Record<string, string> | undefined, x: number, peso = 1) {
  if (!scelte) return
  for (const [d, s] of Object.entries(scelte)) premiaBraccio(st, d, s, x, peso)
}

/** in parole: per ogni decisione, la scelta che finora va meglio */
export function riassuntoBandito(st: AgentState): string {
  return Object.entries(banco(st)).filter(([d]) => !d.includes('|')).map(([d, D]) => {
    const m = Object.entries(D).filter(([, B]) => B.n >= 2).map(([o, B]) => [o, B.a / (B.a + B.b)] as const).sort((a, b) => b[1] - a[1])[0]
    return m ? `${d}: ${m[0]} (${Math.round(m[1] * 100)}%)` : ''
  }).filter(Boolean).join('; ')
}

/** quanto una mente crede, adesso, in un'opzione: un campione dalla sua Beta (0..1; 0.5 vuol dire «non so») */
export function campionaBraccio(st: AgentState, decisione: string, opzione: string, r: () => number): { v: number; n: number } {
  const B = banco(st)[decisione]?.[opzione]
  return B ? { v: campiona(B, r), n: B.n } : { v: 0.5, n: 0 }
}
