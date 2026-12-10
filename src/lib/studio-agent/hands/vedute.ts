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
export type Punto = { h: number; u: number; d: Float32Array }
export type Veduta = { punti: Punto[]; /** quanto la base si vede alta: le foto prese dall'alto la mostrano larga */ base: number; righe: Pt[][]; img: ImageData; N: number; top: number; alto: number; asse: number; nome: string; angolo: number; accordo: number; /** le punte (pugni, piedi, testa…): altezza e scarto dall'asse */ punte: Pt[]; M: Uint8Array }

/** una foto: la sagoma per righe, normalizzata (alta 1, l'asse passa per il centro della base) */
export function veduta(src: HTMLImageElement, nome: string, R = 96): Veduta | null {
  const L = leggi(src, src.naturalWidth, src.naturalHeight), N = L.N, M0 = L.ritaglio ?? L.grezzo; if (!M0) return null
  const cv0 = document.createElement('canvas'); cv0.width = cv0.height = N; const g0 = cv0.getContext('2d', { willReadFrequently: true })!; g0.drawImage(src, L.quadro.ox, L.quadro.oy, L.quadro.W, L.quadro.H); const im0 = g0.getImageData(0, 0, N, N)
  const M = togliOmbra(M0, im0, N, L.quadro)
  let top = N, bot = 0, n = 0; for (let i = 0; i < N * N; i++) if (M[i]) { n++; const y = (i / N) | 0; top = Math.min(top, y); bot = Math.max(bot, y) }
  const q = L.quadro; if (n < N * N * 0.02) return null
  // un pezzo soltanto (un dettaglio): la sagoma tocca i bordi della foto da due parti
  let lati = 0; for (const y0 of [q.oy, q.oy + q.H - 4]) { let c = 0; for (let x = 0; x < N; x++) { let h = 0; for (let y = y0; y < y0 + 4; y++) h |= M[y * N + x]; c += h } if (c > q.W * 0.3) lati++ }
  for (const x0 of [q.ox, q.ox + q.W - 4]) { let c = 0; for (let y = 0; y < N; y++) { let h = 0; for (let x = x0; x < x0 + 4; x++) h |= M[y * N + x]; c += h } if (c > q.H * 0.3) lati++ }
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
  const img = g.getImageData(0, 0, N, N)
  // la base: quante righe in fondo hanno la sagoma più larga della figura sopra (una base vista dall'alto è alta)
  const larg = righe.map(iv => iv.reduce((s, [a, b]) => s + b - a, 0)), mz = [...larg].sort((a, b) => a - b)[Math.floor(larg.length / 2)]
  let base = 0; for (let r = larg.length - 1; r >= 0 && larg[r] > mz * 2.2; r--) base++
  return { righe, img, N, top, alto, asse, nome, angolo: 0, accordo: 0, punte, M, punti: puntiAlti(src, L.quadro, M, N, top, alto, asse), base: base / larg.length }
}

// (con un poco di tolleranza: la sagoma letta sbaglia di qualche punto)

