/**
 * L'impaginazione dei motivi (Cristallo, la camera dei pattern, l'universo di stateyour): un motivo non si butta sulla
 * pagina in un punto a caso, si impagina. Le forme sono quelle della decorazione e dell'editoria:
 *
 *   carta       carta da parati a tutta pagina, il modulo ripetuto a specchio (nessuna giunta) un numero intero di volte
 *   fregio      una fascia orizzontale tra due filetti, su una riga della griglia (testata, terzo, metà, piede)
 *   fasce       due o tre fregi a ritmo regolare
 *   colonna     una fascia verticale su una colonna della griglia
 *   cornice     il motivo come bordo, attorno a un campo vuoto, con il filetto interno
 *   riquadro    un rettangolo della griglia, come un'immagine in pagina, con il suo filetto
 *   medaglione  un cerchio (o un arco) sull'asse, con il doppio filetto
 *   emblema     il modulo una volta sola, sull'asse, alla sezione aurea: il motivo come stemma
 *   meta        mezza pagina (sinistra, destra, sopra, sotto), il bordo netto sulla griglia
 *
 * Tutto sta su una griglia a 12 colonne con i margini; il modulo è un divisore esatto della forma che riempie, così il
 * ritmo chiude. Il motivo si rende alla misura vera del modulo (niente ingrandimenti sfocati).
 */
import { newCanvas } from './sheet'
import { componi } from './componi'
import type { Rnd } from '../core/rng'

export type Forma = 'carta' | 'fregio' | 'fasce' | 'colonna' | 'cornice' | 'riquadro' | 'medaglione' | 'emblema' | 'meta' | 'tappeto' | 'frontespizio' | 'alternato' | 'sovrastampa' | 'anelli' | 'arco' | 'rosone' | 'scacchiera' | 'mezzagoccia' | 'gradiente' | 'riserva' | 'diagonali' | 'composizione'
export interface Impaginazione {
  forma: Forma
  /** la regia della pagina: dove vanno le parole (frazioni), e la fascia a filo che il motivo lascia libera per loro */
  zonaTesto?: { x0: number; y0: number; x1: number; y1: number }
  banda?: [number, number]
  /** quante volte il modulo sta nel lato corto della forma */
  n: number
  /** dove, sulla griglia: riga o colonna (0..1, già agganciata), lato per la metà */
  dove: number
  lato?: 'sinistra' | 'destra' | 'sopra' | 'sotto'
  /** quanto occupa (fascia, cornice, riquadro): frazione del lato corto */
  misura: number
  filetti: boolean
  /** rotazione del motivo dentro la forma: 0, un quarto, o la diagonale */
  giro: 0 | 1 | 2
  /** il margine (frazione del lato corto), quante fasce, lo sbilanciamento: numeri continui, non un catalogo */
  margine?: number; k?: number; sbilancia?: number
  /** fuori griglia, per scelta: la fascia esce dal bordo, la cornice tiene due lati soli, il fregio si inclina */
  libera?: boolean; inclina?: number; lati?: number
  /** il seme dell'assemblaggio procedurale (le composizioni si costruiscono per divisioni, nodo per nodo) */
  seme?: number; pieno?: boolean
}

const SEZ = [0.12, 1 / 3, 0.5, 2 / 3, 0.88]
const pk = <T,>(r: Rnd, a: readonly T[]) => a[Math.floor(r() * a.length)]

