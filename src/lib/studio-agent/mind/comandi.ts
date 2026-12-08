// Il comando degli strumenti: quando c'è qualcuno al lavoro, la proposta di uno strumento non resta quella del caso.
// Ogni manopola la decide il gusto di chi lavora (i suoi tratti: densità, vuoto, contrasto, simmetria, diagonali,
// curve, linee, punti, ripetizione, complessità…) e la sua firma (l'angolo, la griglia). Il caso resta solo dove il gusto
// non dice niente, o per scegliere tra le due cose che il gusto preferisce quasi allo stesso modo. Ogni proposta comandata
// porta con sé il suo perché, che finisce nei gesti della tavola.
import type { Sheet } from '../hands/sheet'
import type { Params } from '../hands/tools'
import type { ToolCtx } from '../hands/tools'
import { alLavoro } from './mani'
import { motivoCamera, gruppoPer, SENSO } from './motivi'
import { RECIPES, RIPOSO } from '@/components/studio/genera/recipes'
import { regolaRicetta } from './progetto'
import type { Ordine } from './iconografia'

type G = Record<string, number>
const c01 = (x: number) => Math.max(0, Math.min(1, x))
const lerp = (a: number, b: number, t: number) => a + (b - a) * c01(t)
const v = (g: G, k: string, d = 0.4) => (Number.isFinite(g[k]) ? g[k] : d)
const r2 = (x: number) => Math.round(x * 1000) / 1000
/** la scelta tra opzioni pesate dal gusto: decisa (pesi al cubo), il caso solo tra quelle quasi pari */
function scegli<T extends string | number>(r: () => number, pesi: [T, number][]): T {
  const w = pesi.map(([, x]) => Math.max(0.001, x) ** 3), tot = w.reduce((a, b) => a + b, 0)
  let u = r() * tot
  for (let i = 0; i < pesi.length; i++) { u -= w[i]; if (u <= 0) return pesi[i][0] }
  return pesi[0][0]
}

type Comando = (p: Params, g: G, c: ToolCtx, s: Sheet, firma: { angolo: string; griglia: number }) => { p: Params; perche: string } | null

// che cosa chiede al gusto ogni famiglia di ricette del laboratorio
const AFFINE: Record<string, (g: G) => number> = {
  'Organici': g => v(g, 'curve') * 0.6 + v(g, 'complessita', 0.5) * 0.6,
  'Sigilli': g => v(g, 'simmetria') * 0.8 + v(g, 'contrasto') * 0.5,
  'Gotico': g => v(g, 'curve') * 0.5 + v(g, 'linee') * 0.4 + v(g, 'contrasto') * 0.4,
  'Alieno & cromo': g => v(g, 'complessita', 0.5) * 0.7 + v(g, 'contrasto') * 0.4,
  'Inchiostro': g => v(g, 'rumore', 0.2) * 0.6 + v(g, 'curve') * 0.4 + v(g, 'superfici') * 0.4,
  'Distorsioni': g => v(g, 'rumore', 0.2) * 0.7 + v(g, 'diagonali') * 0.4 + (1 - v(g, 'simmetria')) * 0.3,
  'Leggeri': g => v(g, 'vuoto') * 0.8 + v(g, 'punti') * 0.5,
}

