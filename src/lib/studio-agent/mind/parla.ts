// ── parlare: dire in italiano un pensiero che ha già una forma ──
// Niente frasi scritte prima. Un pensiero arriva come struttura (chi fa cosa a cosa, in che tempo, sì o no, con quale
// certezza, perché, ad esempio, anche se) e qui diventa italiano: verbi coniugati per persona e tempo, articoli, preposizioni
// articolate, plurali, accordi, subordinate. La forma della frase la decide la forma del pensiero, non un modello: un pensiero
// con una ragione diventa una causale, uno con un'eccezione una concessiva, uno incerto una domanda o un «forse», due
// pensieri sullo stesso soggetto si fondono in una relativa. Genere e plurale dal lessico (voice/lingua). Puro.
import { art, accorda, genere, type Tipo } from '../voice/lingua'

export type Persona = '1s' | '2s' | '3s' | '1p' | '3p'
export type Tempo = 'pres' | 'pp' | 'imp' | 'fut' | 'cond' | 'inf'
/** un gruppo nominale: la testa, il numero, l'articolo; un aggettivo; un complemento «di» */
export type GN = { t: string; pl?: boolean; p3?: boolean; det?: 'det' | 'ind' | 'nudo' | 'nome'; agg?: string; di?: GN; rel?: Frase }
/** una frase semplice: soggetto, verbo, oggetto o complemento con la sua preposizione */
export type Frase = {
  sogg?: GN | Persona; v: string; ogg?: GN; prep?: Tipo | 'con' | 'per' | 'contro' | 'tra' | 'senza'; comp?: GN; pred?: GN | string
  tempo?: Tempo; neg?: boolean; modo?: 'può' | 'deve' | 'vuole' | 'sa' | 'riesce'; resto?: string; taci?: boolean
}

