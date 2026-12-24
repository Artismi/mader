// La pianta della tavola: prima di finirla, chi la fa ne disegna l'intero. Prende i materiali che la giornata ha messo sul
// foglio (il campo, la trama, le figure dell'opera, dell'atelier, degli altri) e prova più piante: un monumento tagliato al
// vivo, una figura piccola in un grande vuoto, la pagina divisa in due campi, la parola enorme che fa da immagine, una
// costellazione, una griglia ossessiva, una diagonale, due figure sovrapposte. Ogni pianta è una tavola vera (miniatura);
// l'occhio vero (eyes/occhioVero) la confronta con le tavole del 25 novembre – 10 dicembre e sceglie. Il titolo nasce
// dentro la pianta: grande quando la pianta lo vuole grande, sopra la figura o dietro, tagliato al bordo se serve.
// Niente qui è a coordinate fisse: ogni schema ha le sue regole e le sue rotture, e chi la fa ci mette le sue ossessioni.
import { titoloDAutore } from '../mind/titolista'
import type { Layer, Sheet } from './sheet'
import { flatten, newCanvas } from './sheet'
import { righe } from './tipo'
import { stampa, stampaPer, type Stampa } from './stampa'
import { carattereDi } from './stile'
import { scontorna, ePagina } from './sagoma'
import { FACES, loadLabFonts, type FaceId } from '@/components/studio/genera/fonts'
import type { Face } from '@/components/studio/genera/raster'
import { ratio } from '../eyes/judgement'
import { misuraCanvas, giudica, perche as percheOcchio, corpus, type Corpus } from '../eyes/occhioVero'
import type { Rnd } from '../core/rng'

export type Schema = 'monumento' | 'vuoto' | 'diviso' | 'parola' | 'costellazione' | 'griglia' | 'diagonale' | 'sovrapposti'
export const SCHEMI: Schema[] = ['monumento', 'vuoto', 'diviso', 'parola', 'costellazione', 'griglia', 'diagonale', 'sovrapposti']

/** le ossessioni di chi fa la tavola: ritornano, e lo fanno riconoscere */
export interface Ossessione { schema: Schema; taglio: 'vivo' | 'dentro'; tic: 'maiuscolo' | 'evidenzia' | 'piccolo' | 'enorme'; eco: boolean }

interface Testi { titolo: string; corpo?: string; fonte?: string; numero?: string }
interface StileT { face: FaceId; lettura: FaceId; colori: string[]; bg: string; maiuscolo?: boolean; barra?: boolean; espressivo?: boolean; scala?: number }
interface Tono { bg: string; ink: string; acc: string; dark: boolean }
interface Fig { l: Layer; cv: HTMLCanvasElement; vivo: number; peso: number }
interface Rett { x0: number; y0: number; x1: number; y1: number }

let nid = 0
const pid = () => `p${Date.now().toString(36)}${(nid++).toString(36)}`
const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const TXT = (l: Layer) => !!l.meta?.text || /testo|tipografia|etichette|firma|piastra|fascia/.test(l.kind)
const PELLE = /grana|retino|dither|materia|texture|velatura|carta/

/** il lay del linguaggio porta verso certi schemi; gli altri restano possibili (la rottura) */
const AFFINI: Record<string, Partial<Record<Schema, number>>> = {
  griglia: { griglia: 3, costellazione: 1.5, vuoto: 1 }, coppia: { diviso: 2.5, sovrapposti: 1.5, vuoto: 1 }, vuoto: { vuoto: 3, monumento: 1.2, parola: 1 },
  diviso: { diviso: 3, diagonale: 1.5 }, zoom: { monumento: 3, parola: 1.5 }, sovrapposti: { sovrapposti: 3, costellazione: 1.2, monumento: 1 },
  orbita: { costellazione: 2.5, monumento: 1.5 }, solo: { vuoto: 2.5, parola: 2, monumento: 1 },
}
const PER_LINGUAGGIO: Record<string, Partial<Record<Schema, number>>> = {
  costruttivista: { diagonale: 2.5, parola: 1.5, diviso: 1 }, concettuale: { parola: 3, vuoto: 1.5 }, minimo: { vuoto: 3 }, ornamento: { griglia: 2.5, costellazione: 1 },
  datapoesia: { griglia: 2 }, collage: { sovrapposti: 2, costellazione: 1.5 }, glitch: { sovrapposti: 1.5, monumento: 1 }, acido: { monumento: 2, costellazione: 1 },
  brutalista: { diviso: 2, parola: 1.5 }, svizzero: { vuoto: 1.5, diviso: 1.5, griglia: 1 }, riso: { monumento: 1.5, sovrapposti: 1.5 }, organico: { monumento: 1.5, costellazione: 1.5 },
}

/** le ossessioni nascono dal gusto (e da chi è): stabili, ma ognuno le sue */
export function ossessioneDi(id: string, gusto: Record<string, number>): Ossessione {
  let h = 2166136261; for (const c of id) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0 }
  const g = (k: string) => gusto[k] ?? 0.5
  const pesi: [Schema, number][] = [['vuoto', 1 - g('densita')], ['griglia', g('simmetria')], ['costellazione', g('densita')], ['monumento', g('contrasto')], ['parola', g('contrasto') * 0.8], ['diviso', 1 - g('rumore')], ['diagonale', g('rumore') * 0.7], ['sovrapposti', g('rumore')]]
  pesi.sort((a, b) => b[1] - a[1])
  return { schema: pesi[h % 3][0], taglio: (h >> 3) % 3 === 0 ? 'dentro' : 'vivo', tic: (['maiuscolo', 'evidenzia', 'piccolo', 'enorme'] as const)[(h >> 5) % 4], eco: ((h >> 7) & 1) === 1 }
}

/** una figura senza il suo riquadro: se il bordo è un colore solo (il fondo dell'immagine), si scontorna su quel colore */
export function stacca(cv: HTMLCanvasElement, carta: string): HTMLCanvasElement {
  const w = Math.min(64, cv.width), h = Math.min(64, cv.height), t = newCanvas(w, h), g = t.getContext('2d', { willReadFrequently: true })!; g.drawImage(cv, 0, 0, w, h)
  const d = g.getImageData(0, 0, w, h).data, px: number[][] = []
  for (let x = 0; x < w; x++) for (const y of [0, h - 1]) { const i = (y * w + x) * 4; px.push([d[i], d[i + 1], d[i + 2], d[i + 3]]) }
  for (let y = 0; y < h; y++) for (const x of [0, w - 1]) { const i = (y * w + x) * 4; px.push([d[i], d[i + 1], d[i + 2], d[i + 3]]) }
  const opachi = px.filter(p => p[3] > 120)
  if (opachi.length < px.length * 0.5) { // il bordo è già trasparente: si taglia solo al segno
    return scontorna(cv, 'rgba(0,0,0,0)') ?? cv }
  // il colore del bordo, e quanto è uniforme
  const m = [0, 1, 2].map(k => opachi.reduce((a, p) => a + p[k], 0) / opachi.length)
  const sd = Math.sqrt(opachi.reduce((a, p) => a + (p[0] - m[0]) ** 2 + (p[1] - m[1]) ** 2 + (p[2] - m[2]) ** 2, 0) / opachi.length)
  if (sd > 60) return cv // il bordo è un'immagine (una foto, una trama): resta un riquadro, la pianta lo tratterà da riquadro
  const hex = '#' + m.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')
  return scontorna(cv, hex) ?? scontorna(cv, carta) ?? cv
}

/** quanto è viva una figura: toni e segni dentro (una sagoma piatta vale poco) */
function vivezza(cv: HTMLCanvasElement): number {
  const S = 48, t = newCanvas(S, S), g = t.getContext('2d', { willReadFrequently: true })!; g.drawImage(cv, 0, 0, S, S)
  const d = g.getImageData(0, 0, S, S).data; let n = 0, m = 0, m2 = 0, e = 0
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4; if (d[i + 3] < 100) continue
    const l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255; n++; m += l; m2 += l * l
    if (x + 1 < S && d[i + 7] >= 100) e += Math.abs(l - (d[i + 4] * 0.3 + d[i + 5] * 0.59 + d[i + 6] * 0.11) / 255) }
  if (n < 30) return 0
  const sd = Math.sqrt(Math.max(0, m2 / n - (m / n) ** 2))
  return cl(sd * 2 + (e / n) * 6, 0, 1) * Math.min(1, n / (S * S * 0.15))
}

