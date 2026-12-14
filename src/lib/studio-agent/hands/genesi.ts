/**
 * La genesi: il reel è la tavola che si fa. Nessun motore separato che ci gira sopra (niente pulsazioni, niente luci,
 * niente sfocature, niente filtri): ogni strato della tavola nasce come è stato disegnato.
 *
 *  - un segno cresce lungo il suo tratto: la crescita parte dalla sua origine (la radice di un albero, il centro di un
 *    rosone, il primo punto di una figura) e corre sull'inchiostro, veloce dove il tratto è continuo, lenta dove deve
 *    saltare un vuoto: una composizione si apre anello per anello, una trama si stende modulo per modulo;
 *  - un fondo pieno c'è già: è la carta;
 *  - le parole si scrivono riga per riga, da sinistra a destra, dopo le figure (la gerarchia della tavola);
 *  - poi la tavola resta, finita, il tempo di leggerla; il taglio cade sul confine di una frase della musica, e la
 *    tavola dopo ricomincia dalla sua carta.
 *
 * L'ordine e i tempi vengono dalla tavola stessa (l'ordine degli strati è quello in cui sono stati posati); la musica dà
 * solo i confini e il passo (le crescite avanzano un poco di più sui colpi di cassa).
 */
import { Muxer, ArrayBufferTarget } from 'mp4-muxer'
import { drawLayer, type Layer, type Sheet } from './sheet'

const TESTO = /testo|tipografia|etichette|firma|piastra/
const RADICE = /crescita|albero|rete|ramo|radice|muffa|flusso/
const Q = 4 // la mappa dei tempi è a un quarto della risoluzione

interface Strato { cv: HTMLCanvasElement; blend: GlobalCompositeOperation; alpha: number; tempi: Float32Array | null; w: number; h: number; t0: number; d: number; testo: boolean }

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

/** le parole: riga per riga (le righe d'inchiostro del riquadro), da sinistra a destra */
function scrittura(a: Float32Array, w: number, h: number): Float32Array {
  const T = new Float32Array(w * h).fill(1), righe: [number, number][] = []
  let dentro = -1; for (let y = 0; y <= h; y++) { let c = 0; if (y < h) for (let x = 0; x < w; x++) c += a[y * w + x] > 0.1 ? 1 : 0; if (c && dentro < 0) dentro = y; if (!c && dentro >= 0) { righe.push([dentro, y]); dentro = -1 } }
  let x0 = w, x1 = 0; for (let i = 0; i < w * h; i++) if (a[i] > 0.1) { const x = i % w; x0 = Math.min(x0, x); x1 = Math.max(x1, x) }
  righe.forEach(([y0, y1], k) => { for (let y = Math.max(0, y0 - 1); y < Math.min(h, y1 + 1); y++) for (let x = 0; x < w; x++) T[y * w + x] = (k + Math.max(0, x - x0) / Math.max(1, x1 - x0)) / righe.length })
  return T
}

function prepara(s: Sheet, W: number, H: number): { strati: Strato[]; carta: HTMLCanvasElement } {
  const k = W / s.W, Hs = Math.round(s.H * k), oy = Math.round((H - Hs) / 2)
  const carta = document.createElement('canvas'); carta.width = W; carta.height = H
  const gc = carta.getContext('2d')!; gc.fillStyle = s.bg; gc.fillRect(0, 0, W, H)
  const strati: Strato[] = []
  for (const l0 of s.layers) {
    const l: Layer = { ...l0, moto: undefined, alpha: 1, blend: 'source-over' }
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H
    const g = cv.getContext('2d', { willReadFrequently: true })!; g.translate(0, oy); g.scale(k, k); drawLayer(g, s, l)
    const testo = !!l0.meta?.text || TESTO.test(l0.kind)
    // la mappa a bassa risoluzione
    const w = Math.ceil(W / Q), h = Math.ceil(H / Q), m = document.createElement('canvas'); m.width = w; m.height = h
    const gm = m.getContext('2d', { willReadFrequently: true })!; gm.drawImage(cv, 0, 0, w, h)
    const d = gm.getImageData(0, 0, w, h).data, a = new Float32Array(w * h); let cop = 0
    for (let i = 0; i < w * h; i++) { a[i] = d[i * 4 + 3] / 255; cop += a[i] > 0.1 ? 1 : 0 }
    cop /= w * h
    // un fondo che copre tutto ed è quasi uniforme è carta: c'è da subito
    if (l0.scale >= 0.99 && cop > 0.95) { let v = 0, mm = 0; for (let i = 0; i < w * h; i += 7) { const L = d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]; mm += L; v += L * L } const n = Math.ceil(w * h / 7); if (v / n - (mm / n) ** 2 < 200) { gc.save(); gc.globalAlpha = l0.alpha; gc.globalCompositeOperation = l0.blend; gc.drawImage(cv, 0, 0); gc.restore(); continue } }
    if (cop < 0.0005) continue
    // l'origine: la radice (il punto più basso) per ciò che cresce, il baricentro per il resto
    let ox = 0, oy2 = 0, sw = 0, basso = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = a[y * w + x]; if (v > 0.1) { ox += x * v; oy2 += y * v; sw += v; if (y > basso) basso = y } }
    const tool = l0.genera?.tool ?? l0.kind, cresce = RADICE.test(tool)
    const origine: [number, number] = cresce ? [ox / sw, basso] : [ox / sw, oy2 / sw]
    strati.push({ cv, blend: l0.blend, alpha: l0.alpha, tempi: testo ? scrittura(a, w, h) : crescita(a, w, h, origine, cresce), w, h, t0: 0, d: 1, testo })
  }
  return { strati, carta }
}

