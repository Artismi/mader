/**
 * L'assemblaggio procedurale: una composizione decorativa non è una forma presa da un catalogo, si costruisce per
 * divisioni successive, come fa un ornatista. Una zona (rettangolo, disco, corona) si divide in altre zone secondo
 * una piccola grammatica:
 *
 *   rettangolo → campo | cornice + rettangolo | fasce di rettangoli e guardie | griglia di rettangoli o dischi
 *                | medaglione (disco) su fondo, con quarti negli angoli | vuoto
 *   disco      → campo | rosone (disco centrale + corone) | stella (disco + dischi attorno) | spicchi
 *   corona     → motivo piegato | spicchi alternati | oculi | negativo | perline | dentelli | filetto | aria
 *
 * Le zone sorelle (le celle di una griglia, le fasce, i lobi) ricevono lo stesso seme: si ripetono identiche, ed è
 * questo che fa leggere un'intenzione invece di un accumulo. Più si scende, più la grammatica preferisce il campo e
 * il vuoto: il respiro arriva da solo. Ogni nodo ha il suo caso: le composizioni sono infinite, ma ognuna ha una regola.
 */
import { newCanvas } from './sheet'
import { rng, type Rnd } from '../core/rng'

type Rett = { x: number; y: number; w: number; h: number }
interface K { g: CanvasRenderingContext2D; mot: HTMLCanvasElement[]; ink: string; acc: string; lw: number; m: number; nodi: number }

const sc = <T,>(r: Rnd, voci: [T, number][]): T => { let x = r() * voci.reduce((s, v) => s + v[1], 0); for (const [v, w] of voci) if ((x -= w) <= 0) return v; return voci[voci.length - 1][0] }
const tra = (r: Rnd, a: number, b: number) => a + r() * (b - a)
const seme = (r: Rnd) => Math.floor(r() * 2 ** 31)

function tingi(mot: HTMLCanvasElement, col: string): HTMLCanvasElement {
  const k = newCanvas(mot.width, mot.height), g = k.getContext('2d')!; g.drawImage(mot, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, k.width, k.height); return k
}
const QUARTI = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>()
function ruota(mot: HTMLCanvasElement): HTMLCanvasElement {
  let q = QUARTI.get(mot); if (q) return q
  q = newCanvas(mot.height, mot.width); const g = q.getContext('2d')!; g.translate(q.width / 2, q.height / 2); g.rotate(Math.PI / 2); g.drawImage(mot, -mot.width / 2, -mot.height / 2); QUARTI.set(mot, q); return q
}

/** il modulo ripetuto a specchio dentro un rettangolo, centrato: le giunte combaciano */
function tessi(g: CanvasRenderingContext2D, mot: HTMLCanvasElement, R: Rett, T: number, giro = 0) {
  if (T < 3 || R.w < 1 || R.h < 1) return
  g.save(); g.beginPath(); g.rect(R.x, R.y, R.w, R.h); g.clip(); g.translate(R.x + R.w / 2, R.y + R.h / 2); if (giro === 1) g.rotate(Math.PI / 2); if (giro === 2) g.rotate(Math.PI / 4)
  const n = Math.ceil(Math.hypot(R.w, R.h) / 2 / T) + 1
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { g.save(); g.translate(i * T, j * T); g.scale(Math.abs(i) % 2 ? -1 : 1, Math.abs(j) % 2 ? -1 : 1); g.drawImage(mot, -T / 2, -T / 2, T, T); g.restore() }
  g.restore()
}
/** un lato diviso in un numero intero di moduli, mai più grandi del motivo (niente ingrandimenti sfocati) */
const passo = (r: Rnd, lato: number, mot: HTMLCanvasElement, fitto = 0) => lato / (Math.max(1, Math.ceil(lato / (mot.width * 1.15))) + Math.floor(r() * (2 + fitto)))

