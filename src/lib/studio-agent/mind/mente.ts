// Il pensiero degli abitanti. Ognuno ha una mente fatta di credenze (proposizioni su concetti, tavole, mestieri: «x porta
// a y», «x è un y», «x vale/non vale», «x va con y», «x è il contrario di y»), ciascuna con un segno, una fiducia e una
// provenienza (l'ha visto, l'ha letto, gliel'ha detto qualcuno, ci è arrivato da solo). Ragionare è cercare nella propria
// mente le catene che sostengono o smentiscono una proposizione: per causa, per categoria, per analogia, per esempio, per
// opposto. Ognuno ragiona a modo suo (lo stile pesa i tipi di ragionamento; la profondità cresce con l'esperienza) e impara:
// le credenze cambiano con quello che sente e vede, e i modi di ragionare che convincono gli altri vengono usati di più.
// Le frasi non sono scritte: sono la proposizione che la persona sta pensando, resa in italiano da una piccola grammatica.
// Puro: niente DOM, niente rete.

import type { Abitante } from './citta'
import { genere } from '../voice/lingua'

export type Rel = 'è' | 'porta' | 'serve' | 'con' | 'contro' | 'vale'
export type Prop = { s: string; r: Rel; o: string }
export type Credenza = { w: number; c: number; da: string; g: number }
export type Mossa = 'diretto' | 'causa' | 'categoria' | 'analogia' | 'esempio' | 'opposto' | 'fiducia'
// altri: che cosa credo che credano gli altri (chi → proposizione → [segno, giorno]). È la teoria della mente di primo
// livello: si aggiorna solo con quello che ho sentito dire a qualcuno o che qualcuno ha sentito davanti a me, quindi può
// restare indietro rispetto a quello che so io (la falsa credenza di Sally-Anne: Wimmer e Perner 1983)
export type Mente = { cr: Record<string, Credenza>; stile: Record<Mossa, number>; esp: number; convinti: number; convinto: number; altri?: Record<string, Record<string, [number, number]>>; les?: Record<string, Record<string, number>> }
export type Ragione = { tipo: Mossa; via: Prop[]; forza: number; da?: string }

export const chiave = (p: Prop) => `${p.s}|${p.r}|${p.o}`
export const daChiave = (k: string): Prop => { const [s, r, o] = k.split('|'); return { s, r: r as Rel, o } }
const clamp = (x: number, a = -1, b = 1) => Math.max(a, Math.min(b, x))
const r2 = (x: number) => Math.round(x * 100) / 100
const pick = <T>(r: () => number, l: T[]) => l[Math.floor(r() * l.length)]

