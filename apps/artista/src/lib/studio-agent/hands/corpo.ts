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
import { scheletro, attraversa } from './forme'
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
export const tubo = (a: Pt, b: Pt, wa: number, wb: number, n = 10): Pt[] => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, L: Pt[] = [], R: Pt[] = []
  for (let i = 0; i <= n; i++) { const t = i / n, w = (wa + (wb - wa) * t) / 2 * (1 + 0.12 * Math.sin(Math.PI * t)), x = a[0] + dx * t, y = a[1] + dy * t; L.push([x + nx * w, y + ny * w]); R.push([x - nx * w, y - ny * w]) }
  const cap = (c: Pt, w: number, from: number): Pt[] => Array.from({ length: 6 }, (_, k) => { const an = from + Math.PI * (k + 1) / 7; return [c[0] + Math.cos(an) * w / 2, c[1] + Math.sin(an) * w / 2] as Pt })
  const ang = Math.atan2(dy, dx); return [...L, ...cap(b, wb, ang - Math.PI / 2), ...R.reverse(), ...cap(a, wa, ang + Math.PI / 2)] }
export const ovale = (c: Pt, rx: number, ry: number, rot = 0, n = 24): Pt[] => Array.from({ length: n }, (_, k) => { const t = k / n * Math.PI * 2, x = Math.cos(t) * rx, y = Math.sin(t) * ry; return [c[0] + x * Math.cos(rot) - y * Math.sin(rot), c[1] + x * Math.sin(rot) + y * Math.cos(rot)] })
export const da = (p: Pt, ang: number, l: number): Pt => [p[0] + Math.cos(ang) * l, p[1] + Math.sin(ang) * l]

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


