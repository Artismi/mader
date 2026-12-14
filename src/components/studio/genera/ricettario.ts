/**
 * Ricettario procedurale. Le diciannove ricette del laboratorio restano. Qui una ricetta non è più una funzione
 * scritta a mano: è un genoma di quattro famiglie di geni, nell'ordine in cui lavora un incisore:
 *
 *   SEGNO     cosa si disegna nella maschera (sigillo, crescita, membrana, rete, pennacchio, anelli, spine, fascia,
 *             svolazzi, falci, isoipse, tratteggio, puntinato, parola), uno o due, uniti, intersecati o sottratti
 *   DEFORMA   cosa gli succede (liquido, colata, fette, polare, caleido, onda, sfoca, toner), da zero a tre in fila
 *   MATERIA   come diventa inchiostro (piatto, due inchiostri fuori registro, cromo/oro/iride/gel/perla/nero lucido,
 *             retino, dither, sfumato, alone)
 *   POSA      come sta nella pagina (uno solo, specchiato, fregio, sparso, griglia, corona)
 *
 * Ogni gene ha i suoi numeri in 0..1, tarati dentro un intervallo in cui il gesto riesce. Lo stesso genoma più lo
 * stesso seme danno la stessa immagine. Gli abitanti generano genomi nuovi, li mutano, li incrociano e ricordano
 * quelli riusciti (il loro ricettario). Possono anche rompere gli intervalli (`fuori`): uscire dalla misura
 * per scelta, sapendo di farlo.
 */
import { blurMask, combine, dither, drawMask, fbm, halftone, kaleido, liquid, makeCanvas, maskToCanvas, newMask, noise2, polar, remap, rng, slices, stretch, text, fitSize, xerox, grain, type Ctx, type Mask, type Rnd } from './raster'
import { growth, inkPlume, sigil, thornRing, lozenge, taper, walk, whip, type Pt } from './strokes'
import { shade, type Material } from './material'
import { crescent, membrane, neuralNet } from './organic'
import { DISPLAY_FACES, FACES } from './fonts'
import { TONES, type Tone } from './recipes'

export type Gene = { k: string; p: number[] }
export type Genoma = {
  segno: Gene[]; unione: 'max' | 'min' | 'sub' | 'xor'
  deforma: Gene[]; materia: Gene; posa: Gene
  tono: number; grana: number
  /** rotture consapevoli: i numeri possono uscire dall'intervallo in cui il gesto riesce */
  fuori?: boolean
}

type Pezzo = { m: Mask; ctx?: undefined }
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const cl01 = (x: number) => Math.max(0, Math.min(1, x))

// ─── tratti continui: i segni solisti disegnati come li traccia una mano ─────
// Ogni ramo nasce dal tratto da cui parte: stesso punto, stessa direzione, stesso spessore in quel punto; poi si apre,
// si piega con una curvatura che cresce (la frusta) e finisce ad ago. Le spine sono rami brevi, non triangoli appoggiati.
type Ramo = { pts: Pt[]; ang: number[]; w: (t: number) => number }
function ramo(x: number, y: number, a: number, L: number, c0: number, c1: number, w0: number, gonfio: number, gamma = 2.4): Ramo {
  const { pts, angles } = whip(x, y, a, L, c0, c1, gamma, Math.max(0.8, L / 260))
  // parte esattamente da w0 (si salda al tratto madre), si gonfia appena, poi un assottigliamento lungo fino all'ago
  return { pts, ang: angles, w: t => (w0 * (1 - t) + w0 * gonfio * Math.sin(Math.PI * Math.min(1, t * 1.6)) * (1 - t)) * Math.pow(1 - t, 0.35) }
}
const traccia = (ctx: Ctx, b: Ramo) => taper(ctx, b.pts, t => b.w(t))
/** una spina che nasce da un ramo al punto t, tangente al ramo e poi divergente */
function spina(ctx: Ctx, b: Ramo, t: number, lato: number, L: number) {
  const i = Math.round(t * (b.pts.length - 1)), [x, y] = b.pts[i], a = b.ang[i], w0 = b.w(t)
  traccia(ctx, ramo(x, y, a + lato * 0.15, L, lato * 0.9, lato * 0.2, w0 * 0.95, 0, 1))
}

/** fascia: un'asse a fuso, e dai suoi fianchi rami che ne escono tangenti, si alzano e si chiudono a uncino */
function fascia(ctx: Ctx, r: Rnd, cx: number, cy: number, R: number, p: number[]) {
  const half = R * lerp(0.85, 1.05, p[0]), peso = lerp(0.6, 1.5, p[1]), wa = R * 0.03 * peso
  const asse: Pt[] = []; for (let i = 0; i <= 400; i++) asse.push([cx - half + 2 * half * i / 400, cy])
  const wAsse = (u: number) => wa * Math.pow(Math.sin(Math.PI * u), 0.6) // u in 0..1 lungo l'asse
  taper(ctx, asse, t => wAsse(t))
  const n = 2 + Math.floor(r() * 2), rami: { b: Ramo; t: number; lato: number }[] = []
  for (let k = 0; k < n; k++) {
    const u = 0.5 + (0.08 + 0.36 * (k + 0.5) / n), x = cx - half + 2 * half * u, su = k % 2 === 0 ? -1 : 1
    const L = R * lerp(0.55, 0.8, r()) * (1 - k * 0.2) * peso ** 0.3
    // esce dall'asse quasi parallelo (verso l'esterno), si alza e si richiude verso il centro: la frusta
    const b = ramo(x, cy, su * 0.2, L, su * 1.6, su * 9, wAsse(u) * 1.05, 1.6, 2)
    rami.push({ b, t: 0.35 + 0.15 * r(), lato: -su })
  }
  const disegna = () => { for (const x of rami) { traccia(ctx, x.b); spina(ctx, x.b, x.t, x.lato, R * 0.16 * peso) } }
  disegna(); ctx.save(); ctx.translate(2 * cx, 0); ctx.scale(-1, 1); disegna(); ctx.restore()
  // il nodo al centro: un rombo che nasce dall'asse (stesso nero, punte lunghe)
  const d = wa * 1.1; ctx.beginPath(); ctx.moveTo(cx, cy - d * 4); ctx.quadraticCurveTo(cx + d * 0.25, cy - d * 0.25, cx + d * 1.4, cy); ctx.quadraticCurveTo(cx + d * 0.25, cy + d * 0.25, cx, cy + d * 4); ctx.quadraticCurveTo(cx - d * 0.25, cy + d * 0.25, cx - d * 1.4, cy); ctx.quadraticCurveTo(cx - d * 0.25, cy - d * 0.25, cx, cy - d * 4); ctx.fill()
}

