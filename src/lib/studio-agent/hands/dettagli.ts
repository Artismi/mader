// Capire una figura qualunque, con i suoi dettagli, e ridisegnarla: vale per un disegno a linee, un'incisione, un dipinto,
// una foto. La sagoma si trova nel modo adatto all'immagine (su carta bianca: quello che il fondo non raggiunge; altrimenti:
// la lettura a macchie). I dettagli sono elementi: i segni (le linee, seguite lungo il loro asse, con lo spessore) e le
// macchie di tono (le forme sfumate del ridisegno a strati). Ogni elemento sta sulla parte di carne su cui cade: quando la
// figura cambia posa, i suoi dettagli la seguono punto per punto. Ridisegnare vuol dire rifare ogni elemento con la mano
// dell'abitante (le linee lisciate, rastremate, appena mosse; i toni nella tavolozza scelta), non incollare pixel.
import { leggi } from './leggere'
import { ridisegna } from './ridisegna'
import { scheletro, ramiDi } from './forme'
import { sagomaDaDisegno } from './innesto'
import { capisciFigura, type Figura } from './figura'
type Pt = [number, number]
export type Segno = { pts: Pt[]; w: number[]; scuro: number }
export type Tono = { path: Pt[]; da: Pt; a: Pt; c1: number[]; c2: number[]; livello: number }
export type Dettagli = { segni: Segno[]; toni: Tono[]; tipo: 'disegno' | 'immagine' }

/** su carta? il bordo è chiaro e uniforme */
function suCarta(d: Uint8ClampedArray, W: number, H: number) { let s = 0, s2 = 0, n = 0; for (let x = 0; x < W; x++) for (const y of [0, 1, H - 2, H - 1]) { const i = (y * W + x) * 4, v = (d[i] + d[i + 1] + d[i + 2]) / 3; s += v; s2 += v * v; n++ } const m = s / n; return m > 225 && Math.sqrt(Math.max(0, s2 / n - m * m)) < 14 }

