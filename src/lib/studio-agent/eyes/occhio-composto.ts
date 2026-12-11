/**
 * Occhi composti: gli abitanti guardano davvero le immagini, come un insetto, con le regole della biologia
 * (stateyour, research_notes «vita_neuroni_bioelettricita» e «sensi_sistema_nervoso»; FlyWire, Dorkenwald e altri 2024;
 * Lappalainen e altri 2024 per le vie del moto). Nessun modello addestrato: solo il cablaggio e le sue regole.
 *
 *  · retina: due occhi, ognuno ~700 ommatidi su reticolo esagonale; ogni ommatidio media la luce dentro il suo angolo
 *    d'accettazione. Fotorecettori: R1–6 a banda larga (Rh1 ~480 nm), R7 «UV» (Rh3/Rh4: le immagini non hanno UV, si usa
 *    il blu come sostituto dichiarato), R8 blu (Rh5 437 nm) e verde (Rh6 508 nm). Adattamento di Naka–Rushton: la risposta
 *    è I/(I+σ) con σ la luce media, così l'occhio vede contrasti e non valori assoluti;
 *  · lamina: L1 (via ON) e L2 (via OFF), centro meno contorno sui vicini esagonali;
 *  · medulla: opponenza di colore (blu–verde, «uv»–verde), bordi sui tre assi del reticolo (0°, 60°, 120°) e, se c'è il
 *    fotogramma prima, il moto: correlatori di Hassenstein–Reichardt in sei direzioni (T4 per ON, T5 per OFF);
 *  · lobula e piastra del lobulo: rilevatori di «figura piccola» (scura o chiara su contorno opposto, come LC11), di
 *    espansione (looming, LPLC2) e flusso ottico globale (HS/VS: traslazione, rotazione);
 *  · sguardo attivo: la mappa di salienza decide dove guardare dopo (saccade, con inibizione di ritorno) e quanto
 *    avvicinarsi; ogni sguardo dà un codice di 64 neuroni di proiezione visivi per il corpo a fungo (mind/fungo.ts).
 * Costa: ogni impulso consuma energia (si conta, per legare la vista alla fame).
 * Puro: niente DOM. L'immagine è {width, height, data RGBA}.
 */

export interface Immagine { width: number; height: number; data: Uint8ClampedArray | Uint8Array }
export interface Occhio { n: number; u: Float32Array; v: Float32Array; vicini: Int32Array; anello2: Int32Array[]; lato: Int8Array; settore: Int8Array; accettazione: number }
/** quello che resta di uno sguardo */
export interface Sguardo {
  /** dove si è guardato (centro e raggio, in frazioni dell'immagine) */
  x: number; y: number; r: number
  /** i neuroni di proiezione visivi (64): 7 regioni × 8 canali + 8 globali */
  pn: Float32Array
  tratti: Record<string, number>
  /** la colonna più saliente (dove andare dopo), in coordinate dell'immagine */
  meta: { x: number; y: number; s: number }
  /** risposte per colonna, per chi vuole disegnare o studiare la retina */
  colonne: { lum: Float32Array; c: Float32Array; on: Float32Array; off: Float32Array; bg: Float32Array; moto?: Float32Array; sal: Float32Array }
  impulsi: number
}

