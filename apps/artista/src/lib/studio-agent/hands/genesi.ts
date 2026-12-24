/**
 * La genesi: la tavola animata. Non è un motore per i video che gira sopra le tavole: è come la tavola nasce, secondo
 * le sue regole. Ogni strato porta con sé come nasce (`nasce`, deciso da chi lo posa: la grammatica, l'impaginazione);
 * se non lo porta, lo si ricava da che cos'è:
 *
 *  - appare: il fondo, la carta, c'è da subito;
 *  - stende: un campo, una materia, una luce si stendono da un lato, da un angolo o dal centro, col bordo netto;
 *  - traccia: una figura cresce lungo il suo inchiostro, ogni parte dal suo centro (o dalla radice), le parti una dopo
 *    l'altra: un rosone si apre anello per anello, una trama si stende modulo per modulo;
 *  - scrive: le parole riga per riga, svelte (al passo di chi legge, non una lettera alla volta).
 *
 * Gli strati nascono nell'ordine in cui sono stati posati (lo stesso gruppo insieme, sfalsato); quello che ha un tempo
 * suo (uno shader) continua a vivere quando è nato. Niente pulsazioni, luci, sfocature, filtri. La tavola dura quanto
 * serve a farsi e a leggersi, e il reel quanto le sue tavole (non quanto la canzone).
 */
import { Muxer, ArrayBufferTarget } from 'mp4-muxer'
import { drawLayer, flatten, type Layer, type Sheet } from './sheet'
import { rigeneratore } from './animata'
import { rifai, type Registro } from './componi'

const TESTO = /testo|tipografia|etichette|firma|piastra/
const RADICE = /crescita|albero|rete|ramo|radice|muffa|flusso/
const Q = 4 // la mappa dei tempi è a un quarto della risoluzione

interface Strato { reg?: { R: Registro; tela: HTMLCanvasElement; fatti: number }; cv: HTMLCanvasElement; l: Layer; blend: GlobalCompositeOperation; alpha: number; tempi: Float32Array | null; a: Float32Array; lungo: boolean; w: number; h: number; t0: number; d: number; testo: boolean; gruppo: number; parole: number; vive: boolean }

/**
 * la mappa dei tempi di uno strato: quando ogni punto arriva (0..1). Ogni parte connessa (un rosone, un ramo, una
 * cella della trama) si disegna dal suo centro lungo il suo inchiostro, e ci mette lo stesso tempo delle altre; le parti
 * partono una dopo l'altra, dalla più vicina all'origine dello strato alla più lontana (la trama si stende).
 */
