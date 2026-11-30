/**
 * La palestra: Copibolo migliora da solo il modo in cui lavora, non solo le singole opere.
 *
 * Ogni parte del lavoro ha le sue MANOPOLE: i numeri che prima erano scritti nel codice (quanto osa lo studio, quanto è
 * grande la popolazione dell'officina, quante generazioni per il montaggio di un reel, dove guarda il fotografo del
 * cosmo, quanto pesa ogni voce dell'occhio…). La palestra prova a muoverle e tiene solo quello che migliora davvero:
 *  - BANCO: una prova a parità di condizioni (stessi semi, stesso compito), subito, prima e dopo. Per le cose che costano
 *    poco: l'officina (il generatore di generatori).
 *  - CAMPO: una prova sul lavoro vero. Per qualche giro le stesse manopole si usano un po' come prima e un po' cambiate,
 *    e si confrontano gli esiti veri (lo sguardo sulle tavole finite, quanto un gesto di uno strumento ha migliorato la
 *    tavola, quanto bene è riuscito il montaggio). Si decide solo quando la differenza supera il rumore.
 *  - OCCHIO: lo sguardo stesso si tara sulle risposte vere del pubblico (il voto dei post pubblicati): si cercano i pesi
 *    delle sue voci che ordinano meglio le tavole come le hanno ordinate le persone, e si tengono solo se ordinano
 *    meglio anche le tavole tenute da parte (niente imparare a memoria). Con pochi dati non si muove.
 * Tutto quello che cambia resta scritto nella storia della palestra, con il prima e il dopo.
 */
import type { AgentState } from '../core/types'
import type { Rnd } from '../core/rng'

/** le manopole: [minimo, massimo, com'era nel codice]; il nome dice a quale parte appartengono (prima del punto) */
export const MANOPOLE: Record<string, [number, number, number]> = {
  // lo studio (come lavora una tavola)
  'studio.temperatura': [0.4, 2.2, 1],      // quanto osa tenere un gesto che peggiora un poco
  'studio.tolleranza': [0.01, 0.12, 0.04],  // la scala dell'osare
  'studio.passi': [0.7, 1.6, 1],            // quanti gesti prova per tavola (moltiplica)
  'studio.basta': [0.6, 0.9, 0.75],         // a che punto la tavola si assesta
  // l'officina: il generatore di generatori
  'officina.popolazione': [6, 24, 10],
  'officina.generazioni': [2, 10, 4],
  'officina.elite': [2, 8, 4],
  'officina.incrocio': [0.1, 0.8, 0.4],
  // il montaggio dei reel
  'reel.popolazione': [16, 60, 30],
  'reel.generazioni': [10, 60, 30],
  'reel.elite': [4, 16, 8],
  'reel.memoria': [0, 0.7, 0.3],            // quanto riparte dai montaggi che hanno funzionato
  // il fotografo del cosmo
  'fotocosmo.intero': [0.05, 0.6, 0.3],     // quante volte il pianeta intero invece del dettaglio
  'fotocosmo.sistema': [0, 0.35, 0.15],     // quante volte la scala del sistema
  'fotocosmo.lato': [0.12, 0.5, 0.25],      // il dettaglio più piccolo (frazione della mappa)
  'fotocosmo.ampiezza': [0.1, 0.6, 0.35],   // quanto può crescere il dettaglio
  'fotocosmo.cerca': [4, 30, 12],           // quanti posti prova per trovare il dettaglio più ricco
  'fotocosmo.luce': [0.05, 0.45, 0.2],      // la luce diffusa sul disco del pianeta
  // l'occhio (i pesi delle voci dello sguardo)
  'occhio.intenzione': [0.05, 0.5, 0.25],
  'occhio.criteri': [0, 0.35, 0.12],
  'occhio.wundt': [0, 0.35, 0.14],
  'occhio.progresso': [0, 0.35, 0.12],
  'occhio.struttura': [0.1, 0.6, 0.37],
}

interface Prova { parte: string; chiavi: string[]; nuovo: Record<string, number>; prima?: Record<string, number>; base: number[]; cand: number[]; nato: number; turno: number }
interface Voce { quando: string; giorno: number; parte: string; modo: 'banco' | 'campo' | 'occhio'; cosa: string; prima: number; dopo: number; tenuto: boolean }
export interface Palestra { m: Record<string, number>; prove: Record<string, Prova>; storia: Voce[]; turno: number; usi: Record<string, number> }

export const palestraDi = (st: AgentState): Palestra => {
  const S = st as AgentState & { palestra?: Palestra }
  const P = (S.palestra ??= { m: {}, prove: {}, storia: [], turno: 0, usi: {} })
  P.usi ??= {}
  return P
}
const parteDi = (k: string) => k.split('.')[0]

/** lo stato in lavoro: gli strumenti che non lo ricevono (il fotografo del cosmo) leggono le manopole da qui */
let attivo: AgentState | null = null
export const attiva = (st: AgentState) => { attivo = st }
export const Mg = (k: string) => (attivo ? M(attivo, k) : MANOPOLE[k]?.[2] ?? NaN)

