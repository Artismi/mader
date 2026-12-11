/**
 * La mano come corpo: come si muove la punta quando un abitante traccia una linea. Non è stile (quello sta in mani.ts):
 * è il movimento, con leggi misurate sulle persone, e parametri che vengono dai geni, dall'età e dalla stanchezza.
 * Così due abitanti che disegnano la stessa cosa lasciano tratti riconoscibili.
 *
 *  · legge di potenza dei due terzi (Lacquaniti, Terzuolo e Viviani 1983; Viviani e Flash 1995): la velocità tangenziale
 *    scende dove la curva stringe, v = K·κ^(−β), β ≈ 1/3 (ognuno ha il suo β vicino a 1/3);
 *  · minimo jerk (Flash e Hogan 1985): tra due punti di passaggio la traiettoria è il polinomio di quinto grado
 *    x(τ) = x0 + (x1 − x0)(10τ³ − 15τ⁴ + 6τ⁵), liscia, con la velocità a campana;
 *  · legge di Fitts (1954): il tempo per andare a un bersaglio largo W a distanza D è a + b·log2(2D/W);
 *  · rumore che dipende dal segnale (Harris e Wolpert 1998): l'errore cresce con la velocità del comando: chi va
 *    veloce sbaglia di più (il compromesso velocità–precisione);
 *  · tremore fisiologico, 8–12 Hz, piccolo, che cresce con l'età e la stanchezza.
 * Lo spessore segue la pressione, che cala un po' quando si va veloce (ipotesi, da verificare su dati di scrittura).
 * Puro: punti in pixel, tempo in secondi.
 */

export interface ManoMotoria {
  /** esponente della legge di potenza (≈ 1/3) */ beta: number
  /** guadagno di velocità (px/s a curvatura 1) */ K: number
  /** Fitts: a (s) e b (s/bit) */ fa: number; fb: number
  /** tremore: frequenza (Hz) e ampiezza (px) */ trHz: number; trA: number
  /** rumore che dipende dal segnale: deviazione per unità di velocità (px per px/s) */ rumore: number
  /** pressione media (0–1) e spessore di base (px) */ pressione: number; spessore: number
  /** stanchezza (0–1): sale lavorando, scende dormendo */ stanchezza: number
  /** il circuito mano–occhio: quanto dello scarto visto si corregge (0 a occhi chiusi) */ occhio?: number
}
type P = [number, number]
export interface Punto { x: number; y: number; t: number; w: number }

import { statoRegistrato } from '../mind/individuo'
import { manoGeni, SOST } from '../mind/cervello'

function rng(seed: number) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 } }
const gauss = (r: () => number) => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) }

/**
 * La mano di un abitante: dal seme (il suo corpo), da qualche gene di carattere (0–1) e dall'età (0–1).
 * Temperamento → velocità, ordine → precisione, forza → pressione; l'età alza il tremore.
 */
export function manoMotoria(seme: number, geni: Partial<Record<'temperamento' | 'ordine' | 'forza', number>> = {}, eta = 0.4): ManoMotoria {
  const r = rng(seme), g = (k: 'temperamento' | 'ordine' | 'forza') => geni[k] ?? r()
  return {
    beta: 1 / 3 + (r() - 0.5) * 0.08,
    K: 260 * (0.6 + 0.9 * g('temperamento')),
    fa: 0.05 + r() * 0.05, fb: 0.1 + r() * 0.06,
    trHz: 8 + r() * 4, trA: 0.15 + 0.5 * eta ** 2 + r() * 0.15,
    rumore: 0.0006 + 0.0018 * (1 - g('ordine')), // da 0,6 a 2,4 px di scarto a 1000 px/s: pochi per cento del gesto
    pressione: 0.35 + 0.5 * g('forza'), spessore: 1.2 + r() * 2,
    stanchezza: 0,
  }
}
/** lavorare stanca (impulsi spesi), dormire riposa: la stanchezza alza tremore e rumore */
export function stanca(M: ManoMotoria, quanto: number) { M.stanchezza = Math.max(0, Math.min(1, M.stanchezza + quanto)) }

/** Fitts: quanto ci mette ad andare a un bersaglio largo W a distanza D */
export const tempoFitts = (M: ManoMotoria, D: number, W: number) => M.fa + M.fb * Math.log2(Math.max(1, 2 * D / Math.max(0.5, W)))

