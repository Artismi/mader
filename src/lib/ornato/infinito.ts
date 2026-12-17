/**
 * L'ornamento infinito: dal seme una piastrella sempre nuova, scritta nell'alfabeto della grammatica (centro,
 * corolle ad anelli, angoli, lati, contenitore) con i tratti continui del motore (catene con volute e rami,
 * petali, gocce, archi, stelle, perline). Sei famiglie, ognuna con le sue regole di composizione:
 *   rosone      anelli concentrici: centro, perline, petali a lira o a spatola, volute, intrecci, doppi fili
 *   palmetta    un ventaglio di petali che nasce da un cuore pieno, su una base a doppia voluta
 *   girale      uno stelo che ondeggia da cella a cella e a ogni onda apre un viticcio e i suoi riccioli
 *   candelabra  uno stelo che sale, a ogni nodo due rami a ricciolo; vaso in basso e bocciolo in cima
 *   stella      geometria moresca e bizantina: stelle {n/k} annidate, poligoni, intrecci, riempitivi agli angoli
 *   frusta      volute a colpo di frusta che girano attorno al centro (liberty)
 *   medaglione  un rosone chiuso in una cornice, con le volute negli angoli
 *   arabesco    volute specchiate in due o in quattro, con i petali dove si incontrano
 * `dettaglio` (1–5) dice quanti strati: più anelli, più rami, più riempitivi, più perline.
 * Regola: ogni pezzo nasce da un altro (uno stelo, un anello, il cuore, la cornice) o è un anello chiuso; niente
 * segni sospesi nel vuoto. Ogni voluta ha il raggio dato, così la linea non scappa via.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */

export const FAMIGLIE: [string, string][] = [
  ['', 'A caso, dal seme'], ['rosone', 'Rosone ad anelli'], ['palmetta', 'Palmetta composta'], ['girale', 'Girale (fregio di volute)'],
  ['candelabra', 'Candelabra'], ['stella', 'Stelle geometriche'], ['frusta', 'Volute a colpo di frusta'], ['medaglione', 'Medaglione in cornice'], ['arabesco', 'Arabesco'],
]

type R = () => number
const tra = (r: R, a: number, b: number) => a + (b - a) * r()
const uno = <X>(r: R, xs: X[]): X => xs[Math.floor(r() * xs.length)]
const D1 = { tipo: 'D', n: 1, fase: 90 }

/* ------------------------------------------------------------ i motivi (puntano verso +y dall'origine) */
function lira(r: R, L: number, w = 1): any {
  const a = tra(r, 0.04, 0.1), b = tra(r, 0.08, 0.16)
  return { tratto: 'catena', parametri: { punti: [[0, 0], [L * a, L * 0.33], [L * b, L * 0.7], [L * b * 0.4, L]], tangenti: [[tra(r, 0.1, 0.25), 1]],
    voluta: { R: L * tra(r, 0.07, 0.11), giri: tra(r, 1.1, 1.9), rMin: 0.45, verso: 'destra' }, spessore: Math.max(1.1, L * 0.05 * w), rastremazione: 0.4 }, simmetria: D1 }
}
function spatola(r: R, L: number): any { return { tratto: 'petalo', parametri: { L, W: L * tra(r, 0.16, 0.26), b: 1, curva: tra(r, -0.4, 0.1) } } }
function goccia(r: R, L: number): any { return { tratto: 'goccia', parametri: { r: L * tra(r, 0.24, 0.34), e: tra(r, 0.5, 0.7) } } }
function archetto(r: R, L: number): any { return { tratto: 'arco', parametri: { r: L * tra(r, 0.25, 0.34), e: tra(r, 0.45, 0.6) }, rotazione: -90 } }
/** una voluta a S che sale e si arriccia, a volte con un ramo simile più piccolo */
function volutaS(r: R, L: number, dettaglio: number, specchio = true, verso = 'destra'): any {
  const x1 = L * tra(r, 0.15, 0.4), x2 = L * tra(r, 0.25, 0.55)
  const rami: any[] = []
  if (dettaglio >= 2 && r() < 0.8) rami.push({ da: 1, simile: { scala: tra(r, 0.38, 0.55), angolo: tra(r, 15, 40), specchia: true } })
  if (dettaglio >= 4 && r() < 0.6) rami.push({ da: 2, simile: { scala: tra(r, 0.25, 0.36), angolo: -tra(r, 20, 45) } })
  return { tratto: 'catena', parametri: { punti: [[0, 0], [x1 * 0.5, L * 0.35], [x2, L * 0.65], [x2 * 0.7, L * 0.85]], tangenti: [[tra(r, 0.2, 0.6), 1]],
    voluta: { R: L * tra(r, 0.1, 0.17), giri: tra(r, 1.4, 2.3), rMin: 0.55, verso }, spessore: Math.max(1.3, L * tra(r, 0.045, 0.07)), rastremazione: tra(r, 0.4, 0.6), profondita: 2, rami },
    ...(specchio ? { simmetria: D1 } : {}) }
}
/** la doppia voluta della base: due riccioli che si aprono ai lati */
function base(r: R, L: number): any {
  return { tratto: 'catena', parametri: { punti: [[0, 0], [L * 0.3, -L * 0.28], [L * 0.75, -L * 0.25], [L * 0.85, -L * 0.55]], tangenti: [[1, -tra(r, 0.2, 0.7)]],
    voluta: { R: L * tra(r, 0.14, 0.2), giri: tra(r, 1.7, 2.4), rMin: 0.6, verso: 'destra' }, spessore: Math.max(1.6, L * 0.08), rastremazione: 0.6 }, simmetria: D1 }
}
/**
 * Un ricciolo che nasce in A: parte nella direzione u, piega da un lato (σ = +1 a sinistra, −1 a destra) e si
 * avvolge da quel lato. L'ultimo tratto piega già verso il ricciolo e la voluta ha il raggio dato: la linea non
 * scappa mai via e non ha tratti dritti con un ricciolino in punta.
 */