// ── quello che ogni sapere sa: frammenti di conoscenza di mestiere (non battute: proposizioni su cui ragionare).
// Alcuni saperi si contraddicono tra loro: da lì nascono le discussioni vere ─────────────────────────────────────
type K = [string, Rel, string, number]
const SA: Record<string, K[]> = {
  grafica: [['contrasto', 'porta', 'leggibilità', 0.8], ['leggibilità', 'vale', 'bene', 0.7], ['gerarchia', 'porta', 'leggibilità', 0.7], ['bianco', 'serve', 'gerarchia', 0.6], ['rumore', 'contro', 'leggibilità', 0.7], ['ornamento', 'porta', 'rumore', 0.4], ['carattere', 'è', 'voce', 0.5]],
  design: [['funzione', 'vale', 'bene', 0.8], ['superfluo', 'vale', 'bene', -0.8], ['ornamento', 'è', 'superfluo', 0.6], ['semplicità', 'porta', 'chiarezza', 0.7], ['proporzione', 'porta', 'equilibrio', 0.6], ['chiarezza', 'vale', 'bene', 0.6]],
  architettura: [['struttura', 'porta', 'durata', 0.7], ['soglia', 'serve', 'passaggio', 0.6], ['vuoto', 'è', 'spazio', 0.6], ['misura', 'porta', 'abitare', 0.6], ['durata', 'vale', 'bene', 0.6]],
  pittura: [['colore', 'porta', 'emozione', 0.7], ['materia', 'vale', 'bene', 0.7], ['emozione', 'vale', 'bene', 0.6], ['luce', 'è', 'colore', 0.5], ['regola', 'contro', 'gesto', 0.4], ['gesto', 'vale', 'bene', 0.6]],
  scrittura: [['parola', 'porta', 'senso', 0.7], ['ritmo', 'serve', 'parola', 0.6], ['silenzio', 'è', 'parola', 0.4], ['spiegazione', 'contro', 'mistero', 0.5], ['mistero', 'vale', 'bene', 0.5]],
  filosofia: [['domanda', 'vale', 'bene', 0.8], ['risposta', 'contro', 'domanda', 0.5], ['contraddizione', 'porta', 'pensiero', 0.7], ['pensiero', 'vale', 'bene', 0.7], ['certezza', 'vale', 'bene', -0.5], ['concetto', 'serve', 'pensiero', 0.6]],
  storia: [['memoria', 'vale', 'bene', 0.8], ['oblio', 'contro', 'memoria', 0.8], ['tradizione', 'porta', 'memoria', 0.6], ['novità', 'vale', 'bene', -0.3], ['archivio', 'serve', 'memoria', 0.7]],
  politica: [['potere', 'porta', 'esclusione', 0.5], ['comune', 'vale', 'bene', 0.8], ['esclusione', 'vale', 'bene', -0.8], ['parola', 'serve', 'comune', 0.5], ['bellezza', 'vale', 'bene', -0.2]],
  attivismo: [['rabbia', 'porta', 'cambiamento', 0.6], ['cambiamento', 'vale', 'bene', 0.9], ['ordine', 'contro', 'cambiamento', 0.6], ['urgenza', 'vale', 'bene', 0.7], ['contemplazione', 'vale', 'bene', -0.4]],
  lotta: [['conflitto', 'porta', 'cambiamento', 0.6], ['cambiamento', 'vale', 'bene', 0.8], ['potere', 'vale', 'bene', -0.6], ['comune', 'vale', 'bene', 0.7]],
  editoria: [['sequenza', 'porta', 'racconto', 0.7], ['pagina', 'serve', 'lettura', 0.7], ['lettura', 'vale', 'bene', 0.6], ['racconto', 'vale', 'bene', 0.6]],
  curatela: [['accostamento', 'porta', 'senso', 0.7], ['scelta', 'vale', 'bene', 0.6], ['accumulo', 'contro', 'scelta', 0.6], ['senso', 'vale', 'bene', 0.6]],
  illuminotecnica: [['luce', 'porta', 'forma', 0.7], ['ombra', 'serve', 'forma', 0.7], ['bagliore', 'contro', 'forma', 0.5], ['forma', 'vale', 'bene', 0.5]],
  'musica e sound design': [['ripetizione', 'porta', 'ritmo', 0.7], ['ritmo', 'vale', 'bene', 0.7], ['pausa', 'serve', 'ritmo', 0.7], ['rumore', 'vale', 'bene', 0.3]],
  'illustrazione e stampa': [['segno', 'vale', 'bene', 0.7], ['stampa', 'porta', 'materia', 0.6], ['errore', 'porta', 'carattere', 0.5], ['materia', 'vale', 'bene', 0.6]],
  'texture e digitale': [['grana', 'porta', 'materia', 0.6], ['pulizia', 'contro', 'materia', 0.5], ['materia', 'vale', 'bene', 0.6]],
  'codice e script': [['regola', 'porta', 'variazione', 0.7], ['variazione', 'vale', 'bene', 0.6], ['errore', 'serve', 'scoperta', 0.5], ['scoperta', 'vale', 'bene', 0.7]],
  generatori: [['regola', 'porta', 'crescita', 0.8], ['crescita', 'vale', 'bene', 0.7], ['controllo', 'contro', 'crescita', 0.5], ['caso', 'serve', 'crescita', 0.6]],
  astrologia: [['cielo', 'porta', 'destino', 0.6], ['segno', 'è', 'destino', 0.4], ['simbolo', 'vale', 'bene', 0.6]],
  astronomia: [['scala', 'porta', 'stupore', 0.7], ['vuoto', 'è', 'spazio', 0.7], ['stupore', 'vale', 'bene', 0.6], ['destino', 'vale', 'bene', -0.4]],
  'matematica e fisica': [['simmetria', 'porta', 'equilibrio', 0.7], ['rottura', 'porta', 'forma', 0.6], ['proporzione', 'vale', 'bene', 0.6], ['caso', 'contro', 'regola', 0.4]],
  letteratura: [['personaggio', 'porta', 'racconto', 0.7], ['racconto', 'vale', 'bene', 0.7], ['spiegazione', 'vale', 'bene', -0.5], ['memoria', 'serve', 'racconto', 0.6]],
  incisione: [['segno', 'porta', 'durata', 0.5], ['togliere', 'porta', 'forma', 0.6], ['pazienza', 'vale', 'bene', 0.6]],
  'plastica ornamentale': [['ornamento', 'vale', 'bene', 0.7], ['ripetizione', 'porta', 'ornamento', 0.7], ['superfluo', 'vale', 'bene', 0.3]],
  decorazione: [['ornamento', 'vale', 'bene', 0.8], ['motivo', 'porta', 'ornamento', 0.7], ['ornamento', 'è', 'superfluo', -0.6], ['bordo', 'serve', 'motivo', 0.5]],
  "storia dell'arte": [['tradizione', 'vale', 'bene', 0.5], ['citazione', 'contro', 'novità', 0.5], ['rottura', 'vale', 'bene', 0.6], ['novità', 'vale', 'bene', 0.5]],
  disobbedienza: [['strumento', 'serve', 'lotta', 0.6], ['scatola', 'contro', 'libertà', 0.7], ['risata', 'serve', 'lotta', 0.6], ['decorazione', 'vale', 'bene', -0.6], ['inchiesta', 'porta', 'verità', 0.7], ['assemblea', 'serve', 'comune', 0.7], ['gesto', 'porta', 'cambiamento', 0.5], ['obbedienza', 'vale', 'bene', -0.7], ['potere', 'porta', 'esclusione', 0.6], ['mercato', 'contro', 'lotta', 0.5]],
  controculture: [['urgenza', 'vale', 'bene', 0.8], ['ordine', 'vale', 'bene', -0.6], ['fotocopia', 'porta', 'urgenza', 0.6], ['pulizia', 'vale', 'bene', -0.5], ['regola', 'contro', 'urgenza', 0.5]],
}
// articoli per i concetti di mestiere (le parole della rete vanno tra «»)
const ART: Record<string, string> = {}
const MASCHILI = /^(ritmo|vuoto|bianco|colore|segno|motivo|bordo|gesto|caso|pensiero|potere|senso|carattere|racconto|personaggio|archivio|destino|cielo|simbolo|controllo|errore|rumore|ordine|conflitto|concetto|comune|cambiamento|accumulo|accostamento|ornamento|superfluo|stupore|spazio|equilibrio|bagliore|passaggio|silenzio|mistero|abitare|togliere|oblio|contrasto|potere|stile|tempo|mondo|corpo|limite|nome|fine|mare|fiume|ponte|confine|paesaggio|lavoro)$/
const MASCH_A = /(ema|amma|ima|oma|igma|eta|ista)$/
const art = (w: string) => { const G = genere(w); if (G.noto && G.n !== 'p') { const v = /^[aeiouàèéìòùh]/i.test(w) && !/^i[aeiou]/i.test(w), sp = /^(s[^aeiouàèéìòù]|z|gn|ps|pn|x|y|i[aeiou])/i.test(w); return v ? "l'" : G.g === 'f' ? 'la ' : sp ? 'lo ' : 'il ' } return artIndovinato(w) }
const artIndovinato = (w: string) => MASCH_A.test(w) && !/^[aeiouàèéìòù]/i.test(w) ? (/^(s[^aeiou]|z|gn|ps|x|y)/i.test(w) ? 'lo ' : 'il ') : /^[aeiouàèéìòù]/i.test(w) ? "l'" : /^(s[^aeiou]|z|gn|ps|x|y)/i.test(w) ? (MASCHILI.test(w) || !/[aà]$|ione$|tà$/.test(w) ? 'lo ' : 'la ') : MASCHILI.test(w) ? 'il ' : /([aà]|ione|ice|ie|tù|tà|ità)$/.test(w) ? 'la ' : 'il '
for (const l of Object.values(SA)) for (const [s, , o] of l) for (const w of [s, o]) if (w !== 'bene' && ART[w] === undefined) ART[w] = art(w)