export function capisciConDettagli(src: HTMLImageElement | HTMLCanvasElement, w: number, h: number, N = 256, sagoma?: { M: Uint8Array; N: number }): { G: Figura; D: Dettagli; img: ImageData; dice: string[] } {
  const dice: string[] = []
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true })!; g.fillStyle = '#fff'; g.fillRect(0, 0, N, N)
  const k = N / Math.max(w, h), ox = (N - w * k) / 2, oy = (N - h * k) / 2; g.drawImage(src, ox, oy, w * k, h * k); const img = g.getImageData(0, 0, N, N)
  const carta = suCarta(img.data, N, N)
  let M: Uint8Array, ink: Uint8Array
  // se lo sguardo ha già trovato la sagoma (una cosa sola, intera, su un fondo uniforme), si usa quella
  if (sagoma) { M = new Uint8Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) M[y * N + x] = sagoma.M[Math.floor(y * sagoma.N / N) * sagoma.N + Math.floor(x * sagoma.N / N)]; ink = carta ? sagomaDaDisegno(src, w, h, N).inchiostro : new Uint8Array(N * N); dice.push('la sagoma è quella che ha visto lo sguardo') }
  else if (carta) { const S = sagomaDaDisegno(src, w, h, N); M = S.M; ink = S.inchiostro; dice.push('è un disegno su carta: la sagoma è quello che il fondo non raggiunge') }
  else { const L = leggi(src, w, h), Nl = L.N; M = new Uint8Array(N * N); const R = L.ritaglio ?? L.grezzo
    // la lettura a macchie ha la sua griglia: la si riporta su questa (stesso centro, stessa scala)
    if (R) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = Math.floor(x * Nl / N), Y = Math.floor(y * Nl / N); M[y * N + x] = R[Y * Nl + X] }
    ink = new Uint8Array(N * N); dice.push('è un\'immagine: la sagoma viene dalla lettura a macchie') }
  // i segni: dove è più scuro del suo intorno e sottile (le linee del disegno, le pieghe, gli occhi, il pelo)
  const Y = new Float32Array(N * N); for (let i = 0; i < N * N; i++) Y[i] = (img.data[i * 4] * 0.3 + img.data[i * 4 + 1] * 0.59 + img.data[i * 4 + 2] * 0.11) / 255
  const loc = new Float32Array(N * N), r = 3; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0, n = 0; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const X = x + dx, Yy = y + dy; if (X >= 0 && Yy >= 0 && X < N && Yy < N) { s += Y[Yy * N + X]; n++ } } loc[y * N + x] = s / n }
  const linea = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) linea[i] = (ink[i] || loc[i] - Y[i] > 0.1) && M[i] ? 1 : 0
  const Sk = scheletro(linea, N), rami = ramiDi(Sk, N), segni: Segno[] = []
  for (const ra of rami) { if (ra.length < 3) continue; const pts = ra.map(i => [i % N, (i / N) | 0] as Pt)
    // lo spessore: quanto la linea è larga attorno al suo asse (si conta finché resta linea)
    const w = ra.map(i => { const x = i % N, y = (i / N) | 0; let n = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Yy = y + dy; if (X >= 0 && Yy >= 0 && X < N && Yy < N && linea[Yy * N + X]) n++ } return Math.max(0.5, Math.sqrt(n) / 2.2) })
    segni.push({ pts, w, scuro: 1 - ra.reduce((s, i) => s + Y[i], 0) / ra.length }) }
  // i toni: il ridisegno a strati dell'immagine, solo le forme che cadono sulla figura
  const R = ridisegna(src, w, h, { lato: 220, massimo: carta ? 160 : 500 }), kr = (w * k) / R.W, toni: Tono[] = []
  const inN = (p: Pt): Pt => [ox + p[0] * kr, oy + p[1] * kr]
  for (const f of R.forme) { const P = f.path.map(inN); const cx = P.reduce((s, p) => s + p[0], 0) / P.length, cy = P.reduce((s, p) => s + p[1], 0) / P.length
    if (!M[Math.min(N - 1, Math.max(0, Math.round(cy))) * N + Math.min(N - 1, Math.max(0, Math.round(cx)))]) continue
    toni.push({ path: P, da: inN(f.da), a: inN(f.a), c1: f.c1, c2: f.c2, livello: f.livello }) }
  const G = capisciFigura(M, N, linea)
  dice.push(...G.dice, `${segni.length} segni e ${toni.length} toni sulla figura`)
  return { G, D: { segni, toni, tipo: carta ? 'disegno' : 'immagine' }, img, dice }
}

export type Mano = { /** quanto la mano trema (0 ferma) */ tremito: number; /** quanto le linee si assottigliano alle punte */ rastremo: number; /** quanto si semplifica (0 niente) */ sintesi: number; /** peso del segno */ peso: number }
const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const lum = (c: number[]) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]

