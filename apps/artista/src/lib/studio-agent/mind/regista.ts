// La regia del reel: prima di girare, chi cura guarda le tavole e decide COME raccontarle, nei dettagli.
//
// Quattro modi, ognuno con la sua grammatica:
//  - TAVOLE (hands/animata): le tavole restano intere e prendono vita al loro posto. Per le immagini da contemplare
//    (una galassia, un bagno di molecole, un fiocco di neve): poca costruzione, camera che si avvicina, luce sul buio;
//  - COREOGRAFO (hands/coreografo): le tavole si smontano in oggetti che entrano, vivono ed escono sui colpi. Per le
//    tavole fatte di molti strati e figure;
//  - MONTAGGIO (hands/montaggio): una grammatica di inquadrature (piena, dettaglio, mosaico, strisce, schermo diviso,
//    carta, parola) legata a cassa, rullante e charleston. Per le trame e le immagini ricche, che reggono il taglio;
//  - REGIA (hands/regia): la tavola come una carta che entra sul battere, si costruisce per ruoli, su un campo che si
//    muove a passi (righe, griglia, cerchi, trama, onde), con la sua frase sotto. Per le tavole su carta, con un testo.
// La scelta viene da tre cose, tutte dichiarate nel diario: di che cosa sono fatte le tavole (misurato dagli strati e
// dai generatori che le hanno fatte), il carattere di chi cura (i geni della sua mano), e la noia (i modi usati di
// recente pesano meno). Ogni modo poi riceve parametri scelti per una ragione, non a caso.
import type { AgentState } from '../core/types'
import type { Sheet, Layer } from '../hands/sheet'
import type { Animazione } from '../hands/animata'
import type { Partitura } from '../hands/coreografo'
import type { Genoma, Inq, Op } from '../hands/montaggio'
import type { OpzioniRaccolta } from '../hands/raccolta'
import type { Campo } from '../hands/regia'

export type ModoReel = 'tavole' | 'coreografo' | 'montaggio' | 'regia'
export const MODI_REEL: ModoReel[] = ['tavole', 'coreografo', 'montaggio', 'regia']

/** che cosa c'è in una tavola, misurato dai suoi strati */
export interface Profilo {
  immagine: number // quota dell'area occupata da immagini di stateyour o del cosmo (galassie, molecole, rocce, pianeti)
  trama: number // quota occupata da trame e pattern
  figure: number // quanti oggetti a sé (né fondo né trama né testo)
  strati: number // strati non di testo
  parole: number // parole scritte
  scuro: boolean
  famiglia: string // il generatore che domina
}

const TESTO = (l: Layer) => !!l.meta?.text || /testo|tipografia|etichette|firma|piastra/.test(l.kind)
const IMMAGINE = new Set(['cosmo', 'fotocosmo', 'universo', 'atomi', 'roccia', 'cristallo', 'camera', 'muffa', 'mondo', 'fondo'])
const TRAMA = new Set(['pattern', 'retino', 'ornato', 'caleido', 'flusso', 'sfasa', 'onde', 'ondine', 'punti', 'pannelli', 'orizzonte', 'mappa', 'trama', 'griglia', 'tessuto'])
const ATMO = new Set(['campo', 'colore', 'color', 'grana', 'duotono', 'luce', 'materia', 'inverso'])
const lum = (h: string) => { const m = /^#?([0-9a-f]{6})$/i.exec(h); if (!m) return 0.5; const n = parseInt(m[1], 16); return (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255 }

export function profilo(s: Sheet): Profilo {
  let imm = 0, tra = 0, tot = 0, figure = 0, strati = 0, parole = 0
  const peso: Record<string, number> = {}
  for (const l of s.layers) {
    if (TESTO(l)) { parole += String(l.meta?.text ?? '').split(/\s+/).filter(Boolean).length; continue }
    strati++
    const chi = l.genera?.tool ?? l.kind, a = Math.min(1.6, l.scale) ** 2 * l.alpha
    tot += a; if (!ATMO.has(chi) && !ATMO.has(l.kind)) peso[chi] = (peso[chi] ?? 0) + a // la famiglia la dice la materia, non il fondo
    if (IMMAGINE.has(chi) || IMMAGINE.has(l.kind)) imm += a
    else if (TRAMA.has(chi) || TRAMA.has(l.kind)) tra += a
    else if (l.scale < 1.1) figure++
  }
  const famiglia = Object.entries(peso).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'vuoto'
  return { immagine: tot ? imm / tot : 0, trama: tot ? tra / tot : 0, figure, strati, parole, scuro: lum(s.bg) < 0.35, famiglia }
}

/** i geni della mano di chi cura (quelli che servono qui), con i valori di mezzo dove non ci sono */
export type Geni = { regia: number; ordine: number; temperamento: number; vuoto: number; complessita: number; contrasto: number; forza: number; novita: number; curiosita: number; testi: number }
const MEZZO: Geni = { regia: 0.5, ordine: 0.5, temperamento: 0.5, vuoto: 0.5, complessita: 0.5, contrasto: 0.5, forza: 0.5, novita: 0.5, curiosita: 0.5, testi: 0.5 }

export interface PianoReel {
  modo: ModoReel
  perche: string[]
  profili: Profilo[]
  anim?: Animazione[] // tavole
  partitura?: Partitura // coreografo
  genoma?: Genoma // montaggio (il seme dell'evoluzione)
  campo?: Campo // regia: il campo che si muove sotto le carte
}

type ConReel = AgentState & { regiaReel?: { modi: ModoReel[]; esiti?: Partial<Record<ModoReel, [number, number]>> } }

const media = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)

