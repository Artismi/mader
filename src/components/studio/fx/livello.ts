/**
 * Livello effetti della tavola (come un livello di regolazione di Photoshop).
 *
 * È un'immagine grande quanto la tavola che mostra, ricopiato dal vivo, tutto quello
 * che sta SOTTO di lei nella tavola; filtri, regolazioni ed effetti si mettono su questa
 * immagine con il motore fx di sempre. Quello che sta sopra il livello resta pulito.
 *
 * - si rifà da solo a ogni modifica della tavola (con un piccolo ritardo);
 * - mentre si trascina o si scrive si nasconde, così si vede il disegno vero che si muove;
 * - non si seleziona col mouse (i clic passano agli oggetti sotto): si regola dal pannello Effetti;
 * - nel progetto salvato non porta con sé l'immagine (si rifà all'apertura), solo i suoi effetti.
 */
import * as fabric from 'fabric'
import { childrenOf } from '../arrange/artboards'
import { applyFx } from './engine'

export const NOME_LIVELLO = 'Effetti della tavola'
type AnyObj = fabric.FabricObject & { isArtboard?: boolean; isFxLayer?: boolean; fxBoard?: string; _fxSospeso?: boolean; fxNascosto?: boolean }
const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='

export const isLivello = (o?: fabric.FabricObject | null): o is fabric.FabricImage => !!o && !!(o as AnyObj).isFxLayer
const nomeTavola = (ab: fabric.FabricObject) => String(ab.get('name') ?? '')
const tavolaDi = (c: fabric.Canvas, l: fabric.FabricObject) =>
  c.getObjects().find(o => (o as AnyObj).isArtboard && nomeTavola(o) === (l as AnyObj).fxBoard)

export function livelloDi(c: fabric.Canvas, ab: fabric.FabricObject): fabric.FabricImage | undefined {
  const n = nomeTavola(ab)
  return c.getObjects().find(o => isLivello(o) && (o as AnyObj).fxBoard === n) as fabric.FabricImage | undefined
}

/** l'immagine di quello che sta sotto il livello, nella tavola, a misura vera (×q) */
function fotografa(c: fabric.Canvas, ab: fabric.FabricObject, l: fabric.FabricObject, q: number) {
  const objs = c.getObjects(), sotto = objs.indexOf(l)
  const figli = new Set(childrenOf(c, ab))
  const b = ab.getBoundingRect()
  const vp = c.viewportTransform, z = c.getZoom()
  const salva = { shadow: ab.shadow, strokeWidth: ab.strokeWidth }
  ab.set({ shadow: null, strokeWidth: 0 })
  try {
    // toCanvasElement lavora in coordinate di schermo: si riporta la tavola a misura vera senza toccare la vista
    return c.toCanvasElement(q / z, {
      left: vp[4] + b.left * z, top: vp[5] + b.top * z, width: b.width * z, height: b.height * z,
      filter: (obj) => {
        const o = obj as unknown as fabric.FabricObject, x = o as AnyObj
        if (o === ab) return true
        if (!figli.has(o) || x.isFxLayer && o === l) return false
        if (o.excludeFromExport || String(o.get('name') ?? '').startsWith('label_')) return false
        return objs.indexOf(o) < sotto && o.visible !== false
      },
    })
  } finally { ab.set(salva) }
}

/** rifà l'immagine del livello e lo rimette sulla tavola (anche se la tavola è stata spostata o ridimensionata) */
export function aggiornaLivello(c: fabric.Canvas, l: fabric.FabricImage) {
  const ab = tavolaDi(c, l)
  if (!ab) { c.remove(l); return }
  const b = ab.getBoundingRect()
  const q = Math.min(2, 4096 / Math.max(b.width, b.height, 1))
  const el = fotografa(c, ab, l, q)
  l.setElement(el)
  l.set({ left: b.left, top: b.top, originX: 'left', originY: 'top', angle: 0, scaleX: b.width / el.width, scaleY: b.height / el.height, flipX: false, flipY: false, skewX: 0, skewY: 0 })
  l.setCoords()
  applyFx(l)
  c.requestRenderAll()
}

