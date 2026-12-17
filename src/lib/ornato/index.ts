/**
 * Ornamenti e rosoni: le piastrelle ricostruite dalle tavole della Grammar of Ornament (stateyour/pattern),
 * con il loro tratto continuo, disposte sul foglio come vuole chi le usa.
 *
 * Una piastrella (CELLE) ha ruoli: centro, contenitore, contenuto (che varia col ritmo), angoli, lati, corolla,
 * fusto. Qui la si mette sul foglio in un modo (sola, a griglia con uno dei gruppi di simmetria, a fregio, in
 * cornice, a esagoni, a mattoni), la si gira, la si colora per parti o a righe e scacchi, la si combina con le
 * parti di un'altra piastrella, e il seme la fa variare di quanto si vuole. Il rosone è una piastrella fatta
 * dal seme: un centro, uno o più anelli di petali, i riempitivi agli angoli.
 */
import { CELLE } from './celle'
import { GRUPPI, GRUPPI_ESAGONALI, T, istanzeCella, tratto } from './grammatica'

/**
 * Il tratto a spessore variabile, pulito anche nei riccioli più stretti: invece di un contorno (che si ripiega su sé
 * stesso dove la curva è più stretta del tratto e lascia tacche e punte) la linea si traccia a pezzi di spessore
 * costante, con le estremità tonde che si sovrappongono: l'unione è una linea sola, continua.
 */
function tratteggia(g: CanvasRenderingContext2D, punti: Punto[], colore: string, piu = 0) {
  if (punti.length < 2) return
  g.strokeStyle = colore; g.lineCap = 'round'; g.lineJoin = 'round'
  const q = (w: number) => Math.max(0.6, Math.round((w + piu) * 4) / 4)
  let i = 0
  while (i < punti.length - 1) {
    const w = q(punti[i][2] ?? 0)
    g.beginPath(); g.moveTo(punti[i][0], punti[i][1])
    let j = i + 1
    while (j < punti.length) { g.lineTo(punti[j][0], punti[j][1]); if (q(punti[j][2] ?? 0) !== w) break; j++ }
    g.lineWidth = w; g.stroke()
    i = Math.min(j, punti.length - 1)
    if (j >= punti.length) break
  }
}
import { ornamentoInfinito } from './infinito'
export { FAMIGLIE } from './infinito'

/* eslint-disable @typescript-eslint/no-explicit-any */
type M6 = number[]
type Punto = number[]
type Linea = Punto[]

export type Disposizione = 'tavola' | 'solo' | 'griglia' | 'fregio' | 'cornice' | 'esagoni' | 'mattoni'
export type StileTratto = 'pieno' | 'contorno' | 'filo'
export type ModoColore = 'uno' | 'parti' | 'righe' | 'colonne' | 'scacchi'

export interface OpzioniOrnato {
  /** la piastrella: un id di PIASTRELLE, oppure 'rosone' (fatto dal seme) */
  cella: string
  disposizione: Disposizione
  /** il gruppo di simmetria del reticolo; '' = quello della piastrella */
  gruppo: string
  /** quante piastrelle in una riga (griglia, fregio, cornice, esagoni, mattoni) */
  perRiga: number
  /** quanta aria tra una piastrella e l'altra (1 = si toccano) */
  aria: number
  /** gira tutto il pattern, in gradi */
  rotazione: number
  /** gira ogni piastrella su sé stessa, in gradi */
  giraCella: number
  /** margine dai bordi del foglio, in parti del lato corto */
  margine: number
  tratto: StileTratto
  /** quanto è spesso il tratto (1 = come nella tavola) */
  spessore: number
  colore: ModoColore
  /** le parti di un'altra piastrella da aggiungere ('' = nessuna) */
  aggiungi: string
  parti: 'tutte' | 'centro' | 'cornice' | 'corolla'
  /** quanto il seme cambia la piastrella (0 = com'è nella tavola) */
  variazione: number
  /** rosone: quanti petali, quanti anelli, che petali, che centro, se specchiati */
  petali: number
  anelli: number
  formaPetali: string
  centroRosone: string
  angoliRosone: boolean
  /** ornamento infinito: la famiglia ('' = a caso) e quanti strati di dettaglio (1–5) */
  famiglia: string
  dettaglio: number
}