/** una striscia piegata lungo un arco, a fette tangenti */
function piega(g: CanvasRenderingContext2D, mot: HTMLCanvasElement, cx: number, cy: number, r0: number, r1: number, a0 = 0, a1 = Math.PI * 2) {
  const h = r1 - r0; if (h < 2) return
  const L = Math.abs(a1 - a0) * (r0 + r1) / 2, n = Math.max(1, Math.round(L / h)), T = L / n
  const s0 = newCanvas(Math.ceil(L), Math.ceil(h)), s = s0.getContext('2d')!
  for (let i = 0; i < n; i++) { s.save(); s.translate(i * T + T / 2, h / 2); s.scale(i % 2 ? -1 : 1, 1); s.drawImage(mot, -T / 2, -h / 2, T, h); s.restore() }
  const fette = Math.ceil(L / 2)
  for (let i = 0; i < fette; i++) { const u = i / fette, a = a0 + (a1 - a0) * u, sx = u * s0.width, sw = s0.width / fette + 1
    g.save(); g.translate(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.rotate(a + Math.PI / 2); g.drawImage(s0, sx, 0, sw, h, 0, -h, sw * (r1 / ((r0 + r1) / 2)) + 0.8, h); g.restore() }
}

const cerchio = (g: CanvasRenderingContext2D, cx: number, cy: number, r: number) => { g.beginPath(); g.arc(cx, cy, Math.max(0, r), 0, Math.PI * 2) }

// ——— ornamenti tracciati (non motivi): le guardie fini che legano le parti ———
type Orn = 'perline' | 'dentelli' | 'filetto' | 'zigzag' | 'aria'
function ornaCorona(k: K, o: Orn, cx: number, cy: number, r0: number, r1: number, col: string) {
  const g = k.g, h = r1 - r0, rm = (r0 + r1) / 2; g.save(); g.fillStyle = col; g.strokeStyle = col; g.lineWidth = k.lw
  if (o === 'perline') { const n = Math.max(6, Math.round(2 * Math.PI * rm / (h * 1.25))); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; cerchio(g, cx + Math.cos(a) * rm, cy + Math.sin(a) * rm, h * 0.32); g.fill() } }
  else if (o === 'dentelli') { const n = Math.max(8, Math.round(2 * Math.PI * rm / (h * 0.9))); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, w = Math.PI * 2 / n * 0.5; g.beginPath(); g.arc(cx, cy, r1 - h * 0.15, a - w / 2, a + w / 2); g.arc(cx, cy, r0 + h * 0.15, a + w / 2, a - w / 2, true); g.closePath(); g.fill() } }
  else if (o === 'zigzag') { const n = Math.max(8, Math.round(2 * Math.PI * rm / h)); g.beginPath(); for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, rr = i % 2 ? r1 - h * 0.2 : r0 + h * 0.2; const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; i ? g.lineTo(x, y) : g.moveTo(x, y) } g.lineWidth = k.lw * 1.4; g.stroke() }
  if (o !== 'aria') for (const q of o === 'filetto' ? [r0 + h * 0.25, r1 - h * 0.25] : [r0, r1]) { cerchio(g, cx, cy, q); g.stroke() }
  g.restore()
}
/** gli stessi ornamenti lungo un segmento (le guardie delle fasce e delle cornici) */
function ornaStriscia(k: K, o: Orn, R: Rett, col: string) {
  const g = k.g, vert = R.h > R.w, L = vert ? R.h : R.w, h = vert ? R.w : R.h; g.save(); g.fillStyle = col; g.strokeStyle = col; g.lineWidth = k.lw
  const P = (u: number, v: number): [number, number] => vert ? [R.x + v * R.w, R.y + u] : [R.x + u, R.y + v * R.h]
  if (o === 'perline') { const n = Math.max(2, Math.round(L / (h * 1.25))), s = L / n; for (let i = 0; i < n; i++) { const [x, y] = P(s * (i + 0.5), 0.5); cerchio(g, x, y, h * 0.22); g.fill() } }
  else if (o === 'dentelli') { const n = Math.max(2, Math.round(L / (h * 0.7))), s = L / n; for (let i = 0; i < n; i++) { const [x, y] = P(s * (i + 0.33), 0.3); vert ? g.fillRect(x, y, h * 0.4, s * 0.34) : g.fillRect(x, y, s * 0.34, h * 0.4) } }
  else if (o === 'zigzag') { const n = Math.max(2, Math.round(L / h)), s = L / n / 2; g.beginPath(); for (let i = 0; i <= n * 2; i++) { const [x, y] = P(i * s, i % 2 ? 0.8 : 0.2); i ? g.lineTo(x, y) : g.moveTo(x, y) } g.lineWidth = k.lw * 1.4; g.stroke() }
  if (o !== 'aria') for (const v of o === 'filetto' ? [0.25, 0.75] : [0, 1]) { g.beginPath(); g.moveTo(...P(0, v)); g.lineTo(...P(L, v)); g.stroke() }
  g.restore()
}

