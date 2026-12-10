/**
 * Il quadro diventa codice. Dalla lettura (leggere.ts: zone, colori, piani, trama) ogni zona diventa uno STRATO: un tracciato
 * semplificato con il suo colore, la sua profondità e la sua trama. La scena è un elenco di numeri: spostare una cosa è cambiare
 * un numero, dipingere il cielo di arancione è cambiare un colore. Lo stesso codice si rende in stili diversi (piatto, carta
 * ritagliata con le ombre, solo linea, con la trama della superficie, esploso come una pila di strati). I pixel erano solo il
 * formato: il codice è quello che si continua a modificare.
 */
import { newCanvas } from './sheet'
import type { Lettura } from './leggere'

type Pt = [number, number]
export type Strato = { id: number; nome: string; path: Pt[]; colore: string; profondita: number; piano: number; trama: number; direzione: number; area: number; nascosto?: boolean; dx?: number; dy?: number; scala?: number }
export type Scena = { strati: Strato[]; sfondo: string; mosse: string[] }
export type Stile = 'piatto' | 'carta' | 'linea' | 'trama' | 'esploso'

/** semplificare un contorno (Douglas-Peucker): tiene i punti che contano */
export function semplifica(p: Pt[], eps = 0.004): Pt[] {
  if (p.length < 4) return p
  const dp = (a: number, b: number, out: Pt[]) => { let m = -1, md = 0; const [x1, y1] = p[a], [x2, y2] = p[b], L = Math.hypot(x2 - x1, y2 - y1) || 1e-9
    for (let i = a + 1; i < b; i++) { const d = Math.abs((x2 - x1) * (y1 - p[i][1]) - (x1 - p[i][0]) * (y2 - y1)) / L; if (d > md) { md = d; m = i } }
    if (md > eps && m > 0) { dp(a, m, out); out.push(p[m]); dp(m, b, out) } }
  const out: Pt[] = [p[0]]; dp(0, p.length - 1, out); out.push(p[p.length - 1]); return out
}

/** dalla lettura alla scena: uno strato per zona, dal fondo al primo piano */
export function vettorizza(L: Lettura): Scena {
  const { ox, oy, W, H } = L.quadro, N = L.N
  const norm = (q: Pt): Pt => [(q[0] * N - ox) / W, (q[1] * N - oy) / H]
  const sog = new Set(L.cose[0]?.zone ?? []), parti = new Set(L.cose[0]?.parti ?? [])
  const strati: Strato[] = L.zone.filter(z => z.contorno.length > 6 && z.area > 0.002).map(z => ({ id: z.id, nome: sog.has(z.id) ? (parti.has(z.id) ? 'parte del soggetto' : 'dettaglio del soggetto') : z.bordo ? 'fondo' : 'cosa', path: semplifica(z.contorno.map(norm), 0.003), colore: z.colore, profondita: z.profondita - (sog.has(z.id) ? 0.3 : 0), piano: z.piano, trama: z.trama, direzione: z.direzione, area: z.area }))
  // la sagoma intera del soggetto, come foglio di base sotto le sue zone (così resta intero anche dove le zone hanno buchi)
  const C = L.cose[0]
  if (C?.contorno.length) { const z0 = L.zone[C.parti[0] ?? C.zone[0]]; strati.push({ id: -1, nome: 'soggetto', path: semplifica(C.contorno.map(norm), 0.002), colore: z0?.colore ?? '#444', profondita: -1, piano: 0, trama: z0?.trama ?? 0, direzione: z0?.direzione ?? 0, area: C.area }) }
  // l'ordine: il fondo, poi le cose dal lontano al vicino (e dentro un piano dalle grandi alle piccole), il soggetto per ultimo
  const rango = (s: Strato) => s.nome === 'fondo' ? 0 : s.nome === 'soggetto' ? 2 : s.nome.includes('soggetto') ? 3 : 1
  strati.sort((a, b) => rango(a) - rango(b) || (rango(a) === 1 ? b.profondita - a.profondita : 0) || b.area - a.area)
  const fondo = strati.find(s => s.nome === 'fondo')
  return { strati, sfondo: fondo?.colore ?? '#ebe6dc', mosse: [] }
}

// ── le modifiche: la scena come codice ──
export const sposta = (S: Scena, id: number, dx: number, dy: number) => { const s = S.strati.find(x => x.id === id); if (s) { s.dx = (s.dx ?? 0) + dx; s.dy = (s.dy ?? 0) + dy; S.mosse.push(`sposto ${s.nome} ${id}`) } }
export const ricolora = (S: Scena, id: number, colore: string) => { const s = S.strati.find(x => x.id === id); if (s) { s.colore = colore; S.mosse.push(`ricoloro ${s.nome} ${id} di ${colore}`) } }
export const togli = (S: Scena, id: number) => { const s = S.strati.find(x => x.id === id); if (s) { s.nascosto = true; S.mosse.push(`tolgo ${s.nome} ${id}`) } }
export const ingrandisci = (S: Scena, id: number, k: number) => { const s = S.strati.find(x => x.id === id); if (s) { s.scala = (s.scala ?? 1) * k; S.mosse.push(`${k > 1 ? 'ingrandisco' : 'rimpicciolisco'} ${s.nome} ${id}`) } }

