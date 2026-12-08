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
import { FX_DEFS, LOOKS } from '@/components/studio/fx/catalog'
import { FACES } from '@/components/studio/genera/fonts'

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

// che cosa chiede al gusto ogni famiglia di effetti e di look
const AFFINE_FX: Record<string, (g: G) => number> = {
  '3D': g => v(g, 'superfici') * 0.7 + v(g, 'contrasto') * 0.4, 'Generativo': g => v(g, 'complessita', 0.5) * 0.8,
  'Stile': g => v(g, 'bordi', 0.4) * 0.6 + v(g, 'contrasto') * 0.3, 'Testo': g => v(g, 'contrasto') * 0.4,
  'Stampa': g => v(g, 'rumore', 0.2) * 0.7 + v(g, 'punti') * 0.5, 'Ottica': g => v(g, 'simmetria') * 0.7 + v(g, 'complessita', 0.5) * 0.3,
  'Luce': g => v(g, 'saturazione', 0.4) * 0.5 + (1 - v(g, 'contrasto')) * 0.3 + v(g, 'curve') * 0.2,
  'Schermo': g => v(g, 'rumore', 0.2) * 0.5 + v(g, 'orizzontali') * 0.5, 'Colore': g => v(g, 'saturazione', 0.4) * 0.6 + v(g, 'contrasto') * 0.4,
  'Foto': g => v(g, 'profondita', 0.4) * 0.6 + (1 - v(g, 'densita')) * 0.3, 'Distorsione': g => v(g, 'curve') * 0.5 + v(g, 'diagonali') * 0.4 + (1 - v(g, 'simmetria')) * 0.2,
}
const AFFINE_LOOK: Record<string, (g: G) => number> = {
  'Bianco e nero': g => (1 - v(g, 'saturazione', 0.4)) * 0.9 + v(g, 'contrasto') * 0.3, 'Cinema': g => v(g, 'contrasto') * 0.6 + v(g, 'profondita', 0.4) * 0.4,
  'Pellicola': g => v(g, 'rumore', 0.2) * 0.8 + (1 - v(g, 'contrasto')) * 0.2, 'Creativi': g => v(g, 'saturazione', 0.4) * 0.7 + v(g, 'complessita', 0.5) * 0.3,
  'Naturali': g => (1 - v(g, 'contrasto')) * 0.4 + (1 - v(g, 'rumore', 0.2)) * 0.3,
}
const f2y = (g: G) => r2(v(g, 'terzi', 0.5) > 0.5 ? 2 / 3 : 0.5)
const f2x = (g: G) => (v(g, 'terzi', 0.5) > 0.5 ? 0.33 : 0) * (v(g, 'diagonali') > 0.5 ? 1 : -1)
const BLOCCATI = new Set(['testo', 'firma', 'piastra', 'mappa', 'etichette'])
/** il livello su cui lavora: l'ultimo che ha messo (il soggetto), non uno a caso */
const ultimo = (s: Sheet) => [...s.layers].reverse().find(l => !BLOCCATI.has(l.kind)) ?? s.layers[s.layers.length - 1]
/** il livello su cui mette un effetto: di solito il soggetto, ma chi è libero lo mette dove vuole (il fondo, una figura,
 *  un'ombra), così sulla tavola ci sono effetti diversi su livelli diversi */
const livelloPer = (s: Sheet, c: ToolCtx) => { const xs = s.layers.filter(l => !BLOCCATI.has(l.kind)); return xs.length > 1 && c.r() < 0.25 + 0.6 * (c.liberta ?? 0.3) ? xs[Math.floor(c.r() * xs.length)] : ultimo(s) }
/** il punto della sua firma: sui terzi verso il suo angolo, al centro se ama la simmetria */
const puntoFirma = (g: G, angolo: string) => v(g, 'simmetria') > 0.6 ? [0.5, 0.5] : [angolo.endsWith('r') ? 2 / 3 : 1 / 3, angolo.startsWith('b') ? 2 / 3 : 1 / 3]