// ——— la grammatica ———
function rettangolo(k: K, R: Rett, s: number, d: number, forza?: string) {
  const r = rng(s), g = k.g, corto = Math.min(R.w, R.h), lungo = Math.max(R.w, R.h); k.nodi++
  if (corto < k.m * 0.05 || k.nodi > 400) return
  const piccolo = corto < k.m * 0.16, fondo = d >= 3
  const scelta = forza ?? sc(r, [['campo', fondo || piccolo ? 4 : d ? 2 : 0.4], ['cornice', fondo ? 0 : d ? 0.8 : 2.5], ['fasce', fondo ? 0 : lungo / corto > 1.15 ? 2 : 0.8], ['griglia', fondo || piccolo ? 0 : 1.5], ['medaglione', fondo ? 0 : d ? 1.2 : 2.5], ['vuoto', d >= 2 ? 1.2 : d ? 0.3 : 0]])
  const mot = k.mot[d === 0 ? 0 : sc(r, [[0, 2], [1, 1.2], [2, 1]])]
  if (scelta === 'campo') { tessi(g, mot, R, passo(r, corto, mot, 1), sc(r, [[0, 4], [1, 1], [2, 0.6]])); if (r() < 0.5) { g.save(); g.strokeStyle = k.ink; g.lineWidth = k.lw; g.strokeRect(R.x, R.y, R.w, R.h); g.restore() } }
  else if (scelta === 'cornice') {
    const t = corto * tra(r, 0.07, d ? 0.13 : 0.17); bordura(k, R, t, seme(r), d)
    const dentro = t * tra(r, 1.1, 1.6); rettangolo(k, { x: R.x + dentro, y: R.y + dentro, w: R.w - 2 * dentro, h: R.h - 2 * dentro }, seme(r), d + 1)
  } else if (scelta === 'fasce') {
    // fasce lungo il lato lungo: principali e guardie, ritmo simmetrico (uguale, che cresce al centro, o che si stringe)
    const vert = R.h >= R.w, nP = 2 + Math.floor(r() * 3), ritmo = sc(r, [['uguale', 2], ['centro', 1], ['bordi', 1]]), gq = tra(r, 0.12, 0.3), conGuardie = r() < 0.8
    const pesi = Array.from({ length: nP }, (_, i) => { const c = Math.abs(i - (nP - 1) / 2) / Math.max(1, (nP - 1) / 2); return ritmo === 'uguale' ? 1 : ritmo === 'centro' ? 1.6 - c * 0.8 : 0.8 + c * 0.8 })
    const tot = pesi.reduce((a, b) => a + b, 0) + (conGuardie ? (nP - 1) * gq : 0), u = lungo / tot
    const sF = [seme(r), seme(r)], alterna = r() < 0.4, orn = sc<Orn>(r, [['perline', 2], ['dentelli', 1.5], ['filetto', 2], ['zigzag', 1], ['aria', 1]]), conMot = r() < 0.35
    let p = 0
    for (let i = 0; i < nP; i++) {
      const L = pesi[i] * u, Ri = vert ? { x: R.x, y: R.y + p, w: R.w, h: L } : { x: R.x + p, y: R.y, w: L, h: R.h }
      rettangolo(k, Ri, sF[alterna ? i % 2 : 0], d + 1); p += L
      if (conGuardie && i < nP - 1) { const G = gq * u, Rg = vert ? { x: R.x, y: R.y + p, w: R.w, h: G } : { x: R.x + p, y: R.y, w: G, h: R.h }
        if (conMot) tessi(g, vert ? k.mot[2] : ruota(k.mot[2]), Rg, G); else ornaStriscia(k, orn, { x: Rg.x + (vert ? 0 : G * 0.15), y: Rg.y + (vert ? G * 0.15 : 0), w: vert ? Rg.w : G * 0.7, h: vert ? G * 0.7 : Rg.h }, r() < 0.3 ? k.acc : k.ink); p += G }
    }
  } else if (scelta === 'griglia') {
    const nc = 2 + Math.floor(r() * (d ? 2 : 3)), cella = corto / nc, nx = R.w >= R.h ? Math.max(nc, Math.round(R.w / cella)) : nc, ny = R.w >= R.h ? nc : Math.max(nc, Math.round(R.h / cella))
    const cw = R.w / nx, ch = R.h / ny, gut = Math.min(cw, ch) * tra(r, 0.05, 0.16), tondi = r() < 0.45, sC = [seme(r), seme(r)], scacchi = r() < 0.35
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const C = { x: R.x + i * cw + gut / 2, y: R.y + j * ch + gut / 2, w: cw - gut, h: ch - gut }, sj = sC[scacchi ? (i + j) % 2 : 0]
      if (tondi) disco(k, C.x + C.w / 2, C.y + C.h / 2, Math.min(C.w, C.h) / 2, sj, d + 1); else rettangolo(k, C, sj, d + 1)
    }
  } else if (scelta === 'medaglione') {
    const cx = R.x + R.w / 2, cy = R.y + R.h / 2, rr = corto / 2 * tra(r, 0.72, 0.96), fondoTipo = sc(r, [['nulla', 1.5], ['trama', 1.5], ['angoli', d ? 0.6 : 1.4]])
    if (fondoTipo === 'trama') { const M = k.mot[2]; tessi(g, M, R, passo(r, corto, M, 2) * 0.6, r() < 0.3 ? 2 : 0) }
    if (fondoTipo === 'angoli') { const rq = corto * tra(r, 0.22, 0.34), sq = seme(r); for (const [x, y] of [[R.x, R.y], [R.x + R.w, R.y], [R.x, R.y + R.h], [R.x + R.w, R.y + R.h]]) { g.save(); g.beginPath(); g.rect(R.x, R.y, R.w, R.h); g.clip(); disco(k, x, y, rq, sq, d + 2); g.restore() } }
    if (fondoTipo !== 'nulla') { g.save(); g.globalCompositeOperation = 'destination-out'; cerchio(g, cx, cy, rr * 1.05); g.fill(); g.restore() }
    g.save(); g.strokeStyle = k.ink; g.lineWidth = k.lw; g.strokeRect(R.x, R.y, R.w, R.h); g.restore()
    disco(k, cx, cy, rr, seme(r), d + 1, d === 0 ? 'rosone' : undefined)
  }
}

