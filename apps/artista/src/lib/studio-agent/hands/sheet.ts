import { fusioneDi } from './stile'
/**
 * Il foglio di lavoro: uno sfondo e una pila di livelli, come fogli sulla
 * scrivania. Ogni gesto produce un nuovo foglio (i canvas già fatti non si
 * toccano), così annullare un gesto costa nulla.
 */

export type Blend = GlobalCompositeOperation

export interface Layer {
  id: string
  kind: string
  canvas: HTMLCanvasElement
  x: number // centro, 0..1
  y: number
  scale: number // rispetto al lato corto del foglio
  rot: number // radianti
  alpha: number
  blend: Blend
  flipX?: boolean
  /** per i testi: cosa c'è scritto, colore e corpo in px del foglio (serve a capire se si legge) */
  meta?: { text: string; color: string; size: number; font?: { family: string; weight: number; italic?: boolean; upper?: boolean }; ruolo?: 'titolo' | 'corpo' | 'fonte' | 'numero' }
  /** come è nato: lo strumento, i suoi parametri e (se ne aveva bisogno) l'immagine su cui ha lavorato. Serve per ridisegnarlo in un altro momento della sua vita (crescita, fase) */
  genera?: { tool: string; p: Record<string, unknown>; fonte?: HTMLCanvasElement }
  /** come si muove: le cose nascono animate; stare ferme è una scelta (tipo 'fermo'), non il caso di partenza */
  moto?: Moto
  /** già scontornato (una tela viva, rifatta a ogni fotogramma): non si riscontorna */
  nudo?: boolean
  /** messo così apposta dalla pianta della tavola (un titolo tagliato al vivo, una figura che esce): il redattore non lo riporta dentro */
  voluto?: boolean
  /** come nasce sulla tavola (la tavola animata, il reel): lo decide chi lo posa, con le regole della tavola.
   *  appare = c'è da subito (la carta, il fondo); stende = si stende da un punto (da, in frazioni del foglio, anche fuori);
   *  traccia = cresce lungo il suo inchiostro; scrive = si scrive riga per riga. gruppo: gli strati dello stesso gruppo
   *  nascono insieme (le ripetizioni di un motivo), sfalsati di poco */
  nasce?: { modo: 'appare' | 'stende' | 'traccia' | 'scrive' | 'mappa'; da?: [number, number]; gruppo?: number; /** con 'mappa': quando arriva ogni punto (grigio 0..1, nelle coordinate della tela dello strato) */ mappa?: HTMLCanvasElement }
}

/** il movimento di un livello, in un anello che si chiude (periodo in secondi, divisore dell'anello): ampiezza in
 *  frazioni (spostamenti e scala) o radianti (rotazione), fase per non muoversi tutti insieme */
export type Moto = { tipo: 'fermo' | 'respiro' | 'deriva' | 'ondeggia' | 'pulsa' | 'scorre' | 'gira'; amp: number; periodo: number; fase: number; perche?: string }
export const ANELLO = 16 // secondi: ogni moto torna al punto di partenza in un anello di 16 s (il post si ripete senza salto)
/** il livello come è al tempo t */
export function muovi(l: Layer, t: number): Layer {
  const m = l.moto; if (!m || m.tipo === 'fermo') return l
  const w = 2 * Math.PI * (t / m.periodo) + m.fase, sn = Math.sin(w), cs = Math.cos(w)
  switch (m.tipo) {
    case 'respiro': return { ...l, scale: l.scale * (1 + m.amp * sn) }
    case 'deriva': return { ...l, x: l.x + m.amp * sn, y: l.y + m.amp * 0.7 * Math.sin(2 * w) }
    case 'ondeggia': return { ...l, rot: l.rot + m.amp * sn }
    case 'pulsa': return { ...l, alpha: l.alpha * (1 - m.amp * (0.5 + 0.5 * sn)) }
    case 'scorre': return { ...l, scale: l.scale * (1 + 2 * m.amp), x: l.x + m.amp * sn, y: l.y + m.amp * cs } // la pelle scivola, un po' più grande perché non si vedano i bordi
    case 'gira': return { ...l, rot: l.rot + 2 * Math.PI * (t / m.periodo) * Math.sign(m.amp || 1) }
  }
  return l
}