// la messa in scena dei mondi (cristallo, camera): il motivo lo sceglie già motivi.ts; qui il resto, che era a caso
const mondoInScena: Comando = (p, g, c, _s, f) => {
  const pieno = v(g, 'ripetizione', 0.5) * 0.6 + v(g, 'superfici') * 0.4 > 0.55 && v(g, 'vuoto') < 0.5
  const [x, y] = puntoFirma(g, f.angolo), luce = c.tone.dark ? lerp(0.3, 1, v(g, 'saturazione', 0.4)) : lerp(0, 0.6, v(g, 'saturazione', 0.4))
  const veste = { luce: v(g, 'saturazione', 0.4) < 0.3 ? 'mono' : luce > 0.66 ? 'radiale' : 'lineare', colori: v(g, 'saturazione', 0.4) < 0.3 ? [c.tone.ink] : [c.tone.ink, c.tone.acc], angolo: v(g, 'diagonali') > 0.5 ? Math.PI / 4 : Math.PI / 2, bagliore: c.tone.dark ? r2(lerp(0, 0.9, luce)) : 0, grana: r2(lerp(0, 0.14, v(g, 'rumore', 0.2))) }
  return { p: { ...p, pieno, scala: r2(pieno ? lerp(1.25, 1.5, v(g, 'densita')) : lerp(0.85, 0.35, v(g, 'vuoto'))), x: pieno ? 0.5 : x, y: pieno ? 0.5 : y, rot: pieno ? 0 : r2(v(g, 'diagonali') > 0.5 ? (f.angolo.endsWith('r') ? 0.3 : -0.3) : 0), alpha: 1, spessore: r2(lerp(1.2, 4, v(g, 'contrasto') * 0.5 + v(g, 'densita') * 0.5)), colore: v(g, 'contrasto') > 0.6 ? c.tone.acc : c.tone.ink, veste, blend: c.tone.dark ? 'screen' : 'source-over' },
    perche: `${(p as { perche?: string }).perche ? (p as { perche?: string }).perche + '; ' : ''}${pieno ? 'a tutta tavola, come una trama' : 'come figura, sul terzo della sua firma'}` }
}