// ── la mente: nasce dai saperi, dagli argomenti, dal carattere; cresce con quello che vive ─────────────────────
const STILE0: Record<Mossa, number> = { diretto: 1, causa: 1, categoria: 1, analogia: 1, esempio: 1, opposto: 1, fiducia: 0.6 }
export function nasce(a: Abitante, saperi: Record<string, number>, argomenti: Record<string, number>, vicine: (w: string) => string[], r: () => number, g: number): Mente {
  const M: Mente = { cr: {}, stile: { ...STILE0 }, esp: 0, convinti: 0, convinto: 0 }, c = a.carattere
  // lo stile viene dal carattere: il visionario ragiona per analogia, il prudente per esempi, il testardo per principio
  M.stile.analogia += c.visionario * 1.2 + c.malinconico * 0.4; M.stile.esempio += c.prudente * 1.2; M.stile.diretto += c.testardo * 1.2
  M.stile.opposto += c.contrario * 1.2 + c.ironico * 0.5; M.stile.fiducia += c.credulone * 1.4; M.stile.causa += c.trascinatore * 0.6 + c.prudente * 0.4
  // chi fa politica, attivismo o lotta ha letto il manuale della residenza («Strumenti disobbedienti»)
  const sap = { ...saperi }; if (sap.politica || sap.attivismo || sap.lotta || sap.controculture) sap.disobbedienza = Math.max(sap.politica ?? 0, sap.attivismo ?? 0, sap.lotta ?? 0, sap.controculture ?? 0)
  for (const [k, v] of Object.entries(sap)) for (const [s, rr, o, w] of SA[k] ?? []) {
    // non tutti sanno tutto del proprio mestiere, e il bastian contrario capovolge qualche giudizio
    if (r() > 0.45 + v * 0.25) continue
    const ww = rr === 'vale' && r() < c.contrario * 0.35 ? -w : w
    impara(M, { s, r: rr, o }, ww * (0.7 + r() * 0.3), 0.35 + v * 0.2 + c.testardo * 0.15, 'mestiere:' + k, g)
  }
  for (const [w, x] of Object.entries(argomenti).sort((p, q) => q[1] - p[1]).slice(0, 6)) {
    impara(M, { s: w, r: 'vale', o: 'bene' }, clamp(0.3 + x * 0.2), 0.4, 'a cuore', g); interpreta(M, w, a.id, g)
    const v = vicine(w); if (v.length) impara(M, { s: w, r: r() < 0.7 ? 'con' : 'porta', o: pick(r, v) }, 0.5, 0.35, 'letto', g)
  }
  return M
}

