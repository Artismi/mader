/**
 * La mano libera: azione libera dentro le regole, non scelta da un elenco.
 *
 * Le regole di ogni strumento (hands/tools*.ts) descrivono già lo spazio di tutte le mosse possibili: ogni volta che lo
 * strumento ha bisogno di decidere qualcosa (dove, quanto grande, che colore, quanto forte, quale variante) chiede un
 * numero alla sua sorgente `r`. Finora quella sorgente era il caso. Qui diventa il cervello di chi fa: ogni numero che lo
 * strumento chiede è un valore continuo, che dipende da quello che pensa (il senso della parola su cui lavora) e da come
 * sta (i bisogni), con un po' di esplorazione. Così ogni parametro di ogni strumento è controllato, uno per uno, senza
 * scrivere niente strumento per strumento.
 *
 * Imparare: dopo il gesto lo studio sa di quanto la tavola è migliorata (delta). Ogni numero si sposta nella direzione
 * della sua esplorazione se è andata meglio del solito, al contrario se peggio: perturbazione dei nodi (Werfel, Xie e
 * Seung 2005: scala bene con tanti parametri, senza gradienti). L'ampiezza dell'esplorazione segue la regola di 1/5
 * (Rechenberg 1973): si allarga se più di un gesto su cinque migliora, si stringe se meno.
 * Il valore di ogni numero è Φ(b_k + W_k·x + ε_k), Φ la ripartizione normale: b per strumento, W comune (lega il contesto ai numeri).
 * Puro, piccolo, salvabile (int8 in base64).
 */
import { glomeruli } from './fungo'
import { sensoDi } from './guardare'
import { PULSIONI } from './cervello'

export const K = 24 // quanti parametri propri per gesto: oltre il 24° numero decide il caso (non si riusano a giro)
const G = 32 // il senso della parola, ridotto a 32
const D = G + PULSIONI.length + 1 // contesto: senso, bisogni, costante
export interface Mano { b: Record<string, Float32Array>; W: Float32Array; sigma: number; base: Record<string, number>; scala: Record<string, number>; prove: number; meglio: number }

export function nuovaMano(): Mano { return { b: {}, W: new Float32Array(K * D), sigma: 1, base: {}, scala: {}, prove: 0, meglio: 0 } }

/** il contesto di un gesto: il senso della parola (dal fungo: i suoi glomeruli, ridotti) e i bisogni di adesso */
export function contesto(parola: string, bisogni: Record<string, number> = {}): Float32Array {
  const x = new Float32Array(D), g = glomeruli(sensoDi(parola))
  for (let i = 0; i < g.length; i++) x[i % G] += g[i] * 0.5
  PULSIONI.forEach((p, i) => { x[G + i] = bisogni[p] ?? 0 })
  x[D - 1] = 1
  return x
}

const gauss = (r: () => number) => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) }
// la funzione di ripartizione normale (Φ): con niente imparato (z = 0) ed esplorazione 1, Φ(ε) è esattamente uniforme
// come il caso di prima; imparando la media si sposta e l'esplorazione si stringe
const erf = (x: number) => { const t = 1 / (1 + 0.3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y }
const Phi = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2))

/**
 * La sorgente di numeri del cervello per un gesto con uno strumento: `r` si dà allo strumento al posto del caso;
 * `fine(delta)` si chiama quando si sa com'è andata.
 */
