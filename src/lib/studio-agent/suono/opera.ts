/**
 * Il brano intero, composto dagli abitanti. Non è un beat già fatto, non è una canzone letta da un indirizzo e non sono
 * pezzetti per tavola cuciti in fila: è UN brano, con un inizio, una forma e una fine, che chi suona decide e scrive insieme.
 *
 *  - DECIDONO INSIEME il carattere (acustico, improvvisato, ripetitivo, energico: gli assi di suono/canzone), il modo, il
 *    tempo e quanto dura. Ognuno propone col suo gusto (i geni della sua mano, acceso dal suo cervello quando c'è), chi ha
 *    più temperamento tira di più; il verbale dice chi voleva cosa.
 *  - IL TEMA lo porta chi apre: le lettere della sua opera diventano un motivo (passi nella scala) e un ritmo; si scrive
 *    una volta come periodo (domanda che resta aperta, risposta che chiude sulla tonica) e TORNA uguale ogni volta che
 *    torna la sua sezione, così si riconosce. Il secondo tema (il ritornello) lo porta un altro, e nasce dal primo: prende
 *    il suo ritmo e rovescia il suo motivo.
 *  - SI PARLANO: nella strofa la domanda la suona uno e la risposta un altro, ognuno col suo strumento; nel ritornello due
 *    voci insieme a una terza di distanza; nel ponte si passano un frammento del motivo battuta per battuta; nell'assolo
 *    improvvisa chi ama l'improvvisazione; nell'ultima ripresa suonano il tema tutti insieme.
 *  - LA FORMA è quella di suono/canzone (introduzione, strofe e ritornelli, assolo, ponte; oppure tema–assoli–tema), con le
 *    cadenze vere (la sezione chiude passando dal quinto grado alla tonica), le rullate che annunciano la sezione dopo e
 *    una chiusa scritta: l'ultima cadenza rallenta e l'accordo finale resta a suonare. Niente dissolvenza al posto della fine.
 *
 * Gli strumenti sono quelli fatti da zero di suono/canzone (pianoforte, piano elettrico, corde, sassofono a guida d'onda,
 * batteria a modi) e lo strumento che ognuno si costruisce in suono/insieme. Tutto campione per campione: gira anche in Node.
 */
import { modo, progressione, accordoDi, genomaDa, corda, piano, elettrico, fiato, amplificatore, riverbero, cassa, rullante, charleston, ride, strisciata, sub, compressore, voci, bus, mix, hz, svf,
  type Assi, type Genoma, type Accordo, type Sezione as SezC, type Bus } from './canzone'
import { strumentoDi, suona as suonaProprio, type Musicista } from './insieme'

export type { Musicista }
/** il carattere che l'assemblea può chiedere (spinge gli assi decisi insieme, non li sostituisce) */
export type Carattere = 'canto' | 'danza' | 'quiete' | 'dialogo'
export const CARATTERI: readonly Carattere[] = ['canto', 'danza', 'quiete', 'dialogo']
export type Opera = {
  L: Float32Array; R: Float32Array; sr: number; durata: number; descrizione: string[]
  bpm: number; beat: number; battute: number
  sezioni: { nome: string; da: number; a: number; chi: string[] }[]
  /** dove ogni tavola entra ed esce, sui confini delle sezioni del brano */
  tavole: { da: number; a: number }[]
  cassa: number[]; rullante: number[]; hat: number[]; battere: number[]
  energia: (t: number) => number
}

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
const rngDa = (seed: number) => { let s = seed || 1; return () => { s = Math.imul(s ^ (s >>> 15), 2246822519) ^ Math.imul(s ^ (s >>> 13), 3266489917); s ^= s >>> 16; return (s >>> 0) / 4294967296 } }
const c01 = (x: number) => Math.max(0, Math.min(1, x))
const G = (m: Musicista, k: string) => m.gusto[k] ?? 0.5

// ── decidere insieme ────────────────────────────────────────────────────────────────────────────────────────────────
const ASSI = ['acustico', 'improvvisazione', 'loop', 'energia'] as const
/** quello che ognuno vorrebbe, dal suo gusto (legge dichiarata, non tarata) */
function proposta(m: Musicista): Assi & { luce: number; lunghezza: number } {
  return {
    acustico: c01(0.25 + 0.4 * (1 - G(m, 'saturazione')) + 0.3 * G(m, 'vuoto') - 0.25 * G(m, 'forza')),
    improvvisazione: c01(0.1 + 0.35 * G(m, 'curiosita') + 0.3 * G(m, 'novita') + 0.25 * G(m, 'complessita') - 0.2 * G(m, 'ordine')),
    loop: c01(0.05 + 0.4 * G(m, 'ostinazione') + 0.25 * G(m, 'ordine') + 0.2 * G(m, 'imitazione') - 0.3 * G(m, 'novita')),
    energia: c01(0.05 + 0.4 * G(m, 'temperamento') + 0.3 * G(m, 'forza') + 0.25 * G(m, 'densita') - 0.2 * G(m, 'vuoto')),
    luce: c01(0.5 + 0.35 * (G(m, 'saturazione') - G(m, 'squilibrio')) + 0.2 * (0.5 - G(m, 'contrasto'))),
    lunghezza: c01(0.3 + 0.45 * G(m, 'vuoto') + 0.25 * G(m, 'studio') - 0.35 * G(m, 'temperamento')),
  }
}
const SPINTA: Record<Carattere, Partial<Assi>> = { canto: { improvvisazione: -0.1, loop: -0.15 }, danza: { energia: 0.25, loop: 0.2, acustico: -0.15 }, quiete: { energia: -0.3, acustico: 0.2 }, dialogo: { improvvisazione: 0.25, loop: -0.2 } }
const NOMI_ASSE: Record<typeof ASSI[number], [string, string]> = { acustico: ['elettrico', 'acustico'], improvvisazione: ['scritto', 'improvvisato'], loop: ['che si sviluppa', 'a giro fisso'], energia: ['calmo', 'energico'] }

export function decidi(M: Musicista[], r: () => number, carattere?: Carattere) {
  const P = M.map(proposta), peso = M.map(m => 0.5 + G(m, 'temperamento')), tot = peso.reduce((a, b) => a + b, 0)
  const media = (k: keyof ReturnType<typeof proposta>) => P.reduce((s, p, i) => s + p[k] * peso[i], 0) / tot
  const A = Object.fromEntries(ASSI.map(k => [k, c01(media(k) + (SPINTA[carattere ?? 'canto'][k] ?? 0) * (carattere ? 1 : 0) + (r() - 0.5) * 0.12)])) as Assi
  const verbale: string[] = []
  for (const k of ASSI) { if (M.length < 2) break
    const ord = M.map((m, i) => ({ m, v: P[i][k] })).sort((a, b) => b.v - a.v), alto = ord[0], basso = ord[ord.length - 1]
    if (alto.v - basso.v > 0.2) verbale.push(`${alto.m.chi} lo vuole ${NOMI_ASSE[k][1]}, ${basso.m.chi} ${NOMI_ASSE[k][0]}: viene ${A[k] > 0.5 ? NOMI_ASSE[k][1] : NOMI_ASSE[k][0]} (${A[k].toFixed(2)})`) }
  return { assi: A, luce: c01(media('luce') + (r() - 0.5) * 0.2), lunghezza: c01(media('lunghezza')), verbale }
}