// ── leggere la figura: dove sono i piedi, la testa, la coda, la spina; da lì le misure e la posa di questa immagine ──────
export type Lettura = { ok: true; misure: Misure; spalla: Pt; anca: Pt; verso: 1 | -1; L: number; rami: { ruolo: string; pts: Pt[] }[] } | { ok: false; perche: string }
export function leggiQuadrupede(M0: Uint8Array, N: number): Lettura {
  // la sagoma un po' ammorbidita (un pixel su o giù non deve fare un ramo)
  const M = new Uint8Array(N * N); for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { let c = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) c += M0[(y + dy) * N + x + dx]; M[y * N + x] = M0[y * N + x] && c >= 3 ? 1 : 0 }
  // la base (un plinto, una lastra): righe in fondo piene da parte a parte, senza i vuoti tra le gambe; si toglie
  { let a = N, b = 0, t = N, u = 0; for (let i = 0; i < N * N; i++) if (M[i]) { const x = i % N, y = (i / N) | 0; a = Math.min(a, x); b = Math.max(b, x); t = Math.min(t, y); u = Math.max(u, y) }
    // salendo dal fondo, la prima riga in cui la figura si divide (le gambe); sotto, se non è troppo alta, è base
    const pezzi = (y: number) => { let n = 0, c = 0; for (let x = a; x <= b + 1; x++) { const on = x <= b && M[y * N + x]; if (on) c++; else { if (c >= 2) n++; c = 0 } } return n }
    const lungo = (y: number) => { let best = 0, c = 0; for (let x = a; x <= b; x++) { c = M[y * N + x] ? c + 1 : 0; best = Math.max(best, c) } return best }
    let y = u; while (y > t + (u - t) * 0.7 && (pezzi(y) <= 1 || lungo(y) > (b - a) * 0.3)) y--; if (y <= t + (u - t) * 0.7) y = u
    if (y < u) for (let yy = y + 1; yy <= u; yy++) for (let x = 0; x < N; x++) M[yy * N + x] = 0 }
  // la distanza dal bordo (quanto è spessa la figura in ogni punto)
  const D = new Float32Array(N * N); for (let i = 0; i < N * N; i++) D[i] = M[i] ? 1e9 : 0
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (!D[i]) continue; if (x) D[i] = Math.min(D[i], D[i - 1] + 1); if (y) D[i] = Math.min(D[i], D[i - N] + 1); if (x && y) D[i] = Math.min(D[i], D[i - N - 1] + 1.41); if (y && x < N - 1) D[i] = Math.min(D[i], D[i - N + 1] + 1.41) }
  for (let y = N - 1; y >= 0; y--) for (let x = N - 1; x >= 0; x--) { const i = y * N + x; if (!D[i]) continue; if (x < N - 1) D[i] = Math.min(D[i], D[i + 1] + 1); if (y < N - 1) D[i] = Math.min(D[i], D[i + N] + 1); if (x < N - 1 && y < N - 1) D[i] = Math.min(D[i], D[i + N + 1] + 1.41); if (y < N - 1 && x) D[i] = Math.min(D[i], D[i + N - 1] + 1.41) }
  const S = scheletro(M, N), vic = (i: number) => { const o: number[] = [], x = i % N, y = (i / N) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < N && Y < N && S[Y * N + X]) o.push(Y * N + X) } return o }
  // via i rami corti (le barbe dello scheletro): un ramo che finisce entro lo spessore di dove nasce non è una parte
  // (le punte e i nodi si contano per attraversamenti: 1 = punta, 3 o più = nodo; i gradini dello scheletro non contano)
  const cn = (i: number) => attraversa(S, N, i);
  for (let giro = 0; giro < 3; giro++) { const pt: number[] = []; for (let i = 0; i < N * N; i++) if (S[i] && cn(i) === 1) pt.push(i)
    for (const i of pt) { if (!S[i]) continue; const ramo = [i], vis = new Set([i]); let cur = i, nodo = -1
      while (ramo.length < N) { const v = vic(cur).filter(j => !vis.has(j)); if (!v.length) break; const j = v.find(q => cn(q) >= 3) ?? v[0]; if (cn(j) >= 3) { nodo = j; break } vis.add(j); ramo.push(j); cur = j }
      if (nodo >= 0 && ramo.length < D[nodo] * 1.3) for (const q of ramo) S[q] = 0 } }
  // la parte più grande dello scheletro
  const comp = new Int32Array(N * N).fill(-1); let grande = -1, gn = 0
  for (let i = 0; i < N * N; i++) { if (!S[i] || comp[i] >= 0) continue; const st = [i]; comp[i] = i; let n = 0; while (st.length) { const c = st.pop()!; n++; for (const j of vic(c)) if (comp[j] < 0) { comp[j] = i; st.push(j) } } if (n > gn) { gn = n; grande = i } }
  if (grande < 0) return { ok: false, perche: 'niente scheletro' }
  const punte: number[] = []; let y0 = N, y1 = 0; for (let i = 0; i < N * N; i++) if (M[i]) { const y = (i / N) | 0; y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  for (let i = 0; i < N * N; i++) if (S[i] && comp[i] === grande && cn(i) === 1) punte.push(i)
  const X = (i: number) => i % N, Y = (i: number) => (i / N) | 0, H = y1 - y0
  // i piedi: gli appoggi in basso (dove la figura tocca la sua riga più bassa, a gruppi separati da vuoti); ogni appoggio si
  // lega al punto dello scheletro più vicino
  const banda = y1 - H * 0.1, appoggi: Pt[] = []; { let dentro = false, xa = 0; for (let x = 0; x <= N; x++) { let c = false; for (let y = Math.floor(banda); y <= y1 && x < N; y++) if (M[y * N + x]) { c = true; break }
      if (c && !dentro) { dentro = true; xa = x } else if (!c && dentro) { dentro = false; appoggi.push([(xa + x - 1) / 2, y1]) } } }
  const scheletroGrande: number[] = []; for (let i = 0; i < N * N; i++) if (S[i] && comp[i] === grande) scheletroGrande.push(i)
  const piedi = [...new Set(appoggi.map(([ax, ay]) => scheletroGrande.reduce((b, i) => Math.hypot(X(i) - ax, Y(i) - ay) < Math.hypot(X(b) - ax, Y(b) - ay) ? i : b)))].filter(i => Y(i) > y1 - H * 0.35)
  if (piedi.length < 2) return { ok: false, perche: 'non trova almeno due appoggi (gambe) ' + appoggi.map(q => q.map(Math.round).join(',')).join(' ') + ' y ' + y0 + '-' + y1 }
  const altre = punte.filter(i => !piedi.includes(i)); if (!altre.length) return { ok: false, perche: 'non trova la testa' }
  const fx = piedi.reduce((s, i) => s + X(i), 0) / piedi.length
  // la testa: la punta alta e spessa; la coda: la punta dall'altra parte dei piedi
  const spess = (i: number) => { let m = 0; const st = [i], vis = new Set([i]); for (let k = 0; k < 12 && st.length; k++) { const c = st.shift()!; m = Math.max(m, D[c]); for (const j of vic(c)) if (!vis.has(j)) { vis.add(j); st.push(j) } } return m }
  const testa = altre.reduce((b, i) => (-Y(i) + spess(i) * 1.5 + Math.abs(X(i) - fx) * 0.3) > (-Y(b) + spess(b) * 1.5 + Math.abs(X(b) - fx) * 0.3) ? i : b)
  const verso: 1 | -1 = X(testa) >= fx ? 1 : -1
  const dietro = altre.filter(i => i !== testa && (X(i) - fx) * verso < 0); const coda = dietro.length ? dietro.reduce((b, i) => Math.abs(X(i) - fx) > Math.abs(X(b) - fx) ? i : b) : -1
  // i cammini sullo scheletro
  const cammino = (a: number, b: number): number[] => { const prec = new Map<number, number>([[a, -1]]), q = [a]; while (q.length) { const c = q.shift()!; if (c === b) break; for (const j of vic(c)) if (!prec.has(j)) { prec.set(j, c); q.push(j) } } if (!prec.has(b)) return []; const out: number[] = []; for (let c = b; c >= 0; c = prec.get(c)!) out.push(c); return out.reverse() }
  // la spina: dalla testa alla coda, o fino al punto dello scheletro più lontano dietro
  let fine = coda; if (fine < 0) { let best = -1; for (let i = 0; i < N * N; i++) if (S[i] && comp[i] === grande && (best < 0 || (X(i) - X(best)) * verso < 0)) best = i; fine = best }
  const spina = cammino(testa, fine); if (spina.length < 6) return { ok: false, perche: 'non trova la spina' }
  const suSpina = new Map(spina.map((i, k) => [i, k] as [number, number]))
  const gambe = piedi.map(f => { const c = cammino(f, testa), k = c.findIndex(i => suSpina.has(i)); return k < 0 ? null : { piede: f, attacco: c[k], idx: suSpina.get(c[k])!, pts: c.slice(0, k + 1).reverse() } }).filter(Boolean) as { piede: number; attacco: number; idx: number; pts: number[] }[]
  if (gambe.length < 2) return { ok: false, perche: 'le gambe non si attaccano alla spina' }
  const ant = gambe.reduce((b, g) => g.idx < b.idx ? g : b), post = gambe.reduce((b, g) => g.idx > b.idx ? g : b)
  const P = (i: number): Pt => [X(i), Y(i)], dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1])
  const spalla = P(ant.attacco), anca = P(post.attacco), L = dist(spalla, anca) / 0.76
  if (L < N * 0.08) return { ok: false, perche: 'spalla e anca coincidono: non si vedono due paia di gambe' }
  // gli angoli nel verso del modello (muso a destra, y in giù)
  const ang = (a: Pt, b: Pt) => Math.atan2(b[1] - a[1], (b[0] - a[0]) * verso), med = (xs: number[]) => { const o = [...xs].sort((a, b) => a - b); return o[o.length >> 1] ?? 0 }
  const m: Misure = { ...QUADRUPEDE.misure }
  m.busto_h = Math.max(...spina.slice(ant.idx, post.idx + 1).map(i => D[i])) * 2 / L
  // collo e testa: dalla spalla alla punta del muso, piegati dove il cammino si allontana di più dalla corda
  const cnk = spina.slice(0, ant.idx + 1).reverse(), tip = P(testa); let piega = Math.floor(cnk.length * 0.6), md = -1
  for (let k = 2; k < cnk.length - 2; k++) { const p = P(cnk[k]), dd = Math.abs((tip[0] - spalla[0]) * (spalla[1] - p[1]) - (spalla[0] - p[0]) * (tip[1] - spalla[1])) / (dist(tip, spalla) || 1); if (dd > md) { md = dd; piega = k } }
  if (md < L * 0.05) piega = Math.floor(cnk.length * 0.6)
  const pp = P(cnk[piega]); m.collo_l = dist(spalla, pp) / L; m.collo_ang = ang(spalla, pp); m.testa_l = dist(pp, tip) / L * 1.1
  m.testa_ang = ang(pp, tip) - m.collo_ang - Math.PI / 2 * 0.9; m.collo_w = med(cnk.slice(0, piega).map(i => D[i])) * 2 / L; m.testa_w = med(cnk.slice(piega).map(i => D[i])) * 2 / L
  // le gambe: lunghezza dalla spina al piede, inclinazione del tratto alto
  const misuraGamba = (g: typeof ant) => { const a = P(g.pts[0]), f = P(g.piede), mid = P(g.pts[Math.floor(g.pts.length / 2)]); return { l: dist(a, f) / L * 1.02, base: Math.PI / 2 - ang(a, mid), w: med(g.pts.slice(Math.floor(g.pts.length / 3)).map(i => D[i])) * 2 / L } }
  const ga = gambe.filter(g => g.idx <= (ant.idx + post.idx) / 2).map(misuraGamba), gp = gambe.filter(g => g.idx > (ant.idx + post.idx) / 2).map(misuraGamba)
  m.gamba_l = med([...ga, ...gp].map(g => g.l)) - m.busto_h * 0.15; m.gamba_w = med([...ga, ...gp].map(g => g.w)) / 1.05
  if (ga.length) m.ant_ang = med(ga.map(g => g.base)); if (gp.length) m.post_ang = med(gp.map(g => g.base))
  if (coda >= 0) { const c = P(coda), k = spina.length - 1; m.coda_l = Math.max(0.05, dist(anca, c) / L - 0.15); m.coda_ang = ang(P(spina[Math.min(k, post.idx)]), c) } else m.coda_l = 0.05
  for (const k of Object.keys(m)) if (!isFinite(m[k])) m[k] = QUADRUPEDE.misure[k]
  const rami = [{ ruolo: 'spina', pts: spina.map(P) }, ...gambe.map(g => ({ ruolo: g === ant || g.idx <= (ant.idx + post.idx) / 2 ? 'gamba anteriore' : 'gamba posteriore', pts: g.pts.map(P) })), { ruolo: 'piega collo/testa', pts: [pp] }]
  return { ok: true, misure: m, spalla, anca, verso, L, rami }
}