/** interpretare: una parola che uno non ha mai pensato la legge con il suo mestiere — la collega a uno dei concetti che
 * conosce (sempre lo stesso per la stessa persona e la stessa parola: è il suo modo di vederla). Per questo due persone
 * davanti alla stessa parola pensano cose diverse, e hanno qualcosa da dirsi */
const hash = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0) / 4294967296 }
export function interpreta(M: Mente, w: string, chi: string, g: number) {
  if (w.startsWith('tavola:') || Object.keys(M.cr).some(k => k.startsWith(w + '|') && !k.endsWith('|bene') || k.startsWith(w + '|vale|'))) return null
  const noti = [...new Set(Object.entries(M.cr).filter(([k, x]) => x.da.startsWith('mestiere:') && !k.startsWith('tavola:')).flatMap(([k]) => [k.split('|')[0], k.split('|')[2]]).filter(x => x !== 'bene' && x !== w))]
  if (!noti.length) return null
  const cari = noti.filter(x => Math.abs(M.cr[x + '|vale|bene']?.w ?? 0) > 0.3), h = hash(chi + '/' + w)
  const c = cari.length && h * 13 % 1 < 0.75 ? cari[Math.floor(h * cari.length)] : noti[Math.floor(h * noti.length)], rr: Rel = h * 7 % 1 < 0.6 ? 'porta' : h * 7 % 1 < 0.85 ? 'è' : 'contro'
  const p: Prop = { s: w, r: rr, o: c }; impara(M, p, 0.65, 0.4, 'pensato', g); return p
}

/** imparare: una credenza nuova entra; una vecchia si sposta verso quella sentita, tanto più quanto chi la porta è creduto */
const ALTRI_MAX = 30, PROP_MAX = 40
/** so che `chi` crede p (gliel'ho sentito dire, o l'ha sentito davanti a me e ci crede quanto w) */
export function sente(M: Mente, chi: string, p: Prop, w: number, g: number) {
  const A = (M.altri ??= {})
  if (!A[chi] && Object.keys(A).length >= ALTRI_MAX) { // si dimentica la persona di cui si sa da più tempo
    let v = '', m = 1e9; for (const [id, x] of Object.entries(A)) { const u = Math.max(...Object.values(x).map(y => y[1])); if (u < m) { m = u; v = id } } delete A[v] }
  const X = (A[chi] ??= {}), k = chiave(p)
  if (!X[k] && Object.keys(X).length >= PROP_MAX) { let v = '', m = 1e9; for (const [kk, y] of Object.entries(X)) if (y[1] < m) { m = y[1]; v = kk } delete X[v] }
  X[k] = [r2(clamp(w)), g]
}
/** `chi` dice p davanti ai `presenti`: ognuno sa che lui lo pensa, e sa che gli altri presenti l'hanno sentito (ma non se
 * ci credono: metà peso, se di loro su questo non sapeva niente o se gli attribuiva il contrario). Chi non c'era non lo sa, e chi c'era lo sa di lui */
export function detto(mente: (id: string) => Mente, chi: string, presenti: string[], p: Prop, w: number, g: number) {
  for (const y of presenti) { if (y === chi) continue; const M = mente(y); sente(M, chi, p, w, g)
    for (const z of presenti) if (z !== chi && z !== y) { const v = credeChe(M, z, p); if (v === undefined || v * w < 0) sente(M, z, p, w * 0.5, g) } }
}
/** che cosa credo che `chi` creda di p (undefined: non ne so niente) */
// ── i nomi delle cose: nessuno li ha decisi; ognuno ne prova uno e, parlando, la città si mette d'accordo ─────────────
// Gioco dei nomi (Steels 1995; Baronchelli et al. 2006): chi parla usa il nome che gli è andato meglio; chi ascolta,
// se lo conosce, lo rafforza e lascia perdere gli altri (inibizione laterale); se no se lo segna, debole. Senza un
// arbitro, i nomi convergono: ogni gruppo che parla molto si fa i suoi
export const NOMI: Record<string, string[]> = { forbici: ['tavolo dei ritagli', 'ritagliatoio', 'tavolo della colla'], vetri: ['banco dei vetri', 'vetreria', 'tavolo delle lenti'],
  palco: ['palco', 'pedana', 'tribuna'], torchio: ['torchio', 'pressa', 'stamperia'], panchina: ['panchina', 'sedile', 'muretto'], bancone: ['bancone', 'mescita', 'banco della mensa'],
  caffe: ['caffè', 'bar', 'macchinetta'], fontana: ['fontana', 'vasca', 'pozzo'], scavo: ['scavo', 'buca', 'cava'], sentiero: ['sentiero', 'viottolo', 'pista'],
  cavalletto: ['cavalletto', 'tela', 'treppiede'], telescopio: ['telescopio', 'cannocchiale', 'specola'], orto: ['orto', 'campo', 'aiuola'], mercato: ['mercato', 'fiera', 'bancarella'],
  muro: ['muro', 'muraglione', 'murale'], scaffali: ['scaffale', 'deposito', 'magazzino'], simulatore: ['simulatore', 'macchina', 'calcolatore'], telaio: ['telaio', 'tessitoio'] }