/** a tutta pagina (fondo, campo) o come figura: le forme adatte a ciascun ruolo */
export function proponiImpaginazione(r: Rnd, pieno: boolean, o: { pesi?: Record<string, number>; libera?: boolean } = {}): Impaginazione {
  const tutte: Forma[] = pieno ? ['tappeto', 'sovrastampa', 'carta', 'cornice', 'frontespizio', 'meta', 'fasce', 'alternato', 'anelli', 'arco', 'scacchiera', 'mezzagoccia', 'gradiente', 'riserva', 'diagonali', 'rosone', 'composizione', 'composizione', 'composizione'] : ['frontespizio', 'composizione', 'composizione', 'alternato', 'fregio', 'riquadro', 'medaglione', 'emblema', 'colonna', 'fasce', 'anelli', 'rosone', 'riserva', 'arco']
  // le forme pesano col gusto di chi impagina (quello che gli è riuscito torna più spesso), mai a zero
  const w = tutte.map(f => Math.exp(Math.max(-1.5, Math.min(1.5, o.pesi?.[`imp:${f}`] ?? 0))))
  let x = r() * w.reduce((a, b) => a + b, 0), forma = tutte[0]; for (let i = 0; i < tutte.length; i++) if ((x -= w[i]) <= 0) { forma = tutte[i]; break }
  const base = proponiImpaginazione0(r, pieno)
  return { ...base, forma, n: forma === 'carta' || forma === 'sovrastampa' ? 2 + Math.floor(r() * 6) : 1 + Math.floor(r() * 3), dove: r() < 0.6 ? base.dove : 0.1 + r() * 0.8, margine: 0.025 + r() * 0.08, k: 2 + Math.floor(r() * 4), sbilancia: r() < 0.5 ? 0 : (r() - 0.5) * 0.5, seme: Math.floor(r() * 2 ** 31), pieno,
    ...(o.libera ? { libera: true, inclina: (r() - 0.5) * 0.5, lati: 1 + Math.floor(r() * 3) } : {}) }
}
function proponiImpaginazione0(r: Rnd, pieno: boolean): Impaginazione {
  // le forme composte (più motivi insieme) sono le più ricche: pesano di più
  const forma: Forma = pieno ? pk(r, ['tappeto', 'tappeto', 'sovrastampa', 'carta', 'cornice', 'frontespizio', 'meta', 'fasce', 'alternato'] as const) : pk(r, ['frontespizio', 'alternato', 'fregio', 'riquadro', 'medaglione', 'medaglione', 'emblema', 'colonna'] as const)
  return { forma, n: pk(r, forma === 'carta' ? [2, 3, 4, 6] : [1, 2, 3]), dove: pk(r, SEZ), lato: pk(r, ['sinistra', 'destra', 'sopra', 'sotto'] as const), misura: 0.12 + r() * 0.2, filetti: r() < 0.7, giro: r() < 0.7 ? 0 : r() < 0.6 ? 1 : 2 }
}

type Rett = { x: number; y: number; w: number; h: number }
/** la misura del modulo per una forma: serve a rendere il motivo alla risoluzione giusta prima di impaginarlo */
/** le forme che si assemblano con la grammatica (componi.ts): il nome fissa solo la prima mossa */
const PROCEDURALI = new Set<Forma>(['composizione', 'rosone', 'anelli', 'tappeto', 'frontespizio'])
export function modulo(W: number, H: number, imp: Impaginazione): number {
  const m = Math.min(W, H), forme = rettangoli(W, H, imp)
  if (imp.forma === 'carta' || imp.forma === 'sovrastampa') return Math.round(W / imp.n)
  if (PROCEDURALI.has(imp.forma)) return Math.round(m * (0.14 + imp.misura * 0.4))
  if (imp.forma === 'tappeto') return Math.round((W - 2 * m * (0.1 + imp.misura * 0.25)) / Math.max(2, imp.n + 1))
  if (imp.forma === 'frontespizio') return Math.round(m * 0.62 / Math.max(1, imp.n))
  if (imp.forma === 'alternato') return Math.round(m * (0.1 + imp.misura * 0.4))
  if (['anelli', 'arco', 'rosone'].includes(imp.forma)) return Math.round(m * (0.06 + imp.misura * 0.3))
  if (imp.forma === 'scacchiera' || imp.forma === 'mezzagoccia') return Math.round(W / (3 + imp.n + Math.round(imp.misura * 10)))
  if (['gradiente', 'riserva', 'diagonali'].includes(imp.forma)) return Math.round(W / Math.max(2, imp.n + 1))
  if (imp.forma === 'emblema') return Math.round(m * (0.42 + imp.misura))
  if (imp.forma === 'medaglione') return Math.round((forme[0]?.w ?? m * 0.6) / imp.n)
  const r0 = forme[0]; if (!r0) return Math.round(m / 3)
  return Math.round(Math.min(r0.w, r0.h) / imp.n)
}

