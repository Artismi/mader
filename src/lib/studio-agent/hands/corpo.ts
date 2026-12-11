// Capire una cosa per concetto, poi affinarla guardando. Il lessico dice cos'è (il cavallo è un equino, un ungulato, un
// mammifero, un quadrupede) e di che parti è fatto chi sta sopra di lui (il quadrupede ha groppa, anca, fianco; il
// vertebrato coda e petto; la testa orecchie, muso, occhi). Da qui un piano del corpo: le parti, come si attaccano, le
// proporzioni come prima idea (larghe, incerte). Poi le immagini: il modello si adatta a ognuna (dove sta, quanto è
// grande, come piega collo, testa, gambe, coda) cercando la posa che ne spiega meglio la sagoma; se non la spiega (una
// scultura cubista, un vaso con un cavallo dipinto), quell'immagine si lascia: è un'altra rappresentazione. Dagli
// adattamenti buoni il modello impara le sue proporzioni. Poi lo disegna: in una posa sua, coi muscoli, gli occhi, le
// orecchie, la criniera, gli zoccoli, col suo tratto. Non c'è niente dell'immagine nel disegno: c'è il modello.
import { relationsOf } from '../reader/concepts'
import type { Parti } from './parti'
type Pt = [number, number]

// ── i piani del corpo (la conoscenza generale, come quella che Cohen diede ad AARON) ───────────────────────────────────
export type Misure = Record<string, number>
/** il quadrupede, visto di fianco, col muso a destra; tutte le misure rispetto alla lunghezza del busto */
export const QUADRUPEDE: { misure: Misure; incertezza: Misure } = {
  misure: { busto_h: 0.42, collo_l: 0.55, collo_w: 0.22, collo_ang: -0.95, testa_l: 0.42, testa_w: 0.2, testa_ang: 0.55, gamba_l: 0.95, gamba_w: 0.11, ant_ang: 0.05, post_ang: -0.05, coda_l: 0.5, coda_ang: 2.4, orecchie: 0.1, criniera: 0.5 },
  incertezza: { busto_h: 0.12, collo_l: 0.3, collo_w: 0.08, collo_ang: 0.5, testa_l: 0.15, testa_w: 0.06, testa_ang: 0.5, gamba_l: 0.4, gamba_w: 0.04, ant_ang: 0.4, post_ang: 0.4, coda_l: 0.3, coda_ang: 0.8, orecchie: 0.05, criniera: 0.5 },
}
/** che piano ha una cosa: lo si cerca salendo nel lessico (è un tipo di…) */
export function pianoDi(cosa: string): 'quadrupede' | null {
  let w = cosa; const visti = new Set<string>()
  for (let k = 0; k < 9; k++) { if (['mammifero', 'quadrupede', 'equino', 'felino', 'canide', 'ungulato', 'bovino'].includes(w)) return 'quadrupede'
    const su = relationsOf(w, 1).find(t => t.rel === 'h' && !visti.has(t.b)); if (!su) break; visti.add(su.b); w = su.b }
  return null
}
/** le parti che il lessico conosce per la cosa e per chi le sta sopra (per dirle, e per sapere cosa c'è: criniera, corna…) */
export function partiDette(cosa: string): string[] { const out = new Set<string>(); let w = cosa, visti = new Set<string>()
  for (let k = 0; k < 8; k++) { for (const t of relationsOf(w, 1)) if (t.rel === 'p') out.add(t.b); const su = relationsOf(w, 1).find(t => t.rel === 'h' && !visti.has(t.b)); if (!su) break; visti.add(su.b); w = su.b }
  return [...out] }

