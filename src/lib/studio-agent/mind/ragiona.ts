// ── ragionare su quello che si è letto ──
// Ogni voce della biblioteca ha le sue TESI: relazioni vere (chi fa cosa a cosa, sì o no), scritte come dati, non come frasi.
// Qui una persona prende le tesi delle voci che ha letto e dei fatti suoi e le collega: due tesi con lo stesso soggetto si
// coordinano, una tesi il cui oggetto è il soggetto di un'altra si apre in una relativa, due tesi di segno opposto si oppongono,
// un caso letto fa da esempio a un concetto, un fatto della città con lo stesso tipo di azione (escludere, assorbire, fare un
// gesto, organizzarsi) diventa un'analogia. Chi ascolta fa lo stesso con quello che sa lui: aggiunge, obietta, nega, chiede.
// La forma della frase (parla.ts) viene da queste relazioni, non da modelli. Puro.
import type { Fatto } from './fatti'
import { dici, frase, type Discorso, type Frase, type GN } from './parla'

export type Legame = 'perché' | 'ma' | 'quindi' | 'poi' | 'anche se' | 'e' | 'oppure'
/** una tesi: soggetto, verbo, oggetto; «lega» dice come si lega alla tesi prima nella stessa voce */
export type Tesi = { s: string; v: string; o?: string | null; lega?: Legame | null; voce: string; i: number; caso?: boolean; quando?: string; dove?: string; chi?: string; opera?: string }
export type Riga = { chi: string; testo: string }