/** ridisegnare figura e dettagli nella posa data, con la propria mano, nella tavolozza data (dal più scuro al più chiaro) */
export function ridisegnaTutto(G: Figura, D: Dettagli, S: number, tavolozza: string[], mano: Mano, r: () => number, o: { fondo?: string; toni?: boolean; segni?: boolean } = {}): HTMLCanvasElement {
  const N = G.N, k = S / N, mv = G.muovi ?? ((p: Pt) => p), tav = tavolozza.map(hex).sort((a, b) => lum(a) - lum(b))
  const inTav = (c: number[]) => { const t = Math.max(0, Math.min(1, lum(c) / 255)) * (tav.length - 1), a = Math.floor(t), b = Math.min(tav.length - 1, a + 1), f = t - a; return tav[a].map((v, q) => Math.round(v * (1 - f) + tav[b][q] * f)) }
  const css = (c: number[]) => `rgb(${c.join(',')})`
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d')!
  // la sagoma (nella posa): base del colore medio dei toni
  const sag = document.createElement('canvas'); sag.width = sag.height = N; { const sg = sag.getContext('2d')!, id = sg.createImageData(N, N); for (let i = 0; i < N * N; i++) if (G.M[i]) id.data[i * 4 + 3] = 255; sg.putImageData(id, 0, 0) }
  const forma = document.createElement('canvas'); forma.width = forma.height = S; const fg = forma.getContext('2d')!; fg.filter = `blur(${k * 0.8}px)`; fg.drawImage(sag, 0, 0, S, S); fg.filter = 'none'
  { const d = fg.getImageData(0, 0, S, S); for (let i = 0; i < S * S; i++) d.data[i * 4 + 3] = d.data[i * 4 + 3] > 110 ? 255 : 0; fg.putImageData(d, 0, 0) }
  const lay = document.createElement('canvas'); lay.width = lay.height = S; const lg = lay.getContext('2d')!
  const media = D.toni.length ? D.toni.reduce((s, t) => s.map((v, q) => v + (t.c1[q] + t.c2[q]) / 2), [0, 0, 0]).map(v => v / D.toni.length) : [200, 190, 170]
  lg.fillStyle = css(inTav(media)); lg.fillRect(0, 0, S, S)
  // i toni, dal grande al piccolo, deformati con la posa e semplificati quanto vuole la mano
  if (o.toni !== false) for (const t of D.toni) { if (t.livello > 3 - Math.round(mano.sintesi * 3)) continue
    const P = t.path.map(mv); if (P.length < 3) continue
    lg.beginPath(); P.forEach(([x, y], i) => { const X = (x + (r() - 0.5) * mano.tremito) * k, Yy = (y + (r() - 0.5) * mano.tremito) * k; i ? lg.lineTo(X, Yy) : lg.moveTo(X, Yy) }); lg.closePath()
    const a = mv(t.da), b = mv(t.a), gr = lg.createLinearGradient(a[0] * k, a[1] * k, b[0] * k, b[1] * k); gr.addColorStop(0, css(inTav(t.c1))); gr.addColorStop(1, css(inTav(t.c2))); lg.fillStyle = gr; lg.fill() }
  // i segni: lisciati, rastremati alle punte, del colore più scuro; i corti si lasciano se la mano sintetizza
  if (o.segni !== false) { const scuro = css(tav[0]); lg.strokeStyle = scuro; lg.fillStyle = scuro; lg.lineCap = 'round'
    for (const s of D.segni) { if (s.pts.length < 3 + mano.sintesi * 10) continue
      const P = s.pts.map(mv), n = P.length, liscio: Pt[] = P.map((_, i) => { let x = 0, y = 0, c = 0; for (let j = Math.max(0, i - 2); j <= Math.min(n - 1, i + 2); j++) { x += P[j][0]; y += P[j][1]; c++ } return [x / c + (r() - 0.5) * mano.tremito * 0.5, y / c + (r() - 0.5) * mano.tremito * 0.5] })
      for (let i = 1; i < n; i++) { const t = i / (n - 1), taper = 1 - mano.rastremo * Math.abs(2 * t - 1) ** 2; lg.lineWidth = Math.max(0.4, s.w[i] * mano.peso * taper * k * 0.9); lg.beginPath(); lg.moveTo(liscio[i - 1][0] * k, liscio[i - 1][1] * k); lg.lineTo(liscio[i][0] * k, liscio[i][1] * k); lg.stroke() } } }
  // dentro la sagoma
  lg.globalCompositeOperation = 'destination-in'; lg.drawImage(forma, 0, 0)
  if (o.fondo) { g.fillStyle = o.fondo; g.fillRect(0, 0, S, S) }
  // il contorno: la sagoma appena allargata, nel colore più scuro
  const cont = document.createElement('canvas'); cont.width = cont.height = S; const cg = cont.getContext('2d')!; cg.drawImage(forma, 0, 0); cg.globalCompositeOperation = 'source-in'; cg.fillStyle = css(tav[0]); cg.fillRect(0, 0, S, S)
  const sp = Math.max(1, mano.peso * k * 0.9); for (let a = 0; a < 12; a++) g.drawImage(cont, Math.cos(a * Math.PI / 6) * sp, Math.sin(a * Math.PI / 6) * sp)
  g.drawImage(lay, 0, 0)
  return cv
}
