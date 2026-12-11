// ── ragionare su quello che si è letto ──
// Ogni voce della biblioteca ha le sue TESI: relazioni vere (chi fa cosa a cosa, sì o no), scritte come dati, non come frasi.
// Qui una persona prende le tesi delle voci che ha letto e dei fatti suoi e le collega: due tesi con lo stesso soggetto si
// coordinano, una tesi il cui oggetto è il soggetto di un'altra si apre in una relativa, due tesi di segno opposto si oppongono,
// un caso letto fa da esempio a un concetto, un fatto della città con lo stesso tipo di azione (escludere, assorbire, fare un
// gesto, organizzarsi) diventa un'analogia. Chi ascolta fa lo stesso con quello che sa lui: aggiunge, obietta, nega, chiede.
// La forma della frase (parla.ts) viene da queste relazioni, non da modelli. Puro.
import { vuole } from './individuo'
import type { Fatto } from './fatti'
import { capisce, torna } from './capire'
import { tipoDi } from '../reader/concepts'
import { dici, frase, participio, type Discorso, type Frase, type GN } from './parla'

export type Legame = 'perché' | 'ma' | 'quindi' | 'poi' | 'anche se' | 'e' | 'oppure'
/** una tesi: soggetto, verbo, oggetto; «lega» dice come si lega alla tesi prima nella stessa voce */
export type Tesi = { s: string; v: string; o?: string | null; lega?: Legame | null; voce: string; i: number; caso?: boolean; quando?: string; dove?: string; chi?: string; opera?: string }
export type Riga = { chi: string; testo: string }