export const npNome = (n: string) => art(n.split(' ')[0]) + n
const LES_MAX = 4
/** il nome che uso per `cosa`: il più forte; se non ne ho, ne scelgo uno (e da lì comincia la sua storia) */
export function nomeDi(M: Mente, cosa: string, r: () => number): string {
  const L = (M.les ??= {}), X = L[cosa]
  if (X && Object.keys(X).length) return Object.entries(X).sort((a, b) => b[1] - a[1])[0][0]
  const c = NOMI[cosa] ?? [cosa], n = c[Math.floor(r() * c.length)]; L[cosa] = { [n]: 0.5 }; return n
}
/** sento chiamare `cosa` con `nome`: true se lo conoscevo (il gioco è riuscito) */
export function udito(M: Mente, cosa: string, nome: string): boolean {
  const X = ((M.les ??= {})[cosa] ??= {})
  if (X[nome] !== undefined) { X[nome] = Math.min(1, X[nome] + 0.1); for (const k of Object.keys(X)) if (k !== nome && (X[k] -= 0.2) <= 0) delete X[k]; return true }
  X[nome] = 0.3; const ks = Object.entries(X).sort((a, b) => a[1] - b[1]); if (ks.length > LES_MAX) delete X[ks[0][0]]; return false
}
/** chi parla, se qualcuno l'ha capito, si convince un po' di più del suo nome */
export function capito(M: Mente, cosa: string, nome: string) { const X = M.les?.[cosa]; if (X?.[nome] !== undefined) { X[nome] = Math.min(1, X[nome] + 0.1); for (const k of Object.keys(X)) if (k !== nome && (X[k] -= 0.2) <= 0) delete X[k] } }
const PREP: [string, string][] = [['il ', 'il '], ['lo ', 'lo '], ['la ', 'la '], ["l'", "l'"]]
/** il testo nomina `cosa` col nome di tutti: lo dico col mio (con gli articoli e le preposizioni giuste) */
export function colMioNome(t: string, cosa: string, nome: string): string {
  const da = npNome(NOMI[cosa]?.[0] ?? cosa), a = npNome(nome); if (da === a) return t
  const ad = PREP.find(([x]) => da.startsWith(x))![0], aa = PREP.find(([x]) => a.startsWith(x))![0], nd = da.slice(ad.length), na = a.slice(aa.length)
  for (const T of [{ [ad]: aa }, { [A_[ad]]: A_[aa] }, { [IN_[ad]]: IN_[aa] }, { [DI_[ad]]: DI_[aa] }]) for (const [x, y] of Object.entries(T)) {
    const re = (u: string) => new RegExp('(^|[^a-zàèéìòù\'])' + (u + nd).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![a-zàèéìòù])', 'g')
    t = t.replace(re(x), (_m, b) => b + y + na); const X = x[0].toUpperCase() + x.slice(1); t = t.replace(re(X), (_m, b) => b + y[0].toUpperCase() + y.slice(1) + na) }
  return t
}
export const credeChe = (M: Mente, chi: string, p: Prop): number | undefined => M.altri?.[chi]?.[chiave(p)]?.[0]

export function impara(M: Mente, p: Prop, w: number, c: number, da: string, g: number) {
  if (p.s === p.o) return
  const k = chiave(p), x = M.cr[k]
  if (!x) { M.cr[k] = { w: r2(clamp(w)), c: r2(clamp(c, 0.05, 1)), da, g }; pota(M); return }
  const a = c / (x.c + c), w2 = x.w * (1 - a) + w * a
  x.w = r2(clamp(w2)); x.c = r2(clamp(Math.max(x.c, c) * (Math.sign(w) === Math.sign(x.w) ? 1.05 : 0.9), 0.05, 1)); x.g = g; if (a > 0.5) x.da = da
}
// il sapere pratico (cosa toglie cosa: «il sentiero è contro la rabbia») resiste di più: serve a vivere, e va tenuto
// abbastanza da poterlo provare sul corpo e capire se chi l'ha detto aveva ragione
const PRATICO = /\|contro\|(fame|sonno|sporcizia|solitudine|noia|rabbia|paura|vuoto|penuria|bruttezza)$/
const tiene = (M: Mente, k: string) => M.cr[k].c * (0.5 + Math.abs(M.cr[k].w)) * (PRATICO.test(k) ? 6 : 1)
function pota(M: Mente) {
  const ks = Object.keys(M.cr); if (ks.length <= 64) return
  ks.sort((a, b) => tiene(M, a) - tiene(M, b))
  for (const k of ks.slice(0, ks.length - 64)) delete M.cr[k]
}

