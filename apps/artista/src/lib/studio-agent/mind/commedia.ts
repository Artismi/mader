// ── la commedia della città ──
// Da Porto Vecchio viene l'esempio, non le battute: il frammento sentito a metà, la serietà totale, il mazzo che non ripete,
// chi ascolta che crede, rifiuta o rovescia. Qui nessuna frase è scritta prima: tutto quello che si dice è un FATTO vero
// (fatti.ts: un'opera, una discussione, un gesto, una notizia), una DOMANDA su un fatto con la sua risposta vera, due fatti
// ACCOSTATI, una REGOLA tirata fuori dai fatti che uno conosce (il credulone si accontenta di due casi: così nascono le
// superstizioni), o il CONTROESEMPIO che la smentisce. Si conoscono le proprie opere, quelle che si sono votate, quelle uscite
// (le vedono tutti) e quelle sentite raccontare: chi vede solo quello che esce tira fuori regole storte, ed è giusto così.
// Dalle regole credute nascono i nomi: movimenti, culti, ordini, con un dogma che è la regola; girano, convertono, perdono
// seguaci davanti a un controesempio. I nomi sono strani e composti di proposito. Niente IA. Puro: niente DOM.
import { manoGeni, type Corpo } from './cervello'
import { np } from './mente'
import { type Fatti, type Fatto, type Regola, type Taglio, racconta, breve, domande, regole, diceRegola, controesempio, quante, tagliLettura, raccontaLettura, dettoDa } from './fatti'
import { descrizione } from './biblioteca'

export type Registro = 'serio' | 'sfacciato' | 'profeta' | 'pedante' | 'svagato' | 'cinico'
export type Battuta = { chi: string; testo: string }
export type Frammento = { g: number; luogo: string; chi: string[]; mossa: string; righe: Battuta[]; nome?: string; studia?: { chi: string; tema: string; domanda: string } }
export type Culto = { regola?: string; nome: string; tipo: 'movimento' | 'culto' | 'ordine' | 'scuola' | 'partito' | 'concetto'; radice: string[]; dogma: string; fondatore: string; seguaci: string[]; nato: number; da?: string }
import { aggiorna, fuoco, detto, type Contenuto, type Spazio } from './spazio'
import { vuole } from './individuo'
const parole = (t: string) => t.toLowerCase().split(/[^a-zàèéìòù]+/).filter(w => w.length > 3).slice(0, 3)
export type Commedia = { frammenti: Frammento[]; culti: Culto[]; usate: string[]; sentiti?: Record<string, number[]>; spazi?: Record<string, Spazio> }

type Ab = { corpo?: Corpo; argomenti?: Record<string, number> }
const pick = <T,>(r: () => number, xs: readonly T[]) => xs[Math.floor(r() * xs.length)]
const Su = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const fine = (s: string) => /[.!?…»]$/.test(s) ? s : `${s}.`

export function registroDi(c?: Corpo): Registro {
  if (!c) return 'serio'
  const g = manoGeni(c)
  const w: [Registro, number][] = [['serio', g.ordine * (1 - g.temperamento)], ['sfacciato', g.temperamento * (1 - g.imitazione)], ['profeta', g.novita * g.curiosita], ['pedante', g.ordine * g.curiosita], ['svagato', g.curiosita * (1 - g.ordine)], ['cinico', g.ostinazione * (1 - g.imitazione)]]
  return w.sort((a, b) => b[1] - a[1])[0][0]
}