const COMANDI: Record<string, Comando> = {
  // le ricette del laboratorio: quale lo dice il suo gusto (la famiglia che gli somiglia), le manopole le regola come nel
  // progetto (la densità, il dettaglio, la grana, il tratto), il posto e la grandezza li dicono la firma e il vuoto
  semina: (p, g, c, s, f) => {
    const testo = (rc: typeof RECIPES[number]) => rc.params.some(x => x.type === 'text')
    const pool = RECIPES.filter(rc => !RIPOSO.has(rc.id) && !(c.noText && testo(rc)))
    if (!pool.length) return null
    const id = scegli(c.r, pool.map(rc => [rc.id, (AFFINE[rc.cat]?.(g) ?? 0.4) + (rc.id === p.recipe ? 0.05 : 0)] as [string, number]))
    const rc = pool.find(x => x.id === id)!
    const seme = Math.floor(c.r() * 1e9)
    const o = { gusto: g, densita: v(g, 'densita'), dettaglio: v(g, 'complessita', 0.5), luce: c.tone.dark ? 0.7 : 0.4, profondita: v(g, 'contrasto') * 0.5, seme } as unknown as Ordine
    const vuoto = v(g, 'vuoto'), pezzo = c.noText ? false : rc.piece || (s.layers.length > 0 && vuoto > 0.35) || vuoto > 0.6
    // il posto: sui terzi verso l'angolo della sua firma, al centro se ama la simmetria
    const sim = v(g, 'simmetria') > 0.6
    const x = sim ? 0.5 : f.angolo.endsWith('r') ? 2 / 3 : 1 / 3, y = sim ? 0.48 : f.angolo.startsWith('b') ? 2 / 3 : 1 / 3
    const blend = c.tone.dark ? (v(g, 'contrasto') > 0.6 ? 'source-over' : 'screen') : v(g, 'rumore', 0.2) > 0.5 ? 'multiply' : 'source-over'
    return { p: { ...p, recipe: rc.id, seed: seme, values: regolaRicetta(rc.id, o, c.tone), piece: pezzo, x: r2(x), y: r2(y), scale: r2(lerp(1.1, 0.4, vuoto)), rot: v(g, 'diagonali') > 0.5 ? r2((f.angolo.endsWith('r') ? 1 : -1) * lerp(0.1, 0.5, v(g, 'diagonali'))) : 0, blend },
      perche: `${rc.label.toLowerCase()}, la ricetta che somiglia al suo gusto; ${pezzo ? `un pezzo grande ${Math.round(lerp(110, 40, vuoto))}%, sul ${sim ? 'centro' : 'terzo della sua firma'}` : 'a tutta tavola'}` }
  },
  pattern: (p, g, c, _s, f) => {
    const kind = scegli(c.r, [['righe', v(g, 'orizzontali') + v(g, 'linee') * 0.5], ['punti', v(g, 'punti') * 1.3], ['griglia', v(g, 'ripetizione') * 0.6 + v(g, 'verticali') * 0.5], ['onde', v(g, 'curve') * 1.2], ['tratteggio', v(g, 'diagonali') * 1.3], ['scacchi', v(g, 'superfici') * v(g, 'contrasto') * 1.6]])
    const angle = v(g, 'diagonali') > 0.45 ? Math.PI / 4 * (f.angolo.endsWith('r') ? 1 : 3) : v(g, 'verticali') > v(g, 'orizzontali') + 0.1 ? Math.PI / 2 : 0
    const vuoto = v(g, 'vuoto')
    const region = vuoto > 0.5 ? (f.angolo.startsWith('b') ? 'basso' : 'alto') : vuoto > 0.38 ? (f.angolo.endsWith('r') ? 'destra' : 'sinistra') : 'tutto'
    return { p: { ...p, kind, angle: r2(angle), step: Math.round(lerp(64, 10, v(g, 'densita'))), weight: r2(lerp(1, 8, v(g, 'contrasto') * 0.7 + v(g, 'superfici') * 0.3)), alpha: r2(lerp(0.25, 0.9, v(g, 'densita'))), region, blend: c.tone.dark ? 'screen' : v(g, 'contrasto') > 0.6 ? 'source-over' : 'multiply' },
      perche: `trama a ${kind}, passo dalla densità, ${region === 'tutto' ? 'su tutta la tavola' : `solo ${region}, per lasciare il vuoto che ama`}` }
  },
  caleido: (p, g, c) => {
    const sim = v(g, 'simmetria'), spicchi = sim > 0.7 ? 12 : sim > 0.52 ? 8 : sim > 0.32 ? 6 : 4
    const terzi = v(g, 'terzi', 0.5) > 0.6
    return { p: { ...p, spicchi, cx: terzi ? (c.r() < 0.5 ? 1 / 3 : 2 / 3) : 0.5, cy: terzi ? 1 / 3 : 0.45, sostituisci: v(g, 'complessita', 0.5) > 0.65, alpha: r2(lerp(0.5, 1, sim)), blend: c.tone.dark ? 'screen' : 'multiply' }, perche: `${spicchi} spicchi, quanti ne chiede la sua simmetria${terzi ? ', centro su un terzo' : ''}` }
  },
  ornato: (p, g, c, _s, f) => {
    const sistema = scegli(c.r, [['quadrato', v(g, 'simmetria') * (1 - v(g, 'diagonali'))], ['diamante', v(g, 'simmetria') * v(g, 'diagonali') * 1.6], ['mattone', v(g, 'orizzontali') * 0.9], ['mezzosalto', v(g, 'diagonali') * 0.8], ['triangolo', v(g, 'diagonali') * v(g, 'complessita', 0.5) * 1.4], ['squame', v(g, 'curve') * 1.2], ['ogiva', v(g, 'curve') * v(g, 'simmetria') * 1.5], ['spolvero', (1 - v(g, 'ripetizione', 0.5)) * 0.9], ['fregio', v(g, 'vuoto') * 1.1]])
    const op = v(g, 'simmetria') > 0.55 ? 'ribalta' : v(g, 'curve') > 0.55 ? 'gira' : 'nessuna'
    // il fregio: dove sta lo dice la sua firma (l'angolo), con quale dei sette gruppi la sua mano
    const posto = sistema !== 'fregio' ? p.posto : v(g, 'simmetria') > 0.6 ? 'cornice' : f.angolo.startsWith('b') ? 'piede' : 'testa'
    const gruppo = v(g, 'simmetria') > 0.6 ? 'pmm2' : v(g, 'curve') > 0.55 ? 'p1a1' : v(g, 'diagonali') > 0.5 ? 'p112' : v(g, 'orizzontali') > 0.5 ? 'p1m1' : 'p111'
    return { p: { ...p, sistema, op, passo: r2(lerp(0.3, 0.12, v(g, 'densita'))), scala: r2(lerp(0.55, 0.95, v(g, 'densita'))), traliccio: v(g, 'linee') > 0.5, posto, gruppo, filetti: v(g, 'linee') > 0.4, alto: r2(lerp(0.05, 0.11, v(g, 'contrasto'))), alpha: r2(lerp(0.6, 1, v(g, 'contrasto'))) },
      perche: `ornato a ${sistema}${op !== 'nessuna' ? ` (${op})` : ''}${sistema === 'fregio' ? `, fregio ${gruppo} in ${posto}` : ''}` }
  },
  flusso: (p, g) => ({ p: { ...p, n: Math.round(lerp(300, 1400, v(g, 'densita'))), passi: Math.round(lerp(20, 80, v(g, 'complessita', 0.5))), scala: r2(lerp(0.012, 0.002, v(g, 'complessita', 0.5))), giro: r2(lerp(1, 6, v(g, 'curve'))), spessore: r2(lerp(0.6, 3, v(g, 'contrasto'))), alpha: r2(lerp(0.25, 0.8, v(g, 'densita'))) }, perche: 'linee di flusso: quante dalla densità, quanto girano dalle sue curve' }),
  ondine: (p, g, c) => ({ p: { ...p, passo: r2(lerp(0.02, 0.006, v(g, 'densita'))), onda: r2(lerp(0, 0.8, v(g, 'curve'))), fondo: c.tone.dark || v(g, 'contrasto') > 0.6 ? '#0b0a10' : c.tone.bg, bagliore: r2(c.tone.dark ? lerp(0, 0.6, v(g, 'contrasto')) : 0) }, perche: 'ondine: il passo dalla densità, l\'onda dalle curve' }),
  mosaico: (p, g, c) => ({ p: { ...p, passo: r2(lerp(0.028, 0.008, v(g, 'densita'))), misto: r2(lerp(0, 0.25, v(g, 'complessita', 0.5))), fondo: c.tone.dark ? '#0e0e0e' : c.tone.bg }, perche: 'mosaico: tessere fitte quanto la sua densità' }),
  dither: (p, g) => ({ p: { ...p, scala: 1 + Math.round(2 * v(g, 'rumore', 0.2)), contrasto: r2(lerp(1, 1.8, v(g, 'contrasto'))) }, perche: 'dither: il punto dalla grana che ama, il contrasto dal suo' }),
  retino: (p, g, _c, _s, f) => ({ p: { ...p, passo: Math.round(lerp(16, 6, v(g, 'densita'))), angolo: v(g, 'diagonali') > 0.5 ? (f.angolo.endsWith('r') ? 45 : 75) : 15, alpha: r2(lerp(0.6, 1, v(g, 'contrasto'))) }, perche: 'retino: il passo dalla densità, l\'angolo dalle diagonali' }),
  universo: (p, g, c) => {
    const forma = v(g, 'orizzontali') > 0.55 ? 'fregio' : 'carta', seme = Math.floor(c.r() * 1e9), gruppo = gruppoPer(forma, g, seme)
    const m = motivoCamera({ forma, gruppo, incl: v(g, 'diagonali') * 0.6, vicino: v(g, 'densita'), tempo: v(g, 'complessita', 0.5), cosmico: true }, seme, 6)
    return { p: { ...p, indirizzo: m.indirizzo, caleido: '', fino: r2(lerp(0.55, 1, v(g, 'densita'))), zoom: r2(lerp(1.3, 0.25, v(g, 'densita'))), rot: v(g, 'diagonali') > 0.5 ? 0.5 : 0, alpha: r2(lerp(0.5, 1, v(g, 'densita'))) }, perche: `universo: ${gruppo ? SENSO[gruppo] ?? gruppo : forma}, ${m.perche}` }
  },
}

/** la proposta di uno strumento, comandata da chi lavora (se c'è e se lo strumento ha un comando) */
export function comanda(id: string, p: Params, s: Sheet, c: ToolCtx): Params {
  const f = COMANDI[id], chi = alLavoro()
  if (!f || !chi || (p as { __libero?: boolean }).__libero) return p
  try {
    const out = f(p, chi.mano.gusto as G, c, s, { angolo: chi.mano.firma.angolo, griglia: chi.mano.firma.griglia })
    return out ? { ...out.p, perche: out.perche } : p
  } catch { return p }
}
export const COMANDATI = Object.keys(COMANDI)
