/**
 * Giudizio estetico di base, quello che darebbe chiunque guardando:
 * è vuota, il testo non si legge, è un pattern a caso, non dice niente,
 * è sbilanciata, è un pasticcio. Lo usano le voci interne e il pubblico.
 */
import type { Features } from '../core/types'
import { flatten, type Sheet } from '../hands/sheet'

function lum(hex: string) {
  const m = hex.replace('#', '').match(/.{2}/g)
  if (!m || m.length < 3) return 0.5
  const [r, g, b] = m.map(x => { const c = parseInt(x, 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const ratio = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }

export interface TextRead { hasText: boolean; leggibilita: number; texts: string[] }

const TESTO = /testo|tipografia|etichette|firma|piastra/
const lumRGB = (r: number, g: number, b: number) => { const f = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
const sotto = new WeakMap<Sheet, { d: Uint8ClampedArray; w: number; h: number; k: number }>()
/** il contrasto vero di una scritta: il suo colore contro quello che ha davvero sotto le lettere (la tavola composta senza
 *  i testi), non contro il colore di fondo dichiarato. Si prende il 15° percentile: conta dove si legge peggio */
export function contrastoReale(s: Sheet, l: Sheet['layers'][number]): number {
  if (!l.meta) return 21
  try {
    let c = sotto.get(s)
    if (!c) { const k = 0.25, base = flatten({ ...s, layers: s.layers.filter(x => !x.meta && (x.kind === 'piastra' || !TESTO.test(x.kind))) }, k), g = base.getContext('2d', { willReadFrequently: true })!
      c = { d: g.getImageData(0, 0, base.width, base.height).data, w: base.width, h: base.height, k }; sotto.set(s, c) }
    const lato = Math.min(s.W, s.H) * l.scale, kk = lato / Math.max(l.canvas.width, l.canvas.height), N = 48
    const pc = document.createElement('canvas'); pc.width = pc.height = N; const pg = pc.getContext('2d', { willReadFrequently: true })!; pg.drawImage(l.canvas, 0, 0, N, N)
    const pd = pg.getImageData(0, 0, N, N).data, Lt = (() => { const m = l.meta.color.replace('#', ''); return m.length >= 6 ? lumRGB(parseInt(m.slice(0, 2), 16), parseInt(m.slice(2, 4), 16), parseInt(m.slice(4, 6), 16)) : 0 })()
    const cs = Math.cos(l.rot), sn = Math.sin(l.rot), rs: number[] = []
    // l'alone, il contorno e l'evidenziatore sono dentro la tela del testo: lì il fondo delle lettere è il trattamento
    const tratt: number[] = []; let opachi = 0
    for (let i = 0; i < N * N; i++) { if (pd[i * 4 + 3] < 128) continue; opachi++; const Lp = lumRGB(pd[i * 4], pd[i * 4 + 1], pd[i * 4 + 2]); if (Math.abs(Lp - Lt) > 0.15) tratt.push(Lp) }
    if (tratt.length > opachi * 0.15) { tratt.sort((a, b) => a - b); const Lb = tratt[Math.floor(tratt.length / 2)]; return (Math.max(Lt, Lb) + 0.05) / (Math.min(Lt, Lb) + 0.05) }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (pd[(y * N + x) * 4 + 3] < 128) continue
      const lx = (x / N - 0.5) * l.canvas.width * kk, ly = (y / N - 0.5) * l.canvas.height * kk, X = l.x * s.W + lx * cs - ly * sn, Y = l.y * s.H + lx * sn + ly * cs
      const px = Math.round(X * c.k), py = Math.round(Y * c.k); if (px < 0 || py < 0 || px >= c.w || py >= c.h) continue
      const q = (py * c.w + px) * 4, Lb = lumRGB(c.d[q], c.d[q + 1], c.d[q + 2]); rs.push((Math.max(Lt, Lb) + 0.05) / (Math.min(Lt, Lb) + 0.05)) }
    if (rs.length < 4) return ratio(l.meta.color, s.bg)
    rs.sort((a, b) => a - b); return rs[Math.floor(rs.length * 0.15)]
  } catch { return ratio(l.meta.color, s.bg) }
}

/** il testo si legge? contrasto sul fondo vero (WCAG), corpo, livelli che lo coprono, fusione; conta la scritta che si legge peggio */
export function readability(s: Sheet): TextRead {
  const idx = s.layers.map((l, i) => [l, i] as const).filter(([l]) => l.meta)
  if (!idx.length) return { hasText: false, leggibilita: 1, texts: [] }
  const scores = idx.map(([l, i]) => {
    const m = l.meta!
    const c = Math.min(1, (contrastoReale(s, l) - 1) / 6)
    const size = Math.min(1, m.size / (Math.min(s.W, s.H) * 0.035))
    const above = s.layers.slice(i + 1).filter(x => x.kind !== 'grana').length
    const cover = 1 / (1 + above * 0.45)
    const blend = l.blend === 'source-over' ? 1 : 0.6
    const tilt = Math.abs(Math.sin(l.rot)) > 0.5 ? 0.7 : 1
    return c * 0.45 + size * 0.25 + cover * 0.3 * blend * tilt
  })
  return { hasText: true, leggibilita: Math.min(...scores), texts: idx.map(([l]) => l.meta!.text) }
}

export type Flaw = 'vuota' | 'illeggibile' | 'pattern a caso' | 'non dice niente' | 'sbilanciata' | 'pasticcio'

export function flaws(f: Features, t: TextRead, fit: number, toolsUsed: string[]): { flaw: Flaw; severity: number }[] {
  const out: { flaw: Flaw; severity: number }[] = []
  const dom = Math.max(f.punti ?? 0, f.linee ?? 0, f.superfici ?? 0)
  if (f.densita < 0.08 || (f.elementi < 0.04 && f.bordi < 0.05)) out.push({ flaw: 'vuota', severity: 1 - f.densita * 8 })
  if (t.hasText && t.leggibilita < 0.45) out.push({ flaw: 'illeggibile', severity: 1 - t.leggibilita })
  if ((toolsUsed.includes('pattern') || toolsUsed.includes('grana')) && f.complessita > 0.6 && (f.forma ?? 0.5) < 0.35) out.push({ flaw: 'pattern a caso', severity: f.complessita - dom })
  if (fit < 0.45 && dom < 0.4 && f.terzi < 0.4) out.push({ flaw: 'non dice niente', severity: 0.5 + (0.45 - fit) })
  if (f.peso_quadrante > 0.6 && f.squilibrio > 0.45) out.push({ flaw: 'sbilanciata', severity: f.peso_quadrante })
  const noise = Math.max(0.45 * f.elementi + 0.35 * f.complessita + 0.25 * f.entropia - 0.5 * dom, (f.rumore ?? 0) * 1.3)
  if (noise > 0.55) out.push({ flaw: 'pasticcio', severity: Math.min(1, noise) })
  return out.map(x => ({ ...x, severity: Math.max(0.1, Math.min(1, x.severity)) }))
}
