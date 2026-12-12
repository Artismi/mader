// ── l'intelligenza della città ──
// La struttura viene da Porto Vecchio (le idee che girano, i gruppi, il «come facciamo?», la cultura che nasce dalla storia),
// portata nel mondo di Copibolo: artisti, tavole, quello che esce e chi decide cosa esce. Niente IA, niente frasi d'archivio:
// tutto viene dalle credenze vere degli abitanti, dalle notizie lette, dalle conversazioni e dai geni.
//  - LE IDEE sono dati: un soggetto, un tema, una valenza, un'intensità. Girano sulle conversazioni: il credulone le prende,
//    il testardo le rifiuta, il bastian contrario le rovescia, e a volte la diceria sbaglia soggetto (l'errore creativo).
//  - L'ACCUMULO: per quartiere, le idee sullo stesso soggetto si sommano; oltre la soglia il quartiere ha un'idea sua.
//  - I GRUPPI: chi ha la stessa idea forte nello stesso quartiere si cerca; un fondatore con zelo e carisma ci mette il nome
//    (da molti registri, senza ripetere radici già prese), un motto, un saluto, il gergo.
//  - LE IMPRESE: il gruppo vuole un effetto (essere visti, rovesciare, fare una cosa enorme...), cerca i mezzi ordinati per
//    tratti (onesto, losco, assurdo, rischioso), distribuisce i ruoli, e il mondo decide l'esito: riuscita, a metà, la
//    comica, la rinuncia. Quello che non si sa fare finisce nella lista dei «vorrebbe».
//  - LA CULTURA: i proverbi dalle idee che durano, i miti gonfiati a ogni racconto, gli anniversari.
// Puro: niente DOM.
import { vuole } from './individuo'
const parole = (t: string) => t.toLowerCase().split(/[^a-zàèéìòù]+/).filter(w => w.length > 3).slice(0, 3)
import { manoGeni, type Corpo } from './cervello'
import { np } from './mente'
import { type Fatto } from './fatti'