function crescita(a: Float32Array, w: number, h: number, origine: [number, number], radice = false): Float32Array {
  const N = w * h, ink = new Uint8Array(N); for (let i = 0; i < N; i++) ink[i] = a[i] > 0.1 ? 1 : 0
  // le parti: inchiostro connesso (con un pixel di tolleranza, i tratti spezzati da un niente restano una parte)
  const lab = new Int32Array(N).fill(-1), parti: { px: number[]; cx: number; cy: number }[] = []
  for (let i0 = 0; i0 < N; i0++) { if (!ink[i0] || lab[i0] >= 0) continue
    const id = parti.length, px: number[] = [], st = [i0]; lab[i0] = id
    while (st.length) { const i = st.pop()!; px.push(i); const x = i % w, y = (i - x) / w
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X; if (ink[j] && lab[j] < 0) { lab[j] = id; st.push(j) } } }
    let cx = 0, cy = 0; for (const i of px) { cx += i % w; cy += Math.floor(i / w) } parti.push({ px, cx: cx / px.length, cy: cy / px.length }) }
  const T = new Float32Array(N)
  if (!parti.length) return T
  const D = new Float64Array(N).fill(Infinity), heap: number[] = [], hd: number[] = []
  const push = (i: number, d: number) => { heap.push(i); hd.push(d); let k = heap.length - 1; while (k) { const p = (k - 1) >> 1; if (hd[p] <= hd[k]) break; const t1 = heap[p]; heap[p] = heap[k]; heap[k] = t1; const t2 = hd[p]; hd[p] = hd[k]; hd[k] = t2; k = p } }
  const pop = (): number => { const i = heap[0], li = heap.pop()!, ld = hd.pop()!; if (heap.length) { heap[0] = li; hd[0] = ld; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && hd[l] < hd[m]) m = l; if (r < heap.length && hd[r] < hd[m]) m = r; if (m === k) break; const t1 = heap[m]; heap[m] = heap[k]; heap[k] = t1; const t2 = hd[m]; hd[m] = hd[k]; hd[k] = t2; k = m } } return i }
  // il seme di ogni parte: il suo punto più vicino al centro (la radice, il punto più basso, per ciò che cresce)
  const ritardo: number[] = []
  for (const P of parti) {
    let best = P.px[0], bd = Infinity
    for (const i of P.px) { const x = i % w, y = (i - x) / w, d = radice ? -y * 1000 + Math.abs(x - P.cx) : (x - P.cx) ** 2 + (y - P.cy) ** 2; if (d < bd) { bd = d; best = i } }
    D[best] = 0; push(best, 0); ritardo.push(Math.hypot(P.cx - origine[0], P.cy - origine[1]))
  }
  const V = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]]
  while (heap.length) { const d = hd[0], i = pop(); if (d > D[i]) continue; const x = i % w, y = (i - x) / w
    for (const [dx, dy, c] of V) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X; if (lab[j] !== lab[i]) continue; const nd = d + c; if (nd < D[j]) { D[j] = nd; push(j, nd) } } }
  const mxP = parti.map(P => { let m = 0; for (const i of P.px) if (D[i] < Infinity && D[i] > m) m = D[i]; return m || 1 })
  const mxR = Math.max(...ritardo) || 1, molte = parti.filter(P => P.px.length > 6).length > 1
  // quanto del tempo va nello stendersi delle parti e quanto nel disegnarsi di ciascuna
  const kR = molte ? 0.55 : 0
  for (let p = 0; p < parti.length; p++) for (const i of parti[p].px) T[i] = kR * ritardo[p] / mxR + (1 - kR) * Math.min(1, D[i] / mxP[p])
  return T
}

/** stendersi da un punto: il tempo è la distanza da lì (un fronte netto che attraversa lo strato) */
function stesura(w: number, h: number, da: [number, number], oy: number, Hs: number): Float32Array {
  const T = new Float32Array(w * h), px = da[0] * w, py = (oy + da[1] * Hs) / Q
  let mx = 0; for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) mx = Math.max(mx, Math.hypot(x - px, y - py))
  let mn = Infinity; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.hypot(x - px, y - py); T[y * w + x] = d; if (d < mn) mn = d }
  for (let i = 0; i < T.length; i++) T[i] = (T[i] - mn) / Math.max(1, mx - mn)
  return T
}

/** le parole: riga per riga (le righe d'inchiostro del riquadro), da sinistra a destra */
function scrittura(a: Float32Array, w: number, h: number): Float32Array {
  const T = new Float32Array(w * h).fill(1), righe: [number, number][] = []
  let dentro = -1; for (let y = 0; y <= h; y++) { let c = 0; if (y < h) for (let x = 0; x < w; x++) c += a[y * w + x] > 0.1 ? 1 : 0; if (c && dentro < 0) dentro = y; if (!c && dentro >= 0) { righe.push([dentro, y]); dentro = -1 } }
  let x0 = w, x1 = 0; for (let i = 0; i < w * h; i++) if (a[i] > 0.1) { const x = i % w; x0 = Math.min(x0, x); x1 = Math.max(x1, x) }
  righe.forEach(([y0, y1], k) => { for (let y = Math.max(0, y0 - 1); y < Math.min(h, y1 + 1); y++) for (let x = 0; x < w; x++) T[y * w + x] = (k + Math.max(0, x - x0) / Math.max(1, x1 - x0)) / righe.length })
  return T
}

