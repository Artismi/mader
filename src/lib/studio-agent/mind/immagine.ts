/**
 * L'immagine mentale: un abitante immagina una cosa e la guarda con i propri occhi. È analisi per sintesi (la macchina di
 * Helmholtz, Dayan e altri 1995): un generatore e un riconoscitore insieme, tutti e due procedurali.
 *
 *  1. parola → senso: la descrizione simbolica (reader/descrizione.ts: genere, parti con quantità e posizione);
 *  2. senso → indirizzo: un programma di pezzi (blocco, colonna, palla, cono, tetto; doppi a specchio; tolti) nella
 *     lingua del moscerino di stateyour (public/stateyour/forme). Se la cosa è tra le 90 disegnate e lette dall'occhio di
 *     stateyour, si parte dal suo indirizzo (`dati/indirizzi.json`); se no si costruisce dalle PARTI, con i geoni di
 *     Biederman (1987: le parti come volumi semplici, riconosciute dalle proprietà non accidentali) e regole di posto
 *     (sopra, sotto, davanti, dietro) dalla descrizione. Perché due strade: l'esperimento 1 (scripts/esperimenti/
 *     odore-forma.mts) ha mostrato che l'odore delle sole parti aiuta le parole MAI viste (−10,8% di bit) ma confonde le
 *     viste (+34%): chi conosce la cosa la ricorda, chi non la conosce la compone dalle parti;
 *  3. indirizzo → immagine: la sagoma di fronte (`sagomaPezzi`), come la vedrebbero gli occhi;
 *  4. immagine → occhi: gli occhi composti la guardano, il corpo a fungo la riconosce e ne sente il valore;
 *  5. scegliere: tra poche varianti (vista di lato o di fronte, corpo a blocco o a palla) resta quella che l'abitante
 *     riconosce di più come la cosa (se ne ha un'impronta) o che rispetta di più la descrizione.
 * Si conserva solo il pensiero: parola, fonte, variante e pezzi arrotondati (poche decine di byte).
 */
import { descrizione } from '../reader/descrizione'
import { guarda, type Immagine } from '../eyes/occhio-composto'
import { proiezione, glomeruli, senti, kenyon, riconosci } from './fungo'
import { sensoDi, type Vista } from './guardare'

export interface Pezzo { tipo: 'blocco' | 'colonna' | 'palla' | 'cono' | 'tetto'; cx: number; cz: number; w: number; d: number; h: number; k: number; r1?: number; doppio: boolean; tolto: boolean; ruolo?: string }
/** il motore delle forme di stateyour, caricato una volta (nel browser da /stateyour/forme/, nelle prove da un percorso) */
export interface Forme { sagomaPezzi: (p: Pezzo[], n: number) => Float32Array; lingua: (p: Pezzo[], nome?: string) => string; indirizzi: Record<string, { pezzi: Pezzo[]; categoria: string; bit: number }> }
let forme: Forme | null = null
const importa = (u: string): Promise<any> => import(/* webpackIgnore: true */ /* turbopackIgnore: true */ u)
export async function caricaForme(base = '/stateyour/forme/', leggi?: (u: string) => Promise<any>): Promise<Forme | null> {
  if (forme) return forme
  try {
    const S = await importa(base + 'sagoma.js')
    const ind = leggi ? await leggi(base + 'dati/indirizzi.json') : await fetch(base + 'dati/indirizzi.json').then(r => r.json())
    forme = { sagomaPezzi: S.sagomaPezzi, lingua: S.lingua, indirizzi: ind.cose }
    return forme
  } catch { return null }
}