export interface Sheet {
  W: number
  H: number
  bg: string
  layers: Layer[]
}

export function newCanvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h))
  return c
}

export const emptySheet = (W: number, H: number, bg: string): Sheet => ({ W, H, bg, layers: [] })

/** un livello entra nella tavola: dentro lo stile della serie, se ce n'è uno (fusioni ammesse) */
export function withLayer(s: Sheet, l: Layer): Sheet { const b = fusioneDi(l.blend) as Blend; return { ...s, layers: [...s.layers, b === l.blend ? l : { ...l, blend: b }] } }
export function replaceLayer(s: Sheet, id: string, patch: Partial<Layer>): Sheet {
  // se cambia l'immagine, la ricetta non la descrive più
  return { ...s, layers: s.layers.map(l => (l.id === id ? { ...l, ...patch, ...(patch.canvas ? { genera: undefined } : {}) } : l)) }
}

export function drawLayer(ctx: CanvasRenderingContext2D, s: Sheet, l0: Layer, t?: number) {
  const l = t === undefined ? l0 : muovi(l0, t)
  const side = Math.min(s.W, s.H) * l.scale
  const k = side / Math.max(l.canvas.width, l.canvas.height)
  ctx.save()
  ctx.globalAlpha = l.alpha
  ctx.globalCompositeOperation = l.blend
  ctx.translate(l.x * s.W, l.y * s.H)
  ctx.rotate(l.rot)
  if (l.flipX) ctx.scale(-1, 1)
  // un fondo pieno ruotato non scopre gli angoli della tavola: si allarga quanto basta a coprirla
  if (l.scale >= 0.99 && Math.abs(Math.sin(l.rot)) > 0.002) { const c = Math.abs(Math.cos(l.rot)), sn = Math.abs(Math.sin(l.rot)), dx = Math.abs(l.x - 0.5) * 2, dy = Math.abs(l.y - 0.5) * 2
    const cov = Math.max((s.W * c + s.H * sn) / s.W, (s.W * sn + s.H * c) / s.H) * (1 + Math.max(dx, dy)); ctx.scale(cov, cov) }
  ctx.scale(k, k)
  const testo = !!l.meta?.text || /testo|tipografia|etichette|firma|piastra/.test(l.kind)
  const cv = testo || l.nudo || l.scale >= 0.99 ? l.canvas : scontorna(l.canvas, s.bg)
  const m = l.moto
  if (t !== undefined && m && m.tipo !== 'fermo' && !testo && l.scale < 0.99) {
    // la cosa non scivola rigida come un foglio incollato: si piega piano, come un ramo al vento; la base resta ferma
    // e la cima si muove di più (il corpo segue; le parti alte arrivano dopo, un'onda che sale)
    const N = 32, hh = cv.height / N, w = 2 * Math.PI * t / Math.max(2, m.periodo) + m.fase, A = cv.width * 0.014 * (m.tipo === 'ondeggia' ? 1.4 : 1)
    for (let j = 0; j < N; j++) { const yc = (j + 0.5) / N, peso = Math.pow(1 - yc, 1.4), dx = A * peso * Math.sin(w - yc * 2.2) + A * 0.25 * peso * Math.sin(2.3 * w + yc * 5)
      ctx.drawImage(cv, 0, j * hh, cv.width, hh + 0.5, -cv.width / 2 + dx, -cv.height / 2 + j * hh, cv.width, hh + 0.5) }
  } else ctx.drawImage(cv, -cv.width / 2, -cv.height / 2)
  ctx.restore()
}

/**
 * Niente rettangoli arbitrari: un elemento (l'albero, un'animazione, uno shader, una foto) sta sulla tavola come
 * elemento, non come la tela su cui è stato disegnato.
 *  - se ha già i bordi trasparenti, resta com'è;
 *  - se ha un fondo di un colore solo che tocca i bordi (la carta su cui è nato), quel fondo si toglie: si parte dai bordi
 *    e si allaga solo il fondo collegato al bordo (il bianco dentro una figura resta), col bordo morbido che segue il
 *    contenuto (alfa che sale con la distanza dal colore del fondo);
 *  - se è una trama che riempie tutto (shader, foto, rumore), non c'è un contorno da trovare: sfuma nella tavola;
 *  - una forma piena di un colore solo (un blocco voluto) resta.
 * Si calcola una volta per tela.
 */