/** anelli: cerchi aperti tracciati a pennino (pieni e filetti secondo la direzione), che si chiudono ad ago;
 *  al più una fila di punti regolari dentro. Niente grumi. */
function anelli(ctx: Ctx, r: Rnd, cx: number, cy: number, R: number, p: number[]) {
  const n = 1 + Math.round(p[0] * 2), pen = -0.75, wMax = R * lerp(0.025, 0.06, p[2])
  for (let k = 0; k < n; k++) {
    const rr = R * (0.85 - k * lerp(0.12, 0.22, p[1])), off = k ? R * 0.05 * (r() - 0.5) : 0, a0 = r() * Math.PI * 2, giro = Math.PI * 2 * lerp(0.82, 0.96, r())
    const pts: Pt[] = []; for (let i = 0; i <= 720; i++) { const a = a0 + giro * i / 720; pts.push([cx + off + Math.cos(a) * rr, cy + Math.sin(a) * rr]) }
    const w = wMax * (1 - k * 0.3)
    taper(ctx, pts, (t, ang) => w * (0.12 + 0.88 * Math.abs(Math.sin(ang - pen))) * Math.pow(Math.min(1, t / 0.12), 0.8) * Math.pow(1 - t, 0.5))
  }
  if (p[3] > 0.45) { const m = 6 + Math.round(p[3] * 10), rr = R * (0.85 - n * 0.2) * 0.85, dim = wMax * 0.35; for (let i = 0; i < m; i++) { const a = (i / m) * Math.PI * 2; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, dim, 0, Math.PI * 2); ctx.fill() } }
}

/** svolazzi: un ghirigoro a pennino largo, un'onda che esce dal centro e si avvolge in una spirale aperta, specchiato;
 *  il secondo ghirigoro nasce dal primo (stesso punto, stessa direzione), non accanto */
function svolazzi(ctx: Ctx, r: Rnd, cx: number, cy: number, R: number, p: number[]) {
  const pen = -0.6, nib = R * lerp(0.05, 0.09, p[3]), L = R * lerp(1.1, 1.6, p[1]), giri = lerp(16, 30, p[2])
  const pennino = (b: { pts: Pt[] }, peso: number) => taper(ctx, b.pts, (t, a) => nib * peso * (0.1 + 0.9 * Math.abs(Math.sin(a - pen))) * Math.pow(Math.min(1, t / 0.06), 0.6) * Math.pow(1 - t, 0.45))
  const uno = () => {
    const a = whip(cx + nib * 0.6, cy, -0.35, L, -1.2, giri, 2.2, Math.max(0.8, L / 400)); pennino(a, 1)
    if (p[0] > 0.3) { const i = Math.round(a.pts.length * lerp(0.25, 0.4, r())), [x, y] = a.pts[i]; pennino(whip(x, y, a.angles[i], L * 0.45, 0.6, -giri * 0.75, 2.2, Math.max(0.8, L / 400)), 0.7) }
    if (p[0] > 0.7) { const i = Math.round(a.pts.length * 0.12), [x, y] = a.pts[i]; pennino(whip(x, y, a.angles[i], L * 0.35, 1.4, giri * 0.6, 2.2, Math.max(0.8, L / 400)), 0.55) }
  }
  uno(); ctx.save(); ctx.translate(2 * cx, 0); ctx.scale(-1, 1); uno(); ctx.restore()
  lozenge(ctx, cx, cy, nib * 1.3)
}

// ─── segni disegnati con cura: luce, contorni, incisione ─────────────────────
const sstep = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** il tono di una sfera illuminata (0 luce .. 1 ombra), con il bordo che sfuma: la forma che incisione e puntinato descrivono */
function tonoSfera(x: number, y: number, cx: number, cy: number, R: number, lx: number, ly: number): { t: number; z: number; dentro: number } {
  const u = (x - cx) / R, v = (y - cy) / R, d2 = u * u + v * v
  if (d2 >= 1) return { t: 0, z: 0, dentro: 0 }
  const z = Math.sqrt(1 - d2), lz = Math.sqrt(Math.max(0, 1 - lx * lx - ly * ly)), lam = Math.max(0, u * lx + v * ly + z * lz)
  return { t: Math.min(1, Math.pow(1 - lam, 1.3) * 1.05), z, dentro: sstep(1, 0.985, Math.sqrt(d2)) }
}

/** corona di spine: un anello a fuso e le spine che fanno parte del suo contorno (fianchi concavi, punta a uncino) */
function corona(ctx: Ctx, r: Rnd, cx: number, cy: number, R: number, p: number[]) {
  const R0 = R * lerp(0.6, 0.8, p[0]), w = R * lerp(0.025, 0.06, p[2]), n = Math.round(lerp(9, 30, p[1])), verso = r() < 0.5 ? -1 : 1
  const sp = Array.from({ length: n }, (_, i) => ({ a: (i + 0.3 * (r() - 0.5)) / n * Math.PI * 2, L: R * lerp(0.08, 0.2, p[2]) * (0.75 + 0.5 * r()), fuori: i % 3 === 2 && p[1] > 0.5 ? -1 : 1 }))
  const wA = Math.PI * 2 / n * 0.45
  const bordo = (lato: number) => { const pts: Pt[] = []; const m = 2400
    for (let i = 0; i <= m; i++) { let a = (i / m) * Math.PI * 2, rr = R0 + lato * w / 2 * (0.75 + 0.25 * Math.sin(a * 3 + 1))
      for (const s of sp) { if (s.fuori !== lato) continue; let d = a - s.a; d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2; const x = Math.abs(d) / wA; if (x >= 1) continue; const f = Math.pow(1 - x, 3); rr += lato * s.L * f; a += verso * 0.35 * (s.L / R0) * Math.pow(f, 4) }
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]) }
    return pts }
  const est = bordo(1), int = bordo(-1)
  ctx.beginPath(); est.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath()
  for (let i = int.length - 1; i >= 0; i--) i === int.length - 1 ? ctx.moveTo(int[i][0], int[i][1]) : ctx.lineTo(int[i][0], int[i][1]); ctx.closePath()
  ctx.fill('evenodd')
}