// il potere che li riguarda: non un regime d'invenzione, quello vero di una città che pubblica
export const POTERE = ['il Contatore', 'la Redazione', 'l\'algoritmo', 'chi decide cosa esce', 'il Curatore', 'la piattaforma', 'le metriche', 'il feed']
// i nomi: dalla radice di una o due parole, una morfologia (non un elenco di nomi)
const radice = (w: string) => w.replace(/[aeiouàèéìòù]+$/i, '')
function battezza(r: () => number, parole: string[], tipo?: Culto['tipo']): { nome: string; tipo: Culto['tipo'] } {
  const [a, b] = parole, A = radice(a), B = b ? b : ''
  const t = tipo ?? pick(r, ['movimento', 'culto', 'ordine', 'scuola', 'partito', 'concetto'] as const)
  const fuso = b && r() < 0.5 ? Su(A.slice(0, Math.max(3, Math.ceil(A.length * 0.6))) + radice(B).slice(Math.floor(radice(B).length * 0.4))) : Su(A)
  const nome = t === 'movimento' ? `${fuso}ismo` : t === 'culto' ? `il Culto ${np(a).startsWith('l') ? 'dell' + (np(a).startsWith("l'") ? "'" : 'a ') : 'del '}${np(a).replace(/^(il |lo |la |l')/, '')}${b ? ` ${pick(r, ['Minore', 'Rovesciato', 'Che Non Si Vede', 'Del Martedì'])}` : ''}`
    : t === 'ordine' ? `l'Ordine dei ${Su(A)}isti ${pick(r, ['Scalzi', 'Silenziosi', 'In Ritardo', 'Riformati', 'Senza Scala'])}` : t === 'scuola' ? `la Scuola ${np(a).startsWith('l') ? 'della ' : 'del '}${a}${b ? ` e ${np(b)}` : ''}`
      : t === 'partito' ? `il Partito ${pick(r, ['del ', 'Unito del '])}${Su(A)}${pick(r, [' Moderato', ' Radicale', ' Sommerso', ''])}` : `il ${fuso.toLowerCase()}${pick(r, ['', 'ismo', 'ità', 'ezza'])}`
  const C = parole[2] ? radice(parole[2]) : ''
  const strano = r()
  const nome2 = strano < 0.12 && C ? `${Su(A.slice(0, 4))}${radice(B).slice(0, 3)}${C.slice(-3)}${pick(r, ['ismo', 'ia', 'ale', 'ese'])}` // tre radici fuse
    : strano < 0.22 ? `il ${[a, b || 'movimento', pick(r, ['autonomo', 'collettivo', 'sommerso', 'centrale'])].map(w => w.charAt(0).toUpperCase()).join('.')}.` + ` (${Su(a)} ${b ? 'e ' + b + ' ' : ''}${pick(r, ['Autonomi', 'Collettivi', 'Sommersi', 'Centrali'])})` // la sigla, con lo scioglimento
    : strano < 0.32 ? `${pick(r, ['Post', 'Neo', 'Proto', 'Para', 'Iper', 'Contro', 'Retro'])}-${Su(A)}${b ? '-' + Su(radice(B)) : ''}${pick(r, ['ismo', '-Realismo', '-Concretismo', 'ismo Tardo'])}` // prefisso e trattini
    : nome
  return { nome: nome2, tipo: t }
}


type Tr = { credulo: number; testardo: number; carisma: number }
const conto = (F: Fatti, K: Commedia, id: string, nome: (id: string) => string) => {
  const sentiti = new Set(K.sentiti?.[id] ?? []), n = nome(id)
  return (f: Fatto) => f.chi === id || f.esito === 'esce' || sentiti.has(f.id) || !!f.voti?.includes(n) || !!f.con?.includes(id)
}
const minimoDi = (t?: Tr) => 2 + Math.round((1 - (t?.credulo ?? 0.5)) * 3)
const recenti = (F: Fatti, id: string, g: number, v?: Fatto['v']) => F.l.filter(f => f.chi === id && g - f.g <= 3 && (!v || f.v === v))
const conQualita = (f: Fatto, R: Regola) => R.k === 'parola' ? f.parole.includes(R.v) : R.k === 'strumento' ? (f.a.strumenti ?? '').split(', ').includes(R.v) : f.a[R.k] === R.v