// ── il reticolo esagonale degli ommatidi ──
/** costruisce i due occhi: ommatidi su reticolo esagonale dentro un disco per occhio, coi vicini */
export function nuovoOcchio(perOcchio = 700): Occhio {
  const pts: [number, number, number][] = []
  // passo tale che nel disco unitario ci stiano circa perOcchio punti (area esagono = √3/2·d²)
  const d = Math.sqrt(Math.PI / (perOcchio * Math.sqrt(3) / 2))
  for (const lato of [-1, 1]) {
    for (let j = -Math.ceil(1 / d) - 1; j <= Math.ceil(1 / d) + 1; j++) for (let i = -Math.ceil(1 / d) - 1; i <= Math.ceil(1 / d) + 1; i++) {
      const x = (i + (j & 1 ? 0.5 : 0)) * d, y = j * d * Math.sqrt(3) / 2
      if (x * x + y * y <= 1) pts.push([x, y, lato])
    }
  }
  const n = pts.length
  // i due dischi coprono il campo da sinistra a destra, con un po' di sovrapposizione (visione binoculare frontale)
  const u = new Float32Array(n), v = new Float32Array(n), lato = new Int8Array(n), settore = new Int8Array(n)
  pts.forEach(([x, y, l], k) => { u[k] = l * 0.45 + x * 0.55; v[k] = y; lato[k] = l })
  for (let k = 0; k < n; k++) { const x = (u[k] - lato[k] * 0.45) / 0.55, y = v[k]; const rr = Math.hypot(x, y); settore[k] = rr < 0.4 ? 0 : 1 + (Math.floor(((Math.atan2(y, x) + Math.PI) / (2 * Math.PI)) * 6) % 6) }
  // vicini: i 6 più vicini nello stesso occhio, ordinati per direzione (0°, 60°, … 300°); -1 se al bordo
  const vicini = new Int32Array(n * 6).fill(-1), anello2: Int32Array[] = []
  const passo = d * 0.55, cella = new Map<string, number[]>()
  const key = (x: number, y: number) => `${Math.round(x / passo)},${Math.round(y / passo)}`
  for (let k = 0; k < n; k++) { const c = key(u[k], v[k]); (cella.get(c) ?? cella.set(c, []).get(c)!).push(k) }
  for (let k = 0; k < n; k++) {
    const cx = Math.round(u[k] / passo), cy = Math.round(v[k] / passo), anello: number[] = []
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) for (const j of cella.get(`${cx + dx},${cy + dy}`) ?? []) {
      if (j === k || lato[j] !== lato[k]) continue
      const ex = u[j] - u[k], ey = v[j] - v[k], dist = Math.hypot(ex, ey) / passo
      if (dist < 1.3) { const dir = ((Math.round(Math.atan2(ey, ex) / (Math.PI / 3)) % 6) + 6) % 6; vicini[k * 6 + dir] = j }
      else if (dist < 2.4) anello.push(j)
    }
    anello2.push(Int32Array.from(anello))
  }
  return { n, u, v, vicini, anello2, lato, settore, accettazione: passo * 0.9 }
}

// ── la luce: immagine integrale per medie veloci dentro l'angolo d'accettazione ──
interface Integrale { w: number; h: number; c: Float64Array[] }
const lin = (x: number) => { const c = x / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
const LIN = Float32Array.from({ length: 256 }, (_, i) => lin(i))
function integrale(img: Immagine): Integrale {
  const { width: w, height: h, data } = img
  const c = [0, 1, 2].map(() => new Float64Array((w + 1) * (h + 1)))
  for (let y = 0; y < h; y++) {
    const s = [0, 0, 0]
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4
      for (let k = 0; k < 3; k++) { s[k] += LIN[data[p + k]]; c[k][(y + 1) * (w + 1) + x + 1] = c[k][y * (w + 1) + x + 1] + s[k] }
    }
  }
  return { w, h, c }
}
function media(I: Integrale, x0: number, y0: number, x1: number, y1: number, out: number[]) {
  const W = I.w + 1
  x0 = Math.max(0, Math.min(I.w - 1, Math.floor(x0))); y0 = Math.max(0, Math.min(I.h - 1, Math.floor(y0)))
  x1 = Math.max(x0 + 1, Math.min(I.w, Math.ceil(x1))); y1 = Math.max(y0 + 1, Math.min(I.h, Math.ceil(y1)))
  const a = (x1 - x0) * (y1 - y0)
  for (let k = 0; k < 3; k++) { const c = I.c[k]; out[k] = (c[y1 * W + x1] - c[y0 * W + x1] - c[y1 * W + x0] + c[y0 * W + x0]) / a }
}