export const BASE_ORNATO: OpzioniOrnato = {
  cella: 'palmetta', disposizione: 'tavola', gruppo: '', perRiga: 6, aria: 1, rotazione: 0, giraCella: 0, margine: 0.06,
  tratto: 'pieno', spessore: 1, colore: 'uno', aggiungi: '', parti: 'tutte', variazione: 0,
  petali: 12, anelli: 2, formaPetali: 'lira', centroRosone: 'stella', angoliRosone: false, famiglia: '', dettaglio: 3,
}

/** le piastrelle, con un nome semplice e a cosa servono */
export const PIASTRELLE: { id: string; nome: string; serve: string; disposizione: Disposizione; perRiga?: number }[] = [
  { id: 'infinito', nome: 'Ornamento infinito', serve: 'Ogni seme un ornamento nuovo: rosoni, palmette, girali, candelabre, stelle, volute.', disposizione: 'solo' },
  { id: 'rosone', nome: 'Rosone', serve: 'Un rosone tutto nuovo dal seme: un centro e anelli di petali.', disposizione: 'solo' },
  { id: 'palmetta', nome: 'Palmetta', serve: 'Petali a lira che si arricciano in punta, su una base a doppia voluta.', disposizione: 'solo' },
  { id: 'acanto', nome: 'Foglia d’acanto', serve: 'Una voluta che ne genera altre più piccole, specchiata.', disposizione: 'solo' },
  { id: 'candelabro', nome: 'Candelabro', serve: 'Uno stelo che sale e a ogni nodo apre due rami a ricciolo.', disposizione: 'solo' },
  { id: 'spirali_greche', nome: 'Spirali greche', serve: 'Due viticci con l’occhio e una palmetta che nasce tra loro.', disposizione: 'fregio', perRiga: 4 },
  { id: 'palmetta_greca', nome: 'Palmetta greca', serve: 'Nove petali a spatola attorno a un cuore pieno.', disposizione: 'solo' },
  { id: 'girale', nome: 'Girale', serve: 'Uno stelo ondulato con i viticci che si avvolgono: il fregio classico.', disposizione: 'fregio', perRiga: 5 },
  { id: 'nuvola_ruyi', nome: 'Nuvole', serve: 'Nuvole a tre lobi che finiscono in voluta, a file sfalsate.', disposizione: 'mattoni', perRiga: 6 },
  { id: 'bizantino_stelle', nome: 'Stelle bizantine', serve: 'Stelle a otto punte nei quadrati, ottagoni agli angoli.', disposizione: 'griglia', perRiga: 5 },
  { id: 'bizantino_esagoni', nome: 'Esagoni bizantini', serve: 'Esagoni con la stella a sei punte, uno sì e uno no col cerchio.', disposizione: 'esagoni', perRiga: 6 },
  { id: 'bizantino_intreccio', nome: 'Cerchi intrecciati', serve: 'Cerchi che si sovrappongono, come un guilloche.', disposizione: 'griglia', perRiga: 6 },
  { id: 'cinese_greca', nome: 'Greca', serve: 'La greca: una linea sola che si piega ad angolo retto.', disposizione: 'fregio', perRiga: 12 },
  { id: 'contenitore_ritmo', nome: 'Riquadri a ritmo', serve: 'Lo stesso riquadro, con dentro un motivo che cambia a ritmo.', disposizione: 'griglia', perRiga: 5 },
  { id: 'rombi_p2', nome: 'Rombi', serve: 'Rombi con dentro motivi che si alternano in diagonale.', disposizione: 'griglia', perRiga: 5 },
  { id: 'spicchi', nome: 'Quattro spicchi', serve: 'Un arco solo, ripetuto in quattro spicchi dentro il quadrato.', disposizione: 'griglia', perRiga: 5 },
  { id: 'fregio_onda', nome: 'Fregio a onde', serve: 'Onde specchiate a colonne alterne, con le gocce ai lati.', disposizione: 'fregio', perRiga: 9 },
]

