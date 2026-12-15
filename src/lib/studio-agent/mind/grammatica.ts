// ── la grammatica delle tavole ──
// Le ricette non sono un elenco di tavole già pensate, né una gabbia: sono una grammatica. Una tavola è fatta di strati con
// un ruolo (il fondo, i campi di materia, le figure, il controcanto, l'intarsio, i dettagli, la luce, la grana); le regole
// dicono come i ruoli si combinano (quanti campi e con quale fusione, dove sta il protagonista, cosa gli fa da contrappunto,
// cosa si ripete) e un ruolo può contenere un'altra composizione (una figura riempita da campi suoi: l'intarsio). Le fonti
// di ogni ruolo non sono scritte qui: sono tutti gli strumenti della bottega, letti per la loro natura, e quelli che
// nasceranno (un generatore nuovo dell'officina, uno strumento nuovo) entrano da soli. Così le combinazioni non finiscono.
//
// Le regole sono il punto di partenza, non un obbligo. Ognuno le pesa col suo gusto (pesi che impara dall'esito di quello
// che fa) e può infrangerle quando gli va, sapendo di farlo: una fonte fuori dal suo ruolo, una fusione d'effetto, una
// scala che esce dalla pagina, niente fondo, troppe ripetizioni, un intarsio dentro l'intarsio. Ogni rottura si dice nel
// verbale, e impara se rompere gli conviene (a chi rompendo fa tavole migliori viene più voglia di rompere).
import type { AgentState } from '../core/types'
import type { AlLavoro } from './mani'
import { TOOLS, type Params, type ToolCtx } from '../hands/tools'
import { emptySheet, flatten, newCanvas, sfuma, type Sheet, type Layer } from '../hands/sheet'
import { ingombro } from './messi'
import { pennella, maschera } from './atlante'
import { vuole } from './individuo'
import { proponiImpaginazione } from '../hands/impagina'
import { inventa, muta, incrocia, nomina, geni, type Genoma } from '@/components/studio/genera/ricettario'

export type Ruolo = 'fondo' | 'campo' | 'materia' | 'figura' | 'controcanto' | 'intarsio' | 'dettaglio' | 'luce' | 'grana'
type GCO = GlobalCompositeOperation
export type Nodo = {
  ruolo: Ruolo; tool: string; p: Params; perche: string
  // dove e come entra: per i ruoli a tutta pagina conta solo la fusione
  x: number; y: number; s: number; rot: number; alpha: number; blend: GCO
  stile?: 'netto' | 'pennello' | 'maschera'
  n?: number; schema?: 'sparsi' | 'fila' | 'anello' | 'griglia' // le ripetizioni dei dettagli
  dentro?: Nodo[] // l'intarsio: la composizione dentro la sagoma
  rotta?: string // se infrange una regola, quale e come
}
export type Derivazione = { fondo: string; nodi: Nodo[]; regole: string[] }
/** l'intenzione che la grammatica serve (la stessa di intenzione.ts, letta solo per quello che serve qui) */
export type PerGrammatica = { soggetti: { parola: string; aspetto: string }[]; rel: { a: number; r: string; b: number } | null; q: { luce: string; materia: string; peso: string; ritmo: string; scala: string }; colori: string[] }

// ── le fonti di ogni ruolo: lette dagli strumenti per la loro natura (uno strumento nuovo entra da solo) ──
const MAI = new Set(['scrivi', 'tipografia', 'taglia', 'togli', 'disponi', 'fondo'])
const PER_NATURA: Record<Ruolo, string[]> = {
  fondo: ['ricettario', 'materia', 'ripetizione', 'struttura', 'luce'], campo: ['materia', 'ripetizione', 'struttura', 'trasformazione'],
  materia: ['materia', 'trasformazione'], figura: ['segno', 'struttura', 'ripetizione', 'trasformazione'],
  controcanto: ['ricettario', 'segno', 'ripetizione', 'struttura'], intarsio: ['segno', 'struttura'], dettaglio: ['segno', 'ripetizione', 'struttura'],
  luce: ['luce'], grana: ['materia'],
}
// quello che la bottega ha già imparato a fare bene in quel ruolo (i suggerimenti delle ricette di prima): pesano di più
const PREFERITI: Partial<Record<Ruolo, string[]>> = {
  fondo: ['shader', 'pattern', 'semina', 'universo', 'acqua', 'codice', 'texture', 'ondine', 'colata', 'mosaico'],
  campo: ['ricettario', 'cristallo', 'camera', 'universo', 'semina', 'pattern', 'shader', 'grana', 'retino', 'flusso', 'ondine', 'muffa', 'texture', 'vetro'],
  figura: ['ricettario', 'cristallo', 'atomi', 'roccia', 'cosmo', 'semina', 'muffa', 'albero', 'ornato', 'caleido', 'luce3d', 'camera', 'ricetta', 'geometria'],
  controcanto: ['ricettario', 'cristallo', 'camera', 'universo', 'pattern', 'ornato', 'flusso', 'traccia', 'geometria', 'retino'],
  intarsio: ['ricettario', 'semina', 'albero', 'muffa', 'cristallo', 'geometria', 'atomi'],
  dettaglio: ['ricettario', 'semina', 'traccia', 'albero', 'geometria', 'ornato', 'atomi'],
  materia: ['grana', 'retino', 'dither', 'deforma', 'stiro', 'sfasa', 'affettatore', 'filtro', 'memoria', 'ombra'],
  luce: ['luce', 'duotono', 'luce3d'], grana: ['grana', 'retino', 'dither', 'texture'],
}
/** i generatori di pattern (Cristallo, la camera, l'universo di stateyour): portano un'impaginazione loro (fregio,
 *  rosone, composizione…), sono la parte decorativa ed editoriale della tavola, e pesano di più */