/** la bordura di una cornice: strati concentrici (guardia, fascia, guardia…) con o senza angoli */
function bordura(k: K, R: Rett, t: number, s: number, d: number) {
  const r = rng(s), g = k.g, strati: { f: number; tipo: 'mot' | Orn; mot?: HTMLCanvasElement; col: string }[] = []
  const orn = sc<Orn>(r, [['perline', 2], ['dentelli', 1.5], ['filetto', 2], ['zigzag', 1]]), guardie = r() < 0.75, Mb = k.mot[sc(r, [[1, 2], [0, 1], [2, 1]])], col = r() < 0.4 ? k.acc : k.ink
  if (guardie) strati.push({ f: 0.2, tipo: orn, col })
  strati.push({ f: 1, tipo: 'mot', mot: Mb, col })
  if (guardie) strati.push({ f: r() < 0.5 ? 0.2 : 0.14, tipo: r() < 0.6 ? orn : 'filetto', col })
  const tot = strati.reduce((a, b) => a + b.f, 0), angoli = r() < 0.55, sA = seme(r)
  let o = 0
  for (const st of strati) {
    const tt = st.f / tot * t, x0 = R.x + o, y0 = R.y + o, w0 = R.w - 2 * o, h0 = R.h - 2 * o
    const lati: Rett[] = [{ x: x0, y: y0, w: w0, h: tt }, { x: x0, y: y0 + h0 - tt, w: w0, h: tt }, { x: x0, y: y0 + tt, w: tt, h: h0 - 2 * tt }, { x: x0 + w0 - tt, y: y0 + tt, w: tt, h: h0 - 2 * tt }]
    if (st.tipo === 'mot') {
      const A = angoli ? tt : 0
      for (const [i, L] of lati.entries()) { const vert = i >= 2, Lr = vert ? L : { ...L, x: L.x + A, w: L.w - 2 * A }; const M = vert ? ruota(st.mot!) : st.mot!; const n = Math.max(1, Math.round((vert ? Lr.h : Lr.w) / tt)); tessi(g, M, Lr, (vert ? Lr.h : Lr.w) / n) }
      if (angoli) for (const [x, y] of [[x0, y0], [x0 + w0 - tt, y0], [x0, y0 + h0 - tt], [x0 + w0 - tt, y0 + h0 - tt]]) { g.save(); g.clearRect(x, y, tt, tt); g.strokeStyle = k.ink; g.lineWidth = k.lw; g.strokeRect(x, y, tt, tt); g.restore(); disco(k, x + tt / 2, y + tt / 2, tt * 0.42, sA, 3) }
      g.save(); g.strokeStyle = k.ink; g.lineWidth = k.lw; g.strokeRect(x0, y0, w0, h0); g.strokeRect(x0 + tt, y0 + tt, w0 - 2 * tt, h0 - 2 * tt); g.restore()
    } else for (const L of lati) ornaStriscia(k, st.tipo, L, st.col)
    o += tt
  }
  void d
}