// ── dalle tesi alle frasi ──
const QUANT = /^(chi|chiunque|ognuno|nessuno|pochi|molti|centinaia|altri|tutti|qualcuno|niente|nulla|tutto|qualcosa|ogni|ciò|due|tre|dieci|cento|mille)\b/
const PLQ = /^(pochi|molti|centinaia|altri|tutti)\b/
const MODALI: Record<string, Frase['modo']> = { potere: 'può', dovere: 'deve', volere: 'vuole', sapere: 'sa' }
const PREP = new Set(['a', 'da', 'di', 'in', 'su', 'con', 'per', 'tra', 'contro', 'senza'])
function gnDi(x: string): GN {
  let t = x.trim(), det: GN['det'] = 'det'
  const p3 = t.endsWith('*') || PLQ.test(t.replace(/^=/, ''))
  if (t.endsWith('*')) { t = t.slice(0, -1); if (!/^(il|lo|la|i|gli|le|l')\b/.test(t)) det = 'nudo' }
  if (t.startsWith('=')) { t = t.slice(1); det = 'nudo' }
  else if (/^[A-ZÀ-ÝČŠŽ]/.test(t)) det = 'nome'
  else if (QUANT.test(t) || /^(la mia|il mio|le mie|i miei|la sua|il suo|io)\b/.test(t)) det = 'nudo'
  return { t, det, p3 }
}
/** una tesi come frase: soggetto, verbo (con il suo modale, la sua negazione, la sua preposizione), oggetto */
export function fraseDi(t: Tesi, tempo: Frase['tempo'] = 'pres'): Frase {
  let vp = t.v.trim(), neg = false
  if (vp.startsWith('-')) { neg = true; vp = vp.slice(1) }
  const w = vp.split(/\s+/); let modo: Frase['modo']
  if (MODALI[w[0]] && w.length > 1 && /(are|ere|ire|rsi)$/.test(w[1])) { modo = MODALI[w.shift()!]; }
  const v = w.shift()!, prep = w.length && PREP.has(w[w.length - 1]) ? w.pop() as Frase['prep'] : undefined
  const resto = w.join(' ') || undefined
  const sogg = gnDi(t.s), f: Frase = { sogg: sogg.t === 'io' ? '1s' : sogg.t === 'noi' ? '1p' : sogg, v, neg, modo, resto, tempo, prep }
  if (t.o && /^=(da|in|a|per|senza|di|con|su|tra|come)\b/.test(t.o)) f.resto = [f.resto, t.o.slice(1)].filter(Boolean).join(' ') // un complemento già detto: «in piedi», «da sola»
  else if (t.o) {
    const o = gnDi(t.o)
    if (prep) f.comp = o
    else if (['essere', 'diventare'].includes(v) && o.det === 'det') f.pred = { ...o, det: 'nudo' }
    else if (v === 'sembrare') f.pred = { ...o, det: o.det === 'nudo' ? 'nudo' : 'ind' }
    else f.ogg = o
  }
  return f
}
export const diFrase = (f: Frase) => frase(f)

// ── i tipi di azione forti: lo stesso gesto in due storie diverse (chi esclude, chi assorbe) ──
const CLASSI: Record<string, string[]> = {
  escludere: ['cancellare', 'censurare', 'escludere', 'rifiutare', 'ignorare', 'sequestrare', 'chiudere', 'arrestare', 'reprimere', 'condannare', 'coprire', 'staccare', 'espellere', 'bruciare', 'proibire', 'restare'],
  assorbire: ['assorbire', 'inglobare', 'vendere', 'recuperare', 'comprare'],
}
const base = (v: string) => v.replace(/^-/, '').split(' ').filter(x => !MODALI[x])[0]
const classe = (t: Tesi) => { const b = base(t.v); if (b === 'restare' && !/banco|fuori/.test(t.o ?? '')) return undefined; return Object.entries(CLASSI).find(([, l]) => l.includes(b))?.[0] }
const nudo = (x?: string | null) => (x ?? '').replace(/[=*]/g, '').trim().toLowerCase()

// ── i fatti della città come tesi: quello che uno ha fatto, detto in prima persona ──
export function tesiDiFatto(f: Fatto): Tesi | undefined {
  if (f.v === 'opera' && f.esito === 'resta') return { s: 'la mia tavola', v: 'rimanere', o: '=sul banco', voce: 'fatto:' + f.id, i: 0, caso: true }
  if (f.v === 'opera' && f.esito === 'esce') return { s: 'la mia tavola', v: 'uscire', o: null, voce: 'fatto:' + f.id, i: 0, caso: true }
  return undefined
}
const classeF = (t: Tesi) => t.voce.startsWith('fatto:') && t.v === 'rimanere' ? 'escludere' : classe(t)

// ── dire una catena di tesi: il legame scritto nei dati decide la forma ──
const pick = <T,>(r: () => number, xs: readonly T[]) => xs[Math.floor(r() * xs.length)]
const tempoDi = (t: Tesi): Frase['tempo'] => t.caso && base(t.v) !== 'essere' ? 'pp' : 'pres' // quello che «è» resta vero: «la luce è fatta di quanti»
const F = (t: Tesi) => fraseDi(t, tempoDi(t))
function coppia(a: Tesi, b: Tesi, r: () => number): Discorso {
  const fa = F(a), fb = F(b)
  if (nudo(a.o) && nudo(b.s) === nudo(a.o) && fa.ogg && (b.lega === 'e' || b.lega === 'quindi' || b.lega === 'poi') && r() < 0.7) return { k: 'dice', f: { ...fa, ogg: { ...fa.ogg, rel: fb } } }
  if (b.s === a.s && (b.lega === 'e' || !b.lega)) return { k: 'e', fs: [fa, { ...fb, sogg: fa.sogg, taci: true }] }
  switch (b.lega) {
    case 'perché': return { k: 'perché', f: fa, r: fb }
    case 'ma': return { k: 'ma', f: fa, ma: fb }
    case 'anche se': return { k: 'anche se', f: fb, ma: fa }
    case 'quindi': return { k: 'quindi', da: fa, f: fb }
    case 'poi': return { k: 'poi', da: fa, f: fb }
    case 'oppure': return { k: 'oppure', f: fa, o: fb }
    default: return a.caso ? { k: 'poi', da: fa, f: fb } : { k: 'e', fs: [fa, fb] }
  }
}
/** un caso detto come esempio: la sua prima tesi al passato, con il luogo e l'anno */
function esempio(t: Tesi): string {
  const dove = t.dove?.split(',')[0], quando = t.quando
  return [diFrase(F(t)), dove, quando].filter(Boolean).join(', ')
}

/**
 * Un frammento ragionato sulle tesi di una voce letta. A dice una catena di tesi consecutive (una, due); chi ascolta risponde
 * solo per ragioni vere: chiede quello che manca (dove, quando, e poi, perché, chi lo dice) e A risponde con i dati; oppure
 * contraddice con una tesi di segno opposto che conosce; oppure accosta un caso o un fatto suo con la stessa azione forte;
 * oppure, se è testardo e contrario, nega, e A porta un esempio. Ritorna le righe, o niente.
 */
export function ragionaLettura(o: {
  A: string; B: string; C?: string; voce: string; r: () => number
  tesiDi: (voce: string) => Tesi[]; conosce: (chi: string) => string[]; fattiDi: (chi: string) => Fatto[]
  tr: (chi: string) => { credulo: number; testardo: number; contrario?: number } | undefined
  esempiDi: (voce: string) => string[]
}): Riga[] | null {
  const { A, B, C, r } = o, T = o.tesiDi(o.voce)
  if (!T.length) return null
  const righe: Riga[] = [], dice = (chi: string, d: Discorso) => righe.push({ chi, testo: dici(d, r) })
  const sa = (chi: string) => [...o.conosce(chi).filter(v => v !== o.voce).flatMap(v => o.tesiDi(v)), ...o.fattiDi(chi).map(tesiDiFatto).filter((x): x is Tesi => !!x)]
  // A: da dove comincia e quanto dice (una tesi o due legate); il resto resta da chiedere
  const k = T.length > 2 && r() < 0.3 ? 1 : 0, n = T.length - k > 1 && r() < 0.65 ? 2 : 1, detto = T.slice(k, k + n), t0 = detto[0], ultimo = k + n - 1
  const es = o.esempiDi(o.voce).flatMap(v => o.tesiDi(v).slice(0, 1)).filter(t => o.conosce(A).includes(t.voce) || r() < 0.3)
  const cert = 0.3 + (o.tr(A)?.testardo ?? 0.5) * 0.6
  if (n === 2) dice(A, coppia(detto[0], detto[1], r))
  else if (es.length && !t0.caso && r() < 0.5) righe.push({ chi: A, testo: dici({ k: 'come', f: F(t0), es: `${r() < 0.5 ? 'come' : 'guarda'} ${esempio(pick(r, es))}` }, r) })
  else dice(A, { k: 'dice', f: F(t0), certezza: t0.caso ? undefined : cert })
  // B: cosa sa che risponde davvero
  const tB = o.tr(B), sue = sa(B), cl = classeF(t0)
  const contro = sue.find(t => base(t.v) === base(t0.v) && nudo(t.s) === nudo(t0.s) && t.v.startsWith('-') !== t0.v.startsWith('-'))
  const simile = sue.filter(t => cl && classeF(t) === cl)
  const manca: string[] = []
  if (t0.caso && t0.dove) manca.push('Dove?')
  if (t0.caso && t0.quando) manca.push('Quando?')
  if (ultimo < T.length - 1) manca.push(T[ultimo + 1].lega === 'perché' ? 'Perché?' : t0.caso ? 'E poi?' : 'E allora?')
  if (!t0.caso && t0.chi) manca.push(t0.opera ? 'Chi lo dice?' : 'Di chi è l\'idea?')
  const nega = (tB?.testardo ?? 0) + (tB?.contrario ?? 0) > 1.1 && !t0.caso && r() < 0.5
  if (contro) dice(B, { k: 'ma', f: F(t0), ma: F(contro) })
  else if (simile.length && r() < 0.6) { const x = pick(r, simile); righe.push({ chi: B, testo: dici({ k: 'come', f: F(x), es: `${x.caso && t0.caso ? 'come quando' : 'come'} ${diFrase(F(t0))}` }, r) }) }
  else if (nega) {
    dice(B, { k: 'dice', f: { ...F(t0), neg: !F(t0).neg }, certezza: 0.6 })
    const perche = T.slice(1).find(t => t.lega === 'perché')
    if (es.length) { const e = pick(r, es); righe.push({ chi: A, testo: dici({ k: 'dice', f: F(e) }, r).replace(/\.$/, `${e.dove ? `, ${e.dove.split(',')[0]}` : ''}.`) }) }
    else if (perche) dice(A, { k: 'dice', f: F(perche) })
  } else if (manca.length) {
    const q = pick(r, manca); righe.push({ chi: B, testo: q })
    if (q === 'Dove?') righe.push({ chi: A, testo: `${t0.dove![0].toUpperCase()}${t0.dove!.slice(1)}.` })
    else if (q === 'Quando?') righe.push({ chi: A, testo: `${t0.quando![0].toUpperCase()}${t0.quando!.slice(1)}.` })
    else if (q === 'Chi lo dice?' || q.startsWith('Di chi')) righe.push({ chi: A, testo: `${t0.chi}${t0.opera ? `, in «${t0.opera}»` : ''}${t0.quando ? `, ${t0.quando}` : ''}.` })
    else { const nx = T[ultimo + 1], nx2 = T[ultimo + 2]; dice(A, nx2 && nx2.lega !== 'perché' && r() < 0.5 ? coppia(nx, nx2, r) : { k: 'dice', f: F(nx) }) }
  } else return null
  // C: se ha un caso o un fatto con la stessa azione, lo accosta
  if (C && righe.length < 4 && cl && r() < 0.5) { const sc = sa(C).filter(t => classeF(t) === cl && t.voce !== righe[1]?.chi); if (sc.length) { const x = pick(r, sc); righe.push({ chi: C, testo: dici({ k: 'dice', f: F(x) }, r) }) } }
  return righe.length >= 2 ? righe : null
}