// ── i verbi: regolari dalle desinenze, irregolari a tavola (solo quello che serve), ausiliare essere per chi lo vuole ──
type Coniugazione = Partial<Record<'pres' | 'imp' | 'fut' | 'cond', Partial<Record<Persona, string>>>> & { part?: string; tema?: string; ger?: string }
const IRR: Record<string, Coniugazione> = {
  essere: { pres: { '1s': 'sono', '2s': 'sei', '3s': 'è', '1p': 'siamo', '3p': 'sono' }, imp: { '1s': 'ero', '2s': 'eri', '3s': 'era', '1p': 'eravamo', '3p': 'erano' }, tema: 'sar', part: 'stato' },
  avere: { pres: { '1s': 'ho', '2s': 'hai', '3s': 'ha', '1p': 'abbiamo', '3p': 'hanno' }, tema: 'avr', part: 'avuto' },
  fare: { pres: { '1s': 'faccio', '2s': 'fai', '3s': 'fa', '1p': 'facciamo', '3p': 'fanno' }, imp: { '1s': 'facevo', '2s': 'facevi', '3s': 'faceva', '1p': 'facevamo', '3p': 'facevano' }, tema: 'far', part: 'fatto' },
  andare: { pres: { '1s': 'vado', '2s': 'vai', '3s': 'va', '1p': 'andiamo', '3p': 'vanno' }, tema: 'andr', part: 'andato' },
  dire: { pres: { '1s': 'dico', '2s': 'dici', '3s': 'dice', '1p': 'diciamo', '3p': 'dicono' }, imp: { '1s': 'dicevo', '2s': 'dicevi', '3s': 'diceva', '1p': 'dicevamo', '3p': 'dicevano' }, part: 'detto' },
  dare: { pres: { '1s': 'do', '2s': 'dai', '3s': 'dà', '1p': 'diamo', '3p': 'danno' }, tema: 'dar', part: 'dato' },
  stare: { pres: { '1s': 'sto', '2s': 'stai', '3s': 'sta', '1p': 'stiamo', '3p': 'stanno' }, tema: 'star', part: 'stato' },
  sapere: { pres: { '1s': 'so', '2s': 'sai', '3s': 'sa', '1p': 'sappiamo', '3p': 'sanno' }, tema: 'sapr', part: 'saputo' },
  potere: { pres: { '1s': 'posso', '2s': 'puoi', '3s': 'può', '1p': 'possiamo', '3p': 'possono' }, tema: 'potr', part: 'potuto' },
  volere: { pres: { '1s': 'voglio', '2s': 'vuoi', '3s': 'vuole', '1p': 'vogliamo', '3p': 'vogliono' }, tema: 'vorr', part: 'voluto' },
  dovere: { pres: { '1s': 'devo', '2s': 'devi', '3s': 'deve', '1p': 'dobbiamo', '3p': 'devono' }, tema: 'dovr', part: 'dovuto' },
  venire: { pres: { '1s': 'vengo', '2s': 'vieni', '3s': 'viene', '1p': 'veniamo', '3p': 'vengono' }, tema: 'verr', part: 'venuto' },
  tenere: { pres: { '1s': 'tengo', '2s': 'tieni', '3s': 'tiene', '1p': 'teniamo', '3p': 'tengono' }, tema: 'terr', part: 'tenuto' },
  rimanere: { pres: { '1s': 'rimango', '2s': 'rimani', '3s': 'rimane', '1p': 'rimaniamo', '3p': 'rimangono' }, tema: 'rimarr', part: 'rimasto' },
  uscire: { pres: { '1s': 'esco', '2s': 'esci', '3s': 'esce', '1p': 'usciamo', '3p': 'escono' }, part: 'uscito' },
  porre: { pres: { '1s': 'pongo', '2s': 'poni', '3s': 'pone', '1p': 'poniamo', '3p': 'pongono' }, imp: { '1s': 'ponevo', '2s': 'ponevi', '3s': 'poneva', '1p': 'ponevamo', '3p': 'ponevano' }, tema: 'porr', part: 'posto' },
  produrre: { pres: { '1s': 'produco', '2s': 'produci', '3s': 'produce', '1p': 'produciamo', '3p': 'producono' }, imp: { '1s': 'producevo', '2s': 'producevi', '3s': 'produceva', '1p': 'producevamo', '3p': 'producevano' }, tema: 'produrr', part: 'prodotto' },
  ridurre: { pres: { '1s': 'riduco', '2s': 'riduci', '3s': 'riduce', '1p': 'riduciamo', '3p': 'riducono' }, imp: { '1s': 'riducevo', '2s': 'riducevi', '3s': 'riduceva', '1p': 'riducevamo', '3p': 'riducevano' }, tema: 'ridurr', part: 'ridotto' },
  scegliere: { pres: { '1s': 'scelgo', '2s': 'scegli', '3s': 'sceglie', '1p': 'scegliamo', '3p': 'scelgono' }, part: 'scelto' },
  togliere: { pres: { '1s': 'tolgo', '2s': 'togli', '3s': 'toglie', '1p': 'togliamo', '3p': 'tolgono' }, part: 'tolto' },
  raccogliere: { pres: { '1s': 'raccolgo', '2s': 'raccogli', '3s': 'raccoglie', '1p': 'raccogliamo', '3p': 'raccolgono' }, part: 'raccolto' },
  morire: { pres: { '1s': 'muoio', '2s': 'muori', '3s': 'muore', '1p': 'moriamo', '3p': 'muoiono' }, part: 'morto' },
  valere: { pres: { '1s': 'valgo', '2s': 'vali', '3s': 'vale', '1p': 'valiamo', '3p': 'valgono' }, tema: 'varr', part: 'valso' },
  piacere: { pres: { '1s': 'piaccio', '2s': 'piaci', '3s': 'piace', '1p': 'piacciamo', '3p': 'piacciono' }, part: 'piaciuto' },
  bere: { pres: { '1s': 'bevo', '2s': 'bevi', '3s': 'beve', '1p': 'beviamo', '3p': 'bevono' }, tema: 'berr', part: 'bevuto' },
  spegnere: { pres: { '1s': 'spengo', '2s': 'spegni', '3s': 'spegne', '1p': 'spegniamo', '3p': 'spengono' }, part: 'spento' },
  riuscire: { pres: { '1s': 'riesco', '2s': 'riesci', '3s': 'riesce', '1p': 'riusciamo', '3p': 'riescono' }, part: 'riuscito' },
  tacere: { pres: { '1s': 'taccio', '2s': 'taci', '3s': 'tace', '1p': 'tacciamo', '3p': 'tacciono' }, part: 'taciuto' },
  possedere: { pres: { '1s': 'possiedo', '2s': 'possiedi', '3s': 'possiede', '1p': 'possediamo', '3p': 'possiedono' }, part: 'posseduto' },
  sedere: { pres: { '1s': 'siedo', '2s': 'siedi', '3s': 'siede', '1p': 'sediamo', '3p': 'siedono' }, part: 'seduto' },
  riempire: { pres: { '1s': 'riempio', '2s': 'riempi', '3s': 'riempie', '1p': 'riempiamo', '3p': 'riempiono' }, part: 'riempito' },
  sottrarre: { pres: { '1s': 'sottraggo', '2s': 'sottrai', '3s': 'sottrae', '1p': 'sottraiamo', '3p': 'sottraggono' }, imp: { '1s': 'sottraevo', '2s': 'sottraevi', '3s': 'sottraeva', '1p': 'sottraevamo', '3p': 'sottraevano' }, tema: 'sottrarr', part: 'sottratto' },
  trarre: { pres: { '1s': 'traggo', '2s': 'trai', '3s': 'trae', '1p': 'traiamo', '3p': 'traggono' }, imp: { '1s': 'traevo', '2s': 'traevi', '3s': 'traeva', '1p': 'traevamo', '3p': 'traevano' }, tema: 'trarr', part: 'tratto' },
  salire: { pres: { '1s': 'salgo', '2s': 'sali', '3s': 'sale', '1p': 'saliamo', '3p': 'salgono' }, part: 'salito' },
  scomparire: { pres: { '1s': 'scompaio', '2s': 'scompari', '3s': 'scompare', '1p': 'scompariamo', '3p': 'scompaiono' }, part: 'scomparso' },
  apparire: { pres: { '1s': 'appaio', '2s': 'appari', '3s': 'appare', '1p': 'appariamo', '3p': 'appaiono' }, part: 'apparso' },
  vedere: { tema: 'vedr', part: 'visto' }, vivere: { tema: 'vivr', part: 'vissuto' }, cadere: { tema: 'cadr', part: 'caduto' },
}
const PART: Record<string, string> = {
  insistere: 'insistito', invadere: 'invaso', distinguere: 'distinto',
  mettere: 'messo', prendere: 'preso', chiudere: 'chiuso', decidere: 'deciso', perdere: 'perso', vincere: 'vinto', scrivere: 'scritto', leggere: 'letto',
  rompere: 'rotto', distruggere: 'distrutto', muovere: 'mosso', nascondere: 'nascosto', rispondere: 'risposto', chiedere: 'chiesto', accendere: 'acceso',
  nascere: 'nato', crescere: 'cresciuto', conoscere: 'conosciuto', dipendere: 'dipeso', comprendere: 'compreso', assumere: 'assunto', sciogliere: 'sciolto',
  spingere: 'spinto', dipingere: 'dipinto', fingere: 'finto', aggiungere: 'aggiunto', raggiungere: 'raggiunto', proteggere: 'protetto', offrire: 'offerto',
  aprire: 'aperto', coprire: 'coperto', scoprire: 'scoperto', soffrire: 'sofferto', uccidere: 'ucciso', difendere: 'difeso', sorprendere: 'sorpreso',
  esistere: 'esistito', resistere: 'resistito', succedere: 'successo', correggere: 'corretto', apparire: 'apparso', scomparire: 'scomparso', convincere: 'convinto',
  ridere: 'riso', insorgere: 'insorto', comparire: 'comparso', scendere: 'sceso', ascendere: 'asceso', discendere: 'disceso', reprimere: 'represso', esprimere: 'espresso', imprimere: 'impresso', piangere: 'pianto', diffondere: 'diffuso', reggere: 'retto', risolvere: 'risolto', assolvere: 'assolto', fondere: 'fuso', confondere: 'confuso', redigere: 'redatto', erigere: 'eretto', eleggere: 'eletto', friggere: 'fritto', mordere: 'morso', torcere: 'torto', tendere: 'teso', accorgere: 'accorto', porgere: 'porto', sorgere: 'sorto', spargere: 'sparso', emergere: 'emerso', immergere: 'immerso', volgere: 'volto', rivolgere: 'rivolto', svolgere: 'svolto', coinvolgere: 'coinvolto', cuocere: 'cotto', nuocere: 'nociuto', rimanere: 'rimasto', vivere: 'vissuto', correre: 'corso', percorrere: 'percorso', occorrere: 'occorso', soccorrere: 'soccorso', scorrere: 'scorso', ritrarre: 'ritratto', costringere: 'costretto', sospendere: 'sospeso', spendere: 'speso', escludere: 'escluso', includere: 'incluso',
  appendere: 'appeso', attendere: 'atteso', estendere: 'esteso', rendere: 'reso', tradurre: 'tradotto', condurre: 'condotto', introdurre: 'introdotto',
  dividere: 'diviso', condividere: 'condiviso', discutere: 'discusso', permettere: 'permesso', promettere: 'promesso', ammettere: 'ammesso', smettere: 'smesso',
  trasmettere: 'trasmesso', commettere: 'commesso', riprendere: 'ripreso', imporre: 'imposto', proporre: 'proposto', esporre: 'esposto', opporre: 'opposto',
  comporre: 'composto', supporre: 'supposto', vendere: 'venduto', credere: 'creduto', ripetere: 'ripetuto', temere: 'temuto', ricevere: 'ricevuto',
}
// i verbi che vogliono essere, e quelli in -ire che vanno con -isc-
// questi vogliono essere solo quando non hanno un oggetto («è finito», ma «ha finito l'opera»)
const A_VOLTE = new Set(['calare', 'servire', 'guarire', 'finire', 'passare', 'crescere', 'cominciare', 'salire', 'scendere', 'aumentare', 'diminuire', 'cambiare'])
const ESSERE = new Set(['calare', 'servire', 'guarire', 'cambiare', 'salire', 'scendere', 'insorgere', 'comparire', 'crollare', 'stare', 'riuscire', 'essere', 'andare', 'venire', 'diventare', 'nascere', 'morire', 'restare', 'rimanere', 'uscire', 'entrare', 'cadere', 'sparire', 'scomparire', 'tornare', 'arrivare', 'partire', 'crescere', 'succedere', 'accadere', 'sembrare', 'apparire', 'bastare', 'esistere', 'dipendere', 'mancare', 'piacere', 'durare', 'costare', 'passare', 'finire', 'nascere', 'sopravvivere', 'emergere'])
const ISC = new Set(['guarire', 'capire', 'finire', 'preferire', 'costruire', 'pulire', 'sparire', 'punire', 'unire', 'colpire', 'ferire', 'gestire', 'impedire', 'restituire', 'suggerire', 'tradire', 'stabilire', 'garantire', 'definire', 'distribuire', 'fornire', 'trasferire', 'istruire', 'obbedire', 'favorire', 'agire', 'reagire', 'svanire', 'scomparire', 'contribuire', 'sostituire', 'riunire', 'arricchire', 'impoverire', 'chiarire', 'esaurire', 'inserire', 'percepire', 'subire', 'zittire', 'proibire', 'smentire', 'custodire', 'condire', 'abolire', 'riferire', 'aderire', 'fallire', 'ricostruire', 'ammonire', 'stupire', 'spedire', 'annerire', 'ingrandire', 'rimpicciolire', 'scolpire', 'gremire', 'ammattire', 'fiorire', 'patire'])

