// Lo spazio di lavoro (livello 1 di PROGETTO-COSCIENZA.md): l'attenzione di un abitante. Tutto quello che potrebbe occuparlo
// (una tavola appena giudicata, una lettura, una regola in cui crede, uno studio aperto, una notizia) entra in gara con una forza:
// quanto è nuovo, quanto lo tocca, quanto è irrisolto. Ne stanno dentro al massimo tre; il resto resta sotto e pesa poco.
// La forza cala coi giorni e cala quando se ne è parlato (ci si sazia), ma una cosa irrisolta (una tavola rimasta sul banco)
// non scende sotto una soglia finché è recente: torna in mente. Lo spazio non sa fare niente da solo: sceglie quale delle capacità
// che ci sono già (raccontare, leggere con un caso, sostenere una regola, studiare) usare adesso, e ricorda perché.
export type Tipo = 'tavola' | 'gesto' | 'discussione' | 'lettura' | 'regola' | 'notizia' | 'studio' | 'ricerca' | 'pensiero'
export type Contenuto = { k: string; tipo: Tipo; forza: number; perché: string; da: number; detto: number; irrisolto?: boolean; fatto?: number }
export type Spazio = { g: number; dentro: Contenuto[]; sotto: Contenuto[]; visti: string[]; diario: { g: number; testo: string }[] }

export const CAPIENZA = 3
const CALO = 0.6       // ogni giorno
const SAZIETA = 0.65   // ogni volta che se ne parla
const ASSILLO = 0.35   // il minimo di una cosa irrisolta e recente

/** aggiorna lo spazio con i candidati di adesso: i vecchi calano, i nuovi entrano con la loro forza (più se mai visti) */
export function aggiorna(S: Spazio | undefined, g: number, candidati: Omit<Contenuto, 'detto'>[]): Spazio {
  const X: Spazio = S ?? { g, dentro: [], sotto: [], visti: [], diario: [] }
  const giorni = Math.max(0, g - X.g)
  const tutti = new Map<string, Contenuto>()
  for (const c of [...X.dentro, ...X.sotto]) tutti.set(c.k, { ...c, forza: c.forza * Math.pow(CALO, giorni) })
  for (const c of candidati) {
    const v = tutti.get(c.k), nuovo = !X.visti.includes(c.k)
    tutti.set(c.k, v ? { ...v, forza: Math.max(v.forza, c.forza * Math.pow(SAZIETA, v.detto)), irrisolto: c.irrisolto } : { ...c, forza: c.forza * (nuovo ? 1.3 : 1), detto: 0 })
    if (nuovo) X.visti.push(c.k)
  }
  for (const c of tutti.values()) if (c.irrisolto && g - c.da <= 3) c.forza = Math.max(c.forza, ASSILLO)
  const ord = [...tutti.values()].filter(c => c.forza > 0.05).sort((a, b) => b.forza - a.forza)
  const prima = new Set(X.dentro.map(c => c.k))
  X.dentro = ord.slice(0, CAPIENZA); X.sotto = ord.slice(CAPIENZA, CAPIENZA + 12); X.visti = X.visti.slice(-200); X.g = g
  // il diario: cosa è entrato oggi in testa, e perché
  for (const c of X.dentro) if (!prima.has(c.k)) X.diario.push({ g, testo: c.perché })
  X.diario = X.diario.slice(-40)
  return X
}

/** cosa occupa la mente adesso: uno dei contenuti dentro, con probabilità secondo la forza */
export function fuoco(S: Spazio, r: () => number, puo: (c: Contenuto) => boolean = () => true): Contenuto | undefined {
  const d = S.dentro.filter(puo); if (!d.length) return undefined
  let t = r() * d.reduce((a, c) => a + c.forza, 0)
  for (const c of d) if ((t -= c.forza) <= 0) return c
  return d[d.length - 1]
}
/** se ne è parlato: la forza scende (ci si sazia) e resta scritto */
export function detto(S: Spazio, k: string, g: number, come: string) {
  const c = [...S.dentro, ...S.sotto].find(x => x.k === k); if (!c) return
  c.detto++; c.forza *= SAZIETA; S.diario.push({ g, testo: come }); S.diario = S.diario.slice(-40)
}
/** una riga per il sito: a cosa pensa */
export const aCosaPensa = (S: Spazio | undefined) => S?.dentro.map(c => c.perché) ?? []
