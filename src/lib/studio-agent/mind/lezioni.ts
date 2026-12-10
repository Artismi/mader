// Le lezioni dei casi: un caso scomposto (chi c'è, i passi, il perché, la lezione in parole di ruoli) si usa per capire la propria
// storia. Chi ha una tavola rimasta sul banco cerca nei casi che ha letto una lezione che comincia allo stesso modo («il potere
// rifiuta l'opera») e ne tira la conseguenza per sé, mettendo la città al posto dei ruoli: io sono chi agisce, la Redazione è il
// potere, la mia tavola è l'opera. Due casi con la stessa lezione fanno una regola. Chi ascolta può conoscere un caso che è finito
// in un altro modo. Tutto viene dai dati e passa dalla grammatica: niente frasi fatte, a parte i connettivi.
import { frase, type Frase } from './parla'
import { fraseDi, type Tesi } from './ragiona'

type T4 = [string, string, string | null, string | null]
export type Scomposto = { chi: Record<string, string>; ruoli: Record<string, string>; passi: T4[]; 'perché'?: T4[]; lezione: T4[] }
let SC: Record<string, Scomposto> = {}
export const caricaScomposti = (x: Record<string, Scomposto>) => { SC = x }
export const scomposto = (id: string) => SC[id]
export const tuttiICasi = () => Object.keys(SC)

const RUOLI = ['chi agisce', 'il potere', "l'opera", 'la gente', 'il mercato'] as const
type Ruolo = typeof RUOLI[number]
// le famiglie di gesti: lo stesso gesto detto con verbi diversi in storie diverse
const FAM: Record<string, string[]> = {
  colpire: ['rifiutare', 'escludere', 'cancellare', 'censurare', 'ignorare', 'punire', 'condannare', 'isolare', 'deridere', 'criticare', 'spegnere', 'imprigionare', 'uccidere', 'attaccare', 'chiudere', 'cacciare', 'togliere', 'distruggere', 'arrestare', 'sequestrare', 'lasciare', 'scartare', 'bocciare', 'coprire', 'vietare', 'proibire'],
  prendere: ['prendere', 'comprare', 'assorbire', 'possedere', 'rubare', 'usare', 'vendere'],
  premiare: ['premiare', 'scegliere', 'accogliere', 'esporre', 'pagare', 'celebrare', 'adottare'],
  resistere: ['insistere', 'resistere', 'continuare', 'protestare', 'disobbedire', 'ostinarsi'],
  durare: ['tornare', 'vincere', 'durare', 'restare', 'sopravvivere', 'rinascere', 'diventare'],
  perdere: ['perdere', 'sparire', 'morire', 'fallire', 'cadere', 'cedere'],
  creare: ['fare', 'costruire', 'inventare', 'creare', 'disegnare', 'scrivere', 'rifare', 'copiare', 'imitare', 'dipingere', 'progettare', 'comporre', 'unire', 'trasformare'],
  mostrare: ['mostrare', 'annunciare', 'raccontare', 'dire', 'pubblicare', 'mandare', 'dichiarare', 'svelare'],
  cercare: ['cercare', 'studiare', 'misurare', 'guardare', 'scoprire', 'trovare', 'vedere', 'prevedere', 'chiedere', 'provare', 'dubitare'],
  credere: ['credere', 'ricordare', 'obbedire', 'seguire', 'capire', 'sapere'],
}
const DI: Record<string, string> = {}
for (const [f, vs] of Object.entries(FAM)) for (const v of vs) DI[v] ??= f
const MODALI = new Set(['potere', 'dovere', 'volere', 'sapere'])
const base = (v: string) => { const w = v.replace(/^-/, '').split(/\s+/); return w.length > 1 && MODALI.has(w[0]) ? w[1] : w[0] }
const ruolo = (s: string | null | undefined): Ruolo | '' => (RUOLI as readonly string[]).includes(s ?? '') ? s as Ruolo : ''
/** la famiglia di un gesto, secondo chi lo fa: chi agisce che rifiuta resiste, il potere che rifiuta colpisce; il «non» la rovescia */
function famiglia(s: string, v: string): string {
  const b = base(v), neg = v.startsWith('-'), r = ruolo(s)
  let f = DI[b] ?? b
  if (r === 'chi agisce' && (b === 'rifiutare' || b === 'restare')) f = 'resistere'
  if (neg && (f === 'credere' || f === 'cercare' || f === 'premiare' || f === 'mostrare')) f = 'colpire'   // non capire, non guardare, non premiare
  else if (neg && f === 'durare') f = 'perdere'
  else if (neg) f = 'non ' + f
  return f
}
const chiave = (t: T4) => `${ruolo(t[0]) || t[0]}:${famiglia(t[0], t[1])}:${ruolo(t[2]?.replace(/^=/, ''))}`
/** un passo della mia storia combacia con un passo di lezione: stesso ruolo, stessa famiglia, e l'oggetto se la lezione lo dice */
const combacia = (ev: string, t: T4) => { const [s, f, o] = ev.split(':'), [ts, tf, to] = chiave(t).split(':'); return s === ts && f === tf && (o ? (to === o || !t[2]) : !to) }

