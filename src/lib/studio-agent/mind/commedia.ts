// ── la commedia della città ──
// La struttura viene da Porto Vecchio (matti, frammenti, mazzo, voci, contesto vero, regia della commedia): fa ridere
// la serietà totale davanti all'assurdo, il potere sfottuto di lato, il frammento sentito a metà che chiude un attimo
// prima della battuta, la fissazione di ognuno, mai la battuta spiegata. Qui non ci sono battute scritte: le mosse
// comiche lavorano su quello che gli abitanti credono davvero (le proposizioni delle loro menti), sulle notizie di fuori
// e sul potere che li riguarda (il Contatore dei like, la Redazione, chi decide cosa esce). Dai frammenti nascono nomi:
// movimenti, culti, ordini, scuole, concetti, con un dogma e dei seguaci; girano, convertono, si scindono, e tornano
// nel lavoro (le intenzioni ne prendono le parole). Niente IA. Puro: niente DOM.
import { manoGeni, type Corpo } from './cervello'
import { type Mente, type Prop, frase, np, daChiave } from './mente'

export type Registro = 'serio' | 'sfacciato' | 'profeta' | 'pedante' | 'svagato' | 'cinico'
export type Battuta = { chi: string; testo: string }
export type Frammento = { g: number; luogo: string; chi: string[]; mossa: string; righe: Battuta[]; nome?: string }
export type Culto = { nome: string; tipo: 'movimento' | 'culto' | 'ordine' | 'scuola' | 'partito' | 'concetto'; radice: string[]; dogma: string; fondatore: string; seguaci: string[]; nato: number; da?: string }
export type Commedia = { frammenti: Frammento[]; culti: Culto[]; usate: string[] }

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
const fissazione = (a?: Ab) => Object.entries(a?.argomenti ?? {}).sort((x, y) => y[1] - x[1])[0]?.[0]

// il potere che li riguarda: non un regime d'invenzione, quello vero di una città che pubblica
const POTERE = ['il Contatore', 'la Redazione', 'l\'algoritmo', 'chi decide cosa esce', 'il Curatore', 'la piattaforma', 'le metriche', 'il feed']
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

/** una credenza vera di chi parla (quella che sente di più), o la sua fissazione */
function credenza(M: Mente | undefined, r: () => number, su?: string): { p: Prop; w: number } | null {
  if (!M) return null
  const cr = Object.entries(M.cr).filter(([k]) => !su || k.includes(su)).sort((a, b) => Math.abs(b[1].w) * b[1].c - Math.abs(a[1].w) * a[1].c).slice(0, 6)
  if (!cr.length) return null
  const [k, c] = pick(r, cr); return { p: daChiave(k), w: c.w }
}