// ── il modello: le misure diventano forme ─────────────────────────────────────────────────────────────────────────
export type Pezzo = { nome: string; poli: Pt[]; dietro?: boolean; segni?: Pt[][]; asse?: [Pt, Pt]; r?: number }
const tubo = (a: Pt, b: Pt, wa: number, wb: number, n = 10): Pt[] => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, L: Pt[] = [], R: Pt[] = []
  for (let i = 0; i <= n; i++) { const t = i / n, w = (wa + (wb - wa) * t) / 2 * (1 + 0.12 * Math.sin(Math.PI * t)), x = a[0] + dx * t, y = a[1] + dy * t; L.push([x + nx * w, y + ny * w]); R.push([x - nx * w, y - ny * w]) }
  const cap = (c: Pt, w: number, from: number): Pt[] => Array.from({ length: 6 }, (_, k) => { const an = from + Math.PI * (k + 1) / 7; return [c[0] + Math.cos(an) * w / 2, c[1] + Math.sin(an) * w / 2] as Pt })
  const ang = Math.atan2(dy, dx); return [...L, ...cap(b, wb, ang - Math.PI / 2), ...R.reverse(), ...cap(a, wa, ang + Math.PI / 2)] }
const ovale = (c: Pt, rx: number, ry: number, rot = 0, n = 24): Pt[] => Array.from({ length: n }, (_, k) => { const t = k / n * Math.PI * 2, x = Math.cos(t) * rx, y = Math.sin(t) * ry; return [c[0] + x * Math.cos(rot) - y * Math.sin(rot), c[1] + x * Math.sin(rot) + y * Math.cos(rot)] })
const da = (p: Pt, ang: number, l: number): Pt => [p[0] + Math.cos(ang) * l, p[1] + Math.sin(ang) * l]