const morbido = (x: number) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)

/** gira il reel: le tavole una dopo l'altra, ognuna si fa e poi resta. `confini` sono gli inizi delle tavole nella musica */
export async function giraGenesi(o: { fogli: Sheet[]; durata: number; confini?: number[]; beat?: number; cassa?: number[]; W?: number; H?: number; FPS?: number; provini?: number[] }): Promise<Blob | HTMLCanvasElement[]> {
  const W = o.W ?? 1080, H = o.H ?? 1920, FPS = o.FPS ?? 30, n = o.fogli.length, beat = o.beat ?? 0.5
  // i confini: dalla musica, o in proporzione a quanto c'è da fare e da leggere
  let inizi = o.confini && o.confini.length === n ? o.confini.slice() : (() => { const p = o.fogli.map(s => 1 + s.layers.length * 0.08 + s.layers.filter(l => l.meta?.text).reduce((a, l) => a + l.meta!.text.split(/\s+/).length, 0) * 0.1), tot = p.reduce((a, b) => a + b, 0); let acc = 0; return p.map(x => { const v = acc / tot * o.durata; acc += x; return Math.round(v / (beat * 4)) * beat * 4 }) })()
  inizi[0] = 0; inizi = inizi.map((v, i) => i ? Math.max(v, inizi[i - 1] + beat * 4) : 0)
  const fini = inizi.map((_, i) => i < n - 1 ? inizi[i + 1] : o.durata)
  const cassa = (o.cassa ?? []).slice().sort((a, b) => a - b)
  // il passo della crescita: il tempo scorre un po' più svelto subito dopo un colpo di cassa (la crescita va a tempo)
  const spinta = (t: number) => { let s = 0; for (const c of cassa) { if (c > t) break; const d = t - c; if (d < beat) s += 0.35 * beat * (1 - Math.exp(-d / (beat * 0.25))); else s += 0.35 * beat } return s }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const g = cv.getContext('2d')!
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
      // i tempi: la costruzione occupa poco più di metà della tavola (mai meno di 2 s, mai più di 6), gli strati si
      // passano il testimone sovrapponendosi; le parole vengono per ultime
      const D = fini[i] - inizi[i], cost = Math.max(2, Math.min(6, D * 0.58)), figure = P.strati.filter(s => !s.testo), parole = P.strati.filter(s => s.testo)
      const fF = parole.length ? 0.72 : 1
      figure.forEach((s, k) => { const passo = cost * fF / Math.max(1, figure.length); s.t0 = k * passo * 0.75; s.d = Math.max(0.8, Math.min(cost * fF - s.t0, passo * 1.9)) })
      parole.forEach((s, k) => { s.t0 = cost * fF * 0.85 + k * 0.35; s.d = Math.max(0.6, Math.min(2.2, cost * 0.4)) })
    }
    const tl = t - inizi[i] + (spinta(t) - spinta(inizi[i])) * 0.5
    g.drawImage(P!.carta, 0, 0)
    for (const s of P!.strati) {
      const p = (tl - s.t0) / s.d
      if (p <= 0) continue
      if (p >= 1.02 || !s.tempi) { g.save(); g.globalAlpha = s.alpha; g.globalCompositeOperation = s.blend; g.drawImage(s.cv, 0, 0); g.restore(); continue }
      // la maschera: arriva tutto ciò il cui tempo è passato, con un bordo di un pixel della mappa (netto a piena risoluzione)
      const q = morbido(p) * 1.02, dd = img.data, T = s.tempi, e = 0.012
      for (let j = 0; j < T.length; j++) { const v = (q - T[j]) / e; dd[j * 4 + 3] = v >= 1 ? 255 : v <= 0 ? 0 : Math.round(v * 255) }
      gk.putImageData(img, 0, 0)
      gt.globalCompositeOperation = 'copy'; gt.drawImage(s.cv, 0, 0); gt.globalCompositeOperation = 'destination-in'; gt.imageSmoothingEnabled = true; gt.drawImage(mk, 0, 0, W, H)
      g.save(); g.globalAlpha = s.alpha; g.globalCompositeOperation = s.blend; g.drawImage(tmp, 0, 0); g.restore()
    }
    if (provini) { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d')!.drawImage(cv, 0, 0); raccolti.push(c); continue }
    const fr = new VideoFrame(cv, { timestamp: Math.round((f * 1e6) / FPS), duration: Math.round(1e6 / FPS) })
    ve!.encode(fr, { keyFrame: f % (FPS * 2) === 0 }); fr.close()
    if (ve!.encodeQueueSize > 6) await new Promise(res => setTimeout(res, 3))
    if (errore) throw errore
  }
  if (provini) return raccolti
  await ve!.flush(); muxer!.finalize()
  return new Blob([muxer!.target.buffer], { type: 'video/mp4' })
}