// ── dalle tesi alle frasi ──
const QUANT = /^(chi|chiunque|ognuno|nessuno|pochi|poche|molti|molte|tanti|tante|alcuni|alcune|centinaia|altri|tutti|qualcuno|niente|nulla|tutto|qualcosa|ogni|ciò|due|tre|dieci|cento|mille)\b/
const PLQ = /^(pochi|poche|molti|molte|tanti|tante|alcuni|alcune|centinaia|altri|tutti)\b/
const MODALI: Record<string, Frase['modo']> = { potere: 'può', dovere: 'deve', volere: 'vuole', sapere: 'sa' }
const PREP = new Set(['a', 'da', 'di', 'in', 'su', 'con', 'per', 'tra', 'contro', 'senza'])
function gnDi(x: string): GN {
  let t = x.trim(), det: GN['det'] = 'det'
  const p3 = t.endsWith('*') || PLQ.test(t.replace(/^=/, ''))
  if (t.endsWith('*')) { t = t.slice(0, -1); if (!/^(il|lo|la|i|gli|le|l')\b/.test(t)) det = 'nudo' }
  if (t.startsWith('=')) { t = t.slice(1); det = 'nudo' }
  else if (/^[A-ZÀ-ÝČŠŽ]/.test(t)) det = 'nome'
  else if (QUANT.test(t) || /^(la mia|il mio|le mie|i miei|la sua|il suo|io|un|una|uno|questo|questa|quel|quella|ogni)\b/.test(t) || /^un'/.test(t)) det = 'nudo'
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
  if (t.o && /^=(da|in|a|per|senza|di|con|su|tra|come|(?:de|da|ne|a|su|co)(?:l|llo|lla|i|gli|lle|ll')|sui|col|verso|subito|ancora|sempre|piano|tardi|insieme|apposta)(\b|(?<=')|$)/.test(t.o)) f.resto = [f.resto, t.o.slice(1)].filter(Boolean).join(' ') // un complemento già detto: «in piedi», «da sola»
  else if (t.o) {
    const o = gnDi(prep && /^=(il|lo|la|i|gli|le)\s|^=l'/.test(t.o) ? t.o.slice(1) : t.o) // con la preposizione l'articolo si fonde: «sull'altare»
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
// nel racconto di un caso: le azioni al passato prossimo, gli stati (essere, avere, potere…) all'imperfetto
const STATI = new Set(['essere', 'avere', 'appartenere', 'stare', 'sembrare', 'sapere', 'volere', 'potere', 'dovere', 'conoscere', 'credere', 'temere', 'contenere', 'esistere', 'sentire', 'vivere', 'costare', 'pesare', 'possedere'])
export const tempoCaso = (v: string): Frase['tempo'] => { const w = v.replace(/^-/, '').split(' '); return STATI.has(w[0]) || STATI.has(base(v)) ? 'imp' : 'pp' }
const tempoDi = (t: Tesi): Frase['tempo'] => !t.caso ? 'pres' : base(t.v) === 'essere' && !t.voce.startsWith('fatto:') && t.i === 0 ? 'pres' : tempoCaso(t.v)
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
  const nega = (tB?.testardo ?? 0) + (tB?.contrario ?? 0) > 1.1 && !t0.caso && vuole(B, 0.5, r, [t0.voce])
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

// ════════════════════════════════════════════════════════════════════════════════════════════════════════════
// ── discutere: tirare fuori dalle letture quello che non c'è scritto, e difenderlo o cambiarlo davanti all'altro ──
// Tre operazioni, tutte sulle tesi che uno conosce (le voci lette e i fatti suoi):
//  - GENERALIZZARE: in voci diverse la stessa forma (chi fa un gesto → qualcuno lo ferma; chi viene cancellato → diventa
//    più visibile) con gli stessi ruoli; da due casi (il credulone) o da tre (il prudente) nasce una regola che nessuna voce dice.
//  - CONCLUDERE: due tesi di letture diverse che si toccano (l'oggetto dell'una è il soggetto dell'altra) danno una terza.
//  - APPLICARE: una regola usata su un fatto proprio diventa una previsione, al futuro.
// Chi ascolta controlla con quello che sa: un controesempio, un caso in più, un perché, un rifiuto. Chi ha parlato cede,
// conta, insiste o applica. La discussione può durare più turni e finire con una regola creduta in due, o in disaccordo.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════
const TIPI: Record<string, string> = {}
for (const [k, vs] of Object.entries({
  escludere: 'cancellare censurare escludere rifiutare ignorare sequestrare chiudere arrestare reprimere condannare coprire staccare espellere bruciare proibire togliere cacciare uccidere smentire attaccare deridere sospendere premiare_no',
  visibile: 'mostrare diffondersi portare imitare ricordare riscoprire confermare rivelare riempire',
  assorbire: 'assorbire inglobare vendere comprare prendere recuperare pagare',
  sparire: 'sparire morire crollare cadere svuotarsi perdere calare fermarsi',
  tornare: 'tornare durare riformarsi rilanciare ricostruire rifare continuare sopravvivere',
  gesto: 'dipingere costruire piantare scrivere stampare cantare inventare tracciare camminare impacchettare raccogliere progettare occupare regalare fotografare distruggere',
  diventare: 'diventare',
})) for (const v of vs.split(' ')) TIPI[v] = k
const tipo = (t: Tesi) => { const b = base(t.v), k = TIPI[b] ?? (t.voce.startsWith('fatto:') && t.v === 'rimanere' ? 'escludere' : undefined); return k && t.v.startsWith('-') ? 'non-' + k : k }
const OPPOSTI: Record<string, string[]> = { visibile: ['sparire', 'non-visibile'], sparire: ['visibile', 'tornare'], tornare: ['sparire', 'non-tornare'], escludere: ['non-escludere'], diventare: ['non-diventare'] }
const testa = (x?: string | null) => nudo(x).replace(/^(il|lo|la|i|gli|le|l'|un|una|uno)\s?/, '').split(' ')[0]

type Ruolo = 'chi' | 'cosa' | string
/** un passaggio da un caso: prima tesi, seconda tesi, e i ruoli della seconda rispetto alla prima */
type Passo = { a: Tesi; b: Tesi; ta: string; tb: string; sogg: Ruolo; ogg: Ruolo | null }
function passi(T: Tesi[]): Passo[] {
  const out: Passo[] = []
  for (let i = 0; i + 1 < T.length; i++) {
    const a = T[i], b = T[i + 1], ta = tipo(a), tb = tipo(b)
    if (!ta || !tb || !['quindi', 'poi', 'ma', 'perché'].includes(b.lega ?? '')) continue
    const ruolo = (x?: string | null): Ruolo => !x ? '' : testa(x) === testa(a.s) ? 'chi' : testa(x) === testa(a.o) ? 'cosa' : (x ?? '')
    out.push({ a, b, ta, tb, sogg: ruolo(b.s), ogg: b.o ? ruolo(b.o) : null })
  }
  return out
}
export type Regola = { ta: string; tb: string; sogg: Ruolo; ogg: Ruolo | null; casi: Passo[]; contro: Passo[]; vb: string; va: string }
const piuComune = <T,>(xs: T[]) => { const m = new Map<T, number>(); for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1); return [...m].sort((a, b) => b[1] - a[1])[0]?.[0] }
/** le regole che uno vede nelle sue letture: stessa forma, stessi ruoli, in almeno «minimo» voci diverse */
export function regoleDa(T: Tesi[], minimo: number): Regola[] {
  const per = new Map<string, Passo[]>()
  const perVoce = new Map<string, Tesi[]>(); for (const t of T) { const l = perVoce.get(t.voce) ?? []; l.push(t); perVoce.set(t.voce, l) }
  const tutti = [...perVoce.values()].flatMap(l => passi(l.sort((x, y) => x.i - y.i)))
  // stessi tipi di azione e stessi ruoli (chi ha agito, la cosa toccata, un altro): solo così è la stessa storia
  const R2 = (x: Ruolo | null) => x === null ? '-' : ['chi', 'cosa'].includes(x) ? x : '*'
  for (const p of tutti) { const k = `${p.ta}>${p.tb}>${R2(p.sogg)}>${R2(p.ogg)}`; const l = per.get(k) ?? []; if (!l.some(q => q.a.voce === p.a.voce)) l.push(p); per.set(k, l) }
  const out: Regola[] = []
  for (const [k, casi] of per) {
    if (casi.length < minimo) continue
    const [ta, tb, rs, ro] = k.split('>'), contro = tutti.filter(p => p.ta === ta && (OPPOSTI[tb] ?? []).includes(p.tb))
    // nessun ruolo in comune: vale solo se la conseguenza è proprio la stessa azione in tutti i casi
    if (rs === '*' && ro !== 'chi' && ro !== 'cosa' && new Set(casi.map(c => base(c.b.v))).size > 1) continue
    // un altro: se è sempre lo stesso nome comune (la polizia, il museo) si dice; se cambia, o è un nome proprio, è «qualcun altro»
    const altro = (xs: string[]) => { const c = piuComune(xs)!; return xs.filter(x => testa(x) === testa(c)).length >= 2 && !/^[A-ZÀ-ÝČŠŽ]/.test(c) ? c : '=qualcun altro' }
    const sogg = rs === '*' ? altro(casi.map(c => c.b.s)) : rs, ogg = ro === '-' ? null : ro === '*' ? altro(casi.map(c => c.b.o ?? '')) : ro
    if (sogg === '=qualcun altro' && ogg === '=qualcun altro') continue // una regola che non dice niente
    out.push({ ta, tb, sogg, ogg, casi, contro, va: piuComune(casi.map(c => base(c.a.v)))!, vb: piuComune(casi.map(c => base(c.b.v)))! })
  }
  return out.sort((a, b) => (b.casi.length - b.contro.length) - (a.casi.length - a.contro.length))
}
/** la regola detta: un caso generico al posto di quelli veri («qualcuno», «qualcosa», «chi l'ha fatto», «quella cosa») */
function frasiRegola(R: Regola, tempo: Frase['tempo'] = 'pres'): { se: Frase; allora: Frase } {
  // la cosa toccata si dice con il participio del verbo: «quello che viene censurato»; chi ha agito, «chi l'ha fatto»
  const es = R.casi[0], toccato = `quello che viene ${participio(R.va)}`, gen = (ruolo: Ruolo | null, _chi: boolean): GN | undefined => ruolo === null ? undefined : ruolo === 'chi' ? { t: "chi l'ha fatto", det: 'nudo' } : ruolo === 'cosa' ? { t: toccato, det: 'nudo' } : gnDi(ruolo as string)
  const fa = fraseDi({ ...es.a, v: es.a.v.replace(base(es.a.v), R.va) }, 'pres'), fb = fraseDi({ ...es.b, v: es.b.v.replace(base(es.b.v), R.vb) }, tempo)
  const se: Frase = { ...fa, sogg: { t: 'qualcuno', det: 'nudo' }, ...(fa.ogg ? { ogg: { t: 'qualcosa', det: 'nudo' } } : {}), ...(fa.comp ? { comp: { t: 'qualcosa', det: 'nudo' } } : {}) }
  const allora: Frase = { ...fb, sogg: gen(R.sogg, false) ?? fb.sogg, ...(fb.ogg && R.ogg ? { ogg: gen(R.ogg, false) } : {}), ...(fb.comp && R.ogg ? { comp: gen(R.ogg, false) } : {}) }
  if (allora.pred && typeof allora.pred !== 'string' && ['chi', 'cosa'].includes(R.ogg ?? '')) allora.pred = gen(R.ogg, false)
  return { se, allora }
}
/** chi sono i casi: il nome di chi ha agito, o il luogo */
const nomeCaso = (p: Passo) => /^[A-ZÀ-ÝČŠŽ]/.test(p.a.s) || /^(i|gli|le) [A-Z]/.test(p.a.s) ? p.a.s.replace(/\*$/, '') : p.a.chi?.split(' e ')[0] ?? p.a.dove?.split(/,| e /)[0] ?? ''
const elencoN = (xs: string[]) => xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} e ${xs.at(-1)}`

/** due tesi di letture diverse che si toccano: l'oggetto dell'una è il soggetto dell'altra; ne esce una terza, nuova */
export function conclusioni(T: Tesi[]): { a: Tesi; b: Tesi; c: Tesi }[] {
  const out: { a: Tesi; b: Tesi; c: Tesi }[] = [], PONTE = new Set(['diventare', 'essere', 'dipendere'])
  for (const a of T) { if (!a.o || a.v.startsWith('-') || !PONTE.has(base(a.v)) || a.voce.startsWith('fatto:')) continue
    if (['diventare', 'essere'].includes(base(a.v))) for (const b of T) if (b.voce !== a.voce && !b.voce.startsWith('fatto:') && testa(b.s) === testa(a.o) && testa(b.s).length > 3 && b.o && testa(b.o) !== testa(a.s))
      out.push({ a, b, c: { ...b, s: a.s, voce: a.voce + '+' + b.voce, caso: false, lega: null } })
    if (base(a.v) === 'dipendere') for (const b of T) if (b.voce !== a.voce && !b.voce.startsWith('fatto:') && b.o && testa(b.o) === testa(a.o) && ['fare', 'rendere', 'produrre', 'creare'].includes(base(b.v)) && !b.v.startsWith('-'))
      out.push({ a, b, c: { ...a, o: b.s, voce: a.voce + '+' + b.voce, caso: false, lega: null } })
  }
  return out
}

export function discuti(o: {
  A: string; B: string; C?: string; r: () => number
  tesiDi: (voce: string) => Tesi[]; conosce: (chi: string) => string[]; fattiDi: (chi: string) => Fatto[]
  tr: (chi: string) => { credulo: number; testardo: number; contrario?: number } | undefined
  /** quello che ognuno ha già sostenuto (per non ripetersi) */
  detti?: Record<string, string[]>
}): { righe: Riga[]; regola?: { testo: string; credono: string[]; casi: number; contro: number }; studia?: { chi: string; tema: string; domanda: string } } | null {
  const { A, B, C, r } = o, righe: Riga[] = []
  const sa = (chi: string) => [...new Set(o.conosce(chi))].flatMap(v => o.tesiDi(v))
  const fatti = (chi: string) => o.fattiDi(chi).map(tesiDiFatto).filter((x): x is Tesi => !!x)
  const minimo = (chi: string) => 2 + Math.round((1 - (o.tr(chi)?.credulo ?? 0.5)) * 1.5)
  const dice = (chi: string, d: Discorso) => righe.push({ chi, testo: dici(d, r) })
  const gia = new Set(o.detti?.[A] ?? []), chiave = (x: string) => { (o.detti ??= {})[A] = [...(o.detti[A] ?? []), x].slice(-30) }
  const TA = sa(A), regA = regoleDa(TA, minimo(A)).filter(R => !gia.has(`${R.ta}>${R.tb}`)), concA = conclusioni(TA).filter(c => !gia.has(c.c.voce)), mieF = fatti(A)
  // A sceglie cosa sostenere: una regola sua (con i casi), una conclusione nuova (con le premesse), una previsione su di sé
  const scelte: [string, number][] = [['regola', regA.length ? 2 : 0], ['conclusione', concA.length ? 1.5 : 0], ['previsione', regA.some(R => mieF.some(f => tipo(f) === R.ta)) ? 2 : 0]]
  const tot = scelte.reduce((a, [, w]) => a + w, 0); if (!tot) return null
  let x = r() * tot, mossa = 'regola'; for (const [k, w] of scelte) if ((x -= w) <= 0) { mossa = k; break }
  let tesi: Frase | null = null, regola: Regola | undefined, credono = [A]
  if (mossa === 'conclusione') {
    // prima di dirla, A la pesa con quello che ha capito: torna, non si sa, non torna
    const { a, b, c } = pick(r, concA); tesi = fraseDi(c, 'pres'); chiave(c.voce)
    const gA = torna(capisce(TA), { ...c, dopo: b.s }, a.o ?? undefined)
    const premesse = { k: 'e', fs: [{ ...F(a), tempo: 'pres' }, { ...F(b), tempo: 'pres' }] } as Discorso
    if (gA.torna === false) { // non torna: le premesse e la domanda, non l'affermazione
      righe.push({ chi: A, testo: dici(premesse, r) }); dice(A, { k: 'domanda', f: tesi, su: 'sì' })
      const gB = torna(capisce(sa(B)), { ...c, dopo: b.s }, a.o ?? undefined)
      if (gB.torna === false && gB.perche === 'doppio') righe.push({ chi: B, testo: `No. «${gB.parola}» vuol dire due cose, e lì ne vuol dire un'altra.` })
      else if (gB.torna === false && gB.tipo) { // spiega con il tipo della cosa: «la parodia è una caricatura, e una caricatura non proibisce niente»
        const ti: GN = { t: gB.tipo, det: 'ind' }, f2 = fraseDi(c, 'pres')
        righe.push({ chi: B, testo: 'No: ' + dici({ k: 'e', fs: [{ sogg: fraseDi(c).sogg, v: 'essere', pred: ti }, { ...f2, sogg: ti, neg: !f2.neg }] }, r).replace(/^./, x => x.toLowerCase()) })
      } else if (gB.torna === false) dice(B, { k: 'dice', f: { ...tesi, neg: true } })
      else { dice(B, { k: 'dice', f: tesi, certezza: 0.2 }); credono.push(B) } // non lo capisce nemmeno lui: ci crede, e la regola storta resta
      // chi non ha capito vuole capire: la parola con due significati, o la cosa di cui non sapeva il tipo
      const tema = gB.torna === false && gB.parola ? gB.parola : testa(c.s)
      return { righe, regola: undefined, studia: gB.torna === false ? { chi: A, tema, domanda: righe[1]?.testo ?? `Cos'è «${tema}»?` } : undefined }
    }
    // le due premesse e la conclusione: in un fiato, o la conclusione e poi il perché; se non si sa se torna, con un forse
    if (r() < 0.5) dice(A, { k: 'quindi', da: { ...F(a), tempo: 'pres' }, f: tesi })
    else { dice(A, { k: 'dice', f: tesi, certezza: gA.torna === null ? 0.2 : 0.5 }); righe.push({ chi: A, testo: dici(premesse, r) }) }
  } else {
    regola = mossa === 'previsione' ? regA.find(R => mieF.some(f => tipo(f) === R.ta)) : regA[Math.floor(r() * Math.min(2, regA.length))]
    if (!regola) return null
    chiave(`${regola.ta}>${regola.tb}`)
    const { se, allora } = frasiRegola(regola), nomi = [...new Set(regola.casi.map(nomeCaso).filter(Boolean))].slice(0, 3)
    tesi = allora
    if (mossa === 'previsione') { // la regola usata su di sé: quello che è successo a me, e quello che succederà
      const f = mieF.find(t => tipo(t) === regola!.ta)!, dopo = frasiRegola(regola, 'fut').allora, io = typeof dopo.sogg !== 'string' && /chi l'ha fatto|quella cosa/.test(dopo.sogg?.t ?? '')
      dice(A, { k: 'quindi', da: F(f), f: io ? { ...dopo, sogg: { t: 'la mia tavola', det: 'nudo' } } : { ...dopo, ...(dopo.ogg && /chi l'ha fatto|quella cosa/.test(dopo.ogg.t) ? { ogg: { t: 'la mia tavola', det: 'nudo' } } : {}) } }) }
    else righe.push({ chi: A, testo: dici(r() < 0.5 ? { k: 'se', se, allora } : { k: 'quando', se, allora } as Discorso, r).replace(/\.$/, nomi.length ? `: ${nomi.length > 1 ? 'guarda' : 'come'} ${elencoN(nomi)}.` : '.') })
  }
  // B controlla con quello che sa lui
  const TB = sa(B), tB = o.tr(B), regB = regola ? regoleDa(TB, 1).find(R => R.ta === regola!.ta && R.tb === regola!.tb) : undefined
  const controB = regola ? passi(TB).filter(p => p.ta === regola!.ta && (OPPOSTI[regola!.tb] ?? []).includes(p.tb) && !regola!.casi.some(c => c.a.voce === p.a.voce)) : []
  const nuovi = regB ? regB.casi.filter(c => !regola!.casi.some(q => q.a.voce === c.a.voce)) : []
  const caso = (p: Passo) => { const d = coppia(p.a, p.b, r); return dici(d, r).replace(/\.$/, `${p.a.dove ? `, ${p.a.dove.split(',')[0]}` : ''}${p.a.quando ? `, ${p.a.quando}` : ''}.`) }
  let esito: 'cede' | 'conta' | 'accordo' | 'aperto' = 'aperto'
  if (controB.length) {
    const p = pick(r, controB); righe.push({ chi: B, testo: `Non sempre. ${caso(p)}` })
    const tA = o.tr(A)
    if ((tA?.testardo ?? 0.5) > 0.6) { const n = (regola?.casi.length ?? 1), m = n + 1; righe.push({ chi: A, testo: `${['', 'Una', 'Due', 'Tre', 'Quattro', 'Cinque', 'Sei'][n] ?? n} su ${['', 'una', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette'][m] ?? m}. Vale lo stesso.` }); esito = 'conta' }
    else { dice(A, { k: 'dice', f: { ...tesi!, neg: true, resto: [tesi!.resto, 'sempre'].filter(Boolean).join(' ') } }); const u = righe[righe.length - 1]; u.testo = 'Allora ' + u.testo.charAt(0).toLowerCase() + u.testo.slice(1); esito = 'cede' }
  } else if (nuovi.length) { const p = pick(r, nuovi); righe.push({ chi: B, testo: `Anche qui. ${caso(p)}` }); credono.push(B); esito = 'accordo' }
  else if ((tB?.contrario ?? 0) + (tB?.testardo ?? 0) > 1.1 && r() < 0.6) {
    dice(B, { k: 'dice', f: { ...tesi!, neg: !tesi!.neg }, certezza: 0.6 })
    if (regola) { const p = pick(r, regola.casi); righe.push({ chi: A, testo: caso(p) }) }
  } else if ((tB?.credulo ?? 0) > 0.55) {
    credono.push(B); esito = 'accordo'
    const f = regola ? fatti(B).find(t => tipo(t) === regola!.ta) : undefined
    if (f && regola) dice(B, { k: 'quindi', da: F(f), f: { ...frasiRegola(regola, 'fut').allora, sogg: { t: 'la mia tavola', det: 'nudo' } } })
    else dice(B, { k: 'dice', f: tesi!, certezza: 0.9 })
  } else {
    righe.push({ chi: B, testo: 'Perché?' })
    if (regola) { const p = pick(r, regola.casi); righe.push({ chi: A, testo: caso(p) }) } else return null
  }
  // C, se c'è, porta un caso suo o una sua tavola
  if (C && righe.length < 5 && regola && r() < 0.5) {
    const pc = passi(sa(C)).filter(p => p.ta === regola!.ta && (p.tb === regola!.tb || (OPPOSTI[regola!.tb] ?? []).includes(p.tb)) && !regola!.casi.some(c => c.a.voce === p.a.voce))
    if (pc.length) { const p = pick(r, pc); const contro = p.tb !== regola.tb; righe.push({ chi: C, testo: `${contro ? 'Eppure' : 'Anche'}: ${caso(p)}` }); if (!contro) credono.push(C) }
  }
  const testo = regola ? dici({ k: 'quando', ...frasiRegola(regola) } as Discorso, () => 0.9) : tesi ? dici({ k: 'dice', f: tesi }, () => 0.9) : ''
  return { righe, regola: regola && esito !== 'cede' ? { testo, credono: [...new Set(credono)], casi: regola.casi.length, contro: regola.contro.length + controB.length } : undefined }
}