/** il valore di una manopola, per questo uso: se c'è una prova sul campo per la sua parte, un uso su due prende il valore nuovo */
export function M(st: AgentState, k: string): number {
  const L = MANOPOLE[k]; if (!L) return NaN
  const P = palestraDi(st), pr = P.prove[parteDi(k)]
  if (pr && pr.nuovo[k] !== undefined && (P.usi[pr.parte] ?? 0) % 2 === 1) return pr.nuovo[k]
  return P.m[k] ?? L[2]
}

/** l'esito di un uso di una parte (più alto è meglio): va nel lato della prova a cui apparteneva quell'uso */
export function segna(st: AgentState, parte: string, voto: number) {
  if (!isFinite(voto)) return
  const P = palestraDi(st), pr = P.prove[parte], i = P.usi[parte] ?? 0
  P.usi[parte] = i + 1
  if (!pr) return
  ;(i % 2 === 1 ? pr.cand : pr.base).push(voto)
}

const media = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length)
const varianza = (a: number[]) => { const m = media(a); return a.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, a.length - 1) }

/** una mossa: una o due manopole della stessa parte, spostate di un passo (più piccolo quando la parte è già stata allenata) */
function mossa(P: Palestra, parte: string, r: Rnd): Record<string, number> {
  const ks = Object.keys(MANOPOLE).filter(k => parteDi(k) === parte), n = r() < 0.6 ? 1 : 2, out: Record<string, number> = {}
  const gia = P.storia.filter(v => v.parte === parte).length, passo = 0.3 / Math.sqrt(1 + gia / 3)
  for (const k of ks.sort(() => r() - 0.5).slice(0, n)) {
    const [a, b, d] = MANOPOLE[k], v = P.m[k] ?? d, intero = Number.isInteger(d) && b - a >= 4
    let x = v + (r() < 0.5 ? -1 : 1) * (b - a) * passo * (0.4 + r() * 0.6)
    x = Math.max(a, Math.min(b, x)); out[k] = intero ? Math.round(x) : +x.toFixed(4)
    if (out[k] === v) delete out[k]
  }
  return out
}

const PARTI_CAMPO: Record<string, number> = { studio: 10, reel: 4, fotocosmo: 8 } // quanti usi per lato prima di decidere
const TIMEOUT_CAMPO = 40 // turni: una prova che non raccoglie abbastanza usi si chiude senza cambiare niente

