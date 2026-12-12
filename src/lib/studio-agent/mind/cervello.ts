// Il corpo e il cervello degli abitanti. Viene da Creatures (Grand, Cliff e Malhotra 1997; il motore C1 letto nel codice
// macchina) ma non lo copia: lo unisce alla mente simbolica della città (mente.ts) e alla città stessa.
//
// Tre sottosistemi che parlano solo per "loci" (valori scalari):
//  · la chimica: le pulsioni (i bisogni di vita.ts), una decina di sostanze nel corpo, e l'aria dei luoghi (calma, tensione,
//    euforia, bellezza). I canali del genoma leggono un locus e ne scrivono un altro: sono recettori ed emettitori insieme.
//  · il cervello: una scorta di concetti (congiunzioni di 1–3 tratti percepiti), ciascuno con pesi verso le azioni a due
//    scale (breve e lungo termine). Impara a tre fattori: traccia di eleggibilità × premio. Il premio è il calo di un
//    bisogno pesato da quanto era forte (mangiare a pancia piena non insegna niente). I concetti inutili si atrofizzano e
//    migrano; l'atrofia rallenta quando ci sono tante celle libere (il loro ConASH): non si smette mai di imparare.
//  · il genoma: geni che costruiscono strutture (pulsioni, canali, reazioni, mezze vite, istinti, carattere, cervello,
//    orologio della vita), espressi per stadio di vita; crossover, errori di taglio, mutazioni a bit bassi.
//
// Dove va oltre Creatures:
//  · la notte si sogna la giornata intera, non solo gli istinti: ogni ora riceve il premio arrivato dopo (fino a sei ore),
//    meno quello che arriva comunque. È l'assegnazione del merito che a Creatures (e a Black & White) mancava;
//  · i concetti hanno anche loro una traccia (la nota «NEEDS CODE CHANGE» dei progettisti di C1) e quando arriva un premio
//    forte nasce un concetto nuovo dalla situazione che l'ha preceduto, non da quella in cui arriva;
//  · il corpo insegna alla mente: quello che un oggetto fa davvero diventa una credenza («il sentiero è contro la rabbia»),
//    che si dice in piazza; chi la sente parte con una spinta in quella direzione. Quando la prova sul corpo, la credenza
//    si conferma o si smentisce, e cambia la stima per chi gliel'ha detta: la cultura ha un filtro;
//  · il legame non è una regola: chi c'era quando sono stato bene mi diventa caro. Chi è legato si contagia la chimica;
//  · la città è il mondo e la farmacia: i luoghi hanno un'aria che cambia con quello che ci succede, gli oggetti iniettano
//    sostanze (caffè, vino, erbe) con tolleranza e astinenza; le sale belle fanno bene a chi ci passa;
//  · il repertorio cresce: ogni oggetto nuovo della città e ogni motivo costruito in officina è un'azione nuova.
//
// Puro: niente DOM, niente rete. Tutto dal seme e dalla storia; ogni corpo ha il suo generatore casuale.

import type { Abitante, Carattere } from './citta'
import { impara, type Mente } from './mente'

// ── i loci ─────────────────────────────────────────────────────────────────────────────────────────────────────────
export const PULSIONI = ['fame', 'sonno', 'cura', 'compagnia', 'svago', 'rabbia', 'paura', 'ispirazione', 'materiali', 'bellezza'] as const
export type Pulsione = typeof PULSIONI[number]
export const SOST = ['premio', 'punizione', 'adrenalina', 'novita', 'caffe', 'vino', 'tisana', 'toll_caffe', 'toll_vino', 'legame', 'eta'] as const
export type Sost = typeof SOST[number]
export const ARIA = ['calma', 'tensione', 'euforia', 'bellezza'] as const
export type Aria = typeof ARIA[number]
// codici dei loci nei geni: 0–15 pulsioni, 16–31 sostanze del corpo, 32–35 aria del luogo; 255 = nessuno
const S0 = 16, A0 = 32, NO = 255
const iP = (p: Pulsione) => PULSIONI.indexOf(p), iS = (s: Sost) => SOST.indexOf(s), iA = (a: Aria) => ARIA.indexOf(a)
const cP = (p: Pulsione) => iP(p), cS = (s: Sost) => S0 + iS(s), cA = (a: Aria) => A0 + iA(a)
// le parole con cui la mente nomina quello che un bisogno fa sentire
export const PAROLA_P: Record<Pulsione, string> = { fame: 'fame', sonno: 'sonno', cura: 'sporcizia', compagnia: 'solitudine', svago: 'noia', rabbia: 'rabbia', paura: 'paura', ispirazione: 'vuoto', materiali: 'penuria', bellezza: 'bruttezza' }

// i tratti che il cervello percepisce (gli istinti li indicano per numero: si aggiungono solo in coda)
export const LUOGHI_T = ['casa', 'piazza', 'mensa', 'biblioteca', 'bottega', 'officina', 'osservatorio', 'archivio', 'assemblea', 'guardaroba', 'fontana', 'giardino', 'sala', 'confine', 'strada']
export const TRATTI = [...PULSIONI.map(p => 'b:' + p), 'h:notte', 'h:mattina', 'h:pomeriggio', 'h:sera', ...LUOGHI_T.map(l => 'l:' + l),
  'c:solo', 'c:gente', 'c:amico', 'c:rivale', ...ARIA.map(a => 'a:' + a), 'x:adrenalina', 'x:caffe', 'x:vino', 'x:astinenza', 'p:progetto', 'p:fase', 'p:lavoro']
const iT = (t: string) => TRATTI.indexOf(t)
// le azioni: «programma» (fare quello che la giornata aveva in serbo) e gli oggetti della città, registrati da vita.ts.
// Anche queste si aggiungono solo in coda; quelle nate dopo (i motivi costruiti) non hanno numero e si imparano soltanto
export const AZIONI: string[] = ['programma']
export function registraAzioni(l: string[]) { for (const a of l) if (!AZIONI.includes(a)) AZIONI.push(a) }
const iAz = (a: string) => AZIONI.indexOf(a)

