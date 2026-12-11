/**
 * L'orecchio: giudica una frase melodica come la sentirebbe chi ha nell'orecchio molta musica. Non compone e non copia.
 *
 * Le ATTESE (come in IDyOM: Pearce 2005, «The construction and evaluation of statistical models of melodic structure»):
 * la probabilità della nota che arriva, data quelle prima, da due punti di vista combinati come prodotto normalizzato
 * (Pearce, Conklin e Wiggins 2005): l'intervallo dato i due intervalli prima (ordini 2, 1, 0 fusi col metodo di
 * Witten e Bell 1991) e il grado dato il grado prima. La sorpresa di una nota è −log₂ p (contenuto d'informazione).
 * Il piacere sta a metà fra troppo prevedibile e troppo sorprendente (Gold, Pearce, Mas-Herrero, Dagher e Zatorre 2019,
 * J. Neuroscience 39:47) [a memoria]: il bersaglio della sorpresa è un percentile delle frasi vere, scelto dall'audacia.
 *
 * I TRATTI di una frase (estensione, passi per grado, salto medio, salti seguiti da un ritorno — Huron 2006, «Sweet
 * Anticipation»; von Hippel e Huron 2000 —, dove sta il culmine, come chiude) si confrontano con quelli di frasi vere.
 *
 * Le statistiche vengono dai 370 corali di J. S. Bach (pubblico dominio; codifica Humdrum di Craig Sapp), ridotte a
 * conteggi e a valori dei tratti da `apps/artista/scripts/corali.ts`: nel repository non c'è nessuna melodia.
 */
export type Tabella = Record<string, Record<string, number>>
export type Conteggi = { I0: Tabella; I1: Tabella; I2: Tabella; G1: Tabella }
export type Tratti = { sorpresa: number; estensione: number; passi: number; salto: number; ritorno: number; culmine: number; chiude: number }
export const NOMI_TRATTI: (keyof Tratti)[] = ['sorpresa', 'estensione', 'passi', 'salto', 'ritorno', 'culmine', 'chiude']
export type Riferimento = Record<keyof Tratti, number[]>   // valori ordinati, frase per frase, della metà non vista

const lim = (x: number) => Math.max(-12, Math.min(12, x))
const grado = (m: number, tonica: number) => ((m - tonica) % 12 + 12) % 12
/** Witten–Bell: la stima di un ordine, fusa con quella dell'ordine sotto in proporzione a quanto il contesto è noto */
function wb(t: Record<string, number> | undefined, v: number, sotto: number): number {
  if (!t) return sotto; let tot = 0, tipi = 0; for (const k in t) { tot += t[k]; tipi++ }
  const l = tot / (tot + tipi); return l * ((t[v] ?? 0) / tot) + (1 - l) * sotto
}
/** probabilità di ognuna delle 25 note possibili dopo `storia` (intervalli da −12 a +12), normalizzata */
export function attese(C: Conteggi, storia: number[], tonica: number, minore: boolean): Map<number, number> {
  const n = storia.length, ult = storia[n - 1], i1 = n >= 2 ? lim(storia[n - 1] - storia[n - 2]) : null, i2 = n >= 3 ? lim(storia[n - 2] - storia[n - 3]) : null
  const t0 = C.I0[''] ?? {}; let tot0 = 0; for (const k in t0) tot0 += t0[k]
  const out = new Map<number, number>(); let somma = 0
  for (let iv = -12; iv <= 12; iv++) { const p0 = ((t0[iv] ?? 0) + 1) / (tot0 + 25)
    const p1 = i1 !== null ? wb(C.I1[String(i1)], iv, p0) : p0, p2 = i1 !== null && i2 !== null ? wb(C.I2[`${i1},${i2}`], iv, p1) : p1
    const pg = wb(C.G1[`${minore ? 'm' : 'M'},${grado(ult, tonica)}`], grado(ult + iv, tonica), 1 / 12)
    const p = p2 * pg; out.set(ult + iv, p); somma += p }
  for (const [k, v] of out) out.set(k, v / somma)
  return out
}
/** la sorpresa media di una frase (bit per nota, dalla seconda nota in poi) */
export function sorpresa(C: Conteggi, frase: number[], tonica: number, minore: boolean): number {
  let s = 0, k = 0
  for (let i = 1; i < frase.length; i++) { const iv = frase[i] - frase[i - 1]; if (Math.abs(iv) > 12) { s += 12; k++; continue }
    const p = attese(C, frase.slice(0, i), tonica, minore).get(frase[i]) ?? 1e-6; s += -Math.log2(p); k++ }
  return k ? s / k : 0
}
export function tratti(C: Conteggi, frase: number[], tonica: number, minore: boolean): Tratti {
  const iv = frase.slice(1).map((m, i) => m - frase[i]), salti = iv.map((x, i) => [x, i] as const).filter(([x, i]) => Math.abs(x) >= 5 && i < iv.length - 1)
  const mx = Math.max(...frase), g = grado(frase[frase.length - 1], tonica), terza = minore ? 3 : 4
  return {
    sorpresa: sorpresa(C, frase, tonica, minore), estensione: mx - Math.min(...frase),
    passi: iv.length ? iv.filter(x => x !== 0 && Math.abs(x) <= 2).length / iv.length : 0, salto: iv.length ? iv.reduce((s, x) => s + Math.abs(x), 0) / iv.length : 0,
    ritorno: salti.length ? salti.filter(([x, i]) => Math.sign(iv[i + 1]) === -Math.sign(x)).length / salti.length : 1,
    culmine: frase.length > 1 ? frase.indexOf(mx) / (frase.length - 1) : 0, chiude: g === 0 ? 1 : g === 7 || g === terza ? 0.5 : 0,
  }
}
/** dove sta un valore fra le frasi vere: il percentile (0–1). Con valori uguali (tratti come «chiude» ne hanno pochi)
 *  conta metà dei pari: il rango medio, altrimenti il valore più comune finirebbe sul bordo basso del suo blocco. */
