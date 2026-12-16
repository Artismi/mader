/**
 * Azioni dell'editor che servono ai menù, alla ricerca dei comandi e alla tastiera.
 * Lavorano sul canvas Fabric e lasciano un passo di cronologia con `object:modified`.
 */
import * as fabric from 'fabric'
import { boardOf } from '../arrange/artboards'
import { isLivello } from '../fx/livello'

type AnyObj = fabric.FabricObject & { isArtboard?: boolean; objId?: string }

/** gli oggetti scelti, senza tavole né livelli degli effetti */
export const scelti = (c: fabric.Canvas) =>
  c.getActiveObjects().filter(o => !(o as AnyObj).isArtboard && !isLivello(o)) as fabric.FabricObject[]

const segna = (c: fabric.Canvas, objs: fabric.FabricObject[]) => {
  c.requestRenderAll()
  objs.forEach(o => c.fire('object:modified', { target: o }))
}
const nuovoId = (o: fabric.FabricObject) => { (o as AnyObj).objId = Math.random().toString(36).slice(2, 11) }

/* ── appunti ── */
let appunti: fabric.FabricObject | null = null
export const haAppunti = () => !!appunti

export async function copia(c: fabric.Canvas) {
  const a = c.getActiveObject(); if (!a || (a as AnyObj).isArtboard) return false
  appunti = await a.clone(['objId', 'name', 'fx', 'adjust', 'look', 'fxRef'])
  return true
}
export async function taglia(c: fabric.Canvas) {
  if (!(await copia(c))) return
  elimina(c)
}
export async function incolla(c: fabric.Canvas) {
  if (!appunti) return
  const cl = await appunti.clone(['objId', 'name', 'fx', 'adjust', 'look', 'fxRef'])
  cl.set({ left: (cl.left || 0) + 20, top: (cl.top || 0) + 20, evented: true })
  if (cl instanceof fabric.ActiveSelection) {
    cl.canvas = c
    cl.forEachObject(o => { nuovoId(o); c.add(o) })
    cl.setCoords()
  } else { nuovoId(cl); c.add(cl) }
  c.setActiveObject(cl); c.requestRenderAll()
  appunti = cl
}
export async function duplica(c: fabric.Canvas) {
  const a = c.getActiveObject(); if (!a || (a as AnyObj).isArtboard) return
  const cl = await a.clone(['objId', 'name', 'fx', 'adjust', 'look', 'fxRef'])
  cl.set({ left: (a.left || 0) + 20, top: (a.top || 0) + 20 })
  c.discardActiveObject()
  if (cl instanceof fabric.ActiveSelection) {
    cl.canvas = c
    cl.forEachObject(o => { nuovoId(o); c.add(o) })
    cl.setCoords()
  } else { nuovoId(cl); c.add(cl) }
  c.setActiveObject(cl); c.requestRenderAll()
}
export function elimina(c: fabric.Canvas) {
  const objs = scelti(c); if (!objs.length) return
  c.discardActiveObject()
  objs.forEach(o => c.remove(o))
  c.requestRenderAll()
}

/* ── selezione ── */
export function selezionaTutto(c: fabric.Canvas) {
  const objs = c.getObjects().filter(o => o.selectable !== false && o.visible !== false && !(o as AnyObj).isArtboard && !isLivello(o) && !String(o.get('name') ?? '').startsWith('label_'))
  c.discardActiveObject()
  if (objs.length === 1) c.setActiveObject(objs[0])
  else if (objs.length > 1) c.setActiveObject(new fabric.ActiveSelection(objs, { canvas: c }))
  c.requestRenderAll()
}
export function deseleziona(c: fabric.Canvas) { c.discardActiveObject(); c.requestRenderAll() }

/* ── ordine (mai sotto la propria tavola: sparirebbe dietro il suo fondo) ── */
function minimo(c: fabric.Canvas, o: fabric.FabricObject) {
  const ab = boardOf(c, o)
  return ab ? c.getObjects().indexOf(ab) + 1 : 0
}
export function ordina(c: fabric.Canvas, dove: 'primo' | 'avanti' | 'indietro' | 'fondo') {
  const objs = scelti(c); if (!objs.length) return
  const lista = dove === 'primo' || dove === 'indietro' ? objs : [...objs].reverse()
  for (const o of lista) {
    const i = c.getObjects().indexOf(o), min = minimo(c, o)
    if (dove === 'primo') c.bringObjectToFront(o)
    if (dove === 'avanti') c.bringObjectForward(o)
    if (dove === 'indietro' && i > min) c.moveObjectTo(o, i - 1)
    if (dove === 'fondo') c.moveObjectTo(o, min)
  }
  segna(c, objs)
}

/* ── trasformazioni ── */
export function capovolgi(c: fabric.Canvas, asse: 'x' | 'y') {
  const a = c.getActiveObject(); if (!a || (a as AnyObj).isArtboard) return
  if (asse === 'x') a.set('flipX', !a.flipX); else a.set('flipY', !a.flipY)
  a.setCoords(); segna(c, [a])
}
export function ruota(c: fabric.Canvas, gradi: number) {
  const a = c.getActiveObject(); if (!a || (a as AnyObj).isArtboard) return
  a.rotate(((a.angle || 0) + gradi) % 360); a.setCoords(); segna(c, [a])
}
export const bloccato = (o?: fabric.FabricObject | null) => !!o && !!o.lockMovementX && !!o.lockMovementY
export function blocca(c: fabric.Canvas, si: boolean) {
  const objs = scelti(c); if (!objs.length) return
  objs.forEach(o => o.set({ lockMovementX: si, lockMovementY: si, lockScalingX: si, lockScalingY: si, lockRotation: si, hasControls: !si }))
  segna(c, objs)
}
export function nascondi(c: fabric.Canvas) {
  const objs = scelti(c); if (!objs.length) return
  c.discardActiveObject()
  objs.forEach(o => o.set('visible', false))
  segna(c, objs)
}
export function mostraTutto(c: fabric.Canvas) {
  const objs = c.getObjects().filter(o => o.visible === false && !isLivello(o))
  objs.forEach(o => o.set('visible', true))
  segna(c, objs)
}

/* ── vista ── */
export function zoomA(c: fabric.Canvas, z: number) {
  const centro = new fabric.Point(c.getWidth() / 2, c.getHeight() / 2)
  c.zoomToPoint(centro, Math.min(20, Math.max(0.05, z)))
  c.requestRenderAll()
  return c.getZoom()
}

/* ── importa un'immagine dal computer ── */
export function scegliFile(accetta: string): Promise<File | null> {
  return new Promise(res => {
    const i = document.createElement('input')
    i.type = 'file'; i.accept = accetta
    i.onchange = () => res(i.files?.[0] ?? null)
    i.click()
  })
}
export const leggiComeUrl = (f: File) => new Promise<string>((res, rej) => {
  const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(r.error); r.readAsDataURL(f)
})