// ── ragionare: il sostegno a una proposizione e le ragioni che lo danno ─────────────────────────────────────
const lista = (M: Mente) => Object.entries(M.cr).map(([k, x]) => ({ p: daChiave(k), x }))
export function ragioni(M: Mente, p: Prop, prof = 2, evita = new Set<string>()): Ragione[] {
  const out: Ragione[] = [], k = chiave(p), L = lista(M); evita = new Set(evita); evita.add(k)
  const d = M.cr[k]; if (d) { const persona = !/^(mestiere:|a cuore|letto|pensato|tavola|dubbio|corpo|pelle)/.test(d.da); out.push({ tipo: persona ? 'fiducia' : 'diretto', via: [p], forza: d.w * Math.sqrt(d.c), da: persona || d.da.startsWith('mestiere:') || d.da === 'corpo' || d.da === 'pelle' ? d.da : undefined }) }
  // il contrario detto all'incontrario: «x vale» ↔ «x contro y» e «y vale»
  const k2 = chiave({ s: p.o, r: p.r, o: p.s }); if ((p.r === 'con' || p.r === 'contro') && M.cr[k2]) out.push({ tipo: 'diretto', via: [{ s: p.o, r: p.r, o: p.s }], forza: M.cr[k2].w * Math.sqrt(M.cr[k2].c) })
  if (prof <= 0) return out
  if (p.r === 'vale') {
    for (const { p: q, x } of L) {
      if (q.s !== p.s || evita.has(chiave(q))) continue
      if (q.r === 'porta' || q.r === 'serve') { for (const s of ragioni(M, { s: q.o, r: 'vale', o: 'bene' }, prof - 1, evita)) out.push({ tipo: 'causa', via: [q, ...s.via], forza: x.w * Math.sqrt(x.c) * s.forza * 0.9 }) }
      if (q.r === 'è') { for (const s of ragioni(M, { s: q.o, r: 'vale', o: 'bene' }, prof - 1, evita)) out.push({ tipo: 'categoria', via: [q, ...s.via], forza: x.w * Math.sqrt(x.c) * s.forza * 0.85 }) }
      if (q.r === 'contro') { for (const s of ragioni(M, { s: q.o, r: 'vale', o: 'bene' }, prof - 1, evita)) out.push({ tipo: 'opposto', via: [q, ...s.via], forza: -x.w * Math.sqrt(x.c) * s.forza * 0.8 }) }
      if (q.r === 'con') { const y = M.cr[chiave({ s: q.o, r: 'vale', o: 'bene' })]; if (y) out.push({ tipo: 'analogia', via: [q, { s: q.o, r: 'vale', o: 'bene' }], forza: x.w * Math.sqrt(x.c) * y.w * Math.sqrt(y.c) * 0.6 }) }
    }
    // gli esempi: le tavole che sono «x» e che uno ha giudicato
    for (const { p: q, x } of L) if (q.r === 'è' && q.o === p.s && q.s.startsWith('tavola:') && !evita.has(chiave({ s: q.s, r: 'vale', o: 'bene' }))) { const y = M.cr[chiave({ s: q.s, r: 'vale', o: 'bene' })]; if (y) out.push({ tipo: 'esempio', via: [{ s: q.s, r: 'vale', o: 'bene' }, q], forza: Math.sqrt(x.c) * y.w * Math.sqrt(y.c) * 0.7 }) }
  } else if (p.r === 'porta') {
    for (const { p: q, x } of L) if (q.s === p.s && q.r === 'porta' && !evita.has(chiave(q))) { const y = M.cr[chiave({ s: q.o, r: 'porta', o: p.o })]; if (y) out.push({ tipo: 'causa', via: [q, { s: q.o, r: 'porta', o: p.o }], forza: x.w * Math.sqrt(x.c) * y.w * Math.sqrt(y.c) * 0.8 }) }
    for (const { p: q, x } of L) if (q.s === p.s && q.r === 'contro' && q.o === p.o) out.push({ tipo: 'opposto', via: [q], forza: -Math.abs(x.w) * x.c })
  } else if (p.r === 'è' || p.r === 'con') {
    for (const { p: q, x } of L) if (q.s === p.s && (q.r === 'è' || q.r === 'con') && !evita.has(chiave(q))) { const y = M.cr[chiave({ s: q.o, r: q.r, o: p.o })]; if (y) out.push({ tipo: 'analogia', via: [q, { s: q.o, r: q.r, o: p.o }], forza: x.w * Math.sqrt(x.c) * y.w * Math.sqrt(y.c) * 0.6 }) }
  }
  return out
}
export const profondita = (M: Mente) => 1 + Math.min(2, Math.floor(M.esp / 25))
/** quanto uno crede a p, e la ragione migliore secondo il suo stile */
export function pesa(M: Mente, p: Prop, r: () => number) {
  const R = ragioni(M, p, profondita(M)); if (!R.length) return { s: 0, migliore: null as Ragione | null }
  let s = 0; for (const x of R) s += x.forza; s = clamp(s * 1.5 / Math.max(1, Math.sqrt(R.length) * 0.8))
  const giuste = R.filter(x => Math.sign(x.forza) === Math.sign(s) && Math.abs(x.forza) > 0.02)
  const migliore = giuste.sort((a, b) => Math.abs(b.forza) * M.stile[b.tipo] * (0.8 + r() * 0.4) * (b.via.length > 1 ? 1.15 : 1) - Math.abs(a.forza) * M.stile[a.tipo] * (0.8 + r() * 0.4) * (a.via.length > 1 ? 1.15 : 1))[0] ?? null
  return { s, migliore }
}