function disco(k: K, cx: number, cy: number, R: number, s: number, d: number, forza?: string) {
  const r = rng(s), g = k.g; k.nodi++
  if (R < k.m * 0.02 || k.nodi > 400) return
  const piccolo = R < k.m * 0.07, fondo = d >= 3
  const scelta = forza ?? sc(r, [['campo', fondo || piccolo ? 4 : 1], ['rosone', fondo || piccolo ? 0.3 : 3], ['stella', fondo || piccolo ? 0 : 1.2], ['spicchi', piccolo ? 0.6 : 1.2]])
  const mot = k.mot[sc(r, [[0, 2], [1, 1], [2, 1]])]
  if (scelta === 'campo') {
    g.save(); cerchio(g, cx, cy, R); g.clip()
    if (r() < 0.45 || piccolo) { g.translate(cx, cy); g.rotate(sc(r, [[0, 3], [Math.PI / 4, 1]])); g.drawImage(mot, -R, -R, 2 * R, 2 * R) } // il motivo intero, come uno stemma
    else tessi(g, mot, { x: cx - R, y: cy - R, w: 2 * R, h: 2 * R }, passo(r, 2 * R, mot))
    g.restore(); g.save(); g.strokeStyle = k.ink; g.lineWidth = k.lw; cerchio(g, cx, cy, R); g.stroke(); g.restore()
  } else if (scelta === 'rosone') {
    // un disco al centro e corone attorno: principali e guardie, spessori che crescono o calano, tipi che tornano a ritmo
    const r0 = R * tra(r, 0.16, 0.36); disco(k, cx, cy, r0, seme(r), d + 1, d + 1 >= 3 ? 'campo' : undefined)
    const nP = 2 + Math.floor(r() * (R > k.m * 0.25 ? 4 : 2)), cresce = tra(r, 0.75, 1.35), gq = tra(r, 0.15, 0.35)
    const tipi = ['mot', 'spicchi', 'oculi', 'negativo'] as const, ritmo = Array.from({ length: 1 + Math.floor(r() * 3) }, () => sc(r, [['mot', 3], ['spicchi', 1.3], ['oculi', 1.2], ['negativo', 0.7]] as [typeof tipi[number], number][]))
    const motR = [k.mot[0], k.mot[1], k.mot[sc(r, [[0, 1], [2, 1]])]], guardie = Array.from({ length: 2 }, () => sc<Orn>(r, [['perline', 2], ['dentelli', 1.5], ['filetto', 2], ['zigzag', 0.8], ['aria', 1.2]]))
    const pesi: number[] = []; for (let i = 0; i < nP; i++) { pesi.push(Math.pow(cresce, i)); if (i < nP - 1) pesi.push(-gq) }
    const tot = pesi.reduce((a, b) => a + Math.abs(b), 0); let rr = r0, i = 0
    for (const p of pesi) {
      const h = Math.abs(p) / tot * (R - r0)
      if (p < 0) ornaCorona(k, guardie[i % 2], cx, cy, rr, rr + h, r() < 0.25 ? k.acc : k.ink)
      else { corona(k, ritmo[i % ritmo.length], motR[i % motR.length], motR[(i + 1) % motR.length], cx, cy, rr, rr + h, r); i++ }
      rr += h
    }
    g.save(); g.strokeStyle = k.ink; g.lineWidth = k.lw; cerchio(g, cx, cy, R); g.stroke(); g.restore()
  } else if (scelta === 'stella') {
    const rc = R * tra(r, 0.3, 0.45), n = 5 + Math.floor(r() * 8), rm = (rc + R) / 2, rs = Math.min(R - rm, rm * Math.sin(Math.PI / n)) * tra(r, 0.78, 0.95), sL = seme(r), fase = r() * Math.PI
    disco(k, cx, cy, rc, seme(r), d + 1)
    for (let j = 0; j < n; j++) { const a = fase + j / n * Math.PI * 2; disco(k, cx + Math.cos(a) * rm, cy + Math.sin(a) * rm, rs, sL, Math.max(d + 1, 3)) }
    g.save(); g.strokeStyle = k.ink; g.lineWidth = k.lw; cerchio(g, cx, cy, R); g.stroke(); g.restore()
  } else {
    const n = 2 * (3 + Math.floor(r() * 6)), A = k.mot[0], B = k.mot[sc(r, [[1, 2], [2, 1]])], T = passo(r, R, A, 1), fase = r() * Math.PI
    for (let j = 0; j < n; j++) { const a0 = fase + j / n * Math.PI * 2, a1 = a0 + Math.PI * 2 / n; g.save(); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, a0, a1); g.closePath(); g.clip(); g.translate(cx, cy); g.rotate((a0 + a1) / 2); tessi(g, j % 2 ? B : A, { x: 0, y: -R, w: R, h: 2 * R }, T); g.restore() }
    g.save(); g.strokeStyle = k.ink; g.lineWidth = k.lw; for (let j = 0; j < n; j++) { const a = fase + j / n * Math.PI * 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke() } cerchio(g, cx, cy, R); g.stroke(); g.restore()
    if (R > k.m * 0.08) disco(k, cx, cy, R * tra(r, 0.14, 0.26), seme(r), 3)
  }
}