/** un frammento sentito: due o tre righe, tutte vere. Se una regola viene creduta, a volte nasce un nome */
/** la biblioteca, vista dalla commedia: chi è una persona nominata (se qualcuno l'ha cercato), e il modo di segnare un vuoto */
export type BibCommedia = { chiEra: (nome: string) => string | undefined; segnala: (voce: string, nome: string, chi: string) => void; ragiona?: (A: string, B: string, C: string | undefined, voce: string, r: () => number) => { chi: string; testo: string }[] | null
  /** discutere su tutto quello che si è letto: regole tirate fuori dai casi, conclusioni nuove, previsioni su di sé */
  discuti?: (A: string, B: string, C: string | undefined, r: () => number) => { righe: { chi: string; testo: string }[]; regola?: { testo: string; credono: string[]; casi: number; contro: number }; studia?: { chi: string; tema: string; domanda: string } } | null
  /** chi sta studiando ne parla: la sua domanda, e quello che l'altro sa o gli consiglia */
  studio?: (A: string, B: string, r: () => number) => { chi: string; testo: string }[] | null
  /** il tema dello studio aperto di qualcuno, se ne ha uno */
  studioAperto?: (A: string) => string | undefined
  /** la ricerca artistica di qualcuno: cosa gli occupa la mente, e come ne parla */
  ricerca?: (A: string) => { k: string; perché: string; forza: number } | undefined
  parlaRicerca?: (A: string, B: string, r: () => number) => { chi: string; testo: string }[] | null
  /** la propria storia letta con un caso: «la Redazione ha lasciato la mia tavola sul banco, come Haacke…» */
  analogia?: (A: string, B: string, r: () => number) => { chi: string; testo: string }[] | null }
// le letture che toccano chi decide cosa esce: chi ha una tavola rimasta sul banco ci si riconosce
const ESCLUSI = /chi decide|censura|esclus|merito|ignorat|rifiutat|nessuno se ne accorge|pubblicare|premio|nobel|proibit|uscire|cancellare/