// ── dalle parti ai pezzi (geoni) ──
type Ruolo = 'gamba' | 'sopra' | 'testa' | 'coda' | 'lato' | 'schienale' | 'buco' | 'cima'
const GEONI: [RegExp, Pezzo['tipo'], Ruolo][] = [
  [/^(gamba|zampa|piede|piedistallo|palo|asta|stelo|gambo|arto)$/, 'colonna', 'gamba'],
  [/^(guscio|carapace|conchiglia|gobba)$/, 'palla', 'cima'],
  [/^(ruota|ruote)$/, 'palla', 'gamba'],
  [/^(tronco|fusto|colonna|torre|campanile|ciminiera|camino|canna|manico|collo)$/, 'colonna', 'sopra'],
  [/^(testa|capo|muso)$/, 'palla', 'testa'],
  [/^(chioma|fiore|corolla|cupola|pomo|bulbo|frutto|cappello|lampadina|globo)$/, 'palla', 'cima'],
  [/^(becco|corno|guglia|punta|pinnacolo|cono|aculeo|spina)$/, 'cono', 'testa'],
  [/^(tetto|falda|copertura|tettoia)$/, 'tetto', 'cima'],
  [/^(coda|strascico)$/, 'colonna', 'coda'],
  [/^(ala|ali|pinna|vela|braccio|remo)$/, 'blocco', 'lato'],
  [/^(schienale|spalliera)$/, 'blocco', 'schienale'],
  [/^(porta|finestra|portone|apertura|bocca|foro)$/, 'blocco', 'buco'],
  [/^(criniera|cresta)$/, 'blocco', 'cima'],
]
const CORPO: Record<string, Pezzo['tipo']> = { animale: 'blocco', pianta: 'colonna', 'oggetto fatto': 'blocco', cibo: 'palla', 'cosa naturale': 'palla', corpo: 'blocco', forma: 'blocco' }
const pz = (tipo: Pezzo['tipo'], cx: number, cz: number, w: number, h: number, o: Partial<Pezzo> = {}): Pezzo => ({ tipo, cx, cz, w, d: o.d ?? w, h, k: 1, r1: tipo === 'cono' ? w / 2 : undefined, doppio: false, tolto: false, ...o })