function rettangoli(W: number, H: number, imp: Impaginazione): Rett[] {
  const m = Math.min(W, H), mg = m * (imp.margine ?? 0.06), col = (W - 2 * mg) / 12, snapY = (y: number) => imp.libera ? y * H : mg + Math.round((y * H - mg) / col) * col
  const sp = Math.max(col, Math.round(m * imp.misura / col) * col)
  switch (imp.forma) {
    case 'fregio': { const y = Math.min(H - mg - sp, Math.max(mg, snapY(imp.dove) - sp / 2)); return [imp.libera ? { x: -W * 0.1, y, w: W * 1.2, h: sp } : { x: mg, y, w: W - 2 * mg, h: sp }] }
    case 'fasce': { // da due a cinque fasce; il ritmo è regolare oppure cresce (ogni intervallo più largo del precedente), e le larghezze possono variare
      const k = imp.k ?? 3, cresce = (imp.sbilancia ?? 0) !== 0, q = cresce ? 1 + Math.abs(imp.sbilancia!) * 2 : 1
      const pesi = Array.from({ length: k - 1 }, (_, i) => Math.pow(q, i)), tot = pesi.reduce((a, b) => a + b, 0) || 1
      let y = mg; const out: Rett[] = []
      for (let i = 0; i < k; i++) { const h = sp * (cresce ? 0.6 + 0.8 * i / Math.max(1, k - 1) : 1); out.push({ x: imp.libera ? 0 : mg, y, w: imp.libera ? W : W - 2 * mg, h }); if (i < k - 1) y += (H - 2 * mg - sp) * pesi[i] / tot }
      return (imp.sbilancia ?? 0) < 0 ? out.map(R => ({ ...R, y: H - R.y - R.h })) : out }
    case 'colonna': { const c = Math.round(imp.dove * 12), w = Math.max(2, Math.round(sp / col)) * col, x = Math.min(W - mg - w, Math.max(mg, mg + c * col - w / 2)); return [{ x, y: mg, w, h: H - 2 * mg }] }
    case 'riquadro': { const w = col * (6 + Math.round(imp.misura * 12)), h = Math.min(H - 2 * mg, w * (imp.giro === 1 ? 1.25 : 0.8)), x = Math.min(W - mg - w, Math.max(mg, (W - w) / 2 + (imp.sbilancia ?? 0) * W)), y = Math.min(H - mg - h, Math.max(mg, snapY(imp.dove) - h / 2)); return [{ x, y, w, h }] }
    case 'medaglione': { const d = Math.min(W - 2 * mg, col * (7 + Math.round(imp.misura * 10))), y = Math.min(H - mg - d, Math.max(mg, snapY(Math.min(0.62, imp.dove)) - d / 2)); return [{ x: (W - d) / 2, y, w: d, h: d }] }
    case 'meta': return [imp.lato === 'sinistra' ? { x: 0, y: 0, w: W / 2, h: H } : imp.lato === 'destra' ? { x: W / 2, y: 0, w: W / 2, h: H } : imp.lato === 'sopra' ? { x: 0, y: 0, w: W, h: H / 2 } : { x: 0, y: H / 2, w: W, h: H / 2 }]
    case 'cornice': return [{ x: 0, y: 0, w: W, h: H }]
    default: return [{ x: 0, y: 0, w: W, h: H }]
  }
}

/** il modulo ripetuto a specchio dentro un rettangolo, allineato al suo centro: le giunte combaciano sempre */
function tessi(g: CanvasRenderingContext2D, mot: HTMLCanvasElement, R: Rett, T: number, giro: 0 | 1 | 2) {
  g.save(); g.beginPath(); g.rect(R.x, R.y, R.w, R.h); g.clip()
  g.translate(R.x + R.w / 2, R.y + R.h / 2); if (giro === 1) g.rotate(Math.PI / 2); if (giro === 2) g.rotate(Math.PI / 4)
  const D = Math.hypot(R.w, R.h) / 2, n = Math.ceil(D / T) + 1
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    g.save(); g.translate(i * T, j * T); g.scale(Math.abs(i) % 2 ? -1 : 1, Math.abs(j) % 2 ? -1 : 1); g.drawImage(mot, -T / 2, -T / 2, T, T); g.restore()
  }
  g.restore()
}

