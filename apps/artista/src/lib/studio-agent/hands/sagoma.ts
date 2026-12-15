// La sagoma di un elemento: quando un elemento passa dal foglio di chi l'ha fatto alla tavola di tutti, non deve portarsi
// dietro il suo foglio. Si tiene la figura (dove c'è inchiostro o colore diverso dalla carta), con il bordo morbido, e si
// lasciano a parte i trattamenti a tutta pagina (grana, shader, retino, duotono...): quelli non sono la figura, sono la
// pelle del foglio, e sulla tavola comune tornano come pelle di tutta la tavola, sopra a tutte le mani insieme.
import { newCanvas, type Layer, type Sheet } from './sheet'

/** i livelli che sono un trattamento della pagina intera, non una figura */
const PAGINA = /^(grana|shader|retino|duotono|sfasa|pattern|fondo|campo|materia|luce|vetro|stiro|dither|filtro|unito|carta|velatura)/
export const ePagina = (s: Sheet, l: Layer) => PAGINA.test(l.kind) && l.scale >= 0.98 * Math.max(s.W, s.H) / Math.min(s.W, s.H) - 0.02

const rgbDi = (css: string): [number, number, number] | null => {
  const c = newCanvas(1, 1), g = c.getContext('2d')!; g.fillStyle = '#000'; g.fillStyle = css; g.fillRect(0, 0, 1, 1)
  const d = g.getImageData(0, 0, 1, 1).data; return d[3] < 10 ? null : [d[0], d[1], d[2]]
}

/** toglie il fondo (il colore della carta e quello che domina il bordo), sfuma il contorno e ritaglia sulla figura.
 *  null se non resta niente */
export function scontorna(src: HTMLCanvasElement, carta: string, margine = 0.03): HTMLCanvasElement | null {
  const W = src.width, H = src.height, S = Math.max(1, Math.round(Math.max(W, H) / 400)) // si misura su una copia piccola
  const w = Math.max(1, Math.round(W / S)), h = Math.max(1, Math.round(H / S))
  const m = newCanvas(w, h), g = m.getContext('2d', { willReadFrequently: true })!; g.drawImage(src, 0, 0, w, h)
  const d = g.getImageData(0, 0, w, h), a = d.data
  // il colore del bordo: se il bordo è pieno (un foglio opaco), quello è il fondo da togliere
  let n = 0, br = 0, bg = 0, bb = 0, pieni = 0
  const bordo = (x: number, y: number) => { const i = (y * w + x) * 4; if (a[i + 3] > 200) { pieni++; br += a[i]; bg += a[i + 1]; bb += a[i + 2] } n++ }
  for (let x = 0; x < w; x++) { bordo(x, 0); bordo(x, h - 1) } for (let y = 0; y < h; y++) { bordo(0, y); bordo(w - 1, y) }
  const chiavi: [number, number, number][] = []; const cc = rgbDi(carta); if (cc) chiavi.push(cc)
  if (pieni > n * 0.6) chiavi.push([br / pieni, bg / pieni, bb / pieni])
  // l'opacità di ogni punto: quanto è lontano dai colori del fondo (una rampa, non un taglio netto)
  const al = new Float32Array(w * h)
  for (let i = 0; i < w * h; i++) {
    let dmin = 999; for (const k of chiavi) dmin = Math.min(dmin, Math.abs(a[i * 4] - k[0]) + Math.abs(a[i * 4 + 1] - k[1]) + Math.abs(a[i * 4 + 2] - k[2]))
    al[i] = (a[i * 4 + 3] / 255) * (chiavi.length ? Math.max(0, Math.min(1, (dmin - 24) / 60)) : 1)
  }
  // il riquadro della figura
  let x0 = w, y0 = h, x1 = -1, y1 = -1, tot = 0
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (al[y * w + x] > 0.15) { tot++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
  if (x1 < 0 || tot < w * h * 0.002) return null
  // la maschera, ingrandita alla misura vera e sfumata (il contorno respira)
  const mk = newCanvas(w, h), mg = mk.getContext('2d')!, md = mg.createImageData(w, h)
  for (let i = 0; i < w * h; i++) { md.data[i * 4 + 3] = Math.round(al[i] * 255) }
  mg.putImageData(md, 0, 0)
  const out = newCanvas(W, H), og = out.getContext('2d')!
  og.drawImage(src, 0, 0); og.globalCompositeOperation = 'destination-in'; og.filter = `blur(${Math.max(1, S)}px)`; og.drawImage(mk, 0, 0, W, H); og.filter = 'none'
  const mx = margine * w, X0 = Math.max(0, (x0 - mx) * S), Y0 = Math.max(0, (y0 - mx) * S), X1 = Math.min(W, (x1 + 1 + mx) * S), Y1 = Math.min(H, (y1 + 1 + mx) * S)
  if (X1 - X0 < 8 || Y1 - Y0 < 8) return null
  const r = newCanvas(X1 - X0, Y1 - Y0); r.getContext('2d')!.drawImage(out, X0, Y0, X1 - X0, Y1 - Y0, 0, 0, X1 - X0, Y1 - Y0); return r
}

/** un disegno che vale la pena portare su una tavola: scontornato dalla sua carta e con dentro qualcosa (segni, toni,
 *  parti). Una sagoma piatta di un colore solo (un ottagono, un quadrato pieno) o un foglio quasi vuoto non è un disegno:
 *  sulla tavola si legge come una forma messa lì per sbaglio. null se non passa */
export function disegnoUtile(src: HTMLCanvasElement, carta: string): HTMLCanvasElement | null {
  const c = scontorna(src, carta); if (!c) return null
  const S = 96, t = newCanvas(S, S), g = t.getContext('2d', { willReadFrequently: true })!; g.drawImage(c, 0, 0, S, S)
  const d = g.getImageData(0, 0, S, S).data
  let n = 0, m = 0, m2 = 0, bordi = 0
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4; if (d[i + 3] < 128) continue
    const l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255; n++; m += l; m2 += l * l
    if (x + 1 < S && d[i + 7] >= 128) bordi += Math.abs(l - (d[i + 4] * 0.3 + d[i + 5] * 0.59 + d[i + 6] * 0.11) / 255) }
  if (n < S * S * 0.03) return null
  const pieno = n / (S * S), sd = Math.sqrt(Math.max(0, m2 / n - (m / n) ** 2)), segno = bordi / n
  // piatta: piena, con un tono solo e senza segni dentro
  if (sd < 0.06 && segno < 0.02) return null
  if (pieno > 0.72 && sd < 0.1 && segno < 0.035) return null
  // un blocco: pieno fino ai bordi del suo riquadro (un quadrato, un ottagono di shader), anche se dentro ha una trama.
  // Un disegno ha aria dentro e attorno; un blocco sulla tavola si legge come un riquadro incollato
  if (pieno > 0.8) return null
  return c
}