// ── numeri ─────────────────────────────────────────────────────────────────────────────────────────────────────────
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x))
const r3 = (x: number) => Math.round(x * 1000) / 1000
// le mezze vite in scala logaritmica, come in C3: un byte copre da un quarto d'ora a due anni (le ore della città)
export const mezzaVita = (h: number) => 0.25 * 2 ** (h / 16)
const fattore = (h: number) => (h >= 255 ? 1 : 0.5 ** (1 / mezzaVita(h)))
// un bisogno pesa poco finché è basso, poi di colpo: è la soglia morbida che prima stava scritta in URGE
export const intensita = (x: number) => clamp((x - 0.35) / 0.55) ** 2
function rnd(c: { z: number }) { let t = (c.z = (c.z + 0x6d2b79f5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const gaussC = (c: { z: number }) => { const u = Math.max(1e-9, rnd(c)), v = rnd(c); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) }
const hash = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0 }

// ── il genoma ──────────────────────────────────────────────────────────────────────────────────────────────────────
// un gene: [tipo, stadio in cui si accende, flag, generazione, ...dati]. Stadi: 0 bambino, 1 giovane, 2 adulto, 3 vecchio
export const GT = { pul: 1, can: 2, rea: 3, mv: 4, ist: 5, car: 6, cer: 7, vita: 8, mano: 9 } as const
// la mano: il gusto e il modo di lavorare di ciascuno (mani.ts li legge). 22 byte, in quest'ordine:
export const MANO = ['carattere', 'tono', 'margine', 'griglia', 'angolo', 'testi', 'forza', 'novita', 'temperamento', 'ordine', 'vuoto', 'densita', 'contrasto', 'saturazione', 'complessita', 'diagonali', 'curiosita', 'codice', 'studio', 'regia', 'ostinazione', 'imitazione'] as const
const MUT = 1, DUP = 2, DEL = 4
export type Gene = number[]
export const leggiGenoma = (s: string): Gene[] => (s ? s.split('.').filter(Boolean).map(g => (g.match(/../g) ?? []).map(x => parseInt(x, 16))) : [])
export const scriviGenoma = (G: Gene[]) => G.map(g => g.map(b => (b & 255).toString(16).padStart(2, '0')).join('')).join('.')
export const STADI = ['bambino', 'giovane', 'adulto', 'vecchio'] as const
const CARATTERE: (keyof Carattere)[] = ['credulone', 'testardo', 'contrario', 'prudente', 'trascinatore', 'ironico', 'malinconico', 'visionario']

/** il genoma di serie: quello dei fondatori, con il loro carattere. Ogni numero ha una ragione scritta accanto */
export function genomaBase(car?: Partial<Carattere>): Gene[] {
  const G: Gene[] = []
  const add = (t: number, st: number, f: number, ...d: number[]) => G.push([t, st, f, 0, ...d.map(x => Math.round(clamp(x, 0, 255)))])
  const by = (x: number) => x * 255
  // le pulsioni: [quale, crescita oraria in [−0,05; 0,10], peso del premio, peso della punizione]. I tassi sono quelli che
  // la città aveva già (CRESCE); rabbia e paura calano da sole; la bellezza è nuova: cresce piano, come l'ispirazione
  const CR: Record<Pulsione, number> = { fame: 0.045, sonno: 0.045, cura: 0.02, compagnia: 0.02 * (1 + (car?.trascinatore ?? 0.4)), svago: 0.035, rabbia: -0.02, paura: -0.015, ispirazione: 0.02, materiali: 0, bellezza: 0.015 }
  const cr = (x: number) => (x + 0.05) / 0.15 * 255
  for (const p of PULSIONI) add(GT.pul, 0, MUT | DUP, iP(p), cr(CR[p]), 128, 128)
  add(GT.pul, 1, MUT, iP('svago'), cr(0.045), 128, 128) // da giovani ci si annoia prima
  add(GT.pul, 2, MUT, iP('svago'), cr(0.035), 128, 128)
  add(GT.pul, 3, MUT, iP('sonno'), cr(0.055), 128, 128) // da vecchi ci si stanca prima
  // i canali: [da, a, soglia, guadagno, flag (1 inverso, 2 digitale, 4 negativo)]. Effetto orario massimo = guadagno/255 × 0,3
  const can = (st: number, a: number, b: number, s: number, g: number, fl = 0) => add(GT.can, st, MUT | DUP | DEL, a, b, by(s), g, fl)
  // l'aria del luogo entra nel corpo
  can(0, cA('calma'), cP('rabbia'), 0.1, 128, 4); can(0, cA('calma'), cP('paura'), 0.1, 100, 4)
  can(0, cA('tensione'), cP('rabbia'), 0.15, 40); can(0, cA('tensione'), cP('paura'), 0.15, 30); can(0, cA('tensione'), cS('adrenalina'), 0.3, 50)
  can(0, cA('euforia'), cP('svago'), 0.1, 150, 4); can(0, cA('euforia'), cP('compagnia'), 0.1, 60, 4)
  can(0, cA('bellezza'), cP('bellezza'), 0.05, 180, 4); can(0, cA('bellezza'), cP('ispirazione'), 0.1, 60, 4)
  // lo stress: i bisogni estremi fanno adrenalina, l'adrenalina fa paura e si sente nell'aria (contagio)
  can(0, cP('rabbia'), cS('adrenalina'), 0.7, 120); can(0, cP('paura'), cS('adrenalina'), 0.7, 120); can(0, cP('fame'), cS('adrenalina'), 0.85, 60)
  can(0, cS('adrenalina'), cP('paura'), 0.4, 30); can(0, cS('adrenalina'), cA('tensione'), 0.4, 25) // solo lo stress vero si sente nell'aria
  // la gioia si sente nell'aria
  can(0, cS('premio'), cA('euforia'), 0.2, 30)
  // i farmaci della città: il caffè sveglia, il vino scioglie e addormenta, le erbe calmano; la tolleranza fa l'astinenza
  can(0, cS('caffe'), cP('sonno'), 0.05, 200, 4); can(0, cS('toll_caffe'), cP('sonno'), 0.2, 60)
  can(1, cS('vino'), cP('svago'), 0.05, 150, 4); can(1, cS('vino'), cP('paura'), 0.05, 120, 4); can(1, cS('vino'), cP('sonno'), 0.1, 80)
  can(1, cS('toll_vino'), cP('paura'), 0.25, 60); can(1, cS('toll_vino'), cP('rabbia'), 0.3, 40)
  can(0, cS('tisana'), cP('rabbia'), 0.05, 80, 4); can(0, cS('tisana'), cP('sonno'), 0.1, 40)
  // il legame: stare con chi si ama scioglie paura e solitudine
  can(0, cS('legame'), cP('paura'), 0.05, 60, 4); can(0, cS('legame'), cP('compagnia'), 0.05, 60, 4)
  // le reazioni: [A, B, C, mezza vita]. A + B → C
  add(GT.rea, 0, MUT | DEL, cS('caffe'), NO, cS('toll_caffe'), 64) // il caffè diventa abitudine
  add(GT.rea, 1, MUT | DEL, cS('vino'), NO, cS('toll_vino'), 64)
  add(GT.rea, 1, MUT | DEL, cS('adrenalina'), cS('eta'), NO, 220) // lo stress cronico consuma la vita (da giovani in poi): fino a un terzo
  // le mezze vite: [sostanza, h]. Premio e punizione durano mezz'ora: un premio spurio non deve arrivare tardi
  const mv: [Sost, number][] = [['premio', 16], ['punizione', 16], ['adrenalina', 64], ['novita', 32], ['caffe', 57], ['vino', 64], ['tisana', 48], ['toll_caffe', 131], ['toll_vino', 137], ['legame', 73]]
  for (const [s, h] of mv) add(GT.mv, 0, MUT, cS(s), h)
  // gli istinti: [tratto, tratto, tratto, azione, segno, livello]. Sono le soglie di URGE e la fedeltà alla giornata,
  // diventati pesi iniziali che il sogno insegna al cervello e che l'esperienza può cambiare
  const ist = (st: number, t: string[], a: string, liv: number, segno = 1) => { const f = [...t.map(iT), NO, NO, NO].slice(0, 3); if (iAz(a) >= 0) add(GT.ist, st, MUT | DUP | DEL, ...f, iAz(a), segno, liv) }
  ist(0, ['b:sonno', 'h:notte'], 'letto', 255); ist(0, ['b:sonno'], 'letto', 200)
  ist(0, ['b:fame'], 'tavolata', 230); ist(0, ['b:fame', 'l:casa'], 'cucina', 230)
  ist(0, ['b:cura'], 'catino', 200); ist(0, ['b:cura'], 'fontana', 150)
  ist(0, ['b:compagnia'], 'panchina', 190); ist(1, ['b:compagnia', 'h:sera'], 'bancone', 170)
  ist(0, ['b:rabbia'], 'muro', 160); ist(0, ['b:rabbia'], 'sentiero', 140)
  ist(0, ['b:paura'], 'fontana', 160); ist(0, ['b:paura'], 'scaffali', 110)
  ist(0, ['b:ispirazione'], 'leggio', 170); ist(0, ['b:ispirazione', 'h:sera'], 'telescopio', 160)
  ist(0, ['b:materiali'], 'mercato', 200); ist(0, ['b:bellezza'], 'cavalletto', 150)
  for (const h of ['h:notte', 'h:mattina', 'h:pomeriggio', 'h:sera']) ist(0, [h], 'programma', 120) // nelle ore libere si sceglie davvero
  ist(0, ['p:progetto'], 'programma', 255); ist(0, ['p:fase'], 'programma', 230); ist(2, ['p:lavoro'], 'programma', 200)
  // il carattere, il cervello, l'orologio della vita
  add(GT.car, 0, MUT, ...CARATTERE.map(k => by((car?.[k] ?? 0.45) / 0.9)))
  // [concetti, velocità d'apprendimento, traccia (2 h), STW → LTW (1 giorno), consolidamento notturno, curiosità, costanza,
  //  ascolto (quanto contano le credenze), sogno (quanto si impara rivivendo la giornata), atrofia, legame (quanto il
  //  premio condiviso avvicina), lungimiranza (quanto pesa il futuro nel piano), memoria (quanto si crede ai ricordi)]
  add(GT.cer, 0, MUT, 48, 128, 48, 105, 64, 64 + by((car?.visionario ?? 0.4) * 0.3), 128 + by((car?.testardo ?? 0.4) * 0.3), 96 + by((car?.credulone ?? 0.4) * 0.4), 128, 128, 128, 128 + by((car?.prudente ?? 0.4) * 0.2) - by(0.08), 128)
  // la vita: [mezza vita dell'età (≈ 2.900 ore), soglie dei tre passaggi, soglia della morte]. Si diventa giovani a ~18
  // giorni, adulti a ~62, vecchi a ~210, si muore verso i 440 (meno con lo stress)
  add(GT.vita, 0, MUT, 216, by(0.9), by(0.7), by(0.3), by(0.08))
  // la mano: di serie a metà; chi nasce dai fondatori la riceve da manoACaso (ognuno la sua), i figli dai genitori
  add(GT.mano, 0, MUT, ...MANO.map(() => 128))
  return G
}

// ── il fenotipo: quello che i geni espressi costruiscono, allo stadio di adesso ─────────────────────────────────────
type Ist = { f: string[]; a: string; segno: number; liv: number; st: number }
type Fen = {
  cresce: number[]; gp: number[]; gn: number[]; can: number[][]; rea: number[][]; mv: number[]; ist: Ist[]; car: number[]
  cer: { n: number; lr: number; fTr: number; fRil: number; consol: number; curio: number; persist: number; ascolto: number; sogno: number; atrofia: number; legame: number; lungi: number; memo: number }
  vita: { fEta: number; soglie: number[]; morte: number }
  mano: number[]
}
function fenotipo(G: Gene[], st: number): Fen {
  const F: Fen = { cresce: PULSIONI.map(() => 0.02), gp: PULSIONI.map(() => 1), gn: PULSIONI.map(() => 1), can: [], rea: [], mv: SOST.map(() => 0.5), ist: [], car: CARATTERE.map(() => 128),
    cer: { n: 48, lr: 0.1, fTr: fattore(48), fRil: fattore(105), consol: 0.25, curio: 0.3, persist: 0.6, ascolto: 0.45, sogno: 0.5, atrofia: 1, legame: 0.5, lungi: 0.7, memo: 1 },
    vita: { fEta: fattore(216), soglie: [0.9, 0.7, 0.3], morte: 0.08 }, mano: MANO.map(() => 128) }
  for (const g of G) {
    const [t, gst, , , ...d] = g
    if (t === GT.ist) { if (d.length >= 6 && AZIONI[d[3]]) F.ist.push({ f: d.slice(0, 3).filter(x => x !== NO && TRATTI[x]).map(x => TRATTI[x]), a: AZIONI[d[3]], segno: d[4] ? 1 : -1, liv: d[5] / 255, st: gst }); continue }
    if (gst > st) continue
    if (t === GT.pul && d.length >= 4 && d[0] < PULSIONI.length) { F.cresce[d[0]] = d[1] / 255 * 0.15 - 0.05; F.gp[d[0]] = d[2] / 128; F.gn[d[0]] = d[3] / 128 }
    else if (t === GT.can && d.length >= 5) F.can.push(d.slice(0, 5))
    else if (t === GT.rea && d.length >= 4 && d[0] >= S0 && d[0] < A0) F.rea.push(d.slice(0, 4))
    else if (t === GT.mv && d.length >= 2 && d[0] >= S0 && d[0] - S0 < SOST.length) F.mv[d[0] - S0] = fattore(d[1])
    else if (t === GT.car && d.length >= 8) F.car = d.slice(0, 8)
    else if (t === GT.cer && d.length >= 11) F.cer = { n: Math.max(8, Math.min(96, d[0])), lr: d[1] / 255 * 0.2, fTr: fattore(d[2]), fRil: fattore(d[3]), consol: d[4] / 255, curio: d[5] / 255, persist: d[6] / 255, ascolto: d[7] / 255, sogno: d[8] / 255, atrofia: d[9] / 128, legame: d[10] / 255, lungi: d.length > 11 ? 0.5 + d[11] / 255 * 0.4 : 0.7, memo: d.length > 12 ? d[12] / 128 : 1 }
    else if (t === GT.mano && d.length >= MANO.length) F.mano = d.slice(0, MANO.length)
    else if (t === GT.vita && d.length >= 5) F.vita = { fEta: fattore(d[0]), soglie: [d[1] / 255, d[2] / 255, d[3] / 255], morte: d[4] / 255 }
  }
  return F
}

// ── il corpo (quello che si salva) e lo stato di un giorno (quello che no) ──────────────────────────────────────────
export type Conc = { f: string[]; s: number; o: 0 | 1; w: Record<string, [number, number]> } // o = 1: nato da un istinto
// per oggetto: volte, premio medio, calo medio di ogni bisogno; p: quanto il corpo è incerto della sua stima (Kalman);
// e: quanto sbaglia di solito a prevederlo (l'affidabilità del modello, Lee, Shimojo e O'Doherty 2014); fb/fn: il calo
// per fascia del giorno (notte, mattina, pomeriggio, sera), perché la stessa cosa non fa lo stesso effetto a ogni ora
export type Stat = { n: number; r: number; d: number[]; p?: number; e?: number; fb?: (number[] | null)[]; fn?: number[]; u?: number; su?: number[]; es?: number } // es: l'errore di una volta (lento): se e scende sotto es, si sta imparando // su: quanto fa salire ogni bisogno (il costo: la paura, la fatica); u: l'ora della vita in cui l'ho fatto l'ultima volta
// la mappa: dove porta ogni azione (t: azione → tipo di luogo → volte) e che cosa si può fare in ogni tipo di luogo
// (av: luogo → azione → volte). È il modello delle transizioni che manca a Creatures: con questo si pensa due passi avanti
export type Mappa = { t: Record<string, Record<string, number>>; av: Record<string, Record<string, number>> }
// un episodio: i tratti che c'erano (per numero), che cosa si è fatto, com'è andata, a che ora della vita
export type Ricordo = { t: number[]; a: string; R: number; o: number; s?: number; x?: number[]; d?: number } // d: la sorpresa (com'è andata meno come me l'aspettavo), quando è stata grande // x: che cosa è successo ai bisogni, a coppie [bisogno, quanto] (negativo: è sceso) // s: quanto ha colpito (premio o sorpresa)
export type Corpo = { gen: string; s: number[]; z: number; st: number; c: Conc[]; ogg: Record<string, Stat>; ult?: string; nato: number; gn: number; genitori?: string[]; fond?: boolean; figli?: number; uf?: number; mr?: number; epi?: Ricordo[]; ore?: number; mu?: number[]; mappa?: Mappa; ps?: { cert: number; comp: number } } // ps: i bisogni di certezza e di competenza (Psi) // mu: quanto di solito fa salire i bisogni fare qualcosa (il costo atteso); mr: il premio di un'ora qualunque, per lui; epi: la memoria degli episodi; ore: le ore vissute
type Episodio = { f: Record<string, number>; a: string; R: number }
type Oggi = { fen: Fen; st: number; pre: number[]; att: number[]; feats: Record<string, number>; tr: Map<string, number>; trc: number[]; ep: Episodio[]; prev?: number; delu?: number; uA?: string }
const OGGI = new WeakMap<Corpo, Oggi>()
function oggi(c: Corpo): Oggi {
  let T = OGGI.get(c)
  if (!T || T.st !== c.st) { const fen = fenotipo(leggiGenoma(c.gen), c.st); T = { fen, st: c.st, pre: T?.pre ?? [], att: T?.att ?? [], feats: T?.feats ?? {}, tr: T?.tr ?? new Map(), trc: T?.trc ?? [], ep: T?.ep ?? [] }; OGGI.set(c, T)
    while (c.c.length < fen.cer.n) c.c.push(vuoto()); if (c.c.length > fen.cer.n) c.c.length = fen.cer.n }
  return T
}
const vuoto = (): Conc => ({ f: [], s: 0, o: 0, w: {} })
export const fenotipoDi = (c: Corpo) => oggi(c).fen
/** la mano scritta nei geni, da 0 a 1 per ogni voce di MANO */
export const manoGeni = (c: Corpo): Record<typeof MANO[number], number> => Object.fromEntries(MANO.map((k, i) => [k, (oggi(c).fen.mano[i] ?? 128) / 255])) as Record<typeof MANO[number], number>
export const carattereDaGeni = (c: Corpo): Carattere => Object.fromEntries(CARATTERE.map((k, i) => [k, r3(oggi(c).fen.car[i] / 255 * 0.9)])) as Carattere
const stadioDi = (F: Fen, eta: number) => F.vita.soglie.filter(s => eta < s).length

/** la nascita di un corpo dal genoma: le sostanze a zero, l'età piena, gli istinti del primo stadio insegnati nel sonno */
function nasce(gen: Gene[], seme: number, g: number, o: { fond?: boolean; eta?: number; gn?: number; genitori?: string[] }): Corpo {
  const c: Corpo = { gen: scriviGenoma(gen), s: SOST.map(() => 0), z: seme >>> 0, st: 0, c: [], ogg: {}, nato: g, gn: o.gn ?? 0, genitori: o.genitori, fond: o.fond }
  c.s[iS('eta')] = o.eta ?? 1
  const F0 = fenotipo(gen, 0); c.st = stadioDi(F0, c.s[iS('eta')])
  const T = oggi(c); for (const I of T.fen.ist) if (I.st <= c.st) sognaIstinto(c, T, I)
  return c
}
/** i fondatori e chi c'era prima del cervello: il genoma di serie col loro carattere, con qualche mutazione per non
 * essere tutti uguali; l'età è quella di un adulto (i fondatori non invecchiano: sono la città) */
export function genesi(a: Abitante, g: number, fond: boolean): Corpo {
  const z = { z: hash(a.id) ^ 0x5bd1e995 }, r = () => rnd(z)
  const gen = muta(genomaBase(a.carattere), r, 1 / 120)
  const im = gen.findIndex(x => x[0] === GT.mano); if (im >= 0) gen[im] = [GT.mano, 0, MUT, 0, ...manoACaso(a.carattere, r)]
  return nasce(gen, hash(a.id + ':' + g), g, { fond, eta: fond ? 0.6 : 0.25 + r() * 0.7 })
}
/** una mano per chi nasce dal nulla (i fondatori, chi arriva da fuori, chi c'era prima del gene): sparsa, perché ognuno
 * abbia la sua; il carattere la piega (il visionario è curioso e scrive codice, il testardo insiste, il credulone imita,
 * il malinconico ama il vuoto, il trascinatore il contrasto, il prudente l'ordine) */
export function manoACaso(car: Partial<Carattere> | undefined, r: () => number): number[] {
  const c = (k: keyof Carattere) => car?.[k] ?? 0.45
  const spinta: Partial<Record<typeof MANO[number], number>> = {
    curiosita: c('visionario') - 0.45, codice: (c('visionario') - 0.45) * 0.8, novita: (c('visionario') - c('prudente')) * 0.6,
    ostinazione: c('testardo') - 0.45, imitazione: c('credulone') - 0.45, vuoto: (c('malinconico') - 0.45) * 0.8,
    contrasto: (c('trascinatore') - 0.45) * 0.7, ordine: (c('prudente') - c('contrario')) * 0.8, regia: (c('trascinatore') - 0.45) * 0.5,
    studio: (c('prudente') + c('visionario') - 0.9) * 0.5, saturazione: (c('ironico') - 0.45) * 0.6, temperamento: (c('contrario') - c('prudente')) * 0.6,
  }
  // tre dadi sommati: quasi tutti vicini al mezzo, qualcuno agli estremi
  return MANO.map(k => Math.round(clamp((r() + r() + r()) / 3 + (spinta[k] ?? 0), 0, 1) * 255))
}
/** chi c'era prima del gene della mano lo riceve una volta: dal suo seme, quindi sempre lo stesso */
export function assicuraMano(c: Corpo, car?: Partial<Carattere>) {
  const G = leggiGenoma(c.gen); if (G.some(x => x[0] === GT.mano)) return false
  const z = { z: (c.z ^ 0x2545f491) >>> 0 }; G.push([GT.mano, 0, MUT, 0, ...manoACaso(car, () => rnd(z))]); c.gen = scriviGenoma(G); OGGI.delete(c); return true
}
/** un figlio: il genoma dei due genitori incrociato a tratti, con errori di taglio e mutazioni */
export function nasceDa(m: Corpo, p: Corpo, id: string, g: number, genitori: string[]): Corpo {
  const z = { z: (m.z ^ (p.z * 31) ^ hash(id)) >>> 0 }, r = () => rnd(z)
  const gen = muta(incrocia(leggiGenoma(m.gen), leggiGenoma(p.gen), r), r, 1 / 300)
  m.figli = (m.figli ?? 0) + 1; p.figli = (p.figli ?? 0) + 1; m.uf = p.uf = g
  return nasce(gen, hash(id + ':' + g), g, { gn: Math.max(m.gn, p.gn) + 1, genitori })
}
// l'identità di un gene, per allineare i due genitori: tipo e primi dati (quale pulsione, quale canale, quale istinto)
const idGene = (g: Gene) => [g[0], ...(g[0] === GT.car || g[0] === GT.cer || g[0] === GT.vita || g[0] === GT.mano ? [g[1]] : g[0] === GT.ist ? [g[4], g[5], g[7]] : [g[4], g[5]])].join(':')
function incrocia(A: Gene[], B: Gene[], r: () => number): Gene[] {
  const out: Gene[] = [], P = [A, B]; let s = r() < 0.5 ? 0 : 1; const i = [0, 0]
  while (i[s] < P[s].length) {
    const n = 1 + Math.floor(r() * 8) // tratti da 1 a 8 geni (i genomi sono più corti di quelli di C1)
    for (let k = 0; k < n && i[s] < P[s].length; k++) out.push([...P[s][i[s]++]])
    if (i[s] >= P[s].length) break
    const id = idGene(P[s][i[s]]), o = 1 - s, j = P[o].findIndex((g, x) => x >= i[o] && idGene(g) === id)
    if (j < 0) continue
    const vecchio = P[s][i[s] - 1]; i[o] = j; s = o
    if (Math.floor(r() * 81) === 0) { // l'errore di taglio: metà duplicazioni, metà delezioni
      if (r() < 0.5) { if (vecchio && vecchio[2] & DUP) { const d = [...vecchio]; d[3] = Math.min(255, d[3] + 1); out.push(d) } }
      else if (P[s][i[s]][2] & DEL) i[s]++
    }
  }
  return out
}
function muta(G: Gene[], r: () => number, p: number): Gene[] {
  for (const g of G) { if (!(g[2] & MUT)) continue
    for (let k = 1; k < g.length; k++) { if (k === 2 || k === 3) continue
      if (r() < p) { let b = 0; while (b < 7 && r() < 0.5) b++; g[k] ^= 1 << b } } } // i bit bassi molto più spesso: piccoli passi
  return G
}

// ── la percezione ──────────────────────────────────────────────────────────────────────────────────────────────────
export type Situazione = { bis: Record<string, number>; h: number; luogo: string; vicini: number[]; aria?: number[]; progetto?: boolean; fase?: boolean; lavoro?: boolean; parole?: string[] }
export function tratti(c: Corpo, x: Situazione): Record<string, number> {
  const f: Record<string, number> = {}
  for (const p of PULSIONI) { const v = intensita(x.bis[p] ?? 0); if (v > 0.02) f['b:' + p] = v }
  f[x.h < 6 || x.h >= 23 ? 'h:notte' : x.h < 13 ? 'h:mattina' : x.h < 19 ? 'h:pomeriggio' : 'h:sera'] = 1
  if (LUOGHI_T.includes(x.luogo)) f['l:' + x.luogo] = 1
  if (!x.vicini.length) f['c:solo'] = 1; else { f['c:gente'] = clamp(x.vicini.length / 4); const am = Math.max(...x.vicini), ri = Math.min(...x.vicini); if (am > 0.3) f['c:amico'] = clamp(am); if (ri < -0.1) f['c:rivale'] = clamp(-ri) }
  ARIA.forEach((a, i) => { const v = x.aria?.[i] ?? 0; if (v > 0.15) f['a:' + a] = clamp(v) })
  const s = (k: Sost) => c.s[iS(k)]
  if (s('adrenalina') > 0.2) f['x:adrenalina'] = clamp(s('adrenalina')); if (s('caffe') > 0.15) f['x:caffe'] = clamp(s('caffe')); if (s('vino') > 0.15) f['x:vino'] = clamp(s('vino'))
  const ast = Math.max(s('toll_caffe') - s('caffe'), s('toll_vino') - s('vino')); if (ast > 0.25) f['x:astinenza'] = clamp(ast)
  if (x.progetto) f['p:progetto'] = 1; if (x.fase) f['p:fase'] = 1; if (x.lavoro) f['p:lavoro'] = 1
  for (const w of x.parole ?? []) f['w:' + w] = 0.8 // le parole della città: dove sono, cosa ho in testa
  return f
}
const attiva = (C: Conc, f: Record<string, number>) => { if (!C.f.length) return 0; let m = 1; for (const t of C.f) { const v = f[t]; if (!v) return 0; if (v < m) m = v } return m }
export function percepisci(c: Corpo, f: Record<string, number>) { const T = oggi(c); T.feats = f; T.att = c.c.map(C => attiva(C, f)) }

// ── la decisione ───────────────────────────────────────────────────────────────────────────────────────────────────
export type Candidato = { a: string; dist: number }
export type Voce = { v: number; chi?: string; p?: Pulsione }
export type Scelta = { a: string; tipo: 'programma' | 'corpo' | 'istinto' | 'detto' | 'curiosita' | 'abitudine' | 'previsto' | 'ricordo' | 'piano'; p?: Pulsione; chi?: string; poi?: string }

// ── la misura: come si vive, per confrontare i modi di decidere (scripts/misura-cervello.mts) ──────────────────────
// pieno: tutto il cervello, con l'immaginazione; abitudine: senza immaginazione (solo i valori imparati e gli istinti,
// com'era prima); giornata: si segue sempre il programma (la città prima del cervello); caso: una cosa qualunque tra quelle possibili
// stretta: solo abitudine e istinti, senza nemmeno quello che dicono gli altri; nosogno: pieno, ma la notte non si rivive niente
export type Modo = 'pieno' | 'abitudine' | 'stretta' | 'nosogno' | 'giornata' | 'caso'
let MODO: Modo = 'pieno'
export const modoCervello = (m: Modo) => { MODO = m }
export const MISURA = { ore: 0, bisogno: 0, soffre: 0, premio: 0, previste: 0, errore: 0, immaginate: 0, per: PULSIONI.map(() => 0), alto: PULSIONI.map(() => 0) }
/** una spia sulle decisioni (per le prove): riceve, per ogni candidato, quanto ha pesato ogni parte del cervello */
let SPIA: ((a: string, parti: Record<string, number>) => void) | null = null
export const spiaDecisioni = (f: typeof SPIA) => { SPIA = f }
export const azzeraMisura = () => { for (const k of Object.keys(MISURA) as (keyof typeof MISURA)[]) { const x = MISURA[k]; if (Array.isArray(x)) x.fill(0); else (MISURA as Record<string, unknown>)[k] = 0 } }

// ── l'immaginazione: prima di fare, prevedere che cosa farà ────────────────────────────────────────────────────────
// Il corpo ha già un modello del mondo: per ogni oggetto, quanto in media gli toglie ogni bisogno (c.ogg, imparato
// dall'esperienza). Il valore imparato dei concetti (C.w) è un'abitudine: dice quanto un'azione è andata bene in situazioni
// come questa, ma non sa perché. L'immaginazione ricombina il modello con i bisogni di adesso e di tra poco: se ho appena
// mangiato, la tavolata non vale niente anche se l'abitudine dice di andarci (la svalutazione che distingue un cervello che
// prevede da uno che ripete: Dickinson 1985; Daw, Niv e Dayan 2005). Quanto conta la previsione dipende da quanto è
// affidabile: un oggetto provato poche volte si immagina male.
export const ANTICIPO = 2 // quante ore avanti si guarda: un bisogno che sta per diventare urgente conta già un po'
export const fasciaDi = (f: Record<string, number>) => (f['h:notte'] ? 0 : f['h:mattina'] ? 1 : f['h:pomeriggio'] ? 2 : f['h:sera'] ? 3 : -1)
/** il calo previsto di ogni bisogno: quello della fascia del giorno se lo si conosce abbastanza, altrimenti quello di sempre */
export function previsto(S: Stat, fascia: number): number[] { const b = fascia >= 0 ? S.fb?.[fascia] : null, n = fascia >= 0 ? S.fn?.[fascia] ?? 0 : 0; if (!b || n < 2) return S.d; const k = n / (n + 3); return S.d.map((x, i) => x * (1 - k) + (b[i] ?? x) * k) }
/** quello che di solito fanno le cose che conosco: il valore a priori di una cosa mai provata (Bayes empirico). Senza, una
 * cosa mai fatta vale zero e non la si prova mai, nemmeno quando quella solita delude */
export function priore(c: Corpo): Stat | undefined {
  // ogni cosa conta una volta (non ogni ora: un terzo delle ore si passa a letto, e allora sembrerebbe che tutto tolga il
  // sonno); il costo atteso è la media lenta di quello che è salito facendo cose
  const L = Object.values(c.ogg).filter(S => S.n > 0); if (!L.length) return undefined
  return { n: 1, r: 0, d: PULSIONI.map((_, i) => L.reduce((t, S) => t + S.d[i], 0) / L.length), su: c.mu, e: 0.3 }
}
export function immagina(c: Corpo, a: string, bis: Record<string, number>, fascia = -1, P0?: Stat): { v: number; p?: Pulsione; fid: number } {
  const S = c.ogg[a]?.n ? c.ogg[a] : undefined; if (!S && !P0) return { v: 0, fid: 0 }
  const F = oggi(c).fen
  const valore = (D: number[], U?: number[]) => { let v = 0, m = 0, p: Pulsione | undefined
    PULSIONI.forEach((q, i) => {
      const ora = bis[q] ?? 0, poi = clamp(ora + ANTICIPO * Math.max(0, F.cresce[i]))
      // lo stesso premio che il corpo darà a fine ora (fineOra): il calo vale quanto il bisogno era forte; quello che fa
      // salire un bisogno è una punizione, come per il corpo
      const x = Math.min(D[i], poi) * Math.max(ora, 0.6 * poi) * F.gp[i] * 2
      v += x - (U?.[i] ?? 0) * F.gn[i]; if (x > m && D[i] > 0.05) { m = x; p = q } })
    return { v, p } }
  // ci si fida della previsione quanto la si è provata, e meno quanto di solito sbaglia; dove non ci si fida, si pensa che
  // farà quello che fanno di solito le cose (la media a posteriori: tra quello visto e quello che ci si aspetta)
  // e quello che non si vede da tempo potrebbe essere cambiato: la fiducia si dimezza in dieci giorni senza provarlo
  const fid = S ? S.n / (S.n + 2) / (1 + 8 * (S.e ?? 0)) / (1 + Math.max(0, (c.ore ?? 0) - (S.u ?? c.ore ?? 0)) / 240) : 0
  const o = S ? valore(previsto(S, fascia), S.su) : { v: 0, p: undefined }, q = P0 ? valore(P0.d, P0.su) : { v: 0, p: undefined }
  // il perché si dice solo di quello che si è visto con i propri occhi, non di quello che ci si aspetta a priori
  return { v: fid * o.v + (1 - fid) * 0.8 * q.v, p: S ? o.p : undefined, fid }
}
// ── la memoria degli episodi: un ippocampo piccolo ─────────────────────────────────────────────────────────────────
// I concetti imparano piano e mescolano tutto (la corteccia); gli episodi si scrivono in un colpo solo, quando qualcosa
// sorprende o pesa, e restano oltre la notte (McClelland, McNaughton e O'Reilly 1995). Per decidere si cercano i ricordi
// della stessa azione in situazioni simili (somiglianza dei tratti, più forte se recente) e si fa la media di com'è andata:
// il controllo episodico (Lengyel e Dayan 2007; Blundell et al. 2016). Basta una volta per non tornarci più, o per tornarci.
export const EPI_MAX = 64
const OBLIO = 0.995 // per ora vissuta: dopo una settimana un ricordo pesa meno della metà
const insieme = (f: Record<string, number>) => { const t: number[] = []; for (const [k, v] of Object.entries(f)) if (v > 0.3) { const i = TRATTI.indexOf(k); if (i >= 0) t.push(i) } return t }
// Il ricordo non è un punteggio: è quello che è successo (al forno mi è passata la fame). Si rivaluta con i bisogni di
// adesso, come il modello: a pancia piena il ricordo del pane non attira
export function ricorda(c: Corpo, a: string, f: Record<string, number>, bis?: Record<string, number>): { v: number; conf: number; media: number } {
  const E = c.epi; if (!E?.length) return { v: 0, conf: 0, media: 0 }
  const F = oggi(c).fen, vale = (e: Ricordo) => { if (!e.x || !bis) return e.R; let v = 0; for (let j = 0; j < e.x.length; j += 2) { const i = e.x[j], q = e.x[j + 1], b = bis[PULSIONI[i]] ?? 0; v += q < 0 ? Math.min(-q, b) * b * F.gp[i] * 2 : -q * F.gn[i] } return v }
  const t = new Set(insieme(f)), ora = c.ore ?? 0; let sw = 0, sv = 0
  for (const e of E) { if (e.a !== a) continue; let com = 0; for (const i of e.t) if (t.has(i)) com++
    const sim = com / Math.max(1, t.size + e.t.length - com); if (sim < 0.2) continue
    const w = sim * sim * OBLIO ** (ora - e.o) * (0.2 + (e.s ?? Math.abs(e.R))); sw += w; sv += w * vale(e) } // quello che ha pesato si ricorda di più
  if (!sw) return { v: 0, conf: 0, media: 0 }
  const conf = sw / (sw + 0.5); return { v: (sv / sw) * conf, conf, media: sv / sw }
}
function scriviRicordo(c: Corpo, f: Record<string, number>, a: string, R: number, sorpresa: number, x?: number[]) {
  const E = (c.epi ??= []), ora = c.ore ?? 0, sal = Math.max(Math.abs(R), Math.abs(sorpresa)), e: Ricordo = { t: insieme(f), a, R: r3(R), o: ora, s: r3(sal), ...(x?.length ? { x } : {}), ...(Math.abs(sorpresa) > 0.2 ? { d: r3(sorpresa) } : {}) }
  if (E.length < EPI_MAX) { E.push(e); return }
  // si dimentica il ricordo che pesa meno adesso (poco forte e vecchio). Una delusione colpisce quanto un premio
  let j = 0, m = 1e9; E.forEach((x, i) => { const p = (x.s ?? Math.abs(x.R)) * OBLIO ** (ora - x.o); if (p < m) { m = p; j = i } }); if (sal > m) E[j] = e
}

/** quello che la mente crede di un'azione, pesato da quanto adesso servirebbe: la cultura che spinge */
export function cultura(M: Mente | undefined, k: string, bis: Record<string, number>): Voce | null {
  if (!M) return null; let v = 0, best = 0, chi: string | undefined, p: Pulsione | undefined
  for (const q of PULSIONI) { const cr = M.cr[`${k}|contro|${PAROLA_P[q]}`]; if (!cr) continue; const x = cr.w * cr.c * intensita(bis[q] ?? 0) * 0.8; v += x; if (x > best) { best = x; chi = cr.da; p = q } }
  const vb = M.cr[`${k}|vale|bene`]; if (vb) { const x = vb.w * vb.c * 0.25; v += x; if (x > best) { best = x; chi = vb.da; p = undefined } }
  return v ? { v, chi, p } : null
}
// ── Psi: certezza, competenza e i modulatori (Dörner; Bach 2009) ───────────────────────────────────────────────────
// Oltre ai bisogni del corpo ce ne sono due della mente: la certezza (il mondo fa quello che mi aspetto) e la competenza
// (quello che faccio riesce). La prima sale con le previsioni sbagliate, la seconda con le delusioni; scendono quando
// le cose tornano. Non sono pulsioni a sé: cambiano il modo di pensare. L'attivazione (quanto si è accesi) sale con il
// bisogno più urgente e con questi due; da accesi si pianifica meno (il livello di risoluzione cala); da frustrati si
// esplora meno e si torna a quello che riesce. La soglia di selezione di Psi (cambiare meno idea da accesi) sulle scelte
// d'ora in ora l'ho provata e toglie (le prove T3 e T8 peggiorano): la perseveranza resta quella che cede alla delusione.
export function psi(c: Corpo, bis: Record<string, number>) {
  const P = c.ps ?? { cert: 0, comp: 0 }, urg = Math.max(0, ...PULSIONI.map(p => intensita(bis[p] ?? 0)))
  const att = clamp(Math.max(urg, P.cert * 0.5, P.comp * 0.5))
  return { att, cert: P.cert, comp: P.comp, risoluzione: 1 - att, esplora: 1 - 0.4 * P.comp }
}
/** come si sente, letto dai modulatori: è la configurazione che fa l'emozione, non una variabile a sé */
export function umore(c: Corpo, bis: Record<string, number>): 'calmo' | 'ansioso' | 'frustrato' | 'curioso' | 'teso' {
  const m = psi(c, bis); if (m.comp > 0.5) return 'frustrato'; if (m.cert > 0.5) return m.att > 0.6 ? 'ansioso' : 'curioso'; if (m.att > 0.7) return 'teso'
  const lp = Object.values(c.ogg).some(S => (S.es ?? 0) - (S.e ?? 0) > 0.05); return lp ? 'curioso' : 'calmo'
}

// ── la mappa e il piano: pensare due ore avanti ──────────────────────────────────────────────────────────────────
// Si impara guardando: dopo un'azione, dove ci si trova (t); stando in un luogo, che cosa c'è lì a portata di mano (av).
// Poi, prima di scegliere, per le opzioni migliori si immagina anche l'ora dopo: dove porterà, con che bisogni ci si
// arriverà (quelli di adesso, meno quello che l'azione toglie, più quello che fa salire e che cresce da solo), e la cosa
// migliore che lì si potrà fare. È la ricerca in avanti fermata alle foglie dai valori di un passo (Keramati et al. 2016,
// «plan-until-habit»; Dyna, Sutton 1990); il valore della seconda ora dipende dai bisogni di adesso, quindi cambia subito
// quando cambiano (Daw et al. 2011). Costa poco: ogni opzione per le cose possibili nel luogo dove porta.
export const GAMMA = 0.7 // la lungimiranza di partenza; ognuno ha la sua nel gene del cervello (lungi), e la passa ai figli
/** quanto si è ancora giovani (1 appena nati, metà dopo 20 giorni vissuti): da giovani si esplora e si impara di più,
 * poi si va più per quello che si sa (Gopnik 2020: l'infanzia come fase di esplorazione) */
const giov = (c: Corpo) => Math.exp(-(c.ore ?? 0) / (24 * 29))
const luogoDiTratti = (f: Record<string, number>) => { for (const k in f) if (k.startsWith('l:')) return k.slice(2); return '' }
function guardaMappa(c: Corpo, f: Record<string, number>, cand: Candidato[], uA?: string) {
  const L = luogoDiTratti(f); if (!L) return
  const M = (c.mappa ??= { t: {}, av: {} })
  if (uA && uA !== 'programma') { const t = (M.t[uA] ??= {}); t[L] = (t[L] ?? 0) + 1 }
  const av = (M.av[L] ??= {}); for (const k of cand) if (k.a !== 'programma' && k.dist < 0.02) av[k.a] = Math.min(50, (av[k.a] ?? 0) + 1)
}
function dove(M: Mappa, a: string): string | undefined { const t = M.t[a]; if (!t) return; let b: string | undefined, m = 1; for (const [k, n] of Object.entries(t)) if (n > m) { m = n; b = k } return b }

export function decidi(c: Corpo, cand: Candidato[], voce: (a: string) => Voce | null, bis: Record<string, number>): Scelta {
  const T = oggi(c), F = T.fen, cred = 0.5 + F.car[0] / 255
  if (MODO === 'giornata' || !cand.length) { c.ult = 'programma'; T.prev = undefined; return { a: 'programma', tipo: 'programma' } }
  if (MODO === 'caso') { const k = cand[Math.floor(rnd(c) * cand.length)]; c.ult = k.a; T.prev = undefined; return { a: k.a, tipo: k.a === 'programma' ? 'programma' : 'istinto' } }
  let best = cand[0]?.a ?? 'programma', bv = -1e9, info = { sb: 0, si: 0, sc: 0, nov: 0, per: 0, cu: null as Voce | null, im: 0, ip: undefined as Pulsione | undefined, ep: 0, pg: 0 }
  const prevede = MODO === 'pieno' || MODO === 'nosogno', fascia = fasciaDi(T.feats), P0 = prevede ? priore(c) : undefined
  if (prevede) guardaMappa(c, T.feats, cand, T.uA)
  const Psi = prevede ? psi(c, bis) : null
  const tutti: { a: string; s: number; info: typeof info; poi?: string; fm: number }[] = []
  for (const k of cand) {
    let sb = 0, si = 0
    for (let ci = 0; ci < T.att.length; ci++) { const x = T.att[ci]; if (!x) continue; const C = c.c[ci], w = C.w[k.a]?.[0]; if (!w) continue; if (C.o) si += x * w; else sb += x * w }
    const cu = k.a === 'programma' || MODO === 'stretta' ? null : voce(k.a), sc = (cu?.v ?? 0) * F.cer.ascolto * cred
    const nov = k.a !== 'programma' && !c.ogg[k.a]?.n ? 0.12 * F.cer.curio : 0
    // la perseveranza tiene fermo quello che si sta facendo, non quello che delude: dopo un'ora andata peggio del previsto
    // la voglia di rifarlo cala (la soglia di selezione di Psi, Dörner; vince-resta, perde-cambia)
    const per = k.a === c.ult ? F.cer.persist * 0.25 * (prevede ? Math.exp(Math.min(0, T.delu ?? 0) * 6) : 1) : 0
    // l'immaginazione prende il posto dell'abitudine in proporzione a quanto si fida della sua previsione: dove il modello
    // sa, decide lui; dove non sa, restano l'abitudine e gli istinti
    const I = prevede && k.a !== 'programma' ? immagina(c, k.a, bis, fascia, P0) : { v: 0, fid: 0, p: undefined }
    // la memoria: com'è andata le altre volte che l'ho fatto in una situazione come questa
    const E = prevede ? ricorda(c, k.a, T.feats, bis) : { v: 0, conf: 0, media: 0 }
    // la curiosità per quello che non si sa ancora bene: si va a vedere dove la stima è incerta
    // la curiosità va dove si sta imparando (il progresso: l'errore che scende), non dove si sbaglia e basta: una cosa a caso
    // non si impara mai e smette di attirare (Oudeyer, Kaplan e Hafner 2007; il «televisore rumoroso»). Solo a bisogni quieti
    const SO = c.ogg[k.a], inc = prevede && SO?.n ? 0.5 * F.cer.curio * Math.max(0, (SO.es ?? 0) - (SO.e ?? 0)) * Psi!.esplora : 0
    // previsione e ricordo stimano la stessa cosa (quanto mi farà bene quest'ora): non si sommano, si fondono, ciascuno
    // pesato da quanto ci si fida (Daw, Niv e Dayan 2005). Sommati, il familiare varrebbe due volte
    // Anche l'abitudine è una stima della stessa cosa, imparata a forza di ripetere: entra nella fusione solo per le azioni che
    // ha visto abbastanza (per quelle mai fatte non sa niente, e il suo zero non vuol dire «non serve»)
    // seguire la giornata non è un oggetto: non si immagina né si ricorda, il suo valore resta quello imparato
    const prog0 = k.a === 'programma'
    const nA = c.ogg[k.a]?.n ?? 0, wh = prevede ? 0.5 * Math.min(1, nA / 5) / (1 + 8 * (c.ogg[k.a]?.e ?? 0)) : 0
    const wm = prevede ? 0.3 + I.fid : 0, we = E.conf * 1.5 * F.cer.memo, W = wm + we + wh
    // il valore non si legge, si campiona: tanto più largo quanto meno si sa (Thompson 1933; come esplorano persone e animali,
    // Gershman 2018). Così una cosa poco conosciuta ogni tanto sembra la migliore e si va a vedere
    // Ma chi si è scottato non esplora lì: l'incertezza su un costo (paura, dolore) frena invece di attirare, tanto più nei prudenti
    const costo = (c.ogg[k.a]?.su ?? []).reduce((t, x, i) => t + x * F.gn[i], 0)
    // tanto più largo quanto meno ci si fida della propria previsione (poche prove, errori grandi, tempo passato): in un mondo
    // che cambia anche una cosa rumorosa va ricontrollata; la curiosità per il progresso, sopra, non si incanta col rumore
    const sigma = prevede && !prog0 ? (1 + giov(c)) * 0.25 * F.cer.curio / 0.3 * (1 - Math.min(1, I.fid)) / (1 + 10 * costo) * (1 - 0.5 * F.car[3] / 255) * Psi!.esplora : 0
    const val = W ? (wm * I.v + we * E.media + wh * sb) / W + sigma * gaussC(c) : 0
    const prog = prog0
    const im = prog ? 0 : W ? val * wm / W : 0, ep = prog ? 0 : W ? val * we / W : 0, sbm = prevede && !prog ? (W ? val * wh / W : 0) : sb
    const s = sbm + si + sc + nov + inc + per + im + ep + (rnd(c) - 0.5) * 0.15 * F.cer.curio - k.dist * 0.15
    SPIA?.(k.a, { abitudine: sbm, istinto: si, detto: sc, novita: nov + inc, persevera: per, immagina: im, ricordo: ep, distanza: -k.dist * 0.15, totale: s })
    tutti.push({ a: k.a, s, info: { sb: sbm, si, sc, nov: nov + inc, per, cu, im, ip: I.p, ep, pg: 0 }, poi: undefined as string | undefined, fm: prog || !W ? 0.5 : wm / W })
  }
  // il piano: per ogni opzione, l'ora dopo
  let poi: string | undefined
  if (prevede && c.mappa && Psi!.risoluzione > 0.1) { // da troppo accesi non si pensa avanti
    const M = c.mappa
    // ogni opzione ha la sua ora dopo (anche rifare la stessa cosa, anche la giornata in programma): se non so dove porta,
    // penso di restare qui. Altrimenti chi ha un futuro immaginato vince su chi non ce l'ha
    const qui = luogoDiTratti(T.feats)
    // e più in là: quanto vale arrivare in un luogo, contando anche dove si può andare da lì (fino a tre ore avanti: una
    // iterazione del valore sui luoghi della mappa, con i bisogni di adesso). Le opzioni sono «andare in quel posto»
    // (Sutton, Precup e Singh 1999); così si fa una strada che da sola non toglie niente, perché porta dove serve
    const V0: Record<string, number> = {}, VA: Record<string, string> = {}
    for (const [L, ys] of Object.entries(M.av)) { let m = 0; for (const [y, n] of Object.entries(ys)) { if (n < 2 || !c.ogg[y]?.n) continue; const v = immagina(c, y, bis, fascia).v; if (v > m) m = v } V0[L] = m }
    let V = { ...V0 }
    for (let k = 0; k < 2; k++) { const V2 = { ...V0 }
      for (const [L, ys] of Object.entries(M.av)) for (const [y, n] of Object.entries(ys)) { if (n < 2) continue; const L2 = dove(M, y); if (!L2 || L2 === L || L2 === qui) continue; /* tornare qui non aggiunge niente: da qui lo posso fare subito */ const v = F.cer.lungi * (V[L2] ?? 0); if (v > V2[L]) { V2[L] = v; VA[L] = y } }
      V = V2 }
    for (const x of tutti) {
      const L = (x.a !== 'programma' && dove(M, x.a)) || qui; if (!L) continue
      const S = c.ogg[x.a], D = S ? previsto(S, fascia) : undefined
      const b2: Record<string, number> = {}; PULSIONI.forEach((p, i) => { b2[p] = clamp((bis[p] ?? 0) - (D?.[i] ?? 0) + (S?.su?.[i] ?? 0) + Math.max(0, F.cresce[i])) })
      let m = 0, a2: string | undefined
      for (const [y, n] of Object.entries(M.av[L] ?? {})) { if (n < 2 || !c.ogg[y]?.n) continue; const v = immagina(c, y, b2, fascia).v; if (v > m) { m = v; a2 = y } }
      // conta solo quello che la seconda ora aggiunge a quello che si potrebbe fare comunque da qui (il valore di stare lì)
      // se da lì si arriva più lontano a qualcosa di meglio, vale quello (e il «così dopo» è la strada)
      if ((V[L] ?? 0) > m * 1.0001 && VA[L]) { m = V[L]; a2 = VA[L] }
      if (a2) { const g = F.cer.lungi * m * x.fm; /* sulla stessa scala dell'ora presente, dove la previsione pesa per la sua parte */ x.s += g; if (a2 !== x.a) { x.info.pg = g; x.poi = a2 } SPIA?.(x.a, { piano: g }) }
    }
  }
  for (const x of tutti) if (x.s > bv) { bv = x.s; best = x.a; info = x.info; poi = x.poi }
  T.uA = best
  c.ult = best
  T.prev = best === 'programma' ? undefined : info.im
  if (best === 'programma') return { a: best, tipo: 'programma' }
  const voci: [Scelta['tipo'], number][] = [['corpo', info.sb], ['istinto', info.si], ['detto', info.sc], ['curiosita', info.nov], ['abitudine', info.per], ['previsto', info.im], ['ricordo', Math.max(0, info.ep)], ['piano', info.pg]]
  const tipo = voci.sort((x, y) => y[1] - x[1])[0][0]
  if (tipo === 'piano') return { a: best, tipo, poi }
  if (tipo === 'previsto') return c.ogg[best]?.n && info.ip ? { a: best, tipo, p: info.ip } : { a: best, tipo: 'curiosita' } // su una cosa mai fatta non si prevede: si è curiosi
  if (tipo === 'detto') return { a: best, tipo, chi: info.cu?.chi, p: info.cu?.p }
  if (tipo === 'corpo') { const S = c.ogg[best]; let p: Pulsione | undefined, m = 0; if (S) PULSIONI.forEach((q, i) => { const x = S.d[i] * (0.2 + intensita(bis[q] ?? 0)); if (x > m) { m = x; p = q } }); return { a: best, tipo: p ? 'corpo' : 'istinto', p } }
  return { a: best, tipo }
}

// ── l'ora: prima si guarda, poi si vive, poi il corpo fa i conti ────────────────────────────────────────────────────
export function inizioOra(c: Corpo, bis: Record<string, number>) { oggi(c).pre = PULSIONI.map(p => bis[p] ?? 0) }
export function cresce(c: Corpo, p: Pulsione) { return oggi(c).fen.cresce[iP(p)] }
/** un oggetto inietta sostanze (il caffè, il vino, le erbe) */
export function inietta(c: Corpo, s: Partial<Record<string, number>>) { for (const [k, x] of Object.entries(s)) { const i = iS(k as Sost); if (i >= 0) c.s[i] = clamp(c.s[i] + (x ?? 0)) } }
/** chi è legato si contagia: l'adrenalina e la gioia passano, e lo stare insieme fa legame */
export function contagio(a: Corpo, b: Corpo, aff: number) {
  const k = clamp(aff) * 0.25
  for (const s of ['adrenalina', 'premio'] as Sost[]) { const i = iS(s), m = (a.s[i] + b.s[i]) / 2; a.s[i] += (m - a.s[i]) * k; b.s[i] += (m - b.s[i]) * k }
  const l = iS('legame'); a.s[l] = clamp(a.s[l] + 0.1 * aff); b.s[l] = clamp(b.s[l] + 0.1 * aff)
}
export type FineOra = { aria?: number[]; emetti?: (k: number, x: number) => void; azione: string; usato?: string; nuovo?: boolean }
/** la chimica dell'ora, il premio, e l'apprendimento. Restituisce quanto l'ora è andata meglio (o peggio) del solito:
 * è su questo che si lega a chi c'era */
export function fineOra(c: Corpo, bis: Record<string, number>, o: FineOra): number {
  const T = oggi(c), F = T.fen, N = SOST.length
  // le sostanze decadono (i fondatori non invecchiano)
  for (let i = 0; i < N; i++) if (SOST[i] === 'eta') { if (!c.fond) c.s[i] *= F.vita.fEta } else c.s[i] *= F.mv[i]
  if (o.nuovo) c.s[iS('novita')] = clamp(c.s[iS('novita')] + 0.6 * (0.5 + F.cer.curio))
  // i canali: recettori ed emettitori
  const val = (k: number) => (k < S0 ? bis[PULSIONI[k]] ?? 0 : k < A0 ? c.s[k - S0] ?? 0 : o.aria?.[k - A0] ?? 0)
  const dP = PULSIONI.map(() => 0), dS = SOST.map(() => 0)
  for (const [src, dst, th, g, fl] of F.can) {
    let v = val(src); if (fl & 1) v = 1 - v; const y = v - th / 255; if (y <= 0) continue
    let out = (fl & 2 ? g / 255 : y * g / 255) * 0.3; if (fl & 4) out = -out
    if (dst < PULSIONI.length) dP[dst] += out; else if (dst >= S0 && dst - S0 < N) dS[dst - S0] += out; else if (dst >= A0 && dst - A0 < ARIA.length) o.emetti?.(dst - A0, out)
  }
  PULSIONI.forEach((p, i) => { if (dP[i]) bis[p] = clamp((bis[p] ?? 0) + dP[i]) }); dS.forEach((x, i) => { if (x) c.s[i] = clamp(c.s[i] + x) })
  for (const [A, B, C2, h] of F.rea) { if (c.fond && (A === cS('eta') || B === cS('eta'))) continue; const a = c.s[A - S0] ?? 0, b = B === NO ? 1 : c.s[B - S0] ?? 0, q = Math.min(a, b) * (1 - fattore(h)); if (q <= 0) continue
    c.s[A - S0] -= q; if (B !== NO && B - S0 < N) c.s[B - S0] -= q; if (C2 !== NO && C2 - S0 < N) c.s[C2 - S0] = clamp(c.s[C2 - S0] + q) }
  // premio e punizione: il calo di un bisogno vale quanto era forte; la crescita naturale non punisce, gli eventi sì
  let pr = 0, pu = 0
  PULSIONI.forEach((p, i) => { const d = (bis[p] ?? 0) - (T.pre[i] ?? 0); if (d < 0) pr += -d * (T.pre[i] ?? 0) * F.gp[i] * 2; else if (d > 0) pu += d * F.gn[i] })
  pr += c.s[iS('novita')] * 0.15 * F.cer.curio // la curiosità è un premio a sé
  const iPr = iS('premio'), iPu = iS('punizione')
  c.s[iPr] = clamp(c.s[iPr] + pr); c.s[iPu] = clamp(c.s[iPu] + pu)
  const R = c.s[iPr] - c.s[iPu], ora = pr - pu
  c.ore = (c.ore ?? 0) + 1
  // la misura dell'ora (e di quanto l'immaginazione ci aveva preso: il premio dei bisogni previsto contro quello avuto)
  MISURA.ore++; MISURA.premio += ora
  { let m = 0, sof = 0; PULSIONI.forEach((p, i) => { const x = bis[p] ?? 0; m += x; MISURA.per[i] += x; if (x > 0.8) { sof = 1; MISURA.alto[i]++ } }); MISURA.bisogno += m / PULSIONI.length; MISURA.soffre += sof }
  let deluM: number | undefined
  if (T.prev !== undefined) { let rel = 0; PULSIONI.forEach((p, i) => { const d = (T.pre[i] ?? 0) - (bis[p] ?? 0); if (d > 0) rel += d * (T.pre[i] ?? 0) * F.gp[i] * 2 }); MISURA.previste++; MISURA.errore += Math.abs(rel - T.prev); if (T.prev > 0) MISURA.immaginate++; deluM = rel - T.prev; T.prev = undefined }
  // il merito va a quello che si è fatto davvero (l'oggetto usato), non alla decisione di seguire la giornata: la fedeltà
  // alla giornata resta un istinto ereditato, e gli oggetti imparano anche quando si usano perché era in programma
  const az = o.usato ?? o.azione
  // la novità apre la plasticità (come la dopamina)
  const lr = F.cer.lr * (1 + 2 * c.s[iS('novita')]) * (1 + 0.5 * giov(c))
  // le tracce di prima: un premio che arriva adesso tocca anche quello che si è fatto un'ora o due fa
  for (const [k, e] of T.tr) { const e2 = e * F.cer.fTr; if (e2 < 0.02) { T.tr.delete(k); continue } T.tr.set(k, e2)
    if (Math.abs(ora) < 0.02) continue; const j = k.indexOf('|'), C = c.c[+k.slice(0, j)]; if (!C?.f.length) continue; const w = (C.w[k.slice(j + 1)] ??= [0, 0]); w[0] = clamp(w[0] + lr * 0.3 * ora * e2, -1, 1) }
  // l'azione di quest'ora: il cervello impara a prevedere il premio che dà, in questa situazione (regola delta)
  let pred = 0; for (let ci = 0; ci < c.c.length; ci++) { const x = T.att[ci]; if (x) pred += x * (c.c[ci].w[az]?.[0] ?? 0) }
  if (deluM !== undefined) { const P = (c.ps ??= { cert: 0, comp: 0 }); P.cert = r3(clamp(P.cert + 0.15 * (Math.min(1, Math.abs(deluM) * 3) - P.cert))); P.comp = r3(clamp(P.comp + 0.15 * (Math.min(1, Math.max(0, -deluM) * 4) - P.comp))) }
  T.delu = deluM ?? ora - pred // la delusione (o la sorpresa bella) di quest'ora
  for (let ci = 0; ci < c.c.length; ci++) { const x = T.att[ci] ?? 0; T.trc[ci] = Math.max((T.trc[ci] ?? 0) * F.cer.fTr, x); if (!x) continue
    const w = (c.c[ci].w[az] ??= [0, 0]); w[0] = clamp(w[0] + lr * (ora - pred) * x, -1, 1); const k = ci + '|' + az; T.tr.set(k, Math.max(T.tr.get(k) ?? 0, x)) }
  for (const C of c.c) for (const a in C.w) { const w = C.w[a]; w[0] = w[1] + (w[0] - w[1]) * F.cer.fRil }
  // la forza dei concetti: cresce in chi era acceso prima di qualcosa che conta (bello o brutto), cala per atrofia.
  // L'atrofia corre solo quando le celle libere sono poche (il regolatore omeostatico di C1, qui in una riga)
  const liberi = c.c.reduce((n, C) => n + (C.f.length ? 0 : 1), 0), ash = clamp(1 - liberi / Math.max(1, c.c.length * 0.15))
  c.c.forEach((C, ci) => { if (!C.f.length) return
    C.s = clamp(C.s + 0.3 * Math.abs(R) * (T.trc[ci] ?? 0) - 0.004 * ash * F.cer.atrofia)
    if (C.s <= 0) { c.c[ci] = vuoto(); T.trc[ci] = 0; for (const k of [...T.tr.keys()]) if (k.startsWith(ci + '|')) T.tr.delete(k) } })
  // la migrazione: un premio (o un dolore) forte fa nascere un concetto dalla situazione che l'ha preceduto
  T.ep.push({ f: T.feats, a: az, R: ora })
  const d0 = (i: number) => (F.cresce[i] > 0 ? 0 : F.cresce[i]) // quello che sale da solo non è merito né colpa dell'azione
  // un episodio si scrive quando sorprende (il premio era diverso da quello atteso) o quando pesa
  if (az !== 'programma' && (Math.abs(ora - pred) > 0.2 || Math.abs(ora) > 0.35)) scriviRicordo(c, T.feats, az, ora, ora - pred, PULSIONI.flatMap((p, i) => { const d = (bis[p] ?? 0) - (T.pre[i] ?? 0) - (d0(i)); return Math.abs(d) > 0.03 ? [i, r3(d)] : [] }))
  if (Math.abs(ora) > 0.25) recluta(c, T, ora, lr)
  // quello che l'oggetto ha fatto davvero: la memoria del corpo, da cui la mente prende le sue credenze
  // Il passo è un guadagno di Kalman: grande quando il corpo è incerto, piccolo quando sa; una sorpresa (un errore molto
  // più grande del solito) riapre l'incertezza, così quando il mondo cambia si reimpara in fretta (Gershman 2015; Behrens
  // et al. 2007). Prima il passo era 1/n fino a un decimo, uguale per tutto.
  if (o.usato) { const S = (c.ogg[o.usato] ??= { n: 0, r: 0, d: PULSIONI.map(() => 0) }); S.n++
    const oss = PULSIONI.map((p, i) => Math.max(0, (T.pre[i] ?? 0) - (bis[p] ?? 0))), fa = fasciaDi(T.feats), D = previsto(S, fa)
    const sal = PULSIONI.map((p, i) => Math.max(0, (bis[p] ?? 0) - (T.pre[i] ?? 0) - Math.max(0, F.cresce[i]))) // salito oltre la crescita naturale
    let ro = 0, rp = 0; PULSIONI.forEach((_, i) => { const w = (T.pre[i] ?? 0) * F.gp[i] * 2; ro += oss[i] * w - sal[i] * F.gn[i]; rp += Math.min(D[i], T.pre[i] ?? 0) * w - (S.su?.[i] ?? 0) * F.gn[i] })
    const err = S.n > 1 ? Math.abs(ro - rp) : 0, e0 = S.e ?? err
    let P = (S.p ?? 1) + 0.002; if (S.n > 3 && err > 0.1 && err > 3 * e0) P += 0.3
    const k = P / (P + 0.05); S.p = r3((1 - k) * P); if (S.n > 1) { S.e = r3(e0 + 0.2 * (err - e0)); S.es = r3((S.es ?? e0) + 0.04 * (S.e - (S.es ?? e0))) }
    S.r += k * (ora - S.r); PULSIONI.forEach((_, i) => { S.d[i] += k * (oss[i] - S.d[i]) })
    if (S.su || sal.some(x => x > 0.01)) { const su = (S.su ??= PULSIONI.map(() => 0)); PULSIONI.forEach((_, i) => { su[i] = r3(su[i] + k * (sal[i] - su[i])) }) }
    const mu = (c.mu ??= PULSIONI.map(() => 0)); PULSIONI.forEach((_, i) => { mu[i] = r3(mu[i] + 0.03 * (sal[i] - mu[i])) })
    S.u = c.ore
    if (fa >= 0) { const fn = (S.fn ??= [0, 0, 0, 0]), fb = (S.fb ??= [null, null, null, null]); fn[fa]++; const b = (fb[fa] ??= [...oss]); const kb = Math.max(k, 1 / fn[fa]); PULSIONI.forEach((_, i) => { b[i] += kb * (oss[i] - b[i]) }) } }
  const scarto = ora - (c.mr ?? 0); c.mr = r3((c.mr ?? 0) + 0.02 * scarto)
  return scarto
}
function recluta(c: Corpo, T: Oggi, R: number, lr: number) {
  const libero = c.c.findIndex(C => !C.f.length); if (libero < 0) return
  const ep = T.ep.length > 1 && rnd(c) < 0.5 ? T.ep[T.ep.length - 2] : T.ep[T.ep.length - 1], e = ep === T.ep[T.ep.length - 1] ? 1 : T.fen.cer.fTr
  const tr = Object.entries(ep.f).filter(([, v]) => v > 0.2); if (!tr.length) return
  const n = 1 + Math.floor(rnd(c) * Math.min(3, tr.length)), f: string[] = []
  const b = tr.filter(([k]) => k.startsWith('b:')).sort((x, y) => y[1] - x[1])[0]; if (b && rnd(c) < 0.7) f.push(b[0]) // un bisogno forte c'entra quasi sempre
  while (f.length < n) { const [k] = tr[Math.floor(rnd(c) * tr.length)]; if (!f.includes(k)) f.push(k); else if (f.length >= tr.length) break }
  f.sort(); if (c.c.some(C => C.f.join() === f.join())) return
  const x = attiva({ f, s: 1, o: 0, w: {} }, ep.f)
  c.c[libero] = { f, s: 0.45, o: 0, w: { [ep.a]: [clamp(lr * R * x * e * 2, -1, 1), 0] } }
  T.trc[libero] = x * e; T.tr.set(libero + '|' + ep.a, x * e)
}
function sognaIstinto(c: Corpo, T: Oggi, I: Ist) {
  if (!I.f.length) return
  const f = [...I.f].sort(); let ci = c.c.findIndex(C => C.f.join() === f.join())
  if (ci < 0) { ci = c.c.findIndex(C => !C.f.length); if (ci < 0) { let m = 2; c.c.forEach((C, i) => { if (C.s < m) { m = C.s; ci = i } }) } c.c[ci] = { f, s: 1, o: 1, w: {} } }
  const C = c.c[ci], w = (C.w[I.a] ??= [0, 0])
  for (let k = 0; k < 12; k++) w[0] = clamp(w[0] + T.fen.cer.lr * I.segno * I.liv, -1, 1) // dodici ore di sogno: la stessa regola della veglia
  if (Math.abs(w[0]) > Math.abs(w[1])) w[1] = w[0] // e un consolidamento che l'esperienza normale non ha
  C.s = Math.max(C.s, 1)
}

// ── la notte ───────────────────────────────────────────────────────────────────────────────────────────────────────
export type Sogno = { stadio?: number; muore?: boolean; credenze: string[]; smentiti: string[] }
export function sogno(c: Corpo, o: { g: number; mente?: Mente; stima?: (id: string, d: number) => void; persona?: (id: string) => boolean }): Sogno {
  const T = oggi(c), F = T.fen, out: Sogno = { credenze: [], smentiti: [] }
  // 1. la giornata rivista: ogni ora riceve quello che è venuto dopo, meno quello che sarebbe arrivato comunque
  const ep = MODO === 'nosogno' ? [] : T.ep, G = ep.map((_, t) => { let s = 0, g = 1; for (let k = t; k < Math.min(ep.length, t + 6); k++) { s += g * ep[k].R; g *= 0.7 } return s })
  const media = G.reduce((a, b) => a + b, 0) / (G.length || 1), lr = F.cer.lr * F.cer.sogno
  ep.forEach((e, t) => { const A = G[t] - media; if (Math.abs(A) < 0.05) return
    for (const C of c.c) { const x = attiva(C, e.f); if (!x) continue; const w = (C.w[e.a] ??= [0, 0]); w[0] = clamp(w[0] + lr * A * x * 0.5, -1, 1) } })
  // 1b. il ripasso con priorità: dai ricordi di tutta la vita, prima quelli che i concetti prevedono peggio (Mattar e Daw
  // 2018: si ripassa dove ripassare cambierebbe di più quello che si fa). Così gli episodi entrano piano nella corteccia
  // senza cancellare il resto (l'apprendimento intercalato dei sistemi complementari)
  if (MODO !== 'nosogno' && c.epi?.length) {
    const Fs = c.epi.map(e => { const f: Record<string, number> = {}; for (const i of e.t) f[TRATTI[i]] = 1; let p = 0; for (const C of c.c) { const x = attiva(C, f); if (x) p += x * (C.w[e.a]?.[0] ?? 0) } return { e, f, d: e.R - p } })
    for (const { e, f, d } of Fs.sort((x, y) => Math.abs(y.d) - Math.abs(x.d)).slice(0, 8)) { if (Math.abs(d) < 0.05) break
      for (const C of c.c) { const x = attiva(C, f); if (!x) continue; const w = (C.w[e.a] ??= [0, 0]); w[0] = clamp(w[0] + lr * d * x * 0.5, -1, 1) } }
  }
  // 2. il consolidamento: il breve termine passa nel lungo; i pesi quasi nulli si buttano
  for (const C of c.c) for (const a of Object.keys(C.w)) { const w = C.w[a]; w[1] += F.cer.consol * (w[0] - w[1]); if (Math.abs(w[0]) < 0.01 && Math.abs(w[1]) < 0.01) delete C.w[a] }
  // 3. l'età: si cambia stadio, e gli istinti del nuovo stadio si sognano
  const eta = c.s[iS('eta')], st = c.fond ? c.st : stadioDi(F, eta)
  if (st > c.st) { c.st = st; out.stadio = st; const T2 = oggi(c); for (const I of T2.fen.ist) if (I.st === st) sognaIstinto(c, T2, I) }
  if (!c.fond && eta < F.vita.morte) out.muore = true
  // 4. il corpo insegna alla mente. Prima si verifica quello che altri avevano detto: chi aveva ragione sale nella stima
  if (o.mente) {
    const M = o.mente
    for (const [k, S] of Object.entries(c.ogg)) { if (S.n < 3) continue
      for (const [kk, cr] of Object.entries(M.cr)) { if (!kk.startsWith(k + '|') || !o.persona?.(cr.da)) continue
        const [, rr, ob] = kk.split('|'), i = PULSIONI.findIndex(p => PAROLA_P[p] === ob)
        const prova = rr === 'contro' && i >= 0 ? S.d[i] - 0.02 : rr === 'vale' ? S.r : 0; if (!prova) continue
        const giusto = Math.sign(prova) === Math.sign(cr.w); o.stima?.(cr.da, giusto ? 0.05 : -0.07); if (!giusto) out.smentiti.push(cr.da) }
      if (S.n < 4) continue
      PULSIONI.forEach((p, i) => { if (S.d[i] > 0.05) { impara(M, { s: k, r: 'contro', o: PAROLA_P[p] }, clamp(S.d[i] * 8, -1, 1), clamp(0.3 + S.n * 0.02, 0, 0.9), 'corpo', o.g); out.credenze.push(`${k}|contro|${PAROLA_P[p]}`) } })
      if (Math.abs(S.r) > 0.05) impara(M, { s: k, r: 'vale', o: 'bene' }, clamp(S.r * 4, -1, 1), clamp(0.3 + S.n * 0.02, 0, 0.9), 'corpo', o.g)
    }
  }
  // 5. si riparte: le tracce e gli episodi non si salvano; i numeri si arrotondano per la memoria
  T.ep = []; T.tr.clear(); T.trc = []
  c.s = c.s.map(r3); for (const C of c.c) { C.s = r3(C.s); for (const w of Object.values(C.w)) { w[0] = r3(w[0]); w[1] = r3(w[1]) } }
  for (const S of Object.values(c.ogg)) { S.r = r3(S.r); S.d = S.d.map(r3); if (S.fb) S.fb = S.fb.map(b => b && b.map(r3)) }
  return out
}

// ── l'aria dei luoghi: la chimica della città ──────────────────────────────────────────────────────────────────────
const ARIA_MV = [12, 4, 4, 72] // ore di mezza vita: la calma dura mezza giornata, la tensione un po' meno, l'euforia poco, la bellezza giorni
/** ogni ora: l'aria decade, e tende al fondo del luogo (la bellezza delle sue tavole, la calma dei sentieri battuti) */
export function ariaOra(A: Record<string, number[]>, fondo: Record<string, number[]>) {
  for (const a of Object.values(A)) for (let i = 0; i < ARIA.length; i++) a[i] = (a[i] ?? 0) * 0.5 ** (1 / ARIA_MV[i])
  for (const [k, f] of Object.entries(fondo)) { const a = (A[k] ??= ARIA.map(() => 0)); for (let i = 0; i < ARIA.length; i++) if ((f[i] ?? 0) > a[i]) a[i] += (f[i] - a[i]) * 0.1 }
}
export const versa = (A: Record<string, number[]>, luogo: string, k: Aria, x: number) => { const a = (A[luogo] ??= ARIA.map(() => 0)); a[iA(k)] = clamp(a[iA(k)] + x) }

// ── per il sito: quello che un abitante ha imparato, detto in chiaro ──────────────────────────────────────────────
export function corpoPerIlSito(c: Corpo | undefined, nome: (id: string) => string, detto: (a: string) => string) {
  if (!c) return null
  const F = oggi(c).fen, imparato = c.c.flatMap(C => Object.entries(C.w).map(([a, w]) => ({ C, a, w: w[1] * 0.6 + w[0] * 0.4 }))).filter(x => Math.abs(x.w) > 0.15)
    .sort((x, y) => Math.abs(y.w) * (y.C.o ? 0.6 : 1) - Math.abs(x.w) * (x.C.o ? 0.6 : 1)).slice(0, 6)
  const tr = (t: string) => t.replace(/^b:/, 'quando ha ').replace(/^h:/, 'di ').replace(/^l:/, 'in ').replace(/^c:/, 'con ').replace(/^a:/, "nell'aria ").replace(/^x:/, 'con ').replace(/^p:/, 'per ').replace(/^w:/, 'pensando a ')
  return {
    stadio: STADI[c.st], generazione: c.gn, genitori: (c.genitori ?? []).map(nome), fondatore: !!c.fond, figli: c.figli ?? 0,
    chimica: Object.fromEntries(['premio', 'punizione', 'adrenalina', 'legame', 'caffe', 'vino', 'eta'].map(k => [k, r3(c.s[iS(k as Sost)])])),
    imparato: imparato.map(x => `${x.C.f.map(tr).join(' e ')} → ${x.w >= 0 ? '' : 'non '}${detto(x.a)} (${x.w > 0 ? '+' : ''}${x.w.toFixed(2)}${x.C.o ? ', istinto' : ''})`),
    oggetti: Object.entries(c.ogg).filter(([, S]) => S.n >= 3).sort((x, y) => y[1].r - x[1].r).slice(0, 5).map(([k, S]) => ({ k, volte: S.n, premio: r3(S.r), toglie: PULSIONI.filter((_, i) => S.d[i] > 0.04).map(p => PAROLA_P[p]) })),
    concetti: c.c.filter(C => C.f.length).length + '/' + c.c.length, geni: leggiGenoma(c.gen).length, curiosita: r3(F.cer.curio),
  }
}