/** pensare da soli: arrivare a una conclusione nuova componendo due credenze (la notte, camminando, dopo una conversazione) */
export function rifletti(M: Mente, r: () => number, g: number, quante = 2) {
  const L = lista(M).filter(x => Math.abs(x.x.w) > 0.25), nuove: Prop[] = []
  for (let t = 0; t < 24 && nuove.length < quante; t++) {
    const a = pick(r, L); if (!a) break
    const b = L.find(x => x.p.s === a.p.o && x.p !== a.p && (x.p.r === 'vale' || x.p.r === a.p.r)); if (!b) continue
    const p: Prop = b.p.r === 'vale' ? { s: a.p.s, r: 'vale', o: 'bene' } : { s: a.p.s, r: a.p.r, o: b.p.o }
    if (p.s === p.o || M.cr[chiave(p)] || (a.p.r !== 'porta' && a.p.r !== 'è' && a.p.r !== 'serve' && a.p.r !== 'contro')) continue
    const w = (a.p.r === 'contro' ? -1 : 1) * a.x.w * b.x.w
    impara(M, p, w, a.x.c * b.x.c * 0.8, 'pensato', g); nuove.push(p)
  }
  return nuove
}

/** guardare una tavola: la giudica con quello che crede delle sue parole (e se ne ricorda come esempio) */
export function guarda(M: Mente, titolo: string, parole: string[], g: number, r: () => number, chi = '') {
  const t = 'tavola:' + titolo; let v = 0, n = 0
  for (const w of parole) { if (chi) interpreta(M, w, chi, g); const { s } = pesa(M, { s: w, r: 'vale', o: 'bene' }, r); impara(M, { s: t, r: 'è', o: w }, 0.8, 0.6, 'tavola', g); if (s) { v += s; n++ } }
  if (n) impara(M, { s: t, r: 'vale', o: 'bene' }, clamp(v / n * 1.3), 0.5, 'tavola', g)
  return n ? v / n : 0
}