function prepara(s: Sheet, W: number, H: number): { strati: Strato[]; carta: HTMLCanvasElement } {
  // la tavola riempie il fotogramma per larghezza; se è più corta (una tavola 4:5 in un reel 9:16) sta al centro sulla sua carta
  const k = W / s.W, Hs = Math.round(s.H * k), oy = Math.round((H - Hs) / 2)
  const carta = document.createElement('canvas'); carta.width = W; carta.height = H
  const gc = carta.getContext('2d')!; gc.fillStyle = s.bg; gc.fillRect(0, 0, W, H)
  // sopra e sotto la tavola, il colore dei suoi bordi (non il colore di fondo dichiarato, che può non vedersi): la tavola
  // continua nel fotogramma invece di stare tra due fasce di un altro colore
  if (oy > 0) try { const f = flatten(s, 0.1), fg = f.getContext('2d', { willReadFrequently: true })!, bordo = (y: number) => { const d = fg.getImageData(0, y, f.width, 1).data; let R = 0, G = 0, B = 0; for (let i = 0; i < d.length; i += 4) { R += d[i]; G += d[i + 1]; B += d[i + 2] } const n = d.length / 4; return `rgb(${Math.round(R / n)},${Math.round(G / n)},${Math.round(B / n)})` }
    gc.fillStyle = bordo(0); gc.fillRect(0, 0, W, oy + 2); gc.fillStyle = bordo(f.height - 1); gc.fillRect(0, oy + Hs - 2, W, H - oy - Hs + 2) } catch { /* resta il fondo */ }
  const strati: Strato[] = []
  s.layers.forEach((l0, idx) => {
    const l: Layer = { ...l0, moto: undefined, alpha: 1, blend: 'source-over' }
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H
    const g = cv.getContext('2d', { willReadFrequently: true })!; g.translate(0, oy); g.scale(k, k); drawLayer(g, s, l)
    const testo = !!l0.meta?.text || TESTO.test(l0.kind)
    const w = Math.ceil(W / Q), h = Math.ceil(H / Q), m = document.createElement('canvas'); m.width = w; m.height = h
    const gm = m.getContext('2d', { willReadFrequently: true })!; gm.drawImage(cv, 0, 0, w, h)
    const d = gm.getImageData(0, 0, w, h).data, a = new Float32Array(w * h); let cop = 0
    for (let i = 0; i < w * h; i++) { a[i] = d[i * 4 + 3] / 255; cop += a[i] > 0.1 ? 1 : 0 }
    cop /= w * h
    if (cop < 0.0005) return
    // come nasce: quello che dice lo strato; altrimenti un fondo pieno quasi uniforme è carta, un altro fondo si stende,
    // le parole si scrivono, il resto traccia
    let modo = l0.nasce?.modo
    const mp = l0.nasce?.mappa
    if (modo === 'mappa' && !(typeof HTMLCanvasElement !== 'undefined' && mp instanceof HTMLCanvasElement && mp.width === l0.canvas.width && mp.height === l0.canvas.height)) modo = 'traccia'
    if (!modo) {
      if (testo) modo = 'scrive'
      else if (l0.scale >= 0.99 && cop > 0.95) { let v = 0, mm = 0, n = 0; for (let i = 0; i < w * h; i += 7) { const L = d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]; mm += L; v += L * L; n++ } modo = v / n - (mm / n) ** 2 < 200 || idx === 0 ? 'appare' : 'stende' }
      else modo = 'traccia'
    }
    if (modo === 'appare') { gc.save(); gc.globalAlpha = l0.alpha; gc.globalCompositeOperation = l0.blend; gc.drawImage(cv, 0, 0); gc.restore(); return }
    let tempi: Float32Array
    if (modo === 'mappa') {
      // l'arte impaginata porta con sé come si è fatta: la mappa dei tempi dei suoi strati, posata come lei
      const c2 = document.createElement('canvas'); c2.width = w; c2.height = h; const g2 = c2.getContext('2d', { willReadFrequently: true })!
      g2.scale(1 / Q, 1 / Q); g2.translate(0, oy); g2.scale(k, k); drawLayer(g2, s, { ...l, canvas: mp!, nudo: true })
      const d2 = g2.getImageData(0, 0, w, h).data; tempi = new Float32Array(w * h)
      for (let i = 0; i < w * h; i++) tempi[i] = d2[i * 4 + 3] > 20 ? d2[i * 4] / 255 : 1
    } else if (modo === 'scrive') tempi = scrittura(a, w, h)
    else if (modo === 'stende') tempi = stesura(w, h, l0.nasce?.da ?? [idx % 2 ? 1.05 : -0.05, -0.05], oy, Hs)
    else {
      let ox = 0, oy2 = 0, sw = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = a[y * w + x]; if (v > 0.1) { ox += x * v; oy2 += y * v; sw += v } }
      tempi = crescita(a, w, h, [ox / sw, oy2 / sw], RADICE.test(l0.genera?.tool ?? l0.kind))
    }
    const parole = testo ? (l0.meta?.text ?? '').split(/\s+/).filter(Boolean).length : 0
    // una composizione che ha il registro dei suoi gesti si disegna gesto per gesto (sulla sua tela, che poi si posa)
    const R = (l0.canvas as HTMLCanvasElement & { registro?: Registro }).registro
    const reg = R && R.W === l0.canvas.width && R.H === l0.canvas.height ? { R, tela: Object.assign(document.createElement('canvas'), { width: R.W, height: R.H }), fatti: 0 } : undefined
    strati.push({ reg, cv, l: l0, blend: l0.blend, alpha: l0.alpha, tempi, a, lungo: modo === 'mappa', w, h, t0: 0, d: 1, testo: modo === 'scrive', gruppo: l0.nasce?.gruppo ?? 1000 + idx, parole, vive: l0.genera?.tool === 'shader' })
  })
  return { strati, carta }
}