function ricciolo(r: R, A: number[], u: number[], l: number, s: number, quota = 0.2): any {
  const n = Math.hypot(u[0], u[1]) || 1, ux = u[0] / n, uy = u[1] / n, nx = -uy * s, ny = ux * s
  const P = (a: number, b: number) => [A[0] + ux * l * a + nx * l * b, A[1] + uy * l * a + ny * l * b]
  return { quota, catena: { punti: [P(0.45, 0.06), P(0.82, 0.26)], tangenti: [[ux, uy]],
    voluta: { R: l * tra(r, 0.2, 0.27), giri: tra(r, 1.4, 2), rMin: 0.45, verso: s > 0 ? 'sinistra' : 'destra' } } }
}
const petaloDi = (r: R, tipo: string, L: number, dettaglio: number): any =>
  tipo === 'lira' ? lira(r, L) : tipo === 'spatola' ? spatola(r, L) : tipo === 'goccia' ? goccia(r, L) : tipo === 'arco' ? archetto(r, L) : volutaS(r, L, dettaglio - 1)
const anello = (R: number, tinta = 0): any => ({ n: 1, raggio: 0, tinta, motivo: { tratto: 'cerchio', parametri: { r: R } } })
const perline = (R: number, d: number, tinta = 1): any => ({ n: Math.max(8, Math.round(2 * Math.PI * R / (d * 2.2))), raggio: R, tinta, motivo: { tratto: 'disco', parametri: { d } } })
const intreccio = (R: number, n: number, tinta = 0): any => ({ n, raggio: R, tinta, motivo: { tratto: 'cerchio', parametri: { r: R * Math.sin(Math.PI / n) * 1.3 } } })
const stella = (n: number, k: number, r: number): any => ({ tratto: 'stella', parametri: { n, k, r, fase: 90 } })

