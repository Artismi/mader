/**
 * Comporre una scena con le immagini che si sono guardate: comprenderle (leggere.ts: soggetto, parti, colori, piani),
 * ritagliarne i soggetti, associarli (per significato, dalle cose che uno ha in testa; e per forma: due sagome che si
 * somigliano fanno rima, ed è la metafora visiva), accostarli, sovrapporli, modificarli (ricolorare nella propria tavolozza,
 * scalare, ruotare, specchiare, ripetere, sfumare con la distanza) e metterli nei piani di una scena con la sua inquadratura.
 * Ogni mossa resta scritta, e chi compone giudica il risultato (equilibrio, stacco del soggetto, punti forti).
 * Si usano solo immagini libere, con la loro attribuzione.
 */
import { newCanvas } from './sheet'
import type { Lettura } from './leggere'
import { fourier, ricampiona } from './epicicli'
import { genere } from '../voice/lingua'
const fatto = (cosa: string, m: string) => genere(cosa).g === 'f' ? m.replace(/o$/, 'a') : m

type Pt = [number, number]
export type Elemento = { id: string; cosa: string; img: HTMLCanvasElement; contorno: Pt[]; firma: number[]; colori: string[]; fonte: string }
export type Mossa = { testo: string }
export type Intento = { soggetto: string; attorno: string[]; tavolozza?: string[]; campo?: 'primo piano' | 'campo medio' | 'campo lungo'; umore?: number }

/** la firma di una sagoma: le grandezze dei suoi cerchi (non dipende da dove sta, quanto è grande e da dove si comincia) */
export function firma(contorno: Pt[]): number[] {
  const T = fourier(ricampiona(contorno, 128), 10).filter(t => t.k !== 0), r1 = T.find(t => Math.abs(t.k) === 1)?.r || 1
  return Array.from({ length: 20 }, (_, i) => { const k = i < 10 ? i + 1 : -(i - 9); return (T.find(t => t.k === k)?.r ?? 0) / r1 })
}
/** quanto due sagome fanno rima (0..1) */
export const rima = (a: Elemento, b: Elemento) => 1 / (1 + a.firma.reduce((s, v, i) => s + Math.abs(v - (b.firma[i] ?? 0)), 0) * 2)

/** il soggetto di un'immagine diventa un elemento: ritagliato col suo contorno, trasparente fuori */
export function elementoDa(img: CanvasImageSource, w: number, h: number, L: Lettura, cosa: string, fonte: string): Elemento | null {
  if (!L.ritaglio) return null
  const N = L.N, k = N / Math.max(w, h), { ox, oy } = L.quadro
  // il riquadro del soggetto nella griglia, poi nell'immagine vera (a piena risoluzione)
  let x0 = N, y0 = N, x1 = 0, y1 = 0; for (let i = 0; i < N * N; i++) if (L.ritaglio[i]) { const x = i % N, y = (i / N) | 0; if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y }
  const ix = (x0 - ox) / k, iy = (y0 - oy) / k, iw = (x1 - x0 + 1) / k, ih = (y1 - y0 + 1) / k, sc = Math.min(1, 900 / Math.max(iw, ih))
  const cw = Math.max(4, Math.round(iw * sc)), ch = Math.max(4, Math.round(ih * sc)), cut = newCanvas(cw, ch), g = cut.getContext('2d')!
  g.drawImage(img, ix, iy, iw, ih, 0, 0, cw, ch)
  // la maschera, ingrandita e ammorbidita sul bordo
  const m = newCanvas(N, N), mg = m.getContext('2d')!, id = mg.createImageData(N, N); for (let i = 0; i < N * N; i++) id.data[i * 4 + 3] = L.ritaglio[i] ? 255 : 0; mg.putImageData(id, 0, 0)
  g.globalCompositeOperation = 'destination-in'; g.imageSmoothingQuality = 'high'; g.filter = `blur(${Math.max(1, cw / (x1 - x0 + 1) * 0.6)}px)`; g.drawImage(m, x0, y0, x1 - x0 + 1, y1 - y0 + 1, 0, 0, cw, ch); g.filter = 'none'; g.globalCompositeOperation = 'source-over'
  const C = L.cose[0], contorno = (C?.contorno ?? []).map(([x, y]) => [(x * N - x0) / (x1 - x0 + 1), (y * N - y0) / (y1 - y0 + 1)] as Pt)
  const colori = (C?.parti ?? []).slice(0, 3).map(z => L.zone[z].colore)
  return { id: `${fonte}:${cosa}`, cosa, img: cut, contorno, firma: contorno.length > 10 ? firma(contorno) : [], colori, fonte }
}