const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const scuro = (h: string, k: number) => '#' + hex(h).map(v => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0')).join('')

/** rendere la scena in uno stile */
export function rendi(S: Scena, stile: Stile, w = 640, h = 640, r: () => number = Math.random): HTMLCanvasElement {
  const cv = newCanvas(w, h), g = cv.getContext('2d')!
  g.lineJoin = 'round'; g.lineCap = 'round'
  if (stile === 'esploso') return esploso(S, w, h)
  g.fillStyle = stile === 'linea' ? '#f4f1ea' : S.sfondo; g.fillRect(0, 0, w, h)
  const traccia = (s: Strato, ox = 0, oy = 0) => { const c = s.path.reduce((a, q) => [a[0] + q[0] / s.path.length, a[1] + q[1] / s.path.length], [0, 0]), k = s.scala ?? 1
    g.beginPath(); s.path.forEach((q, i) => { const x = (c[0] + (q[0] - c[0]) * k + (s.dx ?? 0)) * w + ox, y = (c[1] + (q[1] - c[1]) * k + (s.dy ?? 0)) * h + oy; if (i) g.lineTo(x, y); else g.moveTo(x, y) }); g.closePath() }
  for (const s of S.strati) { if (s.nascosto) continue
    if (stile === 'piatto') { traccia(s); g.fillStyle = s.colore; g.fill() }
    else if (stile === 'linea') { traccia(s); g.strokeStyle = '#1a1a1a'; g.lineWidth = s.nome.includes('soggetto') ? 1.8 : 0.8; g.stroke() }
    else if (stile === 'carta') { // ogni strato è un foglio ritagliato, sollevato sopra quello dietro: un'ombra e il bordo chiaro del taglio
      g.save(); g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 6; g.shadowOffsetX = 2; g.shadowOffsetY = 3; traccia(s); g.fillStyle = s.colore; g.fill(); g.restore()
      traccia(s); g.strokeStyle = scuro(s.colore, 1.25); g.lineWidth = 1; g.stroke() }
    else if (stile === 'trama') { // la superficie: il colore, e sopra i segni della sua trama (tratteggio, più fitto dove la trama è forte)
      traccia(s); g.fillStyle = s.colore; g.fill()
      if (s.trama > 0.02) { g.save(); traccia(s); g.clip(); g.strokeStyle = scuro(s.colore, 0.6); g.lineWidth = 1; const passo = Math.max(3, 14 - s.trama * 120), ang = s.direzione || (s.id * 0.7) % Math.PI
        g.translate(w / 2, h / 2); g.rotate(ang); for (let x = -w; x < w; x += passo) { g.beginPath(); g.moveTo(x + (r() - 0.5) * 2, -h); g.lineTo(x + (r() - 0.5) * 2, h); g.stroke() } g.restore() } }
  }
  return cv
}

/** la scena esplosa: gli strati dei piani impilati in prospettiva, dal fondo in alto al primo piano in basso */
function esploso(S: Scena, w: number, h: number): HTMLCanvasElement {
  const cv = newCanvas(w, h), g = cv.getContext('2d')!; g.fillStyle = '#111'; g.fillRect(0, 0, w, h)
  const gruppi = [2, 1, 0].map(p => S.strati.filter(s => s.piano === p && !s.nascosto)), n = gruppi.length
  gruppi.forEach((G, i) => { const y0 = h * (0.12 + i * 0.27), sk = 0.35, lw = w * 0.62, lh = h * 0.22, x0 = w * 0.25
    const P = (q: Pt): Pt => [x0 + q[0] * lw - (q[1] - 0.5) * lh * sk, y0 + q[1] * lh * 0.55]
    g.strokeStyle = '#ddd'; g.lineWidth = 1; g.beginPath(); [[0, 0], [1, 0], [1, 1], [0, 1]].forEach((q, j) => { const [x, y] = P(q as Pt); if (j) g.lineTo(x, y); else g.moveTo(x, y) }); g.closePath(); g.stroke()
    for (const s of G) { g.beginPath(); s.path.forEach((q, j) => { const [x, y] = P(q); if (j) g.lineTo(x, y); else g.moveTo(x, y) }); g.closePath(); g.fillStyle = s.colore; g.fill() }
    g.fillStyle = '#ddd'; g.font = '12px system-ui'; g.fillText(['sfondo', 'piano medio', 'primo piano'][i] + ` · ${G.length} strati`, 10, y0 + lh * 0.3) })
  g.fillStyle = '#ffd400'; g.font = 'bold 22px system-ui'; g.fillText(`${S.strati.filter(s => !s.nascosto).length} strati`, w * 0.62, h * 0.95)
  return cv
}