/** un effetto resta nella forma della cosa: non riempie di nuovo il rettangolo della sua tela (un alone breve resta) */
export function nellaForma(out: HTMLCanvasElement, forma: HTMLCanvasElement): HTMLCanvasElement {
  const g = out.getContext('2d'); if (!g || forma.width !== out.width || forma.height !== out.height) return out
  g.save(); g.globalCompositeOperation = 'destination-in'; g.filter = `blur(${Math.max(1, Math.round(out.width / 300))}px)`
  g.drawImage(forma, 0, 0); g.drawImage(forma, 0, 0); g.restore(); return out
}

/** una trama piena (shader, rumore, foto) non ha contorno: si allarga dal centro, uniforme, e si scioglie nel fondo */
function radiale(src: HTMLCanvasElement): HTMLCanvasElement {
  const W = src.width, H = src.height, c = newCanvas(W, H), g = c.getContext('2d')!
  g.drawImage(src, 0, 0)
  g.globalCompositeOperation = 'destination-in'
  g.translate(W / 2, H / 2); g.scale(W / Math.max(W, H), H / Math.max(W, H))
  const R = Math.max(W, H) / 2, gr = g.createRadialGradient(0, 0, 0, 0, 0, R)
  for (let i = 0; i <= 10; i++) { const u = i / 10, v = u < 0.42 ? 1 : 1 - Math.pow((u - 0.42) / 0.58, 1.6); gr.addColorStop(u, `rgba(0,0,0,${Math.max(0, v * v * (3 - 2 * v)).toFixed(3)})`) }
  g.fillStyle = gr; g.fillRect(-R, -R, 2 * R, 2 * R)
  return c
}
const scontornate = new WeakMap<HTMLCanvasElement, { out: HTMLCanvasElement; firma: string }>()
let piccola: CanvasRenderingContext2D | null = null
/** un'impronta di 8×8: se la tela è stata ridisegnata (uno shader che si muove sulla stessa tela) si rifà */
function firma(c: HTMLCanvasElement): string { try { piccola ??= newCanvas(8, 8).getContext('2d', { willReadFrequently: true }); if (!piccola) return ''; piccola.clearRect(0, 0, 8, 8); piccola.drawImage(c, 0, 0, 8, 8); const d = piccola.getImageData(0, 0, 8, 8).data; let h = 0; for (let i = 0; i < d.length; i++) h = (h * 31 + (d[i] >> 3)) | 0; return String(h) } catch { return '' } }
export function scontorna(src: HTMLCanvasElement, carta?: string): HTMLCanvasElement {
  const f = firma(src), v = scontornate.get(src); if (v && v.firma === f) return v.out
  const W = src.width, H = src.height
  let out = src
  if (W >= 8 && H >= 8) {
    let im: ImageData | null = null, base = src
    try { // una tela WebGL (gli shader) non si legge in 2D: se ne fa una copia
      let g = src.getContext('2d', { willReadFrequently: true })
      if (!g) { base = newCanvas(W, H); g = base.getContext('2d', { willReadFrequently: true })!; g.drawImage(src, 0, 0) }
      im = g.getImageData(0, 0, W, H) } catch { im = null } // una tela con un'immagine d'altri non si può leggere: resta com'è
    if (im) { const d = im.data, bordo: number[] = []
      const passo = Math.max(1, Math.floor((W + H) / 400))
      for (let x = 0; x < W; x += passo) bordo.push(x, (H - 1) * W + x)
      for (let y = 0; y < H; y += passo) bordo.push(y * W, y * W + W - 1)
      // un blocco pieno coi bordi mossi (deformato, strappato, ondulato): il suo fondo non tocca i bordi della tela ma il
      // suo profilo; lì si cerca (un albero su trasparente invece è poco pieno e resta com'è)
      if (bordo.filter(p => d[p * 4 + 3] > 200).length <= bordo.length * 0.5) {
        let pieni = 0; for (let p = 0; p < W * H; p += 7) if (d[p * 4 + 3] > 200) pieni++
        if (pieni / (W * H / 7) > 0.45) { bordo.length = 0
          for (let y = 1; y < H - 1; y += passo) for (let x = 1; x < W - 1; x += passo) { const p = y * W + x
            if (d[p * 4 + 3] > 200 && (d[(p - 1) * 4 + 3] < 40 || d[(p + 1) * 4 + 3] < 40 || d[(p - W) * 4 + 3] < 40 || d[(p + W) * 4 + 3] < 40 || d[(p - passo) * 4 + 3] < 40 || d[(p + passo) * 4 + 3] < 40)) bordo.push(p) } } }
      const opachi = bordo.filter(p => d[p * 4 + 3] > 200)
      if (opachi.length > bordo.length * 0.5) {
        const med = [0, 1, 2].map(c => { const xs = opachi.map(p => d[p * 4 + c]).sort((a, b) => a - b); return xs[xs.length >> 1] })
        const dist = (p: number) => Math.abs(d[p * 4] - med[0]) + Math.abs(d[p * 4 + 1] - med[1]) + Math.abs(d[p * 4 + 2] - med[2])
        const uguali = opachi.filter(p => dist(p) < 40).length / opachi.length
        let fatto = false
        // un fondo si toglie solo se è carta (il colore della tavola, o un bianco, grigio, nero): un anello colorato che tocca
        // i bordi (i cerchi concentrici di uno shader) è il motivo stesso, non il suo fondo
        const cr = carta && /^#[0-9a-f]{6}$/i.test(carta) ? [1, 3, 5].map(i => parseInt(carta.slice(i, i + 2), 16)) : null
        const cartaceo = Math.max(...med) - Math.min(...med) < 36 || Math.max(...med) < 72 || (!!cr && Math.abs(cr[0] - med[0]) + Math.abs(cr[1] - med[1]) + Math.abs(cr[2] - med[2]) < 60)
        if (uguali > 0.6 && cartaceo) { // un fondo: allagarlo dai bordi
          const T = 92, vis = new Uint8Array(W * H), pila: number[] = []
          for (const p of bordo) if (d[p * 4 + 3] > 0 && dist(p) < T) { vis[p] = 1; pila.push(p) }
          let n = 0
          while (pila.length) { const p = pila.pop()!; n++; const x = p % W, y = (p - x) / W
            for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1]) if (q >= 0 && !vis[q] && dist(q) < T) { vis[q] = 1; pila.push(q) } }
          // i buchi chiusi dello stesso colore del fondo (tra i rami di un albero, dentro le maglie): piccoli, sono fondo
          // anche loro; grandi (il bianco di un viso, una finestra), sono parte della figura e restano
          const lab = new Uint8Array(W * H)
          for (let p0 = 0; p0 < W * H; p0++) if (!vis[p0] && !lab[p0] && dist(p0) < T) { const comp: number[] = [p0]; lab[p0] = 1
            for (let k = 0; k < comp.length; k++) { const p = comp[k], x = p % W, y = (p - x) / W
              for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1]) if (q >= 0 && !vis[q] && !lab[q] && dist(q) < T) { lab[q] = 1; comp.push(q) } }
            if (comp.length < W * H * 0.03) { for (const p of comp) vis[p] = 1; n += comp.length } }
          const quota = n / (W * H)
          if (quota > 0.02 && quota < 0.995) {
            const c = newCanvas(W, H), cg = c.getContext('2d')!, o = cg.createImageData(W, H); o.data.set(d)
            for (let p = 0; p < W * H; p++) if (vis[p]) { const u = Math.min(1, Math.max(0, (dist(p) - 44) / (T - 44))); o.data[p * 4 + 3] = Math.round(d[p * 4 + 3] * u * u * (3 - 2 * u)) }
            cg.putImageData(o, 0, 0); out = c; fatto = true }
          else if (quota >= 0.995) fatto = true // una forma piena voluta: resta
        }
        if (!fatto && opachi.length > bordo.length * 0.12) out = radiale(base) // una trama che riempie: si espande dal centro e sfuma nella tavola, rotonda (una forma già scontornata resta com'è)
      }
    }
  }
  scontornate.set(src, { out, firma: f }); return out
}