/** dispone il motivo (reso alla misura di `modulo`) secondo l'impaginazione; restituisce una pagina trasparente */
export function impagina(mot: HTMLCanvasElement, W: number, H: number, imp: Impaginazione, colore: string, altri: HTMLCanvasElement[] = [], accento?: string): HTMLCanvasElement {
  if (PROCEDURALI.has(imp.forma)) return componi(mot, altri, W, H, { seme: imp.seme ?? Math.floor((imp.dove * 7919 + imp.misura * 104729 + imp.n) * 1e4), ink: colore, acc: accento ?? colore, radice: imp.forma, pieno: imp.pieno, margine: imp.margine })
  if (['tappeto', 'frontespizio', 'alternato', 'sovrastampa', 'anelli', 'arco', 'rosone', 'scacchiera', 'mezzagoccia', 'gradiente', 'riserva', 'diagonali'].includes(imp.forma)) return composta(mot, altri, W, H, imp, colore, accento ?? colore)
  const out = newCanvas(W, H), g = out.getContext('2d')!, m = Math.min(W, H), T = modulo(W, H, imp), lw = Math.max(1, m * 0.0018)
  const filetto = (R: Rett, dentro = 0) => { if (!imp.filetti) return; g.save(); g.strokeStyle = colore; g.lineWidth = lw; g.strokeRect(R.x - dentro, R.y - dentro, R.w + 2 * dentro, R.h + 2 * dentro); g.restore() }
  if (imp.libera && imp.inclina) { g.translate(W / 2, H / 2); g.rotate(imp.inclina); g.translate(-W / 2, -H / 2) }
  switch (imp.forma) {
    case 'carta': tessi(g, mot, { x: 0, y: 0, w: W, h: H }, T, imp.giro); break
    case 'emblema': { const y = H * 0.382; g.drawImage(mot, W / 2 - T / 2, Math.max(m * 0.06, y - T / 2), T, T); break }
    case 'medaglione': { const R = rettangoli(W, H, imp)[0], cx = R.x + R.w / 2, cy = R.y + R.h / 2, rr = R.w / 2
      g.save(); g.beginPath(); g.arc(cx, cy, rr, 0, Math.PI * 2); g.clip(); tessi(g, mot, R, T, imp.giro); g.restore()
      if (imp.filetti) { g.strokeStyle = colore; g.lineWidth = lw; for (const k of [1, 1.035]) { g.beginPath(); g.arc(cx, cy, rr * k, 0, Math.PI * 2); g.stroke() } }
      break }
    case 'cornice': { const t = Math.round(m * (0.07 + imp.misura * 0.3)), Rs: Rett[] = [{ x: 0, y: 0, w: W, h: t }, { x: 0, y: H - t, w: W, h: t }, { x: 0, y: t, w: t, h: H - 2 * t }, { x: W - t, y: t, w: t, h: H - 2 * t }]
      const Tm = Math.round(t / Math.max(1, Math.round(imp.n / 2)))
      for (const [i, R] of Rs.entries()) if (!imp.libera || i < (imp.lati ?? 4) || (imp.lati === 2 && i === 2)) tessi(g, mot, R, Tm, 0) // libera: la cornice tiene solo alcuni lati
      filetto({ x: t, y: t, w: W - 2 * t, h: H - 2 * t }, -lw * 3)
      break }
    default: for (const R of rettangoli(W, H, imp)) { tessi(g, mot, R, T, imp.giro); if (imp.forma !== 'meta') { filetto(R, lw * 4) } }
  }
  return out
}

export const descriviImpaginazione = (imp: Impaginazione) => ({ carta: 'carta da parati', fregio: 'un fregio tra due filetti', fasce: 'tre fasce a ritmo', colonna: 'una colonna', cornice: 'una cornice attorno al vuoto', riquadro: 'un riquadro in pagina', medaglione: 'un medaglione', emblema: 'un emblema sull\'asse', meta: 'mezza pagina' } as Record<Forma, string>)[imp.forma]

/** ridisegna un motivo in un altro colore (per i bordi e la sovrastampa a due inchiostri) */
function tinta(mot: HTMLCanvasElement, col: string): HTMLCanvasElement {
  const k = newCanvas(mot.width, mot.height), g = k.getContext('2d')!; g.drawImage(mot, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, k.width, k.height); return k
}
/** il modulo ruotato di un quarto (i fregi verticali del tappeto continuano quelli orizzontali) */
function quarto(mot: HTMLCanvasElement): HTMLCanvasElement { const k = newCanvas(mot.height, mot.width), g = k.getContext('2d')!; g.translate(k.width / 2, k.height / 2); g.rotate(Math.PI / 2); g.drawImage(mot, -mot.width / 2, -mot.height / 2); return k }

