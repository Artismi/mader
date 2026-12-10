// Distinguere le cose quando non c'è colore: in un'incisione il leone, le foglie, il cielo e le persone sono fatti con
// segni diversi. Il cielo ha linee rade e parallele, le foglie segni fitti e disordinati, il pelo e i corpi tratteggi
// che curvano seguendo la forma, i contorni linee lunghe e scure. Si misura per ogni punto: quanto è fitto il segno,
// in che direzione va, quanto i segni vanno d'accordo (coerenza), quanto è scuro da lontano. Poi si cresce per regioni
// dove queste misure restano simili, e si fondono le vicine che si somigliano. Ogni regione è una cosa da ridisegnare
// con il suo tipo di segno.
type Pt = [number, number]
export type Trama = { id: number; area: number; fitto: number; direzione: number; coerenza: number; luce: number; cx: number; cy: number; tipo: string }
export type LetturaTrame = { W: number; H: number; lab: Int32Array; regioni: Trama[]; F: Float32Array; /** la luce da vicino (quanto scuro va il segno) */ tono: Float32Array }

const box = (A: Float32Array, W: number, H: number, r: number) => { const t = new Float32Array(W * H), o = new Float32Array(W * H)
  for (let y = 0; y < H; y++) { let s = 0; for (let x = -r; x <= r; x++) s += A[y * W + Math.min(W - 1, Math.max(0, x))]; for (let x = 0; x < W; x++) { t[y * W + x] = s / (2 * r + 1); s += A[y * W + Math.min(W - 1, x + r + 1)] - A[y * W + Math.max(0, x - r)] } }
  for (let x = 0; x < W; x++) { let s = 0; for (let y = -r; y <= r; y++) s += t[Math.min(H - 1, Math.max(0, y)) * W + x]; for (let y = 0; y < H; y++) { o[y * W + x] = s / (2 * r + 1); s += t[Math.min(H - 1, y + r + 1) * W + x] - t[Math.max(0, y - r) * W + x] } }
  return o }

