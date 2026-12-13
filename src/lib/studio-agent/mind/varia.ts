// la varietà: ogni tavola pesca da tutta la bottega, e ciò che ha usato meno pesa di più
import type { Rnd } from '../core/rng'
import type { Sheet } from '../hands/sheet'
import { applica, toolById, type ToolCtx } from '../hands/tools'

const USI: Record<string, number> = {}
const pesa = (id: string, base: number) => base / Math.pow(1 + (USI[id] ?? 0), 0.9)

function scegli(r: Rnd, voci: [string, number][], s: Sheet, ctx: ToolCtx, escludi: string[] = []): string | null {
  const ok = voci.filter(([id]) => !escludi.includes(id) && toolById(id)?.available(s, ctx))
  if (!ok.length) return null
  const w = ok.map(([id, b]) => pesa(id, b)), tot = w.reduce((a, b) => a + b, 0)
  let x = r() * tot
  for (let i = 0; i < ok.length; i++) { x -= w[i]; if (x <= 0) return ok[i][0] }
  return ok[ok.length - 1][0]
}

async function prova(id: string, s: Sheet, ctx: ToolCtx, extra: Record<string, unknown>): Promise<Sheet> {
  const t = toolById(id); if (!t) return s
  try { const n = await applica(t, s, { ...t.propose(s, ctx), ...extra }, ctx); USI[id] = (USI[id] ?? 0) + 1; return n } catch { return s }
}

/** il campo: una materia di fondo presa da tutti i generatori */
export const CAMPI: [string, number][] = [['shader', 1.2], ['pattern', 1], ['grana', 0.7], ['semina', 1], ['texture', 1.2], ['muffa', 0.8], ['tratteggio', 0.8], ['ondine', 0.4], ['mosaico', 0.4], ['particelle', 0.5], ['flusso', 0.5], ['caleido', 0.4]]
export async function campoVario(r: Rnd, s: Sheet, ctx: ToolCtx, extra: Record<string, unknown> = {}): Promise<{ sheet: Sheet; tool: string | null }> {
  const id = scegli(r, CAMPI, s, ctx)
  if (!id) return { sheet: s, tool: null }
  const piena = ['shader', 'pattern', 'semina', 'texture', 'grana'].includes(id)
  return { sheet: await prova(id, s, ctx, piena ? extra : {}), tool: id }
}

/** i trattamenti: filtri, effetti, look, texture, tagli — uno o più, mai lo stesso due volte */
export const TRATTA: [string, number][] = [['materia', 1.4], ['filtro', 1.3], ['luce', 0.8], ['texture', 1], ['tratteggio', 0.7], ['retino', 0.7], ['duotono', 0.5], ['dither', 0.35], ['grana', 0.5], ['taglia', 0.5], ['vetro', 0.6], ['stiro', 0.5], ['tasselli', 0.4], ['sfasa', 0.5], ['albero', 0.5], ['muffa', 0.5]]
export async function trattaVario(r: Rnd, s: Sheet, ctx: ToolCtx, n: number, log?: (id: string) => void): Promise<Sheet> {
  const fatti: string[] = []
  for (let i = 0; i < n; i++) {
    const id = scegli(r, TRATTA, s, ctx, fatti); if (!id) break
    const prima = s; s = await prova(id, s, ctx, {})
    if (s !== prima) { fatti.push(id); log?.(id) }
  }
  return s
}