/** isoipse: curve di livello di spessore costante (la distanza dalla curva divisa per la pendenza), come una carta incisa */
function isoipse(W: number, H: number, cx: number, cy: number, R: number, p: number[], seed: number): Mask {
  const n = noise2(seed), m = newMask(W, H), f = lerp(0.6, 1.8, p[0]) / R, k = lerp(4, 10, p[1]), lw = Math.max(0.7, R * lerp(0.0025, 0.009, p[2]))
  const v = (x: number, y: number) => (fbm(n, x * f, y * f, 3) + 0.6 * Math.hypot(x - cx, y - cy) / R * (p[0] - 0.3)) * k
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = Math.hypot(x - cx, y - cy) / R; if (d > 1.02) continue
    const c = v(x, y), gx = (v(x + 1, y) - v(x - 1, y)) / 2, gy = (v(x, y + 1) - v(x, y - 1)) / 2, g = Math.hypot(gx, gy) + 1e-6
    const dist = Math.abs(c - Math.round(c)) / g, ink = 1 - sstep(lw * 0.5, lw * 0.5 + 1, dist)
    // ogni quinta curva più spessa, come nelle carte
    const maestra = Math.round(c) % 5 === 0 ? 1 - sstep(lw, lw + 1, dist) : 0
    m.a[y * W + x] = 255 * Math.max(ink, maestra) * sstep(1.02, 0.9, d) }
  return m
}

/** incisione: una sfera (o un ciottolo) descritta da linee parallele che si gonfiano nell'ombra e seguono la forma */
function incisione(W: number, H: number, cx: number, cy: number, R: number, p: number[], seed: number): Mask {
  const m = newMask(W, H), passo = R * lerp(0.022, 0.05, p[0]), ang = lerp(-0.9, 0.9, p[1]), ca = Math.cos(ang), sa = Math.sin(ang), n = noise2(seed)
  const la = lerp(-2.4, -0.6, p[2]), lx = Math.cos(la) * 0.7, ly = Math.sin(la) * 0.7, croce = p[3] > 0.5, pietra = p[1] > 0.7
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const deform = pietra ? 1 + 0.18 * fbm(n, Math.atan2(y - cy, x - cx) * 0.8, 0.5, 2) : 1
    const T = tonoSfera(cx + (x - cx) / deform, cy + (y - cy) / deform, cx, cy, R, lx, ly); if (!T.dentro) continue
    // la linea curva sulla superficie: la coordinata perpendicolare si sposta con la profondità
    const u = (-(x - cx) * sa + (y - cy) * ca) + T.z * R * 0.35, fr = Math.abs(((u / passo) % 1 + 1) % 1 - 0.5) * passo
    const w = passo * 0.5 * Math.min(0.95, 0.08 + T.t * 0.95)
    let ink = 1 - sstep(w - 0.6, w + 0.6, fr)
    if (croce && T.t > 0.62) { const u2 = ((x - cx) * ca + (y - cy) * sa) + T.z * R * 0.3, f2 = Math.abs(((u2 / passo) % 1 + 1) % 1 - 0.5) * passo, w2 = passo * 0.5 * (T.t - 0.62) * 1.6; ink = Math.max(ink, 1 - sstep(w2 - 0.6, w2 + 0.6, f2)) }
    m.a[y * W + x] = 255 * ink * T.dentro }
  return m
}

/** puntinato: la stessa sfera fatta a punti, uno per cella di una griglia mossa, più fitti nell'ombra (lo stipple) */
function puntinato(ctx: Ctx, r: Rnd, cx: number, cy: number, R: number, p: number[]) {
  const c = R * lerp(0.014, 0.03, p[0]), dim = c * lerp(0.22, 0.38, p[1]), la = lerp(-2.4, -0.6, p[2]), lx = Math.cos(la) * 0.7, ly = Math.sin(la) * 0.7
  for (let y = cy - R; y < cy + R; y += c) for (let x = cx - R; x < cx + R; x += c) {
    const px = x + (r() - 0.5) * c * 0.9, py = y + (r() - 0.5) * c * 0.9, T = tonoSfera(px, py, cx, cy, R, lx, ly)
    if (!T.dentro || r() > Math.pow(T.t, 1.4) * 1.1) continue
    ctx.beginPath(); ctx.arc(px, py, dim * (0.8 + 0.4 * r()), 0, Math.PI * 2); ctx.fill() }
}

/** rosone: petali a mandorla in due o tre giri sfalsati, ognuno con il suo vuoto dentro; un bottone al centro */
function rosone(ctx: Ctx, r: Rnd, cx: number, cy: number, R: number, p: number[]) {
  const n = Math.round(lerp(6, 16, p[0])), giri = 1 + Math.round(p[1] * 2), pieno = p[2] > 0.5
  const petalo = (a: number, r0: number, r1: number, larg: number) => {
    const L = r1 - r0, ca = Math.cos(a), sa = Math.sin(a), P = (u: number, v: number): [number, number] => [cx + ca * (r0 + u * L) - sa * v, cy + sa * (r0 + u * L) + ca * v]
    const forma = (k: number) => { const pts: [number, number][] = []; for (let i = 0; i <= 60; i++) { const u = i / 60; pts.push(P(0.5 + (u - 0.5) * k, larg * k * Math.pow(Math.sin(Math.PI * u), 0.85))) } for (let i = 60; i >= 0; i--) { const u = i / 60; pts.push(P(0.5 + (u - 0.5) * k, -larg * k * Math.pow(Math.sin(Math.PI * u), 0.85))) } return pts }
    ctx.beginPath(); forma(1).forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath()
    if (!pieno) { const q = forma(0.72); q.reverse().forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath() }
    ctx.fill('evenodd')
  }
  for (let g = giri - 1; g >= 0; g--) { const r0 = R * (0.16 + g * 0.24), r1 = r0 + R * lerp(0.3, 0.42, p[3]), off = g % 2 ? Math.PI / n : 0
    for (let i = 0; i < n; i++) petalo(off + (i / n) * Math.PI * 2, r0, r1, (r1 - r0) * Math.tan(Math.PI / n) * 0.55) }
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.1, 0, Math.PI * 2); ctx.fill()
  ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(cx, cy, R * 0.06, 0, Math.PI * 2); ctx.fill(); ctx.globalCompositeOperation = 'source-over'
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.035, 0, Math.PI * 2); ctx.fill(); void r
}

