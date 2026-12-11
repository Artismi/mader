/**
 * La musica in potenza. Non si sceglie un genere e non si scrive una canzone: si LEGGE un indirizzo. Ogni indirizzo ha la
 * sua canzone e la sua figura, sempre le stesse; tutte le canzoni possibili ci sono già, come i luoghi di stateyour.
 *
 * Un indirizzo dà un solo oggetto: uno SPETTRO, cioè alcune voci, ognuna un modo (m, n) di una lastra quadrata, con il suo
 * numero q = m² + n² e un'ampiezza. Lo stesso spettro si sente e si vede a velocità diverse (l'unità del tempo musicale:
 * Cowell 1930, «New Musical Resources», parte II: un poliritmo 3:2 è una quinta rallentata; Stockhausen 1957,
 * «...wie die Zeit vergeht...») [a memoria]:
 *  - la FIGURA: la lastra scossa alle frequenze q·c (c = unità della lastra, f_mn = c·(m²+n²): Leissa 1969 per la lastra
 *    appoggiata) vibra proprio nei modi (m, n): figura e numeri sono la stessa cosa;
 *  - il RITMO: le stesse frequenze rallentate di molte ottave: la voce batte q colpi per ciclo (un poliritmo), e di quei
 *    q posti ne suona k distribuiti al meglio (ritmi euclidei, Toussaint 2005);
 *  - l'ALTEZZA: le stesse frequenze accelerate fino all'udibile, F0 = 2^k / ciclo: l'armonia è il ritmo sentito veloce;
 *  - la FORMA: le stesse voci, lentissime: ogni voce entra ed esce con m respiri per giro di forma.
 * E viceversa: da un ritmo si ritrovano i q (la griglia più rada che contiene i colpi), da una figura si ritrovano i modi
 * (la lastra appoggiata ha per modi i seni: la trasformata in seni del campo dà i coefficienti), e dall'uno si ha l'altra.
 *
 * Che cosa è libero (dichiarato): quante voci (1–6), m e n fino a 8, e i campi percettivi entro cui si pesca dall'indirizzo:
 * il ritmo fra 0,5 e 2 colpi al secondo per la voce più lenta (la finestra del ritmo percepito è circa 0,1–2 s fra i colpi:
 * London 2004, «Hearing in Time») [a memoria]; l'altezza della voce più grave sopra 55 Hz.
 */
import { frequenzaModo, vibrazione, type Lastra, type Picco } from './figura'

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
const rngDa = (seed: number) => { let s = seed || 1; return () => { s = Math.imul(s ^ (s >>> 15), 2246822519) ^ Math.imul(s ^ (s >>> 13), 3266489917); s ^= s >>> 16; return (s >>> 0) / 4294967296 } }
/** una serie di numeri casuali con un nome, per indirizzo (come `serie(indirizzo, nome)` di stateyour) */
export const serie = (indirizzo: string, nome: string) => rngDa(hash(indirizzo + '|' + nome))

export type Voce = { m: number; n: number; q: number; a: number; k: number; giro: number; fase: number }
export type Spettro = { indirizzo: string; voci: Voce[]; ciclo: number; F0: number; ottave: number; forma: number }

/** euclideo: k colpi su q posti, distribuiti al meglio (Bjorklund; Toussaint 2005), ruotati di `giro` */
export function euclideo(k: number, q: number, giro = 0): boolean[] {
  const o = Array.from({ length: q }, (_, i) => Math.floor((i * k) / q) !== Math.floor(((i - 1) * k) / q) || (i === 0 && k > 0))
  return o.map((_, i) => o[(i + giro) % q])
}