export function flusso(M: Mano, strumento: string, x: Float32Array, caso: () => number): { r: () => number; fine: (delta: number) => void; usati: () => number } {
  const b = M.b[strumento] ??= new Float32Array(K)
  const eps = new Float32Array(K), quanti = new Uint16Array(K); let k = 0
  // la lettura del contesto per ogni parametro si fa una volta sola
  const zs = new Float32Array(K); for (let i = 0; i < K; i++) { let z = b[i]; for (let j = 0; j < D; j++) z += M.W[i * D + j] * x[j]; zs[i] = z }
  const r = () => {
    // oltre il 24° numero non si riusano i primi a giro: due parametri diversi legati allo stesso valore imparato
    // (una posizione e un colore, poniamo) imparavano l'uno per l'altro. Quelli in più li decide il caso
    if (k >= K) { k++; return caso() }
    const s = k
    const e = gauss(caso) * M.sigma; eps[s] += e; quanti[s]++; k++
    return Math.min(0.999999, Math.max(0, Phi(zs[s] + e)))
  }
  const fine = (delta: number) => {
    const n = Math.min(k, K); if (!n) return
    // quanto è andata meglio del solito per questo strumento, in unità della sua variabilità
    const base = M.base[strumento] ?? delta, sc = M.scala[strumento] ?? Math.max(1e-3, Math.abs(delta))
    const d = Math.max(-3, Math.min(3, (delta - base) / sc))
    M.base[strumento] = base * 0.9 + delta * 0.1; M.scala[strumento] = Math.max(1e-3, sc * 0.9 + Math.abs(delta - base) * 0.1)
    const eta = 0.15 / Math.max(0.2, M.sigma)
    for (let i = 0; i < n; i++) {
      const g = eta * d * eps[i] / Math.sqrt(quanti[i] || 1)
      b[i] += g
      for (let j = 0; j < D; j++) M.W[i * D + j] += g * x[j] * 0.3
    }
    // la regola di 1/5
    M.prove++; if (delta > base) M.meglio++
    if (M.prove >= 10) { const q = M.meglio / M.prove; M.sigma = Math.max(0.15, Math.min(1.5, M.sigma * (q > 0.2 ? 1.15 : 0.87))); M.prove = 0; M.meglio = 0 }
  }
  let finito = false
  return { r, fine: (delta: number) => { if (finito) return; finito = true; fine(delta) }, usati: () => k }
}

// ── da tenere nello stato: int8 (×16) in base64 ──
export type ManoCompatta = { s: number; b: Record<string, string>; W: string; base: Record<string, number>; scala: Record<string, number> }
const b64 = (u: Uint8Array) => { let t = ''; for (const c of u) t += String.fromCharCode(c); return typeof btoa === 'function' ? btoa(t) : Buffer.from(t, 'binary').toString('base64') }
const deb64 = (x: string) => { const t = typeof atob === 'function' ? atob(x) : Buffer.from(x, 'base64').toString('binary'); return Uint8Array.from(t, c => c.charCodeAt(0)) }
const a8 = (f: Float32Array) => b64(new Uint8Array(Int8Array.from(f, v => Math.max(-127, Math.min(127, Math.round(v * 16)))).buffer))
const f8 = (s: string, n: number) => { const i = new Int8Array(deb64(s).buffer); const f = new Float32Array(n); for (let k = 0; k < n && k < i.length; k++) f[k] = i[k] / 16; return f }
export function compattaMano(M: Mano): ManoCompatta { return { s: Math.round(M.sigma * 100) / 100, b: Object.fromEntries(Object.entries(M.b).map(([k, v]) => [k, a8(v)])), W: a8(M.W), base: M.base, scala: M.scala } }
export function scompattaMano(c: ManoCompatta): Mano { return { b: Object.fromEntries(Object.entries(c.b).map(([k, v]) => [k, f8(v, K)])), W: f8(c.W, K * D), sigma: c.s, base: c.base ?? {}, scala: c.scala ?? {}, prove: 0, meglio: 0 } }

const vive = new Map<string, { M: Mano; c?: ManoCompatta }>()
/** la mano libera di un abitante, viva in memoria finché il suo stato compatto è lo stesso */
export function manoDi(id: string, store: { manoLibera?: ManoCompatta }): Mano {
  const h = vive.get(id); if (h && h.c === store.manoLibera) return h.M
  const M = store.manoLibera ? scompattaMano(store.manoLibera) : nuovaMano(); vive.set(id, { M, c: store.manoLibera }); return M
}
export function riponiMano(id: string, store: { manoLibera?: ManoCompatta }, M: Mano) { store.manoLibera = compattaMano(M); vive.set(id, { M, c: store.manoLibera }) }
