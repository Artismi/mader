// La bottega intera, scelta con una ragione: ogni strumento ha un carattere (che cosa fa alla tavola, per quale
// registro è nato); si misura la tavola com'è, si guarda che cosa l'opera vuole essere (i bersagli dell'intenzione)
// e si prende lo strumento che la porta più vicino, non uno a caso. Ciò che ha usato tanto pesa un po' meno.
import type { Rnd } from '../core/rng'
import type { Features, Register } from '../core/types'
import { flatten, type Sheet } from '../hands/sheet'
import { applica, toolById, type ToolCtx } from '../hands/tools'
import { measure, rasterize } from '../eyes/measure'
import { stileAttivo } from '../hands/stile'

const USI: Record<string, number> = {}

type Carattere = { f: Features; reg: Register[]; dice: string }
const C: Record<string, Carattere> = {
  shader: { f: { saturazione: 0.5, tinte: 0.4, complessita: 0.3, vuoto: -0.5 }, reg: ['poetico', 'filosofico'], dice: 'una luce che si muove' },
  pattern: { f: { simmetria: 0.4, linee: 0.3, vuoto: -0.4 }, reg: ['documentario', 'slogan'], dice: "un ordine che si ripete" },
  grana: { f: { rumore: 0.6, contrasto: -0.1 }, reg: ['documentario', 'filosofico'], dice: 'la grana della carta' },
  semina: { f: { elementi: 0.5, complessita: 0.4, vuoto: -0.3 }, reg: ['poetico', 'scherzoso'], dice: 'un campo seminato' },
  texture: { f: { rumore: 0.5, superfici: 0.3, vuoto: -0.3 }, reg: ['documentario', 'filosofico', 'poetico'], dice: 'una materia vera' },
  muffa: { f: { rumore: 0.4, complessita: 0.4, squilibrio: 0.3 }, reg: ['filosofico', 'poetico'], dice: "qualcosa che marcisce e cresce" },
  tratteggio: { f: { linee: 0.6, contrasto: 0.3, diagonali: 0.3 }, reg: ['documentario', 'filosofico'], dice: "l'incisione" },
  ondine: { f: { orizzontali: 0.6, linee: 0.4, saturazione: 0.3 }, reg: ['poetico', 'slogan'], dice: "un segnale che ondeggia" },
  mosaico: { f: { punti: 0.5, superfici: 0.4, forma: -0.3 }, reg: ['scherzoso', 'slogan'], dice: 'le tessere' },
  particelle: { f: { punti: 0.7, vuoto: 0.2 }, reg: ['poetico', 'filosofico'], dice: 'una polvere' },
  flusso: { f: { linee: 0.6, diagonali: 0.3, complessita: 0.3 }, reg: ['poetico', 'filosofico'], dice: 'una corrente' },
  caleido: { f: { simmetria: 0.8, complessita: 0.3 }, reg: ['scherzoso', 'poetico'], dice: 'uno specchio' },
  materia: { f: { rumore: 0.4, contrasto: 0.3, bordi: 0.3 }, reg: ['slogan', 'scherzoso', 'filosofico'], dice: 'un effetto sulla cosa' },
  filtro: { f: { contrasto: 0.4, rumore: 0.3, saturazione: 0.2 }, reg: ['slogan', 'scherzoso'], dice: 'un filtro' },
  luce: { f: { luminosita: 0.3, contrasto: 0.4, struttura_tonale: 0.3 }, reg: ['poetico', 'documentario'], dice: 'la luce' },
  retino: { f: { punti: 0.6, contrasto: 0.3 }, reg: ['slogan', 'documentario'], dice: 'la stampa' },
  duotono: { f: { tinte: -0.6, contrasto: 0.5 }, reg: ['slogan', 'filosofico'], dice: 'due colori soli' },
  dither: { f: { punti: 0.5, rumore: 0.4, tinte: -0.4 }, reg: ['scherzoso', 'slogan'], dice: 'lo schermo vecchio' },
  taglia: { f: { superfici: 0.4, bordi: 0.4, squilibrio: 0.3 }, reg: ['slogan', 'scherzoso'], dice: 'un taglio' },
  vetro: { f: { forma: -0.3, curve: 0.4, complessita: 0.2 }, reg: ['poetico', 'filosofico'], dice: 'un vetro che deforma' },
  stiro: { f: { diagonali: 0.3, orizzontali: 0.3, squilibrio: 0.3 }, reg: ['scherzoso', 'poetico'], dice: 'uno strappo nel tempo' },
  tasselli: { f: { simmetria: -0.3, superfici: 0.3, elementi: 0.4 }, reg: ['scherzoso', 'filosofico'], dice: 'il rimontaggio' },
  sfasa: { f: { tinte: 0.4, bordi: 0.3 }, reg: ['scherzoso', 'slogan'], dice: 'il colore fuori registro' },
  albero: { f: { linee: 0.5, curve: 0.3, verticali: 0.3, vuoto: -0.2 }, reg: ['poetico', 'filosofico'], dice: 'qualcosa che cresce' },
}

