// Capire il volume guardando più foto della stessa cosa, prese da lati diversi (come fa chi gira attorno a una scultura).
// Ogni foto dà la sagoma: a ogni altezza, dove la cosa c'è e dove no, vista da quel lato. Una fetta orizzontale della cosa
// deve stare, in ogni foto, dentro la sagoma a quell'altezza: si tiene solo lo spazio che tutte le foto ammettono
// (l'involucro visivo). Da che lato è stata presa ogni foto non si sa: lo si scopre provando, perché solo con gli angoli
// giusti le fette rifatte, guardate da ogni lato, riempiono di nuovo la sagoma di quella foto. Le foto che non c'entrano
// (un dettaglio, una firma, una vista dall'alto troppo diversa) restano fuori: non si accordano con le altre.
// Il colore di ogni punto della superficie si prende dalla foto che lo guarda più di fronte. Alla fine la cosa è una pila
// di fette (pila.ts), e si può controllare rigirandola: ogni vista rifatta si mette accanto alla foto vera.
import { leggi } from './leggere'
import type { Pila } from './pila'
import { capisci } from './forme'
import { punteLibere } from './innesto'
type Pt = [number, number]
export type Veduta = { righe: Pt[][]; img: ImageData; N: number; top: number; alto: number; asse: number; nome: string; angolo: number; accordo: number; /** le punte (pugni, piedi, testa…): altezza e scarto dall'asse */ punte: Pt[]; M: Uint8Array }

/** una foto: la sagoma per righe, normalizzata (alta 1, l'asse passa per il centro della base) */
export function veduta(src: HTMLImageElement, nome: string, R = 96): Veduta | null {
  const L = leggi(src, src.naturalWidth, src.naturalHeight), N = L.N, M = L.ritaglio ?? L.grezzo; if (!M) return null
  let top = N, bot = 0, n = 0; for (let i = 0; i < N * N; i++) if (M[i]) { n++; const y = (i / N) | 0; top = Math.min(top, y); bot = Math.max(bot, y) }
  const q = L.quadro; if (n < N * N * 0.02) return null
  // un pezzo soltanto (un dettaglio): la sagoma tocca i bordi della foto da due parti
  let lati = 0; for (const y of [q.oy, q.oy + q.H - 1]) { let c = 0; for (let x = 0; x < N; x++) if (M[y * N + x]) c++; if (c > q.W * 0.3) lati++ }
  for (const x of [q.ox, q.ox + q.W - 1]) { let c = 0; for (let y = 0; y < N; y++) if (M[y * N + x]) c++; if (c > q.H * 0.3) lati++ }
  if (lati >= 2 || n > q.W * q.H * 0.55) return null
  const alto = bot - top; if (alto < q.H * 0.35) return null
  // l'asse: il centro della base (le righe più basse)
  let s = 0, c = 0; for (let y = bot - Math.round(alto * 0.06); y <= bot; y++) for (let x = 0; x < N; x++) if (M[y * N + x]) { s += x; c++ }
  const asse = c ? s / c : N / 2
  const righe: Pt[][] = []; for (let r = 0; r < R; r++) { const y = Math.round(top + (r + 0.5) / R * alto), iv: Pt[] = []; let x = 0
    while (x < N) { while (x < N && !M[y * N + x]) x++; if (x >= N) break; const l = x; while (x < N && M[y * N + x]) x++; iv.push([(l - asse) / alto, (x - asse) / alto]) }
    righe.push(iv) }
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d', { willReadFrequently: true })!; g.drawImage(src, q.ox, q.oy, q.W, q.H)
  // le punte: dove le parti finiscono (sono punti veri della cosa: girandole attorno restano alla stessa altezza)
  const F = capisci(M, N, { correggi: false }), punte = punteLibere(F).map(L => [(L.p[1] - top) / alto, (L.p[0] - asse) / alto] as Pt).filter(p => p[0] > 0.02 && p[0] < 0.97)
  return { righe, img: g.getImageData(0, 0, N, N), N, top, alto, asse, nome, angolo: 0, accordo: 0, punte, M }
}

// (con un poco di tolleranza: la sagoma letta sbaglia di qualche punto)
const dentro = (iv: Pt[], u: number) => iv.some(([a, b]) => u >= a - 0.012 && u <= b + 0.012)

