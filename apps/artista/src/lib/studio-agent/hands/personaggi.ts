/**
 * I personaggi. Un personaggio è una struttura: uno scheletro con le sue articolazioni, le proporzioni misurate in teste
 * (tre teste per un buffo, otto per un eroe), una posa (gli angoli delle articolazioni) e un volume per ogni segmento. Ognuno
 * se ne fa i suoi: proporzioni sue, esagerazioni sue, un suo tratto. Le pose sono numeri: camminare è una fase che gira,
 * danzare è un'ampiezza, allungarsi è un braccio che sale. Tutto si disegna con tubi che si assottigliano, uno sull'altro.
 */
type Pt = [number, number]
export type Personaggio = { teste: number; spalle: number; fianchi: number; braccia: number; gambe: number; spessore: number; testa: number; colore: string; pelle: string; tratto: string; capelli: string; nome?: string }
export type Posa = { busto: number; collo: number; sx: [number, number]; dx: [number, number]; gsx: [number, number]; gdx: [number, number] }

/** un personaggio dal gusto di chi lo inventa: esagerazione (lontano dal realistico) e una tavolozza */
export function inventa(r: () => number, esagera = 0.4, tav: string[] = ['#e3361b', '#1b6fe3', '#f0b400', '#2a9d3c']): Personaggio {
  const g = () => (r() - 0.5) * 2
  return { teste: Math.max(2.6, 7 - esagera * 3.5 + g() * 0.8), spalle: 1.4 + g() * 0.5 * (0.5 + esagera), fianchi: 1.2 + g() * 0.4 * (0.5 + esagera), braccia: 1 + g() * 0.25 * (0.5 + esagera), gambe: 1 + g() * 0.25 * (0.5 + esagera),
    spessore: 0.26 + g() * 0.1 * (0.5 + esagera), testa: 1 + esagera * 0.4 + g() * 0.15, colore: tav[Math.floor(r() * tav.length)], pelle: ['#e8b98f', '#c98d63', '#8d5a3b', '#f2d2b6'][Math.floor(r() * 4)], tratto: '#161616', capelli: ['#1a1a1a', '#5a3a22', '#c9a54a', '#a33a2a'][Math.floor(r() * 4)] }
}
/** le pose: camminare (una fase), danzare (un'ampiezza), allungarsi, stare */
export function posa(tipo: 'cammina' | 'danza' | 'allunga' | 'sta', t: number, r: () => number = Math.random): Posa {
  const s = Math.sin(t * Math.PI * 2), c = Math.cos(t * Math.PI * 2)
  if (tipo === 'cammina') return { busto: 0.05, collo: 0, sx: [0.5 * s, -0.3], dx: [-0.5 * s, -0.3], gsx: [-0.45 * s, Math.max(0, 0.6 * c)], gdx: [0.45 * s, Math.max(0, -0.6 * c)] }
  if (tipo === 'danza') return { busto: 0.25 * s, collo: -0.2 * s, sx: [2.2 + 0.4 * c, -0.8], dx: [2.4 + 0.4 * s, 0.6], gsx: [-0.6, 0.9], gdx: [0.35 * c, 0.1] }
  if (tipo === 'allunga') return { busto: -0.15, collo: -0.3, sx: [2.9, 0.1], dx: [0.6, 0.5], gsx: [0.1, 0], gdx: [-0.25, 0.3] }
  return { busto: (r() - 0.5) * 0.1, collo: 0, sx: [0.15, -0.2], dx: [-0.15, 0.2], gsx: [0.08, 0], gdx: [-0.08, 0] }
}
/** disegnare: x, y sono i piedi; h l'altezza. Lo scheletro in avanti (cinematica diretta), poi i tubi dal fondo al davanti */
export function disegna(g: CanvasRenderingContext2D, P: Personaggio, Q: Posa, x: number, y: number, h: number, specchio = false) {
  const T = h / P.teste, sp = specchio ? -1 : 1
  // le proporzioni che si sommano all'altezza: le gambe circa metà, poi busto, collo e testa (la testa è una «testa»)
  const gambe = h * 0.47 * Math.min(1.15, P.gambe), testaH = T * P.testa, busto = Math.max(T * 1.2, h - gambe - testaH * 1.05 - T * 0.3)
  const fianchi: Pt = [x, y - gambe]
  const lungG = gambe / 2, a = (p: Pt, ang: number, l: number): Pt => [p[0] + Math.sin(ang) * l * sp, p[1] + Math.cos(ang) * l]
  const bustoTop: Pt = [fianchi[0] + Math.sin(Q.busto) * busto * sp, fianchi[1] - Math.cos(Q.busto) * busto]
  const collo: Pt = [bustoTop[0] + Math.sin(Q.busto + Q.collo) * T * 0.3 * sp, bustoTop[1] - Math.cos(Q.busto + Q.collo) * T * 0.3]
  const testa: Pt = [collo[0] + Math.sin(Q.busto + Q.collo) * testaH * 0.52 * sp, collo[1] - Math.cos(Q.busto + Q.collo) * testaH * 0.52]
  const spalla = (lato: number): Pt => [bustoTop[0] + lato * Math.min(T, h / 6) * P.spalle * 0.5 * Math.cos(Q.busto), bustoTop[1] + lato * T * P.spalle * 0.5 * Math.sin(Q.busto) * sp + T * 0.15]
  const anca = (lato: number): Pt => [fianchi[0] + lato * Math.min(T, h / 6) * P.fianchi * 0.35, fianchi[1]]
  const lb = (busto + gambe) * 0.21 * P.braccia, braccio = (lato: number, [b, av]: [number, number]) => { const s0 = spalla(lato), gomito = a(s0, 0.08 * lato + b * lato, lb), mano = a(gomito, 0.08 * lato + (b + av) * lato, lb * 0.95); return [s0, gomito, mano] }
  const gamba = (lato: number, [c, gi]: [number, number]) => { const a0 = anca(lato), gin = a(a0, c, lungG * P.gambe), pie = a(gin, c - gi, lungG * P.gambe); return [a0, gin, pie] }
  const tubo = (pts: Pt[], w0: number, w1: number, col: string) => { g.lineCap = 'round'; g.lineJoin = 'round'
    for (const [lw, cc] of [[w0 + T * 0.12, P.tratto], [w0, col]] as [number, string][]) { g.strokeStyle = cc; for (let i = 0; i < pts.length - 1; i++) { const k = i / Math.max(1, pts.length - 2); g.lineWidth = lw - (w0 - w1) * k; g.beginPath(); g.moveTo(...pts[i]); g.lineTo(...pts[i + 1]); g.stroke() } } }
  const W = Math.min(T, h / 6) * P.spessore * 2
  // dietro: il braccio e la gamba lontani, un po' più scuri
  tubo(gamba(1, Q.gdx), W * 0.75, W * 0.55, P.colore); tubo(braccio(1, Q.dx), W * 0.5, W * 0.38, P.colore)
  // il busto: dalle anche alle spalle, un trapezio morbido
  g.beginPath(); const sa = spalla(-1), sb = spalla(1), aa = anca(-1), ab = anca(1); g.moveTo(...sa); g.quadraticCurveTo(bustoTop[0], bustoTop[1] - T * 0.15, ...sb); g.lineTo(...ab); g.lineTo(...aa); g.closePath(); g.fillStyle = P.colore; g.fill(); g.strokeStyle = P.tratto; g.lineWidth = T * 0.06; g.stroke()
  tubo(gamba(-1, Q.gsx), W * 0.75, W * 0.55, P.colore); tubo([bustoTop, collo], W * 0.35, W * 0.35, P.pelle)
  // la testa: un ovale, i capelli, due occhi
  g.beginPath(); g.ellipse(testa[0], testa[1], T * 0.42 * P.testa, T * 0.52 * P.testa, Q.busto + Q.collo, 0, Math.PI * 2); g.fillStyle = P.pelle; g.fill(); g.lineWidth = T * 0.06; g.stroke()
  g.beginPath(); g.ellipse(testa[0], testa[1] - T * 0.22 * P.testa, T * 0.44 * P.testa, T * 0.3 * P.testa, Q.busto + Q.collo, Math.PI, Math.PI * 2); g.fillStyle = P.capelli; g.fill()
  g.fillStyle = P.tratto; for (const o of [-1, 1]) { g.beginPath(); g.arc(testa[0] + (o * 0.16 + 0.08 * sp) * T * P.testa, testa[1] + 0.02 * T, T * 0.05 * P.testa, 0, Math.PI * 2); g.fill() }
  tubo(braccio(-1, Q.sx), W * 0.5, W * 0.38, P.colore)
  // le mani: un tondo di pelle
  for (const [b] of [braccio(-1, Q.sx).slice(2), braccio(1, Q.dx).slice(2)]) { g.beginPath(); g.arc(b[0], b[1], W * 0.32, 0, Math.PI * 2); g.fillStyle = P.pelle; g.fill(); g.lineWidth = T * 0.05; g.stroke() }
}
/** un fregio: personaggi in fila, ognuno nella sua posa, su una striscia lunga (per avvolgerla attorno a una superficie) */
export function fregio(Ps: Personaggio[], w: number, h: number, r: () => number, sfondo?: string): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d')!; if (sfondo) { g.fillStyle = sfondo; g.fillRect(0, 0, w, h) }
  const n = Ps.length, pose = ['cammina', 'danza', 'allunga', 'cammina', 'danza'] as const
  Ps.forEach((P, i) => disegna(g, P, posa(pose[i % pose.length], r(), r), (i + 0.5) * w / n, h * 0.95, h * 0.85, r() < 0.4))
  return cv
}