/* ------------------------------------------------------------ le famiglie */
function rosone(r: R, d: number): any {
  const L = 240, Rmax = L / 2 * 0.94, n = uno(r, [6, 8, 8, 10, 12, 12, 16])
  const rc = tra(r, 12, 22)
  const centro = uno(r, [
    () => stella(n, n >= 8 ? 3 : 2, rc),
    () => ({ tratto: 'arco', parametri: { r: rc * 0.5, e: 0.55 }, simmetria: { tipo: 'D', n: Math.max(4, n / 2) } }),
    () => ({ tratto: 'disco', parametri: { d: rc * 0.8 } }),
    () => ({ ...volutaS(r, rc * 1.2, 1, false), simmetria: { tipo: 'C', n: Math.max(3, n / 2) } }),
  ])()
  const corolla: any[] = []
  if (r() < 0.6) corolla.push(anello(rc * 1.15, 1))
  const tipi = ['lira', 'spatola', 'goccia', 'arco', 'voluta']
  const quanti = 1 + Math.min(4, Math.round(d * tra(r, 0.6, 1)))
  let R = rc * 1.3, tinta = 0, prima = ''
  for (let a = 0; a < quanti && R < Rmax - 6; a++) {
    const resto = Rmax - R, larga = Math.max(12, Math.min(resto, resto / (quanti - a) * tra(r, 0.8, 1.3)))
    let tipo = uno(r, tipi); if (tipo === prima) tipo = uno(r, tipi); prima = tipo
    const k = Math.max(1, Math.round((2 * Math.PI * (R + larga * 0.3)) / (larga * (tipo === 'goccia' ? 0.75 : 0.5)) / n))
    const cnt = n * k
    corolla.push({ n: cnt, raggio: R, orienta: -90, fase: a % 2 ? 180 / cnt : 0, tinta, motivo: petaloDi(r, tipo, larga * 0.95, d) })
    R += larga
    // tra un anello e l'altro: un filo, un doppio filo, perline o un intreccio
    const sep = uno(r, ['filo', 'doppio', 'perline', d >= 3 ? 'intreccio' : 'filo', 'niente'])
    if (sep === 'filo') { corolla.push(anello(R + 1, 1 - tinta)); R += 4 }
    if (sep === 'doppio') { corolla.push(anello(R + 1, 1 - tinta), anello(R + 5, 1 - tinta)); R += 8 }
    if (sep === 'perline' && d >= 2) { corolla.push(anello(R + 1, 1 - tinta), perline(R + 6, 3.2, 1 - tinta)); R += 11 }
    if (sep === 'intreccio') { corolla.push(intreccio(R + 7, Math.round(n * 2), 1 - tinta)); R += 15 }
    tinta = 1 - tinta
  }
  if (r() < 0.7) corolla.push(anello(Math.min(R + 2, Rmax + 4), 0))
  const c: any = { lato: L, centro, corolla }
  return c
}

function palmetta(r: R, d: number): any {
  const L = 220, n = uno(r, [5, 7, 7, 9, 9, 11, 13]), ap = tra(r, 120, 170), lung = tra(r, 58, 80)
  const tipo = uno(r, ['lira', 'lira', 'spatola', 'voluta'])
  const quanti = tipo === 'spatola' ? n : Math.min(n, 7)
  const prof = Array.from({ length: quanti }, (_, k) => 0.55 + 0.45 * Math.sin(Math.PI * (k + 0.5) / quanti) ** tra(r, 0.6, 1.4))
  // i petali nascono da un piccolo arco sopra la base, non tutti dallo stesso punto (lì farebbero una macchia)
  const corolla: any[] = [{ n: quanti, da: 90 - ap / 2, a: 90 + ap / 2, raggio: 3, orienta: -90, simmetrica: true, centro: [0, -14], tinta: 0, motivo: petaloDi(r, tipo, lung, 1), scala: prof }]
  const c: any = { lato: L, centro: { ...base(r, tra(r, 42, 58)), spostamento: [0, -14], tinta: 1 }, corolla }
  // il cuore: dove petali e base si incontrano, un bottone pieno che li tiene insieme
  c.contenuto = [{ tratto: 'disco', parametri: { d: tra(r, 12, 16) }, spostamento: [0, -14], tinta: 1 }]
  return c
}