const PATTERN = new Set(['cristallo', 'camera', 'universo'])
/** il linguaggio in uso lavora coi pattern: i suoi strumenti preferiti li chiamano */
const chiamaPattern = (pref?: string[]) => !!pref?.some(x => /pattern|ornato|caleido|cristallo|camera/.test(x))
const fonti = (ruolo: Ruolo, fuori = false) => TOOLS.filter(t => !MAI.has(t.id) && (fuori || PER_NATURA[ruolo].includes(t.nature) || PREFERITI[ruolo]?.includes(t.id))).map(t => t.id)

// ── il gusto di ognuno per le regole e per le rotture (si salva nello stato) ──
type Gusto = { w: Record<string, number>; rotte: { n: number; m: number }; media: number; n: number; ricette?: { g: Genoma; v: number }[] }
type ConGrammatica = AgentState & { grammatica?: Record<string, Gusto> }
const gustoDi = (st: AgentState, id: string): Gusto => (((st as ConGrammatica).grammatica ??= {})[id] ??= { w: {}, rotte: { n: 0, m: 0 }, media: 0.5, n: 0 })
const pesoRegola = (g: Gusto, k: string) => Math.exp(Math.max(-2, Math.min(2, g.w[k] ?? 0)))

const G = (chi: AlLavoro, k: string) => chi.geni?.[k] ?? 0.5
const uno = <T,>(r: () => number, xs: readonly T[]) => xs[Math.floor(r() * xs.length)]
const tra = (r: () => number, a: number, b: number) => a + (b - a) * r()
const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x))
function pesato<T extends string>(r: () => number, w: Record<T, number>): T { const ks = Object.keys(w) as T[], t = ks.reduce((a, k) => a + Math.max(0, w[k]), 0); let x = r() * t; for (const k of ks) if ((x -= Math.max(0, w[k])) <= 0) return k; return ks[0] }

const FUSIONI_CAMPO: GCO[] = ['multiply', 'multiply', 'overlay', 'screen', 'source-over'] // niente soft-light: impasta
const FUSIONI_EFFETTO: GCO[] = ['difference', 'exclusion', 'hard-light', 'color-dodge', 'luminosity', 'hue']

/** una ricetta dal ricettario di chi lavora: una che gli è riuscita, mutata o incrociata con un'altra, oppure una nuova
 *  inventata col suo gusto per i geni. Portarla fuori misura (numeri oltre l'intervallo in cui il gesto riesce) è una rottura. */
function dalRicettario(g: Gusto, r: () => number, ruolo: Ruolo, rompe: (cosa: string) => boolean): { g: Genoma; come: string; fuori: boolean } {
  const pesi: Record<string, number> = {}; for (const [k, v] of Object.entries(g.w)) if (k.startsWith('gene:')) pesi[k.slice(5)] = v
  const mie = (g.ricette ?? []).slice().sort((a, b) => b.v - a.v), fuori = rompe('ricetta fuori misura')
  let x: Genoma, come: string
  if (mie.length && r() < Math.min(0.7, 0.2 + mie.length * 0.08)) {
    const a = mie[Math.floor(Math.pow(r(), 2) * mie.length)].g
    if (mie.length > 1 && r() < 0.3) { const b = mie[Math.floor(r() * mie.length)].g; x = muta(incrocia(a, b, r), r, 0.15, fuori); come = `incrocia due sue ricette: ${nomina(x)}` }
    else { x = muta(a, r, 0.12 + 0.3 * r(), fuori); come = `riprende una sua ricetta: ${nomina(x)}` }
  } else { x = inventa(r, { pesi }); if (fuori) x = muta(x, r, 0.5, true); come = `inventa una ricetta: ${nomina(x)}` }
  // a tutta pagina la ricetta sta sola al centro o si ripete per coprire; come dettaglio è un segno solo
  if (ruolo === 'dettaglio' || ruolo === 'figura' || ruolo === 'intarsio') x.posa = { k: r() < 0.75 ? 'uno' : 'specchio', p: [0.9, 0.5, 0.5] }
  return { g: x, come, fuori }
}