/** quanto ogni modo si addice a queste tavole e a questa mano (prima della noia) */
function adatto(P: Profilo[], g: Geni): Record<ModoReel, { v: number; perche: string }> {
  const imm = media(P.map(p => p.immagine)), tra = media(P.map(p => p.trama)), fig = media(P.map(p => p.figure)), str = media(P.map(p => p.strati)), par = media(P.map(p => p.parole)), scuri = P.filter(p => p.scuro).length / Math.max(1, P.length)
  return {
    tavole: { v: 0.4 + 1.1 * imm + 0.3 * scuri + 0.4 * g.vuoto - 0.2 * g.temperamento, perche: `immagini da guardare intere (${Math.round(imm * 100)}% dell'area)${scuri > 0.5 ? ', fondi scuri' : ''}` },
    coreografo: { v: 0.3 + 0.12 * Math.min(6, str) + 0.1 * Math.min(5, fig) + 0.4 * g.regia + 0.3 * g.complessita - 0.5 * imm, perche: `tavole di ${str.toFixed(1)} strati e ${fig.toFixed(1)} figure, da smontare` },
    montaggio: { v: 0.25 + 1.0 * tra + 0.5 * imm + 0.4 * g.temperamento + 0.2 * g.forza - 0.04 * Math.min(20, par), perche: `trame e immagini che reggono il taglio (trama ${Math.round(tra * 100)}%, immagine ${Math.round(imm * 100)}%)` },
    regia: { v: 0.3 + 0.5 * g.ordine + 0.04 * Math.min(14, par) + 0.3 * (1 - scuri) + 0.1 * Math.min(4, str) - 0.3 * imm, perche: `tavole su carta con le loro parole (${par.toFixed(0)} in media), per una mano che ama l'ordine` },
  }
}

/** il passaggio tra due tavole: dalla relazione dichiarata, poi dalla famiglia delle immagini */
function passaggio(a: Profilo, b: Profilo | undefined, rel: string | undefined, g: Geni, nuvola: boolean): Animazione['passaggio'] {
  if (!b) return 'taglio'
  if (rel === 'contro') return 'taglio'
  if (nuvola && a.figure >= 1 && b.figure >= 1 && g.curiosita > 0.45) return 'nuvola'
  if (rel === 'identita' || rel === 'dentro' || a.famiglia === b.famiglia || (a.scuro && b.scuro)) return 'dissolvenza'
  return g.temperamento > 0.55 ? 'taglio' : 'dissolvenza'
}

function animazioni(P: Profilo[], rels: (string | undefined)[], g: Geni, nuvola?: OpzioniRaccolta): Animazione[] {
  return P.map((p, i) => {
    const contempla = p.immagine > 0.45 // un'immagine sola, da guardare: si avvicina invece di costruirsi
    const costruzione = contempla ? (p.strati > 3 ? 0.3 : 0) : Math.min(0.95, 0.35 + 0.08 * p.strati + 0.25 * g.complessita)
    const ordine: Animazione['ordine'] = contempla && p.figure <= 1 ? 'centro' : p.trama > 0.4 ? 'insieme' : 'strati'
    return {
      vita: p.trama > 0.35 ? 0.55 + 0.35 * g.temperamento : contempla ? 0.2 : 0.35 + 0.3 * g.temperamento,
      costruzione, ordine,
      luce: p.scuro ? 0.3 + 0.45 * g.contrasto : 0,
      camera: contempla ? 0.45 + 0.4 * (1 - g.vuoto) : 0.1 + 0.3 * g.forza,
      parole: p.parole > 10 ? 'scrive' : p.parole > 0 ? 'dopo' : 'insieme',
      passaggio: passaggio(p, P[i + 1], rels[i + 1], g, !!nuvola),
      nuvola,
    }
  })
}