/** il quadrupede con queste misure e questa posa (angoli in più alle gambe: passo) */
export function quadrupede(m: Misure, posa: { passo?: number; testa?: number; coda?: number } = {}): Pezzo[] {
  const P: Pezzo[] = [], h = m.busto_h, sp = posa.passo ?? 0
  // le gambe: anteriori sotto la spalla, posteriori sotto l'anca; due segmenti (coscia o braccio, poi stinco) e lo zoccolo;
  // quelle lontane dietro, appena spostate
  const gamba = (x: number, base: number, dietro: boolean, ant: boolean, nome: string) => { const top: Pt = [x + (dietro ? -0.04 : 0), h * 0.15], l = m.gamba_l, a1 = Math.PI / 2 - base, gin: Pt = da(top, a1, l * 0.5), a2 = Math.PI / 2 + (ant ? -0.15 : 0.25) * (1 + Math.abs(base) * 2) - base * 0.4, piede = da(gin, a2, l * 0.5)
    P.push({ nome: nome + (ant ? ' (braccio)' : ' (coscia)'), poli: tubo(top, gin, m.gamba_w * (ant ? 1.9 : 2.3), m.gamba_w * 1.1), dietro, asse: [top, gin], r: m.gamba_w })
    P.push({ nome: nome + ' (stinco)', poli: tubo(gin, piede, m.gamba_w * 1.05, m.gamba_w * 0.9), dietro, asse: [gin, piede], r: m.gamba_w * 0.5 })
    P.push({ nome: nome + ' (zoccolo)', poli: ovale([piede[0] + 0.02, piede[1] + m.gamba_w * 0.35], m.gamba_w * 0.65, m.gamba_w * 0.45), dietro, segni: [[[piede[0] - 0.03, piede[1] + 0.02], [piede[0] + 0.06, piede[1] + 0.02]]] }) }
  gamba(0.36, m.ant_ang + sp, true, true, 'zampa anteriore lontana'); gamba(-0.36, m.post_ang - sp, true, false, 'zampa posteriore lontana')
  // la coda, dietro il busto
  const attC: Pt = [-0.5, -h * 0.3], ac = m.coda_ang + (posa.coda ?? 0), fineC = da(attC, ac, m.coda_l)
  P.push({ nome: 'coda', poli: tubo(attC, fineC, 0.09, 0.05), dietro: true, segni: Array.from({ length: 7 }, (_, k) => { const t = 0.3 + k * 0.1, p0 = da(attC, ac, m.coda_l * t); return [p0, da(p0, ac + 0.3, m.coda_l * 0.25)] }), asse: [attC, fineC], r: 0.04 })
  // il busto, coi muscoli di spalla e coscia (le loro forme si vedranno nel chiaroscuro e in due linee)
  P.push({ nome: 'busto', poli: ovale([0, 0], 0.52, h / 2, 0, 32), segni: [ovale([0.33, -0.02], 0.17, h * 0.38, 0.4, 14).slice(2, 11), ovale([-0.33, -0.04], 0.2, h * 0.42, -0.3, 14).slice(2, 11)], asse: [[-0.5, 0], [0.5, 0]], r: h / 2 })
  gamba(0.4, m.ant_ang - sp, false, true, 'zampa anteriore'); gamba(-0.32, m.post_ang + sp, false, false, 'zampa posteriore')
  // il collo, dalla spalla in su e in avanti; la criniera lungo il dorso del collo
  const attN: Pt = [0.38, -h * 0.25], an = m.collo_ang, fineN = da(attN, an, m.collo_l)
  const crin: Pt[][] = Array.from({ length: Math.round(m.criniera * 14) }, (_, k) => { const t = k / 14, p0 = da([attN[0] - 0.03, attN[1] - m.collo_w * 0.4], an, m.collo_l * t); return [p0, da(p0, an - 2.3, 0.06 + 0.05 * Math.sin(k))] })
  P.push({ nome: 'collo', poli: tubo(attN, fineN, m.collo_w * 1.5, m.collo_w), segni: crin, asse: [attN, fineN], r: m.collo_w / 2 })
  // la testa: dal collo verso il basso e in avanti, si stringe nel muso; l'occhio, la narice, la bocca, le orecchie
  const at = an + m.testa_ang + (posa.testa ?? 0) + Math.PI / 2 * 0.9, inizioT = da(fineN, an, -m.collo_w * 0.2), fineT = da(inizioT, at, m.testa_l)
  const occhio = da(inizioT, at, m.testa_l * 0.28), sopra = da(occhio, at - Math.PI / 2, m.testa_w * 0.18), naso = da(inizioT, at, m.testa_l * 0.88)
  P.push({ nome: 'testa', poli: tubo(inizioT, fineT, m.testa_w, m.testa_w * 0.62, 8), segni: [ovale(sopra, 0.022, 0.014, at, 10), ovale(da(naso, at - Math.PI / 2, m.testa_w * 0.12), 0.016, 0.012, at, 8), [da(fineT, at + 1.9, m.testa_w * 0.2), da(fineT, at + 2.6, m.testa_w * 0.35)]], asse: [inizioT, fineT], r: m.testa_w / 2 })
  for (const k of [0, 1]) { const base = da(inizioT, at - Math.PI / 2 - 0.2, m.testa_w * 0.45), punta = da(base, an - 0.3 - k * 0.25, m.orecchie * 1.4); P.push({ nome: k ? 'orecchio lontano' : 'orecchio', poli: [da(base, at, -0.025), punta, da(base, at, 0.025)], dietro: !!k }) }
  return P
}

// ── l'adattamento a un'immagine: dove sta il modello e come si piega, per spiegarne la sagoma ─────────────────────────
const G = 80
function rasterizza(P: Pezzo[], t: { x: number; y: number; s: number; spec: number }, N = G): Uint8Array {
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true })!; g.fillStyle = '#000'
  for (const p of P) { g.beginPath(); p.poli.forEach((q, i) => { const X = t.x + q[0] * t.s * t.spec, Y = t.y + q[1] * t.s; i ? g.lineTo(X, Y) : g.moveTo(X, Y) }); g.closePath(); g.fill() }
  const d = g.getImageData(0, 0, N, N).data; return Uint8Array.from({ length: N * N }, (_, i) => d[i * 4 + 3] > 100 ? 1 : 0)
}
const iou = (a: Uint8Array, b: Uint8Array) => { let i = 0, u = 0; for (let k = 0; k < a.length; k++) { if (a[k] && b[k]) i++; if (a[k] || b[k]) u++ } return u ? i / u : 0 }