// ── le mosse: ognuna costruisce un frammento da materiale vero (credenze, notizie, fissazioni, il potere) ──
type Ctx = { r: () => number; A: string; B: string; C?: string; MA?: Mente; MB?: Mente; RA: Registro; RB: Registro; fixA?: string; fixB?: string; notizia?: string; nome: (id: string) => string }
const MOSSE: Record<string, (x: Ctx) => Battuta[] | null> = {
  // prendere alla lettera: uno dice quello che crede, l'altro chiede le cose pratiche
  letterale: x => { const c = credenza(x.MA, x.r); if (!c) return null; const o = np(c.p.o)
    return [{ chi: x.A, testo: Su(fine(frase(c.p, c.w, x.r))) }, { chi: x.B, testo: pick(x.r, [`E ${o} dove si compra?`, `${Su(o)} a che ora apre?`, `Quanto pesa, ${o}? Più o meno.`, `${Su(o)} si può lavare a sessanta?`]) }, { chi: x.A, testo: pick(x.r, ['Dipende dal giorno.', 'Non si compra. Si aspetta.', 'Chiedi in biblioteca. Al banco di sotto.', 'Con le mani fredde, sì.']) }] },
  // il potere di lato: si parla d'altro, e il potere passa accanto, sfottuto, mai nominato di petto
  di_lato: x => { const c = credenza(x.MA, x.r), P = pick(x.r, POTERE); if (!c) return null
    return [{ chi: x.A, testo: Su(fine(frase(c.p, c.w, x.r))) }, { chi: x.B, testo: pick(x.r, [`Parla piano. ${Su(P)} ascolta.`, `Dillo a ${P}. Lui ci mette un cuore.`, `Bello. Quanti like?`, `Questo ${P} non lo pubblica.`]) }, { chi: x.A, testo: pick(x.r, [`Allora lo penso e basta.`, `L'ho già pensato ieri. Ha fatto trenta visualizzazioni.`, `Per sicurezza lo penso al contrario.`, `${Su(P)} dorme, a quest'ora.`]) }] },
  // il pedante: corregge un dettaglio e lascia stare la sostanza
  pedante: x => { const c = credenza(x.MA, x.r); if (!c) return null
    return [{ chi: x.A, testo: Su(fine(frase(c.p, c.w, x.r))) }, { chi: x.B, testo: `${pick(x.r, ['Si dice', 'Veramente è', 'Con rispetto: è'])} ${np(c.p.s).replace(/^(il|lo|la|l')\s?/, m => ({ 'il ': 'lo ', 'lo ': 'il ', 'la ': 'la ', "l'": "l'" } as Record<string, string>)[m] ?? m)}, con ${pick(x.r, ['l\'accento sulla seconda', 'due erre', 'la maiuscola', 'meno enfasi'])}.` }, { chi: x.A, testo: pick(x.r, ['Ma è vero o no?', 'E il resto?', 'Ah. Allora rifaccio la tavola.']) }] },
  // la fissazione: qualunque cosa si dica, uno finisce lì
  fissazione: x => { if (!x.fixB) return null; const c = credenza(x.MA, x.r)
    return [{ chi: x.A, testo: c ? Su(fine(frase(c.p, c.w, x.r))) : `Oggi ho fatto ${pick(x.r, ['tre tavole', 'niente', 'una cosa con il retino'])}.` }, { chi: x.B, testo: `Come ${np(x.fixB)}.` }, { chi: x.A, testo: pick(x.r, [`Tutto è come ${np(x.fixB)}, per te.`, `No.`, `Ieri era come ${np(x.fixB)} anche il pranzo.`]) }, { chi: x.B, testo: pick(x.r, ['Il pranzo soprattutto.', 'E non ho finito.', 'Appunto.']) }] },
  // la definizione falsa, detta con serietà; l'altro ci si riconosce
  definizione: x => { const c = credenza(x.MA, x.r) ?? credenza(x.MB, x.r); if (!c) return null; const s = c.p.s, o = c.p.o
    return [{ chi: x.A, testo: `${Su(np(s))} è ${np(o)}${pick(x.r, [' con meno luce', ' senza le istruzioni', ' visto da dietro', ' quando nessuno guarda', ' a rate'])}.` }, { chi: x.B, testo: pick(x.r, [`Allora io faccio ${s} da anni.`, `E se uno è senza ${o}?`, `Scrivilo. No, non scriverlo.`]) }] },
  // la notizia di fuori commentata con serietà assurda
  notizia: x => { if (!x.notizia) return null; const n = x.notizia.split(/[.:;]/)[0].slice(0, 110)
    return [{ chi: x.A, testo: `Hai letto? «${n}».` }, { chi: x.B, testo: pick(x.r, ['Lo sapevo. Non so cosa, ma lo sapevo.', `Facciamoci una tavola. Così poi non è successo.`, `E noi cosa c'entriamo?`, `Chi l'ha deciso?`]) }, { chi: x.A, testo: pick(x.r, [`${Su(pick(x.r, POTERE))}.`, 'Nessuno. Per questo funziona.', 'Noi siamo la notizia di domani. In piccolo.']) }] },
}

/** chi fonda: dal frammento qualcuno conia un nome. Il dogma è una credenza vera del fondatore */
function fonda(x: Ctx, parole: string[], g: number): { righe: Battuta[]; culto: Culto } | null {
  parole = parole.filter(w => w && w.length > 2)
  if (!parole.length) return null
  const b = battezza(x.r, parole), c = credenza(x.MA, x.r, parole[0]) ?? credenza(x.MA, x.r)
  const dogma = c ? Su(fine(frase(c.p, c.w, x.r))) : `${Su(np(parole[0]))} prima di tutto.`
  return { righe: [{ chi: x.A, testo: pick(x.r, [`Facciamo ${b.tipo === 'concetto' ? 'un concetto' : 'una cosa'}. ${Su(b.nome)}.`, `Da oggi si chiama ${b.nome}.`, `Questo è ${b.nome}. L'ho appena fondato.`]) }, { chi: x.B, testo: pick(x.r, ['E chi c\'è dentro?', 'Si paga?', 'C\'è una divisa?', 'Cosa dice?']) }, { chi: x.A, testo: pick(x.r, [`Per ora io. ${dogma}`, `${dogma} Il resto lo decidiamo dopo.`, `Dice: ${dogma.toLowerCase()}`]) }], culto: { nome: b.nome, tipo: b.tipo, radice: parole.slice(0, 2), dogma, fondatore: x.A, seguaci: [x.A], nato: g } }
}