const PERS: Persona[] = ['1s', '2s', '3s', '1p', '3p']
function radice(inf: string) {
  const c = inf.slice(-3), st = inf.slice(0, -3)
  return { c: c as 'are' | 'ere' | 'ire', st }
}
/** il presente (e le altre forme semplici) di un verbo qualunque */
const PREFISSI = new Set(['ri', 'dis', 'con', 'ot', 'man', 'sos', 'at', 'sot', 'de', 'pro', 'tra', 'com', 'sor', 'pre', 'ap', 'in', 'tras', 'sod', 'contra', 'sop', 'sovra', 'ab', 'ac', 'af', 'am', 'as', 'e', 'es', 'ritra', 'intro', 'appar', 'ri-'])
const prefisso = (inf: string) => { if (IRR[inf]) return null; for (const k of Object.keys(IRR)) if (k.length > 3 && inf.length > k.length && inf.endsWith(k) && PREFISSI.has(inf.slice(0, -k.length))) return { pre: inf.slice(0, -k.length), k }; return null }
export function coniuga(inf: string, p: Persona, t: Exclude<Tempo, 'pp' | 'inf'>): string {
  const pf = prefisso(inf); if (pf && (pf.k === 'fare' || pf.k.slice(-3) !== 'are')) { const x = coniuga(pf.k, p, t); return pf.pre + (x === 'fa' || x === 'sta' || x === 'dà' ? x.replace(/a$/, 'à') : x) } // contenere come tenere, attrarre come trarre
  const ir = IRR[inf]
  if (ir?.[t]?.[p]) return ir[t]![p]!
  if (/rre$/.test(inf) && !ir) { // porre, produrre, trarre: dal tema in -c-/-n-
    const st = inf.endsWith('urre') ? inf.slice(0, -4) + 'uc' : inf.endsWith('orre') ? inf.slice(0, -4) + 'on' : inf.slice(0, -3) + 'a'
    return coniuga(st.endsWith('uc') ? st + 'ere' : st + 'ere', p, t)
  }
  const { c, st } = radice(inf)
  const h = (s: string) => /[cg]$/.test(st) && /^[ie]/.test(s) && c === 'are' ? 'h' : '' // cercare → cerchi, cercherà
  const i = (s: string) => (c === 'are' && /i$/.test(st) && /^i/.test(s)) ? st.slice(0, -1) : st // studiare → studi, non studii
  const f = (s: string) => i(s) + h(s) + s
  if (t === 'pres') {
    if (c === 'are') return f({ '1s': 'o', '2s': 'i', '3s': 'a', '1p': 'iamo', '3p': 'ano' }[p])
    if (c === 'ire' && (ISC.has(inf) || [...ISC].some(k => inf.endsWith(k) && PREFISSI.has(inf.slice(0, -k.length))))) return st + { '1s': 'isco', '2s': 'isci', '3s': 'isce', '1p': 'iamo', '3p': 'iscono' }[p]
    return st + { '1s': 'o', '2s': 'i', '3s': 'e', '1p': 'iamo', '3p': 'ono' }[p]
  }
  if (t === 'imp') { const v = c === 'are' ? 'a' : c === 'ere' ? 'e' : 'i'; return st + v + { '1s': 'vo', '2s': 'vi', '3s': 'va', '1p': 'vamo', '3p': 'vano' }[p] }
  const tema = ir?.tema ?? (c === 'are' ? (/[cg]i$/.test(st) ? st.slice(0, -1) : st) + (/[cg]$/.test(st) ? 'h' : '') + 'er' : st + (c === 'ere' ? 'er' : 'ir'))
  if (t === 'fut') return tema + { '1s': 'ò', '2s': 'ai', '3s': 'à', '1p': 'emo', '3p': 'anno' }[p]
  return tema + { '1s': 'ei', '2s': 'esti', '3s': 'ebbe', '1p': 'emmo', '3p': 'ebbero' }[p]
}
export function participio(inf: string): string {
  if (IRR[inf]?.part) return IRR[inf].part!
  const pf = prefisso(inf); if (pf && IRR[pf.k].part && (pf.k === 'fare' || pf.k.slice(-3) !== 'are')) return pf.pre + IRR[pf.k].part
  if (PART[inf]) return PART[inf]
  for (const [k, v] of Object.entries(PART)) if (inf.endsWith(k) && inf.length > k.length) return inf.slice(0, -k.length) + v // ri-mettere, s-coprire
  const { c, st } = radice(inf)
  return st + (c === 'are' ? 'ato' : c === 'ere' ? 'uto' : 'ito')
}
const accordaPart = (part: string, g: 'm' | 'f', pl: boolean) => part.replace(/o$/, pl ? (g === 'f' ? 'e' : 'i') : g === 'f' ? 'a' : 'o')