/** un indirizzo composto dalle parti della descrizione; variante: 0 di lato col corpo a blocco, 1 di fronte, 2 corpo a palla */
export function indirizzoDaParti(parola: string, variante = 0): { pezzi: Pezzo[]; attese: string[] } {
  const D = descrizione(parola)
  const cat = D?.parti.length ? (descrizioneCategoria(parola) ?? 'oggetto fatto') : 'oggetto fatto'
  // le parti sue prima, poi quelle ereditate dai generi (un vertebrato ha una testa): servono solo quelle che sono volumi
  const parti = (D?.parti ?? []).filter(p => GEONI.some(([re]) => re.test(p.parte))).slice(0, 8)
  const ruoli = parti.map(p => ({ p, g: GEONI.find(([re]) => re.test(p.parte)) })).filter((x, i, a) => x.g && a.findIndex(y => y.g![2] === x.g![2] && y.g![1] === x.g![1]) === i)
  const pianta = cat === 'pianta', animale = cat === 'animale'
  const ha = (r: Ruolo) => ruoli.some(x => x.g![2] === r)
  // il corpo: largo e basso per chi ha gambe (animali, sedie, tavoli), alto e stretto per piante e torri
  const tipoCorpo = variante === 2 ? 'palla' : CORPO[cat] ?? 'blocco'
  const largo = ha('gamba') && !pianta ? (variante === 1 ? 0.9 : 1.1) : pianta ? 0.25 : 0.8
  const alto = ha('gamba') && !pianta ? 0.4 : pianta ? 0.9 : 0.8
  const cz0 = ha('gamba') ? 0.05 : pianta ? -0.35 : -0.1
  const out: Pezzo[] = [pz(tipoCorpo, 0, cz0, largo, alto, { ruolo: 'corpo' })]
  const attese: string[] = []
  for (const { p, g } of ruoli) {
    const [, tipo, ruolo] = g!, q = typeof p.quantita === 'number' ? p.quantita : p.plurale ? 2 : 1
    attese.push(p.parte)
    const fondo = cz0 - alto / 2, cima = cz0 + alto / 2
    if (ruolo === 'gamba') { const h = 0.55, w = tipo === 'palla' ? 0.45 : 0.1; out.push(pz(tipo, Math.max(0.08, largo / 2 - w), fondo - (tipo === 'palla' ? w / 2 : h / 2), w, tipo === 'palla' ? w : h, { doppio: q >= 2, ruolo: p.parte })) }
    else if (ruolo === 'cima') out.push(pz(tipo, 0, cima + (tipo === 'tetto' ? 0.25 : pianta ? 0.4 : 0.2), tipo === 'tetto' ? largo * 1.15 : pianta ? 1.0 : 0.5, tipo === 'tetto' ? 0.5 : pianta ? 0.8 : 0.4, { ruolo: p.parte }))
    else if (ruolo === 'sopra') out.push(pz(tipo, animale && variante !== 1 ? largo / 2 : 0, cima + 0.25, 0.14, 0.5, { ruolo: p.parte }))
    else if (ruolo === 'testa') out.push(pz(tipo, variante === 1 ? 0 : largo / 2 + (animale ? 0.15 : 0.05), cima + (animale ? 0.4 : 0.1), tipo === 'cono' ? 0.25 : 0.4, tipo === 'cono' ? 0.3 : 0.35, { ruolo: p.parte }))
    else if (ruolo === 'coda') { if (variante !== 1) out.push(pz(tipo, -largo / 2 - 0.15, cz0, 0.08, 0.45, { ruolo: p.parte })) }
    else if (ruolo === 'lato') out.push(pz(tipo, largo / 2 + 0.2, cz0 + 0.1, 0.45, 0.12, { doppio: q >= 2 || variante === 1, ruolo: p.parte }))
    else if (ruolo === 'schienale') out.push(pz(tipo, variante === 1 ? 0 : -largo / 2 + 0.05, cima + 0.35, variante === 1 ? largo : 0.1, 0.7, { ruolo: p.parte }))
    else if (ruolo === 'buco') out.push(pz('blocco', 0, cz0 - alto * 0.15, Math.min(0.25, largo / 3), alto * 0.45, { tolto: true, d: 2, ruolo: p.parte }))
  }
  // un animale ha una testa anche se la descrizione non la nomina: in cima al collo, se c'è, o davanti al corpo
  if (animale && !out.some(x => x.ruolo === 'testa')) {
    const collo = out.find(x => x.ruolo === 'collo')
    out.push(pz('palla', collo ? collo.cx + 0.12 : largo / 2 + 0.15, collo ? collo.cz + collo.h / 2 + 0.12 : cz0 + alto / 2 + 0.15, 0.32, 0.32, { ruolo: 'testa' }))
  }
  return { pezzi: out.map(x => ({ ...x, cx: clamp(x.cx), cz: clamp(x.cz) })), attese }
}
const clamp = (x: number) => Math.max(-0.95, Math.min(0.95, x))
function descrizioneCategoria(parola: string): string | null {
  const D = descrizione(parola); if (!D) return null
  const c = [parola, ...D.catena].join(' ')
  return /mammifer|animal|uccell|pesc|insett|rettil|vertebrat|equino|felino|canide/.test(c) ? 'animale' : /piant|alber|fiore|arbust|erba/.test(c) ? 'pianta' : 'oggetto fatto'
}

/** la sagoma dei pezzi come immagine (nero sul bianco), da far guardare agli occhi */
export function rendi(F: Forme, pezzi: Pezzo[], n = 48): Immagine {
  const S = F.sagomaPezzi(pezzi, n), data = new Uint8ClampedArray(n * n * 4)
  for (let i = 0; i < n * n; i++) { const v = S[i] > 0.5 ? 25 : 240; data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = v; data[i * 4 + 3] = 255 }
  return { width: n, height: n, data }
}

export interface ImmagineMentale {
  parola: string; fonte: 'indirizzo' | 'parti' | 'genere'; /** se immaginata come il suo genere: quale */ da?: string; variante: number; pezzi: Pezzo[]; lingua: string; immagine: Immagine
  /** cosa ci riconosce, se ha già visto qualcosa: il nome e quanto */
  riconosciuto?: { nome: string; somiglianza: number }
  /** quanto vale per lui (corpo a fungo) */
  valore: number
  /** quante parti attese dalla descrizione sono nell'immagine (0–1; 0 se la descrizione non ha dato volumi) */
  coerenza: number
  /** quello che si conserva: basta per rifarla uguale */
  pensiero: { p: string; f: 'i' | 'p'; v: number }
}