export const DISPOSIZIONI: [Disposizione, string][] = [
  ['tavola', 'Come nella tavola'], ['solo', 'Una sola, al centro'], ['griglia', 'A griglia'], ['mattoni', 'A mattoni (file sfalsate)'],
  ['esagoni', 'A nido d’ape'], ['fregio', 'In una fascia (fregio)'], ['cornice', 'In cornice, tutt’attorno'],
]
export const GRUPPI_NOMI: [string, string][] = [
  ['', 'Come la piastrella'], ['p1', 'Tutte uguali'], ['pm', 'Specchiate a colonne alterne'], ['pmm', 'Specchiate a colonne e righe'],
  ['p2', 'Capovolte a scacchi'], ['p4', 'Girate di un quarto, a quattro a quattro'], ['pg', 'Specchiate e scalate a metà'], ['cm', 'Specchiate su file sfalsate'],
]
export const GRUPPI_ESAGONI_NOMI: [string, string][] = [
  ['', 'Tutte uguali'], ['p3', 'Girate di un terzo'], ['p6', 'Girate di un sesto'], ['p31m', 'Girate e specchiate'],
]
export const TRATTI: [StileTratto, string][] = [['pieno', 'Pieno, come a pennino'], ['contorno', 'Doppio filo (solo il contorno)'], ['filo', 'Filo sottile']]
export const COLORI: [ModoColore, string][] = [
  ['uno', 'Un colore solo'], ['parti', 'Un colore per parte (centro e contorno)'], ['righe', 'A righe alterne'], ['colonne', 'A colonne alterne'], ['scacchi', 'A scacchi'],
]
export const PARTI: [OpzioniOrnato['parti'], string][] = [['tutte', 'Tutte le parti'], ['centro', 'Solo il centro'], ['cornice', 'Solo cornice e angoli'], ['corolla', 'Solo la corolla']]
export const FORME_PETALI: [string, string][] = [
  ['petalo', 'Petali a spatola'], ['lira', 'Petali a lira (arricciati)'], ['goccia', 'Gocce'], ['arco', 'Archi'], ['uncino', 'Uncini'], ['voluta', 'Volute'], ['segmento', 'Raggi'],
]
export const CENTRI_ROSONE: [string, string][] = [
  ['stella', 'Stella'], ['fiore', 'Fiore di archi'], ['cerchio', 'Cerchi'], ['poligono', 'Poligono'], ['disco', 'Bottone pieno'], ['volute', 'Volute che girano'],
]