/** un'immagine dentro una sagoma organica (un'ellisse che respira, non un cerchio da compasso né un rettangolo) */
function inSagoma(src: HTMLCanvasElement, r: Rnd): HTMLCanvasElement {
  const W = src.width, H = src.height, c = newCanvas(W, H), g = c.getContext('2d')!
  g.drawImage(src, 0, 0)
  const m = newCanvas(W, H), gm = m.getContext('2d')!; gm.beginPath()
  const fasi = [r(), r(), r()].map(v => v * Math.PI * 2), k = [3, 5, 9].map(n => n + Math.floor(r() * 2))
  for (let a = 0; a <= 96; a++) { const t = (a / 96) * Math.PI * 2, rr = 0.46 * (1 + 0.09 * Math.sin(k[0] * t + fasi[0]) + 0.05 * Math.sin(k[1] * t + fasi[1]) + 0.025 * Math.sin(k[2] * t + fasi[2])); const px = W / 2 + Math.cos(t) * rr * W, py = H / 2 + Math.sin(t) * rr * H; a ? gm.lineTo(px, py) : gm.moveTo(px, py) }
  gm.closePath(); gm.fill()
  g.globalCompositeOperation = 'destination-in'; g.filter = `blur(${Math.max(0.6, Math.min(W, H) / 500)}px)`; g.drawImage(m, 0, 0); g.filter = 'none'
  return c
}

/** un dettaglio di una trama a tutta pagina: un taglio stretto, con un bordo organico (il generatore come materia) */
function dettaglio(cv: HTMLCanvasElement, r: Rnd): HTMLCanvasElement {
  const k = 0.3 + r() * 0.25, w = Math.round(cv.width * k), h = Math.round(cv.height * k), x = Math.round(r() * (cv.width - w)), y = Math.round(r() * (cv.height - h))
  const S = Math.min(w, h), c = newCanvas(S, S); c.getContext('2d')!.drawImage(cv, x, y, S, S, 0, 0, S, S)
  return inSagoma(c, r)
}

/** il bordo pieno: il riquadro si vede ancora (dopo averlo staccato) */
function riquadroPieno(cv: HTMLCanvasElement): boolean {
  const w = 40, h = Math.max(8, Math.round(40 * cv.height / Math.max(1, cv.width))), m = newCanvas(w, h), g = m.getContext('2d', { willReadFrequently: true })!; g.drawImage(cv, 0, 0, w, h)
  const a = g.getImageData(0, 0, w, h).data; let n = 0, p = 0
  const t = (x: number, y: number) => { n++; if (a[(y * w + x) * 4 + 3] > 110) p++ }
  for (let x = 0; x < w; x++) { t(x, 0); t(x, 1); t(x, h - 1); t(x, h - 2) } for (let y = 0; y < h; y++) { t(0, y); t(1, y); t(w - 1, y); t(w - 2, y) }
  if (p > n * 0.5) return true
  // un riquadro dai bordi morbidi: quasi tutto pieno dentro (una trama, uno shader col suo fondo)
  let piene = 0; for (let i = 3; i < a.length; i += 4) if (a[i] > 100) piene++
  return piene > w * h * 0.82
}

/** il riquadro chiuso dentro il foglio: una macchia rettangolare piena su carta trasparente (un disegno a campitura, una texture).
 *  Restituisce il riquadro ritagliato, o null se la figura ha già un contorno suo */
function riquadroDentro(cv: HTMLCanvasElement): HTMLCanvasElement | null {
  const w = 60, h = Math.max(8, Math.round(60 * cv.height / Math.max(1, cv.width))), m = newCanvas(w, h), g = m.getContext('2d', { willReadFrequently: true })!; g.drawImage(cv, 0, 0, w, h)
  const a = g.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[(y * w + x) * 4 + 3] > 100) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
  if (x1 < 0) return null
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1; if (bw * bh < w * h * 0.06 || bw < 6 || bh < 6) return null
  let p = 0; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (a[(y * w + x) * 4 + 3] > 100) p++
  // i quattro lati del riquadro: pieni quasi tutti
  let lati = 0, nl = 0; const t = (x: number, y: number) => { nl++; if (a[(y * w + x) * 4 + 3] > 100) lati++ }
  for (let x = x0; x <= x1; x++) { t(x, y0); t(x, y1) } for (let y = y0; y <= y1; y++) { t(x0, y); t(x1, y) }
  // la densità sulle strisce dei quattro lati, contro quella di dentro: una sagoma tocca il suo ingombro solo in punta,
  // una texture quadrata (anche bucata) ci arriva piena su tutti e quattro
  const den = (xa: number, xb: number, ya: number, yb: number) => { let k = 0, q = 0; for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) { q++; if (a[(y * w + x) * 4 + 3] > 60) k++ } return k / Math.max(1, q) }
  const dentro = p / (bw * bh), sw = Math.max(1, Math.round(Math.min(bw, bh) * 0.06))
  const strisce = [den(x0, x1, y0, y0 + sw), den(x0, x1, y1 - sw, y1), den(x0, x0 + sw, y0, y1), den(x1 - sw, x1, y0, y1)]
  const texture = dentro > 0.22 && Math.min(...strisce) > Math.max(0.2, dentro * 0.6)
  if (!texture && (p < bw * bh * 0.6 || lati < nl * 0.55)) return null
  const sx = cv.width / w, sy = cv.height / h, c = newCanvas(Math.round(bw * sx), Math.round(bh * sy))
  c.getContext('2d')!.drawImage(cv, x0 * sx, y0 * sy, bw * sx, bh * sy, 0, 0, c.width, c.height)
  return c
}

/** quanto una figura è nitida: l'energia dei dettagli fini (lo scarto da una sua copia sfocata) sui punti d'inchiostro.
 *  Le tavole d'artista hanno segni netti (rami, spine, filamenti, retini); un alone sfocato è una macchia di generatore */
function nitidezza(cv: HTMLCanvasElement): number {
  const S = 128, a = newCanvas(S, S), ga = a.getContext('2d', { willReadFrequently: true })!; ga.drawImage(cv, 0, 0, S, S)
  const b = newCanvas(S, S), gb = b.getContext('2d', { willReadFrequently: true })!; gb.filter = 'blur(2px)'; gb.drawImage(a, 0, 0); gb.filter = 'none'
  const da = ga.getImageData(0, 0, S, S).data, db = gb.getImageData(0, 0, S, S).data; let n = 0, e = 0
  for (let i = 0; i < da.length; i += 4) { if (da[i + 3] < 100) continue; n++
    e += Math.abs((da[i] * 0.3 + da[i + 1] * 0.59 + da[i + 2] * 0.11) - (db[i] * 0.3 + db[i + 1] * 0.59 + db[i + 2] * 0.11)) / 255 + Math.abs(da[i + 3] - db[i + 3]) / 255 * 0.5 }
  return n < 40 ? 0 : cl((e / n) * 6, 0, 1)
}

export type Superficie = 'retino' | 'righe' | 'statico' | 'sfumato' | 'puntini'
/** le superfici a tutta pagina delle tavole storiche: il retino che cresce lungo una diagonale, le righe oblique su una
 *  fascia, il rumore di uno schermo, la sfumatura fra due colori della serie, la griglia di punti */
export function superficie(tipo: Superficie, W: number, H: number, col: string, col2: string, r: Rnd): HTMLCanvasElement {
  const c = newCanvas(W, H), g = c.getContext('2d')!
  const ang = (r() < 0.5 ? 1 : -1) * (0.3 + r() * 0.9), ca = Math.cos(ang), sa = Math.sin(ang)
  if (tipo === 'sfumato') { const gr = g.createLinearGradient(W * (0.5 - ca * 0.6), H * (0.5 - sa * 0.6), W * (0.5 + ca * 0.6), H * (0.5 + sa * 0.6)); gr.addColorStop(0, col2); gr.addColorStop(0.35 + r() * 0.3, col2 + '00'); g.fillStyle = gr; g.fillRect(0, 0, W, H); return c }
  if (tipo === 'statico') { const id = g.createImageData(W, H), d = id.data; let s = (Math.floor(r() * 1e9) | 1) >>> 0
    for (let i = 0; i < d.length; i += 4) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; const v = (s >>> 0) % 256; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255 }
    g.putImageData(id, 0, 0); return c }
  g.fillStyle = col
  if (tipo === 'righe') { const passo = Math.max(W, H) * (0.012 + r() * 0.014), sp = passo * (0.25 + r() * 0.3), D = Math.hypot(W, H)
    g.save(); g.translate(W / 2, H / 2); g.rotate(ang); const da = -D / 2 + r() * D * 0.3, fino = da + D * (0.35 + r() * 0.5)
    for (let x = da; x < fino; x += passo) g.fillRect(x, -D / 2, sp, D); g.restore(); return c }
  const passo = Math.max(W, H) * (tipo === 'puntini' ? 0.009 + r() * 0.008 : 0.008 + r() * 0.008)
  for (let y = passo / 2; y < H; y += passo) for (let x = passo / 2; x < W; x += passo) {
    const t = tipo === 'puntini' ? 0.16 : cl(((x / W - 0.5) * ca + (y / H - 0.5) * sa) * 1.3 + 0.5, 0, 1) * 0.62
    if (tipo === 'puntini' && Math.abs((x / W - 0.5) * sa - (y / H - 0.5) * ca) > 0.22) continue
    if (t < 0.03) continue; g.beginPath(); g.arc(x, y, passo * t, 0, Math.PI * 2); g.fill() }
  return c
}
let superficiSerie: Superficie[] | null = null
let corsivoSerie: boolean | null = null
let caratteriSerie: string[] | null = null