/** minimo jerk tra punti di passaggio (con i tempi di Fitts, bersagli larghi W): la traiettoria ideale, campionata */
export function minimoJerk(M: ManoMotoria, via: P[], W = 6, dt = 1 / 120): P[] {
  const out: P[] = [via[0]]
  for (let i = 1; i < via.length; i++) {
    const [x0, y0] = via[i - 1], [x1, y1] = via[i], T = tempoFitts(M, Math.hypot(x1 - x0, y1 - y0), W), n = Math.max(2, Math.round(T / dt))
    for (let k = 1; k <= n; k++) { const t = k / n, s = 10 * t ** 3 - 15 * t ** 4 + 6 * t ** 5; out.push([x0 + (x1 - x0) * s, y0 + (y1 - y0) * s]) }
  }
  return out
}

/**
 * Il tratto vero lungo un percorso: ricampionato, con la velocità della legge dei due terzi, il tremore, il rumore che
 * cresce con la velocità, lo spessore dalla pressione. Restituisce punti con tempo e spessore.
 */
export function tratto(M: ManoMotoria, percorso: P[], seme = 1, dt = 1 / 120): Punto[] {
  const r = rng(seme)
  // ricampiona a passo costante (1 px) per misurare la curvatura
  const pts: P[] = [percorso[0]]
  for (let i = 1; i < percorso.length; i++) {
    const [ax, ay] = pts[pts.length - 1], [bx, by] = percorso[i], d = Math.hypot(bx - ax, by - ay)
    for (let s = 1; s <= Math.floor(d); s++) pts.push([ax + (bx - ax) * s / d, ay + (by - ay) * s / d])
  }
  if (pts.length < 3) return pts.map(([x, y], i) => ({ x, y, t: i * dt, w: M.spessore * M.pressione }))
  const fat = 1 + M.stanchezza
  const out: Punto[] = []
  let t = 0, acc = 0, fase = r() * 6.28, rum = 0, tPrima = 0
  // il circuito mano–occhio: la vista vede lo scarto con circa 100 ms di ritardo (il tempo di reazione visivo) e la mano ne
  // corregge una parte (Woodworth 1899; Elliott e altri 2001). Il tremore, troppo veloce, non si corregge: solo la deriva
  const guad = M.occhio ?? 0.6, ritardo = 0.1
  let visto = 0, tVisto = 0, corr = 0, lento = 0, tPrimaL = 0
  const vmax = M.K * 25 // solo per i tratti quasi dritti
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 2)], b = pts[i], c = pts[Math.min(pts.length - 1, i + 2)]
    const k = curvatura(a, b, c)
    const v = Math.min(vmax, M.K * Math.pow(Math.max(k, 1e-3), -M.beta)) / Math.sqrt(fat)
    t += 1 / v // 1 px a velocità v
    acc += 1 / v
    if (acc < dt && i > 0 && i < pts.length - 1) continue
    acc = 0
    // la normale alla traiettoria, per il rumore laterale (il più visibile)
    const nx = -(c[1] - a[1]), ny = c[0] - a[0], nn = Math.hypot(nx, ny) || 1
    // il rumore del comando è filtrato dal braccio: continuo nel tempo (costante di circa 50 ms), non un fruscio
    const al = Math.exp(-(t - tPrima) / 0.05); rum = rum * al + gauss(r) * Math.sqrt(1 - al * al); tPrima = t
    // due rumori: uno veloce (il comando, ~50 ms) e una deriva lenta (~0,5 s: la mano che si sposta dalla linea)
    const al2 = Math.exp(-(t - tPrimaL) / 0.5); lento = lento * al2 + gauss(r) * Math.sqrt(1 - al2 * al2); tPrimaL = t
    const deriva = lento * M.rumore * 900 * fat
    // l'occhio vede la deriva con 100 ms di ritardo e la mano ne toglie una parte; il veloce non fa in tempo a vederlo
    if (t - tVisto >= ritardo) { corr += guad * (visto - corr); visto = deriva; tVisto = t }
    const lat = rum * M.rumore * v * fat * fat + deriva - corr + Math.sin(2 * Math.PI * M.trHz * t + fase) * M.trA * (1 + 2 * M.stanchezza) // la fatica muscolare alza il tremore fisiologico
    const w = M.spessore * Math.max(0.2, M.pressione * (1 - 0.35 * v / vmax) + gauss(r) * 0.03)
    out.push({ x: b[0] + nx / nn * lat, y: b[1] + ny / nn * lat, t, w })
  }
  return out
}
function curvatura(a: P, b: P, c: P) {
  const ab = Math.hypot(b[0] - a[0], b[1] - a[1]), bc = Math.hypot(c[0] - b[0], c[1] - b[1]), ac = Math.hypot(c[0] - a[0], c[1] - a[1])
  const area2 = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]))
  return ab && bc && ac ? 2 * area2 / (ab * bc * ac) : 0
}