/* ------------------------------------------------------------ il caso ripetibile */
function caso(seme: number) {
  let a = (seme >>> 0) || 1
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const clona = <X>(x: X): X => JSON.parse(JSON.stringify(x))

/* ------------------------------------------------------------ il rosone dal seme */
function petaloDi(forma: string, L: number): any {
  switch (forma) {
    case 'lira': return { tratto: 'catena', parametri: { punti: [[0, 0], [L * 0.07, L * 0.33], [L * 0.12, L * 0.7], [L * 0.06, L]], tangenti: [[0.18, 1]], voluta: { giri: 1.4, rMin: 0.45, verso: 'destra' }, spessore: Math.max(1.4, L * 0.06), rastremazione: 0.4 }, simmetria: { tipo: 'D', n: 1, fase: 90 } }
    case 'goccia': return { tratto: 'goccia', parametri: { r: L * 0.3, e: 0.62 } }
    case 'arco': return { tratto: 'arco', parametri: { r: L * 0.3, e: 0.55 }, rotazione: -90 }
    case 'uncino': return { tratto: 'uncino', parametri: { r: L * 0.3, fino: 2.4 } }
    case 'voluta': return { tratto: 'catena', parametri: { punti: [[0, 0], [L * 0.2, L * 0.45], [L * 0.1, L * 0.8]], tangenti: [[0.3, 1]], voluta: { giri: 1.6, rMin: 0.5, verso: 'destra' }, spessore: Math.max(1.2, L * 0.05), rastremazione: 0.5 } }
    case 'segmento': return { tratto: 'segmento', parametri: { l: L * 0.6 }, rotazione: 90, spostamento: [0, L * 0.3] }
    default: return { tratto: 'petalo', parametri: { L, W: L * 0.2, b: 1, curva: -0.3 } }
  }
}
function centroDi(tipo: string, n: number, r: number): any {
  switch (tipo) {
    case 'fiore': return { tratto: 'arco', parametri: { r: r * 0.45, e: 0.55 }, simmetria: { tipo: 'D', n: Math.max(3, Math.round(n / 2)) } }
    case 'cerchio': return { tratto: 'cerchio', parametri: { r } }
    case 'poligono': return { tratto: 'poligono', parametri: { n: Math.max(3, Math.min(12, Math.round(n / 2))), r, fase: 90 } }
    case 'disco': return { tratto: 'disco', parametri: { d: r * 0.9 } }
    case 'volute': return { tratto: 'catena', parametri: { punti: [[0, 0], [r * 0.5, r * 0.4], [r * 0.9, r * 0.2]], tangenti: [[1, 0.6]], voluta: { giri: 1.4, rMin: 0.45, verso: 'destra' }, spessore: 2, rastremazione: 0.5 }, simmetria: { tipo: 'C', n: Math.max(3, Math.min(8, Math.round(n / 2))) } }
    default: { const m = Math.max(5, Math.min(12, Math.round(n / 2))); return { tratto: 'stella', parametri: { n: m, k: m >= 7 ? 3 : 2, r, fase: 90 } } }
  }
}
function rosone(o: OpzioniOrnato, r: () => number) {
  const L = 200, h = L / 2, n = Math.max(4, Math.round(o.petali)), anelli = Math.max(1, Math.min(4, Math.round(o.anelli)))
  const rc = 14 + r() * 6
  const corolla: any[] = []
  const passo = (h * 0.86 - rc) / anelli
  for (let a = 0; a < anelli; a++) {
    const raggio = rc + 4 + a * passo
    const quanti = a === 0 ? n : n * (r() < 0.5 ? 1 : 2)
    const forma = a === 0 ? o.formaPetali : r() < 0.6 ? o.formaPetali : FORME_PETALI[Math.floor(r() * FORME_PETALI.length)][0]
    const lungo = Math.min(passo * 0.95, (2 * Math.PI * raggio / quanti) * 2.4)
    corolla.push({ n: quanti, raggio, orienta: -90, fase: a % 2 && quanti === n ? 180 / quanti : 0, motivo: petaloDi(forma, lungo) })
    // un filo tra un anello e l'altro, a volte
    if (a < anelli - 1 && r() < 0.5) corolla.push({ n: 1, raggio: 0, motivo: { tratto: 'cerchio', parametri: { r: raggio + passo * 0.98 } } })
  }
  const c: any = { lato: L, centro: centroDi(o.centroRosone, n, rc), corolla }
  if (o.angoliRosone) c.angoli = r() < 0.5 ? { tratto: 'uncino', parametri: { r: 7, fino: 2.6 }, scala: 1.3 } : { tratto: 'goccia', parametri: { r: 8, e: 0.6 } }
  return c
}

/* ------------------------------------------------------------ le varianti dal seme */
const NUMERI = new Set(['r', 'e', 'L', 'W', 'curva', 'giri', 'spessore', 'rastremazione', 'l', 'apertura', 'inclinazione', 'R', 'd', 'f'])
function varia(x: any, r: () => number, q: number): any {
  if (Array.isArray(x)) return x.map(v => varia(v, r, q))
  if (!x || typeof x !== 'object') return x
  const out: any = {}
  for (const [k, v] of Object.entries(x)) {
    if (typeof v === 'number' && NUMERI.has(k)) out[k] = v * (1 + (r() - 0.5) * 0.6 * q)
    else if (k === 'punti' && Array.isArray(v)) out[k] = (v as number[][]).map(p => [p[0] * (1 + (r() - 0.5) * 0.16 * q), p[1] * (1 + (r() - 0.5) * 0.16 * q)])
    else if (k === 'n' && typeof v === 'number' && 'motivo' in x && q > 0.4) out[k] = Math.max(3, v + Math.round((r() - 0.5) * 4 * q))
    else if (k === 'fase' && typeof v === 'number') out[k] = v + (r() - 0.5) * 30 * q
    else out[k] = varia(v, r, q)
  }
  return out
}

/** le parti di un'altra piastrella, portate alla grandezza di questa */
function scalaMotivo(m: any, f: number): any {
  if (!m) return m
  return { ...m, scala: (m.scala ?? 1) * f, spostamento: m.spostamento ? [m.spostamento[0] * f, m.spostamento[1] * f] : undefined }
}
function scalaCorolla(co: any, f: number): any {
  return { ...co, raggio: (co.raggio ?? 0) * f, centro: co.centro ? [co.centro[0] * f, co.centro[1] * f] : undefined,
    scala: Array.isArray(co.scala) ? co.scala.map((s: number) => s * f) : (co.scala ?? 1) * f, motivo: co.motivo }
}
function unisci(c: any, altra: any, parti: OpzioniOrnato['parti']): any {
  const f = (c.lato ?? 120) / (altra.lato ?? 120)
  const out = { ...c }
  const corolle = (x: any) => (Array.isArray(x) ? x : x ? [x] : [])
  // il centro dell'altra si aggiunge sopra il proprio (come una corolla di una copia sola, al centro)
  const extra: any[] = []
  if ((parti === 'tutte' || parti === 'centro') && altra.centro) extra.push({ n: 1, raggio: 0, orienta: 0, motivo: scalaMotivo(altra.centro, f) })
  if (parti === 'tutte' || parti === 'cornice') {
    if (altra.contenitore) out.contenitore = scalaMotivo(altra.contenitore, f)
    if (altra.angoli) out.angoli = { ...altra.angoli, scala: (altra.angoli.scala ?? 1) * f }
    if (altra.lati) out.lati = { ...altra.lati, scala: (altra.lati.scala ?? 1) * f }
  }
  if (parti === 'tutte' || parti === 'corolla') {
    if (altra.corolla) extra.push(...corolle(altra.corolla).map(co => scalaCorolla(co, f)))
  }
  if (extra.length) out.corolla = [...corolle(c.corolla), ...extra]
  return out
}

/* ------------------------------------------------------------ dalle istanze alle linee */
const comp = (...Ms: M6[]) => Ms.reduce((a, b) => T.comp(a, b), T.id())
function lineeDi(c: any, k: number, M: M6, ruolo?: string): { ruolo: string; tinta?: number; linee: Linea[] }[] {
  const { posti } = istanzeCella(c, k)
  return posti.filter((p: any) => !ruolo || p.ruolo === ruolo).map((p: any) => ({
    ruolo: p.ruolo,
    tinta: p.tinta,
    linee: p.istanze.flatMap((ist: any) => {
      const MM = T.comp(M, ist.M), s = Math.sqrt(Math.abs(MM[0] * MM[3] - MM[1] * MM[2]))
      // una traiettoria che scappa lontano dalla piastrella è un difetto del calcolo, non un segno: la si scarta
      const lim = (c.lato ?? 120) * 0.9
      return (tratto(ist.tratto, ist.parametri) as Linea[]).filter(l => l.every(q => { const a = T.applica(ist.M, q); return Math.hypot(a[0], a[1]) < lim })).map(l => l.map(q => { const a = T.applica(MM, q); return [a[0], a[1], (q[2] ?? 0) * s] }))
    }),
  }))
}

interface Posto { M: M6; i: number; j: number; k: number }

/** dove vanno le piastrelle, in pixel: per ogni piastrella la sua trasformazione (dal lato L alla pagina, y in giù) */
function posti(o: OpzioniOrnato, r: any, L: number, W: number, H: number, rnd: () => number): Posto[] {
  const m = Math.min(W, H) * o.margine
  const gira = T.ruota(o.giraCella)
  const flip: M6 = [1, 0, 0, -1, 0, 0] // le piastrelle sono disegnate con la y in su
  const ritmo = r.ritmo || { sequenza: [0], lungo: 'riga' }
  let seq: number[] = ritmo.sequenza || [0]
  if (o.variazione > 0 && seq.length > 1 && rnd() < o.variazione) seq = seq.slice().sort(() => rnd() - 0.5)
  const kDi = (i: number, j: number, cols: number) => { const idx = ritmo.lungo === 'diagonale' ? i + j : ritmo.lungo === 'colonna' ? j : i + j * cols; return seq[((idx % seq.length) + seq.length) % seq.length] }
  const out: Posto[] = []
  const metti = (x: number, y: number, s: number, G: M6, i: number, j: number, k: number) => out.push({ M: comp(T.trasla(x, y), [s, 0, 0, s, 0, 0], flip, G, gira), i, j, k })
  const gruppo = o.gruppo || r.gruppo || 'p1'
  const G = (i: number, j: number) => (GRUPPI as any)[gruppo]?.(i, j) ?? T.id()

  if (o.disposizione === 'solo') {
    const s = (Math.min(W, H) - 2 * m) / L
    metti(W / 2, H / 2, s, T.id(), 0, 0, kDi(0, 0, 1))
    return out
  }
  if (o.disposizione === 'tavola') {
    const cols = r.colonne ?? 6, rows = r.righe ?? 4, esag = r.tipo === 'esagonale', sfalsa = esag || r.sfalsa || gruppo === 'cm'
    const passoR = esag ? L * Math.sqrt(3) / 2 : L
    const lw = cols * L + (sfalsa ? L / 2 : 0), lh = (rows - 1) * passoR + L + (!esag && gruppo === 'pg' ? L / 2 : 0)
    const s = Math.min((W - 2 * m) / lw, (H - 2 * m) / lh), x0 = (W - lw * s) / 2, y0 = (H - lh * s) / 2
    const Gg = esag ? (i: number, j: number) => (GRUPPI_ESAGONALI as any)[o.gruppo || r.gruppo || 'p1']?.(i, j) ?? T.id() : G
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const dx = sfalsa && j % 2 ? L / 2 : 0, dy = !esag && gruppo === 'pg' && i % 2 ? L / 2 : 0
      metti(x0 + (i * L + L / 2 + dx) * s, y0 + (j * passoR + L / 2 + dy) * s, s, Gg(i, j), i, j, kDi(i, j, cols))
    }
    return out
  }
  const n = Math.max(1, Math.round(o.perRiga))
  if (o.disposizione === 'fregio') {
    const p = (W - 2 * m) / n, s = p / (L * o.aria)
    for (let i = 0; i < n; i++) metti(m + p * (i + 0.5), H / 2, s, G(i, 0), i, 0, kDi(i, 0, n))
    return out
  }
  if (o.disposizione === 'cornice') {
    const p = (Math.min(W, H) - 2 * m) / n, s = p / (L * o.aria)
    const nx = Math.max(2, Math.round((W - 2 * m) / p)), ny = Math.max(2, Math.round((H - 2 * m) / p))
    const px = (W - 2 * m) / nx, py = (H - 2 * m) / ny
    let c = 0
    for (let i = 0; i < nx; i++) {
      metti(m + px * (i + 0.5), m + py / 2, s, G(i, 0), i, 0, kDi(c++, 0, 1))
      metti(m + px * (i + 0.5), H - m - py / 2, s, T.comp(T.ruota(180), G(i, 0)), i, 1, kDi(c++, 0, 1))
    }
    for (let j = 1; j < ny - 1; j++) {
      metti(m + px / 2, m + py * (j + 0.5), s, T.comp(T.ruota(-90), G(j, 0)), 0, j, kDi(c++, 0, 1))
      metti(W - m - px / 2, m + py * (j + 0.5), s, T.comp(T.ruota(90), G(j, 0)), 1, j, kDi(c++, 0, 1))
    }
    return out
  }
  // griglia, mattoni, esagoni: riempiono il foglio (anche girati: si copre la diagonale)
  const esag = o.disposizione === 'esagoni'
  const p = (W - 2 * m) / n, s = p / (L * o.aria)
  const pr = esag ? p * Math.sqrt(3) / 2 : p
  const girato = o.rotazione % 360 !== 0
  const D = girato ? Math.hypot(W, H) : 0
  const ax0 = girato ? (W - D) / 2 : m, ay0 = girato ? (H - D) / 2 : m, aw = girato ? D : W - 2 * m, ah = girato ? D : H - 2 * m
  const cols = Math.ceil(aw / p) + (girato ? 1 : 0), rows = Math.max(1, girato ? Math.ceil(ah / pr) + 1 : Math.floor((ah - p) / pr + 1e-6) + 1)
  const y0 = ay0 + (ah - ((rows - 1) * pr + p)) / 2
  const sfalsa = esag || o.disposizione === 'mattoni' || gruppo === 'cm'
  const cx = W / 2, cy = H / 2, R = T.comp(T.trasla(cx, cy), T.comp(T.ruota(o.rotazione), T.trasla(-cx, -cy)))
  const GG = esag ? (i: number, j: number) => (GRUPPI_ESAGONALI as any)[o.gruppo]?.(i, j) ?? T.id() : G
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const dx = sfalsa && j % 2 ? p / 2 : 0
    if (!girato && sfalsa && j % 2 && i === cols - 1) continue
    const dy = !esag && gruppo === 'pg' && i % 2 ? p / 2 : 0
    const x = ax0 + p * (i + 0.5) + dx, y = y0 + pr * j + p / 2 + dy
    out.push({ M: comp(R, T.trasla(x, y), [s, 0, 0, s, 0, 0], flip, GG(i, j), gira), i, j, k: kDi(i, j, cols) })
  }
  return out
}

