// Il codice vivo: chi lavora e sa scrivere codice fa crescere uno shader suo, dal meta-generatore (metashader.ts).
// Parte dagli alberi che ha già scritto (la sua mano li tiene), li muta e li incrocia per qualche generazione, spinto da
// quello che la tavola cerca; il migliore diventa un livello della tavola e un albero in più nella sua mano. Così ognuno
// ha i suoi generatori, che cambiano con lui; chi non ne ha mai scritti comincia da zero.
import type { Tool, Params } from './tools'
import { withLayer, fullLayer, newCanvas, type Blend } from './sheet'
import { evolvi, type Albero } from './metashader'
import { alLavoro } from '../mind/mani'

let n = 0
const lid = () => `cv${Date.now().toString(36)}${(n++).toString(36)}`
/** dove porta la tavola, in sorgenti del meta-generatore */
function spinteDa(t: Record<string, number>): Record<string, number> {
  const s: Record<string, number> = {}
  if ((t.complessita ?? 0) > 0.5) s.rumore = 1
  if ((t.diagonali ?? 0) > 0.4) s.onde = 1
  if ((t.terzi ?? 0) > 0.6 || (t.simmetria ?? 0) > 0.5) s.griglia = 0.8
  if ((t.punti ?? 0) > 0.3 || (t.densita ?? 0) > 0.5) s.celle = 0.8
  if ((t.contrasto ?? 0) > 0.7) s.retino = 0.6
  if ((t.vuoto ?? 0) > 0.5) s.anelli = 0.5
  return s
}
let cv: HTMLCanvasElement | null = null
/** rende il codice alla misura della tavola (con le uniform del meta-generatore) */
export function rendi(codice: string, w: number, h: number, t: number, seme: number): HTMLCanvasElement | null {
  cv ??= document.createElement('canvas'); cv.width = w; cv.height = h
  const g = cv.getContext('webgl', { preserveDrawingBuffer: true }); if (!g) return null
  const sh = (k: number, s: string) => { const x = g.createShader(k)!; g.shaderSource(x, s); g.compileShader(x); return g.getShaderParameter(x, g.COMPILE_STATUS) ? x : null }
  const vs = sh(g.VERTEX_SHADER, 'attribute vec2 q; void main(){ gl_Position = vec4(q,0.,1.); }'), fs = sh(g.FRAGMENT_SHADER, 'precision highp float; uniform float u_time; uniform vec2 u_resolution; uniform float u_seed;\n' + codice)
  if (!vs || !fs) return null
  const pr = g.createProgram()!; g.attachShader(pr, vs); g.attachShader(pr, fs); g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) return null
  g.useProgram(pr); const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), g.STATIC_DRAW)
  const l = g.getAttribLocation(pr, 'q'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0)
  g.uniform1f(g.getUniformLocation(pr, 'u_time'), t); g.uniform2f(g.getUniformLocation(pr, 'u_resolution'), w, h); g.uniform1f(g.getUniformLocation(pr, 'u_seed'), seme)
  g.viewport(0, 0, w, h); g.drawArrays(g.TRIANGLES, 0, 6)
  const out = newCanvas(w, h); out.getContext('2d')!.drawImage(cv, 0, 0)
  g.deleteProgram(pr); g.deleteShader(vs); g.deleteShader(fs); g.deleteBuffer(b)
  return out
}

export const codiceVivo: Tool = {
  id: 'codice', label: 'codice scritto da chi lavora', nature: 'materia',
  pushes: { complessita: 0.35, rumore: 0.1 },
  // lo usa chi ne sa (in officina si impara): chi non ne sa niente non ci pensa nemmeno
  available: () => { const a = alLavoro(); return !!a && (a.mano.sa.codice ?? 0) > 0.2 },
  propose: (_s, c) => ({ seme: c.r(), tempo: c.r() * 30, generazioni: 2 + Math.floor(c.r() * 3), blend: ['source-over', 'multiply', 'screen', 'overlay', 'soft-light'][Math.floor(c.r() * 5)], alpha: 0.45 + c.r() * 0.55 }),
  apply: async (s, p: Params, c) => {
    const a = alLavoro(); if (!a) return s
    const semi = ((a.mano.shader ?? []) as Albero[]).slice(-4)
    const e = evolvi(c.r, [c.tone.bg, c.tone.ink, c.tone.acc], { semi, spinte: spinteDa(c.intention.targets), pop: 8, generazioni: p.generazioni as number })
    const img = rendi(e.codice, Math.round(s.W / 2), Math.round(s.H / 2), p.tempo as number, (p.seme as number) * 10)
    if (!img) return s
    // l'albero scritto resta nella sua mano: la prossima volta riparte da qui
    a.mano.shader = [...((a.mano.shader ?? []) as Albero[]), e.albero].slice(-4)
    // e il codice va sul banco degli shader: da adesso lo può usare chiunque (con il nome di chi l'ha scritto)
    if (!c.shaders.some(x => x.code === e.codice)) { c.shaders.push({ id: `copibolo-${a.id}-${Math.floor(c.r() * 1e6)}`, url: `copibolo:${a.nome}`, license: 'Copibolo', code: e.codice, uses: 0, gain: 0 }); if (c.shaders.length > 40) c.shaders.splice(0, c.shaders.length - 40) }
    const big = newCanvas(s.W, s.H); big.getContext('2d')!.drawImage(img, 0, 0, s.W, s.H)
    return withLayer(s, fullLayer(s, lid(), 'codice', big, p.blend as Blend, p.alpha as number))
  },
}