export function commedia(K: Commedia, o: { gente: string[]; ab: (id: string) => Ab | undefined; tr: (id: string) => Tr | undefined; nome: (id: string) => string; luogo: string; g: number; r: () => number; F: Fatti; bib?: BibCommedia
  /** il pensiero unico di ognuno (pensiero-unico.ts): le cose a cui pensa, a tutti i livelli, col suo cervello */
  pensa?: (id: string, parola: string) => { parola: string; frase: string; forza: number; valore: number } | null; pensieri?: (id: string) => string[] }): Frammento | null {
  const { r, F, nome, g } = o
  if (o.gente.length < 2) return null
  const [A, B, C] = o.gente, RA = registroDi(o.ab(A)?.corpo), RB = registroDi(o.ab(B)?.corpo), tA = o.tr(A), tB = o.tr(B)
  const righe: Battuta[] = [], toccati: number[] = []
  let nome2: string | undefined, mossa = '', studia: Frammento['studia']
  const dice = (chi: string, testo: string) => righe.push({ chi, testo })
  const mieA = recenti(F, A, g), mieB = recenti(F, B, g)
  const regA = regole(F, conto(F, K, A, nome), minimoDi(tA))
  // lo spazio di lavoro: cosa occupa la mente di A adesso (una tavola appena giudicata, una lettura, una regola, uno studio);
  // da lì parte la conversazione, con la capacità che serve. Se lo spazio non decide, si apre come prima.
  const tema = o.bib?.studioAperto?.(A), cand: Omit<Contenuto, 'detto'>[] = []
  for (const f of mieA) {
    const su = `«${f.parole.slice(0, 2).join(' e ')}»`
    if (f.v === 'opera') cand.push({ k: 'f' + f.id, tipo: 'tavola', fatto: f.id, da: f.g, irrisolto: f.esito === 'resta', forza: f.esito === 'resta' ? 1 : f.esito === 'esce' ? 0.8 : 0.5, perché: f.esito === 'resta' ? `La Redazione ha lasciato dentro la mia opera su ${su}.` : f.esito === 'esce' ? `La Redazione ha portato fuori la mia opera su ${su}.` : `Ho fatto un'opera su ${su}.` })
    else if (f.v === 'gesto') cand.push({ k: 'f' + f.id, tipo: 'gesto', fatto: f.id, da: f.g, forza: 0.5, perché: f.testo ? `Ho fatto un gesto: ${f.testo.slice(0, 80)}` : 'Ho fatto un gesto.' })
    else if (f.v === 'discussione') cand.push({ k: 'f' + f.id, tipo: 'discussione', fatto: f.id, da: f.g, forza: 0.25, perché: `Ho discusso di ${su}.` })
    else if (f.v === 'lettura') cand.push({ k: 'f' + f.id, tipo: 'lettura', fatto: f.id, da: f.g, forza: 0.4 + (RA === 'pedante' || RA === 'serio' ? 0.3 : 0), perché: `Ho letto ${f.a.nome ? `«${f.a.nome}»` : su}.` })
    else if (f.v === 'notizia') cand.push({ k: 'f' + f.id, tipo: 'notizia', fatto: f.id, da: f.g, forza: 0.3, perché: `Ho sentito una notizia su ${su}.` })
  }
  if (regA.length) cand.push({ k: 'regola:' + regA[0].k + ':' + regA[0].v, tipo: 'regola', da: g, forza: 0.4 + (RA === 'profeta' ? 0.5 : 0), perché: `Credo di aver capito cosa ${regA[0].esce ? 'fa uscire un\'opera' : 'lascia un\'opera dentro'}: ${regA[0].v}.` })
  const ric = o.bib?.ricerca?.(A); if (ric) cand.push({ k: ric.k, tipo: 'ricerca', da: g, forza: ric.forza, irrisolto: true, perché: ric.perché })
  if (tema) cand.push({ k: 'studio:' + tema, tipo: 'studio', da: g, forza: 0.5 + ((tA as { curioso?: number } | undefined)?.curioso ?? 0) * 0.3, perché: `Voglio capire «${tema}».` })
  // i pensieri: le cose a cui pensa, pensate a tutti i livelli insieme, entrano in gara con le altre
  const pensati = new Map<string, { parola: string; frase: string; forza: number; valore: number }>()
  if (o.pensa) for (const w of (o.pensieri?.(A) ?? []).slice(0, 2)) { const P = o.pensa(A, w); if (P) { pensati.set('pensiero:' + P.parola, P); cand.push({ k: 'pensiero:' + P.parola, tipo: 'pensiero', da: g, forza: P.forza, irrisolto: Math.abs(P.valore) > 0.3, perché: P.frase }) } }
  const SA = (K.spazi ??= {})[A] = aggiorna(K.spazi[A], g, cand)
  const puo = (c: Contenuto) => c.tipo !== 'studio' || !!o.bib?.studio
  let fuocoA = fuoco(SA, r, puo), forzato: Fatto | undefined
  if (fuocoA) {
    const c = fuocoA, fx = c.fatto !== undefined ? mieA.find(x => x.id === c.fatto) : undefined
    if (c.tipo === 'tavola' && fx?.esito && o.bib?.analogia) { const an = o.bib.analogia(A, B, r); if (an?.length) { for (const x of an) righe.push(x); mossa = 'analogia' } }
    if (!mossa && c.tipo === 'ricerca' && o.bib?.parlaRicerca) { const pr = o.bib.parlaRicerca(A, B, r); if (pr?.length) { for (const x of pr) righe.push(x); mossa = 'ricerca' } }
    if (!mossa && c.tipo === 'studio') { const st = o.bib!.studio!(A, B, r); if (st?.length) { for (const x of st) righe.push(x); mossa = 'studio' } }
    if (!mossa && (c.tipo === 'tavola' || c.tipo === 'gesto' || c.tipo === 'discussione') && fx) { mossa = 'racconto'; forzato = fx }
    if (!mossa && c.tipo === 'lettura' && fx) { mossa = 'lettura'; forzato = fx }
    if (!mossa && c.tipo === 'notizia' && fx) { mossa = 'notizia'; forzato = fx }
    if (!mossa && c.tipo === 'regola') mossa = 'regola'
    // un pensiero: lo dice a tutti i livelli (com'è fatta, come la vede, come la sente, cosa vale), l'altro risponde col suo
    if (!mossa && c.tipo === 'pensiero' && o.pensa) { const w = c.k.slice(9), P = pensati.get(c.k) ?? o.pensa(A, w); if (P) { dice(A, P.frase); const Q = o.pensa(B, w); if (Q) dice(B, Math.sign(Q.valore) !== Math.sign(P.valore) && Math.abs(Q.valore) > 0.05 ? `Per me no: ${Q.frase.replace(/^./, x => x.toLowerCase())}` : `Anche io ci penso: ${Q.frase.replace(/^./, x => x.toLowerCase())}`); mossa = 'pensiero' } }
    if (!mossa) fuocoA = undefined
  }
  // la mossa d'apertura: un fatto suo, una regola in cui crede, una notizia letta; il mazzo abbassa quelle usate da poco
  // si racconta volentieri un'opera o un gesto; una discussione raccontata è più povera, pesa meno
  const pesi: Record<string, number> = { racconto: mieA.some(f => f.v === 'opera' || f.v === 'gesto') ? 2 : mieA.some(f => f.v === 'discussione') ? 0.4 : 0, lettura: mieA.some(f => f.v === 'lettura') ? 1.5 + (RA === 'pedante' || RA === 'serio' ? 0.8 : 0) : 0, regola: regA.length ? 1 + (RA === 'profeta' ? 1.5 : 0) + (RA === 'pedante' ? 1 : 0) : 0, notizia: mieA.some(f => f.v === 'notizia') ? 1 : 0 }
  for (const k of Object.keys(pesi)) pesi[k] /= 1 + K.usate.slice(-6).filter(u => u === k).length
  const tot = Object.values(pesi).reduce((a, b) => a + b, 0); if (!tot && !mossa) return null
  let t = r() * tot; if (!mossa) for (const [k, w] of Object.entries(pesi)) if ((t -= w) <= 0) { mossa = k; break }
  if (mossa === 'studio' || mossa === 'analogia' || mossa === 'ricerca') { /* già detto */ }
  else if (mossa === 'regola') {
    const R = regA[Math.floor(r() * Math.min(3, regA.length))]
    dice(A, diceRegola(R, RA === 'pedante'))
    const ce = controesempio(F, R, B), conferma = mieB.find(f => f.v === 'opera' && conQualita(f, R) && (f.esito === 'esce') === R.esce)
    if (ce) { dice(B, `La mia era ${racconta(ce, nome).replace(/^Ho fatto un'opera /, '').replace(/\.\s.*$/, '')}. ${ce.esito === 'esce' ? 'È uscita.' : 'È rimasta dentro.'}`); toccati.push(ce.id)
      dice(A, (tA?.testardo ?? 0) > 0.5 ? `${quante(R.si).replace(/^./, c => c.toUpperCase())} su ${quante(R.n + 1)}, allora.` : 'Allora non vale.')
      // davanti al controesempio, chi segue il culto di quella regola a volte se ne va
      const c = K.culti.find(x => x.regola === `${R.k}=${R.v}`); if (c) for (const id of o.gente) if (c.seguaci.includes(id) && id !== c.fondatore && vuole(id, 1 - (o.tr(id)?.testardo ?? 0.5), r, parole(c.dogma))) c.seguaci = c.seguaci.filter(s => s !== id)
    } else if (conferma) { dice(B, breve(conferma, nome)); toccati.push(conferma.id); nome2 = fonda(K, o, R, A, [A, B], g, r) }
    else { dice(B, 'Quante?'); dice(A, `${quante(R.si).replace(/^./, c => c.toUpperCase())} su ${quante(R.n)}.`); if ((tB?.credulo ?? 0) > 0.45) nome2 = fonda(K, o, R, A, [A, B], g, r) }
    toccati.push(...R.casi.slice(-3))
  } else {
    const f = forzato ?? (mossa === 'notizia' ? mieA.filter(x => x.v === 'notizia').at(-1)! : mossa === 'lettura' ? mieA.filter(x => x.v === 'lettura').at(-Math.ceil(r() * Math.min(2, mieA.filter(x => x.v === 'lettura').length)))! : mieA.filter(x => x.v !== 'notizia' && x.v !== 'lettura').sort((x, y) => (y.v === 'opera' ? 1 : 0) - (x.v === 'opera' ? 1 : 0) || y.g - x.g)[Math.floor(r() * Math.min(2, mieA.length))])
    if (!f) return null
    // la lettura si ragiona: le tesi della voce, legate come dicono i dati, e chi ascolta risponde con quello che sa
    // una volta su due non si parla della voce sola: si discute su tutto quello che uno ha letto, e si tira fuori qualcosa di nuovo
    const disc = f.v === 'lettura' && o.bib?.discuti && vuole(A, 0.5, r, f.parole) ? o.bib.discuti(A, B, C, r) : null
    if (disc?.regola && disc.regola.credono.length >= 2 && vuole(A, 0.35, r, parole(disc.regola.testo)) && !K.culti.some(c => c.dogma === disc.regola!.testo)) {
      const ws = disc.regola.testo.toLowerCase().match(/[a-zàèéìòù]{5,}/g)?.filter(w => !/^(quando|qualcuno|qualcosa|quello|viene|altro|allora|ogni|volta)$/.test(w)) ?? []
      if (ws.length) { const b = battezza(r, ws.slice(0, 3)); K.culti.push({ nome: b.nome, tipo: b.tipo, radice: ws.slice(0, 2), dogma: disc.regola.testo, fondatore: A, seguaci: disc.regola.credono, nato: g, da: 'discussione' }); nome2 = b.nome } }
    const ragionato = disc?.righe ?? (f.v === 'lettura' && o.bib?.ragiona && f.a.voce ? o.bib.ragiona(A, B, C, f.a.voce, r) : null)
    // se no si racconta a modo di chi parla: il taglio dipende dal registro, il mazzo abbassa quelli usati da poco
    if (f.v === 'lettura' && o.bib?.ragiona && !ragionato) return null // niente da ragionare: meglio tacere che riempire
    const taglio = f.v === 'lettura' && !ragionato ? scegliTaglio(K, f, RA, r) : undefined
    if (ragionato) { for (const x of ragionato) dice(x.chi, x.testo); toccati.push(f.id); mossa += ':ragiona'; if (disc?.studia) studia = disc.studia }
    else if (taglio === 'domanda') { // la domanda del capitolo: risponde chi ha letto qualcosa nella stessa raccolta, se no chi l'ha posta
      const lett = mieB.filter(x => x.v === 'lettura' && x.a.tipo !== 'citazione' && x.id !== f.id)
      const sua = lett.find(x => x.a.raccolta === f.a.raccolta && x.a.domanda === f.a.domanda) ?? lett.find(x => x.a.raccolta === f.a.raccolta)
      const [X, fx] = sua ? [B, sua] : [A, f]
      const tx = tagliLettura(fx).filter(t => t !== 'domanda' && t !== 'pieno'), t2 = tx[Math.floor(r() * tx.length)] ?? 'nudo'
      const risposta = raccontaLettura(fx, t2, Object.keys(o.ab(X)?.argomenti ?? {}))
      if (sua) { dice(A, raccontaLettura(f, 'domanda')); dice(B, risposta) } else dice(A, `${raccontaLettura(f, 'domanda')} ${risposta}`)
      toccati.push(f.id, fx.id)
      const Qx = domande(fx, nome).filter(q => !dettoDa(t2).includes(q[0]) && !q[0].startsWith('Dove l'))
      if (Qx.length && r() < 0.6) { const [d, ris] = Qx[Math.floor(r() * Qx.length)]; dice(X === A ? B : (C ?? A), d); dice(X, ris) }
      mossa += ':capitolo'
    } else {
    dice(A, taglio ? raccontaLettura(f, taglio, Object.keys(o.ab(A)?.argomenti ?? {})) : racconta(f, nome)); toccati.push(f.id)
    const Q = domande(f, nome).filter(q => !taglio || !dettoDa(taglio).includes(q[0]))
    const affine = mieB.find(x => x.id !== f.id && x.v === f.v && x.parole.some(w => f.parole.includes(w))) ?? mieB.find(x => x.v === 'opera' && f.v === 'opera' && ['luce', 'materia'].some(k => x.a[k] && x.a[k] === f.a[k]))
    const regB = f.v === 'opera' ? regole(F, x => conto(F, K, B, nome)(x) || x.id === f.id, minimoDi(tB)).filter(R => R.casi.includes(f.id)) : []
    // la risposta dipende da chi ascolta: il pedante e il serio chiedono, lo svagato racconta il suo, il profeta ne fa una regola
    // della lettura si può chiedere chi è la persona nominata; chi ha una tavola rimasta sul banco si riconosce nelle storie di esclusi
    const nomi = f.v === 'lettura' && f.a.chi ? f.a.chi.split('|') : [], suaResta = mieB.find(x => x.v === 'opera' && x.esito === 'resta')
    const rw: Record<string, number> = { chiera: nomi.length && o.bib ? 0.8 + (RB === 'pedante' || RB === 'svagato' ? 0.8 : 0) : 0, citta: f.v === 'lettura' && suaResta && ESCLUSI.test(`${f.parole.join(' ')} ${f.testo ?? ''} ${f.a.poi ?? ''}`) ? 1.5 + (RB === 'cinico' ? 1 : 0) : 0, domanda: Q.length ? 1 + (RB === 'pedante' || RB === 'serio' ? 1.5 : 0) : 0, accosta: affine ? 1.5 + (RB === 'cinico' ? 1 : 0) : 0, regola: regB.length ? 1 + (RB === 'profeta' ? 2 : 0) : 0, svia: mieB.length ? 0.25 + (RB === 'svagato' ? 1.5 : 0) : 0 }
    const tt = Object.values(rw).reduce((a, b) => a + b, 0); if (!tt) return null
    let u = r() * tt, risp = 'domanda'; for (const [k, w] of Object.entries(rw)) if ((u -= w) <= 0) { risp = k; break }
    if (risp === 'chiera' && o.bib) { const n = nomi[Math.floor(r() * nomi.length)], d = o.bib.chiEra(n); dice(B, `Chi è ${n}?`)
      if (d) dice(A, descrizione(d, n))
      else { dice(A, 'Non lo so.'); const cerca = (tB?.credulo ?? 0.5) < 0.6 || RB === 'pedante'; if (cerca) dice(B, pick(r, ['Bisogna cercarlo.', 'Va cercato.', 'Lo cerco io.'])); for (const id of cerca ? [B, A] : [A]) o.bib.segnala(f.a.voce, n, id) } }
    else if (risp === 'citta' && suaResta) { dice(B, `${breve(suaResta, nome)}${suaResta.voti && !suaResta.voti.length ? ' Nessuno l\'ha scelta.' : ''}`); toccati.push(suaResta.id) }
    else if (risp === 'domanda') { const [d, ris] = Q[Math.floor(r() * Q.length)]; dice(B, d); dice(A, ris)
      if (C && Q.length > 1 && r() < 0.4) { const [d2, r2] = Q.find(q => q[0] !== d)!; dice(C, d2); dice(A, r2) } }
    else if (risp === 'accosta' && affine && affine.v === 'lettura') { const ta = tagliLettura(affine).filter(t => t === 'nudo' || t === 'dettaglio' || t === 'fine'); dice(B, raccontaLettura(affine, ta[Math.floor(r() * ta.length)], Object.keys(o.ab(B)?.argomenti ?? {}))); toccati.push(affine.id) }
    else if (risp === 'accosta' && affine) { dice(B, affine.esito && f.esito && affine.esito !== f.esito ? breve(affine, nome) : `Anch'io. ${breve(affine, nome).replace(/^Io su/, 'Su')}`); toccati.push(affine.id) }
    else if (risp === 'regola') { const R = regB[0]; dice(B, diceRegola(R, RB === 'pedante')); toccati.push(...R.casi.slice(-3)); if ((tA?.credulo ?? 0) > 0.45 || R.n >= 4) nome2 = fonda(K, o, R, B, [B, A], g, r) }
    else { const altri = mieB.filter(y => !(y.v === 'discussione' && f.v === 'discussione')), x = altri[Math.floor(r() * altri.length)]; if (!x) return null; dice(B, x.v === 'lettura' ? raccontaLettura(x, r() < 0.5 ? 'dettaglio' : 'nudo', Object.keys(o.ab(B)?.argomenti ?? {})) : breve(x, nome)); toccati.push(x.id) }
    mossa += ':' + risp
    }
  }
  // il frammento si sente a metà: a volte chiude un attimo prima dell'ultima riga; una riga già sentita non si ridice
  const corte = righe.length > 2 && r() < 0.3 ? righe.slice(0, -1) : righe
  if (corte.some(b => K.frammenti.slice(-40).some(f => f.righe.some(y => y.testo === b.testo && b.testo.length > 12)))) return null
  K.usate.push(mossa.split(':')[0]); if (K.usate.length > 30) K.usate.shift()
  // chi c'era ha sentito: quei fatti ora li conosce
  const S = (K.sentiti ??= {}); for (const id of o.gente) { const l = (S[id] ??= []); for (const x of toccati) if (!l.includes(x)) l.push(x); if (l.length > 200) l.splice(0, l.length - 200) }
  // i culti girano: chi è con un seguace a volte entra (il credulone di più)
  for (const c of K.culti.slice(-20)) { const dentro = o.gente.filter(id => c.seguaci.includes(id)); if (dentro.length) for (const id of o.gente) if (!c.seguaci.includes(id) && vuole(id, 0.15 * (0.5 + (o.tr(id)?.credulo ?? 0.5)) * (0.5 + (o.tr(dentro[0])?.carisma ?? 0.5)), r, parole(c.dogma))) c.seguaci.push(id) }
  if (K.culti.length > 60) K.culti.splice(0, K.culti.length - 60)
  if (fuocoA) detto(SA, fuocoA.k, g, `Ne ho parlato con ${nome(B)}: ${fuocoA.perché.replace(/\.$/, '').toLowerCase()}.`)
  const f: Frammento = { g, luogo: o.luogo, chi: [...new Set(corte.map(b => b.chi))], mossa, righe: corte, nome: nome2, studia }
  K.frammenti.push(f); if (K.frammenti.length > 120) K.frammenti.shift()
  return f
}