/** la firma di un tratto: velocità media, β stimato, energia del tremore, spessore medio e sua variazione */
export function firma(T0: Punto[]): number[] {
  // come si fa coi dati veri: prima si filtra via il tremore (media mobile di 80 ms: taglia sopra circa 6 Hz, come i filtri usati nell analisi del movimento, e toglie i
  // 8–12 Hz del tremore), poi si misurano velocità e curvatura. Senza filtro il rumore sulla curvatura schiaccia β verso zero
  // (l'errore nella variabile indipendente di una regressione)
  const dt0 = T0.length > 1 ? (T0[T0.length - 1].t - T0[0].t) / (T0.length - 1) : 1 / 120, h = Math.max(3, Math.round(0.08 / Math.max(1e-4, dt0)))
  const T = T0.map((p, i) => { const a = T0.slice(Math.max(0, i - h), i + h + 1); return { ...p, x: a.reduce((s, q) => s + q.x, 0) / a.length, y: a.reduce((s, q) => s + q.y, 0) / a.length } })
  const v: number[] = [], k: number[] = []
  for (let i = 2; i < T.length - 2; i++) {
    const d = Math.hypot(T[i + 1].x - T[i - 1].x, T[i + 1].y - T[i - 1].y), dtt = T[i + 1].t - T[i - 1].t
    if (dtt > 0) { v.push(d / dtt); k.push(curvatura([T[i - 2].x, T[i - 2].y], [T[i].x, T[i].y], [T[i + 2].x, T[i + 2].y])) }
  }
  // β: pendenza di log v contro log κ (col segno cambiato), dove la curva c'è
  const xs: number[] = [], ys: number[] = []
  v.forEach((x, i) => { if (k[i] > 0.002 && x > 0) { xs.push(Math.log(k[i])); ys.push(Math.log(x)) } })
  const mx = xs.reduce((a, b) => a + b, 0) / (xs.length || 1), my = ys.reduce((a, b) => a + b, 0) / (ys.length || 1)
  let sxy = 0, sxx = 0; xs.forEach((x, i) => { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) ** 2 })
  const beta = sxx ? -sxy / sxx : 0
  // il tremore: quanto il tratto si scosta dalla sua media su 20 ms (una finestra corta: la forma non c'entra, il tremore sì)
  const h2 = Math.max(1, Math.round(0.01 / Math.max(1e-4, dt0)))
  let jit = 0; for (let i = 0; i < T0.length; i++) { const a = T0.slice(Math.max(0, i - h2), i + h2 + 1), mx = a.reduce((s, q) => s + q.x, 0) / a.length, my = a.reduce((s, q) => s + q.y, 0) / a.length; jit += Math.hypot(T0[i].x - mx, T0[i].y - my) }
  const w = T.map(p => p.w), mw = w.reduce((a, b) => a + b, 0) / w.length
  return [Math.log(v.reduce((a, b) => a + b, 0) / (v.length || 1)), beta, Math.log(jit / T0.length + 1e-6), mw, Math.sqrt(w.reduce((a, b) => a + (b - mw) ** 2, 0) / w.length)]
}

const cache = new Map<string, ManoMotoria>()
/** la mano di un abitante dal suo nome (sempre la stessa); con i geni e l'età del corpo, se ci sono */
export function manoMotoriaDi(id: string, geni?: Partial<Record<'temperamento' | 'ordine' | 'forza', number>>, eta?: number): ManoMotoria {
  // se non li passa nessuno, i geni e l'età vengono dal corpo dell'abitante (registrato dalla vita della città)
  if (!geni) { const c = statoRegistrato(id)?.store.corpo; if (c) { const g = manoGeni(c); geni = { temperamento: g.temperamento, ordine: g.ordine, forza: g.forza }; const i = (SOST as readonly string[]).indexOf('eta'); if (i >= 0) eta = c.s[i] ?? eta } }
  const k = id + (geni ? JSON.stringify(geni) : '') + (eta ?? '')
  let M = cache.get(k); if (M) return M
  let s = 2166136261; for (let i = 0; i < id.length; i++) { s ^= id.charCodeAt(i); s = Math.imul(s, 16777619) }
  M = manoMotoria(s >>> 0, geni, eta); cache.set(k, M); return M
}
