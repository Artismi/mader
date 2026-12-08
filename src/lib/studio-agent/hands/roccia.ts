/**
 * La materia di stateyour vista al microscopio (rocce.js): una roccia che cristallizza dal fuso (il granito di un plutone
 * che si raffredda in profondità, il basalto di una colata, l'ossidiana spenta nell'acqua), un fiocco di neve (la sua forma
 * la decidono la temperatura e l'umidità dell'aria, come nel diagramma di Nakaya), un sedimento (l'energia dell'acqua
 * che lo ha deposto decide la cernita dei grani). I colori veri sono quelli dei materiali; quelli del tono sono una
 * scelta dell'abitante, e lo scatto lo dichiara.
 *
 * Le manopole sono quelle della fisica (raffreddamento, temperatura, umidità, energia): chi lavora le sceglie per quello
 * che vuole vedere e lo dice; l'inquadratura (dove, quanto, girata) è sua.
 */
import { newCanvas, fullLayer, type Sheet, type Blend } from './sheet'
import type { Tool, ToolCtx } from './tools'

const BASE = '/stateyour/camera/'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const importa = (f: string): Promise<any> => import(/* webpackIgnore: true */ /* turbopackIgnore: true */ BASE + f)

export type CosaRoccia = 'granito' | 'basalto' | 'vetro' | 'neve' | 'sedimento'
export interface PRoccia {
  cosa: CosaRoccia
  /** il raffreddamento (rocce: 0,001 un plutone, 0,1 una colata, oltre 1 il vetro), la temperatura e l'umidità (neve), l'energia (sedimento) */
  raffreddamento: number; T: number; umidita: number; energia: number
  seme: number; N: number
  cx: number; cy: number; scala: number; rot: number
  colori: 'veri' | 'tono' | 'uno'; fondo: boolean
  colore: string; accento: string; fondoColore: string; alpha: number; blend: Blend
}

type RGB = [number, number, number]
const hex = (h: string): RGB => { const m = (h ?? '#000').replace('#', ''); const v = parseInt(m.length === 3 ? m.split('').map(x => x + x).join('') : m.slice(0, 6), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255] }
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

const CACHE = new Map<string, { px: Uint8ClampedArray; N: number; misura: Record<string, unknown> }>()
async function campione(p: PRoccia) {
  const k = `${p.cosa}|${p.raffreddamento}|${p.T}|${p.umidita}|${p.energia}|${p.seme}|${p.N}`
  const c0 = CACHE.get(k); if (c0) return c0
  const R = await importa('rocce.js'), N = Math.max(96, Math.min(512, Math.round(p.N)))
  const ris = p.cosa === 'neve' ? R.fioccoDiNeve({ N, T: p.T, umidita: p.umidita, seme: p.seme })
    : p.cosa === 'sedimento' ? R.sedimento({ N, energia: p.energia, seme: p.seme })
      : R.cristallizza({ N, raffreddamento: p.raffreddamento, minerali: p.cosa === 'basalto' ? R.BASALTO : R.GRANITO, seme: p.seme })
  const px = new Uint8ClampedArray(R.immagine(ris))
  // quello che la fisica dice di quel campione (per la didascalia e per la misura): niente immagine, solo numeri
  const misura: Record<string, unknown> = {}
  for (const x of ['forma', 'rami', 'copertura', 'granoMedio', 'nGrani', 'cristallino', 'vetro', 'granaMedia', 'selezione', 'nGranelli']) if (typeof ris[x] === 'number' || typeof ris[x] === 'string') misura[x] = ris[x]
  const v = { px, N, misura }
  CACHE.set(k, v); if (CACHE.size > 8) CACHE.delete(CACHE.keys().next().value as string)
  return v
}