export function flatten(s: Sheet, scale = 1, t?: number): HTMLCanvasElement {
  const c = newCanvas(s.W * scale, s.H * scale)
  const ctx = c.getContext('2d')!
  ctx.scale(scale, scale)
  ctx.fillStyle = s.bg
  ctx.fillRect(0, 0, s.W, s.H)
  for (const l of s.layers) drawLayer(ctx, s, l, t)
  return c
}

/** un livello che copre tutto il foglio (per gesti "a tutta pagina") */
export function fullLayer(s: Sheet, id: string, kind: string, canvas: HTMLCanvasElement, blend: Blend = 'source-over', alpha = 1): Layer {
  return { id, kind, canvas, x: 0.5, y: 0.5, scale: Math.max(s.W, s.H) / Math.min(s.W, s.H), rot: 0, alpha, blend }
}

/**
 * Bordi morbidi: un'immagine che arriva fino al bordo del suo riquadro viene tagliata di netto
 * quando la si appoggia sul foglio. Qui i bordi sfumano (frac = quota del lato che sfuma).
 */
export function sfuma(src: HTMLCanvasElement, frac = 0.12): HTMLCanvasElement {
  const W = src.width, H = src.height
  const c = newCanvas(W, H), g = c.getContext('2d')!
  g.drawImage(src, 0, 0)
  g.globalCompositeOperation = 'destination-in'
  const gx = g.createLinearGradient(0, 0, W, 0)
  gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(frac, 'rgba(0,0,0,1)'); gx.addColorStop(1 - frac, 'rgba(0,0,0,1)'); gx.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = gx; g.fillRect(0, 0, W, H)
  const gy = g.createLinearGradient(0, 0, 0, H)
  gy.addColorStop(0, 'rgba(0,0,0,0)'); gy.addColorStop(frac, 'rgba(0,0,0,1)'); gy.addColorStop(1 - frac, 'rgba(0,0,0,1)'); gy.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = gy; g.fillRect(0, 0, W, H)
  return c
}