export function leggiTrame(src: CanvasImageSource, w: number, h: number, o: { lato?: number; quante?: number } = {}): LetturaTrame {
  const lato = o.lato ?? 400, k = Math.min(1, lato / Math.max(w, h)), W = Math.round(w * k), H = Math.round(h * k)
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true })!; g.drawImage(src, 0, 0, W, H)
  const d = g.getImageData(0, 0, W, H).data, Y = new Float32Array(W * H); for (let i = 0; i < W * H; i++) Y[i] = (0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]) / 255
  // l'inchiostro: più scuro del suo intorno (così conta il segno, non l'ombra larga)
  const mloc = box(Y, W, H, 6), ink = new Float32Array(W * H); for (let i = 0; i < W * H; i++) ink[i] = Math.max(0, mloc[i] - Y[i] + 0.02) > 0.06 ? 1 : 0
  const R = Math.max(4, Math.round(Math.min(W, H) / 60))
  const fitto = box(ink, W, H, R), luce = box(Y, W, H, R), tono = box(Y, W, H, 2)
  // la direzione dei segni: il tensore di struttura (gradienti mediati), coerenza = quanto i segni sono paralleli
  const gx = new Float32Array(W * H), gy = new Float32Array(W * H)
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; gx[i] = (Y[i + 1] - Y[i - 1]) / 2; gy[i] = (Y[i + W] - Y[i - W]) / 2 }
  const jxx = box(gx.map((v, i) => v * v), W, H, R), jyy = box(gy.map((v, i) => v * v), W, H, R), jxy = box(gx.map((v, i) => v * gy[i]), W, H, R)
  // le caratteristiche di ogni punto: fitto, coerenza·(cos2θ, sin2θ), luce, energia dei segni
  const F = new Float32Array(W * H * 5), ener = box(gx.map((v, i) => Math.hypot(v, gy[i])), W, H, R)
  let emax = 1e-6; for (let i = 0; i < W * H; i++) emax = Math.max(emax, ener[i])
  for (let i = 0; i < W * H; i++) { const a = jxx[i], b = jyy[i], c = jxy[i], tr = a + b + 1e-9, coh = Math.sqrt((a - b) ** 2 + 4 * c * c) / tr, th2 = Math.atan2(2 * c, a - b)
    F[i * 5] = fitto[i] * 2; F[i * 5 + 1] = coh * Math.cos(th2); F[i * 5 + 2] = coh * Math.sin(th2); F[i * 5 + 3] = luce[i] * 3; F[i * 5 + 4] = ener[i] / emax }
  // superpixel su una griglia, poi fusione dei vicini simili finché restano 'quante' regioni
  const S = Math.max(6, Math.round(Math.sqrt(W * H / 900))), gw = Math.ceil(W / S), gh = Math.ceil(H / S), n = gw * gh
  const lab = new Int32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) lab[y * W + x] = Math.min(gh - 1, (y / S) | 0) * gw + Math.min(gw - 1, (x / S) | 0)
  // pochi giri di k-medie locali (SLIC) sulle caratteristiche più la posizione
  const cen = new Float32Array(n * 7)
  const ricalcola = () => { cen.fill(0); const c = new Float32Array(n); for (let i = 0; i < W * H; i++) { const l = lab[i]; c[l]++; for (let f = 0; f < 5; f++) cen[l * 7 + f] += F[i * 5 + f]; cen[l * 7 + 5] += i % W; cen[l * 7 + 6] += (i / W) | 0 } for (let l = 0; l < n; l++) if (c[l]) for (let f = 0; f < 7; f++) cen[l * 7 + f] /= c[l] }
  ricalcola()
  for (let giro = 0; giro < 4; giro++) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, gx0 = Math.min(gw - 1, (x / S) | 0), gy0 = Math.min(gh - 1, (y / S) | 0); let best = lab[i], bd = Infinity
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = gx0 + dx, Yy = gy0 + dy; if (X < 0 || Yy < 0 || X >= gw || Yy >= gh) continue; const l = Yy * gw + X; let dd = 0; for (let f = 0; f < 5; f++) dd += (F[i * 5 + f] - cen[l * 7 + f]) ** 2; dd += 0.25 * (((x - cen[l * 7 + 5]) / S) ** 2 + ((y - cen[l * 7 + 6]) / S) ** 2); if (dd < bd) { bd = dd; best = l } }
      lab[i] = best } ricalcola() }
  // fusione: la coppia di vicini più simile, pesata per grandezza (le piccole si fondono prima)
  const par = Int32Array.from({ length: n }, (_, i) => i), trova = (a: number): number => par[a] === a ? a : (par[a] = trova(par[a]))
  const somma = new Float64Array(n * 6); for (let i = 0; i < W * H; i++) { const l = lab[i]; somma[l * 6]++; for (let f = 0; f < 5; f++) somma[l * 6 + 1 + f] += F[i * 5 + f] }
  const vic = new Map<number, Set<number>>(); const add = (a: number, b: number) => { if (a === b) return; (vic.get(a) ?? vic.set(a, new Set()).get(a)!).add(b); (vic.get(b) ?? vic.set(b, new Set()).get(b)!).add(a) }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (x + 1 < W) add(lab[i], lab[i + 1]); if (y + 1 < H) add(lab[i], lab[i + W]) }
  const media = (a: number, f: number) => somma[a * 6 + 1 + f] / (somma[a * 6] || 1)
  const costo = (a: number, b: number) => { let d = 0; for (let f = 0; f < 5; f++) d += (media(a, f) - media(b, f)) ** 2; const na = somma[a * 6], nb = somma[b * 6]; return d * (na * nb / (na + nb)) }
  let vive = new Set<number>(); for (let l = 0; l < n; l++) if (somma[l * 6]) vive.add(l)
  const quante = o.quante ?? 12
  while (vive.size > quante) { let ba = -1, bb = -1, bc = Infinity
    for (const a of vive) for (const b of vic.get(a) ?? []) { if (b <= a || !vive.has(b)) continue; const c = costo(a, b); if (c < bc) { bc = c; ba = a; bb = b } }
    if (ba < 0) break
    for (let f = 0; f < 6; f++) somma[ba * 6 + f] += somma[bb * 6 + f]; par[bb] = ba; vive.delete(bb)
    const vb = vic.get(bb) ?? new Set(); for (const c of vb) { if (c === ba) continue; vic.get(c)?.delete(bb); add(ba, c) } vic.get(ba)?.delete(bb) }
  for (let i = 0; i < W * H; i++) lab[i] = trova(lab[i])
  const ids = [...vive], mappa = new Map(ids.map((v, i) => [v, i] as [number, number])); for (let i = 0; i < W * H; i++) lab[i] = mappa.get(lab[i])!
  const regioni: Trama[] = ids.map((a, id) => { let cx = 0, cy = 0, c = 0; for (let i = 0; i < W * H; i++) if (lab[i] === id) { cx += i % W; cy += (i / W) | 0; c++ }
    const fi = media(a, 0) / 2, coh = Math.hypot(media(a, 1), media(a, 2)), dir = Math.atan2(media(a, 2), media(a, 1)) / 2 + Math.PI / 2, lu = media(a, 3) / 3
    // il tipo di segno, detto a parole (serve all'abitante per scegliere come ridisegnarla)
    const tipo = fi < 0.12 && lu > 0.6 ? 'vuoto chiaro (cielo, carta)' : coh > 0.35 ? (fi > 0.35 ? 'tratteggio fitto e parallelo (ombra, pelo, panneggio)' : 'linee rade e parallele (cielo, acqua, piani)') : fi > 0.35 ? 'segni fitti e disordinati (foglie, erba, chioma)' : 'segni sparsi (rocce, terreno, dettagli)'
    return { id, area: c / (W * H), fitto: +fi.toFixed(2), direzione: +dir.toFixed(2), coerenza: +coh.toFixed(2), luce: +lu.toFixed(2), cx: cx / c / W, cy: cy / c / H, tipo } })
  return { W, H, lab, regioni, F, tono }
}