// ── la città al posto dei ruoli ──
export type Citta = { potere: string; opera: string; gente: string }
const inCitta = (x: string | null, C: Citta, sogg: boolean): string | null => {
  if (!x) return x
  const eq = x.startsWith('=') ? '=' : '', r = ruolo(x.replace(/^=/, ''))
  return r === 'chi agisce' ? (sogg ? 'io' : '=me') : r === 'il potere' ? C.potere : r === "l'opera" ? C.opera : r === 'la gente' ? C.gente : eq + x.replace(/^=/, '')
}
/** un passo di lezione detto per sé, al futuro: «insisterò», «la mia tavola tornerà» */
const perMe = (t: T4, C: Citta, tempo: Frase['tempo']) => frase(fraseDi({ s: inCitta(t[0], C, true)!, v: t[1], o: inCitta(t[2], C, false), voce: '', i: 0 } as Tesi, tempo))
const detto = (t: T4, tempo: Frase['tempo']) => frase(fraseDi({ s: t[0], v: t[1], o: t[2], voce: '', i: 0 } as Tesi, tempo))
const A_: Record<string, string> = { il: 'al', lo: 'allo', la: 'alla', i: 'ai', gli: 'agli', le: 'alle' }
/** «a» davanti a un nome, fusa con l'articolo: «ai monaci», «allo straniero», «all'imperatore» */
const aNome = (x: string) => { const m = x.match(/^(il|lo|la|i|gli|le)\s+(.*)$/); return m ? `${A_[m[1]]} ${m[2]}` : /^l'/.test(x) ? 'al' + x : `a ${x}` }
const conNome = (x: string) => x.replace(/^(il|lo|la|i|gli|le)\s+/, (_, a) => `con ${a} `).replace(/^(?!con )/, 'con ')
const Su = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const CON: Record<string, string> = { poi: 'Poi', quindi: 'Così', ma: 'Ma', 'perché': 'Perché', 'anche se': 'Anche se' }
const legato = (lega: string | null, s: string) => lega && CON[lega] ? `${CON[lega]} ${s}` : Su(s)
const STATI = new Set(['essere', 'avere', 'stare', 'sapere', 'credere', 'volere', 'potere', 'sembrare', 'contenere'])
const tempoDi = (v: string): Frase['tempo'] => STATI.has(base(v)) ? 'imp' : 'pp'

/** chi ha agito in un caso: il nome con il ruolo «chi agisce», o il primo che c'è */
export const protagonista = (S: Scomposto) => Object.entries(S.ruoli).find(([, r]) => r === 'chi agisce')?.[0] ?? Object.keys(S.chi)[0]
/** il passo concreto del caso che corrisponde al gesto della lezione: stesso ruolo (attraverso i nomi del caso) e stessa famiglia */
function passoDi(S: Scomposto, l: T4): T4 | undefined {
  const r = ruolo(l[0]), f = famiglia(l[0], l[1])
  const nomi = Object.entries(S.ruoli).filter(([, x]) => x === r).map(([k]) => k.toLowerCase())
  return S.passi.find(p => famiglia(r, p[1]) === f && (!r || nomi.some(n => p[0].toLowerCase().includes(n.split(' ')[0]) || n.includes(p[0].toLowerCase()))))
}

export type Analogia = { caso: string; da: number; seguito: T4[]; altri: string[] }
/** nei casi che uno ha letto, quelli la cui lezione comincia (o passa) dal gesto della sua storia; i casi con lo stesso seguito
 *  fanno una regola */
export function analogie(letti: string[], ev: string): Analogia[] {
  const out: Analogia[] = []
  for (const id of letti) { const S = SC[id]; if (!S) continue
    const i = S.lezione.findIndex((t, k) => k < S.lezione.length - 1 && combacia(ev, t))
    if (i < 0) continue
    const seg: T4[] = []; for (const t of S.lezione.slice(i + 1)) { if (!ruolo(t[0])) break; seg.push(t) }
    if (seg.length) out.push({ caso: id, da: i, seguito: seg, altri: [] }) }
  for (const a of out) a.altri = out.filter(b => b !== a && chiave(b.seguito[0]) === chiave(a.seguito[0])).map(b => b.caso)
  return out.sort((a, b) => b.altri.length - a.altri.length)
}

type Riga = { chi: string; testo: string }
/** la mia storia letta con un caso: quello che mi è successo, a chi è successo prima, cosa ne viene per me; chi ascolta conosce
 *  lo stesso caso, o uno finito diversamente, oppure chiede e si fa raccontare */
export function analogia(o: { A: string; B: string; evento: { chiave: string; frase: string }; lettiA: string[]; lettiB: string[]; citta: Citta; r: () => number }): Riga[] | null {
  const { A, B, r } = o, an = analogie(o.lettiA, o.evento.chiave)
  if (!an.length) return null
  const a = an[0].altri.length ? an[0] : an[Math.floor(r() * an.length)], S = SC[a.caso], chi = protagonista(S)
  const p = passoDi(S, S.lezione[a.da]), righe: Riga[] = []
  const conclusione = a.seguito.slice(0, 2).map((t, i) => legato(i ? t[3] : 'quindi', perMe(t, o.citta, 'fut'))).join('. ').replace(/^Così /, 'Allora ')
  righe.push({ chi: A, testo: `${Su(o.evento.frase)}. ${p ? `Come ${chi}: ${detto(p, tempoDi(p[1]))}.` : `È successo anche ${aNome(chi)}.`} ${conclusione}.` })
  if (a.altri.length) { const B2 = SC[a.altri[0]]; righe.push({ chi: A, testo: `E non solo ${chi}: anche ${protagonista(B2)}. ${Su(detto(B2.lezione[B2.lezione.length - 1], 'pres'))}.` }) }
  // chi ascolta: un caso suo che parte uguale e finisce in un altro modo, lo stesso caso, oppure la domanda
  const suoi = analogie(o.lettiB, o.evento.chiave).filter(b => b.caso !== a.caso && chiave(b.seguito[0]) !== chiave(a.seguito[0]))
  if (suoi.length) {
    const b = suoi[0], SB = SC[b.caso], ultimo = passoDi(SB, b.seguito[0]) ?? SB.passi[SB.passi.length - 1]
    righe.push({ chi: B, testo: `Non sempre. ${Su(conNome(protagonista(SB)))} è andata diversamente: ${detto(ultimo, tempoDi(ultimo[1]))}.` })
    const pb = SB['perché']?.[0]; if (pb) righe.push({ chi: B, testo: `${Su(detto(pb, 'pres'))}.` })
  } else if (o.lettiB.includes(a.caso)) {
    const pb = S['perché']?.[0]; righe.push({ chi: B, testo: pb ? `L'ho letto anch'io. Ma lì ${detto(pb, 'pres')}.` : `L'ho letto anch'io.` })
  } else {
    righe.push({ chi: B, testo: `E com'è finita, ${conNome(chi)}?` })
    righe.push({ chi: A, testo: S.passi.slice(-2).map((t, i) => legato(i ? t[3] : null, detto(t, tempoDi(t[1])))).join('. ') + '.' })
  }
  return righe
}

/** le regole che uno ha in testa dai casi letti: due lezioni con lo stesso passaggio (stesso gesto, stessa conseguenza) */
export function regoleDaLezioni(letti: string[]): { se: T4; allora: T4; casi: string[] }[] {
  const per = new Map<string, { se: T4; allora: T4; casi: string[] }>()
  for (const id of letti) { const S = SC[id]; if (!S) continue
    for (let i = 0; i + 1 < S.lezione.length; i++) { const k = chiave(S.lezione[i]) + '>' + chiave(S.lezione[i + 1]); const x = per.get(k) ?? { se: S.lezione[i], allora: S.lezione[i + 1], casi: [] }; if (!x.casi.includes(id)) x.casi.push(id); per.set(k, x) } }
  return [...per.values()].filter(x => x.casi.length >= 2).sort((a, b) => b.casi.length - a.casi.length)
}
export const regolaDetta = (x: { se: T4; allora: T4; casi: string[] }) => `Quando ${detto(x.se, 'pres')}, ${detto(x.allora, 'pres')}`