function girale(r: R, d: number): any {
  const L = 160, A = tra(r, 14, 22), m = 8
  const punti: number[][] = [], tangenti: any[] = []
  for (let i = 0; i <= m; i++) { const x = -L / 2 + L * i / m; punti.push([x, A * Math.sin(2 * Math.PI * i / m)]); tangenti.push(i === 0 || i === m ? [1, A * 2 * Math.PI / L] : null) }
  const rami: any[] = []
  // il viticcio grande: nasce sulla cresta, corre avanti sopra l'onda e si avvolge nel vuoto accanto (il girale vero)
  const avanti = tra(r, 0.6, 1), alto = tra(r, 0.8, 1.2), giri = tra(r, 1.8, 2.8), Rv = tra(r, 18, 26), lv2 = tra(r, 20, 30)
  const viticcio = (da: number, s: number) => {
    const p = punti[da]
    rami.push({ da, quota: 0.5, catena: { punti: [[p[0] + 22 * avanti, p[1] + s * 22 * alto], [p[0] + 52 * avanti, p[1] + s * 30 * alto]], tangenti: [[0.9, s * 0.8]],
      voluta: { R: Rv, giri, rMin: 0.6, verso: s > 0 ? 'destra' : 'sinistra', ...(d >= 3 && r() < 0.5 ? { occhio: tra(r, 3, 5) } : {}) } } })
    // un ricciolo che torna indietro sopra lo stelo, uno che scende in avanti, uno piccolo dopo la cresta
    if (d >= 2) rami.push({ da: da - 1, ...ricciolo(r, punti[da - 1], [-0.35, s], lv2, s > 0 ? 1 : -1) })
    if (d >= 3) rami.push({ da: da + 1, ...ricciolo(r, punti[da + 1], [0.45, -s], lv2 * 0.85, s > 0 ? 1 : -1, 0.15) })
    if (d >= 4) rami.push({ da: da + 1, ...ricciolo(r, punti[da + 1], [0.2, s], lv2 * 0.55, s > 0 ? 1 : -1, 0.1) })
  }
  viticcio(2, 1); viticcio(6, -1)
  const c: any = { lato: L, centro: { tratto: 'catena', parametri: { punti, tangenti, spessore: tra(r, 3, 4.6), cedeSpessore: false, rami }, tinta: 0 } }
  return c
}

function candelabra(r: R, d: number): any {
  const L = 260, nodi = 3 + Math.min(4, d), y0 = -L * 0.42, y1 = L * 0.36
  const punti: number[][] = [], tangenti: any[] = []
  for (let i = 0; i <= nodi; i++) { punti.push([0, y0 + (y1 - y0) * i / nodi]); tangenti.push([0, 1]) }
  const rami: any[] = []
  for (let i = 1; i < nodi; i++) {
    const p = punti[i], lv = tra(r, 30, 60) * (1 - i / (nodi + 2)), giu = r() < 0.25 ? -1 : 1
    rami.push({ da: i, quota: tra(r, 0.15, 0.3), catena: { punti: [[lv * 0.45, p[1] + giu * lv * 0.2], [lv * 0.9, p[1] + giu * lv * 0.05], [lv, p[1] - giu * lv * 0.35]], tangenti: [[tra(r, 0.4, 0.8), giu]],
      voluta: { R: lv * tra(r, 0.14, 0.22), giri: tra(r, 1.6, 2.5), rMin: 0.7, verso: giu > 0 ? 'destra' : 'sinistra' },
      rami: d >= 3 && r() < 0.7 ? [{ da: 1, quota: 0.3, catena: { punti: [], tangenti: [[0.3, giu]], voluta: { R: tra(r, 4, 8), giri: 1.4, rMin: 0.4, verso: giu > 0 ? 'sinistra' : 'destra' } } }] : [] } })
    if (d >= 2 && r() < 0.6) rami.push({ da: i, quota: 0.12, catena: { punti: [[tra(r, 10, 18), p[1] + tra(r, 12, 22)]], tangenti: [[0.5, 1]], voluta: { R: tra(r, 4, 7), giri: 1.4, rMin: 0.5, verso: 'sinistra' } } })
  }
  const c: any = { lato: L, centro: { tratto: 'catena', parametri: { punti, tangenti, spessore: tra(r, 6, 9), rastremazione: tra(r, 0.35, 0.55), rami }, simmetria: D1, tinta: 0 } }
  const extra: any[] = []
  if (d >= 3 && r() < 0.7) { // un medaglione su un nodo: un piccolo rosone infilato nello stelo
    const y = punti[1 + Math.floor(r() * (nodi - 1))][1], rm = tra(r, 9, 14)
    extra.push(anello(rm, 1), { n: uno(r, [8, 10, 12]), raggio: rm + 1, orienta: -90, centro: [0, y], tinta: 1, motivo: uno(r, [goccia(r, 9), spatola(r, 10), archetto(r, 9)]) })
    extra[extra.length - 2] = { ...anello(rm, 1), centro: [0, y] }
  }
  if (d >= 2) for (let i = 1; i < nodi; i += 2) extra.push({ n: 2, da: 60, a: 120, raggio: 0, orienta: -90, simmetrica: true, centro: [0, punti[i][1]], tinta: 1, motivo: lira(r, tra(r, 12, 20)) })
  // il bocciolo in cima e il vaso in basso
  c.corolla = [{ n: uno(r, [3, 5, 7]), da: 40, a: 140, raggio: 0, orienta: -90, simmetrica: true, centro: [0, y1 - 1], tinta: 1, motivo: lira(r, tra(r, 18, 28)) }]
  c.corolla.push({ n: 1, raggio: 0, tinta: 1, motivo: { ...base(r, tra(r, 34, 46)), spostamento: [0, y0 + 4] } }, ...extra)
  if (d >= 3) c.contenuto = [{ tratto: 'goccia', parametri: { r: tra(r, 5, 8), e: 0.6 }, spostamento: [0, y0 - 2], tinta: 1 }]
  return c
}