const misure = new WeakMap<Sheet, Features>()
function com_e(s: Sheet): Features {
  let f = misure.get(s); if (f) return f
  try { f = measure(rasterize(flatten(s, 0.25))) } catch { f = {} }
  misure.set(s, f); return f
}

function scegli(r: Rnd, voci: [string, number][], s: Sheet, ctx: ToolCtx, escludi: string[] = []): { id: string; perche: string } | null {
  const ok = voci.filter(([id]) => !escludi.includes(id) && toolById(id)?.available(s, ctx))
  if (!ok.length) return null
  const ora = com_e(s), vuole = ctx.intention?.targets ?? {}, reg = ctx.intention?.register
  const val = ok.map(([id, base]) => {
    const c = C[id]; let v = 0, chiave = '', meglio = 0
    if (c) for (const [k, d] of Object.entries(c.f)) { if (vuole[k] === undefined || ora[k] === undefined) continue
      const x = d * (vuole[k] - ora[k]); v += x; if (x > meglio) { meglio = x; chiave = k } }
    const suo = !!c && !!reg && c.reg.includes(reg)
    const punti = Math.log(base) + 6 * v + (suo ? 0.6 : 0) - 0.5 * Math.log(1 + (USI[id] ?? 0)) + 0.25 * (r() - 0.5)
    const perche = `${c?.dice ?? id}${chiave ? `, perché la tavola vuole più ${chiave.replace('_', ' ')} (${(ora[chiave] ?? 0).toFixed(2)} → ${vuole[chiave].toFixed(2)})` : ''}${suo ? `, ed è da registro ${reg}` : ''}`
    return { id, punti, perche }
  }).sort((a, b) => b.punti - a.punti)
  return val[0]
}

async function prova(id: string, s: Sheet, ctx: ToolCtx, extra: Record<string, unknown>): Promise<Sheet> {
  const t = toolById(id); if (!t) return s
  try { const n = await applica(t, s, { ...t.propose(s, ctx), ...extra }, ctx); USI[id] = (USI[id] ?? 0) + 1; return n } catch { return s }
}

/** il campo: una materia di fondo presa tra tutti i generatori, quella che serve alla tavola */
export const CAMPI: [string, number][] = [['shader', 1.2], ['pattern', 1], ['grana', 0.7], ['semina', 1], ['texture', 1.2], ['muffa', 0.8], ['tratteggio', 0.8], ['ondine', 0.4], ['mosaico', 0.4], ['particelle', 0.5], ['flusso', 0.5], ['caleido', 0.4]]
export async function campoVario(r: Rnd, s: Sheet, ctx: ToolCtx, extra: Record<string, unknown> = {}): Promise<{ sheet: Sheet; tool: string | null; perche: string }> {
  const S = stileAttivo()
  if (S && s.layers.filter(l => !l.meta?.text).length >= S.livelliMax) return { sheet: s, tool: null, perche: '' }
  // una serie che vuole vuoto non riempie il fondo di materia: il campo lo mettono le figure
  const sc = S && S.vuoto >= 0.45 ? scegli(r, CAMPI.filter(([id]) => ['grana', 'particelle', 'tratteggio', 'ondine'].includes(id)), s, ctx) : scegli(r, CAMPI, s, ctx)
  if (!sc) return { sheet: s, tool: null, perche: '' }
  const piena = ['shader', 'pattern', 'semina', 'texture', 'grana'].includes(sc.id)
  return { sheet: await prova(sc.id, s, ctx, piena ? extra : {}), tool: sc.id, perche: sc.perche }
}

/** i trattamenti: filtri, effetti, look, texture, tagli — ognuno per una ragione, mai lo stesso due volte */
export const TRATTA: [string, number][] = [['materia', 1.4], ['filtro', 1.3], ['luce', 0.8], ['texture', 1], ['tratteggio', 0.7], ['retino', 0.7], ['duotono', 0.5], ['dither', 0.35], ['grana', 0.5], ['taglia', 0.5], ['vetro', 0.6], ['stiro', 0.5], ['tasselli', 0.4], ['sfasa', 0.5], ['albero', 0.5], ['muffa', 0.5]]
export async function trattaVario(r: Rnd, s: Sheet, ctx: ToolCtx, n: number, log?: (id: string, perche: string) => void): Promise<Sheet> {
  const fatti: string[] = []
  // lo stile della serie decide quanti trattamenti (anche nessuno) e quante cose al più stanno in una tavola
  const S = stileAttivo()
  if (S) n = Math.min(n, S.trattamenti)
  const pieni = () => s.layers.filter(l => !l.meta?.text).length
  for (let i = 0; i < n; i++) {
    if (S && pieni() >= S.livelliMax) break
    const sc = scegli(r, TRATTA, s, ctx, fatti); if (!sc) break
    fatti.push(sc.id)
    const prima = s; s = await prova(sc.id, s, ctx, {})
    if (s !== prima) log?.(sc.id, sc.perche)
  }
  return s
}
