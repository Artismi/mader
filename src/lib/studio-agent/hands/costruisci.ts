// Costruire una figura propria da più figure viste, e comporre. Non si ricopia nessuna immagine: si prende da ognuna
// quello che si è capito (le parti, coi loro indirizzi, la loro forma, i loro segni e il loro chiaro e scuro) e si monta
// una figura nuova: l'albero delle parti di una, ma ogni parte può venire da un'altra figura dello stesso soggetto (quella
// che sta allo stesso indirizzo), messa sull'asse e sul giunto della parte che sostituisce, con le proporzioni scelte
// dall'abitante. Poi più figure (dello stesso soggetto o di soggetti della stessa ricerca) si mettono insieme su un
// foglio: la terra, le grandezze per la distanza, chi copre chi, il vuoto attorno.
import type { Parti } from './parti'
import { disegnaAMano, type ManoDisegno } from './amano'
type Pt = [number, number]
export type Vista = { P: Parti; tono: Float32Array; segni: { pts: Pt[]; w: number[] }[]; nome: string }

const radiceDi = (s: string) => s.replace(/ \d+$/, '')
/** una figura nuova: l'albero di `base`, le parti prese dove vuole (stesso indirizzo in un'altra figura), proporzioni sue */
export function monta(viste: Vista[], base: number, r: () => number, o: { mescola: number; proporzioni: number }): { V: Vista; dice: string[] } {
  const B = viste[base], N = B.P.N, dice: string[] = []
  const lab = new Int16Array(N * N).fill(-1), M = new Uint8Array(N * N), tono = new Float32Array(N * N).fill(1), segni: Vista['segni'] = []
  const parti = B.P.parti.map(p => ({ ...p }))
  for (const p of B.P.parti) {
    // da quale figura prenderla: la propria, o (quanto vuole mescolare) quella di un'altra allo stesso indirizzo
    const altre = viste.map((v, i) => ({ v, i, q: v.P.parti.find(x => radiceDi(x.indirizzo) === radiceDi(p.indirizzo) && x.area > 0.01) })).filter(x => x.q && x.i !== base)
    const da = altre.length && r() < o.mescola ? altre[Math.floor(r() * altre.length)] : { v: B, i: base, q: p }
    const q = da.q!, V = da.v
    if (da.i !== base) dice.push(`${p.indirizzo || 'il corpo'}: lo prendo da ${V.nome}`)
    // il riferimento della parte: centro, direzione, lunghezza; quella nuova sta dove stava quella di base, lunga quanto lei (± le sue proporzioni)
    const k = (p.a / (q.a || 1)) * (1 + (r() - 0.5) * o.proporzioni), kb = (p.b / (q.b || 1)) * (1 + (r() - 0.5) * o.proporzioni * 0.6)
    let da0 = q.ang, da1 = p.ang; if (Math.cos(da1 - da0) < 0) da0 += Math.PI
    const c0 = Math.cos(-da0), s0 = Math.sin(-da0), c1 = Math.cos(da1), s1 = Math.sin(da1)
    const mappa = ([x, y]: Pt): Pt => { const dx = x - q.c[0], dy = y - q.c[1], u = (dx * c0 - dy * s0) * k, v = (dx * s0 + dy * c0) * kb; return [p.c[0] + u * c1 - v * s1, p.c[1] + u * s1 + v * c1] }
    for (let i = 0; i < N * N; i++) { if (V.P.lab[i] !== q.id) continue; const [X, Y] = mappa([i % N, (i / N) | 0])
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x = Math.round(X - 0.5) + dx, y = Math.round(Y - 0.5) + dy; if (x < 0 || y < 0 || x >= N || y >= N) continue; const j = y * N + x; if (lab[j] < 0 || p.madre >= 0) { lab[j] = p.id; M[j] = 1; tono[j] = V.tono[i] } } }
    for (const sg of V.segni) { const dentro = sg.pts.filter(([x, y]) => V.P.lab[Math.round(y) * N + Math.round(x)] === q.id).length; if (dentro > sg.pts.length * 0.6) segni.push({ pts: sg.pts.map(mappa), w: sg.w.map(w => w * Math.sqrt(k * kb)) }) } }
  // le giunture: si chiudono i piccoli vuoti fra le parti
  for (let i = 0; i < N * N; i++) if (!M[i]) { const x = i % N, y = (i / N) | 0; let n = 0, l = -1; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < N && Y < N && M[Y * N + X]) { n++; l = lab[Y * N + X] } } if (n >= 3) { M[i] = 1; lab[i] = l } }
  return { V: { P: { ...B.P, M, lab, parti }, tono, segni, nome: 'mia' }, dice }
}