// ── l'adattamento a un'immagine: dove sta il modello e come si piega, per spiegarne la sagoma ─────────────────────────
export const G = 80
export function rasterizza(P: Pezzo[], t: { x: number; y: number; s: number; spec: number }, N = G): Uint8Array {
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true })!; g.fillStyle = '#000'
  for (const p of P) { g.beginPath(); p.poli.forEach((q, i) => { const X = t.x + q[0] * t.s * t.spec, Y = t.y + q[1] * t.s; i ? g.lineTo(X, Y) : g.moveTo(X, Y) }); g.closePath(); g.fill() }
  const d = g.getImageData(0, 0, N, N).data; return Uint8Array.from({ length: N * N }, (_, i) => d[i * 4 + 3] > 100 ? 1 : 0)
}
export const iou = (a: Uint8Array, b: Uint8Array) => { let i = 0, u = 0; for (let k = 0; k < a.length; k++) { if (a[k] && b[k]) i++; if (a[k] || b[k]) u++ } return u ? i / u : 0 }

/** adattare il modello alla sagoma (N×N): cerca misure, posa e posto che la spiegano; restituisce quanto la spiega */
/** quanto un insieme di misure è strano per il concetto (media dei quadrati degli scarti, in unità di incertezza) */
export const stranezza = (m: Misure, base: { misure: Misure; incertezza: Misure }) => { const kk = Object.keys(base.misure); return kk.reduce((s, k) => s + ((m[k] - base.misure[k]) / base.incertezza[k]) ** 2, 0) / kk.length }
/** adattare il modello alla sagoma (N×N): cerca misure, posa e posto che la spiegano restando la cosa che è (un cavallo
 *  gonfiato fino a fare un vaso spiega il vaso, ma non è più un cavallo: si paga la stranezza) */