/** leggere l'indirizzo: lo spettro che c'è lì */
export function leggi(indirizzo: string): Spettro {
  const r = serie(indirizzo, 'voci'), nv = 1 + Math.floor(r() * 6), voci: Voce[] = [], visti = new Set<number>()
  for (let i = 0; i < nv * 4 && voci.length < nv; i++) { const m = 1 + Math.floor(r() * 8), n = 1 + Math.floor(r() * 8), q = m * m + n * n; if (visti.has(q)) continue; visti.add(q)
    voci.push({ m, n, q, a: 0.25 + 0.75 * r(), k: 1 + Math.floor(r() * q), giro: Math.floor(r() * q), fase: r() * 2 * Math.PI }) }
  voci.sort((x, y) => x.q - y.q)
  const rt = serie(indirizzo, 'tempo'), lento = 0.5 * Math.pow(4, rt()), ciclo = voci[0].q / lento
  const ottave = Math.ceil(Math.log2(55 * ciclo / voci[0].q)), F0 = Math.pow(2, ottave) / ciclo, forma = ciclo * Math.pow(2, 2 + Math.floor(rt() * 3))
  return { indirizzo, voci, ciclo, F0, ottave, forma }
}

// ── la figura ────────────────────────────────────────────────────────────────────────────────────────────────────
/** l'unità della lastra: f_mn = c·(m²+n²) */
export const unitaLastra = (P: Lastra) => frequenzaModo(P, 1, 1) / 2
/** quanto suona ogni voce all'istante t (la forma: m respiri per giro di forma) */
export const inviluppo = (S: Spettro, v: Voce, t: number) => v.a * (0.5 + 0.5 * Math.cos(2 * Math.PI * v.m * t / S.forma + v.fase))
/** le frequenze con cui lo spettro scuote la lastra all'istante t */
export const scossa = (S: Spettro, P: Lastra, t = 0): Picco[] => S.voci.map(v => ({ f: v.q * unitaLastra(P), a: inviluppo(S, v, t) }))
/** la figura all'istante t: l'intensità della vibrazione sulla lastra (dove è bassa si ferma la sabbia) */
export const figura = (S: Spettro, P: Lastra, N: number, t = 0) => vibrazione(P, scossa(S, P, t), N)
/** lo spostamento della lastra, una frequenza per volta, come somma di modi (per la lettura inversa) */
export function spostamento(P: Lastra, f: number, N: number, M = 12): Float64Array {
  const w = new Float64Array(N * N), [ex, ey] = P.eccitazione, c = unitaLastra(P), zeta = P.materiale.perdita / 2
  for (let m = 1; m <= M; m++) for (let n = 1; n <= M; n++) { const f0 = c * (m * m + n * n), r = f / f0, h = 1 / Math.sqrt((1 - r * r) ** 2 + (2 * zeta * r) ** 2) / (f0 * f0)
    const q = Math.sin(m * Math.PI * ex) * Math.sin(n * Math.PI * ey) * h; if (Math.abs(q) < 1e-18) continue
    for (let y = 0; y < N; y++) { const sy = q * Math.sin(n * Math.PI * (y + 0.5) / N); for (let x = 0; x < N; x++) w[y * N + x] += sy * Math.sin(m * Math.PI * (x + 0.5) / N) } }
  return w
}
/** leggere una figura: la trasformata in seni del campo dà il peso di ogni modo; si tengono i modi forti e il loro q */
export function leggiFigura(w: Float64Array, N: number, M = 12, soglia = 0.1): { m: number; n: number; q: number; peso: number }[] {
  const out: { m: number; n: number; q: number; peso: number }[] = []
  for (let m = 1; m <= M; m++) for (let n = 1; n <= M; n++) { let s = 0
    for (let y = 0; y < N; y++) { const sy = Math.sin(n * Math.PI * (y + 0.5) / N); for (let x = 0; x < N; x++) s += w[y * N + x] * sy * Math.sin(m * Math.PI * (x + 0.5) / N) }
    out.push({ m, n, q: m * m + n * n, peso: Math.abs(s) * 4 / (N * N) }) }
  const mx = Math.max(...out.map(o => o.peso)); return out.filter(o => o.peso >= mx * soglia).sort((a, b) => b.peso - a.peso)
}