/** ogni giro: chiude le prove sul campo mature e ne apre di nuove; fa una prova al banco; ritara l'occhio quando può */
export async function allena(st: AgentState, r: Rnd, banco: Record<string, (val: (k: string) => number, seme: number) => number | Promise<number>>, pubblico: { parts: Record<string, number>; voto: number }[]): Promise<string[]> {
  const P = palestraDi(st), note: string[] = [], ora = new Date().toISOString()
  P.turno++
  // 1. le prove sul campo: si decide quando ci sono abbastanza usi da tutti e due i lati
  for (const [parte, pr] of Object.entries(P.prove)) {
    const serve = PARTI_CAMPO[parte] ?? 6
    if (pr.base.length >= serve && pr.cand.length >= serve) {
      const mb = media(pr.base), mc = media(pr.cand), se = Math.sqrt(varianza(pr.base) / pr.base.length + varianza(pr.cand) / pr.cand.length), tieni = mc - mb > 1.5 * se && mc > mb
      if (tieni) Object.assign(P.m, pr.nuovo)
      const cosa = Object.entries(pr.nuovo).map(([k, v]) => `${k} ${fmt(prima(P, pr, k))} → ${fmt(v)}`).join(', ')
      P.storia.push({ quando: ora, giorno: st.day, parte, modo: 'campo', cosa, prima: +mb.toFixed(4), dopo: +mc.toFixed(4), tenuto: tieni })
      note.push(`${parte}: ${tieni ? 'tengo' : 'lascio'} ${cosa} (${mb.toFixed(3)} → ${mc.toFixed(3)} su ${pr.base.length}+${pr.cand.length} usi)`)
      delete P.prove[parte]
    } else if (P.turno - pr.turno > TIMEOUT_CAMPO) delete P.prove[parte]
  }
  for (const parte of Object.keys(PARTI_CAMPO)) if (!P.prove[parte] && r() < 0.5) {
    const nuovo = mossa(P, parte, r); if (Object.keys(nuovo).length) P.prove[parte] = { parte, chiavi: Object.keys(nuovo), nuovo, base: [], cand: [], nato: st.day, turno: P.turno, prima: Object.fromEntries(Object.keys(nuovo).map(k => [k, P.m[k] ?? MANOPOLE[k][2]])) }
  }
  // 2. il banco: stessi semi, prima e dopo
  for (const [parte, fn] of Object.entries(banco)) {
    const nuovo = mossa(P, parte, r); if (!Object.keys(nuovo).length) continue
    const semi = [1, 2, 3, 4, 5].map(i => Math.floor(r() * 1e9) + i), vb: number[] = [], vc: number[] = []
    try {
      for (const s of semi) { vb.push(await fn(k => P.m[k] ?? MANOPOLE[k][2], s)); vc.push(await fn(k => nuovo[k] ?? P.m[k] ?? MANOPOLE[k][2], s)) }
    } catch { continue }
    const d = vc.map((x, i) => x - vb[i]), md = media(d), se = Math.sqrt(varianza(d) / d.length), tieni = md > 0 && md > 1.5 * se
    const cosa = Object.entries(nuovo).map(([k, v]) => `${k} ${fmt(P.m[k] ?? MANOPOLE[k][2])} → ${fmt(v)}`).join(', ')
    if (tieni) Object.assign(P.m, nuovo)
    P.storia.push({ quando: ora, giorno: st.day, parte, modo: 'banco', cosa, prima: +media(vb).toFixed(4), dopo: +media(vc).toFixed(4), tenuto: tieni })
    note.push(`${parte} (banco): ${tieni ? 'tengo' : 'lascio'} ${cosa} (${media(vb).toFixed(3)} → ${media(vc).toFixed(3)})`)
  }
  // 3. l'occhio: i pesi delle voci che ordinano le tavole come le ha ordinate il pubblico (Spearman, metà e metà)
  if (pubblico.length >= 16) {
    const voci = ['intenzione', 'criteri', 'wundt', 'progresso', 'struttura'], pesi = (o: (k: string) => number) => voci.map(v => o('occhio.' + v))
    const rho = (w: number[], dati: typeof pubblico) => spearman(dati.map(d => voci.reduce((a, v, i) => a + w[i] * (d.parts[v] ?? 0), 0)), dati.map(d => d.voto))
    const mix = pubblico.slice().sort(() => r() - 0.5), A = mix.filter((_, i) => i % 2 === 0), B = mix.filter((_, i) => i % 2 === 1)
    const w0 = pesi(k => P.m[k] ?? MANOPOLE[k][2]); let w = w0.slice(), bestA = rho(w, A)
    for (let it = 0; it < 80; it++) { const c = w.map((x, i) => { const [a, b] = MANOPOLE['occhio.' + voci[i]]; return Math.max(a, Math.min(b, x + (r() - 0.5) * 0.08)) }), s = rho(c, A); if (s > bestA) { bestA = s; w = c } }
    const prima = rho(w0, B), dopo = rho(w, B), tieni = dopo > prima + 0.03
    if (tieni) voci.forEach((v, i) => { P.m['occhio.' + v] = +w[i].toFixed(3) })
    if (tieni || r() < 0.2) {
      P.storia.push({ quando: ora, giorno: st.day, parte: 'occhio', modo: 'occhio', cosa: voci.map((v, i) => `${v} ${w0[i].toFixed(2)}→${w[i].toFixed(2)}`).join(', '), prima: +prima.toFixed(3), dopo: +dopo.toFixed(3), tenuto: tieni })
      note.push(`occhio: ${tieni ? 'ritaro le voci' : 'resto com\'ero'} (accordo col pubblico su tavole nuove ${prima.toFixed(2)} → ${dopo.toFixed(2)}, su ${pubblico.length} post)`)
    }
  }
  if (P.storia.length > 300) P.storia.splice(0, P.storia.length - 300)
  return note
}
const prima = (_P: Palestra, pr: Prova, k: string) => pr.prima?.[k] ?? MANOPOLE[k][2]
const fmt = (x: number) => (Math.abs(x) >= 10 || Number.isInteger(x) ? String(Math.round(x * 100) / 100) : x.toFixed(3))

function spearman(a: number[], b: number[]) {
  const rk = (x: number[]) => { const o = x.map((v, i) => [v, i]).sort((p, q) => p[0] - q[0]), r = new Array(x.length); o.forEach(([, i], k) => { r[i] = k }); return r as number[] }
  const ra = rk(a), rb = rk(b), n = a.length; if (n < 3) return 0
  const ma = media(ra), mb = media(rb); let num = 0, da = 0, db = 0
  for (let i = 0; i < n; i++) { num += (ra[i] - ma) * (rb[i] - mb); da += (ra[i] - ma) ** 2; db += (rb[i] - mb) ** 2 }
  return num / Math.sqrt(da * db || 1)
}

/** per il sito: le manopole come sono ora e la storia delle prove */
export function quadroPalestra(st: AgentState) {
  const P = palestraDi(st)
  return {
    manopole: Object.entries(MANOPOLE).map(([k, [a, b, d]]) => ({ k, ora: P.m[k] ?? d, era: d, min: a, max: b })),
    prove: Object.values(P.prove).map(p => ({ parte: p.parte, nuovo: p.nuovo, usi: [p.base.length, p.cand.length] })),
    storia: P.storia.slice(-80).reverse(),
  }
}