/** quanto dura una tavola: farsi (1.0–2.2 s, più strati più tempo) e leggersi (le sue parole, al passo di chi legge) */
export function durataTavola(s: Sheet): number {
  const corpo = s.layers.filter(l => !l.meta?.text && !TESTO.test(l.kind)).length, parole = s.layers.filter(l => l.meta?.text).reduce((a, l) => a + l.meta!.text.split(/\s+/).filter(Boolean).length, 0)
  return Math.max(2.6, Math.min(5.6, 1.5 + Math.min(0.8, corpo * 0.1) + 0.3 + parole * 0.13))
}

/** i tempi di una tavola che dura D secondi: la costruzione nei primi 1.6–3.4 s, gruppo dopo gruppo (gli strati di un
 *  gruppo insieme, sfalsati); le parole quando le figure sono quasi fatte, svelte; poi la tavola resta, finita.
 *  Un disegno che si fa gesto per gesto (o un'arte impaginata che porta i suoi tempi) occupa quasi tutta la tavola */
function programma(strati: Strato[], D: number) {
  const cost = Math.max(1.0, Math.min(2.2, D * 0.45)), figure = strati.filter(s => !s.testo), parole = strati.filter(s => s.testo)
  const gruppi = [...new Set(figure.map(s => s.gruppo))], fF = parole.length ? 0.8 : 1, passo = cost * fF / Math.max(1, gruppi.length)
  figure.forEach(s => { const gi = gruppi.indexOf(s.gruppo), nel = figure.filter(x => x.gruppo === s.gruppo), j = nel.indexOf(s); s.t0 = gi * passo * 0.7 + j * Math.min(0.12, passo * 0.5 / nel.length); s.d = Math.max(0.7, passo * 1.6) })
  for (const s of figure) if (s.reg || s.lungo) { s.d = Math.max(2.2, D - s.t0 - Math.min(1.4, D * 0.18)) }
  let tp = cost * fF * 0.75
  parole.forEach(s => { s.t0 = tp; s.d = Math.max(0.25, Math.min(0.8, s.parole * 0.045)); tp += s.d * 0.5 })
}