// ── dirlo: una piccola grammatica che rende la proposizione che si pensa ─────────────────────────────────────
export const breve = (t: string) => { const x = t.replace(/^\d+\/\d+\s*·\s*/, ''); const ws = x.split(' '); return ws.length > 7 ? ws.slice(0, 6).join(' ').replace(/[,;:]$/, '') + '…' : x }
export const aNp = (x: string) => prep(A_, '', x).trim()
export function np(x: string) {
  if (x.startsWith('tavola:')) return `l'opera «${breve(x.slice(7))}»`
  if (/^[a-z]+:/i.test(x)) return np(x.replace(/^[a-z]+:/i, '')) // un'etichetta interna («motivo:voronoi») non si dice
  if (NOMI[x]) return npNome(NOMI[x][0])
  if (ART[x] !== undefined) return ART[x] + x
  return /^[a-zàèéìòù]+$/.test(x) ? art(x) + x : `«${x}»`
}
const A_: Record<string, string> = { 'il ': 'al ', 'lo ': 'allo ', 'la ': 'alla ', "l'": "all'" }
const IN_: Record<string, string> = { 'il ': 'nel ', 'lo ': 'nello ', 'la ': 'nella ', "l'": "nell'" }
const DI_: Record<string, string> = { 'il ': 'del ', 'lo ': 'dello ', 'la ': 'della ', "l'": "dell'" }
const prep = (P: Record<string, string>, base: string, x: string) => { const n = np(x), pr = P === A_ ? 'a' : P === IN_ ? 'in' : 'di'; for (const [a, b] of Object.entries(P)) if (n.startsWith(a)) return `${base} ${b}${n.slice(a.length)}`; return `${base} ${pr} ${n}` }
const VERBI: Record<Rel, [string[], string[]]> = {
  porta: [['porta a', 'fa nascere', 'apre a', 'produce'], ['non porta a', 'non produce', 'non dà']],
  serve: [['serve a', 'è lo strumento per', 'lavora per'], ['non serve a', 'non aiuta']],
  è: [['è', 'in fondo è', 'è una forma di'], ['non è', 'non c\'entra con']],
  con: [['va con', 'chiama', 'sta accanto a', 'si specchia in'], ['non va con', 'non c\'entra con']],
  contro: [['è il contrario di', 'combatte', 'si mangia'], ['non è il contrario di', 'convive con']],
  vale: [['conta', 'funziona', 'è necessario', 'vale'], ['non regge', 'è un problema', 'non serve a niente', 'è debole']],
}
export function frase(p: Prop, w: number, r: () => number): string {
  const pr = PRATICA[p.o]; if (p.r === 'contro' && pr) return `${np(p.s)} ${pick(r, w >= 0 ? pr[0] : pr[1])}`
  const [si, no] = VERBI[p.r], v = pick(r, w >= 0 ? si : no), sog = np(p.s)
  if (p.r === 'vale') { const v2 = v === 'è necessario' && /^(la |l'«?[a-zàèéìòù]+[aà]\b)/.test(sog) ? 'è necessaria' : v; return `${sog} ${v2}` }
  const ogg = v.endsWith(' a') ? prep(A_, v.slice(0, -2), p.o) : v.endsWith(' in') ? prep(IN_, v.slice(0, -3), p.o) : v.endsWith(' per') || v.endsWith(' con') ? `${v} ${np(p.o)}` : v.endsWith(' di') ? prep(DI_, v.slice(0, -3), p.o) : `${v} ${np(p.o)}`
  return `${sog} ${ogg}`
}
// quello che una cosa fa a un bisogno, detto come lo dice chi l'ha provato
const PRATICA: Record<string, [string[], string[]]> = {
  fame: [['toglie la fame', 'sazia'], ['non sazia', 'lascia la fame']], sonno: [['fa riposare'], ['non fa riposare', 'non lascia dormire']], sporcizia: [['ti rimette in sesto', 'pulisce'], ['non pulisce', 'sporca']],
  solitudine: [['fa compagnia', 'toglie la solitudine'], ['lascia soli', 'non fa compagnia']], noia: [['toglie la noia', 'diverte'], ['annoia', 'non diverte per niente']],
  rabbia: [['calma la rabbia', 'fa sbollire'], ['fa arrabbiare', 'non calma']], paura: [['toglie la paura', 'rassicura'], ['fa paura', 'non rassicura']],
  vuoto: [['dà idee', 'fa venire idee'], ['non dà idee', 'lascia vuoti']], penuria: [['dà i materiali che servono'], ['non dà materiali']],
  bruttezza: [['fa vedere cose belle', 'mette bellezza intorno'], ['non ha niente di bello', 'è brutto']],
}
const CONN: Record<Mossa, string[]> = { causa: ['perché', 'visto che', 'dato che'], categoria: ['perché', 'visto che'], analogia: ['come', 'un po\' come'], esempio: ['guarda:', 'pensa a', 'basta vedere che'], opposto: ['mentre', 'e invece'], diretto: ['', ''], fiducia: ['me l\'ha detto', 'l\'ho sentito da'] }
/** rendere una ragione: la catena, da quello che si dice al suo perché */
export function spiega(R: Ragione, r: () => number, nome: (id: string) => string, M?: Mente): string {
  const sg = (q: Prop) => (M?.cr[chiave(q)]?.w ?? 1) >= 0 ? 1 : -1
  if (R.tipo === 'fiducia') { if (!R.da) return ''; const c = pick(r, CONN.fiducia), n = nome(R.da), m = n.match(/^(il|lo|la|i|gli|le) (.*)$/), DA: Record<string, string> = { il: 'dal', lo: 'dallo', la: 'dalla', i: 'dai', gli: 'dagli', le: 'dalle' }
    return c.endsWith(' da') && m ? `${c.slice(0, -3)} ${DA[m[1]]} ${m[2]}` : c.endsWith(' da') && /^l'/.test(n) ? `${c.slice(0, -3)} dal${n}` : `${c} ${n}` }
  if (R.tipo === 'diretto' && R.da?.startsWith('mestiere:')) return pick(r, [`lo sa chiunque fa ${R.da.slice(9)}`, `chi fa ${R.da.slice(9)} lo vede tutti i giorni`, `è il mestiere: ${R.da.slice(9)}`])
  if (R.tipo === 'diretto' && R.da === 'pelle') return R.forza >= 0 ? pick(r, ['lo sento a pelle', 'mi piace d\'istinto', 'non so perché, ma mi tira']) : pick(r, ['a pelle non mi convince', 'd\'istinto mi respinge'])
  if (R.tipo === 'diretto' && R.da === 'corpo') return pick(r, ['l\'ho provato io', 'l\'ho sentito addosso', 'ci sono passato', 'lo so per esperienza'])
  if (R.tipo === 'diretto' || R.via.length < 2) return ''
  const [q, ...resto] = R.via, c = pick(r, CONN[R.tipo])
  const coda = resto.map(x => frase(x, sg(x), r)).join(', e ')
  if (R.tipo === 'esempio') return `${c} ${frase(R.via[0], sg(R.via[0]), r)}, ed è ${np(R.via[1].o)}`
  return `${c} ${frase(q, sg(q), r)}, e ${coda}`
}
export const fiduciaA = (c: number) => (c < 0.3 ? 'forse ' : c < 0.5 ? 'mi sa che ' : c > 0.8 ? '' : '')