/** onde: linee di flusso a distanza costante (non si toccano mai), sottili e lunghe, dentro un cerchio che sfuma */
function onde(ctx: Ctx, r: Rnd, cx: number, cy: number, R: number, p: number[], seed: number) {
  const n = noise2(seed), gap = R * lerp(0.025, 0.06, p[0]), f = lerp(0.5, 1.8, p[1]) / R, lw = Math.max(0.6, gap * lerp(0.12, 0.35, p[2])), vortice = p[3]
  const cs = gap * 0.5, G = new Map<string, Pt[]>(), key = (x: number, y: number) => `${Math.floor(x / cs)},${Math.floor(y / cs)}`
  const vicino = (x: number, y: number, d: number) => { const gx = Math.floor(x / cs), gy = Math.floor(y / cs), k = Math.ceil(d / cs); for (let i = -k; i <= k; i++) for (let j = -k; j <= k; j++) { const c = G.get(`${gx + i},${gy + j}`); if (c) for (const q of c) if (Math.hypot(q[0] - x, q[1] - y) < d) return true } return false }
  const ang = (x: number, y: number) => fbm(n, x * f, y * f, 2) * Math.PI * 1.6 + vortice * Math.atan2(y - cy, x - cx) * 1.0
  const dentro = (x: number, y: number) => Math.hypot(x - cx, y - cy) < R * 0.98
  const semi: Pt[] = []; for (let y = cy - R; y < cy + R; y += gap * 1.5) for (let x = cx - R; x < cx + R; x += gap * 1.5) semi.push([x + (r() - 0.5) * gap, y + (r() - 0.5) * gap])
  for (let i = semi.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [semi[i], semi[j]] = [semi[j], semi[i]] }
  const passo = gap * 0.3
  for (const [sx, sy] of semi) { if (!dentro(sx, sy) || vicino(sx, sy, gap)) continue
    const linea: Pt[] = [[sx, sy]]
    for (const dir of [1, -1]) { let x = sx, y = sy; const mezza: Pt[] = []
      for (let k = 0; k < 600; k++) { const a = ang(x, y); x += Math.cos(a) * passo * dir; y += Math.sin(a) * passo * dir; if (!dentro(x, y) || vicino(x, y, gap * 0.9)) break; mezza.push([x, y]) }
      if (dir > 0) linea.push(...mezza); else linea.unshift(...mezza.reverse()) }
    if (linea.length < 12) continue
    for (const q of linea) { const k = key(q[0], q[1]); const c = G.get(k); if (c) c.push(q); else G.set(k, [q]) }
    taper(ctx, linea, t => lw * Math.pow(Math.sin(Math.PI * t), 0.3)) }
}

/** fillotassi: l'angolo d'oro, come i semi del girasole; ogni seme una mandorla orientata, più grande verso il bordo */
function fillotassi(ctx: Ctx, cx: number, cy: number, R: number, p: number[]) {
  const N = Math.round(lerp(120, 700, p[0])), c = R / Math.sqrt(N), d = 137.50776 * Math.PI / 180, forma = Math.floor(p[1] * 3), cresce = lerp(0.3, 1, p[2])
  for (let i = 1; i <= N; i++) { const rr = c * Math.sqrt(i), a = i * d, x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr, s = c * 0.42 * (1 - cresce + cresce * rr / R + 0.2)
    ctx.save(); ctx.translate(x, y); ctx.rotate(a)
    if (forma === 0) { ctx.beginPath(); ctx.arc(0, 0, s * 0.8, 0, Math.PI * 2); ctx.fill() }
    else if (forma === 1) { ctx.beginPath(); ctx.moveTo(-s * 1.3, 0); ctx.quadraticCurveTo(0, -s * 0.8, s * 1.3, 0); ctx.quadraticCurveTo(0, s * 0.8, -s * 1.3, 0); ctx.fill() }
    else { ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.7, 0); ctx.lineTo(0, s); ctx.lineTo(-s * 0.7, 0); ctx.closePath(); ctx.fill() }
    ctx.restore() }
}

/** piuma: un rachide che si piega, e le barbe che nascono da lui, fitte, curve verso la punta; qua e là si aprono */
function piuma(ctx: Ctx, r: Rnd, cx: number, cy: number, R: number, p: number[]) {
  const L = R * 1.8, curva = lerp(-0.8, 0.8, p[0]), dens = Math.round(lerp(50, 140, p[1])), larg = R * lerp(0.28, 0.5, p[2])
  const rach = whip(cx - Math.sin(-0.2) * L / 2, cy + L / 2, -Math.PI / 2 - 0.2, L, curva * 0.5, curva, 1.5, Math.max(0.8, L / 500))
  taper(ctx, rach.pts, t => R * 0.022 * Math.pow(1 - t, 0.7) + 0.4)
  const env = (t: number) => Math.pow(Math.sin(Math.PI * Math.min(1, (t - 0.12) / 0.88)), 0.8) * (t > 0.12 ? 1 : 0)
  for (const lato of [1, -1]) { let apre = 0
    for (let i = 0; i < dens; i++) { const t = 0.12 + 0.86 * i / dens, j = Math.round(t * (rach.pts.length - 1)), [x, y] = rach.pts[j], a = rach.angles[j]
      if (r() < 0.04) apre = 2 + Math.floor(r() * 4); const sl = apre-- > 0 ? 0.25 : 0
      const b = whip(x, y, a + lato * (0.75 + sl), larg * env(t) * (0.9 + 0.2 * r()), -lato * 0.5, -lato * 0.9, 1.6, 1)
      taper(ctx, b.pts, q => R * 0.006 * (1 - q) + 0.35) } }
}

/** fiamma: lingue che salgono da una base comune, si gonfiano, si torcono e finiscono ad ago; la base le tiene insieme */
function fiamma(ctx: Ctx, r: Rnd, cx: number, cy: number, R: number, p: number[], seed: number) {
  const n = 3 + Math.round(p[0] * 5), alt = R * lerp(1.2, 1.8, p[1]), torsione = lerp(0.6, 2.4, p[2]), base = cy + R * 0.85, nz = noise2(seed)
  for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) - 0.5 : 0, x0 = cx + u * R * 0.7, h = alt * (1 - Math.abs(u) * 1.1) * (0.8 + 0.3 * r())
    const pts: Pt[] = []; for (let k = 0; k <= 120; k++) { const t = k / 120; pts.push([x0 + u * R * 0.35 * t + Math.sin(t * Math.PI * torsione + i) * R * 0.08 * t + nz(i, t * 2) * R * 0.05 * t, base - h * t]) }
    const w = R * lerp(0.16, 0.3, p[3]) * (1 - Math.abs(u) * 0.8)
    taper(ctx, pts, t => w * Math.pow(Math.sin(Math.PI * Math.min(1, 0.25 + t * 0.75)), 0.9) * Math.pow(1 - t, 0.6)) }
  ctx.beginPath(); ctx.ellipse(cx, base, R * 0.5, R * 0.09, 0, 0, Math.PI * 2); ctx.fill()
}