/** immaginare una cosa e guardarla: la variante che si riconosce meglio come sé (o che rispetta di più la descrizione) */
export function immagina(F: Forme, parola: string, V?: Vista | null): ImmagineMentale | null {
  const w = parola.toLowerCase()
  const ind = F.indirizzi[w]
  // chi la conosce la ricorda (il suo indirizzo); chi no la compone dalle parti; se la descrizione non dà volumi, la
  // immagina come il genere più vicino che sa immaginare (lo sgabello come un sedile, se il sedile ha una forma)
  let candidati: { fonte: 'indirizzo' | 'parti' | 'genere'; variante: number; pezzi: Pezzo[]; attese: string[]; da?: string }[] =
    ind ? [{ fonte: 'indirizzo', variante: 0, pezzi: ind.pezzi, attese: [] }]
      : [0, 1, 2].map(v => ({ fonte: 'parti' as const, variante: v, ...indirizzoDaParti(w, v) })).filter(c => c.attese.length > 0)
  if (!candidati.length) {
    const g = descrizione(w)?.catena.find(x => F.indirizzi[x])
    if (g) candidati = F.indirizzi[g] ? [{ fonte: 'genere', variante: 0, pezzi: F.indirizzi[g].pezzi, attese: [], da: g }] : [0, 1, 2].map(v => ({ fonte: 'genere' as const, variante: v, ...indirizzoDaParti(g, v), da: g }))
    else candidati = [{ fonte: 'parti', variante: 0, ...indirizzoDaParti(w, 0) }]
  }
  if (!candidati.length) return null
  let meglio: ImmagineMentale | null = null, voto = -Infinity
  for (const c of candidati) {
    const img = rendi(F, c.pezzi)
    const ruoli = new Set(c.pezzi.map(p => p.ruolo).filter(Boolean))
    const coerenza = c.attese.length ? c.attese.filter(a => ruoli.has(a)).length / c.attese.length : c.fonte === 'parti' ? 0 : 1
    let riconosciuto: ImmagineMentale['riconosciuto'], valore = 0
    if (V) {
      const g = guarda(V.occhio, img, { passi: 2 })
      const kc = kenyon(V.fungo, proiezione(g.sguardi[0].pn))
      riconosciuto = riconosci(V.fungo, kc, 3).filter(x => !x.nome.startsWith('senso:'))[0]
      valore = senti(V.fungo, proiezione(g.sguardi[0].pn, glomeruli(sensoDi(w)))).totale
    }
    // l'analisi per sintesi: vale di più la variante in cui riconosce la cosa stessa; poi la coerenza con la descrizione
    const sé = riconosciuto?.nome === w ? riconosciuto.somiglianza : 0
    const v = sé * 2 + coerenza
    if (v > voto) { voto = v; meglio = { parola: w, fonte: c.fonte, variante: c.variante, pezzi: c.pezzi, lingua: F.lingua(c.pezzi, w), immagine: img, riconosciuto, valore, coerenza, da: c.da, pensiero: { p: c.da ?? w, f: c.fonte === 'indirizzo' || (c.fonte === 'genere' && F.indirizzi[c.da!]) ? 'i' : 'p', v: c.variante } } }
  }
  return meglio
}

/** rifare un'immagine mentale dal pensiero conservato (è deterministica: stessa descrizione, stessa forma) */
export function ripensa(F: Forme, t: ImmagineMentale['pensiero']): Pezzo[] {
  return t.f === 'i' ? F.indirizzi[t.p]?.pezzi ?? [] : indirizzoDaParti(t.p, t.v).pezzi
}

export const formeCaricate = () => forme

/** la forma immaginata detta a parole, dalla sua descrizione («+ blocco(0.87, 0.5, 0.5) a (0.06, 0)» per riga):
 *  il pezzo più grande e gli altri rispetto a lui («un blocco largo, con due blocchi piccoli a specchio sotto e una palla a destra») */