/** le fette: per ogni riga, una griglia G×G (x,z) in unità d'altezza, tenuto solo quello che tutte le vedute ammettono */
function involucro(V: Veduta[], R: number, G: number, E: number): Uint8Array[] {
  const out: Uint8Array[] = []
  const cs = V.map(v => [Math.cos(v.angolo), Math.sin(v.angolo)])
  for (let r = 0; r < R; r++) { const f = new Uint8Array(G * G)
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const x = (i + 0.5) / G * 2 * E - E, z = (j + 0.5) / G * 2 * E - E; let ok = 1
      // si tiene se lo ammettono tutte le vedute meno una (una foto sbagliata non deve scavare la cosa)
      let no = 0; for (let k = 0; k < V.length; k++) { const u = x * cs[k][0] + z * cs[k][1]; if (!dentro(V[k].righe[r], u)) no++ }
      ok = no === 0 ? 1 : 0; f[j * G + i] = ok }
    out.push(f) }
  return out
}
/** quanto le fette, guardate dal lato di una veduta, rifanno la sua sagoma (1 = tutta) */
function accordo(F: Uint8Array[], v: Veduta, G: number, E: number): number {
  const c = Math.cos(v.angolo), s = Math.sin(v.angolo); let pieno = 0, coperto = 0
  for (let r = 0; r < F.length; r++) { const B = 64, cop = new Uint8Array(B), sil = new Uint8Array(B)
    for (let b = 0; b < B; b++) sil[b] = dentro(v.righe[r], (b + 0.5) / B * 2 * E - E) ? 1 : 0
    const f = F[r]; for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) if (f[j * G + i]) { const x = (i + 0.5) / G * 2 * E - E, z = (j + 0.5) / G * 2 * E - E, u = x * c + z * s, b = Math.floor((u + E) / (2 * E) * B); if (b >= 0 && b < B) cop[b] = 1 }
    for (let b = 0; b < B; b++) if (sil[b]) { pieno++; if (cop[b]) coperto++ } }
  return pieno ? coperto / pieno : 0
}

/** capire il volume da più vedute: trovare gli angoli, scartare le vedute che non si accordano, rifare le fette */
export function capisciVolume(V0: Veduta[], o: { G?: number; passi?: number } = {}): { V: Veduta[]; scartate: string[]; dice: string[]; fette: Uint8Array[]; G: number; E: number } {
  const G = o.G ?? 40, passi = o.passi ?? 24, R = V0[0].righe.length, dice: string[] = []
  const E = Math.max(...V0.flatMap(v => v.righe.flatMap(iv => iv.flatMap(p => Math.abs(p[0]) > Math.abs(p[1]) ? [Math.abs(p[0])] : [Math.abs(p[1])])))) * 1.05
  // gli angoli: dalle punte seguite da una foto all'altra; le foto le cui punte non stanno sulle onde delle altre sono fuori
  const AP = angoliDaPunte(V0); dice.push(AP.dice)
  let V = V0.map((v, i) => ({ ...v, angolo: AP.angoli[i] }))
  const fuori = V.filter((_, i) => AP.errore[i] > 0.06).map(v => v.nome)
  if (fuori.length && fuori.length <= V.length - 3) { dice.push(`le punte di ${fuori.join(', ')} non tornano con le altre: fuori`); V = V.filter(v => !fuori.includes(v.nome)) }
  const tot = (W: Veduta[]) => { const F = involucro(W, R, G, E); return W.reduce((s, v) => s + accordo(F, v, G, E), 0) / W.length }
  // poi si ritoccano di poco con le sagome (entro un passo)
  for (let giro = 0; giro < 1; giro++) for (let k = 1; k < V.length; k++) { let best = V[k].angolo, bs = -1
    for (const dp of [-1, 0, 1]) { const a = V[k].angolo + dp * 2 * Math.PI / passi; const W = V.map((v, j) => j === k ? { ...v, angolo: a } : v), s = tot(W); if (s > bs) { bs = s; best = a } }
    V[k] = { ...V[k], angolo: best } }
  // il giudizio: una veduta che, anche all'angolo migliore, non si lascia rifare (meno del 60%) non è della stessa cosa
  // vista allo stesso modo; via, e si ricomincia senza
  let F = involucro(V, R, G, E); V = V.map(v => ({ ...v, accordo: accordo(F, v, G, E) }))
  const scartate = V.filter(v => v.accordo < 0.6).map(v => v.nome)
  if (scartate.length && scartate.length < V.length - 1) { V = V.filter(v => v.accordo >= 0.6); F = involucro(V, R, G, E); V = V.map(v => ({ ...v, accordo: accordo(F, v, G, E) })) }
  dice.push(`guardo ${V0.length} foto; ${V.length} si accordano, da lati: ${V.map(v => Math.round(v.angolo * 180 / Math.PI) + '°').join(', ')}`)
  if (scartate.length) dice.push(`lascio fuori ${scartate.join(', ')}: non è la stessa cosa vista allo stesso modo (un dettaglio, o vista da troppo in alto)`)
  dice.push(`rifacendola girata, le sagome tornano: ${V.map(v => Math.round(v.accordo * 100) + '%').join(', ')}`)
  return { V, scartate, dice, fette: F, G, E }
}