/** l'ombra portata: dentro la sagoma, la parte che ha il colore del fondo (solo più scura) ed è attaccata in basso */
function togliOmbra(M: Uint8Array, im: ImageData, N: number, q: { ox: number; oy: number; W: number; H: number }): Uint8Array {
  const d = im.data, bx: number[][] = []; for (let x = q.ox; x < q.ox + q.W; x++) for (const y of [q.oy + 1, q.oy + q.H - 2]) bx.push([x, y]); for (let y = q.oy; y < q.oy + q.H; y++) for (const x of [q.ox + 1, q.ox + q.W - 2]) bx.push([x, y])
  // il fondo come un piano di colore (c = a + b·x + c·y), dai bordi
  const fit = (ch: number) => { let n = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, sc = 0, sxc = 0, syc = 0; for (const [x, y] of bx) { const v = d[(y * N + x) * 4 + ch]; n++; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; sc += v; sxc += x * v; syc += y * v }
    const mx = sx / n, my = sy / n, vxx = sxx / n - mx * mx, vyy = syy / n - my * my, vxy = sxy / n - mx * my, cx = sxc / n - mx * sc / n, cy = syc / n - my * sc / n, det = vxx * vyy - vxy * vxy || 1, gx = (cx * vyy - cy * vxy) / det, gy = (cy * vxx - cx * vxy) / det
    return (x: number, y: number) => sc / n + gx * (x - mx) + gy * (y - my) }
  const P = [fit(0), fit(1), fit(2)], O = Uint8Array.from(M)
  // dentro la sagoma, due gruppi di luce (Otsu): la cosa e qualcos'altro. Il gruppo chiaro che ha il colore del fondo
  // (stessa tinta, solo più scuro) e sta nella metà bassa è l'ombra in terra
  const Ls: number[] = []; for (let i = 0; i < N * N; i++) if (M[i]) Ls.push((d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3)
  const hist = new Array(256).fill(0); for (const v of Ls) hist[Math.min(255, Math.round(v))]++
  let tot = Ls.length, sum = 0; for (let t = 0; t < 256; t++) sum += t * hist[t]; let wB = 0, sB = 0, best0 = 0, soglia = 128
  for (let t = 0; t < 256; t++) { wB += hist[t]; if (!wB) continue; const wF = tot - wB; if (!wF) break; sB += t * hist[t]; const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) ** 2; if (v > best0) { best0 = v; soglia = t } }
  for (let i = 0; i < N * N; i++) { if (!M[i]) continue; const x = i % N, y = (i / N) | 0, L = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3; if (L <= soglia || y < q.oy + q.H * 0.45) continue
    const b = P.map(f => Math.max(1, f(x, y))), rat = [0, 1, 2].map(k => d[i * 4 + k] / b[k])
    if (Math.max(...rat) - Math.min(...rat) < 0.12 && rat[0] < 1.02) O[i] = 0 }
  const lab = new Int32Array(N * N).fill(-1); let best = -1, bn = 0, id = 0
  for (let i = 0; i < N * N; i++) { if (!O[i] || lab[i] >= 0) continue; const st = [i]; lab[i] = id; let n = 0; while (st.length) { const j = st.pop()!; n++; const x = j % N, y = (j / N) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const k = Y * N + X; if (O[k] && lab[k] < 0) { lab[k] = id; st.push(k) } } } if (n > bn) { bn = n; best = id } id++ }
  const out = Uint8Array.from(lab, v => v === best ? 1 : 0)
  // i buchi chiusi si riempiono (un riflesso sul bronzo non è un buco)
  const fuori = new Uint8Array(N * N), st: number[] = []; for (let x = 0; x < N; x++) for (const y of [0, N - 1]) { const i = y * N + x; if (!out[i]) { fuori[i] = 1; st.push(i) } } for (let y = 0; y < N; y++) for (const x of [0, N - 1]) { const i = y * N + x; if (!out[i] && !fuori[i]) { fuori[i] = 1; st.push(i) } }
  while (st.length) { const i = st.pop()!, x = i % N, y = (i / N) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const j = Y * N + X; if (!out[j] && !fuori[j]) { fuori[j] = 1; st.push(j) } } }
  // solo i buchi piccoli: uno spazio grande chiuso (fra le gambe e la base) è fondo vero
  const lab2 = new Int32Array(N * N).fill(-1), dim: number[] = []; for (let i = 0; i < N * N; i++) { if (fuori[i] || out[i] || lab2[i] >= 0) continue; const id2 = dim.length, s2 = [i]; lab2[i] = id2; let n = 0; while (s2.length) { const j = s2.pop()!; n++; const x = j % N, y = (j / N) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const k = Y * N + X; if (!fuori[k] && !out[k] && lab2[k] < 0) { lab2[k] = id2; s2.push(k) } } } dim.push(n) }
  return Uint8Array.from(out, (v, i) => v || (lab2[i] >= 0 && dim[lab2[i]] < bn * 0.02) ? 1 : 0)
}
/** i punti cercati sull'immagine più grande (la figura sottile, a 192, non ha abbastanza dentro) */
function puntiAlti(src: HTMLImageElement, q: { ox: number; oy: number; W: number; H: number }, M: Uint8Array, N: number, top: number, alto: number, asse: number): Punto[] {
  const f = 3, N2 = N * f, c = document.createElement('canvas'); c.width = c.height = N2; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(src, q.ox * f, q.oy * f, q.W * f, q.H * f)
  const M2 = new Uint8Array(N2 * N2); for (let y = 0; y < N2; y++) for (let x = 0; x < N2; x++) M2[y * N2 + x] = M[Math.floor(y / f) * N + Math.floor(x / f)]
  return puntiDi(g.getImageData(0, 0, N2, N2), M2, N2, top * f, alto * f, asse * f, 80)
}
/** i punti riconoscibili dentro la cosa (angoli del chiaroscuro: riflessi, pieghe, spigoli), ognuno con com'è attorno */
function puntiDi(im: ImageData, M: Uint8Array, N: number, top: number, alto: number, asse: number, quanti = 60): Punto[] {
  const Y = new Float32Array(N * N); for (let i = 0; i < N * N; i++) Y[i] = (im.data[i * 4] * 0.3 + im.data[i * 4 + 1] * 0.59 + im.data[i * 4 + 2] * 0.11) / 255
  const R = new Float32Array(N * N)
  for (let y = 3; y < N - 3; y++) for (let x = 3; x < N - 3; x++) { const i = y * N + x; if (!M[i]) continue; let a = 0, b = 0, c = 0
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const j = i + dy * N + dx, gx = (Y[j + 1] - Y[j - 1]) / 2, gy = (Y[j + N] - Y[j - N]) / 2; a += gx * gx; b += gy * gy; c += gx * gy }
    R[i] = a * b - c * c - 0.05 * (a + b) ** 2 }
  // dentro, non sul bordo della sagoma (il bordo cambia girando: non è un punto della cosa)
  const lontano = (x: number, y: number) => { for (let dy = -4; dy <= 4; dy += 2) for (let dx = -4; dx <= 4; dx += 2) { const X = x + dx, Yy = y + dy; if (X < 0 || Yy < 0 || X >= N || Yy >= N || !M[Yy * N + X]) return false } return true }
  const cand: { i: number; r: number }[] = []
  for (let y = 4; y < N - 4; y++) for (let x = 4; x < N - 4; x++) { const i = y * N + x; if (R[i] <= 0) continue; let max = true; for (let dy = -3; dy <= 3 && max; dy++) for (let dx = -3; dx <= 3; dx++) if (R[i + dy * N + dx] > R[i]) { max = false; break } if (max && lontano(x, y)) cand.push({ i, r: R[i] }) }
  cand.sort((a, b) => b.r - a.r)
  const rr = Math.max(3, alto * 0.035)
  return cand.slice(0, quanti).map(({ i }) => { const x = i % N, y = (i / N) | 0, d = new Float32Array(49); let m = 0
    for (let a = 0; a < 7; a++) for (let b = 0; b < 7; b++) { const X = Math.round(x + (b - 3) / 3 * rr), Yy = Math.round(y + (a - 3) / 3 * rr); d[a * 7 + b] = X >= 0 && Yy >= 0 && X < N && Yy < N ? Y[Yy * N + X] : 0; m += d[a * 7 + b] }
    m /= 49; let v = 0; for (let k = 0; k < 49; k++) { d[k] -= m; v += d[k] * d[k] } v = Math.sqrt(v) || 1; for (let k = 0; k < 49; k++) d[k] /= v
    return { h: (y - top) / alto, u: (x - asse) / alto, d } })
}
const ncc = (a: Float32Array, b: Float32Array) => { let s = 0; for (let k = 0; k < a.length; k++) s += a[k] * b[k]; return s }
/** le tracce: lo stesso punto in più foto (stessa altezza, stesso aspetto, e il migliore senza rivali) */
function tracce(V: Veduta[]): { k: number; u: number }[][] {
  const nodi: { k: number; p: Punto }[] = []; V.forEach((v, k) => v.punti.forEach(p => nodi.push({ k, p })))
  const par = nodi.map((_, i) => i), trova = (a: number): number => par[a] === a ? a : (par[a] = trova(par[a]))
  for (let a = 0; a < nodi.length; a++) for (let kb = 0; kb < V.length; kb++) { if (kb === nodi[a].k) continue
    let b1 = -1, s1 = -2, s2 = -2; for (let b = 0; b < nodi.length; b++) { if (nodi[b].k !== kb || Math.abs(nodi[b].p.h - nodi[a].p.h) > 0.025) continue; const s = ncc(nodi[a].p.d, nodi[b].p.d); if (s > s1) { s2 = s1; s1 = s; b1 = b } else if (s > s2) s2 = s }
    if (b1 >= 0 && s1 > 0.7 && s1 - s2 > 0.08) par[trova(a)] = trova(b1) }
  const gruppi = new Map<number, number[]>(); nodi.forEach((_, i) => { const r = trova(i); (gruppi.get(r) ?? gruppi.set(r, []).get(r)!).push(i) })
  const out: { k: number; u: number }[][] = []
  for (const g of gruppi.values()) { const ks = new Set(g.map(i => nodi[i].k)); if (ks.size < 3 || ks.size !== g.length) continue; out.push(g.map(i => ({ k: nodi[i].k, u: nodi[i].p.u }))) }
  return out
}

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
  const bm = [...V0.map(v => v.base)].sort((a, b) => a - b)[Math.floor(V0.length / 2)], alte = V0.filter(v => v.base > bm * 1.8 + 0.02)
  if (alte.length && alte.length <= V0.length - 3) { dice.push(`${alte.map(v => v.nome).join(', ')}: prese dall'alto (la base si vede larga), le tengo solo per il colore`); V0 = V0.filter(v => !alte.includes(v)) }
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
export function angoliDaPunte(V: Veduta[], passi = 72): { angoli: number[]; errore: number[]; dice: string } {
  const n = V.length, ang = V.map((_, i) => i * 2 * Math.PI / n), T = tracce(V)
  const err = (A: number[]) => { const per = new Array(n).fill(0), pc = new Array(n).fill(0), tutti: number[] = []
    for (const obs of T) { let a11 = 0, a12 = 0, a22 = 0, b1 = 0, b2 = 0; for (const o of obs) { const c = Math.cos(A[o.k]), s = Math.sin(A[o.k]); a11 += c * c; a12 += c * s; a22 += s * s; b1 += c * o.u; b2 += s * o.u }
      const det = a11 * a22 - a12 * a12; if (Math.abs(det) < 1e-6) continue; const x = (a22 * b1 - a12 * b2) / det, z = (a11 * b2 - a12 * b1) / det
      for (const o of obs) { const e = (x * Math.cos(A[o.k]) + z * Math.sin(A[o.k]) - o.u) ** 2; tutti.push(e); per[o.k] += e; pc[o.k]++ } }
    // robusto: i peggiori (abbinamenti sbagliati) contano poco
    tutti.sort((a, b) => a - b); const keep = tutti.slice(0, Math.max(1, Math.floor(tutti.length * 0.75)))
    return { m: keep.length ? keep.reduce((s, v) => s + v, 0) / keep.length : 1, per: per.map((e, k) => pc[k] ? Math.sqrt(e / pc[k]) : 1) } }
  // più partenze (gli angoli sbagliati all'inizio portano in buche false): si tiene la migliore
  let best = ang.slice(), be = Infinity
  for (let start = 0; start < 6; start++) { const A = V.map((_, i) => i === 0 ? 0 : ((i * (start + 1) * 2 * Math.PI / (n + start)) % (2 * Math.PI)))
    for (let giro = 0; giro < 4; giro++) for (let k = 1; k < n; k++) { let bk = A[k], bek = Infinity; for (let p = 0; p < passi; p++) { const B = A.slice(); B[k] = p * 2 * Math.PI / passi; const e = err(B).m; if (e < bek) { bek = e; bk = B[k] } } A[k] = bk }
    const e = err(A).m; if (e < be) { be = e; best = A } }
  const E = err(best)
  return { angoli: best, errore: E.per, dice: `seguo ${T.length} punti da una foto all'altra (riflessi, pieghe, spigoli: riconosciuti da come sono fatti attorno); scarto ${(Math.sqrt(E.m) * 100).toFixed(1)}% dell'altezza` }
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