/** le forme composte: più motivi in un'architettura decorativa (tappeto, frontespizio, fregio alternato, sovrastampa) */
function composta(A: HTMLCanvasElement, altri: HTMLCanvasElement[], W: number, H: number, imp: Impaginazione, ink: string, acc: string): HTMLCanvasElement {
  const B = altri[0] ?? A, C = altri[1] ?? B, out = newCanvas(W, H), g = out.getContext('2d')!, m = Math.min(W, H), lw = Math.max(1, m * 0.0016)
  const riga = (x: number, y: number, w: number, h: number) => { g.save(); g.strokeStyle = ink; g.lineWidth = lw; g.strokeRect(x, y, w, h); g.restore() }
  if (imp.forma === 'tappeto') {
    // campo al centro, bordo principale, due bordure di guardia sottili, rosoni negli angoli: l'architettura di un tappeto
    const b = Math.round(m * (0.08 + imp.misura * 0.3)), gd = Math.round(b * (0.15 + 0.2 * Math.abs(imp.sbilancia ?? 0) * 2)), mg = Math.round(m * (imp.margine ?? 0.035) * 0.6)
    const campo = { x: mg + gd + b + gd, y: mg + gd + b + gd }, cw = W - 2 * campo.x, ch = H - 2 * campo.y
    tessi(g, A, { x: campo.x, y: campo.y, w: cw, h: ch }, Math.round(cw / Math.max(2, imp.n + 1)), imp.giro)
    const Bt = tinta(B, acc), Bq = quarto(Bt), Ct = tinta(C, ink), Cq = quarto(Ct)
    const fascia = (x: number, y: number, w: number, h: number, M: HTMLCanvasElement, Mq: HTMLCanvasElement) => { const vert = h > w; tessi(g, vert ? Mq : M, { x, y, w, h }, Math.min(w, h), 0) }
    // guardie (esterna e interna) e bordo
    const o = mg, i1 = mg + gd, i2 = mg + gd + b
    for (const [d, t, M, Mq] of [[o, gd, Ct, Cq], [i1, b, Bt, Bq], [i2, gd, Ct, Cq]] as [number, number, HTMLCanvasElement, HTMLCanvasElement][]) {
      fascia(d + t, d, W - 2 * d - 2 * t, t, M, Mq); fascia(d + t, H - d - t, W - 2 * d - 2 * t, t, M, Mq)
      fascia(d, d + t, t, H - 2 * d - 2 * t, M, Mq); fascia(W - d - t, d + t, t, H - 2 * d - 2 * t, M, Mq)
    }
    // gli angoli: un rosone (il motivo principale chiuso in un cerchio) dove i bordi si incontrano
    for (const [x, y] of [[i1, i1], [W - i1 - b, i1], [i1, H - i1 - b], [W - i1 - b, H - i1 - b]]) { g.save(); g.beginPath(); g.arc(x + b / 2, y + b / 2, b / 2, 0, Math.PI * 2); g.clip(); g.clearRect(x, y, b, b); g.drawImage(tinta(A, ink), x, y, b, b); g.restore(); g.save(); g.strokeStyle = ink; g.lineWidth = lw; g.beginPath(); g.arc(x + b / 2, y + b / 2, b / 2, 0, Math.PI * 2); g.stroke(); g.restore() }
    for (const d of [o, i1, i2, i2 + gd]) riga(d, d, W - 2 * d, H - 2 * d)
  } else if (imp.forma === 'frontespizio') {
    // un medaglione al centro della pagina (sezione aurea), un fregio sopra e uno sotto, i filetti: il frontespizio
    const mg = Math.round(m * (imp.margine ?? 0.07)), d = Math.round(m * (0.45 + imp.misura)), cx = W / 2 + (imp.sbilancia ?? 0) * W * 0.4, cy = H * (0.38 + imp.dove * 0.2), fh = Math.round(m * (0.07 + imp.misura * 0.15))
    g.save(); g.beginPath(); g.arc(cx, cy, d / 2, 0, Math.PI * 2); g.clip(); tessi(g, A, { x: cx - d / 2, y: cy - d / 2, w: d, h: d }, Math.round(d / Math.max(1, imp.n)), imp.giro); g.restore()
    g.save(); g.strokeStyle = ink; g.lineWidth = lw; for (const k of [1, 1.03, 1.1]) { g.beginPath(); g.arc(cx, cy, d / 2 * k, 0, Math.PI * 2); g.stroke() } g.restore()
    const Bt = tinta(B, acc)
    for (const y of [mg, H - mg - fh]) { tessi(g, Bt, { x: mg, y, w: W - 2 * mg, h: fh }, fh, 0); riga(mg, y - lw * 4, W - 2 * mg, fh + lw * 8) }
  } else if (imp.forma === 'alternato') {
    // fregi orizzontali di due motivi che si alternano (A B A …), separati da una fascia sottile del terzo
    const mg = Math.round(m * 0.06), h = modulo(W, H, imp), gd = Math.round(h * 0.25), n = Math.max(2, Math.floor((H - 2 * mg) / (h + gd)))
    const tot = n * h + (n - 1) * gd, y0 = (H - tot) / 2, At = tinta(A, ink), Bt = tinta(B, acc), Ct = tinta(C, ink)
    for (let i = 0; i < n; i++) { const y = y0 + i * (h + gd); tessi(g, i % 2 ? Bt : At, { x: mg, y, w: W - 2 * mg, h }, h, 0); if (i < n - 1) tessi(g, Ct, { x: mg, y: y + h + gd * 0.2, w: W - 2 * mg, h: gd * 0.6 }, gd * 0.6, 0) }
    riga(mg - lw * 4, y0 - lw * 4, W - 2 * mg + lw * 8, tot + lw * 8)
  } else if (imp.forma === 'anelli' || imp.forma === 'arco') {
    // fregi piegati: anelli concentrici attorno a un centro, o un archivolto sopra un campo di motivo
    const h = modulo(W, H, imp), At = tinta(A, ink), Bt = tinta(B, acc), Ct = tinta(C, ink)
    if (imp.forma === 'anelli') {
      const cx = W / 2 + (imp.sbilancia ?? 0) * W * 0.3, cy = H * (0.35 + imp.dove * 0.3), k = imp.k ?? 3, gap = h * (0.15 + 0.4 * imp.misura)
      let rr = m * 0.12
      for (let i = 0; i < k && rr < Math.hypot(W, H) * 0.6; i++) { const hi = h * (1 + i * 0.25 * (imp.sbilancia ? 1 : 0)); piega(g, i % 2 ? Bt : At, cx, cy, rr, rr + hi, 0, Math.PI * 2); for (const q of [rr, rr + hi]) { g.save(); g.strokeStyle = ink; g.lineWidth = lw; g.beginPath(); g.arc(cx, cy, q, 0, Math.PI * 2); g.stroke(); g.restore() } rr += hi + gap }
      if (imp.filetti) { g.save(); g.beginPath(); g.arc(cx, cy, m * 0.12, 0, Math.PI * 2); g.clip(); tessi(g, Ct, { x: cx - m * 0.12, y: cy - m * 0.12, w: m * 0.24, h: m * 0.24 }, m * 0.12, 0); g.restore() }
    } else {
      const mg = m * (imp.margine ?? 0.06), cx = W / 2, R = (W - 2 * mg) / 2, cy = mg + R + h, base = H - mg
      // il campo dentro l'arco, poi l'archivolto (due fregi), poi gli stipiti
      g.save(); g.beginPath(); g.moveTo(cx - R + h, base); g.lineTo(cx - R + h, cy); g.arc(cx, cy, R - h, Math.PI, 0); g.lineTo(cx + R - h, base); g.closePath(); g.clip(); tessi(g, Ct, { x: 0, y: 0, w: W, h: H }, Math.round((R - h) / Math.max(1, imp.n)), imp.giro); g.restore()
      piega(g, At, cx, cy, R - h, R, Math.PI, Math.PI * 2)
      tessi(g, quarto(At), { x: cx - R, y: cy, w: h, h: base - cy }, h, 0); tessi(g, quarto(At), { x: cx + R - h, y: cy, w: h, h: base - cy }, h, 0)
      g.save(); g.strokeStyle = ink; g.lineWidth = lw; for (const q of [R, R - h]) { g.beginPath(); g.moveTo(cx - q, base); g.lineTo(cx - q, cy); g.arc(cx, cy, q, Math.PI, 0); g.lineTo(cx + q, base); g.stroke() } g.restore()
      void Bt
    }
  } else if (imp.forma === 'rosone') {
    // a raggiera ma continuo: ogni giro è una corona in cui il modulo si piega a spicchio e tocca il vicino a specchio
    // (niente quadrati posati, niente cunei vuoti); giri larghi e guardie sottili alternati, il passo che cresce
    const cx = W / 2 + (imp.sbilancia ?? 0) * W * 0.3, cy = H * (0.4 + imp.dove * 0.2), T0 = modulo(W, H, imp), At = tinta(A, ink), Bt = tinta(B, acc), Ct = tinta(C, ink)
    const r0 = T0 * 0.55
    g.save(); g.beginPath(); g.arc(cx, cy, r0, 0, Math.PI * 2); g.clip(); g.drawImage(At, cx - r0, cy - r0, r0 * 2, r0 * 2); g.restore()
    let rr = r0, i = 0, h = T0 * 0.6, cresce = 1.12 + 0.2 * imp.misura
    const fine = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy))
    while (rr < fine && i < 14) {
      const guardia = i % 2 === 1, hi = guardia ? h * 0.28 : h
      piega(g, guardia ? Ct : (i % 4 === 0 ? Bt : At), cx, cy, rr, rr + hi, 0, Math.PI * 2)
      if (imp.filetti) { g.save(); g.strokeStyle = ink; g.lineWidth = lw; for (const q of [rr, rr + hi]) { g.beginPath(); g.arc(cx, cy, q, 0, Math.PI * 2); g.stroke() } g.restore() }
      rr += hi; if (!guardia) h *= cresce; i++
    }
  } else if (imp.forma === 'scacchiera' || imp.forma === 'mezzagoccia') {
    const T = modulo(W, H, imp), At = tinta(A, ink), Bt = tinta(B, acc), nx = Math.ceil(W / T) + 1, ny = Math.ceil(H / T) + 2
    for (let i = -1; i < nx; i++) for (let j = -1; j < ny; j++) {
      const x = i * T, y = j * T + (imp.forma === 'mezzagoccia' && i % 2 ? T / 2 : 0), pari = (i + j) % 2 === 0
      g.save(); g.translate(x + T / 2, y + T / 2); g.scale(i % 2 ? -1 : 1, 1)
      if (imp.forma === 'scacchiera' && !pari) { g.fillStyle = ink; g.fillRect(-T / 2, -T / 2, T, T); g.globalCompositeOperation = 'destination-out'; g.drawImage(Bt, -T / 2, -T / 2, T, T) } // in negativo
      else g.drawImage(At, -T / 2, -T / 2, T, T) // la mezza goccia è un motivo solo: lo sfalsamento si legge
      g.restore() }
  } else if (imp.forma === 'gradiente') {
    // il modulo rimpicciolisce attraverso la pagina, riga per riga (una prospettiva piatta, un'onda di scala)
    const At = tinta(A, ink), T0 = modulo(W, H, imp), su = (imp.sbilancia ?? 0) >= 0
    let y = su ? H : 0, T = T0, riga = 0
    while ((su ? y > -T : y < H + T) && T > 4 && riga < 80) { const n = Math.ceil(W / T) + 1, off = (W - n * T) / 2; for (let i = 0; i < n; i++) { g.save(); g.translate(off + i * T + T / 2, su ? y - T / 2 : y + T / 2); g.scale(i % 2 ? -1 : 1, riga % 2 ? -1 : 1); g.drawImage(At, -T / 2, -T / 2, T, T); g.restore() } y += su ? -T : T; T *= 0.78 + 0.12 * imp.misura; riga++ }
  } else if (imp.forma === 'riserva') {
    // un blocco pieno d'inchiostro con il motivo scavato (negativo), e fuori il motivo in positivo, più piccolo
    const T = modulo(W, H, imp), At = tinta(A, ink), Bt = tinta(B, acc), mg = m * (imp.margine ?? 0.06)
    tessi(g, Bt, { x: 0, y: 0, w: W, h: H }, Math.round(T * 0.5), imp.giro)
    const tondo = imp.misura > 0.22, w = W - 2 * mg * 2, h = tondo ? w : H * (0.45 + imp.misura), x = (W - w) / 2, y = H * imp.dove * 0.6 + mg
    const blocco = newCanvas(W, H), b = blocco.getContext('2d')!; b.fillStyle = ink; if (tondo) { b.beginPath(); b.arc(W / 2, y + w / 2, w / 2, 0, Math.PI * 2); b.fill() } else b.fillRect(x, y, w, h)
    b.globalCompositeOperation = 'destination-out'; tessi(b, At, { x, y, w, h: tondo ? w : h }, T, imp.giro)
    g.globalCompositeOperation = 'destination-out'; if (tondo) { g.beginPath(); g.arc(W / 2, y + w / 2, w / 2 + lw * 6, 0, Math.PI * 2); g.fill() } else g.fillRect(x - lw * 6, y - lw * 6, w + lw * 12, h + lw * 12)
    g.globalCompositeOperation = 'source-over'; g.drawImage(blocco, 0, 0)
  } else if (imp.forma === 'diagonali') {
    // bande diagonali di due motivi, con un filetto tra l'una e l'altra
    const T = modulo(W, H, imp), At = tinta(A, ink), Bt = tinta(B, acc), D = Math.hypot(W, H), ang = (imp.giro === 1 ? -1 : 1) * Math.PI / 4 * (0.6 + 0.8 * imp.misura)
    g.save(); g.translate(W / 2, H / 2); g.rotate(ang)
    for (let i = -Math.ceil(D / T); i <= Math.ceil(D / T); i++) { tessi(g, i % 2 ? Bt : At, { x: -D / 2, y: i * T, w: D, h: T }, T, 0); g.strokeStyle = ink; g.lineWidth = lw; g.beginPath(); g.moveTo(-D / 2, i * T); g.lineTo(D / 2, i * T); g.stroke() }
    g.restore()
  } else {
    // sovrastampa: due carte da parati in due inchiostri, la seconda girata e a un'altra scala: le trame si incontrano
    const T = Math.round(W / imp.n)
    tessi(g, tinta(A, ink), { x: 0, y: 0, w: W, h: H }, T, imp.giro)
    g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.85
    tessi(g, tinta(B, acc), { x: 0, y: 0, w: W, h: H }, Math.round(T * (imp.n % 2 ? 1.5 : 0.75)), imp.giro === 0 ? 2 : 0)
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1
  }
  return out
}

