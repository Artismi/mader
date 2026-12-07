// Il proposito di un post: perché esce, cosa vuole fare a chi lo guarda. Copibolo lo prende dal manuale «Strumenti
// disobbedienti» (la residenza di Andrea: otto giorni, otto domande, un mezzo per giorno). Ogni capitolo del manuale è
// un modo di stare al mondo con l'arte: dare uno strumento, smontare un'opera, disegnare la mappa del potere, aprire le
// scatole che ci portiamo dentro, rischiare un gesto, fare un'inchiesta lampo, decidere insieme, restituire. Il
// proposito si sceglie da quello di cui si parla (le parole del post contro le chiavi di ogni capitolo), da quello che
// ha funzionato davvero (quanto sono stati visti i post con quel proposito) e da quello che non si è fatto da un po'.
// Dal proposito vengono la domanda (sulla seconda tavola e in didascalia), il gesto del post e la chiamata finale a chi
// guarda. Niente è fisso: le domande e le chiamate sono forme da riempire con l'argomento, e i pesi cambiano coi risultati.
// Puro.

import type { AgentState } from '../core/types'

type Mezzo = { id: string; nome: string; gesto: string[]; chiamata: string[]; chiede?: string[] }
type Capitolo = { id: string; titolo: string; domanda: string; chiavi: string[]; chiede: string[]; mezzi: Mezzo[] }