/** schegge: un disco che si spacca in schegge di Voronoi, con fessure sottili; qualcuna salta via o manca */
function schegge(W: number, H: number, cx: number, cy: number, R: number, p: number[], r: Rnd): Mask {
  const N = Math.round(lerp(8, 40, p[0])), gap = Math.max(1, R * lerp(0.006, 0.025, p[1])), esplode = R * lerp(0, 0.03, p[2]), manca = lerp(0, 0.3, p[3])
  const S = Array.from({ length: N }, () => { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R; return { x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, via: r() < manca } })
  const sh = S.map(s => { const dx = s.x - cx, dy = s.y - cy, d = Math.hypot(dx, dy) || 1; return [dx / d * esplode * (d / R), dy / d * esplode * (d / R)] })
  const m = newMask(W, H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    // ogni scheggia si sposta: si guarda da dove viene il pixel per ognuna e si tiene la più vicina coerente
    let best = 0
    for (let k = 0; k < N; k++) { if (S[k].via) continue; const ox = x - sh[k][0], oy = y - sh[k][1]; if (Math.hypot(ox - cx, oy - cy) > R) continue
      let d1 = Infinity, d2 = Infinity, i1 = -1; for (let j = 0; j < N; j++) { const d = (S[j].x - ox) ** 2 + (S[j].y - oy) ** 2; if (d < d1) { d2 = d1; d1 = d; i1 = j } else if (d < d2) d2 = d }
      if (i1 !== k) continue; const bordo = (Math.sqrt(d2) - Math.sqrt(d1)) / 2; best = Math.max(best, sstep(gap * 0.5, gap * 0.5 + 1, bordo) * sstep(R, R - 1.5, Math.hypot(ox - cx, oy - cy))) }
    m.a[y * W + x] = 255 * best }
  return m
}

/** moiré: due famiglie di cerchi concentrici sottili, i centri appena sfalsati: le frange nascono da sole */
function moire(ctx: Ctx, cx: number, cy: number, R: number, p: number[]) {
  const passo = R * lerp(0.018, 0.04, p[0]), off = R * lerp(0.05, 0.3, p[1]), lw = passo * lerp(0.25, 0.5, p[2]), a = p[3] * Math.PI * 2
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip(); ctx.lineWidth = lw
  for (const [ox, oy] of [[-off / 2, 0], [off / 2, 0]].map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)])) for (let rr = passo; rr < R * 1.4; rr += passo) { ctx.beginPath(); ctx.arc(cx + ox, cy + oy, rr, 0, Math.PI * 2); ctx.stroke() }
  ctx.restore()
}

// ─── SEGNI: disegnano una maschera W×H, centrata in (cx,cy) con raggio R ─────
type Segno = { nome: string; np: number; testo?: boolean; solo?: boolean; fa: (W: number, H: number, cx: number, cy: number, R: number, p: number[], r: Rnd, seed: number, parola: string) => Mask }
const SEGNI: Record<string, Segno> = {
  sigillo: { nome: 'sigillo', np: 5, fa: (W, H, cx, cy, R, p, r) => drawMask(W, H, ctx => sigil(ctx, r, cx, cy, R * 1.9, { strokes: Math.round(lerp(6, 11, p[0])), spikes: Math.round(lerp(0, 3, p[1])), hook: p[2], weight: lerp(0.5, 1.6, p[3]), spine: p[4] > 0.4, arcs: p[4] > 0.7 })) },
  crescita: { nome: 'crescita', np: 4, fa: (W, H, cx, cy, R, p, r, seed) => drawMask(W, H, ctx => { const n = 1; for (let i = 0; i < n; i++) growth(ctx, r, seed + i, cx + (r() - 0.5) * R * 0.5, cy + R * 0.85, -Math.PI / 2 + (r() - 0.5) * 0.6, R * 2.3, { depth: Math.round(lerp(3, 6, p[0])), spread: lerp(0.15, 0.8, p[1]), weight: lerp(0.5, 1.4, p[2]), nodes: false }) }) },
  membrana: { nome: 'membrana', np: 5, fa: (W, H, cx, cy, R, p, r) => membrane(W, H, cx, cy, R, r, { shape: [0, 1, 3][Math.floor(p[0] * 3) % 3], cells: Math.round(lerp(10, 70, p[1])), web: lerp(0.4, 2, p[2]), holes: lerp(0.7, 0.95, p[3]), claws: p[4], clawLen: lerp(0.4, 1.2, p[4]), mirror: p[0] < 0.33 || p[0] > 0.66, varied: p[3], detail: p[2] * 0.8 }) },
  rete: { nome: 'rete', np: 4, fa: (W, H, cx, cy, R, p, r) => drawMask(W, H, ctx => neuralNet(ctx, r, cx - R, cy - R, R * 2, R * 2, R * 2.5, { nodes: Math.round(lerp(5, 16, p[0])), links: Math.round(lerp(1, 3, p[1])), tendrils: Math.round(lerp(0, 3, p[2])), weight: lerp(0.4, 1.2, p[3]), reach: lerp(0.4, 1.2, p[1]) })) },
  pennacchio: { nome: 'pennacchio', np: 3, fa: (W, H, cx, cy, R, p, _r, seed) => drawMask(W, H, ctx => { ctx.globalAlpha = 1; inkPlume(ctx, seed, cx, cy - R, R * 2.5, R * lerp(1.4, 2, p[0]), Math.round(lerp(1000, 5200, p[1])), { turb: 0.4 + lerp(0, 1.4, p[2]), spread: lerp(0.2, 1.8, p[0]), alpha: 0.05 }) }) },
  anelli: { nome: 'anelli', np: 4, solo: true, fa: (W, H, cx, cy, R, p, r) => drawMask(W, H, ctx => anelli(ctx, r, cx, cy, R, p)) },
  spine: { nome: 'corona di spine', np: 3, solo: true, fa: (W, H, cx, cy, R, p, r) => drawMask(W, H, ctx => corona(ctx, r, cx, cy, R, p)) },
  fascia: { nome: 'fascia', np: 2, solo: true, fa: (W, H, cx, cy, R, p, r) => drawMask(W, H, ctx => fascia(ctx, r, cx, cy, R, p)) },
  svolazzi: { nome: 'svolazzi', np: 4, solo: true, fa: (W, H, cx, cy, R, p, r) => drawMask(W, H, ctx => svolazzi(ctx, r, cx, cy, R, p)) },
  falci: { nome: 'falce', np: 4, solo: true, fa: (W, H, cx, cy, R, p, r) => drawMask(W, H, ctx => { const n = 1; for (let i = 0; i < n; i++) crescent(ctx, r, cx, cy + R * 0.45, R * (1 - i * 0.12), -Math.PI / 2 + (i / n) * Math.PI * 2, { scallops: Math.round(lerp(3, 9, p[0])), depth: lerp(0.2, 0.7, p[1]), thickness: lerp(0.08, 0.3, p[2]), sweep: 2.3, claws: p[2] }) }) },
  isoipse: { nome: 'isoipse', np: 3, fa: (W, H, cx, cy, R, p, _r, seed) => isoipse(W, H, cx, cy, R, p, seed) },
  tratteggio: { nome: 'incisione', np: 4, fa: (W, H, cx, cy, R, p, _r, seed) => incisione(W, H, cx, cy, R, p, seed) },
  puntinato: { nome: 'puntinato', np: 3, fa: (W, H, cx, cy, R, p, r) => drawMask(W, H, ctx => puntinato(ctx, r, cx, cy, R, p)) },
  rombi: { nome: 'rosone', np: 4, solo: true, fa: (W, H, cx, cy, R, p, r) => drawMask(W, H, ctx => rosone(ctx, r, cx, cy, R, p)) },
  onde: { nome: 'onde', np: 4, fa: (W, H, cx, cy, R, p, r, seed) => drawMask(W, H, ctx => onde(ctx, r, cx, cy, R, p, seed)) },
  fillotassi: { nome: 'semi a spirale', np: 3, fa: (W, H, cx, cy, R, p) => drawMask(W, H, ctx => fillotassi(ctx, cx, cy, R, p)) },
  piuma: { nome: 'piuma', np: 3, solo: true, fa: (W, H, cx, cy, R, p, r) => drawMask(W, H, ctx => piuma(ctx, r, cx, cy, R, p)) },
  fiamma: { nome: 'fiamma', np: 4, solo: true, fa: (W, H, cx, cy, R, p, r, seed) => drawMask(W, H, ctx => fiamma(ctx, r, cx, cy, R, p, seed)) },
  schegge: { nome: 'schegge', np: 4, fa: (W, H, cx, cy, R, p, r) => schegge(W, H, cx, cy, R, p, r) },
  moire: { nome: 'moiré', np: 4, fa: (W, H, cx, cy, R, p) => drawMask(W, H, ctx => moire(ctx, cx, cy, R, p)) },
  parola: { nome: 'parola', np: 3, testo: true, fa: (W, H, cx, cy, R, p, _r, _s, parola) => drawMask(W, H, ctx => { const f = FACES[DISPLAY_FACES[Math.floor(p[0] * DISPLAY_FACES.length) % DISPLAY_FACES.length].id]; const s = (parola || ' ').toUpperCase(); const size = Math.min(fitSize(ctx, s, f, R * lerp(1.4, 2.1, p[1])), R * lerp(0.6, 1.4, p[2])); text(ctx, s, cx, cy + size * 0.35, f, size, 'center') }) },
}