// ── il tema ─────────────────────────────────────────────────────────────────────────────────────────────────────────
/** una nota del tema: `b` battuta dentro la sezione, `p` sedicesimo dentro la battuta, `d` durata in sedicesimi, `g` grado
 *  diatonico (0 = tonica nel registro della voce; 7 = un'ottava sopra) */
export type NotaT = { b: number; p: number; d: number; g: number }
const CELLE = [[4, 4, 4, 4], [6, 2, 4, 4], [4, 2, 2, 4, 4], [2, 2, 4, 4, 4], [8, 4, 4], [4, 4, 8], [3, 3, 2, 4, 4], [6, 2, 8], [2, 2, 2, 2, 4, 4], [4, 6, 6]]
const DENSITA_CELLA = CELLE.map(c => c.length)
/** il motivo dalle lettere di una parola: passi nella scala, piccoli (i salti sono rari), con un verso che domina */
export function motivoDi(parola: string): number[] {
  const l = Array.from(parola.toLowerCase().replace(/[^a-zà-ù]/g, '') || 'tema').slice(0, 8), h = hash(parola)
  const passi = l.map((c, i) => { const v = ((c.charCodeAt(0) * 7 + i * 3) % 9) - 4; return Math.abs(v) > 2 ? Math.sign(v) * (h >>> i & 1 ? 2 : 1) : v })
  return passi.length >= 3 ? passi : [...passi, 1, -1, 2].slice(0, 4)
}
/** due celle ritmiche per chi scrive il tema: più fitte se ama la densità, più distese se ama il vuoto */
export function ritmoDi(m: Musicista): number[][] {
  const h = hash(m.tema + '|ritmo|' + m.chi), voglia = 2.5 + 3 * G(m, 'densita') - 1.2 * G(m, 'vuoto')
  const ord = CELLE.map((c, i) => ({ c, v: Math.abs(DENSITA_CELLA[i] - voglia) + ((h >>> (i * 2)) & 3) * 0.45 })).sort((a, b) => a.v - b.v)
  return [ord[0].c, ord[1].c]
}
const TONI = (rad: number) => [rad, rad + 2, rad + 4]
const vicinoA = (g: number, toni: number[]) => { let best = g, bd = 99; for (const t of toni) for (let o = -14; o <= 14; o += 7) { const x = t + o; if (Math.abs(x - g) < bd) { bd = Math.abs(x - g); best = x } } return best }
/** scrivere un periodo di `battute`: la prima metà è la domanda (il motivo, poi il motivo trasportato in progressione, e
 *  si ferma su un grado aperto), la seconda la risposta (il motivo com'era, poi scende a chiudere sulla tonica) */
export function scriviTema(o: { battute: number; radiceA: (b: number) => number; motivo: number[]; ritmo: number[][]; alto?: number; chiude?: boolean }): NotaT[] {
  const B = Math.max(2, o.battute), meta = Math.max(1, Math.floor(B / 2)), cella = meta >= 4 ? 2 : 1, out: NotaT[] = [], alto = o.alto ?? 0
  const frase = (b0: number, n: number, partenza: number, verso: number) => { let g = partenza, k = 0
    for (let b = b0; b < b0 + n; b++) { const ri = o.ritmo[(b - b0) % o.ritmo.length]; let p = 0
      for (const d of ri) { if (p === 0) g = vicinoA(g, TONI(o.radiceA(b))); else g += o.motivo[k % o.motivo.length] * verso
        g = Math.max(-3 + alto, Math.min(10 + alto, g)); out.push({ b, p, d, g }); p += d; k++ } } return g }
  const respiro = (b: number, g: number) => out.push({ b, p: 0, d: 12, g })
  // la domanda
  const parte = 2 + alto; let g = parte
  for (let b = 0; b < meta - 1; b += cella) g = frase(b, Math.min(cella, meta - 1 - b), b === 0 ? parte : g + (b / cella) % 2, b / cella % 2 ? -1 : 1)
  const aperti = [4, 1, 6].flatMap(x => [x - 7, x, x + 7]).filter(x => x >= -3 + alto && x <= 10 + alto)
  respiro(meta - 1, aperti.sort((a, b) => Math.abs(a - g) - Math.abs(b - g))[0] ?? 4)
  // la risposta: il primo pezzo della domanda torna uguale (è così che si riconosce), poi si scende alla tonica
  const prima = out.filter(n => n.b < Math.min(cella, meta - 1))
  for (const n of prima) out.push({ ...n, b: n.b + meta })
  let gg = prima.length ? prima[prima.length - 1].g : parte, b = meta + Math.min(cella, meta - 1)
  for (; b < B - 1; b++) { const ri = o.ritmo[(b + 1) % o.ritmo.length]; let p = 0
    for (const d of ri) { const meta0 = (o.chiude === false ? 4 : 0) + alto; gg += Math.sign(meta0 - gg) * (Math.abs(meta0 - gg) > 3 ? 2 : 1) * (p === 0 ? 0 : 1); if (p === 0) gg = vicinoA(gg, TONI(o.radiceA(b))); out.push({ b, p, d, g: gg }); p += d } }
  respiro(B - 1, o.chiude === false ? 4 + alto : alto)
  return out
}

// ── chi suona cosa ──────────────────────────────────────────────────────────────────────────────────────────────────
type Lead = 'fiato' | 'chitarra' | 'pianoforte' | 'elettrico' | 'proprio'
const NOME_LEAD: Record<Lead, string> = { fiato: 'il sassofono', chitarra: 'la chitarra', pianoforte: 'il pianoforte', elettrico: 'il piano elettrico', proprio: 'lo strumento che si è costruito' }
function leadDi(m: Musicista, r: () => number): Lead {
  const v: [Lead, number][] = [['fiato', 0.3 + 0.4 * G(m, 'forza') + 0.3 * G(m, 'temperamento')], ['chitarra', 0.25 + 0.5 * G(m, 'contrasto') + 0.2 * G(m, 'forza')], ['pianoforte', 0.3 + 0.4 * G(m, 'ordine') + 0.3 * G(m, 'vuoto')],
    ['elettrico', 0.25 + 0.4 * G(m, 'saturazione') + 0.2 * G(m, 'imitazione')], ['proprio', 0.2 + 0.4 * G(m, 'novita') + 0.35 * G(m, 'complessita')]]
  return v.map(([k, x]) => [k, x + r() * 0.35] as [Lead, number]).sort((a, b) => b[1] - a[1])[0][0]
}

/** le voci: ognuno lo strumento che preferisce, ma due voci non suonano lo stesso finché ce ne sono di liberi (così,
 *  quando si rispondono, si sente chi parla) */
function assegnaLead(M: Musicista[], r: () => number): Lead[] {
  const pref = M.map(m => { const o: Lead[] = []; const r2 = () => r(); for (let k = 0; k < 5; k++) { const l = leadDi(m, r2); if (!o.includes(l)) o.push(l) }
    for (const l of ['fiato', 'chitarra', 'pianoforte', 'elettrico', 'proprio'] as Lead[]) if (!o.includes(l)) o.push(l); return o })
  const usati = new Set<Lead>(), out: Lead[] = []
  for (const p of pref) { const l = p.find(x => !usati.has(x)) ?? p[0]; usati.add(l); if (usati.size >= 5) usati.clear(); out.push(l) }
  return out
}

