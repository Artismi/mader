/**
 * Gli strumenti dei mondi fisici di Andrea: il Cristallo (palline che corrono in un reticolo) e la camera dei pattern
 * (le tracce di una camera a bolle, e gli ornamenti che il caleidoscopio ne fa). Ogni pattern ha un indirizzo: lo stesso
 * indirizzo dà sempre la stessa cosa, e indirizzi vicini cose simili. Le linee nascono nel tempo, quindi crescono davvero.
 *
 * L'artista non li sfoglia a caso: ogni giornata cerca tra migliaia di indirizzi quelli belli (con la misura dichiarata
 * dei due mondi) e ne tiene una riserva; a volte ne prova uno nuovo, per esplorare.
 */
import { pick, range, type Rnd } from '../core/rng'
import { tempoDi } from './tempo'
import { vesti, vesteACaso, type Veste } from './veste'
const lumH = (h: string) => { const m = (h ?? '').replace('#', ''); if (m.length < 6) return 0.5; return [0, 2, 4].reduce((a, i, k) => a + [0.2126, 0.7152, 0.0722][k] * parseInt(m.slice(i, i + 2), 16) / 255, 0) }
import { withLayer, fullLayer, type Sheet, type Layer, type Blend } from './sheet'
import { proponiImpaginazione, impagina, modulo, succo, type Impaginazione } from './impagina'
import type { Gesto, Registro } from './componi'
import type { Tool, ToolCtx } from './tools'
import * as C from './cristallo'
import { alLavoro } from '../mind/mani'
import { motivoCamera, motivoCristallo, gruppoPer } from '../mind/motivi'
import * as K from './camera'
const { disegnaCristallo, cercaCristalli } = C
const { disegnaCamera, cercaCamere } = K

let nid = 0
const lid = () => `m${Date.now().toString(36)}${(nid++).toString(36)}`

/**
 * La collezione: per ogni mondo, i migliori indirizzi per nicchia (famiglia × carattere: denso o rado, simmetrico o libero…).
 * Ogni giornata cerca più a lungo e aggiunge chi batte il migliore della sua nicchia; le tavole riuscite alzano il voto
 * degli indirizzi che contenevano, quelle mancate lo abbassano. Così la raccolta migliora nel tempo e resta varia.
 */
export interface Pezzo { indirizzo: string; voto: number; nicchia: string; usi: number }
export type Collezione = Record<'cristallo' | 'camera', Record<string, Pezzo>>
let COLLEZIONE: Collezione = { cristallo: {}, camera: {} }
type ConCollezione = { collezione?: Collezione & { giorno?: number } }

const nicchiaDi = (tipo: 'cristallo' | 'camera', indirizzo: string, famiglia?: string) => {
  const M = (tipo === 'cristallo' ? C : K) as unknown as Record<string, (a: string) => unknown>
  const desc = (M[tipo === 'cristallo' ? 'descrittoreCristallo' : 'descrittoreCamera']?.(indirizzo) as number[] | undefined) ?? []
  const fam = famiglia ?? String(M[tipo === 'cristallo' ? 'famigliaCristallo' : 'famigliaCamera']?.(indirizzo) ?? '')
  // due assi del carattere, in tre fasce ciascuno
  return [fam, ...desc.slice(0, 2).map(x => Math.max(0, Math.min(2, Math.floor((x ?? 0) * 3))))].join('|')
}

/** una volta per giornata: la ricerca lunga, e la collezione che si aggiorna (nella memoria dell'artista) */
export function aggiornaCollezione(st: object, giorno: number, budgetMs = 9000) {
  const S = st as ConCollezione
  COLLEZIONE = S.collezione ? { cristallo: S.collezione.cristallo ?? {}, camera: S.collezione.camera ?? {} } : { cristallo: {}, camera: {} }
  if (S.collezione?.giorno === giorno) return
  for (const tipo of ['cristallo', 'camera'] as const) {
    let trovati: { indirizzo: string; voto: number; famiglia?: string }[] = []
    try { trovati = tipo === 'cristallo' ? cercaCristalli(`g${giorno}`, 16, budgetMs / 2) : cercaCamere(`g${giorno}`, 16, budgetMs / 2) } catch { /* niente */ }
    const Col = COLLEZIONE[tipo]
    for (const t of trovati) {
      const n = nicchiaDi(tipo, t.indirizzo, t.famiglia)
      if (!Col[n] || Col[n].voto < t.voto) Col[n] = { indirizzo: t.indirizzo, voto: t.voto, nicchia: n, usi: Col[n]?.usi ?? 0 }
    }
    // al massimo 80 nicchie: si tengono le migliori
    const tutte = Object.values(Col).sort((a, b) => b.voto - a.voto).slice(0, 80)
    COLLEZIONE[tipo] = Object.fromEntries(tutte.map(p => [p.nicchia, p]))
  }
  S.collezione = { ...COLLEZIONE, giorno }
}