/** «entra nei Ragazzi», «nel Comitato», «nell'Ordine», «in Gruppo X» */
const dentro = (n: string) => { const m = /^(il|lo|la|i|gli|le) (.*)$|^(l')(.*)$/i.exec(n); if (!m) return 'in ' + n
  const a = (m[1] ?? m[3]).toLowerCase(); return ({ il: 'nel ', lo: 'nello ', la: 'nella ', "l'": "nell'", i: 'nei ', gli: 'negli ', le: 'nelle ' } as Record<string, string>)[a] + (m[2] ?? m[4]) }
export type Tema = 'rancore' | 'paura' | 'affetto' | 'orgoglio' | 'sogno' | 'credenza' | 'noia' | 'ironia'
export type Idea = { s: string; t: Tema; v: number; i: number; g: number }
export type Tratti = { credulo: number; testardo: number; contrario: number; carisma: number; zelo: number; follia: number }
export type Gruppo = { id: string; nome: string; s: string; t: Tema; v: number; capo: string; membri: string[]; q?: number; nato: number; motto: string; saluto: string; gergo: string[]; impresa?: Impresa; fatte: number }
export type Impresa = { voglia: string; effetto: string; mezzo: string; tipo: Mezzo['tipo']; ruoli: Record<string, string>; passi: number; fatti: number; g: number; esito?: string }
export type Mito = { testo: string; volte: number; n: number; g: number; chi: string[] }
export type Intelligenza = {
  idee: Record<string, Idea[]>; tr: Record<string, Tratti>; q: Record<string, Record<string, number>>; accese: Record<string, string>
  gruppi: Gruppo[]; miti: Mito[]; proverbi: string[]; vorrebbe: Record<string, number>; usati: string[]; n: number
}
export const nuovaIntelligenza = (): Intelligenza => ({ idee: {}, tr: {}, q: {}, accese: {}, gruppi: [], miti: [], proverbi: [], vorrebbe: {}, usati: [], n: 0 })

const pick = <T,>(r: () => number, xs: readonly T[]) => xs[Math.floor(r() * xs.length)]
const Su = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const clamp = (x: number, a = -1, b = 1) => Math.max(a, Math.min(b, x))
const radice = (w: string) => w.replace(/[aeiouàèéìòù]+$/i, '')
const senzaArt = (w: string) => w.replace(/^(il |lo |la |l'|i |gli |le )/, '')
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return ((h >>> 0) % 10000) / 10000 }

/** i tratti: dai geni, con un rumore a seme che quasi sempre è basso e qualche volta estremo (il pazzo vero, il trascinatore) */
export function trattiDi(I: Intelligenza, id: string, c?: Corpo): Tratti {
  if (I.tr[id]) return I.tr[id]
  const g = c ? manoGeni(c) : { curiosita: 0.5, ordine: 0.5, temperamento: 0.5, imitazione: 0.5, ostinazione: 0.5, novita: 0.5 } as ReturnType<typeof manoGeni>
  const e = (k: string) => { const h = hash(id + k); return h > 0.93 ? 0.5 + h * 0.5 : h * 0.25 }
  return (I.tr[id] = { credulo: clamp(g.imitazione * 0.7 + e('cr'), 0, 1), testardo: clamp(g.ostinazione * 0.7 + e('te'), 0, 1), contrario: clamp((1 - g.imitazione) * 0.4 + e('co'), 0, 1), carisma: clamp(g.temperamento * 0.5 + e('ca'), 0, 1), zelo: clamp(g.ordine * 0.4 + g.ostinazione * 0.2 + e('ze'), 0, 1), follia: clamp(g.novita * 0.3 + e('fo'), 0, 1) })
}

// il potere che li riguarda (lo stesso della commedia) e i soggetti assurdi che una diceria sbagliata tira dentro
const POTERE = ['il Contatore', 'la Redazione', 'l\'algoritmo', 'il Curatore', 'la piattaforma', 'le metriche', 'il feed']
// le cose di casa (il letto, il catino, la cucina) restano nelle chiacchiere: non fanno gruppi né imprese, e i titoli di tavole nemmeno
const DOMESTICO = /letto|catino|cucina|sporcizia|fame|sonno|bancone|tavolata|pane|piatto|doccia|sedia|panchina|bagno|cena|pranzo|caff|mercato|penuria|«/i
const ASSURDI = ['i piccioni del cortile', 'la stampante del terzo piano', 'il retino', 'la luna', 'il colore che non esiste', 'il lunedì', 'la carta che ingiallisce']

function prendi(I: Intelligenza, id: string, x: Idea) {
  const l = (I.idee[id] ??= []), k = l.find(y => y.s === x.s)
  if (k) { k.v = clamp(k.v * 0.6 + x.v * 0.4); k.i = clamp(Math.max(k.i, x.i) + 0.05, 0, 1); k.t = x.i > k.i ? x.t : k.t; k.g = x.g; return }
  l.push(x); if (l.length > 5) { l.sort((a, b) => b.i - a.i); l.pop() }
}
const piuForte = (I: Intelligenza, id: string) => (I.idee[id] ?? []).slice().sort((a, b) => b.i - a.i)[0]

/** le idee nascono dai fatti: una notizia letta, una discussione finita bene o male, un'opera uscita o rimasta sul banco */
export function nasceIdea(I: Intelligenza, id: string, r: () => number, g: number, o: { notizia?: string; tema?: string; esito?: string; fatto?: Fatto } = {}) {
  if (o.notizia && r() < 0.8) { const w = o.notizia.toLowerCase().match(/\b[a-zàèéìòù]{6,}\b/g) ?? []; if (w.length) { const s = pick(r, w), nera = /guerra|morti|crisi|crollo|censura|controllo|sorveglian|licenzia|chius/.test(o.notizia.toLowerCase()); prendi(I, id, { s: np(s), t: nera ? pick(r, ['paura', 'rancore'] as const) : pick(r, ['credenza', 'ironia', 'sogno'] as const), v: nera ? -0.5 : 0.3, i: 0.35 + r() * 0.3, g }) } }
  if (o.tema) { const male = !!o.esito?.startsWith('ognuno'); prendi(I, id, { s: np(o.tema), t: male ? 'rancore' : 'affetto', v: male ? -0.4 : 0.4, i: 0.25 + r() * 0.2, g }) }
  const f = o.fatto
  if (f?.v === 'opera' && f.esito === 'resta') prendi(I, id, { s: pick(r, POTERE), t: pick(r, ['rancore', 'ironia'] as const), v: -0.5, i: 0.4 + r() * 0.2, g })
  if (f?.v === 'opera' && f.esito === 'esce' && f.parole[0]) prendi(I, id, { s: np(f.parole[0]), t: 'orgoglio', v: 0.6, i: 0.5, g })
}

/** una conversazione: chi parla passa la sua idea più forte; chi ascolta la prende, la rifiuta o la rovescia. Ritorna le dicerie notevoli */
export function ascolta(I: Intelligenza, gente: string[], corpo: (id: string) => Corpo | undefined, nome: (id: string) => string, r: () => number, g: number, q?: number): string[] {
  const out: string[] = []
  for (const a of gente) {
    const x = piuForte(I, a); if (!x) continue
    const ta = trattiDi(I, a, corpo(a))
    for (const b of gente) { if (b === a) continue
      const tb = trattiDi(I, b, corpo(b)), sua = (I.idee[b] ?? []).find(y => y.s === x.s)
      // l'idea passa (o no) dal cervello di chi ascolta: quanto la cosa vale per lui e quanto è acceso
      if (!vuole(b, x.i * (0.5 + ta.carisma) * (0.4 + tb.credulo), r, parole(x.s))) continue
      if (sua && Math.sign(sua.v) !== Math.sign(x.v) && vuole(b, tb.testardo, r, parole(x.s))) continue
      let y: Idea = { ...x, i: x.i * 0.8, g }
      if (r() < tb.contrario * 0.5) { y.v = -y.v; y.t = y.t === 'rancore' ? 'affetto' : y.t === 'affetto' ? 'rancore' : y.t === 'paura' ? 'ironia' : y.t; if (r() < 0.3) out.push(`${nome(b)} ha sentito da ${nome(a)} ${frIdea(x)} e ha capito il contrario`) }
      // l'errore creativo: la diceria sbaglia soggetto
      if (r() < 0.06 + tb.follia * 0.15) { const prima = y.s; y = { ...y, s: r() < 0.5 ? pick(r, POTERE) : pick(r, ASSURDI) }; out.push(`passando da ${nome(a)} a ${nome(b)}, ${frIdea(x)} è diventata una storia su ${y.s} (prima era ${prima})`) }
      prendi(I, b, y)
      if (q !== undefined) { const Q = (I.q[q] ??= {}); Q[y.s] = (Q[y.s] ?? 0) + y.v * y.i }
    }
  }
  return out
}
const VERBO_TEMA: Record<Tema, [string, string]> = { rancore: ['ce l\'ha con', 'ce l\'ha con'], paura: ['ha paura di', 'non teme'], affetto: ['vuole bene a', 'non sopporta'], orgoglio: ['va fiero di', 'si vergogna di'], sogno: ['sogna', 'ha smesso di sognare'], credenza: ['crede in', 'non crede in'], noia: ['si annoia con', 'si diverte con'], ironia: ['ride di', 'prende sul serio'] }
export const frIdea = (x: Idea) => `l'idea che si ${x.t === 'rancore' ? 'debba avercela con' : x.t === 'paura' ? 'debba temere' : x.t === 'sogno' ? 'possa sognare' : x.t === 'ironia' ? 'debba ridere di' : x.t === 'orgoglio' ? 'debba andar fieri di' : x.t === 'noia' ? 'sia stufi di' : 'debba credere in'} ${x.s}`
export const diceIdea = (n: string, x: Idea) => `${n} ${VERBO_TEMA[x.t][x.v >= 0 ? 0 : 1]} ${x.s}`

// ── i nomi dei gruppi: tanti registri, pesati dalla rarità della radice (Porto Vecchio: la memoria contro la ripetizione) ──
const SCHEMI: ((s: string, r: () => number, g: number, capo: string) => string)[] = [
  (s, r) => `il Comitato ${pick(r, ['Spontaneo', 'Permanente', 'Provvisorio', 'Ristretto'])} per ${s}`,
  s => `la Confraternita di ${Su(senzaArt(s))}`,
  (s, r) => `la Polisportiva ${Su(radice(senzaArt(s)))}${pick(r, ['ense', 'ese', 'ina'])}`,
  s => `la Cooperativa ${Su(senzaArt(s))} a Responsabilità Limitata`,
  (s, r) => `la Brigata ${Su(radice(senzaArt(s)))}${pick(r, ['ista', 'ara', 'ona'])}`,
  s => `Quelli ${/^(la |l'|le )/.test(s) ? 'della ' : 'del '}${senzaArt(s)}`,
  (s, _r, g) => `i Ragazzi del Giorno ${g}`,
  (s, r) => `${Su(radice(senzaArt(s)))}${pick(r, ['oni', 'acci', 'ini'])} ${pick(r, ['Uniti', 'Liberi', 'Anonimi', 'Riformati'])}`,
  (_s, _r, _g, capo) => `la Banda ${capo}`,
  (s, r) => `l'Ufficio ${pick(r, ['Reclami', 'Rettifiche', 'Smarrimenti'])} ${/^(la |l')/.test(s) ? 'della' : 'del'} ${Su(senzaArt(s))}`,
  (s, r) => `${pick(r, ['il Sindacato', 'la Lega', 'il Consorzio'])} ${/^(la |l'|le )/.test(s) ? 'delle' : 'dei'} ${Su(senzaArt(s))}`,
  (s, r) => `${pick(r, ['Tic-Tac', 'Zac', 'Pof', 'Sguish'])} ${Su(senzaArt(s))}`,
  (s, r, g) => `${Su(radice(senzaArt(s)).slice(0, 4))}${pick(r, ['Coop', 'Lab', 'Fest', 'Club'])}${g % 100}`,
  (s, r) => `il ${pick(r, ['Movimento', 'Collettivo', 'Fronte'])} ${Su(radice(senzaArt(s)))}-${pick(r, ['Spontaneista', 'Anti-Contatore', 'Post-Feed', 'Pre-Tavola', 'Neo-Retino'])}`,
]
const SALUTI = ['due dita sul naso', 'il pollice sporco d\'inchiostro', 'un inchino di tre gradi', 'la mano a forma di cornice', 'battere due volte sul tavolo', 'il segno del retino', 'un fischio corto']

function fondaGruppo(I: Intelligenza, capo: string, x: Idea, membri: string[], g: number, r: () => number, q: number | undefined, nome: (id: string) => string): Gruppo {
  const cand = SCHEMI.map((f, k) => ({ n: f(x.s, r, g, nome(capo)), k })).filter(c => !I.gruppi.some(y => y.nome === c.n))
  const peso = (c: { k: number }) => 1 / (1 + I.usati.filter(u => u === 'schema' + c.k).length * 2) * (0.5 + r())
  const sc = cand.sort((a, b) => peso(b) - peso(a))[0] ?? { n: `il Gruppo ${I.gruppi.length + 1}`, k: -1 }
  I.usati.push('schema' + sc.k); if (I.usati.length > 30) I.usati.shift()
  const S = senzaArt(x.s), A = radice(S)
  const motto = `${x.v >= 0 ? 'Per' : 'Contro'} ${x.s}.`
  const gergo = [`${A}ata`, `${A}aro`, `s${A}are`, `${A}ismo`].sort(() => r() - 0.5).slice(0, 2)
  const G: Gruppo = { id: 'g' + (++I.n), nome: sc.n, s: x.s, t: x.t, v: x.v, capo, membri, q, nato: g, motto, saluto: pick(r, SALUTI), gergo, fatte: 0 }
  I.gruppi.push(G); if (I.gruppi.length > 24) I.gruppi.shift()
  return G
}

// ── il «come facciamo?»: la voglia vuole un effetto; per l'effetto i mezzi, ognuno con il suo tipo ──
type Mezzo = { m: string; tipo: 'onesto' | 'losco' | 'assurdo' | 'rischioso'; passi: number; serve?: string }
const VOGLIE: Record<Tema, [string, string][]> = {
  rancore: [['rovesciare', 'rovesciare'], ['sfottere', 'essere_visti'], ['scioperare', 'fermare']],
  paura: [['nascondersi', 'sparire'], ['proteggere', 'avere_riparo']],
  affetto: [['celebrare', 'essere_visti'], ['regalare', 'dare']],
  orgoglio: [['farsi vedere', 'essere_visti'], ['fare una cosa enorme', 'essere_grandi']],
  sogno: [['volare', 'stare_in_aria'], ['fare una cosa enorme', 'essere_grandi'], ['andare lontano', 'andare_lontano']],
  credenza: [['convertire', 'essere_visti'], ['fondare un archivio', 'durare']],
  noia: [['cambiare tutto', 'rovesciare'], ['sparire per un po\'', 'sparire']],
  ironia: [['sfottere', 'essere_visti'], ['fare la parodia', 'rovesciare']],
}
const MEZZI: Record<string, Mezzo[]> = {
  essere_visti: [{ m: 'una mostra in lavanderia, con le opere appese ad asciugare', tipo: 'onesto', passi: 3 }, { m: 'cento copie stampate e lasciate sui tram', tipo: 'rischioso', passi: 3, serve: 'stampare' }, { m: 'un account falso che mette like a se stesso', tipo: 'losco', passi: 2 }, { m: 'una processione con le opere in testa', tipo: 'assurdo', passi: 2 }],
  rovesciare: [{ m: 'un\'opera a cento mani che dice il contrario del feed', tipo: 'onesto', passi: 4 }, { m: 'ripubblicare le cose scartate con un altro nome', tipo: 'losco', passi: 2 }, { m: 'appendere le opere a testa in giù finché qualcuno se ne accorge', tipo: 'assurdo', passi: 2 }],
  fermare: [{ m: 'una settimana senza pubblicare niente', tipo: 'onesto', passi: 3 }, { m: 'pubblicare tutti insieme la stessa opera bianca', tipo: 'assurdo', passi: 2 }],
  sparire: [{ m: 'firmare con un altro nome', tipo: 'onesto', passi: 1 }, { m: 'lavorare solo di notte, nel retro', tipo: 'assurdo', passi: 2 }],
  avere_riparo: [{ m: 'un archivio di opere in una scatola da scarpe', tipo: 'onesto', passi: 2 }, { m: 'nascondere le opere buone dentro quelle brutte', tipo: 'losco', passi: 2 }],
  dare: [{ m: 'un\'opera per ognuno, lasciata sotto la porta', tipo: 'onesto', passi: 3 }, { m: 'regalare opere al Contatore', tipo: 'assurdo', passi: 1 }],
  essere_grandi: [{ m: 'un\'opera lunga quanto la via', tipo: 'onesto', passi: 4, serve: 'carta lunga' }, { m: 'proiettare un\'opera sul muro della biblioteca', tipo: 'rischioso', passi: 3, serve: 'proiettore' }, { m: 'dichiarare grande un\'opera piccola, ufficialmente', tipo: 'assurdo', passi: 1 }],
  stare_in_aria: [{ m: 'un aquilone fatto con le opere scartate', tipo: 'assurdo', passi: 3 }, { m: 'appendere tutto al filo dei panni del cortile', tipo: 'onesto', passi: 2 }],
  andare_lontano: [{ m: 'spedire un\'opera per posta a un indirizzo inventato', tipo: 'assurdo', passi: 2 }],
  durare: [{ m: 'copiare a mano le opere che piacciono', tipo: 'onesto', passi: 4 }, { m: 'un registro delle cose che nessuno ha pubblicato', tipo: 'onesto', passi: 3 }],
}
const RUOLI = ['chi disegna', 'chi tiene la cassa', 'chi fa il palo', 'chi lo racconta', 'chi porta la colla', 'chi ci crede di più']

function progetta(I: Intelligenza, G: Gruppo, r: () => number, g: number, nome: (id: string) => string): { impresa?: Impresa; detto: string } {
  const [voglia, effetto] = pick(r, VOGLIE[G.t])
  const mezzi = MEZZI[effetto] ?? []
  const tr = G.membri.map(id => I.tr[id]).filter(Boolean), media = (k: keyof Tratti) => tr.reduce((a, t) => a + t[k], 0) / Math.max(1, tr.length)
  const costo = (m: Mezzo) => ({ onesto: 1 - media('zelo') * 0.5, losco: 1.3 - media('contrario') * 0.6, assurdo: 1.4 - media('follia') * 1.2, rischioso: 1.2 - media('carisma') * 0.5 })[m.tipo] + r() * 0.3
  const fattibili = mezzi.filter(m => !m.serve || r() < 0.5).sort((a, b) => costo(a) - costo(b))
  if (!fattibili.length) { const k = `${voglia}${mezzi[0]?.serve ? ' (manca ' + mezzi[0].serve + ')' : ''}`; I.vorrebbe[k] = (I.vorrebbe[k] ?? 0) + 1; return { detto: `${Su(G.nome)} vuole ${voglia}. Nessuno sa come.` } }
  const m = fattibili[0], ruoli: Record<string, string> = {}
  G.membri.slice().sort(() => r() - 0.5).forEach((id, k) => { ruoli[id] = id === G.capo ? 'chi ha avuto l\'idea' : RUOLI[k % RUOLI.length] })
  return { impresa: { voglia, effetto, mezzo: m.m, tipo: m.tipo, ruoli, passi: m.passi, fatti: 0, g }, detto: `Come si fa a ${voglia}? ${nome(G.capo)} ha un'idea: ${m.m}.` }
}

/** la giornata della città che pensa: idee di quartiere, gruppi che nascono, imprese che avanzano, proverbi e miti. Ritorna le righe di cronaca */
export function giornoIntelligenza(I: Intelligenza, o: { culti?: { nome: string; dogma: string; seguaci: string[]; nato: number }[]; g: number; r: () => number; nome: (id: string) => string; corpo: (id: string) => Corpo | undefined; qDi: (id: string) => number | undefined; presente: (id: string) => boolean; qNome: (q: number) => string }): { cronaca: string[]; voci: string[] } {
  const { g, r, nome } = o, cronaca: string[] = [], voci: string[] = []
  // le idee si raffreddano; il quartiere dimentica un po'
  for (const l of Object.values(I.idee)) { for (const x of l) x.i *= 0.93; l.splice(0, l.length, ...l.filter(x => x.i > 0.08)) }
  for (const [q, Q] of Object.entries(I.q)) for (const [s, p] of Object.entries(Q)) {
    Q[s] = p * 0.8; const k = q + '|' + s
    if (Math.abs(Q[s]) > 1.2 && !I.accese[k]) { I.accese[k] = String(g); cronaca.push(`Nel quartiere ${o.qNome(+q)} gira un'idea: ${Q[s] > 0 ? 'tutti parlano bene di' : 'ce l\'hanno con'} ${s}.`) }
    else if (Math.abs(Q[s]) < 0.4 && I.accese[k]) { const da = +I.accese[k]; delete I.accese[k]; void da }
    if (Math.abs(Q[s]) < 0.05) delete Q[s]
  }
  // i proverbi: la regola di un culto che dura e che ormai crede mezza città diventa un modo di dire, senza più il nome
  for (const c of o.culti ?? []) if (c.seguaci.length >= 3 && g - c.nato >= 2 && !I.proverbi.includes(c.dogma)) { I.proverbi.push(c.dogma); cronaca.push(`Ormai si dice e basta: «${c.dogma}» (era di ${c.nome}).`) }
  if (I.proverbi.length > 40) I.proverbi.shift()
  // i gruppi nascono: tre o più con la stessa idea forte, dello stesso verso, nello stesso quartiere, e un fondatore
  const per: Record<string, string[]> = {}
  for (const [id, l] of Object.entries(I.idee)) for (const x of l) if (x.i > 0.45 && !DOMESTICO.test(x.s)) (per[`${o.qDi(id)}|${x.s}|${Math.sign(x.v)}`] ??= []).push(id)
  let nati = 0
  for (const [k, ids] of Object.entries(per).sort((a, b) => b[1].length - a[1].length)) {
    if (ids.length < 3 || nati >= 1) continue
    const [qs, s] = k.split('|')
    // chi la pensa come un gruppo che c'è già ci entra, invece di fondarne un altro
    const gia = I.gruppi.find(G => G.s === s); if (gia) { for (const id of ids) if (!gia.membri.includes(id) && gia.membri.length < 9 && vuole(id, 0.3, r, parole(s))) { gia.membri.push(id); cronaca.push(`${nome(id)} entra ${dentro(gia.nome)}.`) } continue }
    const capo = ids.map(id => ({ id, t: trattiDi(I, id, o.corpo(id)) })).sort((a, b) => (b.t.zelo + b.t.carisma) - (a.t.zelo + a.t.carisma))[0]
    if (capo.t.zelo + capo.t.carisma < 0.5 || !vuole(capo.id, 0.5, r, parole(s))) continue
    const x = I.idee[capo.id].find(y => y.s === s)!
    const G = fondaGruppo(I, capo.id, x, ids.slice(0, 7), g, r, qs === 'undefined' ? undefined : +qs, nome)
    nati++
    cronaca.push(`Nasce ${G.nome}: ${G.membri.map(nome).join(', ')}. ${nome(capo.id)} propone il nome, gli altri ${r() < 0.6 ? 'votano' : 'brontolano ma votano'}. Il motto: «${G.motto}» Il saluto: ${G.saluto}.`)
  }
  // le imprese: un gruppo senza impresa ne pensa una; un'impresa avanza se chi ha un ruolo c'è; il mondo decide l'esito
  for (const G of I.gruppi) {
    G.membri = G.membri.filter(id => o.qDi(id) !== undefined || o.presente(id))
    if (!G.impresa && vuole(G.capo, 0.35, r, parole(G.s))) { const p = progetta(I, G, r, g, nome); voci.push(p.detto); if (p.impresa) G.impresa = p.impresa; continue }
    const M = G.impresa; if (!M || M.esito) continue
    const cisono = Object.keys(M.ruoli).filter(o.presente).length / Math.max(1, Object.keys(M.ruoli).length)
    if (r() < 0.3 + cisono * 0.6) M.fatti++
    if (M.fatti >= M.passi || g - M.g > M.passi + 4) {
      const piena = M.fatti >= M.passi, x = r()
      M.esito = !piena ? 'rinuncia' : M.tipo === 'assurdo' && x < 0.4 ? 'comica' : x < 0.65 ? 'riuscita' : 'a metà'
      const chi = Object.entries(M.ruoli).map(([id, ruolo]) => `${nome(id)} (${ruolo})`).join(', ')
      const testo = M.esito === 'riuscita' ? `${Su(G.nome)} ce l'ha fatta: ${M.mezzo}. ${chi}.` : M.esito === 'a metà' ? `${Su(G.nome)} ci ha provato: ${M.mezzo}. È venuta a metà. Dicono che era voluto.` : M.esito === 'comica' ? `${Su(G.nome)}: ${M.mezzo}. ${pick(r, ['Si è messo a piovere.', 'Nessuno ha capito da che parte guardare.', 'Il Contatore ha contato zero, poi uno, poi di nuovo zero.', 'È venuta la Redazione a chiedere chi aveva dato il permesso.'])}` : `${Su(G.nome)} ha rinunciato a ${M.voglia}. ${nome(G.capo)} ${pick(r, ['ha lasciato il pennello sul tavolo', 'ha portato a casa la colla', 'dice che tanto non era il momento'])}.`
      cronaca.push(testo); G.fatte++
      if (M.esito !== 'rinuncia') { I.miti.push({ testo: `${G.nome}: ${M.mezzo}`, volte: 0, n: Object.keys(M.ruoli).length, g, chi: Object.keys(M.ruoli) }); if (I.miti.length > 30) I.miti.shift() }
      delete G.impresa
    }
  }
  // gli anniversari (il rito che nasce da sé) e i miti, che a ogni racconto crescono
  for (const G of I.gruppi) if (g > G.nato && (g - G.nato) % 7 === 0) voci.push(`${Su(G.nome)} festeggia ${g - G.nato === 7 ? 'la prima settimana' : `${(g - G.nato) / 7} settimane`}: ${G.saluto}, e «${G.motto}»`)
  if (I.miti.length && r() < 0.5) voci.push(raccontaMito(pick(r, I.miti), r, nome))
  return { cronaca, voci }
}

/** il mito si gonfia: ogni volta che si racconta, la gente era di più e la cosa più grande */
export function raccontaMito(M: Mito, r: () => number, nome: (id: string) => string): string {
  M.volte++; const quanti = Math.round(M.n * (1 + M.volte * (0.6 + r())))
  const chi = M.chi.length ? nome(pick(r, M.chi)) : 'qualcuno'
  return pick(r, [`Si racconta ancora di ${M.testo}. Erano in ${quanti}.`, `${chi} c'era, a ${M.testo.split(':')[0]}. Dice che erano ${quanti}. L'anno scorso erano ${Math.max(2, quanti - M.n)}.`, `Quella di ${M.testo.split(':')[0]}: ormai la raccontano anche quelli che non c'erano. ${quanti} persone, dicono.`])
}
/** per chi lavora: le parole del suo gruppo e delle idee che sente forte (entrano nelle intenzioni) */
export function paroleIdee(I: Intelligenza | undefined, chi: string): string[] {
  if (!I) return []
  const G = I.gruppi.filter(x => x.membri.includes(chi)), mie = (I.idee[chi] ?? []).slice().sort((a, b) => b.i - a.i).slice(0, 2)
  return [...new Set([...G.flatMap(x => [senzaArt(x.s)]), ...mie.map(x => senzaArt(x.s))])].filter(w => w.length > 2 && !w.includes(' '))
}
export const gruppoDi = (I: Intelligenza | undefined, chi: string) => I?.gruppi.find(G => G.membri.includes(chi))
