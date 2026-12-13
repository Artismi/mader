/**
 * La figura del suono: la musica disegna da sé, con la fisica di una lastra che vibra e della sabbia sopra.
 *
 * Come le figure di Chladni (1787) e come Figura di AcusMagic: dal brano, fotogramma per fotogramma, l'ORECCHIO prende le
 * frequenze più forti (fino a 32); ognuna scuote una LASTRA vera, che risponde con i suoi modi propri, tanto più quanto la
 * frequenza è vicina alla loro (risonanza); la SABBIA salta dove la lastra si muove forte e si ferma dove la lastra sta
 * ferma, le linee nodali. Così l'immagine non è "messa a tempo" con la musica: è quello che la musica fa alla materia.
 *
 * Nessun numero scelto a occhio per la forma:
 *  - modi e frequenze della lastra quadrata appoggiata ai bordi, in forma chiusa dalla teoria di Kirchhoff:
 *    f_mn = (π/2)·(m²+n²)/a²·√(D/ρh), D = E·h³/(12(1−ν²))  (Leissa 1969, «Vibration of Plates», NASA SP-160, §4.1) [a memoria];
 *    i bordi appoggiati sono una scelta dichiarata: hanno la forma chiusa esatta; le lastre di Chladni avevano i bordi liberi;
 *  - i materiali (E, ρ, ν) da tabelle di manuale; lo smorzamento è il fattore di perdita del materiale (Cremer, Heckl e
 *    Petersson 2005, «Structure-Borne Sound», tab. 3.1) [a memoria, ordini di grandezza];
 *  - la risposta di ogni modo è quella dell'oscillatore forzato smorzato, pesata da quanto il punto in cui si scuote la
 *    lastra sta su quel modo (la forza modale): è il punto di eccitazione che sceglie fra i modi gemelli (m,n) e (n,m);
 *  - la sabbia: un granello salta solo dove l'accelerazione supera g, e più forte vibra più lontano salta; un cammino
 *    casuale con passo che cresce con la vibrazione porta i granelli dove la vibrazione è nulla (Dorrestijn et al. 2007,
 *    PRL 98, 026102) [a memoria].
 *
 * Liberi (dichiarati): quanto forte si scuote la lastra (il volume del brano diventa accelerazione con il guadagno
 * `spinta`), quanti granelli, la risoluzione. Materiale, lato, spessore e punto di eccitazione li sceglie chi la usa.
 *
 * La fisica qui sotto è pura (solo Float32Array): gira anche in Node. Solo `disegnaFigura` vuole un canvas.
 */

export type Materiale = { nome: string; E: number; rho: number; nu: number; perdita: number }
// E in Pa, rho in kg/m³, nu adimensionale, perdita = fattore di perdita η (lo smorzamento modale è ζ = η/2)
export const MATERIALI: Record<string, Materiale> = {
  vetro: { nome: 'vetro', E: 70e9, rho: 2500, nu: 0.22, perdita: 1e-3 },
  acciaio: { nome: 'acciaio', E: 200e9, rho: 7850, nu: 0.3, perdita: 1e-4 },
  ottone: { nome: 'ottone', E: 100e9, rho: 8500, nu: 0.34, perdita: 1e-3 },
  alluminio: { nome: 'alluminio', E: 69e9, rho: 2700, nu: 0.33, perdita: 1e-4 },
}
const G = 9.80665 // m/s², valore convenzionale (CGPM 1901)

// ── l'orecchio ────────────────────────────────────────────────────────────────────────────────────────────────────
function fft(re: Float64Array, im: Float64Array) {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]] } }
  for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a)
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0
      for (let k = 0; k < len / 2; k++) { const p = i + k, q = p + len / 2, tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr
        re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti; const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr } } }
}
export type Picco = { f: number; a: number }
/** le frequenze più forti attorno all'istante t (finestra di Hann di N campioni, massimi locali, posizione affinata con la
 *  parabola sui tre bin); `a` è l'ampiezza della sinusoide (1 = fondo scala) */