/** i fotorecettori di ogni ommatidio guardando il campo (cx, cy, r) dell'immagine */
function retina(O: Occhio, I: Integrale, cx: number, cy: number, r: number) {
  const n = O.n, R16 = new Float32Array(n), R7 = new Float32Array(n), R8b = new Float32Array(n), R8g = new Float32Array(n)
  const S = Math.min(I.w, I.h), rgb = [0, 0, 0]
  const acc = O.accettazione * r * S
  for (let k = 0; k < n; k++) {
    const x = cx * I.w + O.u[k] * r * S, y = cy * I.h + O.v[k] * r * S
    media(I, x - acc, y - acc, x + acc, y + acc, rgb)
    const [R, G, B] = rgb
    // sensibilità spettrali approssimate dai tre canali (picchi: Rh1 480, Rh5 437, Rh6 508 nm; l'UV non c'è nelle foto)
    R16[k] = 0.2 * R + 0.55 * G + 0.25 * B
    R8g[k] = 0.25 * R + 0.7 * G + 0.05 * B
    R8b[k] = 0.05 * R + 0.25 * G + 0.7 * B
    R7[k] = 0.1 * G + 0.9 * B
  }
  return { R16, R7, R8b, R8g }
}
const nakaRushton = (x: Float32Array) => { let m = 0; for (const v of x) m += v; m = m / x.length + 1e-4; return Float32Array.from(x, v => v / (v + m)) }