// quanto ogni registro tende a un taglio: il pedante dice tutto, lo svagato il dettaglio, il cinico la fine, il profeta la domanda
const TAGLI: Record<Registro, Partial<Record<Taglio, number>>> = { serio: { nudo: 2, pieno: 1.5, persona: 1 }, pedante: { pieno: 3, persona: 1.5 }, svagato: { dettaglio: 3, nudo: 1 }, cinico: { fine: 3, dettaglio: 1 }, profeta: { domanda: 3, persona: 1.5, fine: 1 }, sfacciato: { dettaglio: 2, fine: 2, nudo: 1 } }
function scegliTaglio(K: Commedia, f: Fatto, R: Registro, r: () => number): Taglio {
  const ts = tagliLettura(f), w = ts.map(t => (0.5 + (TAGLI[R][t] ?? 0)) / (1 + 2 * K.usate.slice(-8).filter(u => u === 't:' + t).length))
  let x = r() * w.reduce((a, b) => a + b, 0), t = ts[0]
  for (let i = 0; i < ts.length; i++) if ((x -= w[i]) <= 0) { t = ts[i]; break }
  K.usate.push('t:' + t); return t
}

/** una regola creduta in due diventa un nome; il dogma è la regola. Se c'è già, chi c'era ci entra */
function fonda(K: Commedia, o: { tr: (id: string) => Tr | undefined }, R: Regola, chi: string, gente: string[], g: number, r: () => number): string | undefined {
  const key = `${R.k}=${R.v}`, gia = K.culti.find(c => c.regola === key)
  if (gia) { for (const id of gente) if (!gia.seguaci.includes(id)) gia.seguaci.push(id); return undefined }
  if (!vuole(chi, 0.35 + (o.tr(chi)?.carisma ?? 0.3) * 0.5, r)) return undefined
  const altre = K.culti.map(c => c.radice[0])
  const b = battezza(r, [R.v, R.k === 'parola' ? '' : R.k, ...altre.slice(-1)].filter(Boolean))
  if (K.culti.some(c => c.nome === b.nome)) return undefined
  K.culti.push({ regola: key, nome: b.nome, tipo: b.tipo, radice: [R.v], dogma: diceRegola(R, false), fondatore: chi, seguaci: [...new Set(gente)], nato: g })
  return b.nome
}
export const leggi = (f: Frammento, nome: (id: string) => string) => f.righe.map(b => `${nome(b.chi)}: ${b.testo}`).join(' — ')
/** le parole vive della città per chi lavora: le radici dei culti che contano (più seguaci, il suo prima) */
export function paroleVive(K: Commedia | undefined, chi?: string): string[] {
  if (!K) return []
  const cs = K.culti.slice().sort((a, b) => (b.seguaci.length + (chi && b.seguaci.includes(chi) ? 5 : 0)) - (a.seguaci.length + (chi && a.seguaci.includes(chi) ? 5 : 0))).slice(0, 4)
  return [...new Set(cs.flatMap(c => c.radice))].filter(w => w.length > 2)
}
export function cultoDi(K: Commedia | undefined, chi: string): Culto | undefined { return K?.culti.filter(c => c.seguaci.includes(chi)).sort((a, b) => b.seguaci.length - a.seguaci.length)[0] }