/** adattare il modello alla sagoma (N×N): cerca misure, posa e posto che la spiegano; restituisce quanto la spiega */
/** quanto un insieme di misure è strano per il concetto (media dei quadrati degli scarti, in unità di incertezza) */
export const stranezza = (m: Misure, base: { misure: Misure; incertezza: Misure }) => { const kk = Object.keys(base.misure); return kk.reduce((s, k) => s + ((m[k] - base.misure[k]) / base.incertezza[k]) ** 2, 0) / kk.length }
/** adattare il modello alla sagoma (N×N): cerca misure, posa e posto che la spiegano restando la cosa che è (un cavallo
 *  gonfiato fino a fare un vaso spiega il vaso, ma non è più un cavallo: si paga la stranezza) */
export function adatta(M: Uint8Array, N: number, base: { misure: Misure; incertezza: Misure }, r: () => number, giri = 1100): { misure: Misure; spiega: number; strano: number; t: { x: number; y: number; s: number; spec: number } } {
  // l'immagine al centro di un campo più grande: quello che il modello mette fuori dall'immagine cade sul vuoto e si paga
  const B = 14, I = G - 2 * B, S = new Uint8Array(G * G); for (let y = 0; y < I; y++) for (let x = 0; x < I; x++) S[(y + B) * G + x + B] = M[Math.floor(y * N / I) * N + Math.floor(x * N / I)]
  let x0 = G, x1 = 0, y0 = G, y1 = 0; for (let i = 0; i < G * G; i++) if (S[i]) { const x = i % G, y = (i / G) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  // la sagoma, e i vuoti: dove il modello dice «qui non c'è niente» dentro il suo ingombro (tra le gambe, sotto la pancia,
  // sotto il collo) l'immagine deve essere vuota anche lei; un vaso o una scatola li riempiono
  const voto = (m: Misure, t: any) => { const R = rasterizza(quadrupede(m), t); let a = G, b = 0, c = G, d = 0
    for (let i = 0; i < G * G; i++) if (R[i]) { const x = i % G, y = (i / G) | 0; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y) }
    let vu = 0, vok = 0; for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) { const i = y * G + x; if (!R[i]) { vu++; if (!S[i]) vok++ } }
    const vuoti = vu ? vok / vu : 1, v = iou(R, S) * (0.55 + 0.45 * vuoti), st = stranezza(m, base); return { v, st, f: v - 0.07 * st } }
  // si prova in tutti e due i versi (muso a destra, muso a sinistra), ognuno con la sua ricerca, e si tiene il migliore
  let migliore: any = null
  for (const spec of [1, -1]) { let best = { misure: { ...base.misure }, t: { x: (x0 + x1) / 2, y: y0 + (y1 - y0) * 0.45, s: (x1 - x0) * 0.55, spec }, spiega: -1, strano: 0, f: -9 }
    { const q = voto(best.misure, best.t); best = { ...best, spiega: q.v, strano: q.st, f: q.f } }
    // una ricerca a passi che si stringono: si prova a cambiare una misura o il posto, si tiene se spiega meglio
    for (let k = 0; k < giri; k++) { const f = 1 - k / giri, m = { ...best.misure }, t = { ...best.t }
      if (r() < 0.3) { t.x += (r() - 0.5) * 7 * f; t.y += (r() - 0.5) * 6 * f; t.s *= 1 + (r() - 0.5) * 0.3 * f }
      else { const kk = Object.keys(base.incertezza), q = kk[Math.floor(r() * kk.length)]; m[q] = Math.max(0.01, m[q] + (r() - 0.5) * 2 * base.incertezza[q] * f) }
      const q = voto(m, t); if (q.f > best.f) best = { misure: m, t, spiega: q.v, strano: q.st, f: q.f } }
    if (!migliore || best.f > migliore.f) migliore = best }
  const best = migliore
  return best
}

