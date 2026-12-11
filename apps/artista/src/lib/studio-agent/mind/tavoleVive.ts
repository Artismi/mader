// Le tavole vive. Gli abitanti ragionano in tavole: ognuno ha le sue, ci torna sopra per farle dire meglio il concetto,
// ne fa altre collegate (una serie), ci mette dentro le animazioni (sono parte della ricerca, non una cosa del reel), e
// altri ci mettono mano. Una tavola viva tiene: il concetto, le versioni (il foglio sta nel cassetto, qui solo il suo
// nome; con le animazioni, il voto, la nota di cosa è cambiato e chi l'ha fatto), i legami con altre tavole, chi ci ha
// lavorato, e se è aperta, pronta o già uscita.
// Il reel lo progettano insieme a partire da qui: tavole che raccontano una storia simile, elementi in comune per
// passare dall'una all'altra.

export type AnimaStrato = { mano: string; chi: string; fondi: string; alfa: number }
export type Elemento = { kind: string; tema?: string; chi?: string; dove?: [number, number] }
export type Versione = { g: number; foglio: string; anima: AnimaStrato[]; voto: number; nota: string; chi: string; elementi: Elemento[] }
export type TavolaViva = { id: string; chi: string; concetto: string; parole: string[]; nata: number; versioni: Versione[]; legami: string[]; mani: string[]; stato: 'aperta' | 'pronta' | 'uscita'; uscita?: number }
export type Tavole = { l: TavolaViva[]; n: number }

const MAX_VERSIONI = 6, MAX_TAVOLE = 400
export const tavoleDi = (A: { tavole?: Tavole }): Tavole => (A.tavole ??= { l: [], n: 0 })
export const ultima = (T: TavolaViva): Versione | undefined => T.versioni[T.versioni.length - 1]
export const migliore = (T: TavolaViva): Versione | undefined => T.versioni.slice().sort((a, b) => b.voto - a.voto)[0]
export const diChi = (TT: Tavole, chi: string) => TT.l.filter(t => t.chi === chi)

/** una tavola nuova; restituisce anche i fogli da togliere dal cassetto se le tavole sono troppe (le più vecchie uscite) */
export function nuova(TT: Tavole, chi: string, concetto: string, parole: string[], g: number): { T: TavolaViva; via: string[] } {
  const T: TavolaViva = { id: 'tv' + (++TT.n), chi, concetto, parole: [...new Set(parole.map(p => p.toLowerCase()))].slice(0, 12), nata: g, versioni: [], legami: [], mani: [chi], stato: 'aperta' }
  TT.l.push(T); const via: string[] = []
  while (TT.l.length > MAX_TAVOLE) { const k = TT.l.findIndex(t => t.stato === 'uscita') ; const [x] = TT.l.splice(k < 0 ? 0 : k, 1); via.push(...x.versioni.map(v => v.foglio)); for (const t of TT.l) t.legami = t.legami.filter(id => id !== x.id) }
  return { T, via }
}

/** una versione nuova (qualcuno ci è tornato sopra); tiene le ultime e la migliore, e dice quali fogli non servono più */
export function versione(T: TavolaViva, v: Versione): string[] {
  T.versioni.push(v); if (!T.mani.includes(v.chi)) T.mani.push(v.chi)
  const via: string[] = []
  while (T.versioni.length > MAX_VERSIONI) { const best = migliore(T)!, k = T.versioni.findIndex(x => x !== best && x !== ultima(T)); const [x] = T.versioni.splice(k < 0 ? 0 : k, 1); via.push(x.foglio) }
  return via
}

export function collega(TT: Tavole, a: string, b: string) {
  const A = TT.l.find(t => t.id === a), B = TT.l.find(t => t.id === b); if (!A || !B || a === b) return
  if (!A.legami.includes(b)) A.legami.push(b); if (!B.legami.includes(a)) B.legami.push(a)
}

/** quanto due tavole raccontano una storia simile: parole del concetto in comune, legami tra le parole (dal lessico,
 *  se si passa la funzione), elementi dello stesso tipo o della stessa ricerca, lo stesso autore (una serie) */
export function affinita(a: TavolaViva, b: TavolaViva, legame?: (x: string, y: string) => number): number {
  const A = new Set(a.parole), B = new Set(b.parole), comuni = [...A].filter(x => B.has(x)).length, jac = comuni / Math.max(1, new Set([...A, ...B]).size)
  let rel = 0; if (legame) { for (const x of A) for (const y of B) rel = Math.max(rel, legame(x, y)) }
  const ea = ultima(a)?.elementi ?? [], eb = ultima(b)?.elementi ?? []
  const temi = ea.filter(e => e.tema && eb.some(f => f.tema === e.tema)).length, tipi = ea.filter(e => eb.some(f => f.kind === e.kind)).length
  return Math.min(1, jac * 0.9 + rel * 0.4 + Math.min(1, temi * 0.35) * 0.3 + Math.min(1, tipi * 0.1) * 0.1 + (a.chi === b.chi ? 0.1 : 0) + (a.legami.includes(b.id) ? 0.2 : 0))
}

/** un elemento in comune tra due tavole, per passare dall'una all'altra (lo stesso tema di ricerca, o lo stesso tipo) */
export function inComune(a: TavolaViva, b: TavolaViva): { a: Elemento; b: Elemento; perche: string } | null {
  const ea = ultima(a)?.elementi ?? [], eb = ultima(b)?.elementi ?? []
  for (const e of ea) { const f = eb.find(x => x.tema && x.tema === e.tema); if (f) return { a: e, b: f, perche: `tutte e due hanno qualcosa di «${e.tema}»` } }
  for (const e of ea) { const f = eb.find(x => x.kind === e.kind && x.kind !== 'fondo'); if (f) return { a: e, b: f, perche: `tutte e due hanno un ${e.kind}` } }
  return null
}

/** le tavole che si possono proporre per uscire: hanno almeno una versione, non sono uscite, e la migliore è buona
 *  per chi l'ha fatta (sopra la sua media) */
export function proponibili(TT: Tavole): TavolaViva[] {
  const media = new Map<string, number>(); for (const t of TT.l) { const v = migliore(t); if (v) media.set(t.chi, ((media.get(t.chi) ?? v.voto) + v.voto) / 2) }
  return TT.l.filter(t => t.stato !== 'uscita' && t.versioni.length && (migliore(t)!.voto >= (media.get(t.chi) ?? 0) - 0.02))
}