/** ricolorare un elemento nella propria tavolozza: la luce resta, le tinte diventano quelle scelte */
function ricolora(e: HTMLCanvasElement, tav: string[]): HTMLCanvasElement {
  const out = newCanvas(e.width, e.height), g = out.getContext('2d', { willReadFrequently: true })!; g.drawImage(e, 0, 0)
  const d = g.getImageData(0, 0, out.width, out.height), hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
  const T = tav.map(hex).sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]))
  for (let i = 0; i < d.data.length; i += 4) { if (!d.data[i + 3]) continue; const l = (d.data[i] * 0.3 + d.data[i + 1] * 0.59 + d.data[i + 2] * 0.11) / 255, p = l * (T.length - 1), a = Math.floor(p), f = p - a, c0 = T[a], c1 = T[Math.min(T.length - 1, a + 1)]
    for (let q = 0; q < 3; q++) d.data[i + q] = c0[q] + (c1[q] - c0[q]) * f }
  g.putImageData(d, 0, 0); return out
}
/** la lontananza: più piccolo, più chiaro, meno contrasto (la prospettiva aerea) */
function lontano(e: HTMLCanvasElement, quanto: number, aria: string): HTMLCanvasElement {
  const out = newCanvas(e.width, e.height), g = out.getContext('2d')!; g.drawImage(e, 0, 0)
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = quanto * 0.55; g.fillStyle = aria; g.fillRect(0, 0, out.width, out.height); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'
  return out
}

