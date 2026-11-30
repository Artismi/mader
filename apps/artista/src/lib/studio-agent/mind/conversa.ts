// Le conversazioni: quando due, tre o quattro abitanti si trovano nello stesso posto alla stessa ora, a volte parlano
// davvero tra loro. Una conversazione ha un tema (preso da quello che hanno in comune: un argomento che sta a cuore a
// uno dei due, una tavola che hanno visto, una parola della rete con le sue vicine, una notizia di fuori, un gesto fatto
// oggi in città), dei turni (chi apre, chi risponde, chi rilancia, chi chiude) e un esito (un accordo, una domanda che
// resta aperta, una proposta, un legame nuovo tra due parole, un litigio). Ogni turno nasce da chi parla: il suo
// carattere decide il modo (d'accordo, contro, ironico, malinconico, visionario), i suoi saperi decidono da che parte
// guarda la cosa, la sua storia gli dà i ricordi da tirare fuori. Niente è scritto per forza: i pezzi si combinano.
// Puro: niente DOM, niente rete.

import type { Abitante, Citta } from './citta'
import type { Territorio } from './territorio'

export type Turno = { chi: string; a?: string; atto: string; testo: string }
export type Conversazione = { g: number; h: number; luogo: string; chi: string[]; tema: string; parole: string[]; turni: Turno[]; esito: string }

type Ab = Abitante & { carattere: Abitante['carattere'] }
type Lente = { sguardo: string[]; misura: string[]; chiede: string[] }
// i saperi come lenti: da che parte si guarda una cosa
const LENTI: Record<string, Lente> = {
  grafica: { sguardo: ['il contrasto', 'come sta il testo sul fondo', 'il margine', 'la gerarchia delle cose'], misura: ['si legge da lontano', 'il bianco lavora', 'il carattere regge'], chiede: ['dove guardi per primo?', 'cosa leggi per secondo?'] },
  design: { sguardo: ['la struttura', 'come si usa', 'le proporzioni'], misura: ['ogni pezzo ha un motivo', 'niente è in più'], chiede: ['a cosa serve?', 'si poteva fare con meno?'] },
  pittura: { sguardo: ['il colore', 'la materia', 'la luce sulla superficie'], misura: ['il colore respira', 'la materia si sente'], chiede: ['che colore ha il silenzio lì dentro?'] },
  scrittura: { sguardo: ['le parole', 'il ritmo della frase', 'quello che non dice'], misura: ['la frase si regge da sola', 'una parola sola basta'], chiede: ['come lo diresti in una riga?'] },
  filosofia: { sguardo: ['il concetto', 'la domanda sotto', 'la contraddizione'], misura: ['tiene insieme due cose opposte', 'apre una domanda vera'], chiede: ['cosa vuol dire davvero?', 'e se fosse il contrario?'] },
  storia: { sguardo: ['da dove viene', 'chi l\'ha già fatto', 'il tempo'], misura: ['ha una memoria', 'non è solo di oggi'], chiede: ['chi l\'ha fatto prima di noi?'] },
  politica: { sguardo: ['a chi serve', 'chi resta fuori', 'il potere'], misura: ['prende posizione', 'riguarda tutti'], chiede: ['per chi lo facciamo?'] },
  attivismo: { sguardo: ['cosa cambia', 'chi si muove', 'la rabbia giusta'], misura: ['spinge a fare', 'non resta sul muro'], chiede: ['e dopo, cosa facciamo?'] },
  editoria: { sguardo: ['la pagina', 'la sequenza', 'il lettore'], misura: ['si sfoglia bene', 'c\'è un inizio e una fine'], chiede: ['in che ordine lo leggi?'] },
  curatela: { sguardo: ['accanto a cosa sta', 'il percorso', 'quello che si toglie'], misura: ['dialoga con le altre', 'ha il suo posto'], chiede: ['accanto a quale la metteresti?'] },
  illuminotecnica: { sguardo: ['la luce', 'le ombre', 'il bagliore'], misura: ['la luce costruisce', 'l\'ombra ha un colore'], chiede: ['da dove viene la luce?'] },
  'musica e sound design': { sguardo: ['il ritmo', 'le pause', 'la ripetizione'], misura: ['ha un tempo', 'la pausa conta'], chiede: ['che ritmo ha?'] },
  generatori: { sguardo: ['la regola sotto', 'come cresce', 'l\'errore che la regola fa'], misura: ['la regola è semplice e il risultato no', 'si vede che è cresciuto'], chiede: ['qual è la regola?', 'cosa succede se la lasci crescere?'] },
  astronomia: { sguardo: ['la scala', 'le distanze', 'il vuoto'], misura: ['ti fa sentire la scala', 'il vuoto pesa'], chiede: ['quanto è grande, davvero?'] },
  'matematica e fisica': { sguardo: ['la simmetria', 'la proporzione', 'quello che si conserva'], misura: ['ha una simmetria rotta bene', 'i conti tornano'], chiede: ['cosa resta uguale se lo giri?'] },
  letteratura: { sguardo: ['la storia', 'il personaggio', 'il non detto'], misura: ['racconta senza spiegare', 'ha un personaggio'], chiede: ['chi parla, lì dentro?'] },
  "storia dell'arte": { sguardo: ['a chi somiglia', 'la scuola', 'quello che rompe'], misura: ['conosce i suoi padri e li tradisce', 'non è citazione'], chiede: ['di chi è figlia?'] },
  decorazione: { sguardo: ['il motivo', 'il bordo', 'la ripetizione'], misura: ['il motivo regge da vicino e da lontano'], chiede: ['dove si ferma il motivo?'] },
  controculture: { sguardo: ['quello che sporca', 'il fuori registro', 'la fotocopia'], misura: ['ha un\'urgenza', 'non chiede permesso'], chiede: ['chi la fermerebbe?'] },
}
const LENTE0: Lente = { sguardo: ['quello che si vede', 'come ti fa sentire'], misura: ['ti resta addosso'], chiede: ['a te cosa dice?'] }