// ─── DEFORMAZIONI: Mask → Mask ──────────────────────────────────────────────
type Deforma = { nome: string; np: number; fa: (m: Mask, p: number[], r: Rnd, seed: number, R: number) => Mask }
const DEFORMA: Record<string, Deforma> = {
  liquido: { nome: 'liquida', np: 2, fa: (m, p, _r, _s, R) => liquid(m, R * lerp(0.006, 0.035, p[0]), lerp(0.18, 0.45, p[1])) },
  colata: { nome: 'che cola', np: 2, fa: (m, p) => stretch(m, p[1] < 0.75 ? 'down' : 'right', Math.round((p[1] < 0.75 ? m.h : m.w) * lerp(0.35, 0.7, p[0])), Math.round(m.h * lerp(0.1, 0.5, p[1]))) },
  fette: { nome: 'affettata', np: 3, fa: (m, p, r, _s, R) => slices(m, r, Math.round(lerp(4, 50, p[0])), R * lerp(0.02, 0.25, p[1]), p[2] > 0.6) },
  polare: { nome: 'avvolta in un disco', np: 2, fa: (m, p) => { const o = polar(m, Math.min(m.w, m.h), lerp(0, 0.3, p[0]), lerp(-0.6, 0.6, p[1])); const k = newMask(m.w, m.h), ox = (m.w - o.w) >> 1, oy = (m.h - o.h) >> 1; for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) k.a[(y + oy) * m.w + x + ox] = o.a[y * o.w + x]; return k } },
  caleido: { nome: 'a caleidoscopio', np: 2, fa: (m, p) => kaleido(m, Math.round(lerp(3, 12, p[0])), p[1] * Math.PI) },
  onda: { nome: 'ondeggiante', np: 3, fa: (m, p, _r, seed, R) => { const n = noise2(seed + 7), amp = R * lerp(0.01, 0.12, p[0]), f = lerp(0.6, 4, p[1]) / R; return remap(m, (x, y) => p[2] < 0.5 ? [x + amp * n(y * f, 0.3), y + amp * 0.4 * n(x * f, 9)] : [x + amp * Math.sin(y * f * 3), y]) } },
  sfoca: { nome: 'vaporosa', np: 1, fa: (m, p, _r, _s, R) => blurMask(m, R * lerp(0.004, 0.03, p[0])) },
  toner: { nome: 'fotocopiata', np: 1, fa: (m, p, _r, seed) => xerox(m, seed, lerp(0.3, 1.2, p[0])) },
}

// ─── MATERIE: Mask → canvas trasparente ──────────────────────────────────────
type Materia = { nome: string; np: number; fa: (m: Mask, t: Tone, p: number[], R: number, seed: number) => HTMLCanvasElement }
const MAT: Material[] = ['cromo', 'nero', 'oro', 'iride', 'gel', 'perla']
const MATERIE: Record<string, Materia> = {
  inchiostro: { nome: 'a inchiostro', np: 1, fa: (m, t, p) => maskToCanvas(m, p[0] < 0.7 ? t.ink : t.acc) },
  registro: { nome: 'in due inchiostri fuori registro', np: 2, fa: (m, t, p, R) => { const { c, ctx } = makeCanvas(m.w, m.h), d = R * lerp(0.004, 0.025, p[0]), a = p[1] * Math.PI * 2; ctx.globalCompositeOperation = t.dark ? 'screen' : 'multiply'; ctx.drawImage(maskToCanvas(m, t.acc, 0.95), Math.cos(a) * d, Math.sin(a) * d); ctx.drawImage(maskToCanvas(m, t.ink), 0, 0); return c } },
  metallo: { nome: 'in metallo', np: 3, fa: (m, t, p, R) => shade(m, MAT[Math.floor(p[0] * MAT.length) % MAT.length], R * lerp(0.006, 0.03, p[1]), lerp(0.5, 0.95, p[2]), t.acc) },
  retino: { nome: 'a retino', np: 3, fa: (m, t, p, R) => maskToCanvas(halftone(blurMask(m, R * 0.01), Math.max(3, R * lerp(0.008, 0.035, p[0])), lerp(0, 75, p[1]), p[2] < 0.5 ? 'dot' : p[2] < 0.8 ? 'line' : 'square'), t.ink) },
  dither: { nome: 'a un bit', np: 2, fa: (m, t, p, R) => maskToCanvas(dither(blurMask(m, R * lerp(0.005, 0.03, p[1])), Math.max(1, Math.round(R * lerp(0.002, 0.01, p[0]))), p[1] < 0.5 ? 'bayer' : 'atkinson'), t.ink) },
  sfumato: { nome: 'sfumata', np: 2, fa: (m, t, p) => { const { c, ctx } = makeCanvas(m.w, m.h), g = ctx.createLinearGradient(0, 0, Math.cos(p[1] * 6.28) * m.w, m.h); g.addColorStop(0, t.ink); g.addColorStop(lerp(0.4, 1, p[0]), t.acc); ctx.fillStyle = g; ctx.fillRect(0, 0, m.w, m.h); ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(maskToCanvas(m, '#fff'), 0, 0); return c } },
  alone: { nome: 'luminosa', np: 2, fa: (m, t, p, R) => { const { c, ctx } = makeCanvas(m.w, m.h); ctx.drawImage(maskToCanvas(blurMask(m, R * lerp(0.02, 0.08, p[0])), t.acc, lerp(0.5, 0.95, p[1])), 0, 0); ctx.drawImage(maskToCanvas(blurMask(m, R * 0.008), t.acc, 0.6), 0, 0); ctx.drawImage(maskToCanvas(m, t.ink), 0, 0); return c } },
}

