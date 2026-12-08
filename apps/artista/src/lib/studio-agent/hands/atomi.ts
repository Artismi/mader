/**
 * La materia alla scala degli atomi, da stateyour (atomi3d.js): l'acqua liquida com'è (molecole, legami, ioni sciolti),
 * i cristalli dei minerali col loro reticolo vero (salgemma, quarzo, ghiaccio, calcite, olivina, feldspato…), la faccia di
 * un cristallo bagnata dall'acqua. Chi lavora decide la ripresa:
 *
 *   scena      acqua, cristallo (quale minerale), bagnato (il cristallo con l'acqua sopra);
 *   lato       quanti nanometri di materia (pochi: si vedono le molecole una per una; tanti: una tessitura);
 *   dove       cx, cy, scala (quanto è grande la scatola nel foglio: oltre 1 la si guarda da dentro);
 *   da dove    rot (girarci attorno), incl (alzare o abbassare lo sguardo), prospettiva (il grandangolo o il tele);
 *   come       modo (sfere, sfere e bastoncini, solo i legami, punti), colori (degli elementi, del tono, uno solo),
 *              profondità (la nebbia che allontana), luce (quanto rilievo hanno le sfere).
 *
 * Niente è disegnato a mano: le posizioni sono quelle che la fisica di stateyour dà a quella materia.
 */
import { newCanvas, fullLayer, type Sheet, type Blend } from './sheet'
import type { Tool, ToolCtx } from './tools'

const BASE = '/stateyour/camera/'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const importa = (f: string): Promise<any> => import(/* webpackIgnore: true */ /* turbopackIgnore: true */ BASE + f)

export type ScenaAtomi = 'acqua' | 'cristallo' | 'bagnato'
// i minerali di cui atomi3d sa costruire il reticolo (gli altri di materia.js non ancora)
export const MINERALI = ['salgemma', 'quarzo', 'ghiaccio'] as const
export type ModoAtomi = 'sfere' | 'bastoncini' | 'legami' | 'punti'
export interface PAtomi {
  scena: ScenaAtomi; minerale: string; lato: number
  cx: number; cy: number; scala: number; rot: number; incl: number; prospettiva: number
  modo: ModoAtomi; colori: 'elementi' | 'tono' | 'uno'; profondita: number; luce: number
  fondo: boolean; colore: string; accento: string; fondoColore: string; alpha: number; blend: Blend; seme: number
}