/** comporre: lo sfondo (uno shader, o un campo), i piani, il soggetto su un punto forte; mosse scelte dal gusto */
export function componi(I: Intento, el: Elemento[], r: () => number, o: { fondo?: HTMLCanvasElement; S?: number; gusto?: Record<string, number> } = {}): { cv: HTMLCanvasElement; mosse: string[]; voto: number } {
  const S = o.S ?? 640, cv = newCanvas(S, S), g = cv.getContext('2d')!, mosse: string[] = [], gu = o.gusto ?? {}
  const tav = I.tavolozza ?? ['#141414', '#e3361b', '#ebe6dc'], aria = tav[tav.length - 1]
  const vuole = (m: string, base: number) => r() < base * (gu[m] ?? 1)
  // lo sfondo
  g.fillStyle = aria; g.fillRect(0, 0, S, S)
  if (o.fondo) { g.globalAlpha = 0.85; g.drawImage(o.fondo, 0, 0, S, S); g.globalAlpha = 1; mosse.push('uno sfondo di codice') }
  const sog = el.find(e => e.cosa === I.soggetto) ?? el[0]; if (!sog) return { cv, mosse, voto: 0 }
  const altri = el.filter(e => e !== sog)
  // l'orizzonte e i piani: il lontano in alto, piccolo e chiaro; il vicino in basso, grande
  const oriz = 0.45 + (r() - 0.5) * 0.25
  if (vuole('orizzonte', 0.5)) { g.fillStyle = tav[1] + '22'; g.fillRect(0, oriz * S, S, S * (1 - oriz)); mosse.push(`un orizzonte a ${Math.round(oriz * 100)}% dell'altezza`) }
  // gli abbinamenti: il compagno che fa più rima col soggetto (la metafora), e gli altri come associazioni
  const rime = altri.map(e => ({ e, v: sog.firma.length && e.firma.length ? rima(sog, e) : 0 })).sort((a, b) => b.v - a.v)
  const piazza = (e: Elemento, cx: number, cy: number, h: number, quanto: number, mod: string[]) => {
    let img = e.img
    if (mod.includes('ricolora')) img = ricolora(img, tav)
    if (quanto > 0) img = lontano(img, quanto, aria)
    const w = h * img.width / img.height, sp = mod.includes('specchia'), rot = mod.includes('ruota') ? (r() - 0.5) * 0.5 : 0
    g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(sp ? -1 : 1, 1)
    if (mod.includes('sovrapponi')) g.globalCompositeOperation = ['multiply', 'screen', 'overlay', 'difference'][Math.floor(r() * 4)] as GlobalCompositeOperation
    g.drawImage(img, -w / 2, -h / 2, w, h); g.restore()
  }
  // il piano lontano: un elemento (meglio quello che fa rima) ingrandito come un paesaggio, chiaro
  if (rime.length && vuole('rima', 0.7)) { const { e, v } = rime[0], mod = vuole('ricolora', 0.6) ? ['ricolora'] : []
    piazza(e, S * (0.3 + r() * 0.4), oriz * S - S * 0.05, S * 0.75, 0.55, mod)
    mosse.push(`${e.cosa} ${fatto(e.cosa, 'ingrandito')} sullo sfondo, lontano${v > 0.55 ? `: la sua sagoma fa rima con ${sog.cosa}` : ''}${mod.length ? `, ${fatto(e.cosa, 'ricolorato')} nella mia tavolozza` : ''}`) }
  // il piano medio: gli altri accostati o ripetuti
  for (const { e } of rime.slice(1, 3)) { const rip = vuole('ripeti', 0.3) ? 3 : 1, h = S * (0.22 + r() * 0.12), mod = [vuole('specchia', 0.3) ? 'specchia' : '', vuole('sovrapponi', 0.35) ? 'sovrapponi' : '', vuole('ricolora', 0.4) ? 'ricolora' : ''].filter(Boolean)
    const x0r = 0.15 + r() * 0.4; for (let k = 0; k < rip; k++) piazza(e, S * (rip > 1 ? x0r + k * 0.18 : 0.15 + r() * 0.7), S * (oriz + 0.08 + r() * 0.12), h * (1 - k * 0.15), 0.25, mod)
    mosse.push(`${e.cosa} ${rip > 1 ? `${fatto(e.cosa, 'ripetuto')} ${rip} volte` : fatto(e.cosa, 'accostato')} nel piano medio${mod.length ? ` (${mod.map(x => fatto(e.cosa, x === 'sovrapponi' ? 'sovrapposto' : x === 'specchia' ? 'specchiato' : 'ricolorato')).join(', ')})` : ''}`) }
  // il soggetto: su un punto forte, grande quanto il campo che vuole
  const campo = I.campo ?? (['primo piano', 'campo medio', 'campo lungo'] as const)[Math.floor(r() * 3)]
  const h = S * (campo === 'primo piano' ? 0.8 : campo === 'campo medio' ? 0.5 : 0.28), terzo = [1 / 3, 2 / 3][Math.floor(r() * 2)]
  const modS = [vuole('ricolora', 0.25) ? 'ricolora' : '', vuole('specchia', 0.2) ? 'specchia' : ''].filter(Boolean)
  piazza(sog, S * (campo === 'primo piano' ? 0.5 : terzo), S * Math.min(0.78, oriz + 0.15 + (campo === 'campo lungo' ? 0.1 : 0)), h, 0, modS)
  mosse.push(`${sog.cosa} in ${campo}${campo !== 'primo piano' ? `, sul terzo ${terzo < 0.5 ? 'di sinistra' : 'di destra'}` : ', al centro'}${modS.length ? ` (${modS.map(x => fatto(sog.cosa, x === 'ricolora' ? 'ricolorato' : 'specchiato')).join(', ')})` : ''}`)
  // il giudizio: equilibrio delle masse, stacco del soggetto dallo sfondo
  const d = g.getImageData(0, 0, S, S).data; let mx = 0, my = 0, mt = 0
  for (let y = 0; y < S; y += 4) for (let x = 0; x < S; x += 4) { const i = (y * S + x) * 4, m = 1 - (d[i] + d[i + 1] + d[i + 2]) / 765; mx += x * m; my += y * m; mt += m }
  const equilibrio = 1 - Math.hypot(mx / mt / S - 0.5, my / mt / S - 0.55) * 2
  return { cv, mosse, voto: +Math.max(0, equilibrio).toFixed(3) }
}
