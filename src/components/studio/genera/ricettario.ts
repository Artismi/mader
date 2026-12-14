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
import { growth, inkPlume, sigil, thornRing, band, swash, lozenge, taper, walk, type Pt } from './strokes'
import { shade, type Material } from './material'
import { coffeeRings, crescent, membrane, neuralNet } from './organic'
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

// ─── SEGNI: disegnano una maschera W×H, centrata in (cx,cy) con raggio R ─────
type Segno = { nome: string; np: number; testo?: boolean; solo?: boolean; fa: (W: number, H: number, cx: number, cy: number, R: number, p: number[], r: Rnd, seed: number, parola: string) => Mask }
const SEGNI: Record<string, Segno> = {
  sigillo: { nome: 'sigillo', np: 5, fa: (W, H, cx, cy, R, p, r) => drawMask(W, H, ctx => sigil(ctx, r, cx, cy, R * 1.9, { strokes: Math.round(lerp(6, 11, p[0])), spikes: Math.round(lerp(0, 3, p[1])), hook: p[2], weight: lerp(0.5, 1.6, p[3]), spine: p[4] > 0.4, arcs: p[4] > 0.7 })) },
  crescita: { nome: 'crescita', np: 4, fa: (W, H, cx, cy, R, p, r, seed) => drawMask(W, H, ctx => { const n = p[3] < 0.6 ? 1 : 2; for (let i = 0; i < n; i++) growth(ctx, r, seed + i, cx + (r() - 0.5) * R * 0.5, cy + R * 0.85, -Math.PI / 2 + (r() - 0.5) * 0.6, R * 2.3, { depth: Math.round(lerp(3, 6, p[0])), spread: lerp(0.15, 0.8, p[1]), weight: lerp(0.5, 1.6, p[2]), nodes: p[3] > 0.5 }) }) },
  membrana: { nome: 'membrana', np: 5, fa: (W, H, cx, cy, R, p, r) => membrane(W, H, cx, cy, R, r, { shape: [0, 1, 3][Math.floor(p[0] * 3) % 3], cells: Math.round(lerp(10, 70, p[1])), web: lerp(0.4, 2, p[2]), holes: lerp(0.7, 0.95, p[3]), claws: p[4], clawLen: lerp(0.4, 1.2, p[4]), mirror: p[0] < 0.33 || p[0] > 0.66, varied: p[3], detail: p[2] * 0.8 }) },
  rete: { nome: 'rete', np: 4, fa: (W, H, cx, cy, R, p, r) => drawMask(W, H, ctx => neuralNet(ctx, r, cx - R, cy - R, R * 2, R * 2, R * 2.5, { nodes: Math.round(lerp(4, 30, p[0])), links: Math.round(lerp(1, 5, p[1])), tendrils: Math.round(lerp(0, 5, p[2])), weight: lerp(0.4, 2, p[3]), reach: lerp(0.3, 2, p[1]) })) },
  pennacchio: { nome: 'pennacchio', np: 3, fa: (W, H, cx, cy, R, p, _r, seed) => drawMask(W, H, ctx => { ctx.globalAlpha = 1; inkPlume(ctx, seed, cx, cy - R, R * 2.5, R * lerp(1.4, 2, p[0]), Math.round(lerp(1000, 5200, p[1])), { turb: 0.4 + lerp(0, 1.4, p[2]), spread: lerp(0.2, 1.8, p[0]), alpha: 0.05 }) }) },
  anelli: { nome: 'anelli', np: 4, solo: true, fa: (W, H, cx, cy, R, p, r) => coffeeRings(W, H, cx, cy, R * 0.85, r, R * 2.5, { big: Math.round(lerp(2, 4, p[0])), bubbles: Math.round(lerp(0, 10, p[1])), gap: lerp(0.6, 1.6, p[2]), stars: 0, detail: lerp(0, 0.3, p[3]) }) },
  spine: { nome: 'corona di spine', np: 3, fa: (W, H, cx, cy, R, p, r) => drawMask(W, H, ctx => thornRing(ctx, r, cx, cy, R * lerp(0.55, 0.9, p[0]), R * 2.5, Math.round(lerp(8, 40, p[1])), lerp(0.4, 1.7, p[2]))) },
  fascia: { nome: 'fascia', np: 2, solo: true, fa: (W, H, cx, cy, R, p, r) => drawMask(W, H, ctx => band(ctx, r, cx, cy, R * lerp(1.5, 2.1, p[0]), R * 2.5, lerp(0.4, 1.7, p[1]))) },
  svolazzi: { nome: 'svolazzi', np: 4, solo: true, fa: (W, H, cx, cy, R, p, r) => drawMask(W, H, ctx => { const n = Math.round(lerp(1, 3, p[0])), nib = R * lerp(0.018, 0.04, p[3]); for (let i = 0; i < n; i++) { const y = cy + (i - (n - 1) / 2) * R * 0.32, L = R * lerp(0.6, 1.0, p[1]) * (1 - i * 0.15), cu = lerp(1.4, 2.6, p[2]), a = -0.15 - r() * 0.2; for (const dir of [1, -1]) { ctx.save(); if (dir < 0) { ctx.translate(2 * cx, 0); ctx.scale(-1, 1) } swash(ctx, cx + nib, y, a, L, cu, nib, -0.75, 1); ctx.restore() } } lozenge(ctx, cx, cy, nib * 2.2) }) },
  falci: { nome: 'falce', np: 4, solo: true, fa: (W, H, cx, cy, R, p, r) => drawMask(W, H, ctx => { const n = 1; for (let i = 0; i < n; i++) crescent(ctx, r, cx, cy + R * 0.45, R * (1 - i * 0.12), -Math.PI / 2 + (i / n) * Math.PI * 2, { scallops: Math.round(lerp(3, 9, p[0])), depth: lerp(0.2, 0.7, p[1]), thickness: lerp(0.08, 0.3, p[2]), sweep: 2.3, claws: p[2] }) }) },
  isoipse: { nome: 'isoipse', np: 3, fa: (W, H, cx, cy, R, p, _r, seed) => { const n = noise2(seed), m = newMask(W, H), f = lerp(0.5, 1.6, p[0]) / R, k = lerp(3, 11, p[1]), sp = lerp(0.04, 0.14, p[2]); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = Math.hypot(x - cx, y - cy) / R; if (d > 1.15) continue; const v = fbm(n, x * f, y * f, 2) * k, fr = Math.abs(v - Math.round(v)); m.a[y * W + x] = fr < sp ? 255 * (1 - Math.max(0, d - 0.85) / 0.3) : 0 } return m } },
  tratteggio: { nome: 'tratteggio', np: 4, fa: (W, H, cx, cy, R, p, r, seed) => { const n = noise2(seed); return drawMask(W, H, ctx => { const passo = R * lerp(0.03, 0.09, p[0]), ang = p[1] * Math.PI, lw = Math.max(0.6, passo * lerp(0.15, 0.55, p[2])); ctx.lineWidth = lw; ctx.lineCap = 'round'; const strati = 1 + Math.round(p[3] * 2); for (let s = 0; s < strati; s++) { const a = ang + s * Math.PI / (strati + 1); for (let t = -R * 1.2; t < R * 1.2; t += passo) { const pts: Pt[] = []; for (let u = -R * 1.2; u < R * 1.2; u += passo * 0.5) { const x = cx + Math.cos(a) * u - Math.sin(a) * t, y = cy + Math.sin(a) * u + Math.cos(a) * t, d = Math.hypot(x - cx, y - cy) / R, soglia = fbm(n, x / R * 2, y / R * 2, 3) * 0.5 + 0.5; if (d < 1 && soglia > 0.3 + s * 0.15 + d * 0.3) pts.push([x, y]); else if (pts.length > 1) { taper(ctx, pts.splice(0), q => lw * (0.5 + Math.sin(Math.PI * q))) } else pts.length = 0 } if (pts.length > 1) taper(ctx, pts, q => lw * (0.5 + Math.sin(Math.PI * q))) } } void r }) } },
  puntinato: { nome: 'puntinato', np: 3, fa: (W, H, cx, cy, R, p, r, seed) => { const n = noise2(seed); return drawMask(W, H, ctx => { const N = Math.round(lerp(1500, 14000, p[0])), dim = R * lerp(0.003, 0.012, p[1]); for (let i = 0; i < N; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, v = fbm(n, x / R * lerp(1, 4, p[2]), y / R * lerp(1, 4, p[2]), 3) * 0.5 + 0.5; if (r() < v * v * 1.6) { ctx.beginPath(); ctx.arc(x, y, dim * (0.4 + v), 0, Math.PI * 2); ctx.fill() } } }) } },
  rombi: { nome: 'rombi e riccioli', np: 3, fa: (W, H, cx, cy, R, p, r) => drawMask(W, H, ctx => { const n = Math.round(lerp(4, 16, p[0])); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, d = R * lerp(0.3, 0.9, p[1]); lozenge(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d, R * lerp(0.03, 0.09, p[2])); const w = walk(cx + Math.cos(a) * d * 0.5, cy + Math.sin(a) * d * 0.5, a + Math.PI / 2, R * 0.5, t => (8 * t) / R, 1.5); taper(ctx, w.pts, t => R * 0.012 * Math.sin(Math.PI * t) + 0.5) } void r }) },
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