type RGB = [number, number, number]
const hex = (h: string): RGB => { const m = (h ?? '#000').replace('#', ''); const v = parseInt(m.length === 3 ? m.split('').map(x => x + x).join('') : m.slice(0, 6), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255] }
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const css = (c: RGB, a = 1) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`
// i colori convenzionali degli elementi (CPK): ossigeno rosso, idrogeno bianco, sodio viola, cloro verde, silicio sabbia…
const CPK: Record<number, RGB> = { 1: [240, 240, 240], 6: [80, 80, 80], 7: [48, 80, 248], 8: [235, 40, 30], 9: [144, 224, 80], 11: [171, 92, 242], 12: [138, 255, 0], 13: [191, 166, 166], 14: [240, 200, 160], 16: [255, 255, 48], 17: [31, 240, 31], 19: [143, 64, 212], 20: [61, 255, 0], 26: [224, 102, 51] }

const CACHE = new Map<string, { pos: Float32Array; el: Uint8Array; rag: Float32Array; leg: Uint32Array; box: number[] }>()
async function scena(p: PAtomi) {
  const k = `${p.scena}|${p.minerale}|${Math.round(p.lato * 10)}|${p.seme}`
  const c0 = CACHE.get(k); if (c0) return c0
  const A = await importa('atomi3d.js')
  const L = Math.max(1.2, Math.min(8, p.lato))
  const sc = p.scena === 'acqua' ? A.scenaAcqua({ latoNm: L }) : A.scenaCristallo({ minerale: p.minerale, latoNm: L, ...(p.scena === 'bagnato' ? { acqua: { latoNm: L } } : {}) })
  const v = { pos: sc.atomi.pos, el: sc.atomi.elemento, rag: sc.atomi.raggio, leg: sc.legami ?? new Uint32Array(0), box: sc.scatola ?? [L, L, L] }
  CACHE.set(k, v); if (CACHE.size > 6) CACHE.delete(CACHE.keys().next().value as string)
  return v
}

export async function riprendiAtomi(W: number, H: number, p: PAtomi) {
  const S = await scena(p), N = S.pos.length / 3
  const out = newCanvas(W, H), g = out.getContext('2d')!
  const bg = hex(p.fondoColore), ink = hex(p.colore), acc = hex(p.accento)
  if (p.fondo) { g.fillStyle = p.fondoColore; g.fillRect(0, 0, W, H) }
  // il centro della scatola, la sua grandezza
  const c = [0, 0, 0], lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) { const v = S.pos[i * 3 + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v }
  for (let k = 0; k < 3; k++) c[k] = (lo[k] + hi[k]) / 2
  const Lm = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2], 1e-9)
  const M = Math.min(W, H), ya = p.rot, pi = (p.incl - 0.5) * 1.8, cy = Math.cos(ya), sy = Math.sin(ya), cp = Math.cos(pi), sp = Math.sin(pi)
  const dist = 0.9 + 3 * (1 - Math.min(1, p.prospettiva)), f0 = p.scala * M * dist * 0.95
  const X = new Float32Array(N), Y = new Float32Array(N), Z = new Float32Array(N), R = new Float32Array(N)
  for (let i = 0; i < N; i++) {
    let x = (S.pos[i * 3] - c[0]) / Lm, y = (S.pos[i * 3 + 1] - c[1]) / Lm, z = (S.pos[i * 3 + 2] - c[2]) / Lm
    const x1 = x * cy - z * sy, z1 = x * sy + z * cy; x = x1; z = z1
    const y1 = y * cp - z * sp, z2 = y * sp + z * cp; y = y1; z = z2
    const d = Math.max(0.05, dist + z), f = f0 / d
    X[i] = p.cx * W + x * f; Y[i] = p.cy * H + y * f; Z[i] = z; R[i] = Math.max(0.6, (S.rag[i] || 0.12) / Lm * f * (p.modo === 'bastoncini' ? 0.45 : p.modo === 'punti' ? 0.25 : 0.9))
  }
  const tinta = (i: number): RGB => {
    const e = S.el[i]
    if (p.colori === 'elementi') return CPK[e] ?? [200, 200, 200]
    if (p.colori === 'uno') return ink
    // il tono: gli atomi leggeri (idrogeno) prendono l'inchiostro, quelli pesanti l'accento, in mezzo una mescola
    return e <= 1 ? ink : e === 8 ? acc : mix(acc, ink, Math.min(1, e / 30))
  }
  // la nebbia: lontano si sfuma nel fondo
  const nebbia = (z: number) => Math.max(0, Math.min(0.92, (z + 0.5) * p.profondita))
  const ordine = Array.from({ length: N }, (_, i) => i).sort((a, b) => Z[b] - Z[a])
  if (p.modo !== 'sfere' && S.leg.length) {
    g.lineCap = 'round'
    const lw = Math.max(0.6, M * 0.0016 * p.scala * (p.modo === 'legami' ? 1.4 : 1))
    for (let k = 0; k < S.leg.length; k += 2) {
      const a = S.leg[k], b = S.leg[k + 1]; if (a >= N || b >= N) continue
      if (Math.hypot(X[a] - X[b], Y[a] - Y[b]) > M * 0.25) continue // i legami che attraversano la scatola periodica no
      const z = (Z[a] + Z[b]) / 2, t = nebbia(z)
      g.strokeStyle = css(mix(mix(tinta(a), tinta(b), 0.5), bg, t), 1 - t * 0.5); g.lineWidth = lw * (1.2 - z * 0.4)
      g.beginPath(); g.moveTo(X[a], Y[a]); g.lineTo(X[b], Y[b]); g.stroke()
    }
  }
  if (p.modo !== 'legami') for (const i of ordine) {
    const x = X[i], y = Y[i], r = R[i]; if (x < -r || y < -r || x > W + r || y > H + r) continue
    const col = mix(tinta(i), bg, nebbia(Z[i]))
    if (p.luce > 0.05 && r > 2.5) {
      const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r)
      gr.addColorStop(0, css(mix(col, [255, 255, 255], 0.55 * p.luce))); gr.addColorStop(0.7, css(col)); gr.addColorStop(1, css(mix(col, [0, 0, 0], 0.5 * p.luce)))
      g.fillStyle = gr
    } else g.fillStyle = css(col)
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
  }
  return { cv: out, n: N }
}

export function proponiAtomi(c: ToolCtx, s?: Sheet): PAtomi {
  const r = c.r, sc = (['acqua', 'cristallo', 'bagnato'] as ScenaAtomi[])[Math.floor(r() * 3)]
  return {
    scena: sc, minerale: MINERALI[Math.floor(r() * MINERALI.length)], lato: 2 + r() * 3,
    cx: 0.5, cy: 0.45, scala: 0.7 + r() * 0.8, rot: r() * Math.PI * 2, incl: 0.3 + r() * 0.4, prospettiva: r(),
    modo: (['sfere', 'bastoncini', 'legami', 'punti'] as ModoAtomi[])[Math.floor(r() * 4)], colori: (['elementi', 'tono', 'uno'] as const)[Math.floor(r() * 3)],
    profondita: 0.3 + r() * 0.6, luce: r(), fondo: !(s?.layers.length), colore: c.tone.ink, accento: c.tone.acc, fondoColore: c.tone.bg, alpha: 1, blend: 'source-over', seme: 0,
  }
}

export const atomiTool: Tool = {
  id: 'atomi', label: 'Atomi: l\'acqua, un cristallo, la faccia bagnata di un minerale', nature: 'struttura',
  pushes: { punti: 0.35, complessita: 0.3, ripetizione: 0.2 },
  available: () => typeof window !== 'undefined',
  propose: (s, c) => proponiAtomi(c, s) as unknown as Record<string, unknown>,
  apply: async (s: Sheet, q, c) => {
    const p = { ...proponiAtomi(c, s), ...(q as Partial<PAtomi>) } as PAtomi
    const { cv } = await riprendiAtomi(Math.round(s.W), Math.round(s.H), p)
    const lay = { ...fullLayer(s, `a${Date.now().toString(36)}`, 'atomi', cv, p.blend, p.alpha), genera: { tool: 'atomi', p: q as Record<string, unknown> } }
    const TXT = /testo|tipografia|etichette|firma|piastra/
    const i = s.layers.findIndex(l => TXT.test(l.kind))
    return { ...s, layers: i < 0 ? [...s.layers, lay] : [...s.layers.slice(0, i), lay, ...s.layers.slice(i)] }
  },
}