/** come è andata una tavola: gli indirizzi che conteneva salgono o scendono */
export function imparaCollezione(st: object, sheet: { layers: { genera?: { tool: string; p: Record<string, unknown> } }[] }, voto: number) {
  const S = st as ConCollezione
  if (!S.collezione) return
  for (const l of sheet.layers) {
    const t = l.genera?.tool
    if (t !== 'cristallo' && t !== 'camera') continue
    const ind = String(l.genera!.p.indirizzo ?? '')
    const p = Object.values(S.collezione[t] ?? {}).find(x => x.indirizzo === ind)
    if (p) { p.voto = Math.max(0, Math.min(2, p.voto + 0.15 * (voto - 0.5))); p.usi++ }
    else if (voto > 0.6) { const n = nicchiaDi(t, ind); const c0 = (S.collezione[t] ??= {}); if (!c0[n] || c0[n].voto < voto) c0[n] = { indirizzo: ind, voto, nicchia: n, usi: 1 } }
  }
  COLLEZIONE = { cristallo: S.collezione.cristallo ?? {}, camera: S.collezione.camera ?? {} }
}

/** la collezione com'è adesso (per chi comanda un motivo: mind/motivi) */
export const collezione = (): Collezione => COLLEZIONE

/** la riserva (se la collezione è ancora vuota): una ricerca breve, una volta per giornata */
const RISERVA: Record<'cristallo' | 'camera', { giorno: string; indirizzi: string[] }> = { cristallo: { giorno: '', indirizzi: [] }, camera: { giorno: '', indirizzi: [] } }
export function riserva(tipo: 'cristallo' | 'camera', giorno: string): string[] {
  const col = Object.values(COLLEZIONE[tipo])
  if (col.length >= 6) return col.map(p => p.indirizzo)
  const R = RISERVA[tipo]
  if (R.giorno !== giorno || !R.indirizzi.length) {
    try { R.indirizzi = (tipo === 'cristallo' ? cercaCristalli(`g${giorno}`, 10, 2500) : cercaCamere(`g${giorno}`, 12, 2500)).map(x => x.indirizzo) } catch { R.indirizzi = [] }
    R.giorno = giorno
  }
  return R.indirizzi
}

/** un indirizzo: dalla collezione, scegliendo tra nicchie diverse con un occhio al voto e a quelle poco usate; a volte nuovo */
export function indirizzoPer(tipo: 'cristallo' | 'camera', r: Rnd, giorno: string): string {
  const col = Object.values(COLLEZIONE[tipo])
  if (col.length >= 6 && r() < 0.82) {
    const pesi = col.map(p => Math.max(0.05, p.voto) / Math.sqrt(1 + p.usi))
    let x = r() * pesi.reduce((a, b) => a + b, 0)
    for (let i = 0; i < col.length; i++) { x -= pesi[i]; if (x <= 0) return col[i].indirizzo }
    return col[col.length - 1].indirizzo
  }
  const R = riserva(tipo, giorno)
  if (R.length && r() < 0.7) return pick(r, R)
  return String(Math.floor(r() * 1e8))
}

const colori = (c: ToolCtx) => [c.tone.ink, c.tone.ink, c.tone.acc].filter(Boolean) as string[]