/** la piastrella con le scelte: rosone dal seme, le parti aggiunte, le varianti */
export function piastrella(o: OpzioniOrnato, seme: number): { c: any; r: any } {
  const rnd = caso(seme * 2654435761 + 17)
  let r: any = o.cella === 'infinito' ? ornamentoInfinito(rnd, o.famiglia, o.dettaglio).r : o.cella === 'rosone' ? { cella: rosone(o, rnd), colonne: 1, righe: 1, gruppo: 'p1' } : clona((CELLE as any)[o.cella] ?? (CELLE as any).palmetta)
  let c = r.cella
  if (o.aggiungi && o.aggiungi !== o.cella) {
    const a = o.aggiungi === 'infinito' ? ornamentoInfinito(caso(seme + 99), '', o.dettaglio).r.cella : o.aggiungi === 'rosone' ? rosone({ ...o, angoliRosone: false }, caso(seme + 99)) : clona((CELLE as any)[o.aggiungi]?.cella)
    if (a) c = unisci(c, a, o.parti)
  }
  if (o.variazione > 0) c = varia(c, rnd, o.variazione)
  // da sola, senza cornice, i riempitivi degli angoli e dei lati resterebbero sospesi nel vuoto
  if (o.disposizione === 'solo' && !c.angoliDentro && (c.angoli || c.lati)) c = { ...c, angoli: undefined, lati: undefined }
  r = { ...r, cella: c }
  return { c, r }
}