export function picchi(L: Float32Array, R: Float32Array | null, sr: number, t: number, quanti = 32, N = 4096): Picco[] {
  const re = new Float64Array(N), im = new Float64Array(N), c = Math.round(t * sr) - N / 2; let wsum = 0
  for (let i = 0; i < N; i++) { const k = c + i, w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1)); wsum += w
    if (k >= 0 && k < L.length) re[i] = w * (R ? (L[k] + R[k]) / 2 : L[k]) }
  fft(re, im)
  const mag = new Float64Array(N / 2); for (let i = 0; i < N / 2; i++) mag[i] = Math.hypot(re[i], im[i]) * 2 / wsum
  let mx = 0; for (const m of mag) mx = Math.max(mx, m)
  const out: Picco[] = []
  for (let i = 2; i < N / 2 - 1; i++) if (mag[i] > mag[i - 1] && mag[i] >= mag[i + 1] && mag[i] > mx * 1e-3) {
    const a = Math.log(mag[i - 1] + 1e-12), b = Math.log(mag[i] + 1e-12), g = Math.log(mag[i + 1] + 1e-12), d = 0.5 * (a - g) / (a - 2 * b + g || 1e-12)
    out.push({ f: (i + d) * sr / N, a: Math.exp(b - 0.25 * (a - g) * d) }) }
  return out.sort((x, y) => y.a - x.a).slice(0, quanti)
}

// ── la lastra ────────────────────────────────────────────────────────────────────────────────────────────────────
export type Lastra = { materiale: Materiale; lato: number; spessore: number; eccitazione: [number, number] }
export type Modo = { m: number; n: number; f: number }
/** frequenza propria del modo (m,n) della lastra quadrata appoggiata (Leissa 1969) */
export function frequenzaModo(P: Lastra, m: number, n: number): number {
  const { E, rho, nu } = P.materiale, D = E * P.spessore ** 3 / (12 * (1 - nu * nu))
  return Math.PI / 2 * (m * m + n * n) / (P.lato * P.lato) * Math.sqrt(D / (rho * P.spessore))
}
/** i modi fino a fMax, quelli che la griglia di S punti riesce ancora a vedere (almeno 4 punti per mezza onda) */
export function modi(P: Lastra, fMax: number, S: number): Modo[] {
  const out: Modo[] = [], M = Math.max(1, Math.floor(S / 4))
  for (let m = 1; m <= M; m++) for (let n = 1; n <= M; n++) { const f = frequenzaModo(P, m, n); if (f <= fMax) out.push({ m, n, f }) }
  return out
}
/** risposta (ampiezza) di un oscillatore smorzato forzato alla frequenza f, normalizzata alla risposta statica */
const risonanza = (f: number, f0: number, zeta: number) => { const r = f / f0; return 1 / Math.sqrt((1 - r * r) ** 2 + (2 * zeta * r) ** 2) }

/** l'intensità della vibrazione sulla lastra: per ogni frequenza del brano lo spostamento w_f(x,y) = Σ q·φ_mn, poi la
 *  media nel tempo dell'accelerazione al quadrato, Σ_f (ω_f² w_f)² / 2 (frequenze diverse non interferiscono in media).
 *  Restituisce l'accelerazione efficace in m/s² per unità di forza, su una griglia S×S. */
export function vibrazione(P: Lastra, ps: Picco[], S: number, elenco?: Modo[]): Float32Array {
  const fMax = Math.max(1, ...ps.map(p => p.f)) * 1.5, mm = elenco ?? modi(P, fMax, S), zeta = P.materiale.perdita / 2
  const sx = new Float64Array(S * (S / 4 + 2)), M = Math.floor(S / 4) + 1
  for (let k = 1; k < M; k++) for (let i = 0; i < S; i++) sx[k * S + i] = Math.sin(k * Math.PI * (i + 0.5) / S)
  const [ex, ey] = P.eccitazione, acc = new Float32Array(S * S), w = new Float64Array(S * S)
  for (const p of ps) { w.fill(0); const om2 = (2 * Math.PI * p.f) ** 2
    for (const md of mm) { if (md.m >= M || md.n >= M) continue
      const forza = Math.sin(md.m * Math.PI * ex) * Math.sin(md.n * Math.PI * ey), h = risonanza(p.f, md.f, zeta) / (2 * Math.PI * md.f) ** 2
      const q = p.a * forza * h; if (Math.abs(q) < 1e-14) continue
      for (let y = 0; y < S; y++) { const fy = q * sx[md.n * S + y]; for (let x = 0; x < S; x++) w[y * S + x] += fy * sx[md.m * S + x] } }
    for (let i = 0; i < S * S; i++) acc[i] += (om2 * w[i]) ** 2 / 2 }
  for (let i = 0; i < S * S; i++) acc[i] = Math.sqrt(acc[i])
  return acc
}