// ─── POSE: come il pezzo sta nella pagina ────────────────────────────────────
type Posa = { nome: string; np: number }
const POSE: Record<string, Posa> = {
  uno: { nome: 'sola al centro', np: 3 },
  specchio: { nome: 'specchiata', np: 1 },
  fregio: { nome: 'ripetuta in fregio', np: 2 },
  sparso: { nome: 'sparsa', np: 2 },
  griglia: { nome: 'in griglia', np: 2 },
  corona: { nome: 'in corona', np: 2 },
}

export const GENI = { segno: Object.keys(SEGNI), deforma: Object.keys(DEFORMA), materia: Object.keys(MATERIE), posa: Object.keys(POSE) }
const fam = { segno: SEGNI, deforma: DEFORMA, materia: MATERIE, posa: POSE } as Record<string, Record<string, { np: number }>>
const nuovoGene = (f: keyof typeof GENI, k: string, r: Rnd): Gene => ({ k, p: Array.from({ length: fam[f][k].np }, () => r()) })
const pk = <T,>(r: Rnd, a: readonly T[]) => a[Math.floor(r() * a.length)]

/** i segni solisti (anelli, fascia, svolazzi, falce) non si uniscono ad altri segni e non si ammucchiano:
 *  stanno soli, specchiati o in fila con il loro respiro. Vale anche fuori misura. */
const SOLO_POSE = ['uno', 'specchio', 'fregio']
function composta(g: Genoma, r: Rnd): Genoma {
  const s = g.segno.find(x => SEGNI[x.k]?.solo)
  if (s) { g.segno = [s]; if (s.k === 'fascia' && g.posa.k === 'specchio') g.posa = { k: 'uno', p: g.posa.p.concat(0.5, 0.5).slice(0, 3) }; if (!SOLO_POSE.includes(g.posa.k)) g.posa = nuovoGene('posa', pk(r, SOLO_POSE), r); g.deforma = g.deforma.filter(d => d.k !== 'fette' && d.k !== 'caleido') }
  return g
}

/** un genoma nuovo. `pesi` (gene → peso) è il gusto di chi lo inventa: quello che gli è riuscito torna più spesso. */
export function inventa(r: Rnd, o: { testo?: boolean; pesi?: Record<string, number> } = {}): Genoma {
  const scegli = (f: keyof typeof GENI) => { const xs = GENI[f].filter(k => f !== 'segno' || o.testo || !SEGNI[k].testo); const w = xs.map(k => Math.max(0.05, 1 + (o.pesi?.[`${f}:${k}`] ?? 0))); let s = r() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < xs.length; i++) if ((s -= w[i]) <= 0) return xs[i]; return xs[0] }
  const nSegni = r() < 0.65 ? 1 : 2, nDef = r() < 0.3 ? 0 : r() < 0.75 ? 1 : r() < 0.93 ? 2 : 3
  const segno = Array.from({ length: nSegni }, () => nuovoGene('segno', scegli('segno'), r))
  if (segno.some(x => SEGNI[x.k]?.solo)) segno.splice(0, segno.length, segno.find(x => SEGNI[x.k]?.solo)!)
  const deforma: Gene[] = []; for (let i = 0; i < nDef; i++) { const k = scegli('deforma'); if (!deforma.some(d => d.k === k)) deforma.push(nuovoGene('deforma', k, r)) }
  const g: Genoma = { segno, unione: pk(r, ['max', 'max', 'max', 'xor', 'sub', 'min'] as const), deforma, materia: nuovoGene('materia', scegli('materia'), r), posa: nuovoGene('posa', scegli('posa'), r), tono: Math.floor(r() * TONES.length), grana: r() * 0.6 }
  return composta(g, r)
}

/** muta: sposta i numeri di poco, a volte cambia un gene. `forza` 0..1. Con `fuori` i numeri possono uscire da 0..1. */
export function muta(g0: Genoma, r: Rnd, forza = 0.3, fuori = false): Genoma {
  const g: Genoma = JSON.parse(JSON.stringify(g0))
  const sposta = (x: Gene) => { x.p = x.p.map(v => { const n = v + (r() - 0.5) * forza; return fuori ? Math.max(-0.4, Math.min(1.4, n)) : cl01(n) }) }
  for (const x of [...g.segno, ...g.deforma, g.materia, g.posa]) sposta(x)
  if (r() < forza) { const i = Math.floor(r() * g.segno.length); g.segno[i] = nuovoGene('segno', pk(r, GENI.segno.filter(k => !SEGNI[k].testo)), r) }
  if (r() < forza * 0.8) { if (g.deforma.length && r() < 0.4) g.deforma.splice(Math.floor(r() * g.deforma.length), 1); else if (g.deforma.length < 3) g.deforma.push(nuovoGene('deforma', pk(r, GENI.deforma), r)) }
  if (r() < forza * 0.6) g.materia = nuovoGene('materia', pk(r, GENI.materia), r)
  if (r() < forza * 0.5) g.posa = nuovoGene('posa', pk(r, GENI.posa), r)
  if (r() < forza * 0.3) g.unione = pk(r, ['max', 'xor', 'sub', 'min'] as const)
  if (fuori) g.fuori = true
  return composta(g, r)
}