/** quando arriva ogni punto di uno strato che si disegna gesto per gesto (rifacendo i gesti a pezzi) */
function tempiRegistro(st: Strato, s: Sheet, w: number, h: number): Float32Array {
  const R = st.reg!.R, K = 24, tela = document.createElement('canvas'); tela.width = R.W; tela.height = R.H
  const m = document.createElement('canvas'); m.width = w; m.height = h; const gm = m.getContext('2d', { willReadFrequently: true })!
  const T = new Float32Array(w * h).fill(1), fatto = new Uint8Array(w * h); let da = 0
  for (let k = 1; k <= K; k++) {
    const q = k / K, meta = R.peso[R.gesti.length] * (1 - Math.pow(1 - q, 1.6)); let fino = da; while (fino < R.gesti.length && R.peso[fino] <= meta) fino++
    if (k === K) fino = R.gesti.length
    if (fino > da) { rifai(tela.getContext('2d')!, R, da, fino); da = fino }
    gm.clearRect(0, 0, w, h); gm.save(); gm.scale(w / s.W, h / s.H); drawLayer(gm, s, { ...st.l, canvas: tela, moto: undefined, alpha: 1, blend: 'source-over', nudo: true }); gm.restore()
    const d = gm.getImageData(0, 0, w, h).data
    for (let i = 0; i < w * h; i++) if (!fatto[i] && st.a[i] > 0.1 && d[i * 4 + 3] / 255 >= st.a[i] * 0.5) { fatto[i] = 1; T[i] = q }
  }
  return T
}

/** la mappa dei tempi di un'intera tavola (grigio: 0 subito, bianco per ultimo), alla risoluzione delle mappe: serve
 *  quando la tavola diventa l'arte di un'impaginazione, perché lì dentro continui a farsi come si è fatta */
export function mappaTempi(s: Sheet): HTMLCanvasElement {
  const P = prepara(s, s.W, s.H), D = durataTavola(s); programma(P.strati, D)
  const w = Math.ceil(s.W / Q), h = Math.ceil(s.H / Q), G = new Float32Array(w * h)
  for (const st of P.strati) {
    if (st.testo) continue
    const loc = st.reg ? tempiRegistro(st, s, w, h) : st.tempi
    for (let i = 0; i < w * h; i++) if (st.a[i] > 0.1) { const v = st.t0 + (loc ? loc[i] : 0) * st.d; if (v > G[i]) G[i] = v }
  }
  let mx = 0; for (const v of G) if (v > mx) mx = v
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!, im = g.createImageData(w, h)
  for (let i = 0; i < w * h; i++) { const v = Math.round((G[i] / (mx || 1)) * 255); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255 }
  g.putImageData(im, 0, 0)
  return c
}

const morbido = (x: number) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)