// ── i gruppi nominali ──
const PRON: Record<Persona, string> = { '1s': 'io', '2s': 'tu', '3s': 'lui', '1p': 'noi', '3p': 'loro' }
function plurale(t: string): string {
  const g = genere(t), w = t.split(' ')[0]
  if (g.n === 'p' || g.n === 'i') return t
  const pl = /[àèéìòù]$|[^aeiou]$/.test(w) ? w : /[cg]a$/.test(w) ? w.slice(0, -1) + 'he' : /io$/.test(w) ? w.slice(0, -1) : /a$/.test(w) ? (g.g === 'm' ? w.slice(0, -1) + 'i' : w.slice(0, -1) + 'e') : w.slice(0, -1) + 'i'
  return pl + t.slice(w.length)
}
export function gn(x: GN, tipo: Tipo | 'con' | 'per' | 'contro' | 'tra' | 'senza' = 'det'): string {
  const testa = x.pl ? plurale(x.t) : x.t
  const agg = x.agg ? ' ' + accorda(x.agg, testa) : ''
  const di = x.di ? ' ' + gn(x.di, 'di') : ''
  const rel = x.rel ? `, che ${frase({ ...x.rel, sogg: { ...x, rel: undefined }, taci: true })},` : ''
  const corpo = testa + agg + di
  const prep = ['con', 'per', 'contro', 'tra', 'senza'].includes(tipo) ? tipo + ' ' : ''
  const t2: Tipo = prep ? 'det' : (tipo as Tipo)
  if (x.det === 'nome' || /^[A-ZÀ-Ý]/.test(x.t)) return `${prep}${t2 === 'det' || t2 === 'ind' ? '' : t2 + ' '}${corpo}${rel}`
  if (x.det === 'nudo') return `${prep}${t2 === 'det' || t2 === 'ind' ? '' : t2 + ' '}${corpo}${rel}`
  if (x.det === 'ind' && !x.pl) return prep + art(corpo, t2 === 'det' ? 'ind' : t2) + rel
  return prep + art(corpo, t2) + rel
}
const pers = (s: Frase['sogg']): { p: Persona; g: 'm' | 'f'; pl: boolean } => {
  if (!s) return { p: '3s', g: 'm', pl: false }
  if (typeof s === 'string') return { p: s, g: 'm', pl: s === '1p' || s === '3p' }
  const testa0 = s.t.replace(/^(il|lo|la|i|gli|le|un|una|uno)\s+|^(l'|un')/i, ''), g = genere(testa0), pl = !!s.pl || !!s.p3 || / e /.test(s.t) || /^(i|gli|le|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|cento|mille|migliaia|milioni|molti|molte|tanti|tante|pochi|poche|alcuni|alcune|tutti|tutte) /.test(s.t) || ((s.det === 'det' || s.det === 'ind' || !s.det) && g.n === 'p')
  // l'articolo detto vale più del lessico: «il sale» è uno, «le immagini» sono femminili
  const ar = s.t.match(/^(il|lo|la|i|gli|le|un|una|uno|un')\s*/i)?.[1].toLowerCase()
  const plA = ar ? ['i', 'gli', 'le'].includes(ar) : undefined, gA = ar ? (['la', 'le', 'una', "un'"].includes(ar) ? 'f' : ar === 'le' ? 'f' : 'm') as 'm' | 'f' : undefined
  const pl2 = plA === undefined ? pl : (plA || / e /.test(s.t) || !!s.pl || !!s.p3)
  return { p: pl2 ? '3p' : '3s', g: gA ?? g.g, pl: pl2 }
}

/** la frase semplice: il soggetto si dice se è un gruppo nominale (il pronome si sottintende, come in italiano) */
export function frase(f: Frase, forza?: Persona): string {
  const P = pers(f.sogg), p = forza ?? P.p
  const sogg = f.sogg && typeof f.sogg !== 'string' && !f.taci ? gn(f.sogg) + ' ' : ''
  const tempo = f.tempo ?? 'pres'
  let vb: string
  // i riflessivi: «si diffonde», «mi sono dimesso»; con un modale restano attaccati all'infinito («può riformarsi»)
  const rifl = /rsi$/.test(f.v), base = rifl ? f.v.slice(0, -2) + (/^(sot|at|dis|ri|con)?trarsi$|^(im|es|op|pro|ri|com|sup)?porsi$|^(ri|con|intro|tra|pro)?dursi$/.test(f.v) ? 're' : 'e') : f.v, cl = rifl ? ({ '1s': 'mi', '2s': 'ti', '3s': 'si', '1p': 'ci', '3p': 'si' } as Record<Persona, string>)[p] + ' ' : ''
  const modale = f.modo === 'può' ? 'potere' : f.modo === 'deve' ? 'dovere' : f.modo === 'vuole' ? 'volere' : f.modo === 'sa' ? 'sapere' : f.modo === 'riesce' ? 'riuscire' : ''
  if (modale) vb = `${tempo === 'pp' ? coniuga('avere', p, 'pres') + ' ' + participio(modale) : coniuga(modale, p, tempo === 'inf' ? 'pres' : tempo)}${modale === 'riuscire' ? ' a' : ''} ${f.v}`
  else if (tempo === 'pp') { const aux = (ESSERE.has(base) && !(A_VOLTE.has(base) && f.ogg)) || rifl ? 'essere' : 'avere', part = participio(base); vb = `${cl}${coniuga(aux, p, 'pres')} ${aux === 'essere' ? accordaPart(part, P.g, P.pl || p === '3p' || p === '1p') : part}` }
  else if (tempo === 'inf') vb = f.v
  else vb = cl + coniuga(base, p, tempo)
  if (f.resto) vb += ' ' + f.resto
  const neg = f.neg ? 'non ' : ''
  const pred = f.pred ? ' ' + (typeof f.pred === 'string' ? accorda(f.pred, typeof f.sogg === 'object' ? f.sogg.t : 'cosa') : gn(f.pred, f.pred.det === 'ind' ? 'ind' : 'det')) : ''
  const ogg = f.ogg ? ' ' + gn(f.ogg) : ''
  const comp = f.comp ? ' ' + gn(f.comp, f.prep ?? 'a') : ''
  return `${sogg}${neg}${vb}${pred}${ogg}${comp}`.replace(/\s+/g, ' ').trim()
}

// ── le frasi composte: la forma la decide il pensiero ──
export type Discorso =
  | { k: 'dice'; f: Frase; certezza?: number }
  | { k: 'perché'; f: Frase; r: Frase; certezza?: number }
  | { k: 'anche se'; f: Frase; ma: Frase }
  | { k: 'se'; se: Frase; allora: Frase }
  | { k: 'quando'; se: Frase; allora: Frase }
  | { k: 'come'; f: Frase; es: string }
  | { k: 'domanda'; f: Frase; su?: 'chi' | 'cosa' | 'perché' | 'sì' }
  | { k: 'quindi'; da: Frase; f: Frase }
  | { k: 'ma'; f: Frase; ma: Frase }
  | { k: 'e'; fs: Frase[] }
  | { k: 'poi'; da: Frase; f: Frase }
  | { k: 'oppure'; f: Frase; o: Frase }

const Su = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
/** come uno è sicuro di quello che dice: niente, «forse», «mi sa che», «secondo me», «di sicuro» (dipende dalla certezza e dal caso) */
function incertezza(c: number | undefined, r: () => number): string {
  if (c === undefined) return ''
  if (c < 0.25) return r() < 0.5 ? 'forse ' : 'non so, ma '
  if (c < 0.45) return r() < 0.5 ? 'mi sa che ' : 'secondo me '
  if (c > 0.85 && r() < 0.4) return 'di sicuro '
  return ''
}
export function dici(d: Discorso, r: () => number, persona?: Persona): string {
  const F = (f: Frase) => frase(f, persona && !f.sogg ? persona : undefined)
  let t = ''
  switch (d.k) {
    case 'dice': t = incertezza(d.certezza, r) + F(d.f); break
    case 'perché': t = r() < 0.65 ? `${incertezza(d.certezza, r)}${F(d.f)}, perché ${F(d.r)}` : `${r() < 0.5 ? 'siccome' : 'visto che'} ${F(d.r)}, ${F(d.f)}`; break
    case 'anche se': t = r() < 0.5 ? `${F(d.f)}, anche se ${F(d.ma)}` : `anche se ${F(d.ma)}, ${F(d.f)}`; break
    case 'se': t = `se ${F(d.se)}, ${r() < 0.4 ? 'allora ' : ''}${F(d.allora)}`; break
    case 'quando': t = r() < 0.7 ? `${r() < 0.5 ? 'quando' : 'ogni volta che'} ${F(d.se)}, ${F(d.allora)}` : `${F(d.allora)}, quando ${F(d.se)}`; break
    case 'come': t = `${F(d.f)}: ${d.es}`; break
    case 'domanda': {
      const f = d.f
      if (d.su === 'chi' && f.sogg && typeof f.sogg !== 'string') t = `chi ${frase({ ...f, sogg: undefined }, '3s')}`
      else if (d.su === 'cosa' && f.ogg) t = `${frase({ ...f, ogg: undefined })} cosa`
      else if (d.su === 'perché') t = `perché ${F(f)}`
      else t = F(f)
      return Su(t) + '?'
    }
    case 'quindi': t = `${F(d.da)}, ${r() < 0.5 ? 'quindi' : 'e allora'} ${F(d.f)}`; break
    case 'ma': t = `${F(d.f)}, ma ${F(d.ma)}`; break
    case 'poi': t = `${F(d.da)}, ${r() < 0.5 ? 'poi' : 'e poi'} ${F(d.f)}`; break
    case 'oppure': t = `${F(d.f)}, oppure ${F(d.o)}`; break
    case 'e': t = d.fs.map(F).join(d.fs.length > 2 ? ', ' : ' e ').replace(/, ([^,]*)$/, ' e $1'); break
  }
  return Su(t.replace(/\s+,/g, ',').replace(/,\s*,/g, ',').replace(/,\s*([:.?])/g, '$1').replace(/,$/, '').trim()) + '.'
}
export { PRON }