function corona(k: K, tipo: 'mot' | 'spicchi' | 'oculi' | 'negativo', A: HTMLCanvasElement, B: HTMLCanvasElement, cx: number, cy: number, r0: number, r1: number, r: Rnd) {
  const g = k.g, h = r1 - r0, rm = (r0 + r1) / 2
  if (tipo === 'mot') piega(g, A, cx, cy, r0, r1)
  else if (tipo === 'spicchi') { const n = 2 * Math.max(3, Math.round(Math.PI * rm / (h * tra(r, 1.5, 3)))); for (let j = 0; j < n; j++) piega(g, j % 2 ? B : A, cx, cy, r0, r1, j / n * Math.PI * 2, (j + 1) / n * Math.PI * 2)
    g.save(); g.strokeStyle = k.ink; g.lineWidth = k.lw; for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke() } g.restore() }
  else if (tipo === 'oculi') { const n = Math.max(5, Math.round(2 * Math.PI * rm / (h * 1.08))), ro = Math.min(h / 2, rm * Math.sin(Math.PI / n)) * 0.86
    for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2, x = cx + Math.cos(a) * rm, y = cy + Math.sin(a) * rm; g.save(); cerchio(g, x, y, ro); g.clip(); g.translate(x, y); g.rotate(a + Math.PI / 2); g.drawImage(A, -ro, -ro, 2 * ro, 2 * ro); g.restore(); g.save(); g.strokeStyle = k.ink; g.lineWidth = k.lw; cerchio(g, x, y, ro); g.stroke(); g.restore() } }
  else { // negativo: la corona piena d'inchiostro con il motivo scavato
    const S = Math.ceil(2 * r1 + 4), t = newCanvas(S, S), q = t.getContext('2d')!
    q.fillStyle = r() < 0.5 ? k.acc : k.ink; q.beginPath(); q.arc(S / 2, S / 2, r1, 0, Math.PI * 2); q.arc(S / 2, S / 2, r0, 0, Math.PI * 2, true); q.fill('evenodd')
    q.globalCompositeOperation = 'destination-out'; piega(q, A, S / 2, S / 2, r0 + h * 0.08, r1 - h * 0.08)
    g.drawImage(t, cx - S / 2, cy - S / 2)
  }
  if (tipo !== 'negativo') { g.save(); g.strokeStyle = k.ink; g.lineWidth = k.lw; cerchio(g, cx, cy, r0); g.stroke(); cerchio(g, cx, cy, r1); g.stroke(); g.restore() }
}

/**
 * Compone una pagina. `radice` è un suggerimento (rosone, tappeto, frontespizio…): fissa solo la prima mossa, il resto
 * lo decide la grammatica. A è il motivo principale, gli altri fanno fasce e guardie; l'accento colora una parte.
 */
/**
 * Il registro dei gesti: la composizione non si disegna di colpo, si registra gesto per gesto (ogni modulo posato, ogni
 * fetta d'anello, ogni perlina), nell'ordine in cui l'ornatista la costruisce. Rifatto tutto, è la tavola ferma; rifatto
 * a poco a poco, è la tavola che si disegna: l'animazione è il disegno stesso, non qualcosa che gli si mette sopra.
 */