/** un frammento sentito a metà, o la nascita di un nome; i culti girano: chi ascolta a volte si converte, a volte si scinde */
export function commedia(K: Commedia, o: { gente: string[]; ab: (id: string) => Ab | undefined; mente: (id: string) => Mente | undefined; nome: (id: string) => string; luogo: string; g: number; r: () => number; notizie: string[]; parole: string[] }): Frammento | null {
  const { r } = o
  if (o.gente.length < 2) return null
  const [A, B, C] = o.gente
  const x: Ctx = { r, A, B, C, MA: o.mente(A), MB: o.mente(B), RA: registroDi(o.ab(A)?.corpo), RB: registroDi(o.ab(B)?.corpo), fixA: fissazione(o.ab(A)), fixB: fissazione(o.ab(B)), notizia: o.notizie.length ? pick(r, o.notizie) : undefined, nome: o.nome }
  // la mossa: dal registro di chi risponde (il pedante corregge, il cinico tira in ballo il potere, il profeta fonda...)
  const pesi: Record<string, number> = { letterale: 1 + (x.RB === 'svagato' ? 1.5 : 0) + (x.RB === 'serio' ? 1 : 0), di_lato: 1 + (x.RB === 'cinico' ? 2 : 0) + (x.RB === 'sfacciato' ? 1 : 0), pedante: 0.6 + (x.RB === 'pedante' ? 2.5 : 0), fissazione: 0.8 + (x.fixB ? 1 : 0), definizione: 0.8 + (x.RA === 'profeta' ? 1.5 : 0), notizia: x.notizia ? 1.2 : 0, fonda: 0.5 + (x.RA === 'profeta' ? 1.5 : 0) + (x.RA === 'sfacciato' ? 0.6 : 0) }
  // il mazzo: le mosse usate da poco pesano meno (Porto Vecchio: non tornano finché non le hai sentite tutte)
  for (const k of Object.keys(pesi)) pesi[k] /= 1 + K.usate.slice(-8).filter(u => u === k).length
  let t = r() * Object.values(pesi).reduce((a, b) => a + b, 0), mossa = 'letterale'
  for (const [k, w] of Object.entries(pesi)) if ((t -= w) <= 0) { mossa = k; break }
  let righe: Battuta[] | null = null, nome: string | undefined
  if (mossa === 'fonda') { const f = fonda(x, [...new Set([x.fixA, ...o.parole].filter(Boolean) as string[])].slice(0, 3), o.g); if (f && !K.culti.some(c => c.nome === f.culto.nome)) { righe = f.righe; K.culti.push(f.culto); nome = f.culto.nome } }
  else righe = MOSSE[mossa](x)
  if (!righe) { righe = MOSSE.letterale(x); mossa = 'letterale' }
  if (!righe) return null
  // il frammento chiude un attimo prima della battuta finale (a volte), e una riga già detta non si ridice
  if (righe.length > 2 && r() < 0.35) righe = righe.slice(0, -1)
  if (righe.some(b => K.frammenti.slice(-40).some(f => f.righe.some(y => y.testo === b.testo))) && r() < 0.7) return null
  K.usate.push(mossa); if (K.usate.length > 30) K.usate.shift()
  // i culti girano: chi ascolta il fondatore o un seguace a volte entra; chi è dentro e non crede al dogma a volte se ne va e fonda una variante
  for (const c of K.culti.slice(-20)) {
    const dentro = o.gente.filter(id => c.seguaci.includes(id)), fuori = o.gente.filter(id => !c.seguaci.includes(id))
    if (dentro.length && fuori.length && r() < 0.25) { const n = pick(r, fuori); c.seguaci.push(n) }
    if (dentro.length && c.seguaci.length >= 4 && r() < 0.06) { const ribelle = pick(r, dentro); c.seguaci = c.seguaci.filter(s => s !== ribelle); const nuovo: Culto = { ...c, nome: `${pick(r, ['il Neo', 'il Vero', 'l\'Altro', 'il Post'])}-${c.nome.replace(/^(il |la |l'|lo )/, '')}`, fondatore: ribelle, seguaci: [ribelle], nato: o.g, da: c.nome }; if (!K.culti.some(y => y.nome === nuovo.nome)) K.culti.push(nuovo) }
  }
  if (K.culti.length > 60) K.culti.splice(0, K.culti.length - 60)
  const f: Frammento = { g: o.g, luogo: o.luogo, chi: [...new Set(righe.map(b => b.chi))], mossa, righe, nome }
  K.frammenti.push(f); if (K.frammenti.length > 120) K.frammenti.shift()
  return f
}
export const leggi = (f: Frammento, nome: (id: string) => string) => f.righe.map(b => `${nome(b.chi)}: ${b.testo}`).join(' — ')
/** le parole vive della città per chi lavora: i nomi e le radici dei culti che contano (più seguaci, più recenti) */
export function paroleVive(K: Commedia | undefined, chi?: string): string[] {
  if (!K) return []
  const cs = K.culti.slice().sort((a, b) => (b.seguaci.length + (chi && b.seguaci.includes(chi) ? 5 : 0)) - (a.seguaci.length + (chi && a.seguaci.includes(chi) ? 5 : 0))).slice(0, 4)
  return [...new Set(cs.flatMap(c => c.radice))]
}
export function cultoDi(K: Commedia | undefined, chi: string): Culto | undefined { return K?.culti.filter(c => c.seguaci.includes(chi)).sort((a, b) => b.seguaci.length - a.seguaci.length)[0] }