export interface ColoriOrnato { bg: string; ink: string; acc: string }

/**
 * Disegna l'ornamento su un foglio W×H. Con fondo=false il foglio resta trasparente (un elemento da mettere dentro).
 * Restituisce false se non c'è niente da disegnare.
 */
export function disegnaOrnamento(ctx: CanvasRenderingContext2D, W: number, H: number, o: OpzioniOrnato, seme: number, col: ColoriOrnato, fondo = true): boolean {
  const { c, r } = piastrella(o, seme)
  const L = c.lato ?? 120
  const rnd = caso(seme + 5)
  const ps = posti(o, r, L, W, H, rnd)
  if (!ps.length) return false
  const coloreDi = (ruolo: string, i: number, j: number, tinta?: number) => {
    switch (o.colore) {
      case 'parti': if (tinta != null) return tinta % 2 ? col.acc : col.ink
        return ruolo === 'centro' || ruolo === 'fusto' || ruolo === 'contenuto' ? col.ink : col.acc
      case 'righe': return j % 2 ? col.acc : col.ink
      case 'colonne': return i % 2 ? col.acc : col.ink
      case 'scacchi': return (i + j) % 2 ? col.acc : col.ink
      default: return col.ink
    }
  }
  // lo spessore più sottile che si vede ancora bene a questa grandezza
  const minimo = Math.max(1.2, Math.min(W, H) * 0.0017) * o.spessore
  const filo = o.tratto === 'filo'
  const contorno = Math.max(1.2, Math.min(W, H) * 0.0016) * o.spessore
  /** le linee con lo spessore giusto, senza i punti più vicini di mezzo pixel (le simulazioni ne hanno migliaia) */
  const voce = (l: Linea, colore: string) => {
    const out: Punto[] = []
    for (let n = 0; n < l.length; n++) {
      const q = l[n], u = out[out.length - 1]
      if (u && n < l.length - 1 && Math.abs(q[0] - u[0]) + Math.abs(q[1] - u[1]) < 0.5) continue
      out.push([q[0], q[1], filo ? minimo : Math.max((q[2] ?? 0) * o.spessore, minimo)])
    }
    return { colore, punti: out }
  }
  const pennellaVoci = (g: CanvasRenderingContext2D, voci: { punti: Linea; colore: string }[]) => {
    g.lineJoin = 'round'; g.lineCap = 'round'
    if (o.tratto === 'contorno') {
      // il doppio filo: il corpo un po' più largo, poi lo si buca (resta il fondo, o il trasparente)
      for (const v of voci) tratteggia(g, v.punti, v.colore, contorno * 2)
      g.globalCompositeOperation = 'destination-out'
      for (const v of voci) tratteggia(g, v.punti, '#000')
      g.globalCompositeOperation = 'source-over'
    } else for (const v of voci) tratteggia(g, v.punti, v.colore)
  }
  const lv = document.createElement('canvas'); lv.width = W; lv.height = H
  const g = lv.getContext('2d')!
  let qualcosa = false
  if (ps.length <= 2) {
    const voci: { punti: Linea; colore: string }[] = []
    for (const p of ps) for (const pz of lineeDi(c, p.k, p.M)) for (const l of pz.linee) if (l.length > 1) voci.push(voce(l, coloreDi(pz.ruolo, p.i, p.j, pz.tinta)))
    pennellaVoci(g, voci); qualcosa = voci.length > 0
  } else {
    // molte piastrelle: ognuna (per contenuto e colore) si disegna una volta sola, poi si ripete come un timbro
    const sc = Math.sqrt(Math.abs(ps[0].M[0] * ps[0].M[3] - ps[0].M[1] * ps[0].M[2]))
    const chiaveColore = (i: number, j: number) => (o.colore === 'righe' ? j % 2 : o.colore === 'colonne' ? i % 2 : o.colore === 'scacchi' ? (i + j) % 2 : 0)
    const timbri = new Map<string, { cv: HTMLCanvasElement; ox: number; oy: number } | null>()
    for (const p of ps) {
      const ck = chiaveColore(p.i, p.j), key = `${p.k}:${ck}`
      if (!timbri.has(key)) {
        const S: M6 = [sc, 0, 0, sc, 0, 0]
        const pezzi = lineeDi(c, p.k, S)
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
        for (const pz of pezzi) for (const l of pz.linee) for (const q of l) { const w = (q[2] ?? 0) * o.spessore + minimo + contorno * 2; x0 = Math.min(x0, q[0] - w); y0 = Math.min(y0, q[1] - w); x1 = Math.max(x1, q[0] + w); y1 = Math.max(y1, q[1] + w) }
        if (!isFinite(x0) || (x1 - x0) * (y1 - y0) > 64e6) { timbri.set(key, null); continue }
        const pad = 2, cv = document.createElement('canvas'); cv.width = Math.ceil(x1 - x0 + pad * 2); cv.height = Math.ceil(y1 - y0 + pad * 2)
        const ox = pad - x0, oy = pad - y0
        const voci: { punti: Linea; colore: string }[] = []
        for (const pz of pezzi) for (const l of pz.linee) if (l.length > 1) voci.push(voce(l.map(q => [q[0] + ox, q[1] + oy, q[2]]), coloreDi(pz.ruolo, ck, ck, pz.tinta)))
        pennellaVoci(cv.getContext('2d')!, voci)
        timbri.set(key, voci.length ? { cv, ox, oy } : null)
      }
      const t = timbri.get(key)
      if (!t) continue
      // dalla piastrella in scala sc alla pagina: M · (1/sc) · trasla(−ox, −oy)
      const A = T.comp(T.comp(p.M, [1 / sc, 0, 0, 1 / sc, 0, 0]), T.trasla(-t.ox, -t.oy))
      g.setTransform(A[0], A[1], A[2], A[3], A[4], A[5]); g.drawImage(t.cv, 0, 0); qualcosa = true
    }
    g.setTransform(1, 0, 0, 1, 0, 0)
  }
  if (!qualcosa) return false
  if (fondo) { ctx.fillStyle = col.bg; ctx.fillRect(0, 0, W, H) }
  ctx.drawImage(lv, 0, 0)
  return true
}