export type Gesto = [0, string, unknown[]] | [1, string, unknown]
export interface Registro { gesti: Gesto[]; peso: Float32Array; W: number; H: number }
function registratore(gesti: Gesto[]): CanvasRenderingContext2D {
  return new Proxy({} as CanvasRenderingContext2D, {
    get: (_t, nome: string) => (...args: unknown[]) => { gesti.push([0, nome, args]) },
    set: (_t, nome: string, v: unknown) => { gesti.push([1, nome, v]); return true },
  })
}
/** esegue i gesti da `da` ad `a` su un contesto vero (lo stato del contesto segue, perché i gesti si eseguono in ordine) */
export function rifai(g: CanvasRenderingContext2D, R: Registro, da: number, a: number) {
  const G = g as unknown as Record<string, unknown>
  for (let i = da; i < a; i++) { const x = R.gesti[i]; if (x[0] === 1) G[x[1]] = x[2]; else (G[x[1]] as (...a: unknown[]) => void).apply(g, x[2]) }
}
/** quanto pesa ogni gesto nel tempo: un modulo grande più di una fetta d'anello, i cambi di stato niente */
function pesi(gesti: Gesto[]): Float32Array {
  const p = new Float32Array(gesti.length + 1); let acc = 0
  gesti.forEach((x, i) => { p[i] = acc; if (x[0] === 0 && (x[1] === 'drawImage' || x[1] === 'fill' || x[1] === 'stroke' || x[1] === 'strokeRect' || x[1] === 'fillRect')) { const a = x[2] as number[]; const area = x[1] === 'drawImage' && a.length >= 5 ? Math.abs((a[a.length - 2] as number) * (a[a.length - 1] as number)) : 400; acc += Math.pow(Math.max(1, area), 0.35) } })
  p[gesti.length] = acc; return p
}

export function componi(A: HTMLCanvasElement, altri: HTMLCanvasElement[], W: number, H: number, o: { seme: number; ink: string; acc: string; radice?: string; pieno?: boolean; margine?: number }): HTMLCanvasElement {
  const out = newCanvas(W, H), gesti: Gesto[] = [], g = registratore(gesti), m = Math.min(W, H), r = rng(o.seme)
  const B = altri[0] ?? A, C = altri[1] ?? B
  const k: K = { g, mot: [tingi(A, o.ink), tingi(B, r() < 0.6 ? o.acc : o.ink), tingi(C, o.ink)], ink: o.ink, acc: o.acc, lw: Math.max(1, m * 0.0016), m, nodi: 0 }
  const mg = m * (o.margine ?? tra(r, 0.04, 0.09)), pagina = { x: mg, y: mg, w: W - 2 * mg, h: H - 2 * mg }
  const rad = o.radice
  if (rad === 'rosone' || rad === 'anelli') {
    if (o.pieno !== false && r() < 0.5) rettangolo(k, pagina, seme(r), 0, 'medaglione')
    else disco(k, W / 2, H * tra(r, 0.42, 0.5), (m / 2 - mg) * (o.pieno === false ? tra(r, 0.6, 0.85) : 1), seme(r), 0, 'rosone')
  } else if (o.pieno === false) {
    // come figura: una zona sola sulla pagina (riquadro o tondo), il resto aria
    const w = W * tra(r, 0.5, 0.78)
    if (r() < 0.5) disco(k, W / 2, H * tra(r, 0.38, 0.55), w / 2, seme(r), 0)
    else { const h = Math.min(H - 2 * mg, w * tra(r, 0.7, 1.4)); rettangolo(k, { x: (W - w) / 2, y: (H - h) * tra(r, 0.3, 0.6), w, h }, seme(r), 0, sc(r, [['cornice', 1], ['griglia', 1], ['fasce', 1], ['medaglione', 1]])) }
  } else rettangolo(k, pagina, seme(r), 0, rad === 'tappeto' ? 'cornice' : rad === 'frontespizio' ? 'fasce' : undefined)
  // la tavola ferma è il registro rifatto tutto; il registro resta attaccato alla tela, per chi la vuole veder nascere
  const R: Registro = { gesti, peso: pesi(gesti), W, H }
  rifai(out.getContext('2d')!, R, 0, gesti.length)
  ;(out as HTMLCanvasElement & { registro?: Registro }).registro = R
  return out
}