/** la forma. Una canzone: introduzione, strofa e ritornello, di nuovo, poi l'assolo o il ponte, l'ultimo ritornello di
 *  tutti e la chiusa (una terza strofa solo se c'è tempo; mai più di tre). Oppure, a chi improvvisa: il tema (AABA), gli
 *  assoli a turno (al massimo tre giri, l'ultimo a scambi di poche battute), il tema di nuovo e la chiusa. Le frasi sono di
 *  otto battute nei tempi lenti e di sedici in quelli veloci, così una frase dura fra i 12 e i 30 secondi. */
function forma(g: Genoma, sc: number[], secondi: number, r: () => number): SezC[] {
  const bar = 240 / g.bpm, voglio = secondi / bar, frase = g.bpm >= 125 ? 16 : 8, sez: SezC[] = []
  if (secondi < 50) return formaCorta(g, sc, voglio, r)
  const en = (ru: SezC['ruolo']) => ({ I: 0.4, A: 0.6 - 0.2 * g.contrasto, B: 0.6 + 0.4 * g.contrasto, C: 0.5, S: 0.8, O: 0.5 })[ru]
  const metti = (nome: string, ruolo: SezC['ruolo'], battute: number, accordi: Accordo[]) => { sez.push({ nome, ruolo, battute, accordi, energia: en(ruolo) }); return battute }
  const giro = g.loop > 0.6 ? progressione({ ...g, ritmoArmonico: Math.max(0.5, Math.min(1, g.ritmoArmonico)) }, sc, 2 + 2 * Math.floor(r() * 2), r) : null
  const di = (b: number, p: number) => giro ? Array.from({ length: Math.max(1, Math.round(b / giro.reduce((s, a) => s + a.battute, 0))) }, () => giro).flat() : progressione(g, sc, b, r, p)
  if (g.assoli >= 0.35 && !giro) {
    const q = g.bpm >= 140 ? 8 : 4, A = progressione(g, sc, q, r, 0), B = progressione(g, sc, q, r, 3), chorus = 4 * q
    const tema = () => { metti('tema', 'A', q, A); metti('tema', 'A', q, A); metti('tema', 'B', q, B); metti('tema', 'A', q, A) }
    tema(); const giri = Math.max(1, Math.min(3, Math.round(voglio / chorus) - 2))
    for (let k = 0; k < giri; k++) { const ultimo = k === giri - 1 && giri > 1; for (const [p] of [[A], [A], [B], [A]] as [Accordo[]][]) metti(ultimo ? 'scambio' : 'assolo', 'S', q, p) }
    tema(); return sez
  }
  const bB = g.contrasto > 0.3 ? frase : frase / 2, A = di(frase, 0), B = di(bB, 3), C = di(frase / 2, 5)
  let usate = metti('intro', 'I', Math.max(2, frase / 4), di(Math.max(2, frase / 4), 0))
  usate += metti('strofa', 'A', frase, A) + metti(giro ? 'hook' : 'ritornello', 'B', bB, B)
  usate += metti('strofa', 'A', frase, A) + metti(giro ? 'hook' : 'ritornello', 'B', bB, B)
  usate += g.assoli > 0.15 ? metti('assolo', 'S', frase / 2, A) : metti('ponte', 'C', frase / 2, C)
  if (g.contrasto > 0.5 && g.assoli > 0.15 && usate + frase / 2 + bB < voglio) usate += metti('ponte', 'C', frase / 2, C)
  if (usate + frase + 2 * bB < voglio) usate += metti('strofa', 'A', frase, A)
  metti(giro ? 'hook' : 'ritornello', 'B', bB, B)
  return sez
}

/** la forma di un reel (15–35 s): un'idea sola, detta bene. Un attacco breve, il tema, il ritornello che lo apre, e una
 *  chiusa che torna al tema: le battute si contano sui secondi, non sulle abitudini della canzone */
function formaCorta(g: Genoma, sc: number[], battute: number, r: () => number): SezC[] {
  // la chiusa la aggiunge il compositore dopo (circa 10 s): si toglie dal conto
  const tot = Math.max(5, Math.round(battute - 10 / (240 / g.bpm))), sez: SezC[] = []
  const en = (ru: SezC['ruolo']) => ({ I: 0.4, A: 0.6 - 0.2 * g.contrasto, B: 0.6 + 0.4 * g.contrasto, C: 0.5, S: 0.8, O: 0.5 })[ru]
  const intro = tot >= 12 ? 2 : 1, resto = tot - intro, a = Math.max(2, Math.round(resto * 0.4 / 2) * 2), b = Math.max(2, Math.round(resto * 0.4 / 2) * 2), c = Math.max(1, resto - a - b)
  const A = progressione(g, sc, a, r, 0), B = progressione(g, sc, b, r, 3)
  sez.push({ nome: 'intro', ruolo: 'I', battute: intro, accordi: progressione(g, sc, intro, r, 0), energia: en('I') })
  sez.push({ nome: 'tema', ruolo: 'A', battute: a, accordi: A, energia: en('A') })
  sez.push({ nome: 'ritornello', ruolo: 'B', battute: b, accordi: B, energia: en('B') })
  sez.push({ nome: 'tema', ruolo: 'A', battute: c, accordi: progressione(g, sc, c, r, 0), energia: en('A') * 0.9 })
  return sez
}

/** la forma, libera: a ogni passo uno di loro propone che cosa viene dopo (riprendere la strofa, il ritornello, un assolo,
 *  un ponte) e quanto dura, col suo gusto. Il tema apre (dopo un'introduzione, se chi apre ama il vuoto), torna almeno una
 *  volta, e ogni materiale riporta la sua armonia; la chiusa la scrive il compositore dopo. */