function mondo(tipo: 'cristallo' | 'camera'): Tool {
  return {
    id: tipo,
    label: tipo === 'cristallo' ? 'Cristallo: una pallina che corre nel reticolo' : 'Camera: le tracce delle particelle',
    nature: 'segno',
    pushes: tipo === 'cristallo' ? { linee: 0.35, ripetizione: 0.3, complessita: 0.2 } : { linee: 0.4, complessita: 0.3, curve: 0.2 },
    available: () => true,
    propose: (_s, c) => {
      const pieno = c.r() < 0.45
      // l'indirizzo lo comanda il gusto di chi lavora (mind/motivi): la forma e il gruppo per la camera, la famiglia per il
      // cristallo, verificati con la misura del mondo; senza una mano al lavoro, dalla collezione come prima
      const g = alLavoro()?.mano.gusto, seme = Math.floor(c.r() * 1e9)
      let comandato: { indirizzo: string; perche: string } | null = null
      try {
        if (g && tipo === 'camera') {
          const forma = (g.simmetria ?? 0.4) > 0.55 ? 'carta' : (g.orizzontali ?? 0) > 0.5 || (g.ripetizione ?? 0.5) > 0.65 ? 'fregio' : 'tracce'
          comandato = motivoCamera({ forma, gruppo: gruppoPer(forma, g, seme), incl: g.diagonali ?? 0.3, vicino: g.densita ?? 0.4, tempo: g.complessita ?? 0.5, cosmico: (g.curve ?? 0.4) > 0.5 }, seme, 6)
        } else if (g) comandato = motivoCristallo((g.simmetria ?? 0.4) > 0.6 ? 'sorgente' : (g.curve ?? 0.4) > 0.6 ? 'viaggio' : (g.diagonali ?? 0.3) > 0.5 ? 'corridoio' : (g.ripetizione ?? 0.5) > 0.6 ? 'lastra' : (g.superfici ?? 0) > 0.5 ? 'onde' : (g.linee ?? 0.4) > 0.55 ? 'canale' : 'orbite', g.densita ?? 0.4, g.simmetria ?? 0.4, seme)
      } catch { comandato = null }
      return {
        ...(comandato ? { perche: comandato.perche } : {}),
        indirizzo: comandato?.indirizzo ?? indirizzoPer(tipo, c.r, String((c as ToolCtx & { giorno?: number }).giorno ?? new Date().toISOString().slice(0, 10))),
        colore: pick(c.r, colori(c)),
        // a tutta tavola (una materia, una trama) o come figura (un segno con il suo posto)
        pieno,
        scala: pieno ? range(c.r, 1.25, 1.5) : range(c.r, 0.35, 0.85),
        x: pieno ? 0.5 : range(c.r, 0.3, 0.7), y: pieno ? 0.5 : range(c.r, 0.3, 0.7),
        rot: pieno ? 0 : (c.r() - 0.5) * 0.6,
        alpha: range(c.r, 0.7, 1),
        spessore: range(c.r, 1.4, 4),
        // la veste: il colore come luce (sfumature dei preset del software, armonie, la tavola), il bagliore, la grana
        veste: vesteACaso(c.r, [c.tone.ink, c.tone.acc], lumH(c.tone.bg) < 0.5),
        blend: pick(c.r, ['source-over', 'source-over', 'multiply', 'screen', 'overlay'] as Blend[]),
        // l'impaginazione: il motivo non va in un punto a caso, si dispone come decorazione e come pagina
        imp: proponiImpaginazione(c.r, pieno),
      }
    },
    apply: async (s: Sheet, p, c) => {
      const T = tempoDi(c)
      const imp = p.imp as Impaginazione | undefined
      if (imp) {
        // reso alla misura vera del modulo, poi impaginato a tutta pagina (trasparente): netto, con il suo ritmo
        const W = Math.round(s.W), H = Math.round(s.H), M = Math.max(160, Math.min(1800, modulo(W, H, imp)))
        const disegna = (ind: string, S: number) => tipo === 'cristallo'
          ? disegnaCristallo(ind, { S, colore: p.colore as string, fondo: null, fino: T.crescita, spessore: (p.spessore as number) * Math.max(0.6, S / 900) })
          : disegnaCamera(ind, { S, colore: p.colore as string, fondo: null, fino: T.crescita })
        // si cerca la roba succosa: l'indirizzo proposto e altri cinque, provati in piccolo; vince il più ricco di disegno
        // (le forme composte prendono anche il secondo e il terzo, per i bordi e le guardie)
        let scelti = p.scelti as string[] | undefined
        if (!scelti) {
          const giorno = String((c as ToolCtx & { giorno?: number }).giorno ?? new Date().toISOString().slice(0, 10))
          const cand = [p.indirizzo as string, ...Array.from({ length: 5 }, () => indirizzoPer(tipo, c.r, giorno))]
          const voti = cand.map(ind => { try { return { ind, v: succo(disegna(ind, 200)) } } catch { return { ind, v: -1 } } }).sort((a, b) => b.v - a.v)
          // il più succoso vince spesso, non sempre (anche i pallini hanno il loro posto): si pesca con i voti come pesi
          const pesca = () => { const tot = voti.reduce((a, x) => a + Math.max(0.002, x.v) ** 1.5, 0); let q = c.r() * tot; for (let i = 0; i < voti.length; i++) { q -= Math.max(0.002, voti[i].v) ** 1.5; if (q <= 0) return voti.splice(i, 1)[0].ind } return voti.shift()!.ind }
          scelti = [pesca(), pesca(), pesca()]; p.scelti = scelti; p.indirizzo = scelti[0]
        }
        const mot = disegna(scelti[0], M), altri = scelti.slice(1).map(ind => disegna(ind, Math.max(160, Math.round(M * 0.6))))
        const veste = (k: HTMLCanvasElement) => p.veste ? vesti(k, p.veste as Veste) : k
        const pag = impagina(veste(mot), W, H, imp, p.colore as string, altri, c.tone.acc)
        // la fascia riservata alle parole: il motivo non ci entra (né nel disegno né nella sua genesi), a filo, con i filetti
        if (imp.banda) riservaTesto(pag, imp.banda, imp.filetti ? p.colore as string : null, imp.margine ?? 0.06)
        return withLayer(s, { ...fullLayer(s, lid(), tipo, pag, p.blend as Blend, p.alpha as number), genera: { tool: tipo, p } } as Layer)
      }
      const S = 900
      const cv = tipo === 'cristallo'
        ? disegnaCristallo(p.indirizzo as string, { S, colore: p.colore as string, fondo: null, fino: T.crescita, spessore: p.spessore as number })
        : disegnaCamera(p.indirizzo as string, { S, colore: p.colore as string, fondo: null, fino: T.crescita })
      const vestito = p.veste ? vesti(cv, p.veste as Veste) : cv
      const l: Layer = { id: lid(), kind: tipo, canvas: vestito, x: p.x as number, y: p.y as number, scale: p.scala as number, rot: p.rot as number, alpha: p.alpha as number, blend: p.blend as Blend }
      return withLayer(s, l)
    },
  }
}