function stellare(r: R, d: number): any {
  const L = 140, h = L / 2, n = uno(r, [6, 8, 8, 10, 12, 16]), k = n >= 10 ? uno(r, [3, 4]) : n === 8 ? uno(r, [2, 3]) : 2
  const R0 = h * tra(r, 0.6, 0.85)
  const c: any = { lato: L, centro: { ...stella(n, k, R0), tinta: 0 } }
  const cor: any[] = []
  if (d >= 2) cor.push({ n: 1, raggio: 0, tinta: 1, motivo: { ...stella(n, Math.max(2, k - 1), R0 * tra(r, 0.42, 0.6)), rotazione: 180 / n } })
  if (d >= 3) cor.push({ n, raggio: R0 * tra(r, 0.2, 0.32), orienta: -90, tinta: 0, motivo: uno(r, [goccia(r, R0 * 0.3), archetto(r, R0 * 0.3), spatola(r, R0 * 0.3)]) })
  if (d >= 3 && r() < 0.6) cor.push(anello(Math.min(R0 * 1.06, h * 0.95), 1))
  if (d >= 4) cor.push(perline(R0 * tra(r, 0.7, 0.85), 2.2, 1))
  c.corolla = cor
  c.contenitore = uno(r, [
    { tratto: 'quadrato', parametri: { l: L * 0.98 } },
    { tratto: 'poligono', parametri: { n: 8, r: h / Math.cos(Math.PI / 8), fase: 22.5 } },
    { tratto: 'rombo', parametri: { l: L * 0.98 } },
    { tratto: 'cerchio', parametri: { r: h * 0.98 } },
  ])
  c.contenitore.tinta = 1
  if (d >= 2) c.angoli = uno(r, [
    { ...stella(uno(r, [4, 6, 8]), 2, h * 0.22), versoCentro: false, tinta: 0 },
    { tratto: 'poligono', parametri: { n: 8, r: h * 0.16, fase: 22.5 }, versoCentro: false, tinta: 0 },
    { ...volutaS(r, h * 0.3, 1), tinta: 0 },
    { tratto: 'arco', parametri: { r: h * 0.2, e: 0.5 }, simmetria: { tipo: 'D', n: 2, fase: 45 }, tinta: 0 },
  ])
  if (d >= 4) c.lati = uno(r, [{ ...goccia(r, h * 0.3), tinta: 1 }, { tratto: 'disco', parametri: { d: 4 }, tinta: 1 }, { ...archetto(r, h * 0.3), tinta: 1 }])
  return c
}