export function comeE(lingua: string): string {
  const P = [...lingua.matchAll(/([+−-])\s*(\w+)\(([^)]*)\)\s*a\s*\(([-\d.]+),\s*([-\d.]+)\)(\s*×2)?/g)].map(m => ({ via: m[1] !== '+', tipo: m[2], d: m[3].split(',').map(Number), x: +m[4], z: +m[5], doppio: !!m[6] }))
  if (!P.length) return ''
  const NOME: Record<string, [string, string, string]> = { palla: ['una palla', 'due palle', 'f'], blocco: ['un blocco', 'due blocchi', 'm'], colonna: ['una colonna', 'due colonne', 'f'], cono: ['un cono', 'due coni', 'm'], anello: ['un anello', 'due anelli', 'm'], disco: ['un disco', 'due dischi', 'm'], cilindro: ['un cilindro', 'due cilindri', 'm'] }
  const nome = (p: typeof P[0]) => { const n = NOME[p.tipo] ?? [`un ${p.tipo}`, `due ${p.tipo}`, 'm'], v = Math.max(...p.d), f = n[2] === 'f', pl = p.doppio
    const agg = v > 0.75 ? (pl ? 'grandi' : 'grande') : v < 0.35 ? (pl ? (f ? 'piccole' : 'piccoli') : (f ? 'piccola' : 'piccolo')) : p.d.length >= 3 && p.d[1] > p.d[0] * 1.4 ? (pl ? (f ? 'alte' : 'alti') : (f ? 'alta' : 'alto')) : p.d.length >= 3 && p.d[0] > p.d[1] * 1.4 ? (pl ? 'larghi' : f ? 'larga' : 'largo') : ''
    return `${pl ? n[1] : n[0]}${agg ? ' ' + agg : ''}${pl ? ' a specchio' : ''}` }
  const [a, ...resto] = P.filter(p => !p.via), buchi = P.filter(p => p.via)
  const dove = (p: typeof P[0]) => { const dz = p.z - a.z, dx = p.x - a.x; return Math.abs(dz) > Math.abs(dx) * 0.8 && Math.abs(dz) > 0.12 ? (dz > 0 ? 'sopra' : 'sotto') : Math.abs(dx) > 0.15 && !p.doppio ? (dx > 0 ? 'a destra' : 'a sinistra') : 'accanto' }
  if (!a) return ''
  const altri = resto.slice(0, 3).map(p => `${nome(p)} ${dove(p)}`)
  return `${nome(a)}${altri.length ? ', con ' + (altri.length > 1 ? altri.slice(0, -1).join(', ') + ' e ' + altri[altri.length - 1] : altri[0]) : ''}${buchi.length ? ', e un vuoto scavato dentro' : ''}`
}

/**
 * Di notte: un abitante immagina una delle cose a cui pensa, la guarda con i suoi occhi e la tiene come pensiero.
 * Restituisce la frase per il diario (o null). `store` è il suo stato nella città (dove stanno fungo e immagini).
 */
export function sognaUnaCosa(id: string, store: { fungo?: import('./fungo').FungoCompatto; immagini?: ImmagineMentale['pensiero'][] }, parola: string, vista: Vista): string | null {
  const F = forme; if (!F || /^(bene|cose?|resto)$/.test(parola)) return null
  const m = immagina(F, parola, vista); if (!m) return null
  store.immagini = [...(store.immagini ?? []).filter(x => x.p !== m.pensiero.p), m.pensiero].slice(-12)
  const come = m.fonte === 'genere' ? ` (come ${m.da})` : ''
  const ricorda = m.riconosciuto && m.riconosciuto.nome !== m.parola && m.riconosciuto.somiglianza > 0.2 ? `; mi ricorda «${m.riconosciuto.nome}»` : ''
  const forma = comeE(m.lingua)
  const dopo = m.valore > 0.05 ? [' Mi piace pensarci.', ' Ci tornerei sopra.', ' Potrebbe stare in una tavola.'] : m.valore < -0.05 ? [' Non mi piace.', ' Mi mette a disagio.'] : ['', ' Non so ancora cosa farne.']
  return `Ho immaginato «${m.parola}»${come}${forma ? ': ' + forma : ''}${ricorda}.${dopo[Math.floor(Math.abs(m.valore) * 97) % dopo.length]}`
}