/** il modello che si affina: la media delle misure degli adattamenti buoni, e quanto variano */
export function affina(base: { misure: Misure; incertezza: Misure }, adattati: { misure: Misure; spiega: number; strano: number }[], soglia = 0.56): { misure: Misure; incertezza: Misure; usati: number } {
  // si impara solo da quello che il concetto riconosce: spiegato bene, e senza deformarsi troppo
  const buoni = adattati.filter(a => a.spiega - 0.07 * a.strano >= soglia); if (!buoni.length) return { ...base, usati: 0 }
  const misure: Misure = {}, incertezza: Misure = {}
  // la mediana: un esempio storto (una scatola coi cavalli sul coperchio) non trascina il modello
  for (const k of Object.keys(base.misure)) { const xs = buoni.map(a => a.misure[k]), o = [...xs].sort((a, b) => a - b), m = o.length % 2 ? o[o.length >> 1] : (o[o.length / 2 - 1] + o[o.length / 2]) / 2
    // con pochi esempi l'idea di partenza conta ancora (la si mescola), con molti conta quello che si è visto
    const peso = buoni.length / (buoni.length + 2); misure[k] = base.misure[k] * (1 - peso) + m * peso
    incertezza[k] = Math.max(base.incertezza[k] * 0.25, Math.sqrt(xs.reduce((s, v) => s + (v - m) ** 2, 0) / xs.length)) }
  return { misure, incertezza, usati: buoni.length }
}

/** dal modello alla figura capita, pronta per la mano: le parti, il chiaroscuro dei volumi (luce dall'alto a sinistra), i segni */
export function figuraDalModello(P: Pezzo[], N: number): { P: Parti; tono: Float32Array; segni: { pts: Pt[]; w: number[] }[] } {
  const xs = P.flatMap(p => p.poli.map(q => q[0])), ys = P.flatMap(p => p.poli.map(q => q[1])), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), k = N * 0.86 / Math.max(x1 - x0, y1 - y0)
  const inG = ([x, y]: Pt): Pt => [N / 2 + (x - (x0 + x1) / 2) * k, N / 2 + (y - (y0 + y1) / 2) * k]
  const lab = new Int16Array(N * N).fill(-1), M = new Uint8Array(N * N), tono = new Float32Array(N * N).fill(1), segni: { pts: Pt[]; w: number[] }[] = []
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true })!
  P.forEach((p, id) => { g.clearRect(0, 0, N, N); g.fillStyle = '#000'; g.beginPath(); p.poli.map(inG).forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fill()
    const d = g.getImageData(0, 0, N, N).data
    for (let i = 0; i < N * N; i++) { if (d[i * 4 + 3] < 100) continue; lab[i] = id; M[i] = 1
      // il volume: un cilindro lungo l'asse della parte (più chiaro dal lato della luce), o una sfera se non ha asse
      const x = i % N, y = (i / N) | 0; let v = 0.6
      if (p.asse) { const a = inG(p.asse[0]), b = inG(p.asse[1]), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, off = ((x - a[0]) * nx + (y - a[1]) * ny) / Math.max(2, (p.r ?? 0.05) * k), nn = Math.max(-1, Math.min(1, off)); v = 0.62 + 0.35 * (-nn * Math.sign(ny || 1)) * 0.8 - 0.18 * Math.abs(nn) ** 3 }
      tono[i] = Math.max(0, Math.min(1, v - (p.dietro ? 0.18 : 0))) }
    for (const s of p.segni ?? []) segni.push({ pts: s.map(inG), w: s.map(() => 0.9) }) })
  const parti = P.map((p, id) => { const pts = p.poli.map(inG), cx = pts.reduce((s, q) => s + q[0], 0) / pts.length, cy = pts.reduce((s, q) => s + q[1], 0) / pts.length, ax = p.asse ? [inG(p.asse[0]), inG(p.asse[1])] : null
    return { id, area: 0, c: [cx, cy] as Pt, a: ax ? Math.hypot(ax[1][0] - ax[0][0], ax[1][1] - ax[0][1]) / 2 : 6, b: (p.r ?? 0.05) * k, ang: ax ? Math.atan2(ax[1][1] - ax[0][1], ax[1][0] - ax[0][0]) : 0, madre: p.nome === 'busto' ? -1 : P.findIndex(q => q.nome === 'busto'), giunto: null, indirizzo: p.nome } })
  return { P: { N, M, lab, parti, tagli: [], radice: P.findIndex(q => q.nome === 'busto') }, tono, segni }
}