/** ridisegnare una regione col suo segno: tratti lungo la direzione locale, fitti quanto l'inchiostro letto */
export function tratteggia(g: CanvasRenderingContext2D, T: LetturaTrame, id: number, k: number, r: () => number, inchiostro = '#2a2620') {
  const { W, H, lab, F, tono } = T, passo = 2
  g.strokeStyle = inchiostro; g.lineCap = 'round'
  for (let y = 0; y < H; y += passo) for (let x = 0; x < W; x += passo) { const xx = Math.min(W - 1, x + Math.floor(r() * passo)), yy = Math.min(H - 1, y + Math.floor(r() * passo)), i = yy * W + xx
    if (lab[i] !== id) continue; const fi = Math.max(0, 1 - tono[i] * 1.15); if (r() > fi * fi * 1.4) continue
    // segue la direzione dei segni: si cammina lungo il flusso per qualche passo
    const coh = Math.hypot(F[i * 5 + 1], F[i * 5 + 2]), L = 2 + coh * 9 + r() * 2
    let px = xx, py = yy; g.lineWidth = (0.5 + fi) * k * 0.7; g.beginPath(); g.moveTo(px * k, py * k)
    for (let s = 0; s < L; s++) { const j = Math.min(H - 1, Math.max(0, Math.round(py))) * W + Math.min(W - 1, Math.max(0, Math.round(px))); if (lab[j] !== id) break
      const th = Math.atan2(F[j * 5 + 2], F[j * 5 + 1]) / 2 + Math.PI / 2, c = Math.hypot(F[j * 5 + 1], F[j * 5 + 2]), a = c > 0.15 ? th : th + (r() - 0.5) * 2.5
      px += Math.cos(a); py += Math.sin(a); g.lineTo(px * k, py * k) }
    g.stroke() }
}