/**
 * Quanto è succoso un motivo: copertura né vuota né piena, e molto disegno (bordi, incroci) per unità di superficie.
 * Un pattern di pallini radi vale poco, un intreccio fitto ma leggibile vale molto. Serve a scegliere tra più indirizzi.
 */
export function succo(cv: HTMLCanvasElement): number {
  const N = 96, k = newCanvas(N, N), g = k.getContext('2d', { willReadFrequently: true })!; g.drawImage(cv, 0, 0, N, N)
  const d = g.getImageData(0, 0, N, N).data, a = new Float32Array(N * N); let cop = 0
  for (let i = 0; i < N * N; i++) { a[i] = d[i * 4 + 3] / 255; cop += a[i] }
  cop /= N * N; let bordi = 0, dir = new Float32Array(4)
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const gx = a[y * N + x + 1] - a[y * N + x - 1], gy = a[(y + 1) * N + x] - a[(y - 1) * N + x], m = Math.hypot(gx, gy); if (m > 0.25) { bordi++; dir[Math.floor(((Math.atan2(gy, gx) + Math.PI) / Math.PI * 2)) % 4]++ } }
  const e = bordi / (N * N), tot = dir.reduce((s, v) => s + v, 0) || 1, varieta = 1 - Math.max(...dir) / tot // linee in più direzioni: intrecci, non righe
  const campana = Math.exp(-Math.pow((cop - 0.3) / 0.22, 2))
  return e * campana * (0.5 + varieta)
}

/** piega un fregio lungo un arco: la striscia ripetuta a specchio viene posata a fette tangenti (anelli, archivolti) */
function piega(g: CanvasRenderingContext2D, mot: HTMLCanvasElement, cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) {
  const h = r1 - r0, L = Math.abs(a1 - a0) * (r0 + r1) / 2, n = Math.max(1, Math.round(L / h)), T = L / n
  const striscia = newCanvas(Math.ceil(L), Math.ceil(h)), s = striscia.getContext('2d')!
  for (let i = 0; i < n; i++) { s.save(); s.translate(i * T + T / 2, h / 2); s.scale(i % 2 ? -1 : 1, 1); s.drawImage(mot, -T / 2, -h / 2, T, h); s.restore() }
  const fette = Math.ceil(L / 2)
  for (let i = 0; i < fette; i++) { const u = i / fette, a = a0 + (a1 - a0) * u, sx = u * striscia.width, sw = striscia.width / fette + 1
    g.save(); g.translate(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.rotate(a + Math.PI / 2); g.drawImage(striscia, sx, 0, sw, h, 0, -h, sw * (r1 / ((r0 + r1) / 2)) + 0.8, h); g.restore() }
}