function formaLibera(g: Genoma, sc: number[], secondi: number, r: () => number, M: Musicista[]): SezC[] {
  const bar = 240 / g.bpm, voglio = secondi / bar, frase = g.bpm >= 125 ? 16 : 8, sez: SezC[] = [], mat = new Map<string, Accordo[]>()
  if (secondi < 50) return formaCorta(g, sc, voglio, r)
  const en = (ru: SezC['ruolo']) => ({ I: 0.4, A: 0.6 - 0.2 * g.contrasto, B: 0.6 + 0.4 * g.contrasto, C: 0.5, S: 0.8, O: 0.5 })[ru]
  const di = (x: string, b: number) => { const k = x + b; if (!mat.has(k)) mat.set(k, progressione(g, sc, b, r, ({ A: 0, B: 3, C: 5, I: 0 } as Record<string, number>)[x] ?? 0)); return mat.get(k)! }
  const metti = (nome: string, ruolo: SezC['ruolo'], battute: number, x = ruolo === 'S' ? 'A' : ruolo) => { sez.push({ nome, ruolo, battute, accordi: di(x, battute), energia: en(ruolo) + (r() - 0.5) * 0.2 }); return battute }
  const p0 = M[0], chi = () => M[Math.floor(r() * M.length)] ?? p0
  let usate = 0
  if (r() < 0.25 + 0.5 * G(p0, 'vuoto')) usate += metti('intro', 'I', Math.max(2, frase / 4))
  usate += metti('strofa', 'A', frase)
  while (usate < voglio * 0.85 && sez.length < 11) { const p = chi(), ult = sez[sez.length - 1].ruolo
    const w: [SezC['ruolo'], number][] = [['A', 0.3 + 0.6 * G(p, 'ostinazione') + 0.3 * G(p, 'ordine') - (ult === 'A' ? 0.6 : 0)], ['B', 0.35 + 0.7 * G(p, 'contrasto') - (ult === 'B' ? 0.5 : 0)],
      ['S', 0.1 + 0.6 * G(p, 'novita') + 0.3 * G(p, 'curiosita') - (ult === 'S' ? 0.3 : 0)], ['C', 0.1 + 0.5 * G(p, 'vuoto') + 0.3 * G(p, 'complessita') - (ult === 'C' ? 0.6 : 0)]]
    let x = r() * w.reduce((a, y) => a + Math.max(0.02, y[1]), 0), ru: SezC['ruolo'] = 'A'; for (const [k, v] of w) if ((x -= Math.max(0.02, v)) <= 0) { ru = k; break }
    const b = r() < 0.3 + 0.5 * G(p, 'densita') ? frase : frase / 2
    usate += metti(ru === 'A' ? 'strofa' : ru === 'B' ? 'ritornello' : ru === 'C' ? 'ponte' : ult === 'S' ? 'scambio' : 'assolo', ru, ru === 'A' ? frase : b) }
  if (sez.filter(z => z.ruolo === 'A').length < 2) metti('strofa', 'A', frase)
  return sez
}