// ── la sabbia ────────────────────────────────────────────────────────────────────────────────────────────────────
const rngDa = (seed: number) => { let s = seed || 1; return () => { s = Math.imul(s ^ (s >>> 15), 2246822519) ^ Math.imul(s ^ (s >>> 13), 3266489917); s ^= s >>> 16; return (s >>> 0) / 4294967296 } }
export type Sabbia = { x: Float32Array; y: Float32Array; r: () => number }
export function spargi(n: number, seme: number): Sabbia {
  const r = rngDa(seme), x = new Float32Array(n), y = new Float32Array(n)
  for (let i = 0; i < n; i++) { x[i] = r(); y[i] = r() }
  return { x, y, r }
}
/** un passo di tempo dt: dove l'accelerazione `acc` (m/s², già moltiplicata per la spinta) supera g il granello salta,
 *  in volo balistico: lanciato con v ~ (a−g)/ω, vola per 2v/g (almeno un periodo) e atterra a una distanza fino a v²/g,
 *  in direzione a caso. Dove a < g resta fermo. Il tetto di 3 celle per salto serve solo alla griglia (dichiarato).
 *  Restituisce quanti granelli si sono mossi. */
export function scuoti(Sb: Sabbia, acc: Float32Array, S: number, fMedia: number, lato: number, dt: number): number {
  const om = 2 * Math.PI * Math.max(1, fMedia)
  let mossi = 0
  for (let i = 0; i < Sb.x.length; i++) {
    let tempo = dt, primo = true
    for (let s = 0; s < 64 && tempo > 0; s++) {
      const cx = Math.min(S - 1, Math.max(0, Math.floor(Sb.x[i] * S))), cy = Math.min(S - 1, Math.max(0, Math.floor(Sb.y[i] * S))), a = acc[cy * S + cx]
      if (a <= G) break
      const v = (a - G) / om; tempo -= Math.max(2 * v / G, 2 * Math.PI / om)
      const l = Math.min(3 / S, v * v / G / lato), th = 2 * Math.PI * Sb.r(), d = l * Sb.r()
      let nx = Sb.x[i] + d * Math.cos(th), ny = Sb.y[i] + d * Math.sin(th)
      nx = nx < 0 ? -nx : nx > 1 ? 2 - nx : nx; ny = ny < 0 ? -ny : ny > 1 ? 2 - ny : ny // la sabbia non cade dai bordi: rimbalza
      Sb.x[i] = nx; Sb.y[i] = ny; if (primo) { mossi++; primo = false } } }
  return mossi
}
/** densità della sabbia su una griglia D×D (granelli per cella) */
export function densita(Sb: Sabbia, D: number): Float32Array {
  const d = new Float32Array(D * D)
  for (let i = 0; i < Sb.x.length; i++) d[Math.min(D - 1, Math.floor(Sb.y[i] * D)) * D + Math.min(D - 1, Math.floor(Sb.x[i] * D))]++
  return d
}

// ── il brano diventa figura ─────────────────────────────────────────────────────────────────────────────────────────
export type Brano = { L: Float32Array; R: Float32Array; sr: number }
export type OpzFigura = { lastra: Lastra; granelli?: number; S?: number; spinta?: number; seme?: number; fps?: number; passi?: number; colpo?: (t: number) => number }
/** la figura che il brano disegna: `avanza(t)` porta la sabbia fino all'istante t (all'indietro riparte da capo, così
 *  ogni istante è sempre lo stesso) e dà i picchi sentiti; `sabbia` è lo stato. */