/** la derivazione: le regole (pesate dal gusto di chi lavora) applicate all'intenzione, con le rotture che decide di fare */
export function deriva(st: AgentState, it: PerGrammatica, chi: AlLavoro, r: () => number, c: ToolCtx, vuoto: Sheet): Derivazione {
  const g = gustoDi(st, chi.id), regole: string[] = [], nodi: Nodo[] = []
  const conPattern = chiamaPattern(c.preferiti)
  // la voglia di rompere: dalla novità, dal temperamento, dal disordine; e da com'è andata le altre volte che ha rotto
  const pRompe = cl(0.04 + 0.16 * G(chi, 'novita') + 0.1 * G(chi, 'temperamento') + 0.08 * (1 - G(chi, 'ordine')) + (g.rotte.n >= 3 ? 0.6 * (g.rotte.m - g.media) : 0), 0.01, 0.6)
  // rompere è una scelta, non un'abitudine: in una tavola si rompe una cosa (la seconda è rara, la terza mai), e la
  // voglia per ogni punto è divisa per i punti in cui si potrebbe rompere, così il Cauto rompe poco e l'Inquieto di più
  let rotte = 0
  const rompe = (cosa: string) => { if (rotte >= 2) return false; const p = (pRompe / 4) * (rotte ? 0.2 : 1); const si = vuole(chi.id, p, r, [cosa]); if (si) rotte++; return si }
  const scegli = (ruolo: Ruolo, perche: string): { tool: string; rotta?: string } => {
    const dentro = fonti(ruolo).filter(id => { try { return TOOLS.find(t => t.id === id)!.available(vuoto, c) } catch { return false } })
    const esp = (id: string) => (1 + Math.max(0, chi.mano.tools[id]?.gain ?? 0) * 2) * (PREFERITI[ruolo]?.includes(id) ? 2 : 1) * (PATTERN.has(id) && ruolo !== 'fondo' && ruolo !== 'materia' && ruolo !== 'grana' && ruolo !== 'luce' ? (conPattern ? 3 : 1.6) : 1) * pesoRegola(g, `${ruolo}:${id}`)
    if (rompe(`fonte ${ruolo}`)) {
      const fuori = fonti(ruolo, true).filter(id => !dentro.includes(id) && TOOLS.find(t => t.id === id)?.available(vuoto, c))
      if (fuori.length) { const tool = uno(r, fuori); return { tool, rotta: `usa ${tool} come ${ruolo}, che non è il suo ruolo (${perche})` } }
    }
    return { tool: pesato(r, Object.fromEntries(dentro.map(id => [id, esp(id) * (0.5 + r())])) as Record<string, number>) }
  }
  const proponi = (tool: string) => { try { return TOOLS.find(t => t.id === tool)!.propose(vuoto, c) } catch { return {} } }
  const nodo = (ruolo: Ruolo, perche: string, extra: Partial<Nodo> = {}): Nodo => {
    const sc = scegli(ruolo, perche), p = proponi(sc.tool)
    let rotta = sc.rotta
    // i motivi dei mondi (Cristallo, la camera, l'universo) si impaginano secondo il ruolo: superficie o figura in pagina
    if (sc.tool === 'cristallo' || sc.tool === 'camera' || sc.tool === 'universo') {
      const pi: Record<string, number> = {}; for (const [k, v] of Object.entries(g.w)) if (k.startsWith('imp:')) pi[k] = v
      const libera = rompe('impaginazione fuori griglia'); p.imp = proponiImpaginazione(r, TUTTA.has(ruolo), { pesi: pi, libera })
      if (libera && !rotta) rotta = `impagina ${sc.tool} fuori griglia`
    }
    if (sc.tool === 'ricettario') { const x = dalRicettario(g, r, ruolo, rompe); p.genoma = x.g; p.piece = !TUTTA.has(ruolo); perche = `${perche}: ${x.come}`; if (x.fuori && !rotta) rotta = `porta la ricetta fuori misura (${nomina(x.g)})` }
    return { ruolo, tool: sc.tool, p, perche, x: 0.5, y: 0.5, s: 1, rot: 0, alpha: 1, blend: 'source-over', rotta, ...extra }
  }
  const lum = (h: string) => { const n = parseInt(h.replace('#', '').slice(0, 6), 16); return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 }
  const ord = it.colori.slice().sort((a, b) => lum(a) - lum(b))
  const fondo = it.q.luce === 'notte' ? ord[0] : it.q.luce === 'alba' || it.q.peso === 'leggero' ? ord[ord.length - 1] : uno(r, it.colori)

  // 1. il fondo: una materia a tutta pagina (la carta nuda è una rottura)
  if (rompe('carta nuda')) regole.push('rompe: niente fondo, la carta nuda')
  else { nodi.push(nodo('fondo', 'il fondo, a tutta pagina')); regole.push('fondo') }
  // la tavola composta, il caso di tutti i giorni: la carta, una composizione procedurale fatta con un generatore di
  // pattern (rosone, tappeto, fasce, griglie, medaglioni…) che è la struttura della pagina, al più una figura sola.
  // Poche cose, impaginate: è il lavoro del designer. Il collage a molti strati resta, ma è la rottura, non la regola
  const disp = ['cristallo', 'camera'].filter(id => { try { return TOOLS.find(t => t.id === id)!.available(vuoto, c) } catch { return false } })
  // in ogni linguaggio: dove il linguaggio chiama i pattern è la via di tutti i giorni; altrove la sceglie chi lavora,
  // quanto gli piacciono quei generatori (niente è escluso, cambia solo quanto è probabile)
  const vuoleComposta = conPattern ? !rompe('collage invece della tavola composta') : r() < cl(0.38 + 0.4 * Math.max(0, ...disp.map(id => chi.mano.tools[id]?.gain ?? 0)), 0.3, 0.75)
  if (disp.length && vuoleComposta) {
    // sotto la composizione la carta: nuda, o con una grana leggera (niente fondi che fanno immagine: la struttura è lei)
    for (let k = nodi.length - 1; k >= 0; k--) if (nodi[k].ruolo === 'fondo') nodi.splice(k, 1)
    const calmi = ['grana', 'retino', 'texture'].filter(id => { try { return TOOLS.find(t => t.id === id)!.available(vuoto, c) } catch { return false } })
    if (calmi.length && r() < 0.5) { const tf = uno(r, calmi); nodi.push({ ruolo: 'fondo', tool: tf, p: proponi(tf), perche: 'la carta, con una grana leggera', x: 0.5, y: 0.5, s: 1, rot: 0, alpha: tra(r, 0.35, 0.7), blend: 'multiply' }) }
    const tool = uno(r, disp), p = proponi(tool), pi: Record<string, number> = {}; for (const [k, v] of Object.entries(g.w)) if (k.startsWith('imp:')) pi[k] = v
    // la regia della pagina, da designer: prima dove stanno le parole, poi la disposizione del motivo che le lascia
    // respirare o le incornicia (una fascia riservata nel pieno, una metà, un fregio, un riquadro, un medaglione, una
    // colonna, una cornice). Ogni scelta pesa col gusto di chi impagina (quello che gli è riuscito torna)
    const R = regiaPagina(r, pi)
    p.imp = { ...proponiImpaginazione(r, true, { pesi: pi }), ...R.imp }
    nodi.push({ ruolo: 'campo', tool, p, perche: `la struttura della pagina: ${R.perche}, con ${tool}`, x: 0.5, y: 0.5, s: 1, rot: 0, alpha: 1, blend: 'source-over' }); regole.push(`tavola composta (${R.imp.forma}; ${R.perche})`)
    if (r() < 0.3) { const pf = proponi('ricettario'), x = dalRicettario(g, r, 'figura', rompe); pf.genoma = x.g; pf.piece = true
      // la figura sta su un punto forte fuori dalla zona delle parole
      const Z = R.imp.zonaTesto!, fuori = ([[1 / 3, 1 / 3], [2 / 3, 1 / 3], [0.5, 0.38], [1 / 3, 2 / 3], [2 / 3, 2 / 3], [0.5, 0.62]] as [number, number][]).filter(([x, y]) => !(x > Z.x0 - 0.1 && x < Z.x1 + 0.1 && y > Z.y0 - 0.14 && y < Z.y1 + 0.1))
      const [fx, fy] = fuori.length ? uno(r, fuori) : [0.5, 0.36]
      nodi.push({ ruolo: 'figura', tool: 'ricettario', p: pf, perche: `una figura sola: ${x.come}`, x: fx, y: fy, s: tra(r, 0.28, 0.42), rot: 0, alpha: 1, blend: 'multiply' }); regole.push('una figura') }
    return { fondo, nodi, regole }
  }
  // 2. i campi: da uno a tre strati di materia, trasparenti, con una fusione che li lega (più strati: una rottura)
  const nC = rompe('troppi campi') ? 4 + Math.floor(r() * 2) : Math.floor(tra(r, 0.5, 2.2) * (0.6 + 0.8 * pesoRegola(g, 'campi')) )
  for (let i = 0; i < nC; i++) { const fx = rompe('fusione d\'effetto'); nodi.push(nodo('campo', `campo ${i + 1}`, { alpha: tra(r, 0.5, 0.95), blend: fx ? uno(r, FUSIONI_EFFETTO) : uno(r, FUSIONI_CAMPO), ...(fx ? { rotta: 'una fusione d\'effetto su un campo' } : {}) })) }
  // un campo che è un pattern impaginato (carta, tappeto, rosone, composizione…) è la struttura decorativa della tavola:
  // resta solo e pieno, gli altri campi non ci si impastano sopra (tenerli tutti è una rottura)
  { const iP = nodi.findIndex(n => n.ruolo === 'campo' && PATTERN.has(n.tool))
    if (iP >= 0 && !rompe('pattern impastato con altri campi')) { const P = nodi[iP]; P.alpha = 1; P.blend = 'source-over'; for (let k = nodi.length - 1; k >= 0; k--) if (nodi[k].ruolo === 'campo' && k !== iP) nodi.splice(k, 1); regole.push('il pattern è la struttura: campo solo')
      // anche qui la regia della pagina: il pattern si dispone lasciando (o incorniciando) il posto alle parole
      if (P.tool !== 'universo') { const pi: Record<string, number> = {}; for (const [k, v] of Object.entries(g.w)) if (k.startsWith('imp:')) pi[k] = v
        const R = regiaPagina(r, pi); P.p.imp = { ...proponiImpaginazione(r, true, { pesi: pi }), ...R.imp }; P.perche = `${P.perche}; ${R.perche}`; regole.push(`regia della pagina (${R.imp.forma})`) } } }
  if (nC) regole.push(`campi ×${nC}${nC > 3 ? ' (rompe: più di tre)' : ''}`)
  // 3. le figure: una per soggetto; il protagonista su un terzo o al centro, la scala dall'intenzione; lo stile del segno
  const big = it.q.scala === 'monumentale' ? tra(r, 0.7, 1.0) : tra(r, 0.32, 0.55)
  const terzi: [number, number][] = [[1 / 3, 1 / 3], [2 / 3, 1 / 3], [1 / 3, 0.55], [2 / 3, 0.55], [0.5, 0.45]]
  it.soggetti.forEach((so, i) => {
    if (so.aspetto === 'campo') { nodi.push(nodo('campo', `«${so.parola}» come campo`, { alpha: tra(r, 0.5, 0.9), blend: uno(r, FUSIONI_CAMPO) })); return }
    const [x, y] = i === 0 ? uno(r, terzi) : [0.5, 0.5]
    let s = i === 0 ? big : big * tra(r, 0.35, 0.6), rotta: string | undefined
    if (i === 0 && rompe('scala fuori pagina')) { s = tra(r, 1.4, 2.2); rotta = `«${so.parola}» così grande che esce dalla pagina` }
    const stile = pesato(r, { netto: 1 * pesoRegola(g, 'stile:netto'), pennello: 1.3 * pesoRegola(g, 'stile:pennello'), maschera: 1.3 * pesoRegola(g, 'stile:maschera') }) as Nodo['stile']
    const ruolo: Ruolo = so.aspetto === 'folla' ? 'dettaglio' : r() < 0.25 * pesoRegola(g, 'intarsio') ? 'intarsio' : 'figura'
    const N = nodo(ruolo, `«${so.parola}» come ${so.aspetto}`, { x, y, s, rot: it.q.ritmo === 'disperso' ? (r() - 0.5) * 0.6 : 0, stile, rotta: rotta ?? undefined })
    if (ruolo === 'dettaglio') { N.n = 5 + Math.floor(r() * 10); N.schema = uno(r, ['sparsi', 'fila', 'anello', 'griglia'] as const); N.s = big * 0.22 }
    if (ruolo === 'intarsio') {
      const prof = rompe('intarsio nell\'intarsio') ? 2 : 1
      N.dentro = Array.from({ length: 1 + Math.floor(r() * 2) }, (_, k) => nodo('campo', `dentro «${so.parola}» ${k + 1}`, { alpha: k ? tra(r, 0.3, 0.7) : 1, blend: k ? uno(r, FUSIONI_CAMPO) : 'source-over' }))
      if (prof === 2) { N.dentro.push(nodo('intarsio', 'un intarsio dentro l\'intarsio', { s: 0.5, stile: 'netto', dentro: [nodo('campo', 'il campo più dentro')] })); N.rotta = 'un intarsio dentro l\'intarsio' }
      regole.push(`intarsio in «${so.parola}»`)
    }
    nodi.push(N)
  })
  // 4. la relazione mette le figure in rapporto (la regola delle posizioni di prima, sulle figure vere)
  const F = nodi.filter(n => n.ruolo === 'figura' || n.ruolo === 'intarsio' || n.ruolo === 'dettaglio'), a = F[0], b = F[1], j = () => (r() - 0.5) * 0.12
  if (a && b) switch (it.rel?.r) {
    case 'emerge da': b.x = a.x + j(); b.y = a.y - a.s * 0.35; break
    case 'contiene': b.x = a.x; b.y = a.y; b.s = a.s * 0.4; break
    case 'si scioglie in': b.x = a.x + 0.15; b.y = a.y + 0.1; b.alpha = 0.55; b.blend = 'soft-light'; break
    case 'attraversa': b.s = 1.2; b.rot = (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.4); b.x = 0.5; b.y = 0.5; break
    case 'fa ombra a': b.x = a.x + 0.06; b.y = a.y + 0.08; b.s = a.s; b.alpha = 0.45; b.blend = 'multiply'; break
    case 'si ripete in': b.n = 7; b.schema = 'sparsi'; b.s = a.s * 0.25; break
    case 'si oppone a': a.x = 0.3; b.x = 0.7; a.y = 0.4 + j(); b.y = 0.6 + j(); b.s = a.s; break
    case 'resta solo in': a.s = Math.min(a.s, 0.25); b.s = 1.3; b.alpha = 0.7; break
  }
  // 5. il controcanto: un'altra trama grande e leggera dietro al protagonista, che vibra con lui (il moiré dei mondi composti)
  if (a && r() < 0.45 * pesoRegola(g, 'controcanto')) { nodi.splice(nodi.indexOf(a), 0, nodo('controcanto', 'il controcanto, dietro al protagonista', { x: a.x + (r() - 0.5) * 0.2, y: a.y + (r() - 0.5) * 0.2, s: Math.max(0.9, a.s * 1.6), alpha: tra(r, 0.25, 0.55), blend: uno(r, ['multiply', 'screen', 'overlay'] as GCO[]), stile: 'netto' })); regole.push('controcanto') }
  // 6. i dettagli: piccoli segni che tornano (il ritmo pulsante e disperso li vuole; troppi: una rottura)
  if (it.q.ritmo !== 'fermo' && r() < 0.5 * pesoRegola(g, 'dettagli')) { const tanti = rompe('troppe ripetizioni'); nodi.push(nodo('dettaglio', 'i dettagli che tornano', { n: tanti ? 30 + Math.floor(r() * 30) : 3 + Math.floor(r() * 9), schema: it.q.ritmo === 'disperso' ? 'sparsi' : uno(r, ['fila', 'anello', 'griglia'] as const), s: tra(r, 0.06, 0.14), stile: 'netto', ...(tanti ? { rotta: 'i dettagli diventano una folla' } : {}) })); regole.push('dettagli') }
  // 7. la materia, la luce, la grana: i trattamenti che l'intenzione chiede (e a volte quelli che non chiede)
  const vuoleMateria = it.q.materia !== 'liscia', vuoleLuce = it.q.luce !== 'piena'
  if (vuoleMateria && r() < 0.8) { nodi.push(nodo('materia', `materia ${it.q.materia}`)); regole.push('materia') }
  if (vuoleLuce && r() < 0.3) { nodi.push(nodo('luce', `luce ${it.q.luce}`)); regole.push('luce') }
  if (r() < 0.55 * pesoRegola(g, 'grana')) { nodi.push(nodo('grana', 'la grana su tutto')); regole.push('grana') }
  for (const n of nodi) if (n.rotta) regole.push(`rompe: ${n.rotta}`)
  return { fondo, nodi, regole }
}