// dal manuale: la domanda di ogni giorno è sua; le chiavi e le forme sono un modo di leggerla
export const CAPITOLI: Capitolo[] = [
  { id: 'arrivo', titolo: 'Strumenti e scatole', domanda: 'cosa sai fare che potrebbe servire a una lotta, e quale regola ti porti dentro senza averla scelta?',
    chiavi: ['strument', 'mestier', 'tecnic', 'attrezz', 'sapere', 'mano', 'mani', 'arnes', 'lavor', 'regol', 'scatol', 'convivial'],
    chiede: ['cosa sai fare con {x} che potrebbe servire a una lotta?', 'quando {x} diventa uno strumento che chiunque può prendere in mano?', 'quale regola su {x} ti porti dentro senza averla scelta?'],
    mezzi: [{ id: 'inventario', nome: 'un inventario', chiede: ['cosa sai fare con {x} che potrebbe servire a una lotta?', 'quando {x} diventa uno strumento che chiunque può prendere in mano?'], gesto: ['metto in fila gli strumenti che {x} mi ha dato', 'faccio l\'inventario di quello che {x} sa fare'], chiamata: ['Scrivi qui sotto il tuo strumento: una cosa che sai fare e che potrebbe servire.', 'Lascia il tuo attrezzo nei commenti: lo aggiungo all\'inventario.'] },
      { id: 'scatola', nome: 'una scatola', chiede: ['quale regola su {x} ti porti dentro senza averla scelta?', 'chi ti ha insegnato come si fa {x}, e perché proprio così?'], gesto: ['costruisco la scatola di {x}: la regola che nessuno ha scelto', 'apro la regola che sta sotto {x}'], chiamata: ['Qual è la tua scatola? Una regola che non hai scelto, in una riga.', 'Scrivi la regola su {x} che ti porti dentro, e la smontiamo insieme.'] }] },
  { id: 'smontare', titolo: 'L\'arte politica e la fuffa', domanda: 'quando l\'arte politica è lotta, e quando è soltanto decorazione del dissenso?',
    chiavi: ['arte', 'oper', 'mercat', 'galler', 'museo', 'decoraz', 'merce', 'valor', 'impegn', 'artist', 'collez', 'fuffa', 'street', 'immagin', 'bellezz'],
    chiede: ['«{x}» è lotta o decorazione del dissenso?', 'chi ci guadagna quando {x} diventa merce?', 'se la galleria si prende anche {x}, cosa resta fuori?'],
    mezzi: [{ id: 'processo', nome: 'un processo all\'opera', gesto: ['metto {x} sotto processo: accusa, difesa, sentenza', 'porto {x} in tribunale e la faccio difendere'], chiamata: ['Tu che sentenza dai? Colpevole o assolta, e perché.', 'Fai l\'avvocato: difendi {x} in tre righe, o accusala.'] }] },
  { id: 'fuori', titolo: 'Il potere fuori', domanda: 'chi sono «loro», che interessi seguono, e dove sono le crepe del loro potere?',
    chiavi: ['potere', 'govern', 'banc', 'stato', 'legge', 'propriet', 'capital', 'comand', 'interess', 'soldi', 'denar', 'polit', 'citt', 'confin', 'padron', 'impres'],
    chiede: ['chi comanda su {x}, e per cosa?', 'dove sono le crepe nel potere che decide {x}?', 'chi ci guadagna da {x} così com\'è?'],
    mezzi: [{ id: 'mappa', nome: 'una mappa del potere', gesto: ['disegno chi decide su {x}, e i fili che li legano', 'metto in mappa {x}: chi comanda, chi paga, chi resta fuori'], chiamata: ['Disegna la tua mappa: chi decide su {x} dove vivi?', 'Aggiungi un nome alla mappa: chi manca?'] }] },
  { id: 'dentro', titolo: 'Il potere dentro', domanda: 'quali regole ci siamo installati da soli, e cosa usiamo per non sentirle?',
    chiavi: ['abitud', 'omolog', 'individu', 'anestes', 'consum', 'servit', 'paura', 'schermo', 'telefon', 'sonno', 'noia', 'desider', 'obbed', 'silenz', 'solitud'],
    chiede: ['quale regola su {x} ci siamo installati da soli?', 'cosa usiamo per non sentire {x}?', 'a chi obbediamo quando facciamo {x} senza pensarci?'],
    mezzi: [{ id: 'scatole', nome: 'una scatola aperta', gesto: ['apro la scatola di {x} e guardo cosa c\'è dentro', 'tolgo a {x} l\'anestesia'], chiamata: ['Cosa usi tu per non sentirla? Rispondi solo se è vero.', 'Apri la tua scatola qui sotto: una regola che obbedisci da sola.'] }] },
  { id: 'corpo', titolo: 'Il corpo e il gesto', domanda: 'cosa succede all\'arte quando rischia davvero, e quando un gesto artistico diventa un gesto eroico?',
    chiavi: ['corpo', 'gesto', 'rischi', 'perform', 'ridicol', 'risat', 'eroe', 'eroic', 'festa', 'clown', 'danza', 'voce', 'piazza', 'strada', 'gioc'],
    chiede: ['cosa rischia chi fa {x}?', 'e se {x} si facesse ridendo?', 'quando {x} smette di essere un gesto e diventa un\'impresa?'],
    mezzi: [{ id: 'risata', nome: 'un laboratorio della risata', chiede: ['e se {x} si facesse ridendo?', 'cosa diventa {x} se lo prendi in giro sul serio?'], gesto: ['prendo {x} sul serio fino a farlo ridere', 'faccio di {x} una frivolezza tattica'], chiamata: ['Fai un gesto piccolo e ridicolo su {x}, domani, e mandamelo.', 'Raccontami il gesto più stupido e più vero che hai fatto per qualcosa.'] },
      { id: 'microgesto', nome: 'un micro-gesto', chiede: ['cosa rischia chi fa {x}?', 'quando {x} smette di essere un gesto e diventa un\'impresa?'], gesto: ['propongo un gesto minimo su {x}, da fare per strada', 'lascio {x} in un posto dove non dovrebbe stare'], chiamata: ['Rifallo dove abiti e fotografalo.', 'Lascia {x} da qualche parte, oggi. Poi dimmi dove.'] }] },
  { id: 'mezzi', titolo: 'Le lotte e i mezzi', domanda: 'fin dove ci si spinge, e con quali mezzi?',
    chiavi: ['lotta', 'violenz', 'sabotag', 'inchiest', 'sciopero', 'conflitt', 'mezz', 'denunc', 'resisten', 'protest', 'blocc', 'diritt', 'lavorat', 'fabbric'],
    chiede: ['fin dove ci si spinge per {x}, e con quali mezzi?', 'cosa scopri se fai un\'inchiesta su {x} nel tuo quartiere?', 'chi paga il prezzo di {x}?'],
    mezzi: [{ id: 'inchiesta', nome: 'un\'inchiesta lampo', gesto: ['faccio un\'inchiesta lampo su {x}: tre domande, tre persone', 'vado a vedere chi vive {x} e cosa dice'], chiamata: ['Fai la tua inchiesta: chiedi {x} a tre persone e scrivi qui cosa rispondono.', 'Porta un dato: cosa sai di {x} che gli altri non sanno?'] }] },
  { id: 'trasformare', titolo: 'Trasformare', domanda: 'come si passa da un gesto a un cambiamento, e come si decide insieme cosa fare?',
    chiavi: ['cambi', 'decid', 'assemble', 'insieme', 'comun', 'cooperat', 'consens', 'progett', 'futur', 'trasform', 'scelt', 'voto', 'quartier', 'vicin'],
    chiede: ['come si passa da {x} a un cambiamento?', 'se dovessimo decidere insieme su {x}, da dove cominceremmo?', 'chi decide su {x}, e come si decide insieme?'],
    mezzi: [{ id: 'decidere', nome: 'una decisione da prendere insieme', gesto: ['metto {x} all\'ordine del giorno', 'chiedo alla città di decidere su {x}'], chiamata: ['Tu cosa proponi? La proposta con più risposte diventa la prossima tavola.', 'Vota nei commenti: cosa facciamo di {x}?'] }] },
  { id: 'restituire', titolo: 'Restituire', domanda: 'cosa succede il giorno dopo una rivoluzione? Chi riempie il vuoto lasciato dal potere che cade?',
    chiavi: ['rivoluz', 'vuoto', 'autogov', 'dopo', 'restitu', 'stamp', 'volantin', 'fotocop', 'firm', 'manifest', 'memori', 'archiv', 'ricord', 'fine'],
    chiede: ['cosa succede il giorno dopo {x}?', 'chi riempie il vuoto lasciato da {x}?', 'a chi restituiamo {x}?'],
    mezzi: [{ id: 'volantino', nome: 'un volantino', gesto: ['stampo {x} perché qualcuno lo attacchi', 'faccio di {x} una cosa da fotocopiare e strappare'], chiamata: ['Salvalo, stampalo, attaccalo dove serve.', 'Copialo, rifallo, firmalo col tuo nome.'] }] },
]