// ── il ritmo ──────────────────────────────────────────────────────────────────────────────────────────────────────
export type Colpo = { t: number; voce: number; vel: number }
/** i colpi dello spettro fra 0 e `secondi`: ogni voce batte sulla sua griglia di q posti per ciclo */
export function ritmo(S: Spettro, secondi: number): Colpo[] {
  const out: Colpo[] = []
  S.voci.forEach((v, i) => { const pat = euclideo(v.k, v.q, v.giro), passo = S.ciclo / v.q
    for (let j = 0; j * passo < secondi; j++) if (pat[j % v.q]) out.push({ t: j * passo, voce: i, vel: inviluppo(S, v, j * passo) }) })
  return out.sort((a, b) => a.t - b.t || a.voce - b.voce)
}
/** leggere un ritmo: per ogni voce la griglia più rada (il q più piccolo) su cui cadono tutti i suoi colpi */
export function leggiRitmo(colpi: Colpo[], ciclo: number, qMax = 128): Map<number, number> {
  const per = new Map<number, number[]>(); for (const c of colpi) (per.get(c.voce) ?? per.set(c.voce, []).get(c.voce)!).push(c.t)
  const out = new Map<number, number>()
  for (const [v, ts] of per) for (let q = 1; q <= qMax; q++) { const p = ciclo / q; if (ts.every(t => Math.abs(t / p - Math.round(t / p)) < 1e-6)) { out.set(v, q); break } }
  return out // se i colpi stanno tutti su una griglia più rada di q, si legge quella: è il ritmo che si sente davvero
}

// ── il suono ──────────────────────────────────────────────────────────────────────────────────────────────────────
export type Brano = { L: Float32Array; R: Float32Array; sr: number; descrizione: string[] }
/** suonare lo spettro: ogni colpo è una nota della sua voce, all'altezza q·F0, con il timbro fatto delle altre voci
 *  (parziali q_j/q_i: il suono è fatto degli stessi rapporti del ritmo) e lungo quanto il suo passo */
export function suona(S: Spettro, secondi: number, sr = 44100): Brano {
  const n = Math.ceil((secondi + 2) * sr), L = new Float32Array(n), R = new Float32Array(n), qs = S.voci.map(v => v.q)
  for (const c of ritmo(S, secondi)) { const v = S.voci[c.voce], f = v.q * S.F0, dur = Math.min(4, S.ciclo / v.q * Math.max(1, v.q / v.k)), i0 = Math.round(c.t * sr)
    const parz = qs.map(q => q / v.q).filter(x => x * f < sr / 2.5), pan = (c.voce / Math.max(1, S.voci.length - 1)) * 1.2 - 0.6
    const len = Math.min(n - i0, Math.round(dur * sr))
    for (let i = 0; i < len; i++) { const s = i / sr; let x = 0
      for (const p of parz) x += Math.sin(2 * Math.PI * f * p * s) / Math.max(1, p) * Math.exp(-s * p / dur * 3)
      const e = c.vel * Math.min(1, s / 0.004) * Math.exp(-s / dur * 3) / Math.sqrt(parz.length); L[i0 + i] += x * e * (1 - pan) * 0.5; R[i0 + i] += x * e * (1 + pan) * 0.5 } }
  let mx = 1e-9; for (let i = 0; i < n; i++) mx = Math.max(mx, Math.abs(L[i]), Math.abs(R[i]))
  for (let i = 0; i < n; i++) { L[i] = Math.tanh(L[i] / mx * 1.2) * 0.85; R[i] = Math.tanh(R[i] / mx * 1.2) * 0.85 }
  const descr = [`indirizzo «${S.indirizzo}»: ${S.voci.length} voci, q = ${qs.join(', ')} (modi ${S.voci.map(v => `${v.m},${v.n}`).join(' · ')})`,
    `ciclo ${S.ciclo.toFixed(2)} s; altezza = ritmo accelerato di ${S.ottave} ottave (F0 ${S.F0.toFixed(1)} Hz); forma di ${S.forma.toFixed(0)} s`]
  return { L, R, sr, descrizione: descr }
}