/** gli angoli dalle punte: una punta della cosa, girando, resta alla stessa altezza e il suo scarto dall'asse fa un'onda
 *  u(θ) = x·cosθ + z·sinθ. Si cercano gli angoli per cui ogni punta, seguita da una foto all'altra, sta su una sola onda:
 *  così il davanti e il dietro si distinguono (la stessa punta sta a destra davanti, a sinistra dietro). */
export function angoliDaPunte(V: Veduta[], passi = 36): { angoli: number[]; errore: number[]; dice: string } {
  const n = V.length, ang = V.map((_, i) => i * 2 * Math.PI / n)
  // le tracce: si parte dalle punte della prima foto; nelle altre, la punta più vicina in altezza (entro 4%)
  const tracce = V[0].punte.map(p => ({ h: p[0] }))
  const err = (A: number[]) => { let tot = 0, cnt = 0; const per = new Array(n).fill(0), pc = new Array(n).fill(0)
    for (const t of tracce) { const obs: { k: number; u: number }[] = []
      V.forEach((v, k) => { let b: Pt | null = null, bd = 0.04; for (const p of v.punte) { const d = Math.abs(p[0] - t.h); if (d < bd) { bd = d; b = p } } if (b) obs.push({ k, u: b[1] }) })
      if (obs.length < 3) continue
      // x, z ai minimi quadrati
      let a11 = 0, a12 = 0, a22 = 0, b1 = 0, b2 = 0; for (const o of obs) { const c = Math.cos(A[o.k]), s = Math.sin(A[o.k]); a11 += c * c; a12 += c * s; a22 += s * s; b1 += c * o.u; b2 += s * o.u }
      const det = a11 * a22 - a12 * a12; if (Math.abs(det) < 1e-6) continue; const x = (a22 * b1 - a12 * b2) / det, z = (a11 * b2 - a12 * b1) / det
      for (const o of obs) { const e = (x * Math.cos(A[o.k]) + z * Math.sin(A[o.k]) - o.u) ** 2; tot += e; cnt++; per[o.k] += e; pc[o.k]++ } }
    return { m: cnt ? tot / cnt : 1, per: per.map((e, k) => pc[k] ? Math.sqrt(e / pc[k]) : 1) } }
  for (let giro = 0; giro < 4; giro++) for (let k = 1; k < n; k++) { let best = ang[k], be = Infinity
    for (let p = 0; p < passi; p++) { const A = ang.slice(); A[k] = p * 2 * Math.PI / passi; const e = err(A).m; if (e < be) { be = e; best = A[k] } } ang[k] = best }
  const E = err(ang)
  return { angoli: ang, errore: E.per, dice: `seguo ${tracce.length} punte da una foto all'altra; scarto medio ${(Math.sqrt(E.m) * 100).toFixed(1)}% dell'altezza` }
}

/** le fette colorate per la pila: ogni punto del bordo prende il colore dalla veduta che lo guarda più di fronte */
export function pilaDaVolume(Vol: { V: Veduta[]; fette: Uint8Array[]; G: number; E: number }, D = 96): Pila {
  const { V, fette, G, E } = Vol, R = fette.length, out: HTMLCanvasElement[] = []
  for (let r = 0; r < R; r++) { const c = document.createElement('canvas'); c.width = c.height = D; const g = c.getContext('2d')!, id = g.createImageData(D, D), f = fette[r]
    for (let Y = 0; Y < D; Y++) for (let X = 0; X < D; X++) { const i = Math.floor(X / D * G), j = Math.floor(Y / D * G); if (!f[j * G + i]) continue
      // la normale: da dove manca la fetta attorno
      let nx = 0, nz = 0; for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= G || jj >= G || !f[jj * G + ii]) { nx += di; nz += dj } }
      const x = (i + 0.5) / G * 2 * E - E, z = (j + 0.5) / G * 2 * E - E, nl = Math.hypot(nx, nz)
      // la veduta che guarda di più verso questa normale (la camera della veduta k sta in direzione (−sin, cos)… si sceglie col prodotto)
      let best = 0, bv = -2; V.forEach((v, k) => { const vx = -Math.sin(v.angolo), vz = Math.cos(v.angolo), d = nl ? (nx * vx + nz * vz) / nl : 0; if (d > bv) { bv = d; best = k } })
      const v = V[best], u = x * Math.cos(v.angolo) + z * Math.sin(v.angolo), px = Math.round(v.asse + u * v.alto), py = Math.round(v.top + (r + 0.5) / R * v.alto)
      const q = (Math.max(0, Math.min(v.N - 1, py)) * v.N + Math.max(0, Math.min(v.N - 1, px))) * 4, k4 = (Y * D + X) * 4, buio = nl ? 1 : 0.7
      id.data[k4] = v.img.data[q] * buio; id.data[k4 + 1] = v.img.data[q + 1] * buio; id.data[k4 + 2] = v.img.data[q + 2] * buio; id.data[k4 + 3] = 255 }
    g.putImageData(id, 0, 0); out.push(c) }
  return { fette: out, D, passo: 1 }
}