// ── comporre e suonare ──────────────────────────────────────────────────────────────────────────────────────────────
const NOMI_MODO = ['ionio', 'dorico', 'frigio', 'lidio', 'misolidio', 'eolio'], DAL_CHIARO = [3, 0, 4, 1, 5, 2]
/** quello che serve per rifare lo stesso brano (è deterministico): si salva con l'episodio, si suona quando serve */
export type SpecOpera = { musicisti: Musicista[]; titolo: string; tavole: number; seme: number; carattere?: Carattere; secondi?: number }
/** solo il progetto (chi decide cosa, la forma, chi suona), senza suonarlo: costa poco */
export const descriviOpera = (o: SpecOpera) => componiOpera({ ...o, soloProgetto: true }).descrizione
export function componiOpera(o: SpecOpera & { sr?: number; soloProgetto?: boolean }): Opera {
  const sr = o.sr ?? 44100, r = rngDa(o.seme ^ hash(o.titolo)), M = o.musicisti.length ? o.musicisti : [{ chi: 'Copibolo', gusto: {}, tema: o.titolo }]
  const descr: string[] = []
  // 1. decidono insieme
  const D = decidi(M, r, o.carattere), assi = D.assi, g: Genoma = genomaDa(assi, r)
  const nm = DAL_CHIARO[Math.min(5, Math.floor((1 - D.luce) * 6))], sc = modo(nm), tonica = 36 + Math.floor(r() * 12)
  const secondi = o.secondi ?? Math.round(95 + 85 * D.lunghezza)
  // la forma: una che conoscono (la canzone, o tema–assoli–tema) se chi apre ama l'ordine; altrimenti la inventano
  const nota = r() < 0.2 + 0.4 * G(M[0], 'ordine') - 0.3 * G(M[0], 'novita')
  let sez = nota ? forma(g, sc, secondi, rngDa(o.seme ^ 0x9e37)) : formaLibera(g, sc, secondi, rngDa(o.seme ^ 0x9e37), M)
  descr.push(nota ? `${M[0].chi} propone una forma che conoscono, e la tengono` : `la forma la inventano strada facendo: ognuno propone che cosa viene dopo`)
  // le cadenze: chi non gira in tondo chiude ogni sezione passando dal quinto grado alla tonica
  const cad = (acc: Accordo[], battute: number): Accordo[] => { if (g.loop > 0.6 || acc.length < 2) return acc
    const x = acc.slice(); const ult = x[x.length - 1], pen = x[x.length - 2]
    x[x.length - 1] = accordoDi(g, sc, 0, ult.battute); x[x.length - 2] = accordoDi(g, sc, 4, pen.battute); void battute; return x }
  const visti = new Map<Accordo[], Accordo[]>()
  sez = sez.map(s => { if (s.ruolo === 'I' || s.ruolo === 'S') return s; if (!visti.has(s.accordi)) visti.set(s.accordi, cad(s.accordi, s.battute)); return { ...s, accordi: visti.get(s.accordi)! } })
  const chiusa: SezC = { nome: 'chiusa', ruolo: 'O', battute: 2, accordi: g.loop > 0.6 ? [accordoDi(g, sc, 0, 2)] : [accordoDi(g, sc, 4, 1), accordoDi(g, sc, 0, 1)], energia: 0.5 }
  sez.push(chiusa)

  // 2. le parti: ognuno il suo strumento; batteria, basso e accordi a chi li sente di più; le voci a tutti, a turno
  const leads = assegnaLead(M, r), strumento = new Map(M.map((m, i) => [m.chi, { lead: leads[i], proprio: strumentoDi(m) }]))
  const scegli = (f: (m: Musicista) => number, esclusi: string[]) => M.filter(m => !esclusi.includes(m.chi)).sort((a, b) => f(b) - f(a))[0] ?? M[0]
  const batterista = scegli(m => G(m, 'temperamento') + G(m, 'forza'), []), bassista = scegli(m => G(m, 'ordine') + G(m, 'ostinazione'), M.length > 2 ? [batterista.chi] : [])
  const armonia = scegli(m => G(m, 'vuoto') + G(m, 'saturazione'), M.length > 3 ? [batterista.chi, bassista.chi] : [])
  const voci_ = M.slice() // l'ordine è quello delle tavole: apre chi ha fatto la prima
  const soliste = M.slice().sort((a, b) => (G(b, 'curiosita') + G(b, 'novita') + G(b, 'complessita')) - (G(a, 'curiosita') + G(a, 'novita') + G(a, 'complessita'))), solista = soliste[0]
  let nAssolo = 0
  descr.push(...D.verbale)
  descr.push(`${g.bpm} battiti al minuto, modo ${NOMI_MODO[nm]}, §durata§; ${sez.map(s => s.nome).filter((x, i, a) => x !== a[i - 1]).join(' – ')}`)
  void solista
  descr.push(`${batterista.chi} alla batteria, ${bassista.chi} al basso, ${armonia.chi} agli accordi; ${M.map(m => `${m.chi} ${NOME_LEAD[strumento.get(m.chi)!.lead]}`).join(', ')}`)

  // 3. i temi: il primo lo porta chi apre, il secondo chi viene dopo, e nasce dal primo
  const A0 = sez.find(s => s.ruolo === 'A'), B0 = sez.find(s => s.ruolo === 'B')
  const radiceDi = (S: SezC) => (b: number) => { let t = 0; for (const a of S.accordi) { if (b < t + a.battute - 1e-6) return sc.indexOf(a.grado); t += a.battute } return sc.indexOf(S.accordi[S.accordi.length - 1].grado) }
  const autoreA = voci_[0], autoreB = voci_[1 % voci_.length], motA = motivoDi(autoreA.tema || o.titolo), ritA = ritmoDi(autoreA)
  const temi = new Map<Accordo[], NotaT[]>()
  const temaDi = (S: SezC): NotaT[] => { if (!temi.has(S.accordi)) {
    const B = S.ruolo === 'B', motivo = B ? motivoDi(autoreB.tema || o.titolo).map((x, i) => i % 2 ? -motA[i % motA.length] : x) : motA
    temi.set(S.accordi, scriviTema({ battute: S.battute, radiceA: radiceDi(S), motivo, ritmo: B ? [ritA[0], ritmoDi(autoreB)[0]] : ritA, alto: B ? 2 : 0, chiude: true })) }
    return temi.get(S.accordi)! }
  if (A0) temaDi(A0); if (B0) temaDi(B0)
  descr.push(`il tema lo porta ${autoreA.chi} (motivo di «${autoreA.tema || o.titolo}»: ${motA.join(' ')})${B0 && autoreB !== autoreA ? `; il ritornello ${autoreB.chi}, sul ritmo del tema col motivo rovesciato` : ''}`)

  // 4. suonare
  const beat = 60 / g.bpm, bar = beat * 4, totB = sez.reduce((s, x) => s + x.battute, 0), tot = totB * bar + bar * 0.6, n = Math.ceil((tot + 4) * sr)
  if (o.soloProgetto) { const mm = Math.floor((tot + bar * 2.4) / 60), ss = Math.round(tot + bar * 2.4 - mm * 60)
    const d = descr.map(x => x.replace('§durata§', `circa ${mm}:${String(ss).padStart(2, '0')}`)), vuoto = new Float32Array(0)
    return { L: vuoto, R: vuoto, sr, durata: tot + bar * 2.4, descrizione: d, bpm: g.bpm, beat, battute: totB, sezioni: [], tavole: [], cassa: [], rullante: [], hat: [], battere: [], energia: () => 0.3 } }
  const bat = bus(n, sr), bas = bus(n, sr), arm = bus(n, sr), gtr = bus(n, sr), lead = bus(n, sr)
  const lv = g.swing / (1 + g.swing), quando = (t0: number, p: number, bt = beat) => t0 + bt * (Math.floor(p / 4) + [0, lv / 2, lv, (1 + lv) / 2][p % 4])
  const peso = (s: number) => s % 16 === 0 ? 1 : s % 8 === 0 ? 0.8 : s % 4 === 0 ? 0.6 : s % 2 === 0 ? 0.4 : 0.2
  const chitarraArm = g.distorsione > 0.3 && g.loop <= 0.6, spazz = g.ride > 0.6 && g.bpm < 170 ? 1 : 0, ep = !chitarraArm && (g.loop > 0.6 || assi.acustico < 0.4)
  const umano = (sd: number) => { const rr = rngDa(o.seme ^ hash(String(sd))); return () => (rr() + rr() + rr() - 1.5) / 1.5 }
  const jB = umano(1), jA = umano(2), jV = umano(3), jD = umano(4), dietro = 0.008 * (1 - g.distorsione)
  const cassaT: number[] = [], rullT: number[] = [], hatT: number[] = [], battere: number[] = [], sezioni: Opera['sezioni'] = [], energie: { da: number; a: number; e: number }[] = []
  const rv = rngDa(o.seme ^ 0x51ed)
  // l'orchestrazione: ogni sezione ha i suoi piatti, il suo basso, i suoi accordi (si parte dal carattere del brano); poi
  // ogni strumento del simulatore che non ha ancora suonato entra in una sezione dove il suo ruolo ha senso, e le voci che
  // nessuno ha preso (il sassofono, la chitarra…) le prendono in mano i solisti e chi fa il ponte. Alla fine si sono
  // sentiti tutti
  type Cat = 'hat' | 'bas' | 'arm'
  const OPZ: Record<Cat, string[]> = { hat: ['charleston', 'ride', 'spazzole'], bas: ['corda', 'sub'], arm: ['piano', 'elettrico', 'chitarra'] }
  const DOVE: Record<string, SezC['ruolo'][]> = { charleston: ['A', 'B'], ride: ['S', 'A', 'B'], spazzole: ['C', 'A', 'I'], corda: ['A', 'C', 'S'], sub: ['B', 'A'], piano: ['I', 'C', 'A'], elettrico: ['A', 'S', 'B'], chitarra: ['B', 'S', 'A'] }
  const def: Record<Cat, string> = { hat: spazz ? 'spazzole' : g.ride > 0.5 ? 'ride' : 'charleston', bas: g.loop > 0.6 ? 'sub' : 'corda', arm: chitarraArm ? 'chitarra' : ep ? 'elettrico' : 'piano' }
  const orch = sez.map(() => ({ ...def })), toccato = sez.map(() => new Set<Cat>())
  for (const c of ['hat', 'bas', 'arm'] as Cat[]) for (const x of OPZ[c]) if (!orch.some(z => z[c] === x)) {
    const cand = sez.map((S, i) => ({ i, k: DOVE[x].indexOf(S.ruolo) })).filter(z => z.k >= 0 && !toccato[z.i].has(c) && sez[z.i].ruolo !== 'O').sort((a, b) => a.k - b.k || b.i - a.i)
    const i = cand[0]?.i ?? sez.findIndex((S, j) => S.ruolo !== 'O' && !toccato[j].has(c)); if (i >= 0) { orch[i][c] = x; toccato[i].add(c) } }
  const TUTTE_LEAD: Lead[] = ['fiato', 'chitarra', 'pianoforte', 'elettrico', 'proprio'], libere = TUTTE_LEAD.filter(l => !leads.includes(l))
  const prende = new Map<number, Lead>(); for (const [i, S] of sez.entries()) if ((S.ruolo === 'S' || S.ruolo === 'C') && libere.length) prende.set(i, libere.shift()!)
  const restano = libere.slice() // se non c'è assolo né ponte: le suona chi fa gli accordi, all'ultima ripresa con tutti
  const conGtr = orch.some(z => z.arm === 'chitarra') || leads.includes('chitarra') || [...prende.values()].includes('chitarra')
  // la voce di ciascuno
  const legati = new Map<string, { fine: number; f: number }>() // il sax lega le note della stessa frase: niente attacco, l'altezza scivola
  const suonaVoce = (m: Musicista, t: number, midi: number, dur: number, vel: number, pan: number, altro?: Lead) => { const s = strumento.get(m.chi)!, tj = t + jV() * 0.01, ld = altro ?? s.lead
    if (ld === 'fiato') { const k = m.chi + '|fiato', pr = legati.get(k), leg = pr && tj - pr.fine < 0.07 && tj > pr.fine - 0.05 ? pr.f : undefined
      fiato(lead, tj, hz(midi), dur, vel, pan, rv, { da: leg }); legati.set(k, { fine: tj + dur, f: hz(midi) }) }
    else if (ld === 'chitarra') corda(lead, tj, hz(midi), dur, vel * 0.8, pan, { punto: 0.12, brillante: 0.85, tenuta: 4 }, rv)
    else if (ld === 'pianoforte') piano(lead, tj, midi, dur, vel * 0.9, pan)
    else if (ld === 'elettrico') elettrico(lead, tj, midi, dur, vel, pan)
    else suonaProprio(s.proprio, { t: tj, dur, f: hz(midi) / Math.pow(2, s.proprio.ottava), vel: vel * 2.2, pan: pan * 0.5 }, lead.L, lead.R, sr, rv) }
  const gradoMidi = (gd: number, base: number) => { const o7 = Math.floor(gd / 7), d = ((gd % 7) + 7) % 7; return base + 12 * o7 + sc[d] }
  const base = tonica + 24 // il registro delle voci
  let t = 0, prima: number[] = [], giroVoce = 0, linea = base
  const orchD: string[] = []
  const ultimaA = sez.map((s, i) => s.ruolo === 'A' || s.ruolo === 'B' ? i : -1).filter(i => i >= 0).slice(-1)[0]
  for (const [si, S] of sez.entries()) {
    const rs = rngDa(hash(S.nome + S.ruolo + si) ^ o.seme), E = S.energia * (0.75 + 0.5 * assi.energia), t0s = t, prossima = sez[si + 1]
    const O_ = orch[si], spazzS = O_.hat === 'spazzole' ? 1 : 0, rideS = O_.hat === 'ride', chitS = O_.arm === 'chitarra', epS = O_.arm === 'elettrico', altroS = prende.get(si)
    const ultima = S === chiusa, rall = (b: number) => ultima ? 1 + 0.12 * (b + 1) : 1 // la chiusa rallenta
    const nk = Math.round(1 + 3 * E * (1 - 0.7 * g.ride)), cand = Array.from({ length: 15 }, (_, k) => k + 1).filter(k => k !== 4 && k !== 12)
    const kick = [0, ...cand.map(k => [k, (1 - g.sincope) * peso(k) + g.sincope * (1 - peso(k)) * 0.9 + 0.25 * rs()] as [number, number]).sort((a, b) => b[1] - a[1]).slice(0, Math.max(0, nk - 1)).map(x => x[0])].sort((a, b) => a - b)
    const fantasmi = cand.filter(k => k % 2 === 0 && rs() < g.sincope * 0.25), sedicesimi = g.loop > 0.6 && E > 0.5, drive = g.distorsione * Math.max(0, (g.bpm - 100) / 80)
    // chi canta qui: nella strofa domanda e risposta fra due, nel ritornello due insieme, all'ultima ripresa tutti
    const v1 = voci_[giroVoce % voci_.length], v2 = voci_[(giroVoce + 1) % voci_.length], tutti = si === ultimaA
    const vociT = voci_.map((_, j) => voci_[(giroVoce + j) % voci_.length]) // tutti insieme, ma con la voce di turno davanti
    const scambio = S.nome === 'scambio' && soliste.length > 1, sol1 = soliste[nAssolo % soliste.length], sol2 = soliste[(nAssolo + 1) % soliste.length], tratto = S.battute >= 16 ? 4 : 2
    const chi = S.ruolo === 'I' ? [armonia.chi] : S.ruolo === 'S' ? (scambio ? [sol1.chi, sol2.chi] : [sol1.chi]) : S.ruolo === 'C' ? [v1.chi, v2.chi] : tutti ? vociT.map(m => m.chi) : S.ruolo === 'O' ? voci_.map(m => m.chi) : [v1.chi, v2.chi]
    let ia = 0, ta = 0, tb = t
    for (let b = 0; b < S.battute; b++) {
      const bt = beat * rall(b), barB = bt * 4
      while (ia < S.accordi.length - 1 && ta + S.accordi[ia].battute <= b + 1e-6) { ta += S.accordi[ia].battute; ia++ }
      const acc = S.accordi[ia], fondo = tonica + acc.grado, pcAcc = acc.pc.map(p => p % 12)
      const inScala = (m: number) => sc.includes(((m - tonica) % 12 + 12) % 12), passoScala = (m: number, dir: number) => { let x = m + dir; while (!inScala(x)) x += dir; return x }
      const vicinoAcc = (m: number) => { let best = m, bd = 99; for (let x = m - 6; x <= m + 6; x++) if (pcAcc.includes(((x - tonica) % 12 + 12) % 12) && Math.abs(x - m) < bd) { bd = Math.abs(x - m); best = x } return best }
      const fineSez = b === S.battute - 1 && !!prossima, colpoFinale = ultima && b === S.battute - 1
      battere.push(tb)
      // batteria: nell'introduzione entra a metà; l'ultima battuta di una sezione è una rullata che annuncia la dopo
      if (colpoFinale) { cassa(bat, tb, 0.9, g.ride, rs); piatto(bat, tb, 1, rs); cassaT.push(tb) }
      else if (S.ruolo !== 'I' || b >= S.battute / 2) {
        const dj = () => jD() * 0.004
        for (const k of kick) { if (fineSez && k >= 8) continue; cassa(bat, quando(tb, k, bt) + dj(), (g.ride > 0.6 ? 0.35 : 0.85) * (0.9 + 0.1 * jD()), g.ride, rs); cassaT.push(quando(tb, k, bt)) }
        for (const k of [4, 12]) { if (fineSez && k === 12) continue; rullante(bat, quando(tb, k, bt) + dj(), (0.2 + 0.7 * g.backbeat) * (0.92 + 0.08 * jD()), spazzS, rs); rullT.push(quando(tb, k, bt)) }
        if (fineSez && !spazzS) { const passo = E > 0.55 ? 1 : 2; for (let k = 8; k < 16; k += passo) rullante(bat, quando(tb, k, bt), (0.25 + 0.5 * (k - 8) / 8) * (0.4 + 0.6 * g.backbeat), 0, rs) }
        else for (const k of fantasmi) rullante(bat, quando(tb, k, bt) + dj(), 0.13, spazzS, rs)
        if (spazzS) for (let q = 0; q < 4; q++) strisciata(bat, tb + q * bt, bt, 0.8, rs)
        if (spazzS) { for (const k of [4, 12]) charleston(bat, quando(tb, k, bt), 0.4, false, rs) }
        else if (rideS) { for (const k of [0, 4, 6, 8, 12, 14]) ride(bat, quando(tb, k, bt) + dj(), (k % 4 ? 0.5 : 0.8) * (0.9 + 0.1 * jD()), rs); for (const k of [4, 12]) charleston(bat, quando(tb, k, bt), 0.45, false, rs) }
        else for (let k = 0; k < 16; k += sedicesimi ? 1 : 2) { charleston(bat, quando(tb, k, bt) + dj(), (k % 4 === 0 ? 0.75 : 0.45) * (0.5 + 0.5 * E) * (0.85 + 0.15 * jD()), drive > 0.6 && k % 8 === 4, rs); hatT.push(quando(tb, k, bt)) }
        if (b === 0 && si > 0 && S.ruolo !== 'S') piatto(bat, tb, 0.55 + 0.3 * E, rs) // la sezione nuova si apre col piatto
      }
      // basso
      const opzB = { punto: 0.25, brillante: 0.35 - 0.2 * assi.acustico, tenuta: 1.6, corpo: assi.acustico > 0.5 ? 110 : undefined }
      if (colpoFinale) corda(bas, tb + dietro, hz(fondo), barB * 1.6, 0.8, 0, opzB, rs)
      else if (S.ruolo === 'I' && b < S.battute / 2) { /* il basso entra con la batteria */ }
      else if (g.walking >= 0.5 && O_.bas !== 'sub') { let m = fondo; const prox = S.accordi[ia + 1] ?? prossima?.accordi[0] ?? acc
        for (let q = 0; q < 4; q++) { if (q === 0) m = fondo; else if (q === 3) m = tonica + prox.grado + (rs() < 0.5 ? 1 : -1); else m = rs() < 0.6 ? vicinoAcc(m + (rs() < 0.5 ? 3 : -3)) : passoScala(m, rs() < 0.5 ? 1 : -1)
          while (m > tonica + 17) m -= 12; while (m < tonica - 5) m += 12
          corda(bas, quando(tb, q * 4, bt) + dietro + jB() * 0.006, hz(m), bt * 0.92, 0.75 * (0.9 + 0.1 * jB()), -0.15, opzB, rs) } }
      else { const col = drive > 0.5 ? [0, 2, 4, 6, 8, 10, 12, 14] : kick
        col.forEach((k, j) => { const d = ((col[j + 1] ?? 16) - k) * bt / 4 * 0.9
          if (O_.bas === 'sub') sub(bas, quando(tb, k, bt) + dietro, hz(fondo), d, 0.8); else corda(bas, quando(tb, k, bt) + dietro + jB() * 0.004, hz(fondo), d, 0.7, 0, { ...opzB, brillante: 0.3 + 0.3 * g.distorsione }, rs) }) }
      // accordi: voci vicine a quelle di prima
      const v = g.estensioni < 0.17 ? [fondo + 12, fondo + 19, fondo + 24].map(x => x + (fondo + 12 < 50 ? 12 : 0)) : voci(acc.pc, tonica, prima, 52, 74); prima = v
      const colpiA = colpoFinale ? [0] : g.ride > 0.5 ? [2, 6, 10, 14, 0, 8].filter(() => rs() < 0.3 + 0.2 * g.sincope).slice(0, 3)   : chitS ? (drive > 0.5 && E > 0.55 ? [0, 2, 4, 6, 8, 10, 12, 14] : E > 0.55 ? [0, 4, 8, 12] : [0, 8]) : g.loop > 0.6 ? [0] : [0, 8]
      const dc = colpoFinale ? barB * 2.2 : g.ride > 0.5 ? bt * 0.6 : colpiA.length > 1 ? barB / colpiA.length * (chitS && drive > 0.5 ? 0.55 : 0.92) : barB * Math.min(1, acc.battute) * 0.97
      for (const k of colpiA) { const t0 = quando(tb, k, bt) + jA() * 0.008, forza = (k % 8 === 0 ? 0.75 : 0.6) * (0.85 + 0.15 * jA()) * (S.ruolo === 'I' ? 0.8 : 1)
        v.forEach((m, j) => { if (chitS) corda(gtr, t0 + j * 0.008, hz(m), dc, 0.5 * forza, 0.35 - j * 0.12, { punto: 0.13, brillante: 0.7, tenuta: 2.5 }, rs)
          else if (epS) elettrico(arm, t0 + j * 0.002, m, dc, forza * 0.8, 0.2)
          else piano(arm, t0 + j * 0.003, m, dc, forza * 0.85, 0.2 + (j - 1) * 0.08) }) }
      // le voci
      if (S.ruolo === 'S') { let dir = rs() < 0.5 ? 1 : -1; const sol = scambio && Math.floor(b / tratto) % 2 ? sol2 : sol1, prox = S.accordi[ia + 1] ?? prossima?.accordi[0] ?? acc
        for (let k = 0; k < 16; k += 2) { if ((b % 2 === 1 && k >= 12) || rs() < 0.1) continue
          if (rs() < 0.25) dir = -dir
          if (k === 14) linea = base + prox.grado + (linea > base + 6 ? 12 : 0) + (dir > 0 ? -1 : 1)
          else if (k % 4 === 0) linea = vicinoAcc(passoScala(linea, dir))
          else linea = rs() < 0.2 * assi.improvvisazione ? linea + dir : passoScala(linea, dir)
          while (linea > base + 19) { linea -= 12; dir = -1 } while (linea < base - 2) { linea += 12; dir = 1 }
          suonaVoce(sol, quando(tb, k, bt), linea, bt * 0.52, (k % 4 ? 0.42 : 0.5) * (0.9 + 0.1 * jV()), 0.05, sol === sol1 ? altroS : undefined) } }
      else if (S.ruolo === 'C') { // il ponte: un frammento del motivo, una battuta a testa, rovesciato da chi risponde
        const m = M.find(x => x.chi === (b % 2 ? v2.chi : v1.chi))!, fr = motA.slice(0, 3), verso = b % 2 ? -1 : 1; let gd = vicinoA(2 + (b % 4), TONI(sc.indexOf(acc.grado)))
        ;[4, 4, 8].forEach((d, k) => { if (k) gd += fr[k % fr.length] * verso; suonaVoce(m, quando(tb, k === 2 ? 8 : k * 4, bt), gradoMidi(gd, base), d * bt / 4 * 0.92, 0.5, b % 2 ? 0.3 : -0.3, b % 2 ? undefined : altroS) }) }
      else if (colpoFinale) { voci_.forEach((m, j) => suonaVoce(m, tb + j * 0.01, base + (j % 3 === 1 ? 12 : j % 3 === 2 ? sc[2] : 0), barB * 1.8, 0.45, (j - (voci_.length - 1) / 2) * 0.35)) }
      else if (S.ruolo === 'O') { /* la penultima della chiusa: il quinto grado lo tengono gli accordi, le voci respirano */ }
      else if (S.ruolo === 'I') { // l'introduzione: chi fa gli accordi accenna il tema nelle ultime due battute
        if (b >= S.battute - 2 && A0) for (const nt of temaDi(A0).filter(x => x.b === b - (S.battute - 2))) suonaVoce(M.find(x => x.chi === armonia.chi)!, quando(tb, nt.p, bt), gradoMidi(nt.g, base), nt.d * bt / 4 * 0.9, 0.34, 0.25) }
      else { const T = temaDi(S), meta = Math.floor(S.battute / 2)
        for (const nt of T.filter(x => x.b === b)) { const dur = nt.d * bt / 4 * 0.94, quandoN = quando(tb, nt.p, bt), forte = nt.p % 8 === 0
          if (tutti) { vociT.forEach((m, j) => suonaVoce(m, quandoN + j * 0.006, gradoMidi(nt.g + (j % 2 ? -7 : 0), base) + (j % 3 === 2 ? 12 : 0), dur, (0.42 + (forte ? 0.1 : 0)) * (j ? 0.75 : 1), (j - (vociT.length - 1) / 2) * 0.3))
            restano.forEach((l, j) => suonaVoce(armonia, quandoN + 0.01 + j * 0.006, gradoMidi(nt.g - 7, base) + 12, dur, 0.3, 0.4 - 0.3 * j, l)) }
          else if (S.ruolo === 'B') { suonaVoce(v1, quandoN, gradoMidi(nt.g, base), dur, 0.5 + (forte ? 0.1 : 0), -0.25); if (v2 !== v1) suonaVoce(v2, quandoN + 0.008, gradoMidi(nt.g - 2, base), dur, 0.38 + (forte ? 0.08 : 0), 0.3) }
          else { const chiCanta = b < meta ? v1 : v2; suonaVoce(chiCanta, quandoN, gradoMidi(nt.g, base), dur, 0.5 + (forte ? 0.12 : 0), b < meta ? -0.2 : 0.2) } } }
      tb += barB
    }
    if (S.ruolo === 'A' || S.ruolo === 'C') giroVoce++
    if (S.ruolo === 'S') nAssolo++
    t = tb; sezioni.push({ nome: S.nome, da: t0s, a: t, chi }); orchD.push(`${S.nome}: ${O_.hat}, ${O_.bas === 'corda' ? 'contrabbasso' : 'sub'}, ${O_.arm}${altroS ? `, ${NOME_LEAD[altroS]} in mano a ${S.ruolo === 'S' ? sol1.chi : v1.chi}` : ''}`); energie.push({ da: t0s, a: t, e: E })
  }
  const fine = t + bar * 2.4 // l'accordo finale resta a suonare
  { const sentiti = new Set<string>(['cassa', 'rullante']); for (const z of orch) { sentiti.add(z.hat); sentiti.add(z.bas); sentiti.add(z.arm) } for (const l of [...leads, ...prende.values(), ...restano]) sentiti.add(l)
    descr.push(`orchestrazione: ${orchD.join(' | ')}; si sentono ${sentiti.size} strumenti su 13 (${[...sentiti].join(', ')})`) }
  // 5. il missaggio: ogni gruppo al suo livello (misurato, non a orecchio), poi lo spazio, la compressione e il limite
  if (conGtr) amplificatore(gtr, Math.max(0.2, g.distorsione))
  const nFine = Math.min(n, Math.ceil(fine * sr)), rms = (B: Bus) => { let s = 0, k = 0; for (let i = 0; i < nFine; i += 4) { const x = B.L[i] + B.R[i]; if (x) { s += x * x; k++ } } return Math.sqrt(s / Math.max(1, k)) || 1 }
  const livelli: [Bus, number][] = [[bat, 0.16], [bas, 0.15], [arm, 0.1], [gtr, 0.1], [lead, 0.17]]
  const L = new Float32Array(nFine), R = new Float32Array(nFine)
  for (const [B, liv] of livelli) { const k = liv / rms(B); for (let i = 0; i < nFine; i++) { L[i] += B.L[i] * k; R[i] += B.R[i] * k } }
  const hp = [svf(35, 1, sr), svf(35, 1, sr)]; for (let i = 0; i < nFine; i++) { L[i] = hp[0](L[i])[2]; R[i] = hp[1](R[i])[2] }
  riverbero({ L, R, sr }, 0.12 + 0.2 * assi.acustico); compressore(L, R, sr)
  let mx = 1e-9; for (let i = 0; i < nFine; i++) mx = Math.max(mx, Math.abs(L[i]), Math.abs(R[i]))
  const lim = (x: number) => { const a = Math.abs(x); return a <= 0.8 ? x : Math.sign(x) * (0.8 + 0.2 * Math.tanh((a - 0.8) / 0.2)) }
  const coda = Math.round(0.6 * sr)
  for (let i = 0; i < nFine; i++) { const k = i > nFine - coda ? (nFine - i) / coda : 1; L[i] = lim(L[i] / mx) * 0.89 * k; R[i] = lim(R[i] / mx) * 0.89 * k }
  // le tavole sui confini delle sezioni
  const tavole = confini(sezioni.slice(0, -1).map(s => s.da), sezioni[sezioni.length - 1].da, t, Math.max(1, o.tavole), bar)
  const energia = (x: number) => energie.find(e => x >= e.da && x < e.a)?.e ?? 0.3
  const mm = Math.floor(nFine / sr / 60), ss = Math.round(nFine / sr - mm * 60)
  for (let i = 0; i < descr.length; i++) descr[i] = descr[i].replace('§durata§', `${mm}:${String(ss).padStart(2, '0')} in tutto`)
  return { L, R, sr, durata: nFine / sr, descrizione: descr, bpm: g.bpm, beat, battute: totB, sezioni, tavole, cassa: cassaT, rullante: rullT, hat: hatT, battere, energia }
}