/** la figura stampata: passa per la stampa della serie (bicromia, retino, sovrastampa, carta) sul fondo della tavola,
 *  poi riprende la sua sagoma. È la materia che le tavole d'artista hanno e il generatore no */
function stampata(cv: HTMLCanvasElement, modo: Stampa, col: { bg: string; ink: string; accent: string }, seme: number): HTMLCanvasElement {
  if (modo === 'nessuna') return cv
  const base = newCanvas(cv.width, cv.height), gb = base.getContext('2d')!; gb.fillStyle = col.bg; gb.fillRect(0, 0, base.width, base.height); gb.drawImage(cv, 0, 0)
  const st = stampa(base, modo, col, seme), out = newCanvas(cv.width, cv.height), go = out.getContext('2d')!
  go.drawImage(st, 0, 0); go.globalCompositeOperation = 'destination-in'; go.drawImage(cv, 0, 0); return out
}
let materiaSerie: Stampa | null = null

let TAV: Promise<{ fondi: string[]; tavolozze: string[][] } | null> | null = null
/** i fondi e le tavolozze delle tavole storiche (public/corpus/tavolozze.json) */
function tavolozze(): Promise<{ fondi: string[]; tavolozze: string[][] } | null> { return TAV ??= fetch('/corpus/tavolozze.json').then(r => r.ok ? r.json() : null).catch(() => null) }

/** luce media (alfa pesata) di una figura, come colore */
function coloreDi(cv: HTMLCanvasElement): string {
  const S = 32, t = newCanvas(S, S), g = t.getContext('2d', { willReadFrequently: true })!; g.drawImage(cv, 0, 0, S, S)
  const d = g.getImageData(0, 0, S, S).data; let r = 0, gg = 0, b = 0, n = 0
  for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; r += d[i] * a; gg += d[i + 1] * a; b += d[i + 2] * a; n += a }
  const h = (v: number) => Math.round(v / Math.max(1e-6, n)).toString(16).padStart(2, '0')
  return `#${h(r)}${h(gg)}${h(b)}`
}

/** una figura che sul fondo non si vede (scuro su scuro, chiaro su chiaro) si stampa in un colore della serie che stacca:
 *  la sua luce diventa una mappa fra il fondo e quel colore (come un inchiostro su carta), le trasparenze restano */
function accendi(cv: HTMLCanvasElement, bg: string, colori: string[]): HTMLCanvasElement {
  // si vede se una parte buona del suo inchiostro stacca dal fondo (non la media: un disegno a linee scure su un velo grigio
  // ha la media chiara ma le linee invisibili)
  { const S = 48, t = newCanvas(S, S), g = t.getContext('2d', { willReadFrequently: true })!; g.drawImage(cv, 0, 0, S, S)
    const d = g.getImageData(0, 0, S, S).data; let n = 0, ok = 0
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 90) continue; n++; const h = '#' + [d[i], d[i + 1], d[i + 2]].map(v => v.toString(16).padStart(2, '0')).join(''); if (ratio(h, bg) >= 2.2) ok++ }
    if (n && ok / n >= 0.3) return cv }
  const ink = colori.slice().sort((a, b) => ratio(b, bg) - ratio(a, bg))[0]
  const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
  const I = rgb(ink), B = rgb(bg), lb = 0.3 * B[0] + 0.59 * B[1] + 0.11 * B[2]
  const c = newCanvas(cv.width, cv.height), g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(cv, 0, 0)
  const id = g.getImageData(0, 0, c.width, c.height), d = id.data
  // quanto ogni punto si stacca dal fondo (in luce): più si stacca, più è inchiostro
  let mx = 1; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 20) mx = Math.max(mx, Math.abs(0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2] - lb))
  for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 4) continue
    const k = 0.35 + 0.65 * Math.min(1, Math.abs(0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2] - lb) / mx)
    for (let j = 0; j < 3; j++) d[i + j] = Math.round(B[j] + (I[j] - B[j]) * k) }
  g.putImageData(id, 0, 0); return c
}

/** il titolo da tavola: breve, mai troncato. Una frase lunga o interrotta («…») lascia il posto alla sua parte piena
 *  (fino alla prima pausa) o alla parola fra caporali; la frase intera, se ha senso, scende nel corpo */
export function titoloBreve(t: string): { titolo: string; resto?: string } {
  const pulito = t.replace(/\s*(…|\.\.\.)\s*$/, '').trim()
  const tronco = pulito !== t.trim()
  if (pulito.length <= 46 && !tronco) return { titolo: pulito }
  const frase = pulito.match(/^[^.!?]{6,60}[.!?]/)?.[0]?.trim()
  const pausa = frase ?? pulito.split(/[,;:—]/)[0].trim()
  const virgolette = pulito.match(/«([^»]{3,30})»/)?.[1]
  const titolo = pausa.length >= 8 && pausa.length <= 60 ? pausa : virgolette ?? pulito.split(/\s+/).slice(0, 6).join(' ')
  // nel corpo solo una frase finita
  const finita = pulito.match(/^[\s\S]*[.!?»](?=\s|$)/)?.[0]
  return { titolo, resto: finita && finita !== titolo ? finita : undefined }
}

/** la luce media e quanto varia sotto un rettangolo (su una miniatura della tavola) */
function sotto(mini: HTMLCanvasElement, R: Rett): { col: string; varia: number } {
  const g = mini.getContext('2d', { willReadFrequently: true })!, W = mini.width, H = mini.height
  const x0 = cl(Math.floor(R.x0 * W), 0, W - 1), y0 = cl(Math.floor(R.y0 * H), 0, H - 1), x1 = cl(Math.ceil(R.x1 * W), x0 + 1, W), y1 = cl(Math.ceil(R.y1 * H), y0 + 1, H)
  const d = g.getImageData(x0, y0, x1 - x0, y1 - y0).data; let r = 0, gg = 0, b = 0, n = 0, l = 0, l2 = 0
  for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; const v = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; l += v; l2 += v * v }
  const h = (v: number) => Math.round(v / Math.max(1, n)).toString(16).padStart(2, '0')
  return { col: `#${h(r)}${h(gg)}${h(b)}`, varia: Math.sqrt(Math.max(0, l2 / Math.max(1, n) - (l / Math.max(1, n)) ** 2)) }
}

/** il colore che si legge su quello che c'è sotto, fra quelli della serie; e se sotto c'è troppa materia, un evidenziatore */
function voce(mini: HTMLCanvasElement, R: Rett, colori: string[], grande: boolean, accento: string, tic?: Ossessione['tic']): { color: string; evid?: string; alone?: string } {
  const s = sotto(mini, R), cand = [...colori, '#111111', '#f4f2ec']
  const col = cand.slice().sort((a, b) => ratio(b, s.col) - ratio(a, s.col))[0], c = ratio(col, s.col)
  const soglia = grande ? 3 : 4.5
  if (tic === 'evidenzia' && grande) { const ev = [accento, ...colori].find(x => ratio(x, '#111111') > 3 || ratio(x, '#f4f2ec') > 3) ?? accento; return { color: ratio('#111111', ev) > ratio('#f4f2ec', ev) ? '#111111' : '#f4f2ec', evid: ev } }
  if (c >= soglia && s.varia < 40) return { color: col }
  if (!grande) return { color: col, alone: ratio('#111111', col) > ratio('#f4f2ec', col) ? '#111111' : '#f4f2ec' }
  // un titolo grande su troppa materia: l'evidenziatore nell'accento (come «Vado subito in biblioteca»)
  const ev = accento, fg = ratio('#111111', ev) > ratio('#f4f2ec', ev) ? '#111111' : '#f4f2ec'
  return c >= soglia ? { color: col, alone: fg === '#111111' ? '#f4f2ec' : '#111111' } : { color: fg, evid: ev }
}