// ── l'esecuzione: dagli strati alla tavola ──
const TUTTA = new Set<Ruolo>(['fondo', 'campo', 'materia', 'luce', 'grana'])
async function pezzo(n: Nodo, c: ToolCtx, W: number, H: number, colori: string[], r: () => number): Promise<HTMLCanvasElement | null> {
  const t = TOOLS.find(x => x.id === n.tool); if (!t) return null
  let s: Sheet; try { s = await t.apply(emptySheet(W, H, 'rgba(0,0,0,0)'), n.p, c) } catch { return null }
  const ing = ingombro(s); if (ing.copre < 0.004) return null
  let cv = flatten({ ...s, bg: 'rgba(0,0,0,0)' }, 1)
  if (ing.copre < 0.75) { const x0 = Math.max(0, ing.x0 - 0.02) * W, y0 = Math.max(0, ing.y0 - 0.02) * H, w = Math.min(1, ing.x1 + 0.02) * W - x0, h = Math.min(1, ing.y1 + 0.02) * H - y0; if (w > 8 && h > 8) { const k = newCanvas(Math.round(w), Math.round(h)); k.getContext('2d')!.drawImage(cv, x0, y0, w, h, 0, 0, w, h); cv = k } }
  const col = colori[1] ?? colori[0] ?? '#111111'
  try { if (n.stile === 'pennello') cv = pennella(cv, col, r, colori); else if (n.stile === 'maschera') cv = maschera(cv, r, c, colori) } catch { /* resta netto */ }
  // l'intarsio: dentro la sagoma, una composizione sua
  if (n.dentro?.length) { const sub = await componiStrati({ fondo: 'rgba(0,0,0,0)', nodi: n.dentro, regole: [] }, c, cv.width, cv.height, colori, r)
    if (sub) { const k = newCanvas(cv.width, cv.height), g = k.getContext('2d')!; g.drawImage(flatten(sub, 1), 0, 0, cv.width, cv.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(cv, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.35; g.drawImage(cv, 0, 0); cv = k } }
  return sfuma(cv, 0.025) // bordi appena ammorbiditi: la figura resta netta
}
const lid = () => `g${Math.random().toString(36).slice(2, 9)}`
function ripetizioni(n: Nodo): [number, number, number][] {
  const N = n.n ?? 1, out: [number, number, number][] = []
  for (let k = 0; k < N; k++) {
    const u = (k * 0.618034) % 1, v = (k * 0.381966 + 0.13) % 1
    if (n.schema === 'fila') out.push([0.12 + 0.76 * (N > 1 ? k / (N - 1) : 0.5), n.y, 1])
    else if (n.schema === 'anello') { const a = (k / N) * Math.PI * 2; out.push([n.x + Math.cos(a) * 0.28, n.y + Math.sin(a) * 0.22, 1]) }
    else if (n.schema === 'griglia') { const q = Math.ceil(Math.sqrt(N)); out.push([0.15 + 0.7 * ((k % q) + 0.5) / q, 0.15 + 0.7 * (Math.floor(k / q) + 0.5) / q, 1]) }
    else out.push([0.08 + 0.84 * u, 0.08 + 0.84 * v, 0.6 + 0.8 * ((k * 0.73) % 1)])
  }
  return out
}
/** da dove si stende uno strato a tutta pagina: un lato o un angolo (anche un po' fuori dal foglio) */
function nascita(r: () => number): [number, number] {
  const q = r()
  // mai dal centro: un fondo pieno che si allarga dal mezzo si legge come un buco, non come una stesura
  if (q < 0.55) return ([[0.5, -0.1], [0.5, 1.1], [-0.1, 0.5], [1.1, 0.5]] as [number, number][])[Math.floor(r() * 4)]
  return ([[-0.05, -0.05], [1.05, -0.05], [-0.05, 1.05], [1.05, 1.05]] as [number, number][])[Math.floor(r() * 4)]
}
/** fa la derivazione: gli strati a tutta pagina si applicano sul foglio, le figure si fanno a parte e si posano */
export async function componiStrati(d: Derivazione, c0: ToolCtx, W: number, H: number, colori: string[], r: () => number): Promise<Sheet | null> {
  const c: ToolCtx = { ...c0, tone: { ...c0.tone, bg: d.fondo === 'rgba(0,0,0,0)' ? c0.tone.bg : d.fondo }, colori, noText: true }
  let s: Sheet = emptySheet(W, H, d.fondo)
  for (const n of d.nodi) {
    const t = TOOLS.find(x => x.id === n.tool); if (!t) continue
    // un pattern impaginato (fregio, medaglione, rosone, composizione…) si posa sulla pagina com'è: l'impaginazione è
    // già il suo posto, i margini, la misura. Ritagliarlo e rimpicciolirlo come una figura ne butterebbe via il disegno
    if (PATTERN.has(n.tool) && n.p.imp && !TUTTA.has(n.ruolo)) {
      const prima = s.layers.length, gr = d.nodi.indexOf(n)
      try { s = await t.apply(s, n.p, c) } catch { continue }
      s = { ...s, layers: s.layers.map((l, i) => i >= prima ? { ...l, alpha: l.alpha * n.alpha, blend: n.blend === 'source-over' ? 'source-over' : n.blend, nasce: { modo: 'traccia' as const, gruppo: gr } } : l) }
      continue
    }
    if (TUTTA.has(n.ruolo)) {
      const prima = s.layers.length
      try { s = await t.apply(s, n.p, c) } catch { continue }
      // i livelli nuovi prendono la fusione e la trasparenza della regola (il fondo resta pieno)
      if (n.ruolo !== 'fondo') s = { ...s, layers: s.layers.map((l, i) => i >= prima ? { ...l, alpha: l.alpha * n.alpha, blend: n.blend } : l) }
      // come nasce: il fondo c'è già; un campo, una materia, la luce si stendono da un lato, da un angolo o dal centro
      { const da = nascita(r), gr = d.nodi.indexOf(n); s = { ...s, layers: s.layers.map((l, i) => i >= prima ? { ...l, nasce: n.ruolo === 'fondo' ? { modo: 'appare' as const } : { modo: 'stende' as const, da, gruppo: gr } } : l) } }
      continue
    }
    const cv = await pezzo(n, c, W, H, colori, r); if (!cv) continue
    // le figure crescono lungo il loro tratto; le ripetizioni di un motivo nascono insieme (stesso gruppo)
    const gr = d.nodi.indexOf(n)
    for (const [x, y, k] of ripetizioni(n)) s = { ...s, layers: [...s.layers, { id: lid(), kind: `${n.ruolo}:${n.tool}`, canvas: cv, x: n.n ? x : n.x, y: n.n ? y : n.y, scale: n.s * k, rot: n.rot, alpha: n.alpha, blend: n.blend, nasce: { modo: 'traccia', gruppo: gr } } as Layer] }
  }
  return s.layers.length ? s : null
}

/** una variazione della derivazione, per la revisione: un passo alla volta, e a volte una rottura */
export function varia(st: AgentState, d0: Derivazione, it: PerGrammatica, chi: AlLavoro, r: () => number, c: ToolCtx, vuoto: Sheet): { d: Derivazione; cosa: string } {
  const d: Derivazione = JSON.parse(JSON.stringify(d0)), m = r(), N = d.nodi
  const prova = deriva(st, it, chi, r, c, vuoto) // una derivazione nuova da cui prendere un pezzo
  if (!N.length || m < 0.12) { const x = uno(r, prova.nodi); if (x) { N.push(x); return { d, cosa: `aggiunge ${x.ruolo} con ${x.tool}${x.rotta ? ` (rompe: ${x.rotta})` : ''}` } } }
  const i = Math.floor(r() * N.length), n = N[i]
  if (m < 0.4) { try { n.p = TOOLS.find(t => t.id === n.tool)!.propose(vuoto, c) } catch { /* com'era */ } return { d, cosa: `rifà ${n.ruolo} (${n.tool}) con altre regolazioni` } }
  if (m < 0.58 && !TUTTA.has(n.ruolo)) { n.x = cl(n.x + (r() - 0.5) * 0.2, 0.05, 0.95); n.y = cl(n.y + (r() - 0.5) * 0.2, 0.05, 0.95); n.s *= 0.75 + 0.5 * r(); return { d, cosa: `sposta ${n.ruolo} (${n.tool})` } }
  if (m < 0.7) { n.blend = r() < 0.2 ? uno(r, FUSIONI_EFFETTO) : uno(r, FUSIONI_CAMPO); n.alpha = cl(n.alpha * (0.7 + 0.6 * r()), 0.15, 1); return { d, cosa: `${n.ruolo} in ${n.blend}` } }
  if (m < 0.85) { const alt = prova.nodi.find(x => x.ruolo === n.ruolo); if (alt) { N[i] = { ...n, tool: alt.tool, p: alt.p, rotta: alt.rotta }; return { d, cosa: `${n.ruolo}: ${n.tool} → ${alt.tool}` } } }
  if (N.length > 2 && n.ruolo !== 'fondo') { N.splice(i, 1); return { d, cosa: `toglie ${n.ruolo} (${n.tool})` } }
  return { d, cosa: 'niente' }
}

/** l'esito torna al gusto: le regole usate e le rotture fatte pesano di più se la tavola è venuta meglio del solito */
export function imparaGrammatica(st: AgentState, id: string, d: Derivazione, voto: number) {
  const g = gustoDi(st, id), A = voto - g.media, lr = 0.15
  for (const n of d.nodi) { const k = `${n.ruolo}:${n.tool}`; g.w[k] = Math.round(((g.w[k] ?? 0) + lr * A) * 1000) / 1000 }
  for (const k of ['campi', 'controcanto', 'dettagli', 'grana', 'intarsio']) if (d.regole.some(x => x.startsWith(k))) g.w[k] = Math.round(((g.w[k] ?? 0) + lr * A) * 1000) / 1000
  for (const n of d.nodi) if (n.stile) g.w[`stile:${n.stile}`] = Math.round(((g.w[`stile:${n.stile}`] ?? 0) + lr * A) * 1000) / 1000
  // il ricettario: i geni delle ricette usate pesano col voto; le ricette venute meglio del solito si tengono (dodici al più)
  const tutti = (ns: Nodo[]): Nodo[] => ns.flatMap(n => [n, ...tutti(n.dentro ?? [])])
  for (const n of tutti(d.nodi)) if (n.tool === 'ricettario' && (n.p.genoma as Genoma | undefined)?.segno) {
    const gen = n.p.genoma as Genoma
    for (const k of geni(gen)) g.w[`gene:${k}`] = Math.round(((g.w[`gene:${k}`] ?? 0) + lr * A) * 1000) / 1000
    if (A > 0) { (g.ricette ??= []).push({ g: gen, v: voto }); g.ricette.sort((a, b) => b.v - a.v); g.ricette.length = Math.min(g.ricette.length, 12) }
  }
  for (const n of tutti(d.nodi)) { const f = (n.p.imp as { forma?: string } | undefined)?.forma; if (f) g.w[`imp:${f}`] = Math.round(((g.w[`imp:${f}`] ?? 0) + lr * A) * 1000) / 1000 }
  if (d.regole.some(x => x.startsWith('rompe'))) { g.rotte.n++; g.rotte.m += (voto - g.rotte.m) / Math.min(g.rotte.n, 20) }
  g.n++; g.media += (voto - g.media) / Math.min(g.n, 30)
  // la memoria resta piccola: i pesi quasi nulli si dimenticano
  for (const k of Object.keys(g.w)) if (Math.abs(g.w[k]) < 0.005) delete g.w[k]
}

/** la regia della pagina: dove vanno le parole e quale disposizione del motivo le accompagna */
type ZonaT = { x0: number; y0: number; x1: number; y1: number }
function regiaPagina(r: () => number, pi: Record<string, number>): { imp: Record<string, unknown> & { forma: string; zonaTesto?: ZonaT }; perche: string } {
  const basso: ZonaT = { x0: 0.07, y0: 0.68, x1: 0.93, y1: 0.95 }, alto: ZonaT = { x0: 0.07, y0: 0.06, x1: 0.93, y1: 0.33 }
  const scelte: { forma: string; imp: Record<string, unknown>; zona: ZonaT; w: number; perche: string }[] = []
  // il pieno (le composizioni procedurali e le trame): le parole in una fascia riservata, a filo, con i filetti
  const PIENE: [string, number][] = [['composizione', 4], ['rosone', 1.6], ['tappeto', 1.6], ['frontespizio', 1.2], ['anelli', 0.8], ['carta', 0.8], ['sovrastampa', 0.6], ['scacchiera', 0.6], ['mezzagoccia', 0.6], ['diagonali', 0.6], ['alternato', 0.7], ['arco', 0.5], ['gradiente', 0.5]]
  for (const [f, w] of PIENE) {
    scelte.push({ forma: f, imp: { pieno: true, banda: [0.64, 1] }, zona: basso, w: w * 0.6, perche: `${f} a tutta pagina, le parole nella fascia riservata in basso` })
    scelte.push({ forma: f, imp: { pieno: true, banda: [0, 0.36] }, zona: alto, w: w * 0.4, perche: `${f} a tutta pagina, le parole nella fascia riservata in alto` })
  }
  // le disposizioni parziali: il motivo da una parte, le parole dall'altra
  scelte.push({ forma: 'meta', imp: { lato: 'sopra' }, zona: { ...basso, y0: 0.58 }, w: 1.4, perche: 'il motivo nella metà alta, le parole sotto' })
  scelte.push({ forma: 'meta', imp: { lato: 'sotto' }, zona: { ...alto, y1: 0.45 }, w: 0.9, perche: 'il motivo nella metà bassa, le parole sopra' })
  scelte.push({ forma: 'fregio', imp: { dove: 0.2, misura: 0.22 + r() * 0.12 }, zona: { ...basso, y0: 0.5 }, w: 1.1, perche: 'un fregio in alto, le parole sotto' })
  scelte.push({ forma: 'fregio', imp: { dove: 0.84, misura: 0.18 + r() * 0.1 }, zona: { ...alto, y1: 0.6 }, w: 0.8, perche: 'un fregio al piede, le parole sopra' })
  scelte.push({ forma: 'riquadro', imp: { dove: 0.32, misura: 0.3 + r() * 0.2 }, zona: basso, w: 1.2, perche: 'un riquadro nel terzo alto, le parole sotto' })
  scelte.push({ forma: 'medaglione', imp: { dove: 0.3, misura: 0.25 + r() * 0.2 }, zona: basso, w: 1.2, perche: 'un medaglione sul terzo alto, le parole sotto' })
  scelte.push({ forma: 'emblema', imp: { misura: 0.12 + r() * 0.1 }, zona: basso, w: 0.8, perche: 'un emblema sulla sezione aurea, le parole sotto' })
  scelte.push({ forma: 'colonna', imp: { dove: 0.12, misura: 0.24 + r() * 0.1 }, zona: { x0: 0.4, y0: 0.3, x1: 0.93, y1: 0.95 }, w: 0.9, perche: 'una colonna a sinistra, le parole nelle colonne a destra' })
  scelte.push({ forma: 'colonna', imp: { dove: 0.88, misura: 0.24 + r() * 0.1 }, zona: { x0: 0.07, y0: 0.3, x1: 0.6, y1: 0.95 }, w: 0.7, perche: 'una colonna a destra, le parole a sinistra' })
  scelte.push({ forma: 'cornice', imp: { misura: 0.1 + r() * 0.12 }, zona: { x0: 0.18, y0: 0.56, x1: 0.82, y1: 0.84 }, w: 0.9, perche: 'una cornice, le parole dentro' })
  scelte.push({ forma: 'riserva', imp: { pieno: true }, zona: basso, w: 0.7, perche: 'il motivo con la sua riserva, le parole lì' })
  const pesi = scelte.map(x => x.w * Math.exp(Math.max(-1.5, Math.min(1.5, pi[`imp:${x.forma}`] ?? 0))))
  let q = r() * pesi.reduce((a, b) => a + b, 0), k = 0; for (; k < scelte.length - 1; k++) if ((q -= pesi[k]) <= 0) break
  const S = scelte[k]
  return { imp: { ...S.imp, forma: S.forma, zonaTesto: S.zona }, perche: S.perche }
}