export type Scena = { figure: { V: Vista; x: number; y: number; scala: number; specchio: boolean; mano: ManoDisegno }[]; orizzonte: number; carta: string; inchiostro: string; vuoto?: number }
/** comporre: dal vuoto e dall'equilibrio che vuole, quante figure, dove, quanto grandi; la terra e le ombre a mano */
export function componiScena(figure: Vista[], mano: ManoDisegno, gusto: { vuoto: number; squilibrio: number; terzi: number; densita: number }, r: () => number): Scena {
  const n = Math.max(1, Math.min(figure.length, 1 + Math.round(gusto.densita * 3 * (1 - gusto.vuoto)))), orizzonte = 0.55 + r() * 0.2, F: Scena['figure'] = []
  for (let i = 0; i < n; i++) { const lontana = i > 0 && r() < 0.6, scala = (lontana ? 0.35 + r() * 0.2 : 0.6 + r() * 0.25) * (1 - gusto.vuoto * 0.35)
    // dove: sui terzi o al centro; lo squilibrio sposta tutto da una parte
    const terzo = gusto.terzi > 0.55 ? (r() < 0.5 ? 1 / 3 : 2 / 3) : 0.5, x = Math.min(0.85, Math.max(0.15, terzo + (r() - 0.5) * 0.25 + (gusto.squilibrio - 0.4) * 0.3 * (i ? -1 : 1)))
    F.push({ V: figure[i % figure.length], x, y: lontana ? orizzonte + 0.05 : 0.9 + r() * 0.05, scala, specchio: r() < 0.5, mano }) }
  // le figure si guardano: chi sta a sinistra si volta a destra e viceversa (il davanti di una figura: dove sta la sua parte più alta)
  const davanti = (V: Vista) => { const N = V.P.N; let top = N, tx = 0, sx = 0, n = 0; for (let i = 0; i < N * N; i++) if (V.P.M[i]) { const x = i % N, y = (i / N) | 0; sx += x; n++; if (y < top) { top = y; tx = x } } return Math.sign(tx - sx / Math.max(1, n)) || 1 }
  if (F.length > 1) { const cx = F.reduce((s, f) => s + f.x, 0) / F.length; for (const f of F) { const verso = davanti(f.V), vuole = f.x < cx ? 1 : -1; f.specchio = verso !== vuole } }
  // una davanti e una dietro: la seconda un poco sovrapposta alla prima, più piccola e più su (più lontana)
  if (F.length > 1 && gusto.densita > 0.45) { F[1].x = F[0].x + (F[0].x < 0.5 ? 0.22 : -0.22); F[1].scala = F[0].scala * 0.72; F[1].y = Math.min(F[0].y, orizzonte + 0.12) }
  F.sort((a, b) => a.y - b.y)
  return { figure: F, orizzonte, carta: mano.carta, inchiostro: mano.inchiostro, vuoto: gusto.vuoto }
}
export function disegnaScena(Sc: Scena, S: number, r: () => number): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d')!; g.fillStyle = Sc.carta; g.fillRect(0, 0, S, S)
  g.strokeStyle = Sc.inchiostro; g.lineCap = 'round'
  // la terra: qualche tratto orizzontale verso l'orizzonte (più fitti vicino), a mano
  const oy = Sc.orizzonte * S; g.globalAlpha = 0.5; g.lineWidth = 1.1; g.beginPath(); g.moveTo(S * 0.04, oy); for (let x = 0; x <= S; x += 12) g.lineTo(S * 0.04 + x * 0.92, oy + (r() - 0.5) * 2); g.stroke()
  for (let q = 0; q < 26; q++) { const t = q / 26, y = oy + (S - oy) * t * t, x0 = r() * S * 0.8, l = 20 + r() * 70 * (0.3 + t); g.globalAlpha = 0.15 + t * 0.25; g.lineWidth = 0.6 + t; g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + l, y + (r() - 0.5) * 2); g.stroke() }
  // il fondo, se non vuole il vuoto: un profilo lontano (colline o case) e qualche segno verticale, leggeri
  if ((Sc.vuoto ?? 0.5) < 0.45) { g.globalAlpha = 0.35; g.lineWidth = 1; g.beginPath(); let y = oy - 10 - r() * 30; g.moveTo(0, y); for (let x = 0; x <= S; x += 8) { y += (r() - 0.5) * 6; y = Math.min(oy - 4, Math.max(oy - 80, y)); g.lineTo(x, y) } g.stroke()
    for (let q = 0; q < 14; q++) { const x = r() * S, h = 10 + r() * 40; g.globalAlpha = 0.18 + r() * 0.2; g.beginPath(); g.moveTo(x, oy - 2); g.lineTo(x + (r() - 0.5) * 3, oy - h); g.stroke() } }
  g.globalAlpha = 1
  for (const f of Sc.figure) { const N = f.V.P.N, size = S * f.scala, fig = disegnaAMano(f.V.P, f.V.tono, f.V.segni, { ...f.mano, trasparente: true }, Math.round(size), r)
    // dove poggia: il fondo della sagoma sta sulla y scelta
    let bot = 0, x0 = N, x1 = 0; for (let i = 0; i < N * N; i++) if (f.V.P.M[i]) { const y = (i / N) | 0, x = i % N; bot = Math.max(bot, y); x0 = Math.min(x0, x); x1 = Math.max(x1, x) }
    const k = size / N, px = f.x * S - ((x0 + x1) / 2) * k, py = f.y * S - bot * k
    // l'ombra in terra: un tratteggio basso e schiacciato sotto i piedi
    g.globalAlpha = 0.35; g.lineWidth = 0.9; const cx = f.x * S, w = (x1 - x0) * k * 0.55; for (let q = -w; q < w; q += 3.2) { const h = Math.sqrt(Math.max(0, 1 - (q / w) ** 2)) * size * 0.035; g.beginPath(); g.moveTo(cx + q, f.y * S - h); g.lineTo(cx + q + 4, f.y * S + h); g.stroke() } g.globalAlpha = 1
    g.save(); if (f.specchio) { g.translate(2 * (px + size / 2), 0); g.scale(-1, 1) } g.drawImage(fig, px, py); g.restore() }
  return cv
}