function frusta(r: R, d: number): any {
  const L = 240, n = uno(r, [3, 4, 5, 6, 7]), lv = tra(r, 70, 100)
  const v = volutaS(r, lv, d, false, r() < 0.5 ? 'destra' : 'sinistra')
  // le braccia nascono da sotto il bottone centrale: il bottone copre gli attacchi
  const rb = Math.max(7, v.parametri.spessore * 1.9)
  const c: any = { lato: L, centro: { tratto: 'disco', parametri: { d: rb * 2 }, tinta: 1 } }
  c.corolla = [{ n, raggio: rb * 0.45, orienta: -90 + tra(r, -35, 35), tinta: 0, motivo: v }]
  if (d >= 2) c.corolla.push({ n, raggio: rb * 0.55, orienta: -90, fase: 180 / n, tinta: 1, motivo: lira(r, lv * tra(r, 0.35, 0.55)) })
  if (d >= 3) c.corolla.push(anello(rb + 1.5, 0))
  if (d >= 4) c.corolla.push(perline(lv * tra(r, 1.0, 1.15), 2.8, 1))
  return c
}

/** medaglione: un rosone chiuso in una cornice, con le volute che riempiono gli angoli */
function medaglione(r: R, d: number): any {
  const c = rosone(r, Math.max(1, d - 1)), L = c.lato, h = L / 2
  c.corolla = c.corolla.map((co: any) => ({ ...co, raggio: co.raggio * 0.78, scala: (co.scala ?? 1) * 0.78, motivo: co.motivo?.tratto === 'cerchio' ? { ...co.motivo, parametri: { r: co.motivo.parametri.r * 0.78 } } : co.motivo }))
  c.centro = { ...c.centro, scala: (c.centro.scala ?? 1) * 0.78 }
  // la cornice quadrata; dagli angoli nascono le volute verso il centro (attaccate alla cornice, mai sospese)
  c.contenitore = { tratto: 'quadrato', parametri: { l: L * 0.96 }, tinta: 0 }
  if (d >= 2) c.angoli = { ...lira(r, h * tra(r, 0.4, 0.55)), simmetria: { tipo: 'D', n: 1, fase: 45 }, versoCentro: false, rotazione: 135, spostamento: [-L * 0.02, -L * 0.02], tinta: 1 }
  c.angoliDentro = true
  if (d >= 4) c.corolla.push({ ...anello(h * 0.9, 0) })
  return c
}

/** arabesco: volute che si specchiano in quattro, con petali dove si incontrano */
function arabesco(r: R, d: number): any {
  const L = 200, h = L / 2
  const v = volutaS(r, h * tra(r, 0.7, 0.95), d, false, r() < 0.5 ? 'destra' : 'sinistra')
  const c: any = { lato: L, centro: { ...v, simmetria: { tipo: 'D', n: uno(r, [2, 2, 4]), fase: uno(r, [0, 45]) }, rotazione: tra(r, 0, 40), tinta: 0 } }
  // tutto nasce dal centro: le volute, i petali fra una voluta e l'altra, il bottone che copre gli attacchi
  const cor: any[] = []
  const rb = Math.max(5, v.parametri.spessore * 1.6)
  if (d >= 3) cor.push({ n: 4, raggio: rb * 0.5, orienta: -90, fase: 45, tinta: 1, motivo: lira(r, h * 0.42, 0.7) })
  c.corolla = cor
  c.contenuto = [{ tratto: 'disco', parametri: { d: rb * 2 }, tinta: 1 }]
  return c
}

const FAI: Record<string, (r: R, d: number) => any> = { rosone, palmetta, girale, candelabra, stella: stellare, frusta, medaglione, arabesco }

/** la famiglia dice anche come si dispone di solito */
export const DISPOSIZIONE_DI: Record<string, string> = { rosone: 'solo', palmetta: 'solo', girale: 'fregio', candelabra: 'solo', stella: 'griglia', frusta: 'solo', medaglione: 'griglia', arabesco: 'griglia' }

/** la piastrella dell'ornamento infinito: { cella, colonne, righe, gruppo } come le CELLE */
export function ornamentoInfinito(r: R, famiglia: string, dettaglio: number): { r: any; famiglia: string } {
  const f = famiglia && FAI[famiglia] ? famiglia : uno(r, Object.keys(FAI))
  const d = Math.max(1, Math.min(5, Math.round(dettaglio)))
  return { r: { cella: FAI[f](r, d), colonne: 1, righe: 1, gruppo: f === 'stella' ? uno(r, ['p1', 'p1', 'pmm']) : 'p1' }, famiglia: f }
}