/** un rettangolo vuoto: una sagoma di un colore solo che riempie il suo riquadro (copre e non dice niente) */
const vuoti = new WeakMap<HTMLCanvasElement, boolean>()
export function rettangoloVuoto(cv: HTMLCanvasElement): boolean {
  const v = vuoti.get(cv); if (v !== undefined) return v
  const N = 48, t = newCanvas(N, N), g = t.getContext('2d', { willReadFrequently: true })!; g.drawImage(cv, 0, 0, N, N)
  const d = g.getImageData(0, 0, N, N).data
  let n = 0, x0 = N, y0 = N, x1 = -1, y1 = -1, m = [0, 0, 0], m2 = [0, 0, 0]
  for (let i = 0; i < N * N; i++) if (d[i * 4 + 3] > 60) { n++; const x = i % N, y = (i / N) | 0; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); for (let k = 0; k < 3; k++) { m[k] += d[i * 4 + k]; m2[k] += d[i * 4 + k] ** 2 } }
  let r = false
  if (n > N * N * 0.01) {
    const fill = n / ((x1 - x0 + 1) * (y1 - y0 + 1)), std = [0, 1, 2].reduce((a, k) => a + Math.sqrt(Math.max(0, m2[k] / n - (m[k] / n) ** 2)), 0) / 3
    // anche più rettangoli piatti (barre): righe e colonne del riquadro tutte piene o tutte vuote
    let netto = 0, tot = 0
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { tot++; const a = d[(y * N + x) * 4 + 3] > 60, dx = x < x1 ? d[(y * N + x + 1) * 4 + 3] > 60 : a, dy = y < y1 ? d[((y + 1) * N + x) * 4 + 3] > 60 : a; if (a === dx && a === dy) netto++ }
    r = std < 14 && (fill > 0.85 || (netto / tot > 0.93 && fill > 0.3))
  }
  vuoti.set(cv, r); return r
}

/** la ricetta di un segno di muffa (se il canvas ne è uno), da portare nel livello: il reel lo farà ricrescere */
export function generaDi(cv: HTMLCanvasElement): Layer['genera'] | undefined {
  const m = (cv as HTMLCanvasElement & { __muffa?: { seme: number; colore: string; S: number } }).__muffa
  if (m) return { tool: 'muffa', p: { seme: m.seme, colore: m.colore, S: m.S } }
  // i mondi fisici (cristallo, camera) portano la loro ricetta: l'indirizzo
  const q = (cv as HTMLCanvasElement & { __ricetta?: { tool: string; p: Record<string, unknown> } }).__ricetta
  return q ? { tool: q.tool, p: { ...q.p } } : undefined
}