export async function riprendiRoccia(W: number, H: number, p: PRoccia) {
  const { px, N, misura } = await campione(p)
  const bg = hex(p.fondoColore), ink = hex(p.colore), acc = hex(p.accento)
  // il fondo del campione (il buio attorno al fiocco): si legge nell'angolo, e con il fondo della tavola diventa trasparente
  const b0: RGB = [px[0], px[1], px[2]], lum = (r: number, g: number, b: number) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
  const isolato = p.cosa === 'neve'
  const im = new ImageData(N, N)
  for (let i = 0; i < N * N; i++) {
    const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2]
    const l = lum(r, g, b), c: RGB = p.colori === 'veri' ? [r, g, b] : p.colori === 'uno' ? mix(bg, ink, l) : l < 0.5 ? mix(bg, acc, l * 2) : mix(acc, ink, (l - 0.5) * 2)
    const a = isolato && !p.fondo ? Math.min(1, (Math.abs(r - b0[0]) + Math.abs(g - b0[1]) + Math.abs(b - b0[2])) / 90) : 1
    im.data[i * 4] = c[0]; im.data[i * 4 + 1] = c[1]; im.data[i * 4 + 2] = c[2]; im.data[i * 4 + 3] = Math.round(255 * a)
  }
  const tela = newCanvas(N, N); tela.getContext('2d')!.putImageData(im, 0, 0)
  const out = newCanvas(W, H), g = out.getContext('2d')!
  if (p.fondo) { g.fillStyle = isolato && p.colori === 'veri' ? `rgb(${b0.join(',')})` : p.fondoColore; g.fillRect(0, 0, W, H) }
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'
  const M = Math.min(W, H), lato = p.scala * M
  g.translate(p.cx * W, p.cy * H); g.rotate(p.rot)
  if (isolato) g.drawImage(tela, -lato / 2, -lato / 2, lato, lato)
  else {
    // la roccia e il sedimento sono materia che continua: il campione si ripete a specchio fino a coprire (senza orli: si
    // ribalta, così il bordo di una copia è il bordo dell'altra)
    const R2 = Math.hypot(W, H), n = Math.ceil(R2 / lato) + 1
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      g.save(); g.translate(i * lato, j * lato); g.scale(i % 2 ? -1 : 1, j % 2 ? -1 : 1); g.drawImage(tela, -lato / 2, -lato / 2, lato, lato); g.restore()
    }
  }
  return { cv: out, misura }
}

export function proponiRoccia(c: ToolCtx, s?: Sheet): PRoccia {
  const r = c.r, cosa = (['granito', 'basalto', 'vetro', 'neve', 'sedimento'] as CosaRoccia[])[Math.floor(r() * 5)]
  return {
    cosa, raffreddamento: cosa === 'granito' ? 0.001 : cosa === 'basalto' ? 0.1 : 0.5, T: 250 + r() * 22, umidita: 0.6 + r() * 0.4, energia: r(),
    seme: 1 + Math.floor(r() * 1e6), N: 320, cx: 0.5, cy: 0.45, scala: cosa === 'neve' ? 0.7 : 1, rot: 0,
    colori: 'veri', fondo: !(s?.layers.length), colore: c.tone.ink, accento: c.tone.acc, fondoColore: c.tone.bg, alpha: 1, blend: 'source-over',
  }
}

export const rocciaTool: Tool = {
  id: 'roccia', label: 'Roccia: un granito al microscopio, un fiocco di neve, un sedimento', nature: 'materia',
  pushes: { superfici: 0.4, complessita: 0.4 },
  available: () => typeof window !== 'undefined',
  propose: (s, c) => proponiRoccia(c, s) as unknown as Record<string, unknown>,
  apply: async (s: Sheet, q, c) => {
    const p = { ...proponiRoccia(c, s), ...(q as Partial<PRoccia>) } as PRoccia
    const { cv } = await riprendiRoccia(Math.round(s.W), Math.round(s.H), p)
    const lay = { ...fullLayer(s, `r${Date.now().toString(36)}`, 'roccia', cv, p.blend, p.alpha), genera: { tool: 'roccia', p: q as Record<string, unknown> } }
    const TXT = /testo|tipografia|etichette|firma|piastra/
    const i = s.layers.findIndex(l => TXT.test(l.kind))
    return { ...s, layers: i < 0 ? [...s.layers, lay] : [...s.layers.slice(0, i), lay, ...s.layers.slice(i)] }
  },
}