/** il piatto: bronzo in bande larghe, lungo */
function piatto(B: Bus, t: number, vel: number, r: () => number) { const n = Math.round(2.2 * B.sr), i0 = Math.round(t * B.sr), b1 = svf(4200, 0.8, B.sr), b2 = svf(7600, 0.8, B.sr), b3 = svf(11500, 1, B.sr)
  for (let i = 0; i < n; i++) { const s = i / B.sr, x = r() * 2 - 1; mix(B, i0 + i, vel * 0.09 * (0.6 * b1(x)[1] + 0.8 * b2(x)[1] + 0.5 * b3(x)[1]) * (Math.exp(-s / 0.7) + 0.6 * Math.exp(-s / 0.03)), 0.3) } }

/** dividere il brano in `n` tratti, uno per tavola: i tagli cadono sugli inizi delle sezioni o delle frasi (ogni quattro
 *  battute), il più vicino possibile alle parti uguali, preferendo le sezioni; la chiusa resta con l'ultima tavola */
export function confini(inizi: number[], ultimo: number, fine: number, n: number, bar: number): { da: number; a: number }[] {
  const sezioni = new Set(inizi.filter(x => x > 0.5 && x < ultimo - 0.5).map(x => Math.round(x * 1000) / 1000)), cand = new Set(sezioni)
  for (const x0 of inizi) for (let x = x0 + bar * 4; x < ultimo - bar; x += bar * 4) cand.add(Math.round(x * 1000) / 1000)
  const C = [...cand].filter(x => x > 0.5 && x < ultimo - 0.5).sort((a, b) => a - b), tagli: number[] = []
  for (let k = 1; k < n; k++) { const ideale = fine * k / n, prima = tagli[tagli.length - 1] ?? 0
    const x = C.filter(c => c > prima + 1e-6 && C.filter(d => d > c).length >= n - 1 - k).sort((a, b) => (Math.abs(a - ideale) - (sezioni.has(a) ? bar * 3 : 0)) - (Math.abs(b - ideale) - (sezioni.has(b) ? bar * 3 : 0)))[0]
    tagli.push(x ?? prima + (fine - prima) / (n - k + 1)) }
  const b = [0, ...tagli, fine]
  return Array.from({ length: n }, (_, k) => ({ da: b[k], a: b[k + 1] }))
}

/** il brano in un file WAV (16 bit, stereo) */
export function wavOpera(B: { L: Float32Array; R: Float32Array; sr: number }): Uint8Array {
  const n = B.L.length, buf = new ArrayBuffer(44 + n * 4), v = new DataView(buf), w = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)) }
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, B.sr, true); v.setUint32(28, B.sr * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 4, true)
  for (let i = 0; i < n; i++) { v.setInt16(44 + i * 4, Math.max(-32768, Math.min(32767, Math.round(B.L[i] * 32767))), true); v.setInt16(46 + i * 4, Math.max(-32768, Math.min(32767, Math.round(B.R[i] * 32767))), true) }
  return new Uint8Array(buf)
}