/** la figura come finestra: dentro, la materia di un altro (un campo, un codice, una trama), tagliata sulla sua sagoma */
export function finestra(figura: HTMLCanvasElement, materia: HTMLCanvasElement): HTMLCanvasElement {
  const W = figura.width, H = figura.height, c = newCanvas(W, H), g = c.getContext('2d')!
  const k = Math.max(W / materia.width, H / materia.height); g.drawImage(materia, (W - materia.width * k) / 2, (H - materia.height * k) / 2, materia.width * k, materia.height * k)
  g.globalCompositeOperation = 'destination-in'; g.drawImage(figura, 0, 0); return c
}

/** un foglio incollato: un livello col bordo tutto pieno (opaco fino al limite del suo riquadro). Sulla tavola si vede come
 *  un rettangolo, qualunque cosa ci sia dentro */
const pieni = new WeakMap<HTMLCanvasElement, boolean>()
export function bordoPieno(cv: HTMLCanvasElement): boolean {
  const v = pieni.get(cv); if (v !== undefined) return v
  const w = 48, h = Math.max(8, Math.round(48 * cv.height / Math.max(1, cv.width))), m = newCanvas(w, h), g = m.getContext('2d', { willReadFrequently: true })!; g.drawImage(cv, 0, 0, w, h)
  const a = g.getImageData(0, 0, w, h).data; let n = 0, p = 0
  const t = (x: number, y: number) => { n++; if (a[(y * w + x) * 4 + 3] > 230) p++ }
  for (let x = 0; x < w; x++) { t(x, 0); t(x, h - 1) } for (let y = 0; y < h; y++) { t(0, y); t(w - 1, y) }
  const r = p > n * 0.85; pieni.set(cv, r); return r
}