/** caratteristiche fisse del livello (anche dopo un caricamento) */
function prepara(l: fabric.FabricImage) {
  l.set({ selectable: false, evented: false, hasControls: false, lockMovementX: true, lockMovementY: true, objectCaching: true, name: NOME_LIVELLO })
  // nel salvataggio l'immagine non serve: si rifà dalla tavola
  const proto = fabric.FabricImage.prototype.toObject
  ;(l as unknown as { toObject: (p?: string[]) => unknown }).toObject = function (this: fabric.FabricImage, props?: string[]) {
    const o = (proto as unknown as (p?: string[]) => Record<string, unknown>).call(this, props)
    o.src = PIXEL
    return o as never
  }
}

/** mette il livello sopra tutto il contenuto della tavola */
export function creaLivello(c: fabric.Canvas, ab: fabric.FabricObject): fabric.FabricImage {
  const esiste = livelloDi(c, ab); if (esiste) return esiste
  const l = new fabric.FabricImage(document.createElement('canvas'))
  ;(l as AnyObj).isFxLayer = true
  ;(l as AnyObj).fxBoard = nomeTavola(ab)
  prepara(l)
  const objs = c.getObjects()
  const figli = childrenOf(c, ab)
  const sopra = Math.max(objs.indexOf(ab), ...figli.map(o => objs.indexOf(o)))
  c.insertAt(sopra + 1, l)
  aggiornaLivello(c, l)
  return l
}

/** nasconde o rimostra gli effetti della tavola (resta salvato nel progetto) */
export function mostraLivello(c: fabric.Canvas, l: fabric.FabricObject, si: boolean) {
  ;(l as AnyObj).fxNascosto = !si
  l.visible = si
  c.requestRenderAll()
  c.fire('object:modified', { target: l })
}

export function togliLivello(c: fabric.Canvas, l: fabric.FabricObject) {
  c.remove(l); c.requestRenderAll()
  c.fire('object:modified', { target: l })
}

/** collega il canvas: i livelli si rifanno quando la tavola cambia */
export function installLivelli(c: fabric.Canvas) {
  let t: ReturnType<typeof setTimeout> | null = null
  const tutti = () => c.getObjects().filter(isLivello) as fabric.FabricImage[]
  const rifai = (ms = 220) => {
    if (t) clearTimeout(t)
    t = setTimeout(() => {
      t = null
      for (const l of tutti()) { (l as AnyObj)._fxSospeso = false; l.visible = !(l as AnyObj).fxNascosto; aggiornaLivello(c, l) }
    }, ms)
  }
  const cambia = (e: { target?: fabric.FabricObject }) => {
    if (isLivello(e.target)) return
    if (tutti().length) rifai()
  }
  const aggiunto = (e: { target?: fabric.FabricObject }) => {
    if (isLivello(e.target)) { prepara(e.target); rifai(60); return }
    cambia(e)
  }
  // mentre si lavora sotto il livello si vede il disegno vero
  const sospendi = (e: { target?: fabric.FabricObject }) => {
    if (!e.target || isLivello(e.target)) return
    for (const l of tutti()) if (l.visible) { (l as AnyObj)._fxSospeso = true; l.visible = false }
  }
  const ev: [string, (e: never) => void][] = [
    ['object:added', aggiunto], ['object:removed', cambia], ['object:modified', cambia], ['path:created', cambia],
    ['text:changed', sospendi], ['text:editing:exited', cambia],
    ['object:moving', sospendi], ['object:scaling', sospendi], ['object:rotating', sospendi],
  ]
  for (const [n, f] of ev) (c.on as unknown as (n: string, f: unknown) => void).call(c, n, f)
  // l'apertura di un progetto: ogni livello si rifà quando tutto è caricato
  rifai(300)
  return () => { for (const [n, f] of ev) (c.off as unknown as (n: string, f: unknown) => void).call(c, n, f); if (t) clearTimeout(t) }
}