/** la parola che fa da immagine: la più piena del titolo (o il titolo se è corto) */
// le parole che non reggono una tavola da sole: verbi di servizio, avverbi, connettivi
const VUOTE = new Set('passando potrebbe potrebbero servire serve fare fatto essere stato stata sono siamo hanno avere abbiamo dove come quando quanto perché perche anche ancora sempre tutto tutti tutte questa questo quella quello sulla sullo nella nello dalla dallo degli delle della dello alla allo ogni altro altra altri molto poco senza dentro fuori sopra sotto mentre invece forse proprio davvero cosa cose chi pensa pensare dice dicono detto mi ha dato buca'.split(' '))
function parolaDi(t: string): string {
  const q = t.match(/«([^»]{3,22})»/)?.[1]
  if (q) return q
  const w = t.replace(/[«»"“”().,;:!?]/g, ' ').split(/\s+/).filter(Boolean)
  if (w.length <= 2 && t.length <= 18) return t.replace(/[.,;:]$/, '')
  const piene = w.filter(x => x.length >= 4 && !VUOTE.has(x.toLowerCase()))
  // la parola piena: la più lunga fra quelle che portano senso (un nome, una cosa), non un verbo di passaggio
  return piene.sort((a, b) => b.length - a.length)[0] ?? w.filter(x => x.length >= 4).sort((a, b) => b.length - a.length)[0] ?? w[0] ?? t
}

const STAMPA = new Set(['riso', 'collage', 'costruttivista', 'brutalista', 'glitch', 'concettuale'])

/** una carta: fibra e grana fine, procedurale (la pagina smette di essere un riempimento) */
function carta(W: number, H: number, scura: boolean, r: Rnd): HTMLCanvasElement {
  const w = Math.round(W / 2), h = Math.round(H / 2), c = newCanvas(w, h), g = c.getContext('2d')!, id = g.createImageData(w, h), d = id.data
  for (let i = 0; i < d.length; i += 4) { const v = scura ? 255 * Math.pow(r(), 6) : 255 - 90 * Math.pow(r(), 5); d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255 }
  g.putImageData(id, 0, 0)
  // le fibre: tratti lunghi e chiari (o scuri), radi
  g.globalAlpha = 0.25; g.strokeStyle = scura ? '#ffffff' : '#000000'; g.lineWidth = 0.6
  for (let k = 0; k < 220; k++) { const x = r() * w, y = r() * h, a = r() * Math.PI, l = 6 + r() * 30; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (r() - 0.5) * 6, y + Math.sin(a) * l * 0.5 + (r() - 0.5) * 6, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke() }
  return c
}

export interface Esito { materiali: string; protagonista: HTMLCanvasElement; sheet: Sheet; schema: Schema; voto: number; perche: string; provate: { schema: Schema; voto: number }[]; testi: string[] }

/** il corpo non ripete il titolo: se comincia con la stessa frase, resta solo quello che viene dopo */
function corpoSenzaTitolo(T: Testi): Testi {
  const norm = (x: string) => x.toLowerCase().replace(/[^a-zà-ù0-9]+/g, ' ').trim(), t = T.titolo, c = T.corpo
  if (!t || !c) return T
  const nt = norm(t), nc = norm(c); if (nt.length < 12 || !nc.startsWith(nt.slice(0, Math.min(nt.length, 40)))) return T
  const resto = c.replace(/^[^?!.]*[?!.]?\s*/, '').trim()
  return { ...T, corpo: resto.length >= 12 && !norm(resto).startsWith(nt.slice(0, 20)) ? resto : undefined }
}

/** compone la tavola: n piante, ognuna resa, giudicata dall'occhio; tiene la migliore */
export async function componiPianta(o: {
  sheet: Sheet; testi: Testi; stile: StileT; lay: string[]; linguaggio: string; tono: Tono; colori: string[]; r: Rnd
  n?: number; recenti?: Schema[]; ossessione?: Ossessione; figure?: number; maiuscolo?: boolean
  /** il posto nella serie (l'arco: apertura, sviluppo, chiusa) e il motivo che la serie porta con sé */
  posto?: { i: number; N: number }; motivo?: HTMLCanvasElement; titolista?: boolean; velatura?: boolean; materia?: boolean; griglia?: boolean; firma?: string; parolaChiave?: string
  /** le ossessioni di chi siede al tavolo: ognuno spinge per il suo schema */
  voci?: Ossessione[]
}): Promise<Esito | null> {
  const { sheet: s0, r, tono } = o, W = s0.W, H = s0.H, M = Math.min(W, H), asp = H / W
  // il titolo a stampo (la cronaca della città) diventa un titolo d'autore; la cronaca scende nel corpo
  let titolato = ''
  o = { ...o, testi: corpoSenzaTitolo(o.testi) }
  if (o.titolista !== false && o.testi.titolo) { const T = titoloDAutore(o.testi.titolo, o.testi.corpo, o.r); if (T) { titolato = ` Titolo: «${T.titolo}» (dalla cronaca: ${T.come}).`; o = { ...o, testi: { ...o.testi, titolo: T.titolo, corpo: T.corpo } } } }
  o = { ...o, testi: corpoSenzaTitolo(o.testi) }
  if (o.testi.titolo) { const tb = titoloBreve(o.testi.titolo); o = { ...o, testi: { ...o.testi, titolo: tb.titolo, corpo: o.testi.corpo || tb.resto } } }
  await loadLabFonts()
  const C: Corpus | null = await corpus()
  // ── i materiali ──
  // a tutta pagina: il fondo e le trame che coprono il foglio. Un «fondo» più piccolo del foglio è un riquadro: diventa figura
  const intera = (l: Layer) => l.scale >= 0.98 * Math.max(W, H) / M - 0.02
  // le scritte che non sono testo (una riga scritta a mano, una trama di frasi, la parola come immagine di un altro passo)
  // non entrano nella pianta: sotto il titolo sarebbero fantasmi. La pianta ha il suo titolo
  const SCRITTA = (l: Layer) => /tipograf|parol|frase|scritt|lettera|testo/.test(`${l.genera?.tool ?? ''} ${l.kind}`) || (l.kind === 'disegno' && Math.max(l.canvas.width / l.canvas.height, l.canvas.height / l.canvas.width) > 3.5)
  const pagina = s0.layers.filter(l => !TXT(l) && !SCRITTA(l) && ((l.kind === 'fondo' && intera(l)) || ePagina(s0, l)))
  const fondo = pagina.filter(l => l.kind === 'fondo'), altre = pagina.filter(l => l.kind !== 'fondo')
  const pelli = altre.filter(l => PELLE.test((l.genera?.tool ?? '') + ' ' + l.kind)), strutture = altre.filter(l => !pelli.includes(l))
  const struttura = strutture.find(l => /cristallo|camera|universo|pattern|ornato|tessut/.test(l.genera?.tool ?? l.kind)) ?? strutture[strutture.length - 1]
  const pelle = pelli[pelli.length - 1]
  const figure: Fig[] = []
  const diario: string[] = []
  for (const l of s0.layers) { if (TXT(l) || pagina.includes(l) || l.alpha < 0.08) continue
    if (SCRITTA(l)) { diario.push(`${l.kind} ${l.canvas.width}×${l.canvas.height} scartata: è una scritta`); continue }
    let cv = l.nudo ? l.canvas : stacca(l.canvas, tono.bg), come = 'viva'
    if (riquadroPieno(cv)) { cv = inSagoma(cv, r); come = 'sagomata' } // il riquadro che resta (una trama, una foto) prende una sagoma
    else { const rq = riquadroDentro(cv); if (rq) { cv = inSagoma(rq, r); come = 'ritagliata' } } // il riquadro chiuso dentro il foglio, idem
    diario.push(`${l.kind}${l.nudo ? ' nuda' : ''} ${l.canvas.width}×${l.canvas.height} ${come}`)
    cv = accendi(cv, tono.bg, [...o.colori, tono.ink, tono.acc])
    const v = vivezza(cv)
    if (v < 0.04) continue
    const nit = nitidezza(cv)
    figure.push({ l, cv, vivo: v, peso: v * (l.kind === 'disegno' ? 1.4 : 1) * (0.6 + 0.4 * Math.min(1, l.scale)) * (0.35 + 1.3 * nit) })
    diario[diario.length - 1] += ` n${Math.round(nit * 100)}` }
  figure.sort((a, b) => b.peso - a.peso)
  // senza figure, la figura si cava dalla trama: un dettaglio (il generatore come materia, non come dimostrazione)
  if (!figure.length && (struttura ?? altre[0])) { const src = (struttura ?? altre[0]).canvas; for (let k = 0; k < 2; k++) { const cv = accendi(dettaglio(src, r), tono.bg, [...o.colori, tono.ink, tono.acc]); figure.push({ l: { ...(struttura ?? altre[0]), id: pid(), kind: 'dettaglio', canvas: cv, scale: 0.6, x: 0.5, y: 0.5, rot: 0, alpha: 1, blend: 'source-over' }, cv, vivo: vivezza(cv), peso: vivezza(cv) }) } }
  if (!figure.length) return null
  // la materia della serie: una stampa per tutte le tavole del giro (la sceglie il linguaggio la prima volta)
  if (o.materia !== false) {
    materiaSerie ??= (() => { const m = stampaPer(o.lay[0] ?? o.linguaggio, r); return m === 'nessuna' || m === 'bicromia' ? (r() < 0.6 ? 'retino' : 'sovrastampa') : m })()
    const col = { bg: tono.bg, ink: tono.ink, accent: tono.acc }
    for (const f of figure) if (!/disegno/.test(f.l.kind) || r() < 0.5) { try { f.cv = stampata(f.cv, materiaSerie, col, 7 + figure.indexOf(f)) } catch { /* resta com'è */ } }
    diario.push(`stampa ${materiaSerie}`)
  }
  figure.sort((a, b) => b.peso - a.peso)
  let tramaAccesa: HTMLCanvasElement | undefined
  const P = figure[0], comp = figure.slice(1, 4)
  // il motivo della serie (il protagonista della prima tavola) torna: come eco, come compagno, come frammento
  if (o.motivo && o.motivo !== P.cv && nitidezza(o.motivo) > 0.45 && r() < 0.35) comp.unshift({ l: { ...P.l, id: pid(), kind: 'motivo-serie' }, cv: o.motivo, vivo: 0.5, peso: 0.5 })
  // i caratteri: quelli dello stile della serie
  const FT0: Face = (FACES as Record<string, Face>)[carattereDi(o.stile.face, true)] ?? (FACES as Record<string, Face>).grotesk
  // il titolo: il carattere del linguaggio, o uno dei due «secondi» caratteri della serie (come nei fogli storici: il gotico,
  // il bodoni corsivo, il grottesco nero, il condensato, il corsivo), scelti una volta per il giro
  caratteriSerie ??= (() => { const pool = ['gotico', 'bodoni', 'grotesk', 'condensato', 'corsivo', 'grenze', 'espanso', 'kalnia', 'schibsted', 'newsreader'].filter(k => (FACES as Record<string, Face>)[k]); const a = pool[Math.floor(r() * pool.length)]; let b = pool[Math.floor(r() * pool.length)]; if (b === a) b = pool[(pool.indexOf(a) + 3) % pool.length]; return [a, b] })()
  const FT: Face = r() < 0.4 ? FT0 : (FACES as Record<string, Face>)[caratteriSerie[r() < 0.6 ? 0 : 1]] ?? FT0
  const FL: Face = (FACES as Record<string, Face>)[carattereDi(o.stile.lettura, false)] ?? FT
  const FM: Face = (FACES as Record<string, Face>).mono ?? FL
  const colori = [...new Set([...o.colori, tono.ink, tono.acc, tono.bg].filter(Boolean))]
  const SC = cl(o.stile.scala ?? 1, 0.8, 1.4)
  // ── le piante ──
  const pesi: Record<Schema, number> = Object.fromEntries(SCHEMI.map(k => [k, 0.35])) as Record<Schema, number>
  for (const lay of o.lay) for (const [k, v] of Object.entries(AFFINI[lay] ?? {})) pesi[k as Schema] += v as number
  for (const [k, v] of Object.entries(PER_LINGUAGGIO[o.linguaggio] ?? {})) pesi[k as Schema] += v as number
  if (o.ossessione) pesi[o.ossessione.schema] += 1.5
  for (const v of o.voci ?? []) pesi[v.schema] += 0.6
  // l'arco della serie: si apre forte (la figura enorme, la parola), si sviluppa (ripetizioni, incontri), si chiude nel vuoto
  if (o.posto && o.posto.N >= 3) { const q = o.posto.i / (o.posto.N - 1)
    if (q === 0) { pesi.monumento *= 1.8; pesi.parola *= 1.6; pesi.vuoto *= 0.6 }
    else if (q >= 0.99) { pesi.vuoto *= 2; pesi.parola *= 1.2; pesi.griglia *= 0.6; pesi.costellazione *= 0.6 }
    else { pesi.costellazione *= 1.4; pesi.griglia *= 1.3; pesi.sovrapposti *= 1.3; pesi.diviso *= 1.2 } }
  // l'equilibrio: la ripetizione (griglia, costellazione) è una figura retorica, non il modo di stare di ogni tavola.
  // Una griglia per serie al massimo; diviso, sovrapposti e diagonale (le piante del montaggio) entrano più spesso
  pesi.griglia *= 0.45; pesi.costellazione *= 0.6; pesi.diviso *= 1.6; pesi.sovrapposti *= 1.6; pesi.diagonale *= 1.5
  if (o.recenti?.includes('griglia')) pesi.griglia *= 0.15
  if ((o.recenti?.filter(k => k === 'costellazione').length ?? 0) >= 1) pesi.costellazione *= 0.4
  for (const k of o.recenti?.slice(-2) ?? []) pesi[k] *= 0.45 // la serie non ripete lo schema delle ultime tavole
  if (!o.testi.titolo) pesi.parola = 0
  // la griglia di figure ripetute è spenta: si riaccende con l'interruttore (regia2.griglia), non con un'ossessione
  if (o.griglia !== true) pesi.griglia = 0
  if (!comp.length) { pesi.sovrapposti *= 0.3 }
  const N = o.n ?? 8, scelte: Schema[] = []
  const tira = () => { const tot = SCHEMI.reduce((a, k) => a + pesi[k], 0); let v = r() * tot; for (const k of SCHEMI) { v -= pesi[k]; if (v <= 0) return k } return 'vuoto' as Schema }
  for (let k = 0; k < N * 3 && scelte.length < N; k++) { const x = tira(); if (scelte.filter(y => y === x).length < 2) scelte.push(x) }

  const figLayer = (f: Fig, x: number, y: number, scale0: number, extra: Partial<Layer> = {}): Layer => { const scale = Math.min(scale0, Math.max(f.cv.width, f.cv.height) * 1.3 / M); return { ...f.l, id: pid(), canvas: f.cv, x, y, scale, rot: 0, alpha: Math.max(0.85, f.l.alpha), blend: f.l.blend === 'difference' || f.l.blend === 'exclusion' ? f.l.blend : tono.dark ? (/multiply|darken|color-burn/.test(f.l.blend) ? 'source-over' : f.l.blend) : (/screen|lighten|color-dodge|plus/.test(f.l.blend) ? 'source-over' : f.l.blend), nudo: true, ...extra } }
  let cartaFoglio: HTMLCanvasElement | undefined
  corsivoSerie ??= r() < 0.6
  const prova = async (schema: Schema): Promise<{ sheet: Sheet; voto: number; perche: string; testi: string[] } | null> => {
    const L: Layer[] = [...fondo.map(l => ({ ...l }))], davantiL: Layer[] = []
    // la superficie: una o due delle superfici della serie, sopra il fondo, sotto tutto il resto
    if (o.materia !== false) {
      superficiSerie ??= (() => { const tutte: Superficie[] = ['retino', 'righe', 'statico', 'sfumato', 'puntini']; const a = tutte[Math.floor(r() * 5)]; let b = tutte[Math.floor(r() * 5)]; if (b === a) b = 'sfumato'; return [a, b] })()
      const quante = r() < 0.35 ? 0 : r() < 0.7 ? 1 : 2
      for (let q = 0; q < quante; q++) { const tipo = superficiSerie[q % 2] === superficiSerie[0] && q ? superficiSerie[1] : superficiSerie[r() < 0.6 ? 0 : 1]
        const cs = colori.filter(c => c !== tono.bg).sort((a, b) => ratio(b, tono.bg) - ratio(a, tono.bg)), c1 = cs[0] ?? tono.ink, c2 = cs[1] ?? tono.acc
        const cv = superficie(tipo, Math.round(W / 2), Math.round(H / 2), c1, c2, r)
        L.push({ id: pid(), kind: `superficie:${tipo}`, canvas: cv, x: 0.5, y: 0.5, scale: Math.max(W, H) / M, rot: 0, nudo: true,
          alpha: tipo === 'statico' ? 0.22 + r() * 0.2 : tipo === 'sfumato' ? 0.6 + r() * 0.3 : 0.28 + r() * 0.3,
          blend: tipo === 'statico' ? (tono.dark ? 'screen' : 'multiply') : tipo === 'sfumato' ? 'source-over' : (tono.dark ? 'screen' : 'multiply') }) }
    }
    const usaTrama = struttura && (schema === 'monumento' || schema === 'sovrapposti' || schema === 'costellazione' ? r() < 0.9 : r() < 0.7)
    if (usaTrama) L.push({ ...struttura!, canvas: tramaAccesa ??= (() => { const t = accendi(struttura!.canvas, tono.bg, [...o.colori, tono.ink, tono.acc]); return !intera(struttura!) && riquadroPieno(t) ? inSagoma(t, r) : t })(), alpha: struttura!.alpha * (schema === 'vuoto' || schema === 'parola' ? 0.35 : 0.85) })
    const vivo = (o.ossessione?.taglio ?? (r() < 0.6 ? 'vivo' : 'dentro')) === 'vivo'
    let tit: { size: number; x0: number; y0: number; maxW: number; rot?: number; sopra: boolean; parola?: boolean; align?: CanvasTextAlign } = { size: 0.07, x0: 0.07, y0: 0.78, maxW: 0.86, sopra: true }
    const aP = P.cv.width / P.cv.height // larghezza / altezza
    const metti = (f: Fig, x: number, y: number, sc: number, extra: Partial<Layer> = {}) => { const l = figLayer(f, x, y, sc, extra); L.push(l); return l }
    switch (schema) {
      case 'monumento': {
        const sc = 1.05 + r() * 0.5, x = 0.5 + (r() - 0.5) * (vivo ? 0.5 : 0.15), y = (vivo ? 0.4 : 0.44) + (r() - 0.5) * 0.12
        metti(P, x, y, sc, { voluto: vivo })
        if (comp[0] && r() < 0.6) metti(comp[0], r() < 0.5 ? 0.16 : 0.84, r() < 0.5 ? 0.14 : 0.86, 0.1 + r() * 0.06)
        tit = { size: (0.075 + r() * 0.05) * SC, x0: 0.06, y0: 0.7 + r() * 0.1, maxW: 0.88, sopra: true }
        break }
      case 'vuoto': {
        const punti: [number, number][] = [[0.3, 0.3], [0.7, 0.3], [0.32, 0.66], [0.7, 0.64], [0.5, 0.36]], [x, y] = punti[Math.floor(r() * punti.length)]
        metti(P, x, y, 0.28 + r() * 0.2)
        const alto = y > 0.5
        tit = { size: (0.055 + r() * 0.035) * SC * (o.ossessione?.tic === 'enorme' ? 1.5 : 1), x0: x < 0.5 ? 0.46 : 0.07, y0: alto ? 0.08 : 0.72, maxW: 0.48, sopra: false }
        break }
      case 'diviso': {
        const vert = r() < 0.6, t = 0.38 + r() * 0.24, c2 = colori.filter(c => ratio(c, tono.bg) > 1.6).sort(() => r() - 0.5)[0] ?? tono.ink
        const pan = newCanvas(vert ? Math.round(W * (1 - t)) : W, vert ? H : Math.round(H * (1 - t))); const gp = pan.getContext('2d')!; gp.fillStyle = c2; gp.fillRect(0, 0, pan.width, pan.height)
        const pw = pan.width / W, ph = pan.height / H
        L.push({ id: pid(), kind: 'campo', canvas: pan, x: vert ? 1 - pw / 2 : 0.5, y: vert ? 0.5 : 1 - ph / 2, scale: Math.max(pan.width, pan.height) / M, rot: 0, alpha: 1, blend: 'source-over' })
        // la figura a cavallo della linea
        metti(P, vert ? t + (r() - 0.5) * 0.1 : 0.5 + (r() - 0.5) * 0.3, vert ? 0.45 + (r() - 0.5) * 0.2 : t + (r() - 0.5) * 0.08, 0.6 + r() * 0.25)
        tit = vert ? { size: (0.05 + r() * 0.03) * SC, x0: 0.06, y0: r() < 0.5 ? 0.07 : 0.72, maxW: t - 0.1, sopra: false } : { size: (0.055 + r() * 0.03) * SC, x0: 0.07, y0: t * (r() < 0.5 ? 0.15 : 0.6), maxW: 0.86, sopra: false }
        break }
      case 'parola': {
        const sc = 0.55 + r() * 0.3, y = 0.4 + (r() - 0.5) * 0.2
        const davanti = r() < 0.5
        tit = { size: (0.2 + r() * 0.1) * SC, x0: vivo ? -0.03 - r() * 0.05 : 0.05, y0: y - 0.12 + (r() - 0.5) * 0.25, maxW: 1.4, sopra: !davanti, parola: true }
        if (!davanti) metti(P, 0.5 + (r() - 0.5) * 0.3, y, sc)
        else davantiL.push(figLayer(P, 0.5 + (r() - 0.5) * 0.3, y, sc))
        break }
      case 'costellazione': {
        const [x, y] = [0.35 + r() * 0.3, 0.38 + r() * 0.2]; metti(P, x, y, 0.42 + r() * 0.18)
        const eco = comp[0] ?? P, n = 4 + Math.floor(r() * 6), a0 = r() * Math.PI * 2, rr = 0.3 + r() * 0.12
        for (let k = 0; k < n; k++) { const a = a0 + (k / n) * Math.PI * 2 * (0.6 + r() * 0.4); metti(eco, cl(x + Math.cos(a) * rr, 0.08, 0.92), cl(y + Math.sin(a) * rr * 0.9, 0.08, 0.92), 0.06 + r() * 0.08, { rot: (r() - 0.5) * 1.2, nasce: { modo: 'traccia', gruppo: 2 } }) }
        tit = { size: (0.055 + r() * 0.03) * SC, x0: 0.07, y0: y > 0.5 ? 0.07 : 0.78, maxW: 0.8, sopra: false }
        break }
      case 'griglia': {
        const nx = 3 + Math.floor(r() * 3), ny = nx + Math.floor(r() * 2), unit = 0.82 / nx, diversa = Math.floor(r() * nx * ny), alto = r() < 0.5
        const y0 = alto ? 0.3 : 0.08, h = 0.62
        for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) { const k = b * nx + a, f = k === diversa && comp[0] ? comp[0] : P
          metti(f, 0.09 + unit * (a + 0.5), y0 + (h / ny) * (b + 0.5), unit * 0.8 * (k === diversa ? 1.25 : 1), { rot: o.ossessione?.eco ? (r() - 0.5) * 0.4 : 0, nasce: { modo: 'traccia', gruppo: k === diversa ? 2 : 1 } }) }
        tit = { size: (0.045 + r() * 0.03) * SC, x0: 0.07, y0: alto ? 0.07 : 0.78, maxW: 0.86, sopra: false }
        break }
      case 'diagonale': {
        const ang = (r() < 0.5 ? -1 : 1) * (0.25 + r() * 0.35)
        metti(P, 0.5 + (r() - 0.5) * 0.2, 0.45, 0.85 + r() * 0.35, { rot: ang, voluto: true })
        if (comp[0]) metti(comp[0], 0.2 + r() * 0.6, 0.2 + r() * 0.6, 0.16 + r() * 0.1, { rot: ang })
        tit = { size: (0.06 + r() * 0.04) * SC, x0: 0.08, y0: 0.62 + r() * 0.15, maxW: 0.9, rot: ang * 0.6, sopra: true }
        break }
      case 'sovrapposti': {
        const B = comp[0] ?? P
        metti(P, 0.42 + (r() - 0.5) * 0.1, 0.42, 0.6 + r() * 0.25)
        metti(B, 0.58 + (r() - 0.5) * 0.1, 0.5, 0.55 + r() * 0.25, { blend: tono.dark ? 'screen' : (['multiply', 'difference', 'darken'] as const)[Math.floor(r() * 3)], alpha: 0.9 })
        tit = { size: (0.06 + r() * 0.04) * SC, x0: 0.06, y0: r() < 0.5 ? 0.08 : 0.74, maxW: 0.88, sopra: true }
        break }
    }
    if (pelle) L.push({ ...pelle })
    // la stampa: i linguaggi della stampa povera hanno il fuori registro (un secondo inchiostro, spostato di poco, sotto la
    // figura principale) e la carta (una fibra leggera su tutta la pagina)
    if (STAMPA.has(o.linguaggio) || o.ossessione?.eco && r() < 0.3) {
      const pL = L.find(l => l.canvas === P.cv)
      if (pL && r() < 0.75) { const c2 = colori.filter(c => ratio(c, tono.bg) > 1.5 && c !== tono.ink).sort(() => r() - 0.5)[0] ?? tono.acc
        const reg = newCanvas(P.cv.width, P.cv.height), gr = reg.getContext('2d')!; gr.drawImage(P.cv, 0, 0); gr.globalCompositeOperation = 'source-in'; gr.fillStyle = c2; gr.fillRect(0, 0, reg.width, reg.height)
        const dx = (r() < 0.5 ? -1 : 1) * (0.004 + r() * 0.006), dy = (r() < 0.5 ? -1 : 1) * (0.003 + r() * 0.005)
        L.splice(L.indexOf(pL), 0, { ...pL, id: pid(), kind: 'registro', canvas: reg, x: pL.x + dx, y: pL.y + dy, alpha: 0.75, blend: tono.dark ? 'screen' : 'multiply' }) }
    }
    // la carta: ogni tavola ha la sua fibra (una pagina liscia è uno schermo, non un foglio)
    if (o.materia !== false || STAMPA.has(o.linguaggio)) L.push({ id: pid(), kind: 'carta', canvas: cartaFoglio ??= carta(W, H, tono.dark, r), x: 0.5, y: 0.5, scale: Math.max(W, H) / M, rot: 0, alpha: (tono.dark ? 0.12 : 0.2) * (pelle ? 0.6 : 1), blend: tono.dark ? 'screen' : 'multiply' })
    // ── il titolo: grande o piccolo come lo vuole la pianta, nel colore che si legge su quello che c'è sotto ──
    const testiL: Layer[] = [], dette: string[] = []
    const immagine: Sheet = { ...s0, layers: L.slice() }
    const mini = flatten(immagine, 0.2)
    const mettiTesto = (cv: HTMLCanvasElement, x0: number, y0: number, meta: Layer['meta'], rot = 0, voluto = false) => {
      const w = cv.width / W, h = cv.height / H
      const l: Layer = { id: pid(), kind: 'testo', canvas: cv, x: x0 + w / 2, y: y0 + h / 2, scale: Math.max(cv.width, cv.height) / M, rot, alpha: 1, blend: 'source-over', meta, voluto }
      testiL.push(l); if (meta?.text) dette.push(meta.text)
      // un testo ruotato occupa più spazio di quello dritto: la sua scatola è quella del rettangolo girato (così il corpo non ci finisce sotto)
      if (!rot) return { x0, y0, x1: x0 + w, y1: y0 + h }
      const c = Math.abs(Math.cos(rot)), sn = Math.abs(Math.sin(rot)), wr = (w * W * c + h * H * sn) / W, hr = (w * W * sn + h * H * c) / H, cx = x0 + w / 2, cy = y0 + h / 2
      return { x0: cx - wr / 2, y0: cy - hr / 2, x1: cx + wr / 2, y1: cy + hr / 2 }
    }
    let rT: Rett | null = null
    if (o.testi.titolo) {
      const maiusc = o.maiuscolo || o.ossessione?.tic === 'maiuscolo' || (tit.parola && r() < 0.6)
      const testo = tit.parola ? parolaDi(o.testi.titolo) : o.testi.titolo
      const T = maiusc ? testo.toUpperCase() : testo
      let size = tit.size, maxW = tit.maxW, pv = righe(T, FT, size * M, maxW * W, '#000', { lead: 0.92 })
      // un titolo lungo non diventa un muro: si stringe finché sta in un terzo della pagina (la parola no: lei è l'immagine)
      while (!tit.parola && (pv.h / H > 0.34 || pv.w / W > maxW + 0.01) && size > 0.028) { size *= 0.9; pv = righe(T, FT, size * M, maxW * W, '#000', { lead: 0.92 }) }
      // la parola che esce dal foglio ne perde al più un pezzo di lettera per lato: deve leggersi
      while (tit.parola && pv.w / W > 1.1 && size > 0.06) { size *= 0.93; pv = righe(T, FT, size * M, maxW * W, '#000', { lead: 0.9 }) }
      while (tit.parola && pv.h / H > 0.4 && size > 0.06) { size *= 0.9; pv = righe(T, FT, size * M, maxW * W, '#000', { lead: 0.9 }) }
      let x0 = tit.x0, y0 = cl(tit.y0, 0.04, 0.96 - pv.h / H)
      if (!tit.parola) x0 = cl(x0, 0.05, 0.95 - pv.w / W)
      else x0 = pv.w / W > 0.92 ? cl(x0, Math.min(0.04, 1.06 - pv.w / W), Math.max(-0.05, 0.96 - pv.w / W)) : cl(x0, -0.04, 1.04 - pv.w / W)
      const R0 = { x0, y0, x1: x0 + pv.w / W, y1: y0 + pv.h / H }
      const v = voce(mini, R0, colori, true, tono.acc, o.ossessione?.tic)
      const fin = righe(T, FT, size * M, maxW * W, v.color, { lead: tit.parola ? 0.88 : 0.92, evid: v.evid, alone: v.alone })
      const bleed = R0.x0 < 0.03 || R0.x1 > 0.97
      rT = mettiTesto(fin.cv, x0, y0, { text: T, color: v.color, size: size * M, font: FT, ruolo: 'titolo' }, tit.rot ?? 0, bleed)
      // la parola enorme: il titolo intero, piccolo, sotto (come «ABBIAMO» con la sua frase)
      const nn = (x: string) => x.toLowerCase().replace(/[^a-zà-ù0-9]+/g, ' ').trim()
      // il titolo intero, piccolo, sotto: solo se in grande c'è davvero una parola (al più tre), un pezzo del titolo
      if (tit.parola && testo.trim().split(/\s+/).length <= 3 && nn(testo).length < nn(o.testi.titolo).length * 0.7) {
        const fz = 0.024 * SC, pr = righe(o.testi.titolo, FL, fz * M, 0.6 * W, '#000'), xx = 0.07, yy = cl(rT.y1 + 0.02, 0.05, 0.95 - pr.h / H)
        const v2 = voce(mini, { x0: xx, y0: yy, x1: xx + pr.w / W, y1: yy + pr.h / H }, colori, false, tono.acc)
        mettiTesto(righe(o.testi.titolo, FL, fz * M, 0.6 * W, v2.color, { alone: v2.alone }).cv, xx, yy, { text: o.testi.titolo, color: v2.color, size: fz * M, font: FL, ruolo: 'corpo' })
      }
    }
    // ── il corpo, la fonte, il numero: piccoli, allineati al titolo, nel posto più calmo; mai troncati ──
    const occupati: Rett[] = testiL.map(l => { const w = l.canvas.width / W, h = l.canvas.height / H; return { x0: l.x - w / 2, y0: l.y - h / 2, x1: l.x + w / 2, y1: l.y + h / 2 } })
    const tocca = (a: Rett, b: Rett) => !(a.x1 + 0.012 < b.x0 || b.x1 + 0.012 < a.x0 || a.y1 + 0.012 < b.y0 || b.y1 + 0.012 < a.y0)
    const posa = (testo: string, F: Face, z: number, maxW: number, ruolo: 'corpo' | 'fonte' | 'numero') => {
      let pr = righe(testo, F, z * M, maxW * W, '#000')
      for (let k = 0; k < 4; k++) {
        const w = pr.w / W, h = pr.h / H, ax = rT ? cl(rT.x0, 0.05, 0.95 - w) : 0.07
        const posti: Rett[] = [{ x0: ax, y0: (rT?.y1 ?? 0.5) + 0.02 }, { x0: ax, y0: (rT?.y0 ?? 0.5) - 0.02 - h }, { x0: 0.06, y0: 0.94 - h }, { x0: 0.94 - w, y0: 0.94 - h }, { x0: 0.06, y0: 0.05 }, { x0: 0.94 - w, y0: 0.05 }]
          .map(q => ({ x0: q.x0, y0: q.y0, x1: q.x0 + w, y1: q.y0 + h })).filter(q => q.x0 >= 0.03 && q.y0 >= 0.03 && q.x1 <= 0.97 && q.y1 <= 0.97 && !occupati.some(oc => tocca(oc, q)))
        const best = posti.map((q, i) => ({ q, v: sotto(mini, q).varia + i * 3 })).sort((a, b) => a.v - b.v)[0]
        if (best) { const v = voce(mini, best.q, colori, false, tono.acc); const R = mettiTesto(righe(testo, F, z * M, maxW * W, v.color, { alone: v.alone }).cv, best.q.x0, best.q.y0, { text: testo, color: v.color, size: z * M, font: F, ruolo }); occupati.push(R); return true }
        z *= 0.9; pr = righe(testo, F, z * M, maxW * W, '#000')
      }
      return false
    }
    if (o.testi.corpo && !(tit.parola && testiL.length > 1)) {
      // mai troncato: intero se ci sta, se no fino alla fine di una frase, se no niente
      let c = o.testi.corpo.trim()
      if (c.length > 420) { const fr = c.slice(0, 420).match(/^[\s\S]*[.!?»](?=\s|$)/); c = fr ? fr[0] : '' }
      const FCo: Face = corsivoSerie ? ((FACES as Record<string, Face>).newsreader ?? FL) : FL
      if (c) posa(c, FCo, (c.length > 260 ? 0.02 : 0.025) * (corsivoSerie ? 1.1 : 1), c.length > 200 ? 0.5 : 0.42, 'corpo')
    }
    if (o.testi.fonte) posa(o.testi.fonte!, FM, 0.013, 0.6, 'fonte')
    // l'apparato: la riga di testa (in mono, piccola, come la testatina di un libro) e la firma in corsivo
    if (o.materia !== false) {
      const testa = `${(o.parolaChiave ?? parolaDi(o.testi.titolo ?? '')).toLowerCase()} — ${o.linguaggio.split(/[+×]/)[0]}`.replace(/^ — /, '')
      if (testa.length > 3 && r() < 0.8) posa(testa, FM, 0.012, 0.5, 'fonte')
      const FC: Face = (FACES as Record<string, Face>).corsivo ?? FL
      if (r() < 0.75) posa(o.firma ?? 'Capitolo', FC, 0.022, 0.3, 'numero')
    }
    if (o.testi.numero) posa(o.testi.numero, FM, 0.015, 0.2, 'numero')
    // la figura davanti alla parola: sopra il titolo, sotto i testi piccoli
    const sheet: Sheet = { ...s0, layers: [...L, ...testiL.filter(l => l.meta?.ruolo === 'titolo'), ...davantiL, ...testiL.filter(l => l.meta?.ruolo !== 'titolo')] }
    // ── l'occhio: la tavola intera, come la vede chi guarda ──
    const m = misuraCanvas(flatten(sheet, 0.25))
    let voto = 0.5, why = ''
    if (C) { const g = giudica(m, C); voto = g.voto; why = percheOcchio(g) }
    // il titolo deve leggersi; la serie non ripete; le ossessioni pesano un po'
    const tl = testiL.find(l => l.meta?.ruolo === 'titolo')
    if (tl) { const b = { x0: tl.x - tl.canvas.width / W / 2, y0: tl.y - tl.canvas.height / H / 2, x1: tl.x + tl.canvas.width / W / 2, y1: tl.y + tl.canvas.height / H / 2 }; const sx = sotto(mini, b); if (ratio(tl.meta!.color, sx.col) < 2.2 && !/evid/.test(JSON.stringify(tl.meta))) voto *= 0.85 }
    if (o.recenti?.slice(-2).includes(schema)) voto *= 0.9
    // l'occhio premia la pagina piena: la ripetizione la riempie per forza. La serie chiede varietà
    if (schema === 'griglia') voto *= o.recenti?.includes('griglia') ? 0.7 : 0.88
    if (schema === 'costellazione') voto *= 0.93
    if (!o.recenti?.includes(schema)) voto *= 1.06
    if (o.ossessione?.schema === schema) voto *= 1.06
    void asp
    return { sheet, voto, perche: why, testi: testiL.map(l => l.id) }
  }
  const provate: { schema: Schema; voto: number; perche: string; sheet: Sheet; testi: string[] }[] = []
  for (const sc of scelte) { try { const p = await prova(sc); if (p) provate.push({ schema: sc, ...p }) } catch { /* una pianta che non regge */ } }
  if (!provate.length) return null
  provate.sort((a, b) => b.voto - a.voto)
  let best = provate[0], velato = ''
  // la velatura: il fondo acceso si tempera verso un fondo delle tavole storiche (quello più vicino di tinta, o il nero
  // e la carta che là sono la regola). Una velatura di colore sopra il fondo e sotto le figure: le figure restano loro.
  // Si tiene solo se l'occhio la preferisce e il titolo si legge ancora
  if (C && o.velatura !== false) { try {
    const TV = await tavolozze()
    if (TV?.fondi.length) {
      const hsv = (h: string) => { const [R, G, B] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), mx = Math.max(R, G, B), mn = Math.min(R, G, B), d = mx - mn
        const hu = d === 0 ? 0 : mx === R ? ((G - B) / d + 6) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4; return { h: hu * 60, s: mx ? d / mx : 0, v: mx } }
      const bg = hsv(best.sheet.bg ?? tono.bg)
      if (bg.s > 0.35) {
        const dist = (x: string) => { const q = hsv(x), dh = Math.min(Math.abs(q.h - bg.h), 360 - Math.abs(q.h - bg.h)) / 180; return dh * 1.4 + Math.abs(q.v - bg.v) + Math.max(0, q.s - 0.6) }
        const vicini = TV.fondi.filter((f: string) => hsv(f).s > 0.12).sort((x, y) => dist(x) - dist(y))
        const cand = [...new Set([vicini[0], vicini[1], TV.fondi.filter((f: string) => hsv(f).v < 0.15)[0], TV.fondi.filter((f: string) => hsv(f).s < 0.12 && hsv(f).v > 0.7)[0]].filter(Boolean))] as string[]
        const sopra = (sh: Sheet) => { let k = 0; while (k < sh.layers.length && !TXT(sh.layers[k]) && sh.layers[k].kind === 'fondo') k++; return k }
        for (const col of cand) for (const [blend, alpha] of [['color', 0.6], ['source-over', 0.5]] as const) {
          const v = newCanvas(W, H), gv = v.getContext('2d')!; gv.fillStyle = col; gv.fillRect(0, 0, W, H)
          const k = sopra(best.sheet), sh: Sheet = { ...best.sheet, layers: [...best.sheet.layers.slice(0, k), { id: pid(), kind: 'velatura', canvas: v, x: 0.5, y: 0.5, scale: Math.max(W, H) / M, rot: 0, alpha, blend: blend as Layer['blend'], nudo: true }, ...best.sheet.layers.slice(k)] }
          const fl = flatten(sh, 0.25), g = giudica(misuraCanvas(fl), C)
          // il titolo si legge ancora?
          const tl = sh.layers.find(l => l.meta?.ruolo === 'titolo'); let legge = true
          if (tl && !/evid/.test(JSON.stringify(tl.meta))) { const mini = flatten({ ...sh, layers: sh.layers.filter(l => !TXT(l)) }, 0.2), bx = { x0: tl.x - tl.canvas.width / W / 2, y0: tl.y - tl.canvas.height / H / 2, x1: tl.x + tl.canvas.width / W / 2, y1: tl.y + tl.canvas.height / H / 2 }; legge = ratio(tl.meta!.color, sotto(mini, bx).col) >= 2.6 }
          const voto = g.voto * (best.voto / Math.max(1e-6, giudica(misuraCanvas(flatten(best.sheet, 0.25)), C).voto))
          if (legge && voto > best.voto + 0.012) { best = { ...best, sheet: sh, voto, perche: percheOcchio(g) }; velato = ` Velatura ${blend === 'color' ? 'di tinta' : 'piena'} verso ${col} (dal corpus).` }
        }
      }
    }
  } catch { /* la velatura è un di più */ } }
  return { materiali: `pagina ${pagina.map(l => l.kind).join('+') || '—'}; figure ${figure.map(f => f.l.kind).join(', ')} [${diario.join('; ')}].${titolato}${velato}`, protagonista: P.cv, sheet: best.sheet, schema: best.schema, voto: best.voto, perche: best.perche, provate: provate.map(p => ({ schema: p.schema, voto: +p.voto.toFixed(3) })), testi: best.testi }
}