// ── uno sguardo ──
export function guardaUnaVolta(O: Occhio, img: Immagine | Integrale, cx = 0.5, cy = 0.5, r = 0.5, prima?: Sguardo): Sguardo {
  const I = 'c' in img ? img : integrale(img)
  const { R16, R7, R8b, R8g } = retina(O, I, cx, cy, r)
  const n = O.n, lum = nakaRushton(R16), uv = nakaRushton(R7), blu = nakaRushton(R8b), verde = nakaRushton(R8g)
  // lamina: centro – contorno (vicini a un passo)
  const on = new Float32Array(n), off = new Float32Array(n), c = new Float32Array(n)
  for (let k = 0; k < n; k++) {
    let s = 0, m = 0; for (let d = 0; d < 6; d++) { const j = O.vicini[k * 6 + d]; if (j >= 0) { s += lum[j]; m++ } }
    for (const j of O.anello2[k]) { s += lum[j] * 0.5; m += 0.5 }
    c[k] = m ? lum[k] - s / m : 0; on[k] = Math.max(0, c[k]); off[k] = Math.max(0, -c[k])
  }
  // medulla: opponenza di colore e bordi sui tre assi
  const bg = new Float32Array(n), ug = new Float32Array(n), ori = [new Float32Array(n), new Float32Array(n), new Float32Array(n)]
  for (let k = 0; k < n; k++) {
    bg[k] = blu[k] - verde[k]; ug[k] = uv[k] - verde[k]
    for (let a = 0; a < 3; a++) { const j1 = O.vicini[k * 6 + a], j2 = O.vicini[k * 6 + a + 3]; if (j1 >= 0 && j2 >= 0) ori[a][k] = Math.abs(lum[j1] - lum[j2]) }
  }
  // moto (T4/T5): correlatore di Hassenstein–Reichardt tra ogni colonna e il vicino in ciascuna direzione
  let moto: Float32Array | undefined, flussoX = 0, flussoY = 0, espansione = 0, rotazione = 0, energiaMoto = 0
  if (prima && prima.colonne.c.length === n) {
    moto = new Float32Array(n * 2)
    // il correlatore lavora sul contrasto (la lamina toglie la luce media: un passa-alto), così bordi chiari e scuri
    // che vanno nella stessa direzione danno lo stesso segno
    const L0 = prima.colonne.c, L1 = c
    for (let k = 0; k < n; k++) {
      let mx = 0, my = 0
      for (let d = 0; d < 6; d++) {
        const j = O.vicini[k * 6 + d]; if (j < 0) continue
        const hr = L0[k] * L1[j] - L1[k] * L0[j] // positivo: qualcosa va da k verso j
        const a = d * Math.PI / 3; mx += hr * Math.cos(a); my += hr * Math.sin(a)
      }
      moto[2 * k] = mx; moto[2 * k + 1] = my
      flussoX += mx; flussoY += my
      // espansione e rotazione rispetto al centro dello sguardo (piastra del lobulo, LPLC2)
      const ox = O.u[k], oy = O.v[k], rr = Math.hypot(ox, oy) || 1 // dal centro del campo, dove guardano tutti e due gli occhi
      espansione += (mx * ox + my * oy) / rr; rotazione += (mx * -oy + my * ox) / rr
      energiaMoto += Math.hypot(mx, my)
    }
    flussoX /= n; flussoY /= n; espansione /= n; rotazione /= n; energiaMoto /= n
  }
  // lobula: figure piccole (centro scuro/chiaro con contorno opposto) e salienza
  const sal = new Float32Array(n); let figure = 0, figureScure = 0
  for (let k = 0; k < n; k++) {
    let s2 = 0; for (const j of O.anello2[k]) s2 += c[j]; s2 /= O.anello2[k].length || 1
    const fig = Math.max(0, Math.abs(c[k]) - Math.abs(s2)) * (Math.sign(c[k]) !== Math.sign(s2) ? 1.5 : 0.5)
    if (fig > 0.12) { figure++; if (c[k] < 0) figureScure++ }
    sal[k] = Math.abs(c[k]) + fig + 0.5 * Math.abs(bg[k]) + (moto ? 2 * Math.hypot(moto[2 * k], moto[2 * k + 1]) : 0)
  }
  let best = 0; for (let k = 1; k < n; k++) if (sal[k] > sal[best]) best = k
  const S = Math.min(I.w, I.h)
  const meta = { x: cx + O.u[best] * r * S / I.w, y: cy + O.v[best] * r * S / I.h, s: sal[best] }
  // neuroni di proiezione: 7 regioni (centro + 6 settori, sommando i due occhi) × 8 canali, più 8 globali
  const pn = new Float32Array(64), cnt = new Float32Array(7)
  for (let k = 0; k < n; k++) {
    const s = O.settore[k], b = s * 8; cnt[s]++
    pn[b] += lum[k]; pn[b + 1] += on[k] * 4; pn[b + 2] += off[k] * 4; pn[b + 3] += bg[k] * 2 + 0.5; pn[b + 4] += ug[k] * 2 + 0.5
    pn[b + 5] += ori[0][k] * 4; pn[b + 6] += ori[1][k] * 4; pn[b + 7] += ori[2][k] * 4
  }
  for (let s = 0; s < 7; s++) for (let q = 0; q < 8; q++) pn[s * 8 + q] /= cnt[s] || 1
  let lumMed = 0, contr = 0, alto = 0, basso = 0, sx = 0, dx = 0, bgM = 0, ugM = 0, bordi = 0
  for (let k = 0; k < n; k++) {
    lumMed += R16[k]; contr += Math.abs(c[k]); bgM += bg[k]; ugM += ug[k]; bordi += ori[0][k] + ori[1][k] + ori[2][k]
    if (O.v[k] < -0.3) alto += lum[k]; else if (O.v[k] > 0.3) basso += lum[k]
    if (O.lato[k] < 0) sx += lum[k]; else dx += lum[k]
  }
  const t: Record<string, number> = {
    'vista:luce': Math.sqrt(lumMed / n), 'vista:contrasto': contr / n * 4, 'vista:bordi': bordi / n * 3,
    'vista:blu-verde': bgM / n, 'vista:uv-verde': ugM / n, 'vista:cielo-sopra': (alto - basso) / n * 3, 'vista:destra-sinistra': (dx - sx) / n * 2,
    'vista:figure': figure / n * 10, 'vista:figure-scure': figure ? figureScure / figure : 0,
    'vista:verticali': media3(ori[1], ori[2]) / (media1(ori[0]) + 1e-6), 'vista:salienza': meta.s,
  }
  if (moto) Object.assign(t, { 'vista:moto': energiaMoto * 20, 'vista:flusso-x': flussoX * 50, 'vista:flusso-y': flussoY * 50, 'vista:avvicina': espansione * 50, 'vista:gira': rotazione * 50 })
  pn[56] = t['vista:luce']; pn[57] = t['vista:contrasto']; pn[58] = t['vista:figure']; pn[59] = t['vista:cielo-sopra'] * 0.5 + 0.5
  pn[60] = Math.min(1, t['vista:moto'] ?? 0); pn[61] = Math.tanh(t['vista:avvicina'] ?? 0) * 0.5 + 0.5; pn[62] = t['vista:bordi']; pn[63] = t['vista:blu-verde'] + 0.5
  // costo: un impulso per colonna attiva in ogni stadio (fotorecettori sempre, poi solo quelle che rispondono)
  let impulsi = n * 4; for (let k = 0; k < n; k++) impulsi += (on[k] > 0.02 ? 1 : 0) + (off[k] > 0.02 ? 1 : 0) + (sal[k] > 0.2 ? 1 : 0)
  return { x: cx, y: cy, r, pn, tratti: t, meta, colonne: { lum, c, on, off, bg, moto, sal }, impulsi }
}
const media1 = (a: Float32Array) => { let s = 0; for (const v of a) s += v; return s / a.length }
const media3 = (a: Float32Array, b: Float32Array) => (media1(a) + media1(b)) / 2