/** gira il reel: le tavole una dopo l'altra, ognuna si fa e poi resta. `confini` sono gli inizi delle tavole nella musica */
export async function giraGenesi(o: { fogli: Sheet[]; durata: number; confini?: number[]; beat?: number; cassa?: number[]; W?: number; H?: number; FPS?: number; provini?: number[] }): Promise<Blob | HTMLCanvasElement[]> {
  const W = o.W ?? 1080, H = o.H ?? 1920, FPS = o.FPS ?? 30, n = o.fogli.length, beat = o.beat ?? 0.5
  // il reel dura quanto le sue tavole, non quanto la canzone: se la musica è più lunga, si taglia
  const servono = o.fogli.reduce((acc, f) => acc + durataTavola(f), 0)
  const durata = Math.min(o.durata, Math.max(8, servono)), corto = durata < o.durata - 0.5
  o = { ...o, durata, confini: corto && o.confini && o.confini[o.confini.length - 1] > durata - 3 ? undefined : o.confini }
  const rig = rigeneratore()
  // i confini: dalla musica, o in proporzione a quanto c'è da fare e da leggere
  let inizi = o.confini && o.confini.length === n ? o.confini.slice() : (() => { const p = o.fogli.map(durataTavola), tot = p.reduce((a, b) => a + b, 0); let acc = 0; return p.map(x => { const v = acc / tot * o.durata; acc += x; return Math.round(v / (beat * 4)) * beat * 4 }) })()
  // nessuna tavola sta ferma molto più di quanto le serve: se i confini della musica gliene danno troppo, si ridistribuisce
  { const fn = inizi.map((v, i) => (i < n - 1 ? inizi[i + 1] : o.durata) - v), bisogno = o.fogli.map(durataTavola)
    if (fn.some((x, i) => x > bisogno[i] * 1.35 + beat * 4 || x < bisogno[i] * 0.6)) { let acc = 0; inizi = bisogno.map(b => { const v = Math.round(acc / (beat * 4)) * beat * 4; acc += b; return v }); o = { ...o, durata: Math.min(o.durata, acc) } } }
  inizi[0] = 0; inizi = inizi.map((v, i) => i ? Math.max(v, inizi[i - 1] + beat * 4) : 0)
  const fini = inizi.map((_, i) => i < n - 1 ? inizi[i + 1] : o.durata)
  const cassa = (o.cassa ?? []).slice().sort((a, b) => a - b)
  // il passo della crescita: il tempo scorre un po' più svelto subito dopo un colpo di cassa (la crescita va a tempo)
  const spinta = (t: number) => { let s = 0; for (const c of cassa) { if (c > t) break; const d = t - c; if (d < beat) s += 0.35 * beat * (1 - Math.exp(-d / (beat * 0.25))); else s += 0.35 * beat } return s }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const g = cv.getContext('2d')!
  // la tavola finita non sta ferma come un fermo-immagine: la camera le si avvicina piano per tutta la sua durata (un respiro,
  // non uno zoom), e a ogni colpo di cassa, quando è fatta, le dà una spinta di un niente
  const out = document.createElement('canvas'); out.width = W; out.height = H; const go = out.getContext('2d')!
  const respiro = (t: number, i: number) => { const D = Math.max(0.5, fini[i] - inizi[i]), u = Math.min(1, Math.max(0, (t - inizi[i]) / D))
    let k = 1 + 0.06 * (u * u * (3 - 2 * u)); const fatta = (t - inizi[i]) > Math.min(2.2, D * 0.45) + 0.2
    if (fatta) { let ul = -1; for (const c of cassa) { if (c > t) break; ul = c } if (ul >= inizi[i]) k += 0.014 * Math.exp(-(t - ul) / (beat * 0.25)) }
    return k }
  const posa = (t: number, i: number) => { const k = respiro(t, i); go.fillStyle = '#000'; go.fillRect(0, 0, W, H); go.imageSmoothingQuality = 'high'; go.drawImage(cv, (W - W * k) / 2, (H - H * k) / 2, W * k, H * k); return out }
  const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; const gt = tmp.getContext('2d')!
  const w = Math.ceil(W / Q), h = Math.ceil(H / Q), mk = document.createElement('canvas'); mk.width = w; mk.height = h; const gk = mk.getContext('2d')!, img = gk.createImageData(w, h)
  const provini = o.provini ? new Set(o.provini.map(t => Math.round(t * FPS))) : null, raccolti: HTMLCanvasElement[] = []
  const muxer = provini ? null : new Muxer({ target: new ArrayBufferTarget(), video: { codec: 'avc', width: W, height: H, frameRate: FPS }, fastStart: 'in-memory' })
  let errore: unknown = null
  const ve = provini ? null : new VideoEncoder({ output: (ch, m) => muxer!.addVideoChunk(ch, m), error: e => { errore = e } })
  ve?.configure({ codec: 'avc1.640028', width: W, height: H, bitrate: 14_000_000, framerate: FPS })
  let cur = -1, P: ReturnType<typeof prepara> | null = null
  for (let f = 0; f < Math.round(o.durata * FPS); f++) {
    if (provini && !provini.has(f)) continue
    const t = f / FPS
    let i = 0; while (i < n - 1 && t >= inizi[i + 1]) i++
    if (i !== cur) {
      cur = i; P = prepara(o.fogli[i], W, H)
      programma(P.strati, fini[i] - inizi[i])
    }
    const tl = t - inizi[i] + (spinta(t) - spinta(inizi[i])) * 0.5
    g.drawImage(P!.carta, 0, 0)
    for (const s of P!.strati) {
      const p = (tl - s.t0) / s.d
      if (p <= 0) continue
      if (s.reg) {
        const q = Math.min(1, p), meta = s.reg.R.peso[s.reg.R.gesti.length] * (1 - Math.pow(1 - q, 1.6))
        let fino = s.reg.fatti; while (fino < s.reg.R.gesti.length && s.reg.R.peso[fino] <= meta) fino++
        if (q >= 1) fino = s.reg.R.gesti.length
        if (fino > s.reg.fatti) { rifai(s.reg.tela.getContext('2d')!, s.reg.R, s.reg.fatti, fino); s.reg.fatti = fino }
        const S = o.fogli[i], k = W / S.W; g.save(); g.translate(0, Math.round((H - S.H * k) / 2)); g.scale(k, k); drawLayer(g, S, { ...s.l, canvas: s.reg.tela, moto: undefined, nudo: true }); g.restore()
        continue
      }
      if (p >= 1.02 && s.vive) { // ciò che ha un tempo suo continua a vivere: lo shader gira col suo istante
        const c = await rig(o.fogli[i], s.l, 1, tl).catch(() => null)
        if (c) { const S = o.fogli[i], k = W / S.W; g.save(); g.translate(0, Math.round((H - S.H * k) / 2)); g.scale(k, k); drawLayer(g, S, { ...s.l, canvas: c, moto: undefined, nudo: true }); g.restore(); continue }
      }
      if (p >= 1.02 || !s.tempi) { g.save(); g.globalAlpha = s.alpha; g.globalCompositeOperation = s.blend; g.drawImage(s.cv, 0, 0); g.restore(); continue }
      // la maschera: arriva tutto ciò il cui tempo è passato, con un bordo di un pixel della mappa (netto a piena risoluzione)
      const q = morbido(p) * 1.02, dd = img.data, T = s.tempi, e = 0.012
      for (let j = 0; j < T.length; j++) { const v = (q - T[j]) / e; dd[j * 4 + 3] = v >= 1 ? 255 : v <= 0 ? 0 : Math.round(v * 255) }
      gk.putImageData(img, 0, 0)
      gt.globalCompositeOperation = 'copy'; gt.drawImage(s.cv, 0, 0); gt.globalCompositeOperation = 'destination-in'; gt.imageSmoothingEnabled = true; gt.drawImage(mk, 0, 0, W, H)
      g.save(); g.globalAlpha = s.alpha; g.globalCompositeOperation = s.blend; g.drawImage(tmp, 0, 0); g.restore()
    }
    const quadro = posa(t, i)
    if (provini) { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d')!.drawImage(quadro, 0, 0); raccolti.push(c); continue }
    const fr = new VideoFrame(quadro, { timestamp: Math.round((f * 1e6) / FPS), duration: Math.round(1e6 / FPS) })
    ve!.encode(fr, { keyFrame: f % (FPS * 2) === 0 }); fr.close()
    if (ve!.encodeQueueSize > 6) await new Promise(res => setTimeout(res, 3))
    if (errore) throw errore
  }
  if (provini) return raccolti
  await ve!.flush(); muxer!.finalize()
  return new Blob([muxer!.target.buffer], { type: 'video/mp4' })
}