export const percentile = (ord: number[], x: number) => {
  if (!ord.length) return 0.5
  const primo = (strett: boolean) => { let lo = 0, hi = ord.length; while (lo < hi) { const m = (lo + hi) >> 1; if (strett ? ord[m] < x : ord[m] <= x) lo = m + 1; else hi = m } return lo }
  return (primo(true) + primo(false)) / 2 / ord.length
}
/** densità di un tratto fra le frasi vere: stima a nuclei gaussiani, larghezza con la regola di Silverman (1986).
 *  Una frase vale quanto le sue caratteristiche sono comuni fra le frasi vere: anche le frasi vere agli estremi
 *  restano plausibili, mentre le combinazioni che Bach non fa mai valgono quasi nulla. */
const cache = new WeakMap<number[], number>()
function larghezza(o: number[]): number {
  let h = cache.get(o); if (h !== undefined) return h
  const n = o.length, media = o.reduce((a, b) => a + b, 0) / n, ds = Math.sqrt(o.reduce((a, b) => a + (b - media) ** 2, 0) / n)
  const iqr = o[Math.floor(0.75 * n)] - o[Math.floor(0.25 * n)], sig = Math.min(ds, iqr > 0 ? iqr / 1.34 : ds) || ds || 1
  h = 0.9 * sig * n ** -0.2; cache.set(o, h); return h
}
export function densita(o: number[], x: number): number {
  const h = larghezza(o); let s = 0; for (const v of o) { const z = (x - v) / h; s += Math.exp(-0.5 * z * z) }
  return s / (o.length * h * Math.sqrt(2 * Math.PI))
}
/** il voto: somma dei log-densità dei tratti (come se fossero indipendenti). L'audacia sposta il bersaglio della
 *  sorpresa: la distribuzione vera viene fatta scorrere perché la sua mediana cada al percentile `0,3 + 0,6·audacia`. */
export function voto(R: Riferimento, T: Tratti, audacia = 0.5): { voto: number; dettagli: Record<string, number> } {
  const dettagli: Record<string, number> = {}; let v = 0
  for (const k of NOMI_TRATTI) { const o = R[k], n = o.length
    const sposta = k === 'sorpresa' ? o[Math.min(n - 1, Math.floor((0.3 + 0.6 * audacia) * n))] - o[n >> 1] : 0
    dettagli[k] = Math.log(densita(o, T[k] - sposta) + 1e-9); v += dettagli[k] }
  return { voto: v, dettagli }
}