/** incrocia: i segni dell'uno, la materia o la posa dell'altro */
export function incrocia(a: Genoma, b: Genoma, r: Rnd): Genoma {
  return composta(JSON.parse(JSON.stringify({ segno: r() < 0.5 ? a.segno : [a.segno[0], b.segno[0]], unione: r() < 0.5 ? a.unione : b.unione, deforma: r() < 0.5 ? a.deforma : b.deforma, materia: r() < 0.5 ? a.materia : b.materia, posa: r() < 0.5 ? a.posa : b.posa, tono: r() < 0.5 ? a.tono : b.tono, grana: (a.grana + b.grana) / 2 })), r)
}

/** il nome della ricetta, come la direbbe chi l'ha fatta: «membrana e rete, liquida, in metallo, ripetuta in fregio» */
export function nomina(g: Genoma): string {
  const s = g.segno.map(x => SEGNI[x.k]?.nome ?? x.k).join(g.unione === 'sub' ? ' scavata da ' : g.unione === 'min' ? ' dentro ' : ' e ')
  return [s, ...g.deforma.map(d => DEFORMA[d.k]?.nome), MATERIE[g.materia.k]?.nome, POSE[g.posa.k]?.nome].filter(Boolean).join(', ') + (g.fuori ? ' (fuori misura)' : '')
}

/** i geni usati, per imparare quali riescono */
export const geni = (g: Genoma) => [...g.segno.map(x => `segno:${x.k}`), ...g.deforma.map(x => `deforma:${x.k}`), `materia:${g.materia.k}`, `posa:${g.posa.k}`]

/** rende un genoma. Pagina intera (fondo del tono) o pezzo trasparente. `colori` sostituisce il tono quando la tavola ne ha. */
export function rendi(g: Genoma, W: number, H: number, seed: number, o: { trasparente?: boolean; parola?: string; colori?: string[] } = {}): HTMLCanvasElement {
  const r = rng(seed), base = TONES[((g.tono % TONES.length) + TONES.length) % TONES.length]
  const t: Tone = o.colori && o.colori.length >= 2 ? { ...base, bg: o.colori[0], ink: o.colori[1], acc: o.colori[2] ?? base.acc } : base
  const fuori = (p: number[]) => g.fuori ? p : p.map(cl01)
  // la posa decide dove e quante volte nasce il segno: il segno si disegna una volta e si ripete come maschera
  const P = POSE[g.posa.k] ? g.posa : { k: 'uno', p: [0.5, 0.5, 0.5] }, pp = fuori(P.p), S = Math.min(W, H)
  const R0 = P.k === 'uno' ? S * lerp(0.28, 0.46, pp[0] ?? 0.5) : P.k === 'specchio' ? S * 0.3 : P.k === 'fregio' ? S * lerp(0.08, 0.16, pp[0]) : P.k === 'griglia' ? S * lerp(0.07, 0.14, pp[0]) : P.k === 'corona' ? S * lerp(0.08, 0.14, pp[0]) : S * lerp(0.06, 0.16, pp[0])
  const L = Math.ceil(R0 * 2.4)
  let m = newMask(L, L)
  g.segno.forEach((x, i) => { const sg = SEGNI[x.k]; if (!sg) return; const mi = sg.fa(L, L, L / 2, L / 2, R0, fuori(x.p), r, seed + i * 31, o.parola ?? ''); m = i === 0 ? mi : combine(m, mi, g.unione) })
  const copre = (x: Mask) => { let n = 0; for (let i = 0; i < x.a.length; i += 7) if (x.a[i] > 40) n++; return n / (x.a.length / 7) }
  for (const d of g.deforma) { const df = DEFORMA[d.k]; if (df) try { const m2 = df.fa(m, fuori(d.p), r, seed, R0); if (copre(m2) > 0.004 || copre(m) <= 0.004) m = m2 } catch { /* un gesto che non riesce si salta */ } }
  const Mt = MATERIE[g.materia.k] ?? MATERIE.inchiostro, pezzo = Mt.fa(m, t, fuori(g.materia.p), R0, seed)
  const { c, ctx } = makeCanvas(W, H)
  if (!o.trasparente) { ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H) }
  const metti = (x: number, y: number, s: number, rot = 0, flip = false) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(flip ? -s : s, s); ctx.drawImage(pezzo, -L / 2, -L / 2); ctx.restore() }
  if (P.k === 'uno') metti(W * lerp(0.35, 0.65, pp[1] ?? 0.5), H * lerp(0.35, 0.65, pp[2] ?? 0.5), 1)
  else if (P.k === 'specchio') { metti(W / 2 - R0 * 0.55, H / 2, 1); metti(W / 2 + R0 * 0.55, H / 2, 1, 0, true) }
  else if (P.k === 'fregio' && g.segno[0]?.k === 'fascia') { const n = 2 + Math.round(pp[1] * 2); for (let i = 0; i < n; i++) metti(W / 2, H / 2 + (i - (n - 1) / 2) * R0 * 0.9, 1) } // la fascia si impila, non si accavalla
  else if (P.k === 'fregio') { const n = Math.max(2, Math.floor(W / (R0 * 2.1))), y = H * lerp(0.2, 0.8, pp[1]); for (let i = 0; i < n; i++) metti((i + 0.5) * W / n, y, 1, 0, i % 2 === 1) }
  else if (P.k === 'griglia') { const nx = Math.max(2, Math.floor(W / (R0 * lerp(2.2, 3.4, pp[1])))), ny = Math.max(2, Math.floor(H / (R0 * lerp(2.2, 3.4, pp[1])))); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) metti((i + 0.5) * W / nx, (j + 0.5) * H / ny, 1, ((i + j) % 4) * Math.PI / 2) }
  else if (P.k === 'corona') { const n = Math.round(lerp(5, 16, pp[1])), RR = S * 0.32; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; metti(W / 2 + Math.cos(a) * RR, H / 2 + Math.sin(a) * RR, 1, a + Math.PI / 2) } }
  else { // sparsa, ma ognuno col suo spazio: niente pezzi accavallati (a meno di portarla fuori misura)
    const n = Math.round(lerp(4, 18, pp[1])), messi: [number, number, number][] = []
    for (let t = 0; t < n * 30 && messi.length < n; t++) { const k = lerp(0.45, 1.2, r()), x = W * (0.08 + 0.84 * r()), y = H * (0.08 + 0.84 * r())
      if (!g.fuori && messi.some(([a, b, q]) => Math.hypot(a - x, b - y) < R0 * (k + q) * 0.95)) continue
      messi.push([x, y, k]); metti(x, y, k, (r() - 0.5) * 0.8, r() < 0.5) } }
  if (!o.trasparente && g.grana > 0.02) grain(ctx, W, H, g.grana * 0.16, seed)
  return c
}

export type { Ctx, Pezzo }