export const cristallo = mondo('cristallo')
export const camera = mondo('camera')
export const MONDI: Tool[] = [cristallo, camera]

/** toglie al motivo una fascia a filo (y0..y1 in frazioni) e la segna coi filetti; se il motivo ha il registro dei suoi
 *  gesti, il registro impara la stessa riserva (un ritaglio prima del primo gesto), così la genesi la rispetta */
function riservaTesto(pag: HTMLCanvasElement, banda: [number, number], filetto: string | null, margine: number) {
  const W = pag.width, H = pag.height, y0 = Math.round(banda[0] * H), y1 = Math.round(banda[1] * H), g = pag.getContext('2d')!
  g.save(); g.globalCompositeOperation = 'destination-out'; g.fillRect(0, y0, W, y1 - y0); g.restore()
  const mg = Math.min(W, H) * margine, lw = Math.max(1, Math.min(W, H) * 0.0022), righe = [y0, y1].filter(y => y > 2 && y < H - 2)
  const tratti: Gesto[] = filetto ? [[1, 'strokeStyle', filetto], [1, 'lineWidth', lw], [0, 'beginPath', []], ...righe.flatMap(y => [[0, 'moveTo', [mg, y + 0.5]], [0, 'lineTo', [W - mg, y + 0.5]]] as Gesto[]), [0, 'stroke', []]] : []
  if (filetto) { const G = g as unknown as Record<string, unknown>; for (const x of tratti) { if (x[0] === 1) G[x[1]] = x[2]; else (G[x[1]] as (...a: unknown[]) => void).apply(g, x[2] as unknown[]) } }
  const R = (pag as HTMLCanvasElement & { registro?: Registro }).registro
  if (R) {
    const pre: Gesto[] = [[0, 'save', []], [0, 'beginPath', []], ...(y0 > 0 ? [[0, 'rect', [0, 0, W, y0]] as Gesto] : []), ...(y1 < H ? [[0, 'rect', [0, y1, W, H - y1]] as Gesto] : []), [0, 'clip', []]]
    const post: Gesto[] = [[0, 'restore', []], ...tratti]
    const gesti = [...pre, ...R.gesti, ...post], peso = new Float32Array(gesti.length + 1), fine = R.peso[R.gesti.length]
    for (let i = 0; i < gesti.length + 1; i++) peso[i] = i < pre.length ? 0 : i < pre.length + R.gesti.length ? R.peso[i - pre.length] : fine
    ;(pag as HTMLCanvasElement & { registro?: Registro }).registro = { ...R, gesti, peso }
  }
}