export type Proposito = { cap: string; mezzo: string; nome: string; domanda: string; gesto: string; chiamata: string; perche: string }
type Storia = { ep?: string; cap: string; mezzo: string; giorno: number }
const reg = (st: AgentState) => ((st as AgentState & { propositi?: { storia: Storia[] } }).propositi ??= { storia: [] })

const fill = (t: string, x: string) => t.replace(/\{x\}/g, x)
const pick = <T>(r: () => number, l: T[]) => l[Math.floor(r() * l.length)]

/** quanto ha funzionato ogni proposito: la portata media (in log) dei post usciti con quello, contro la media di tutti */
function resa(st: AgentState) {
  const S = reg(st).storia, P = ((st as AgentState & { agenda?: { pubblicati?: { ep?: string; portata?: number }[] } }).agenda?.pubblicati ?? []).filter(p => p.portata !== undefined)
  const byEp = new Map(P.map(p => [p.ep, Math.log1p(p.portata!)])), tutti = [...byEp.values()], media = tutti.length ? tutti.reduce((a, b) => a + b, 0) / tutti.length : 0
  const out: Record<string, { n: number; d: number }> = {}
  for (const s of S) { const v = s.ep ? byEp.get(s.ep) : undefined; if (v === undefined) continue; for (const k of [s.cap, s.cap + '/' + s.mezzo]) { const o = (out[k] ??= { n: 0, d: 0 }); o.d = (o.d * o.n + (v - media)) / (o.n + 1); o.n++ } }
  return out
}

/** sceglie il proposito per le parole di cui parla il post */
export function scegliProposito(st: AgentState, r: () => number, parole: string[], argomento: string): Proposito {
  const R = resa(st), recenti = reg(st).storia.slice(-4).map(s => s.cap)
  const ps = parole.map(w => w.toLowerCase())
  const punti = CAPITOLI.map(c => {
    const tocca = ps.reduce((a, w) => a + (c.chiavi.some(k => w.startsWith(k) || (w.length > 5 && k.startsWith(w.slice(0, 5)))) ? (w === argomento.toLowerCase() ? 2 : 1) : 0), 0)
    const ri = R[c.id], esp = ri ? ri.d * Math.min(1, ri.n / 4) : 0 // quello che ha funzionato, pesato da quante prove ha
    const curiosita = ri ? 0.6 / Math.sqrt(ri.n + 1) : 0.6 // quello che non si è ancora provato abbastanza
    const v = 1 + tocca * 1.4 + esp * 1.5 + curiosita - recenti.filter(x => x === c.id).length * 1.2 - (recenti[recenti.length - 1] === c.id ? 2 : 0) + r() * 0.8
    return { c, v, tocca, esp }
  }).sort((a, b) => b.v - a.v)
  const { c, tocca, esp } = punti[0]
  const m = c.mezzi.length > 1 ? c.mezzi.map(m => ({ m, v: (R[c.id + '/' + m.id]?.d ?? 0) + r() })).sort((a, b) => b.v - a.v)[0].m : c.mezzi[0]
  const x = `«${argomento}»`
  const perche = tocca ? `le parole del post toccano il capitolo «${c.titolo}»` : esp > 0.1 ? `«${c.titolo}» è il proposito che finora ha raggiunto più persone` : `«${c.titolo}» non lo provavo da un po'`
  // una domanda che non ripeta la parola su cui si chiede («il potere che decide il potere»)
  const qs = (m.chiede ?? c.chiede).filter(t => !t.replace('{x}', '').toLowerCase().includes(argomento.toLowerCase().slice(0, 5)))
  return { cap: c.id, mezzo: m.id, nome: m.nome, domanda: cap(fill(pick(r, qs.length ? qs : m.chiede ?? c.chiede), x)), gesto: fill(pick(r, m.gesto), x), chiamata: fill(pick(r, m.chiamata), x), perche }
}
const cap = (t: string) => t[0].toUpperCase() + t.slice(1)

/** quando il post esce: si ricorda con che proposito, per sapere poi se ha funzionato */
export function segnaProposito(st: AgentState, p: Proposito, ep: string, giorno: number) {
  const S = reg(st); S.storia = [...S.storia, { ep, cap: p.cap, mezzo: p.mezzo, giorno }].slice(-300)
}
export function quadroPropositi(st: AgentState) {
  const R = resa(st); return CAPITOLI.map(c => ({ id: c.id, titolo: c.titolo, n: R[c.id]?.n ?? 0, scarto: +(R[c.id]?.d ?? 0).toFixed(2) }))
}