const COMANDI: Record<string, Comando> = {
  cristallo: mondoInScena, camera: mondoInScena,
  // l'acqua: gocce grosse se ama le superfici, rugiada fitta se la densità, brina e gelo se il rumore; sul soggetto se ama il vuoto
  acqua: (p, g, c, s) => { const modo = scegli(c.r, [['goccioloni', v(g, 'superfici') * 0.8 + v(g, 'contrasto') * 0.3], ['gocce', 0.5], ['rugiada', v(g, 'densita') * 0.9], ['brina', v(g, 'rumore', 0.2) * 0.9], ['gelo', v(g, 'rumore', 0.2) * v(g, 'complessita', 0.5) * 1.5]]); const fig = [...s.layers].reverse().find(l => l.scale < 0.99); return { p: { ...p, modo, livello: v(g, 'vuoto') > 0.45 && fig ? fig.id : '' }, perche: `acqua a ${modo}${v(g, 'vuoto') > 0.45 && fig ? ' solo sul soggetto' : ''}` } },
  // la luce di scena: da dove viene la dice la sua firma (l'angolo), quanto è radente la profondità, il rilievo le superfici
  luce3d: (p, g, _c, _s, f) => ({ p: { ...p, angolo: r2(-Math.PI / 2 + (f.angolo.endsWith('r') ? 0.5 : -0.5)), quota: r2(lerp(0.035, 0.01, v(g, 'profondita', 0.4))), morbidezza: r2(lerp(0.017, 0.005, v(g, 'contrasto'))), rilievo: r2(v(g, 'superfici') > 0.35 ? lerp(0.4, 1, v(g, 'superfici')) : 0), nebbia: v(g, 'profondita', 0.4) > 0.55 ? 0.2 : 0 }, perche: 'la luce di scena dal suo lato, radente quanto la sua profondità' }),
  // il vetro: il disegno dalle sue linee (canne verticali, orizzontali, diagonali, vetrata se ama la complessità, martellato se il rumore)
  vetro: (p, g, c, s) => {
    const disegno = scegli(c.r, [['verticale', v(g, 'verticali')], ['orizzontale', v(g, 'orizzontali')], ['diagonale', v(g, 'diagonali')], ['tasselli', v(g, 'ripetizione', 0.5) * 0.7], ['croce', v(g, 'simmetria') * 0.7], ['fasce', v(g, 'orizzontali') * 0.5 + v(g, 'vuoto') * 0.3], ['riquadri', v(g, 'superfici') * 0.6], ['vetrata', v(g, 'complessita', 0.5) * 0.9 + v(g, 'saturazione', 0.4) * 0.3], ['martellato', v(g, 'rumore', 0.2) * 1.1]])
    const fig = [...s.layers].reverse().find(l => l.scale < 0.99)
    return { p: { ...p, disegno, canna: r2(lerp(0.12, 0.025, v(g, 'densita'))), curva: r2(lerp(0.5, 1.7, v(g, 'curve'))), ombra: r2(lerp(0.15, 0.5, v(g, 'contrasto'))), aria: r2(lerp(0.2, 1, v(g, 'vuoto'))), indice: r2(lerp(0.3, 1.1, v(g, 'complessita', 0.5))), sabbia: r2(v(g, 'rumore', 0.2) > 0.4 ? lerp(0, 0.8, v(g, 'rumore', 0.2)) : 0), tinta: r2(lerp(0.05, 0.35, v(g, 'saturazione', 0.4))), bolle: r2(v(g, 'punti') > 0.5 ? lerp(0, 0.6, v(g, 'punti')) : 0), lucido: r2(lerp(0.3, 0.9, v(g, 'contrasto'))), layer: v(g, 'vuoto') > 0.5 && fig ? fig.id : '' }, perche: `vetro ${disegno}, canne fitte quanto la sua densità` }
  },
  stiro: (p, g) => ({ p: { ...p, verticale: v(g, 'verticali') >= v(g, 'orizzontali'), n: 1 + Math.round(2 * v(g, 'complessita', 0.5)) }, perche: `pixel stirati in ${v(g, 'verticali') >= v(g, 'orizzontali') ? 'verticale' : 'orizzontale'}, come le sue linee` }),
  tasselli: (p, g) => { const n = Math.round(lerp(2, 5, v(g, 'densita'))); return { p: { ...p, nx: n, ny: n + (v(g, 'verticali') > v(g, 'orizzontali') ? 1 : 0) }, perche: `un provino ${n}×${n}, fitto quanto la sua densità` } },
  // l'affettatore: colonne e righe dalla densità e dalle sue linee, la curva dalle curve, il fondo dal contrasto, il retino dai punti
  affettatore: (p, g, c) => {
    const verso = v(g, 'verticali') >= v(g, 'orizzontali')
    return { p: { ...p, colonne: Math.round(lerp(3, 14, v(g, 'densita'))), righe: v(g, 'orizzontali') > 0.65 ? 1 : Math.round(lerp(2, 9, v(g, 'densita') * v(g, 'ripetizione', 0.5) * 1.5)), centro: verso ? 3 : 1, bordo: verso ? 0.6 : 3, curva: r2(lerp(0.6, 2.6, v(g, 'curve'))), spazio: v(g, 'vuoto') > 0.4 ? r2(lerp(0.004, 0.024, v(g, 'vuoto'))) : 0, ingrandimento: r2(lerp(0.8, 2.8, v(g, 'profondita', 0.4))), scostaX: r2(f2x(g)), scostaY: 0, stiro: v(g, 'diagonali') > 0.5 ? r2(lerp(0, 1.5, v(g, 'diagonali'))) : 0, apertura: r2(lerp(0, 0.8, v(g, 'complessita', 0.5))), fondo: v(g, 'contrasto') > 0.6 ? c.tone.acc : c.tone.bg, retino: v(g, 'punti') > 0.55 ? 'punti' : v(g, 'rumore', 0.2) > 0.4 ? 'misto' : 'no', quota: r2(lerp(0.2, 0.8, v(g, 'profondita', 0.4))) }, perche: `affettato in ${verso ? 'colonne' : 'righe'}, fitte quanto la sua densità` }
  },
  // particelle e sciame: sempre sul soggetto appena messo, la grana del passo dalla densità, la dispersione dal rumore
  particelle: (p, g, _c, s) => { const l = [...s.layers].reverse().find(x => x.scale < 0.99 && !/testo|tipografia|etichette|firma/.test(x.kind)); if (!l) return null; return { p: { ...p, layer: l.id, passo: Math.round(lerp(6, 3, v(g, 'densita'))), incl: r2(lerp(0.2, 1, v(g, 'profondita', 0.4))) }, perche: `il ${l.kind} sciolto in particelle` } },
  sciame: (p, g, _c, s) => { const l = [...s.layers].reverse().find(x => x.scale < 0.99 && !/testo|tipografia|etichette|firma/.test(x.kind)); if (!l) return null; return { p: { ...p, layer: l.id, blocco: Math.round(lerp(14, 5, v(g, 'densita'))), disp: r2(lerp(0.3, 0.9, v(g, 'rumore', 0.2))) }, perche: `il ${l.kind} che si sbriciola in uno sciame, quanto ama il rumore` } },
  // il duotono: carta e inchiostro del suo tono, o l'accento se ama il contrasto; la soglia netta se ama il contrasto forte
  duotono: (p, g, c) => ({ p: { ...p, a: c.tone.bg, b: v(g, 'contrasto') > 0.6 || v(g, 'saturazione', 0.4) > 0.55 ? c.tone.acc : c.tone.ink, soglia: v(g, 'contrasto') > 0.75 }, perche: 'duotono nei colori del suo tono' }),
  // la deformazione: onda se ama le curve, scorrimento se le orizzontali, torsione se le diagonali; forza dalla complessità
  deforma: (p, g, c, s) => { const l = livelloPer(s, c); if (!l) return null; const modo = scegli(c.r, [['onda', v(g, 'curve')], ['scorri', v(g, 'orizzontali') * 0.9], ['torci', v(g, 'diagonali')], ['scala', v(g, 'profondita', 0.4) * 0.6]]); return { p: { ...p, layer: l.id, modo, forza: r2(lerp(0.02, 0.12, v(g, 'complessita', 0.5))), freq: Math.round(lerp(2, 12, v(g, 'densita'))) }, perche: `deformo il ${l.kind}: ${modo}, come le sue linee` } },
  // la parola come immagine: il modo dalla sua composizione, il carattere suo, la barra nell'accento se ama il contrasto
  tipografia: (p, g, c) => {
    const chi = alLavoro(), modo = scegli(c.r, [['gigante', v(g, 'contrasto') * 0.6 + (1 - v(g, 'densita')) * 0.4], ['tessitura', v(g, 'densita') * 0.6 + v(g, 'ripetizione', 0.5) * 0.4], ['barra', v(g, 'orizzontali') * 0.9], ['colonna', v(g, 'verticali') * 0.9]])
    const face = chi && chi.mano.firma.face in FACES ? chi.mano.firma.face : p.face
    return { p: { ...p, modo, face, colore: v(g, 'contrasto') > 0.6 ? c.tone.acc : c.tone.ink, barra: v(g, 'contrasto') > 0.6 ? c.tone.ink : c.tone.acc, y: f2y(g), blend: c.tone.dark ? 'source-over' : v(g, 'rumore', 0.2) > 0.5 ? 'multiply' : 'source-over' }, perche: `la parola come immagine (${modo}), nel suo carattere` }
  },
  // il grafico: radiale se ama la simmetria, barre se le verticali, punti altrimenti; sul suo terzo
  grafico: (p, g, c) => { const tipo = (c.dati?.length ?? 0) >= 8 && v(g, 'verticali') > 0.5 ? 'barre' : v(g, 'simmetria') > 0.5 ? 'radiale' : 'punti'; return { p: { ...p, tipo, colore: v(g, 'contrasto') > 0.6 ? c.tone.acc : c.tone.ink }, perche: `i dati come ${tipo}` } },
  // l'ombra: lunga quanto la sua profondità, verso il basso dalla parte opposta alla firma
  ombra: (p, g, _c, s, f) => { const l = ultimo(s); if (!l) return null; return { p: { ...p, layer: l.id, passi: Math.round(lerp(1, 8, v(g, 'profondita', 0.4))), dx: r2((f.angolo.endsWith('r') ? -1 : 1) * lerp(0.002, 0.01, v(g, 'diagonali'))), dy: r2(lerp(0.003, 0.012, v(g, 'profondita', 0.4))) }, perche: 'un\'ombra lunga quanto la sua profondità' } },
  // fuori registro: di quanto lo dice l'amore per il rumore, verso il suo angolo
  sfasa: (p, g, _c, _s, f) => ({ p: { ...p, dx: Math.round(lerp(4, 22, v(g, 'rumore', 0.2))) * (f.angolo.endsWith('r') ? 1 : -1), dy: Math.round(lerp(-8, 8, v(g, 'diagonali'))) }, perche: 'fuori registro quanto ama il rumore' }),
  // la grana: quanta e quanto grossa la dice l'amore per il rumore; come si fonde, il tono
  grana: (p, g, c) => ({ p: { ...p, amount: r2(lerp(0.04, 0.42, v(g, 'rumore', 0.2))), size: 1 + Math.round(3 * v(g, 'rumore', 0.2) * v(g, 'superfici')), blend: c.tone.dark ? 'screen' : v(g, 'contrasto') > 0.55 ? 'multiply' : 'soft-light' }, perche: 'grana quanta ne chiede il suo amore per il rumore' }),
  // il taglio: dove il soggetto non c'è (l'angolo opposto alla firma), la forma dalle sue linee, grande quanto il vuoto che vuole
  taglia: (p, g, c, s, f) => {
    const shape = scegli(c.r, [['rettangolo', v(g, 'verticali') * 0.5 + v(g, 'superfici') * 0.5], ['cerchio', v(g, 'curve')], ['fascia', v(g, 'orizzontali') * 0.9], ['strappo', v(g, 'rumore', 0.2) * 1.2 + v(g, 'diagonali') * 0.3]])
    const [x, y] = puntoFirma(g, f.angolo), l = ultimo(s)
    return { p: { ...p, layer: v(g, 'vuoto') > 0.55 || !l ? 'tutti' : l.id, shape, x: r2(1 - x), y: r2(1 - y), size: r2(lerp(0.12, 0.45, v(g, 'vuoto'))), rot: v(g, 'diagonali') > 0.5 ? r2(Math.PI / 4) : 0 }, perche: `un taglio a ${shape} dove il soggetto non sta, per fare il vuoto che ama` }
  },
  // la ripetizione: quante copie dalla densità, il passo lungo la diagonale della sua firma, le copie che girano con le curve
  ripeti: (p, g, _c, s, f) => {
    const l = [...s.layers].reverse().find(x => x.kind !== 'grana' && x.kind !== 'pattern' && !BLOCCATI.has(x.kind)); if (!l) return null
    const sx = f.angolo.endsWith('r') ? -1 : 1, sy = f.angolo.startsWith('b') ? -1 : 1, passo = lerp(0.18, 0.05, v(g, 'densita'))
    return { p: { ...p, layer: l.id, n: Math.round(lerp(2, 8, v(g, 'ripetizione', 0.5) * 0.6 + v(g, 'densita') * 0.4)), dx: r2(sx * passo * (v(g, 'verticali') > 0.6 ? 0 : 1)), dy: r2(sy * passo * (v(g, 'orizzontali') > 0.6 ? 0 : 0.7)), dscale: r2(lerp(1, 0.82, v(g, 'profondita', 0.4))), drot: r2(lerp(0, 0.35, v(g, 'curve') - 0.3)), fade: v(g, 'vuoto') > 0.4 }, perche: 'copie che si allontanano dal suo angolo, tante quante la sua densità' }
  },
  // la disposizione: quello che la sua composizione chiede (terzi, centro, specchio, bordo, scala, rotazione, fusione)
  disponi: (p, g, c, s, f) => {
    const l = ultimo(s); if (!l) return null
    const mode = scegli(c.r, [['terzi', v(g, 'terzi', 0.5) * 1.2], ['centra', v(g, 'simmetria')], ['specchia', v(g, 'simmetria') * 0.7], ['ruota', v(g, 'diagonali') * 0.9], ['bordo', v(g, 'squilibrio', 0.3) * 1.1], ['scala', Math.abs(v(g, 'densita') - v(g, 'vuoto')) + 0.1], ['fondi', v(g, 'complessita', 0.5) * 0.6], ['sposta', 0.15]])
    const [tx, ty] = puntoFirma(g, f.angolo)
    return { p: { ...p, layer: l.id, mode, tx: tx === 0.5 ? 1 / 3 : tx, ty: ty === 0.5 ? 1 / 3 : ty, k: r2(v(g, 'densita') > v(g, 'vuoto') ? lerp(1.1, 1.6, v(g, 'densita')) : lerp(0.9, 0.6, v(g, 'vuoto'))), drot: r2((f.angolo.endsWith('r') ? 1 : -1) * lerp(0.1, 0.8, v(g, 'diagonali'))), edge: f.angolo.endsWith('r') ? 'r' : 'l', dx: r2((tx - l.x) * 0.5), dy: r2((ty - l.y) * 0.5), blend: c.tone.dark ? 'screen' : v(g, 'contrasto') > 0.6 ? 'difference' : 'multiply' }, perche: `${mode} il ${l.kind}, come vuole la sua composizione` }
  },
  // togliere: quello che c'era prima di lui e meno gli somiglia (il livello più vecchio, mai il soggetto appena messo)
  togli: (p, _g, _c, s) => { const xs = s.layers.filter(l => !BLOCCATI.has(l.kind) && l.kind !== 'motivo'); if (xs.length < 2) return null; return { p: { ...p, layer: xs[0].id }, perche: `tolgo il ${xs[0].kind}, il più vecchio: il soggetto resta` } },
  // il fondo: il suo tono, la carta di solito; l'accento pieno solo se ama le superfici forti
  fondo: (p, g) => { const chi = alLavoro(), tone = chi?.mano.firma.tone ?? p.tone, use = v(g, 'superfici') > 0.7 && v(g, 'contrasto') > 0.6 ? 'acc' : 'bg'; return { p: { ...p, tone, use }, perche: `il fondo nel suo tono (${tone})${use === 'acc' ? ', l\'accento pieno' : ''}` } },
  // lo shader raccolto: come si fonde e quanto lo dice il gusto; il tempo (il fotogramma) una volta sola
  shader: (p, g, c) => ({ p: { ...p, blend: c.tone.dark ? (v(g, 'contrasto') > 0.6 ? 'source-over' : 'screen') : v(g, 'saturazione', 0.4) > 0.5 ? 'overlay' : 'multiply', alpha: r2(lerp(0.4, 1, v(g, 'densita') * 0.5 + v(g, 'complessita', 0.5) * 0.5)) }, perche: 'lo shader fuso come chiede il suo gusto' }),
  // gli effetti: la famiglia dal suo gusto, la variante una volta sola, sull'ultimo livello che ha messo, dose dal contrasto
  materia: (p, g, c, s) => {
    const pool = FX_DEFS.filter(d => d.cat !== 'Testo' || d.id === 'glitch' || d.id === 'echo')
    const id = scegli(c.r, pool.map(d => [d.id, AFFINE_FX[d.cat]?.(g) ?? 0.3] as [string, number]))
    const d = pool.find(x => x.id === id)!, l = livelloPer(s, c); if (!l) return null
    const variant = d.variants.length ? d.variants[Math.floor(c.r() * d.variants.length)].id : undefined
    return { p: { ...p, layer: l.id, fx: d.id, variant, amount: Math.round(lerp(45, 100, v(g, 'contrasto') * 0.6 + v(g, 'complessita', 0.5) * 0.4)) }, perche: `${d.label.toLowerCase()} sul ${l.kind}, l'effetto che somiglia al suo gusto (${d.cat.toLowerCase()})` }
  },
  // la luce: la famiglia di look dal gusto (bianco e nero, cinema, pellicola…), su tutto quello che ha messo
  luce: (p, g, c, s) => {
    const id = scegli(c.r, LOOKS.map(L => [L.id, AFFINE_LOOK[L.family]?.(g) ?? 0.3] as [string, number]))
    const L = LOOKS.find(x => x.id === id)!, l = livelloPer(s, c); if (!l) return null
    return { p: { ...p, layer: l.id, look: L.id, amount: Math.round(lerp(40, 100, v(g, 'contrasto'))) }, perche: `luce «${L.label}» (${L.family.toLowerCase()}), dosata dal suo contrasto` }
  },
  // la forma geometrica: quale la dicono le sue linee, dove la sua firma, quanto grande il suo vuoto
  geometria: (p, g, c, _s, f) => {
    const shape = scegli(c.r, [['cerchio', v(g, 'curve') * 1.1], ['arco', v(g, 'curve') * v(g, 'diagonali') * 1.6], ['linea', v(g, 'orizzontali') * 0.7 + v(g, 'linee') * 0.5], ['rettangolo', v(g, 'superfici') * 0.6 + v(g, 'verticali') * 0.5], ['croce', v(g, 'simmetria') * v(g, 'verticali') * 1.5], ['triangolo', v(g, 'diagonali') * 0.9]])
    const [x, y] = puntoFirma(g, f.angolo), pieno = v(g, 'superfici') > 0.55 && v(g, 'contrasto') > 0.5
    return { p: { ...p, shape, x, y, size: r2(lerp(0.4, 0.12, v(g, 'vuoto'))), rot: v(g, 'diagonali') > 0.55 ? Math.PI / 4 : 0, fill: pieno, stroke: r2(lerp(1, 4, v(g, 'contrasto'))), color: v(g, 'contrasto') > 0.6 ? c.tone.acc : c.tone.ink, alpha: r2(lerp(0.6, 1, v(g, 'contrasto'))), blend: c.tone.dark && v(g, 'rumore', 0.2) > 0.5 ? 'difference' : 'source-over' },
      perche: `un ${shape}${pieno ? ' pieno' : ''} sul ${v(g, 'simmetria') > 0.6 ? 'centro' : 'terzo della sua firma'}, grande quanto il vuoto gli lascia` }
  },
  // il pennello: il gesto parte dal suo angolo, gira quanto le sue curve, lungo quanto le sue linee, secco se ama la grana
  traccia: (p, g, c, _s, f) => {
    const n = v(g, 'complessita', 0.5) > 0.65 ? 2 : 1, curl = lerp(0.02, 0.3, v(g, 'curve')), len = Math.round(lerp(22, 70, v(g, 'linee')))
    const [x0, y0] = puntoFirma(g, f.angolo)
    const strokes = Array.from({ length: n }, (_, k) => {
      const pts: [number, number][] = []
      let x = x0 + (k ? 0.12 : 0) - 0.15, y = y0 + (k ? 0.1 : 0), a = v(g, 'diagonali') > 0.5 ? (f.angolo.endsWith('r') ? -0.8 : 0.8) : v(g, 'verticali') > v(g, 'orizzontali') ? Math.PI / 2 : 0
      for (let i = 0; i < len; i++) { pts.push([r2(x), r2(y)]); a += (c.r() - 0.5) * curl; x += Math.cos(a) * 0.022; y += Math.sin(a) * 0.022 }
      return pts
    })
    return { p: { ...p, strokes, width: r2(lerp(1.2, 7, v(g, 'contrasto') * 0.6 + v(g, 'superfici') * 0.4)), taper: true, color: v(g, 'contrasto') > 0.65 ? c.tone.acc : c.tone.ink, alpha: r2(lerp(0.6, 1, v(g, 'contrasto'))), dry: v(g, 'rumore', 0.2) > 0.45 },
      perche: `${n === 1 ? 'un gesto' : 'due gesti'} dal suo angolo, che girano quanto le sue curve${v(g, 'rumore', 0.2) > 0.45 ? ', a pennello secco' : ''}` }
  },
  // le parole: il suo carattere, sul suo margine e nel suo angolo, grandi quanto il suo contrasto
  scrivi: (p, g, c, _s, f) => {
    const chi = alLavoro(), face = chi && chi.mano.firma.face in FACES ? chi.mano.firma.face : p.face
    const m = chi?.mano.firma.margine ?? 0.06, destra = f.angolo.endsWith('r'), basso = f.angolo.startsWith('b')
    return { p: { ...p, face, size: r2(lerp(0.03, 0.16, v(g, 'contrasto') * 0.7 + (1 - v(g, 'vuoto')) * 0.3)), x: 0.5, y: r2(basso ? 1 - m - 0.1 : m + 0.1), rot: v(g, 'verticali') > 0.65 ? -Math.PI / 2 : 0, align: destra ? 'right' : 'left', color: v(g, 'contrasto') > 0.7 ? c.tone.acc : c.tone.ink },
      perche: `le parole nel suo carattere (${face}), sul suo margine, in ${basso ? 'basso' : 'alto'}, allineate a ${destra ? 'destra' : 'sinistra'}` }
  },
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