/**
 * Guardare davvero: prima tutta l'immagine, poi saccadi verso quello che salta all'occhio, avvicinandosi.
 * Restituisce gli sguardi, i tratti medi (per cervello.percepisci) e il percorso dello sguardo.
 * Con `prima` (l'immagine un istante prima) l'occhio vede anche il moto.
 */
export function guarda(O: Occhio, img: Immagine, o: { passi?: number; prima?: Immagine; avvicina?: number } = {}): { sguardi: Sguardo[]; tratti: Record<string, number>; percorso: [number, number, number][]; impulsi: number } {
  const I = integrale(img), P = o.prima ? integrale(o.prima) : null
  const passi = o.passi ?? 4, zoom = o.avvicina ?? 0.45
  const sguardi: Sguardo[] = [], visti: [number, number, number][] = []
  let cx = 0.5, cy = 0.5, r = 0.5 * Math.max(img.width, img.height) / Math.min(img.width, img.height)
  for (let p = 0; p < passi; p++) {
    const g0 = P ? guardaUnaVolta(O, P, cx, cy, r) : undefined
    const g = guardaUnaVolta(O, I, cx, cy, r, g0)
    sguardi.push(g); visti.push([cx, cy, r])
    // prossima fissazione: la colonna più saliente lontana da quelle già guardate (inibizione di ritorno)
    let bx = g.meta.x, by = g.meta.y, bs = -1
    const S = Math.min(img.width, img.height)
    for (let k = 0; k < O.n; k += 1) {
      const x = cx + O.u[k] * r * S / img.width, y = cy + O.v[k] * r * S / img.height
      if (x < 0.05 || y < 0.05 || x > 0.95 || y > 0.95) continue
      const ritorno = visti.reduce((m, [vx, vy, vr]) => Math.min(m, Math.hypot(x - vx, y - vy) / Math.max(0.05, vr * 0.5)), 9)
      const s = g.colonne.sal[k] * Math.min(1, ritorno)
      if (s > bs) { bs = s; bx = x; by = y }
    }
    cx = bx; cy = by; r = Math.max(0.06, r * zoom)
  }
  const tratti: Record<string, number> = {}
  for (const g of sguardi) for (const [k, v] of Object.entries(g.tratti)) tratti[k] = (tratti[k] ?? 0) + v / sguardi.length
  // dove sta la cosa: il primo punto saliente dello sguardo intero
  tratti['vista:dove-x'] = sguardi[0].meta.x; tratti['vista:dove-y'] = sguardi[0].meta.y
  return { sguardi, tratti, percorso: visti, impulsi: sguardi.reduce((s, g) => s + g.impulsi, 0) }
}

let occhioComune: Occhio | null = null
/**
 * Il codice visivo (64 neuroni di proiezione) di un'immagine già ridotta a raster (eyes/measure.ts: rgb 0..1):
 * quello che resta, per gli altri, di una tavola vista una volta. Arrotondato, per stare nello stato della città.
 */
export function occhioDiRaster(R: { w: number; h: number; rgb: Float32Array }, passi = 2): number[] {
  occhioComune ??= nuovoOcchio(500)
  const data = new Uint8ClampedArray(R.w * R.h * 4)
  for (let i = 0; i < R.w * R.h; i++) { data[i * 4] = R.rgb[i * 3] * 255; data[i * 4 + 1] = R.rgb[i * 3 + 1] * 255; data[i * 4 + 2] = R.rgb[i * 3 + 2] * 255; data[i * 4 + 3] = 255 }
  const g = guarda(occhioComune, { width: R.w, height: R.h, data }, { passi })
  return Array.from(g.sguardi[0].pn, x => Math.round(x * 100) / 100)
}