export function adatta(M: Uint8Array, N: number, base: { misure: Misure; incertezza: Misure }, r: () => number, giri = 1100, letto?: Lettura): { misure: Misure; spiega: number; strano: number; t: { x: number; y: number; s: number; spec: number } } {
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
  // se la figura è stata letta si parte da lì (misure e posto di questa immagine) e si ritocca soltanto
  const k0 = (G - 2 * B) / N, parti0 = letto?.ok ? [{ m: letto.misure, t: { x: B + (letto.spalla[0] + letto.anca[0]) / 2 * k0, y: B + (letto.spalla[1] + letto.anca[1]) / 2 * k0 + letto.misure.busto_h * letto.L * k0 * 0.1, s: letto.L * k0, spec: letto.verso } }] : [1, -1].map(spec => ({ m: base.misure, t: { x: (x0 + x1) / 2, y: y0 + (y1 - y0) * 0.45, s: (x1 - x0) * 0.55, spec } }))
  const passo = letto?.ok ? 0.35 : 1; if (letto?.ok) giri = Math.round(giri * 0.5)
  for (const p0 of parti0) { let best = { misure: { ...p0.m }, t: { ...p0.t }, spiega: -1, strano: 0, f: -9 }
    { const q = voto(best.misure, best.t); best = { ...best, spiega: q.v, strano: q.st, f: q.f } }
    // una ricerca a passi che si stringono: si prova a cambiare una misura o il posto, si tiene se spiega meglio
    for (let k = 0; k < giri; k++) { const f = 1 - k / giri, m = { ...best.misure }, t = { ...best.t }
      if (r() < 0.3) { t.x += (r() - 0.5) * 7 * f * passo; t.y += (r() - 0.5) * 6 * f * passo; t.s *= 1 + (r() - 0.5) * 0.3 * f * passo }
      else { const kk = Object.keys(base.incertezza), q = kk[Math.floor(r() * kk.length)]; m[q] = Math.max(0.01, m[q] + (r() - 0.5) * 2 * base.incertezza[q] * f * passo) }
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
