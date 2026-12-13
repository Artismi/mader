// I generatori procedurali che c'erano nel software ma non erano strumenti dello studio (li usavano solo l'atlante e gli
// episodi): ora ogni abitante li ha sul tavolo come gli altri.
//  - albero: la crescita per colonizzazione dello spazio (albero, radice, corallo, rizoma), che cresce davvero (fino);
//  - muffa: micelio, batteri, zonazione, l'alone del caffè; cresce nel tempo (il rigeneratore la fa crescere);
//  - tratteggio: un filtro che rilegge la tavola come un'incisione (ogni regione col suo segno: rado e parallelo,
//    fitto e disordinato, che curva con la forma) e la ridisegna a tratti sopra di sé.
import { fullLayer, flatten, newCanvas, withLayer, type Sheet } from './sheet'
import type { Tool } from './tools'
import { disegnaAlbero, NATURE } from './albero'
import { disegnaMuffa } from './muffa'
import { leggiTrame, tratteggia } from './trame'
import { TEXTURE_LIBRARY } from '@/components/studio/libraries/texture-library'

let n = 0
const lid = () => `g${Date.now().toString(36)}${(n++).toString(36)}`
const TXT = /testo|tipografia|etichette|firma|piastra/

const alberoTool: Tool = {
  id: 'albero', label: 'Albero che cresce', nature: 'segno', pushes: { complessita: 0.12, curve: 0.05, vuoto: -0.05 },
  available: () => true,
  propose: (_s, c) => ({ seme: Math.floor(c.r() * 1e9), natura: NATURE[Math.floor(c.r() * NATURE.length)], colore: c.r() < 0.75 ? c.tone.ink : c.tone.acc, x: 0.3 + c.r() * 0.4, y: 0.4 + c.r() * 0.3, scale: 0.45 + c.r() * 0.45, alpha: 0.75 + c.r() * 0.25 }),
  apply: async (s, p, c) => {
    const fino = c.tempo?.crescita ?? 1
    const cv = disegnaAlbero(Number(p.seme), String(p.colore), 900, p.natura as never, Math.max(0.02, fino))
    return withLayer(s, { id: lid(), kind: 'albero', canvas: cv, x: Number(p.x), y: Number(p.y), scale: Number(p.scale), rot: 0, alpha: Number(p.alpha), blend: 'source-over' })
  },
}

const muffaTool: Tool = {
  id: 'muffa', label: 'Muffa che si allarga', nature: 'materia', pushes: { complessita: 0.1, densita: 0.08 },
  available: () => true,
  propose: (_s, c) => ({ seme: Math.floor(c.r() * 1e9), colore: c.r() < 0.6 ? c.tone.ink : c.tone.acc, S: 560, x: 0.2 + c.r() * 0.6, y: 0.2 + c.r() * 0.6, scale: 0.3 + c.r() * 0.5, alpha: 0.6 + c.r() * 0.4, blend: c.r() < 0.5 ? 'multiply' : 'source-over' }),
  apply: async (s, p) => {
    const cv = disegnaMuffa(Number(p.seme), String(p.colore), Number(p.S) || 560, 1)
    // la ricetta che il rigeneratore sa far crescere (seme, colore, S)
    return withLayer(s, { id: lid(), kind: 'muffa', canvas: cv, x: Number(p.x), y: Number(p.y), scale: Number(p.scale), rot: 0, alpha: Number(p.alpha), blend: p.blend as GlobalCompositeOperation, genera: { tool: 'muffa', p: { seme: p.seme, colore: p.colore, S: Number(p.S) || 560 } } })
  },
}

const tratteggioTool: Tool = {
  id: 'tratteggio', label: 'Tratteggio da incisione', nature: 'trasformazione', pushes: { complessita: 0.08, contrasto: 0.05 },
  available: s => s.layers.filter(l => !TXT.test(l.kind)).length >= 2,
  propose: (_s, c) => ({ seme: Math.floor(c.r() * 1e9), colore: c.tone.ink, alpha: 0.5 + c.r() * 0.4, blend: c.r() < 0.6 ? 'multiply' : 'source-over' }),
  apply: async (s, p) => {
    const piatta = flatten({ ...s, layers: s.layers.filter(l => !TXT.test(l.kind)) }, 0.5)
    const T = leggiTrame(piatta, piatta.width, piatta.height, { lato: 420 })
    const cv = newCanvas(s.W, s.H), g = cv.getContext('2d')!, k = s.W / T.W
    let a = Number(p.seme) >>> 0; const r = () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296)
    for (const reg of T.regioni) tratteggia(g, T, reg.id, k, r, String(p.colore))
    return withLayer(s, fullLayer(s, lid(), 'tratteggio', cv, p.blend as GlobalCompositeOperation, Number(p.alpha)))
  },
}

// le texture della libreria del software (grana, fibra, carte, griglie, scanline, plastica, distorsioni…): una pelle che
// si posa su tutta la tavola o su un pezzo, col suo modo di fondersi
const TEXTURE = Object.values(TEXTURE_LIBRARY).flat()
const immagini = new Map<string, Promise<HTMLImageElement | null>>()
const carica = (u: string) => { let p = immagini.get(u); if (!p) { p = new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = u }); immagini.set(u, p) } return p }
const textureTool: Tool = {
  id: 'texture', label: 'Texture dalla libreria', nature: 'materia', pushes: { complessita: 0.06, densita: 0.05 },
  available: s => s.layers.length > 0 && TEXTURE.length > 0,
  propose: (_s, c) => { const t = TEXTURE[Math.floor(c.r() * TEXTURE.length)]
    return { nome: t.name, blend: t.type === 'overlay' ? (c.r() < 0.5 ? 'overlay' : 'soft-light') : c.r() < 0.6 ? 'multiply' : 'overlay', alpha: 0.25 + c.r() * 0.5, tutta: c.r() < 0.6, x: 0.2 + c.r() * 0.6, y: 0.2 + c.r() * 0.6, scale: 0.4 + c.r() * 0.5 } },
  apply: async (s, p) => {
    const t = TEXTURE.find(x => x.name === p.nome); if (!t) return s
    const im = await carica(t.url); if (!im) return s
    const cv = newCanvas(p.tutta ? s.W : 1024, p.tutta ? s.H : 1024), g = cv.getContext('2d')!, k = Math.max(cv.width / im.width, cv.height / im.height)
    g.drawImage(im, (cv.width - im.width * k) / 2, (cv.height - im.height * k) / 2, im.width * k, im.height * k)
    const blend = p.blend as GlobalCompositeOperation, alpha = Number(p.alpha)
    return withLayer(s, p.tutta ? fullLayer(s, lid(), 'texture', cv, blend, alpha) : { id: lid(), kind: 'texture', canvas: cv, x: Number(p.x), y: Number(p.y), scale: Number(p.scale), rot: 0, alpha, blend })
  },
}

export const GENERATORI: Tool[] = [alberoTool, muffaTool, tratteggioTool, textureTool]