function partituraPer(P: Profilo[], g: Geni): Partitura {
  const par = P.map(p => p.parole), imm = media(P.map(p => p.immagine)), tra = media(P.map(p => p.trama))
  // le lettere: una parola per tavola si fa forma gigante; molte parole si leggono in colonna; sulle immagini niente
  const lettere: Partitura['lettere'] = imm > 0.5 ? 'niente' : par.every(n => n > 0 && n <= 3) ? 'gigante' : media(par) > 8 ? 'colonna' : g.testi > 0.6 ? 'gigante' : 'niente'
  return {
    rullante: g.temperamento > 0.65 ? 'pop' : g.temperamento > 0.4 ? 'impulso' : 'ricresci',
    fineFrase: g.vuoto > 0.6 ? 'vuoto' : g.vuoto > 0.35 ? 'respiro' : 'niente',
    cambio: tra > 0.35 ? 'muta' : imm > 0.4 ? 'sboccia' : 'ricresce',
    forza: Math.max(0.3, Math.min(1, 0.35 + 0.6 * g.forza)),
    lettere,
    tratto: g.contrasto > 0.65 ? 'pieno' : g.complessita > 0.6 ? 'doppio' : 'contorno',
    costruzione: g.novita > 0.7 ? 'inverso' : 'processo',
    passo: g.temperamento > 0.5 ? 'battito' : 'mezzo',
    figure: imm > 0.4 ? 'posa' : tra > 0.35 ? 'tendina' : 'strappo',
    dir: g.ordine > 0.6 ? 'basso' : g.ordine > 0.4 ? 'sinistra' : g.novita > 0.5 ? 'destra' : 'alto',
    profondita: Math.max(0.3, Math.min(1, 0.3 + 0.7 * g.complessita)),
    scomponi: g.complessita > 0.75 && media(P.map(p => p.strati)) > 4,
  } as Partitura
}

function genomaPer(P: Profilo[], g: Geni): Genoma {
  const imm = media(P.map(p => p.immagine)), tra = media(P.map(p => p.trama)), par = media(P.map(p => p.parole)), chiari = P.filter(p => !p.scuro).length / Math.max(1, P.length)
  const pesi: Record<Inq, number> = {
    piena: 0.3 + 0.6 * imm, // l'immagine intera
    dettaglio: 0.2 + 0.7 * imm, // il punto più ricco, ingrandito: il nucleo, la costa, il cristallo
    mosaico: 0.15 + 0.8 * tra, // le trame reggono i tasselli
    strisce: 0.15 + 0.6 * tra + 0.2 * g.ordine,
    divisa: P.length >= 3 ? 0.2 + 0.3 * g.complessita : 0.05, // due tavole insieme
    carta: 0.1 + 0.5 * chiari * (1 - imm), // la tavola su carta, con le righe che scendono
    parola: Math.min(0.5, 0.05 + 0.04 * par) * g.testi,
  }
  const punta = (alto: Op, basso: Op) => (g.temperamento > 0.55 ? alto : basso)
  return {
    pesi,
    cassa: punta('punch', 'maschera'), rullante: g.temperamento > 0.7 ? 'eco' : tra > 0.35 ? 'scivola' : 'ruota',
    hat: g.temperamento > 0.6 ? 'tremolo' : 'nulla', battuta: g.ordine > 0.6 ? 'scorri' : g.novita > 0.6 ? 'specchio' : 'maschera',
    ritmoA: g.vuoto > 0.5 ? 2 : 1, ritmoB: g.temperamento > 0.5 ? 0.5 : 1,
    periodo: g.ordine > 0.6 ? 2 : g.ordine > 0.35 ? 3 : 4, quanto: Math.max(0.3, Math.min(0.9, 0.3 + 0.6 * g.forza)),
    pezzi: Math.max(2, Math.min(6, Math.round(2 + 4 * g.complessita))), verticale: g.ordine < 0.5, sfasa: g.complessita,
    testo: 'parola',
  }
}