const pick = <T>(r: () => number, l: T[]) => l[Math.floor(r() * l.length)]
const cap = (t: string) => (t ? t[0].toUpperCase() + t.slice(1) : t)
const nomeCorto = (a: Abitante) => a.nome.replace(/^(il|la|lo|l')\s*/i, '').split(' ')[0]
type Tono = 'ironico' | 'malinconico' | 'visionario' | 'trascinatore' | 'prudente' | 'contrario' | 'testardo' | 'credulone'
const tono = (a: Ab, r: () => number): Tono => { const l = Object.entries(a.carattere) as [Tono, number][]; let s = 0; for (const [, v] of l) s += v; let x = r() * s; for (const [k, v] of l) { x -= v; if (x <= 0) return k } return 'prudente' }
const lenteDi = (saperi: Record<string, number> | undefined, r: () => number): [string, Lente] => {
  const ks = Object.entries(saperi ?? {}).filter(([k]) => LENTI[k]).sort((a, b) => b[1] - a[1]).slice(0, 3)
  if (!ks.length) return ['', LENTE0]; const k = pick(r, ks)[0]; return [k, LENTI[k]] }

// il modo di dire una cosa, secondo il tono (una cornice attorno al contenuto)
// un ricordo vero, raccontato: prima quelli che toccano la parola, poi gesti e progetti; mai i ricordi vaghi
function ricordo(d: { testo: string; tag: string }[], w: string, r: () => number, g = 'o') {
  const buoni = d.slice(-30).filter(x => x.tag !== 'opera' && x.tag !== 'conversazione' && x.testo.length > 12)
  if (!buoni.length) return null
  const vicini = buoni.filter(x => x.testo.toLowerCase().includes(w.slice(0, 5)))
  const m = pick(r, vicini.length ? vicini : buoni).testo.replace(/\.$/, '')
  const t = m.startsWith("ce l'ho fatta: ") ? `quando ho chiuso «${m.slice(15)}»` : `quando ${m[0].toLowerCase()}${m.slice(1)}`
  return pick(r, [`mi ricorda ${t}.`, `l'ultima volta che ci ho pensato è stato ${t}.`, `io ci sono arrivat${g} ${t}.`])
}
// un gesto raccontato da un altro: dalla prima alla terza persona, accorciato a una frase che si legge
function terza(t: string) {
  let x = t.replace(/\.$/, '').replace(/^Ho /, 'ha ').replace(/^Abbiamo /, 'hanno ').replace(/, pensando a «[^»]+»/, '').replace(/, passato col filtro [^,]+/, '')
  if (x.length > 90) x = x.slice(0, x.lastIndexOf(' ', 88)) + '…'
  return x[0].toLowerCase() + x.slice(1)
}
const MODI: Record<Tono, ((x: string) => string)[]> = {
  ironico: [x => `${cap(x)}, e lo dico con tutto il rispetto che non merita.`, x => `Sarò cattivo: ${x}.`, x => `${cap(x)}. Poi magari mi sbaglio, capita una volta al giorno.`],
  malinconico: [x => `${cap(x)}… come certe cose che si capiscono solo dopo.`, x => `Mi viene da pensare che ${x}.`, x => `${cap(x)}, e un po' mi dispiace.`],
  visionario: [x => `Immagina: ${x}. E poi immagina il doppio.`, x => `${cap(x)}: è l'inizio di qualcosa di più grande.`, x => `Io ci vedo questo: ${x}.`],
  trascinatore: [x => `Dai, ${x}! Facciamolo vedere a tutti.`, x => `${cap(x)}, e domani lo diciamo in piazza.`],
  prudente: [x => `Forse ${x}, ma andrei piano.`, x => `Direi che ${x}, però guardiamolo meglio.`],
  contrario: [x => `Io invece penso che ${x}.`, x => `Proprio no: ${x}.`],
  testardo: [x => `L'ho sempre detto: ${x}.`, x => `${cap(x)}. E non cambio idea.`],
  credulone: [x => `Ah, davvero? Allora ${x}!`, x => `Se lo dici tu, ${x}.`],
}
const modo = (a: Ab, r: () => number, x: string) => pick(r, MODI[tono(a, r)])(x)

export function conversa(o: {
  gente: Ab[]; luogo: { id: string; nome: string }; h: number; giorno: number; r: () => number
  argomenti: (id: string) => Record<string, number>; saperi: (id: string) => Record<string, number>; ricordi: (id: string) => { testo: string; tag: string }[]
  rel: (a: string, b: string) => { aff: number; stima: number }
  vicine: (w: string) => string[]; tavole: string[]; fuori: { t: string; s: string }[]; gesti: { chi: string; testo: string }[]; detti?: Record<string, number>
  tavoleCon?: (w: string) => string[]; progetti?: (id: string) => { label: string; stato: string }[]; nome?: (id: string) => string
}): Conversazione | null {
  const { r } = o, gente = o.gente.filter((x, i, l) => l.findIndex(y => y.id === x.id) === i); if (gente.length < 2) return null
  const o_ = (a: Abitante) => ((a as Abitante & { fem?: boolean }).fem ? 'a' : 'o')
  const [A, B] = gente, aA = o.argomenti(A.id), aB = o.argomenti(B.id)
  // il tema: quello che li unisce, o quello che a uno sta a cuore (e l'altro deve sentire)
  const comuni = Object.keys(aA).filter(w => aB[w] !== undefined).sort((x, y) => (aA[y] + aB[y]) - (aA[x] + aB[x]))
  const suoi = Object.entries(aA).sort((x, y) => y[1] - x[1]).map(x => x[0])
  const fonti: [string, () => { tema: string; w: string; apre: string } | null][] = [
    ['comune', () => comuni[0] ? { tema: comuni[0], w: comuni[0], apre: pick(r, [`Ci pensi ancora a «${comuni[0]}»?`, `Torno su «${comuni[0]}», che non mi lascia.`, `Su «${comuni[0]}» non abbiamo finito.`]) } : null],
    ['suo', () => suoi[0] ? { tema: suoi[0], w: suoi[0], apre: pick(r, [`Ho in testa «${suoi[0]}» da giorni.`, `Ti devo dire una cosa su «${suoi[0]}».`, `Oggi ho letto di «${suoi[0]}» e non mi torna.`]) } : null],
    ['tavola', () => { const t = o.tavole.length ? pick(r, o.tavole) : null; if (!t) return null; const w = t.toLowerCase().split(/[^a-zàèéìòù]+/).filter(x => x.length > 4).sort((a, b) => b.length - a.length)[0] ?? t; return { tema: `la tavola «${t}»`, w, apre: pick(r, [`Hai visto la tavola «${t}»?`, `Sono passat${o_(A)} davanti a «${t}». Ci penso ancora.`, `«${t}»: secondo te funziona?`]) } }],
    ['fuori', () => { const f = o.fuori.length ? pick(r, o.fuori) : null; if (!f) return null; const w = f.t.toLowerCase().split(/\s+/).find(x => x.length > 5) ?? f.t; return { tema: `«${f.t}»`, w, apre: `Hai letto su ${f.s}? «${f.t}».` } }],
    ['gesto', () => { const gg = o.gesti.filter(x => !gente.some(y => y.id === x.chi)), g = gg.length ? pick(r, gg) : null; if (!g) return null; const chi = o.nome?.(g.chi) ?? g.chi.replace(/^c\d+-/, ''), fr = terza(g.testo), w = (g.testo.match(/«([^»]+)»/)?.[1] ?? 'gesto').split(' ')[0]
      return { tema: `quello che ha fatto ${chi}`, w, apre: pick(r, [`Hai visto ${chi} oggi? ${cap(fr)}.`, `Oggi ${chi} ${fr}. Che ne pensi?`, `Sono passat${o_(A)} da dove ${chi} ${fr}.`]) } }],
  ]
  const ordine = fonti.slice().sort(() => r() - 0.5).sort((x, y) => (y[0] === 'comune' ? 1 : 0) - (x[0] === 'comune' ? 1 : 0))
  const detti = o.detti ?? {}
  let T0: { tema: string; w: string; apre: string } | null = null
  for (const [, f] of ordine) { const t = f(); if (!t) continue; if (r() < 1 - 1 / (1 + (detti[t.w] ?? 0) * 0.8)) continue; T0 = t; break }
  if (!T0) return null
  detti[T0.w] = (detti[T0.w] ?? 0) + 1
  const parole = new Set<string>([T0.w]), turni: Turno[] = [], vic = o.vicine(T0.w)
  turni.push({ chi: A.id, a: B.id, atto: 'apre', testo: T0.apre })
  // i turni: ognuno risponde all'ultimo, dalla sua lente e col suo carattere
  const giri = 2 + Math.floor(r() * 3) + (gente.length > 2 ? 1 : 0)
  let accordo = 0, ultimo = A
  for (let k = 0; k < giri; k++) {
    const altri = gente.filter(x => x.id !== ultimo.id), X = k === 0 ? B : pick(r, altri)
    const [sap, L] = lenteDi(o.saperi(X.id), r), re = o.rel(X.id, ultimo.id), t = tono(X, r)
    const contro = t === 'contrario' || (t === 'testardo' && r() < 0.5) || re.aff < -0.2, mossa = r()
    let testo: string, atto: string
    if (k === giri - 1) { // la chiusura
      if (accordo >= 1 && r() < 0.5) { atto = 'propone'; testo = pick(r, [`Allora facciamolo: ${pick(r, ['una tavola sola su', 'un muro su', 'una sera in piazza su', 'un orto per'])} «${T0.w}».`, `Proposta: domani in bottega, tutti e due, su «${T0.w}».`, `Lo porto all'assemblea: «${T0.w}» si merita un posto in città.`]) }
      else if (accordo < 0 && r() < 0.6) { atto = 'resta'; testo = pick(r, [`Non la pensiamo uguale, e va bene così. Resta una domanda: ${pick(r, L.chiede)}`, `Su «${T0.w}» non ci troviamo. Ne riparliamo quando uno dei due avrà torto.`]) }
      else if (vic.length) { atto = 'lega'; const v2 = pick(r, vic); parole.add(v2); testo = pick(r, [`Sai cosa? «${T0.w}» e «${v2}» sono la stessa domanda vista da due lati.`, `Allora «${T0.w}» sta accanto a «${v2}». Me lo segno.`]) }
      else { atto = 'chiude'; testo = modo(X, r, `di «${T0.w}» si capisce di più guardando ${pick(r, L.sguardo)}`) }
    } else if (mossa < 0.22 && ricordo(o.ricordi(X.id), T0.w, r, o_(X))) { atto = 'ricorda'; testo = cap(ricordo(o.ricordi(X.id), T0.w, r, o_(X))!); if (!contro) accordo += 0.5 }
    else if (mossa < 0.34) { atto = 'chiede'; testo = cap(pick(r, L.chiede)) }
    else if (mossa < 0.48 && (o.tavoleCon?.(T0.w) ?? []).filter(t => !T0!.tema.includes(t)).length) { const t = pick(r, o.tavoleCon!(T0.w).filter(t => !T0!.tema.includes(t))); atto = contro ? 'contro' : 'cita'; accordo += contro ? -1 : 0.5
      testo = contro ? pick(r, [`C'è un'altra tavola, «${t}», che dice il contrario. E mi convince di più.`, `Allora spiegami «${t}», che è la stessa parola e va da tutt'altra parte.`]) : pick(r, [`Mettila accanto a «${t}»: si parlano.`, `È la stessa cosa che dice «${t}», ma più piano.`, `Ti ricordi «${t}»? Viene da lì.`]) }
    else if (mossa < 0.56 && (o.progetti?.(X.id) ?? []).some(p => p.stato !== 'fatto')) { const pr = pick(r, o.progetti!(X.id).filter(p => p.stato !== 'fatto')); atto = 'porta'; accordo += 0.5
      testo = pick(r, [`Questa me la porto nel mio progetto, «${pr.label}».`, `Sto lavorando a «${pr.label}»: «${T0.w}» ci entra, adesso lo so.`, `Per «${pr.label}» mi manca proprio questo.`]) }
    else if (contro) { atto = 'contro'; accordo -= 1; testo = modo(X, r, pick(r, [`${pick(r, L.sguardo)} lì non regge`, `è più rumore che senso`, `«${T0.w}» è una parola grande per una cosa piccola`, `stiamo guardando la cosa sbagliata: conta ${pick(r, L.sguardo)}`])) }
    else if (vic.length && mossa < 0.65) { atto = 'allarga'; const v2 = pick(r, vic); parole.add(v2); accordo += 0.5; testo = modo(X, r, `dietro «${T0.w}» c'è «${v2}»${sap ? `, almeno per chi fa ${sap}` : ''}`) }
    else { atto = 'aggiunge'; accordo += 1; const m = pick(r, L.misura); testo = sap && r() < 0.6 ? `${pick(r, ['Da', 'Io che faccio', 'Guardandola da'])} ${sap}: «${T0.w}» regge se ${m}.` : modo(X, r, `con «${T0.w}» ${m}`) }
    turni.push({ chi: X.id, a: ultimo.id, atto, testo }); ultimo = X
  }
  const fine = turni[turni.length - 1].atto
  const esito = fine === 'propone' ? 'una proposta' : fine === 'resta' ? 'una domanda aperta' : fine === 'lega' ? `un legame: ${[...parole].map(w => '«' + w + '»').join(' e ')}` : accordo < -1 ? 'un disaccordo' : 'un accordo'
  return { g: o.giorno, h: o.h, luogo: o.luogo.id, chi: gente.map(x => x.id), tema: T0.tema, parole: [...parole], turni, esito }
}

/** gli effetti di una conversazione sulle persone: gli argomenti girano, le parole legate si avvicinano, la stima si muove */
export function dopo(c: Conversazione, arg: (id: string) => Record<string, number>, rel: (a: string, b: string) => { aff: number; stima: number }) {
  const dAcc = c.esito === 'un disaccordo' ? -0.06 : 0.05
  for (const a of c.chi) { const A = arg(a); for (const w of c.parole) A[w] = Math.min(3, (A[w] ?? 0) + 0.2); for (const b of c.chi) if (a !== b) { const R = rel(a, b); R.aff = Math.max(-1, Math.min(1, R.aff + dAcc)); R.stima = Math.max(-1, Math.min(1, R.stima + (c.turni.some(t => t.chi === b && (t.atto === 'aggiunge' || t.atto === 'allarga')) ? 0.03 : 0))) } }
}
export const nomeBreve = nomeCorto
export type { Citta, Territorio }