export function figuraDi(B: Brano, o: OpzFigura) {
  const S = o.S ?? 128, fps = o.fps ?? 30, n = o.granelli ?? 60000, seme = o.seme ?? 1
  // la spinta: quanta accelerazione per unità d'ampiezza del brano. Libera; per difetto tale che il fondo scala dia 40 g
  // sul ventre del modo più forte che il brano tocca (Chladni: la sabbia salta bene a qualche decina di g)
  const fMax = 20000, elenco = modi(o.lastra, fMax, S)
  let spinta = o.spinta ?? 0
  if (!spinta) { let picco = 1e-12
    for (let t = 0.5; t < B.L.length / B.sr; t += 1) { const a = vibrazione(o.lastra, picchi(B.L, B.R, B.sr, t, 8), S, elenco); for (const v of a) picco = Math.max(picco, v) }
    spinta = 40 * G / picco }
  let Sb = spargi(n, seme), tAttuale = 0, ultimi: Picco[] = [], ultimaAcc: Float32Array = new Float32Array(S * S)
  const passo = (t: number) => {
    ultimi = picchi(B.L, B.R, B.sr, t)
    const acc = vibrazione(o.lastra, ultimi, S, elenco); for (let i = 0; i < acc.length; i++) acc[i] *= spinta
    const fm = ultimi.length ? ultimi.reduce((s, p) => s + p.f * p.a, 0) / ultimi.reduce((s, p) => s + p.a, 0) : 0
    // `passi`: quante volte la sabbia salta per fotogramma (la sabbia vera ci mette un minuto a fare la figura; in un reel
    // di pochi secondi per sezione si accelera il tempo della sabbia, non quello della musica)
    // il colpo: un attacco della musica (una cassa, una nota battuta) è a banda larga e fa saltare tutta la lastra, anche
    // le linee nodali; la sabbia si sparpaglia e tra un colpo e l'altro la figura si ricompone: così la sabbia va a tempo
    const c = o.colpo ? Math.min(1, Math.max(0, o.colpo(t))) : 0
    if (c > 0.2) { const r = Sb.r, l = 0.003 + 0.014 * c, q = 0.1 + 0.3 * c
      for (let i = 0; i < Sb.x.length; i++) { if (r() > q) continue; const th = 2 * Math.PI * r(), d = l * r()
        let nx = Sb.x[i] + d * Math.cos(th), ny = Sb.y[i] + d * Math.sin(th)
        nx = nx < 0 ? -nx : nx > 1 ? 2 - nx : nx; ny = ny < 0 ? -ny : ny > 1 ? 2 - ny : ny; Sb.x[i] = nx; Sb.y[i] = ny } }
    for (let j = 0; j < (o.passi ?? 1); j++) scuoti(Sb, acc, S, fm, o.lastra.lato, 1 / fps); ultimaAcc = acc }
  return {
    spinta, S,
    /** il tempo passa ma la sabbia non si muove (quando nel reel non si vede: si riprende da dov'era, senza calcolare i fotogrammi nascosti) */
    salta(t: number) { if (t > tAttuale) tAttuale = t },
    avanza(t: number) { if (t < tAttuale - 1e-9) { Sb = spargi(n, seme); tAttuale = 0 } while (tAttuale + 1 / fps <= t + 1e-9) { tAttuale += 1 / fps; passo(tAttuale) } return ultimi },
    get sabbia() { return Sb }, get vibrazione() { return ultimaAcc },
  }
}

/** disegna la sabbia come macchie di densità (non punti tondi): la densità su una griglia fine, sfumata di un poco,
 *  diventa inchiostro sulla carta; `alone` mostra anche, debolissima, la vibrazione sotto. */
export function disegnaFigura(g: CanvasRenderingContext2D, F: ReturnType<typeof figuraDi>, x: number, y: number, lato: number, o: { carta: string; inchiostro: string; alone?: boolean; trasparente?: boolean }) {
  // una griglia dove ogni cella ha qualche granello (sotto, si disegna il caso dei granelli, una grana grigia, non la figura)
  const D = Math.max(48, Math.min(160, Math.round(Math.sqrt(F.sabbia.x.length / 6)))), d = densita(F.sabbia, D), b = new Float32Array(D * D)
  for (let yy = 0; yy < D; yy++) for (let xx = 0; xx < D; xx++) { let s = 0, w = 0
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const X = xx + i, Y = yy + j; if (X < 0 || Y < 0 || X >= D || Y >= D) continue; const k = Math.exp(-(i * i + j * j) / 2); s += d[Y * D + X] * k; w += k }
    b[yy * D + xx] = s / w }
  const media = F.sabbia.x.length / (D * D), hex = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), C = hex(o.carta), I = hex(o.inchiostro)
  const c = (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(D, D) : Object.assign(document.createElement('canvas'), { width: D, height: D })) as HTMLCanvasElement
  const cg = c.getContext('2d')!, im = cg.createImageData(D, D), A = F.vibrazione, S = F.S
  let amx = 1e-9; if (o.alone) for (const v of A) amx = Math.max(amx, v)
  // l'inchiostro è dove la sabbia si ammucchia più della media (le linee): dove è sparsa uguale resta carta, non grigio
  for (let i = 0; i < D * D; i++) { const k = 1 - Math.exp(-Math.max(0, b[i] / media - 1.3) / 0.6)
    const al = o.alone ? 0.08 * A[Math.floor((Math.floor(i / D) / D) * S) * S + Math.floor(((i % D) / D) * S)] / amx : 0, u = Math.min(1, k + al)
    if (o.trasparente) { for (let ch = 0; ch < 3; ch++) im.data[i * 4 + ch] = I[ch]; im.data[i * 4 + 3] = Math.round(255 * Math.min(1, k * 1.3)); continue }
    for (let ch = 0; ch < 3; ch++) im.data[i * 4 + ch] = C[ch] + (I[ch] - C[ch]) * u; im.data[i * 4 + 3] = 255 }
  cg.putImageData(im, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(c, x, y, lato, lato)
}