/** il piano del reel */
export function progettaReel(st: AgentState, r: () => number, fogli: Sheet[], o: { rels?: (string | undefined)[]; geni?: Partial<Geni> | null; chi?: string; nuvola?: OpzioniRaccolta; forza?: ModoReel; possibili?: ModoReel[] }): PianoReel {
  const g: Geni = { ...MEZZO, ...(o.geni ?? {}) }
  const P = fogli.map(profilo)
  const R = (st as ConReel).regiaReel ??= { modi: [] }
  const ad = adatto(P, g)
  const possibili = o.possibili ?? MODI_REEL
  // la noia: un modo usato in uno degli ultimi quattro reel pesa la metà, due volte un quarto
  const voti = possibili.map(m => {
    const usato = R.modi.slice(-4).filter(x => x === m).length
    const es = R.esiti?.[m], bravo = es && es[0] >= 2 ? 0.8 + 0.4 * (es[1] / es[0]) : 1
    return { m, v: Math.max(0.05, ad[m].v) * Math.pow(0.5, usato) * bravo }
  })
  // deciso ma non meccanico: il voto alla terza potenza
  const tot = voti.reduce((a, x) => a + x.v ** 3, 0)
  let u = r() * tot, modo = voti[0].m
  for (const x of voti) { u -= x.v ** 3; if (u <= 0) { modo = x.m; break } }
  if (o.forza && possibili.includes(o.forza)) modo = o.forza
  const perche = [`${o.chi ? o.chi + ' sceglie' : 'Scelgo'} il modo «${modo}»: ${ad[modo].perche}`]
  const usati = R.modi.slice(-4).filter(x => x === modo).length
  if (usati === 0 && R.modi.length) perche.push(`è un po' che non lo uso (gli ultimi: ${R.modi.slice(-4).join(', ')})`)
  const piano: PianoReel = { modo, perche, profili: P }
  if (modo === 'tavole') {
    piano.anim = animazioni(P, o.rels ?? [], g, o.nuvola)
    piano.perche.push(`ogni tavola a modo suo: ${piano.anim.map((a, i) => `${P[i].famiglia} ${a.costruzione ? `si costruisce (${a.ordine})` : 'resta intera e la camera si avvicina'}${a.luce ? ', luce' : ''} → ${a.passaggio}`).join('; ')}`)
  } else if (modo === 'coreografo') {
    piano.partitura = partituraPer(P, g)
    const p = piano.partitura
    piano.perche.push(`partitura: lettere ${p.lettere}, figure ${p.figure} da ${p.dir}, rullante ${p.rullante}, al cambio ${p.cambio}, profondità ${(p.profondita ?? 0.5).toFixed(2)}`)
  } else if (modo === 'montaggio') {
    piano.genoma = genomaPer(P, g)
    const top = (Object.entries(piano.genoma.pesi) as [Inq, number][]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k)
    piano.perche.push(`inquadrature preferite: ${top.join(', ')}; cassa ${piano.genoma.cassa}, rullante ${piano.genoma.rullante}, ${piano.genoma.pezzi} pezzi`)
  } else {
    // il campo sotto le carte: la griglia per chi ama l'ordine, la trama sotto le trame, i cerchi (orbite) sotto il cosmo
    // e le molecole, le onde per chi ha temperamento, le righe altrimenti
    const imm = media(P.map(p => p.immagine)), tra = media(P.map(p => p.trama))
    piano.campo = g.ordine > 0.65 ? 'griglia' : tra > 0.35 ? 'trama' : imm > 0.35 ? 'cerchi' : g.temperamento > 0.6 ? 'onde' : 'righe'
    piano.perche.push(`sotto le carte un campo di ${piano.campo}, che fa un passo a ogni battito`)
  }
  return piano
}

/** dopo: il modo entra nella memoria (la noia), e l'esito si somma */
export function ricordaReel(st: AgentState, modo: ModoReel, esito?: number) {
  const R = (st as ConReel).regiaReel ??= { modi: [] }
  R.modi = [...R.modi, modo].slice(-12)
  if (esito !== undefined && isFinite(esito)) { R.esiti ??= {}; const e = R.esiti[modo] ?? [0, 0]; R.esiti[modo] = [e[0] + 1, e[1] + Math.max(0, Math.min(1, esito))] }
}
