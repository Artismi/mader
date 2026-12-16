// Le mani della città. Copibolo è il sistema intero: la memoria, le letture, la scuola, i linguaggi, l'officina, il quaderno
// degli strumenti. Le tavole, i post e i reel li fanno gli abitanti: ognuno con la sua mano. È una e tante insieme, come
// una bottega dove c'è un solo nome sulla porta e dentro ognuno ha il suo modo.
//
// La mano di un abitante:
//  · nasce dai geni (il gene «mano» di cervello.ts: carattere tipografico, tono, margini, griglia, gusto per il vuoto, la
//    densità, il contrasto, quanto è curioso, quanto scrive codice, quanto studia, quanto imita, quanto insiste), quindi
//    si eredita, si incrocia e muta con i figli;
//  · ha la sua esperienza degli strumenti (che non è quella di Copibolo: parte da quanto del quaderno ha letto);
//  · sceglie da sé come lavorare (il metodo): libero, da un enunciato dell'atlante, da una scena, da un linguaggio, riprendendo
//    una tavola sua o di chi ammira, rompendo la propria firma, con un esercizio della scuola, scrivendo codice nuovo.
//    Il sapere di Copibolo è una biblioteca: si consulta quanto se ne sa (sa[...]), cresce consultandolo, usandolo e
//    guardando chi lo usa. Niente è imposto: un metodo che ha dato poco si usa meno, uno che sorprende si ripete;
//  · lavora con l'umore del suo corpo (la chimica di cervello.ts), non con quello di Copibolo;
//  · quello che fa va in mostra: la città lo guarda, a chi piace prova a fare così (il gusto si sposta, gli strumenti si
//    passano di mano, i metodi si imparano guardando), chi lo ha fatto ne riceve premio o punizione, e la stima cambia.
//
// Puro: niente DOM, niente rete. La mano di chi lavora si «indossa» sullo stato di Copibolo per la durata di un lavoro.

import type { AgentState, Features, Mood, ToolSense } from '../core/types'
import { fungoDi, riponi, senti, kenyon, proiezione, glomeruli, ricorda, riconosci, dopamina, type FungoCompatto } from './fungo'
import { sensoDi } from './guardare'
import { assicuraMano, inietta, manoGeni, type Corpo } from './cervello'

export const METODI = ['libero', 'enunciato', 'scena', 'linguaggio', 'ripresa', 'sferzata', 'esercizio', 'codice'] as const
export type Metodo = typeof METODI[number]
export const SAPERI = ['quaderno', 'atlante', 'scuola', 'linguaggi', 'archivio', 'codice', 'regia'] as const
export type Sapere = typeof SAPERI[number]
/** che cosa del sapere di Copibolo consulta ogni metodo */
export const FONTE: Record<Metodo, Sapere> = { libero: 'quaderno', enunciato: 'atlante', scena: 'scuola', linguaggio: 'linguaggi', ripresa: 'archivio', sferzata: 'scuola', esercizio: 'scuola', codice: 'codice' }
const GUSTO = ['vuoto', 'densita', 'contrasto', 'saturazione', 'complessita', 'diagonali', 'terzi', 'squilibrio'] as const

export type FirmaMano = { face: string; tone: string; margine: number; griglia: 3 | 4 | 6; angolo: 'bl' | 'br' | 'tl' | 'tr'; maxTesti: 1 | 2; forza: number; regole: string[]; storia: { day: number; cambio: string }[] }
export type Opera = { id: string; g: number; v: number; k: 0 | 1; m: string; w: string; con?: string; acc?: number }
export type Mano = {
  firma: FirmaMano
  gusto: Features
  tools: Record<string, ToolSense>
  metodi: Partial<Record<Metodo, [number, number]>> // volte, esito medio
  sa: Partial<Record<Sapere, number>>
  shader?: unknown[] // i suoi alberi del meta-generatore (hands/metashader): il codice che ha scritto e che tiene
  opere: Opera[]
  maestri?: Record<string, number> // da chi ha imparato guardando
  ultimo?: Metodo
  g0: number
}
export type Mostra = { id: string; a: string; con?: string; g: number; v: number; k: 0 | 1; w: string; m: Metodo; f: Features; t: string[]; visti?: number; acc?: number; /** il codice visivo della tavola (occhi composti) */ pn?: number[] }
type AbM = { bisogni: Record<string, number>; rel: Record<string, { aff: number; stima: number }>; diario: { g: number; testo: string; peso: number; tag: string; chi?: string }[]; corpo?: Corpo; mano?: Mano; /** il corpo a fungo: cosa vale per lui quello che ha visto */ fungo?: FungoCompatto }
type VitaM = { ab: Record<string, AbM>; giorno: number; cronaca: { g: number; testo: string }[]; mostra?: Mostra[] }
/** quello che Copibolo mette a disposizione per far nascere una mano: i caratteri, i toni, il quaderno degli strumenti */
export type Biblioteca = { facce: string[]; toni: string[]; tools: Record<string, ToolSense> }

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x))
const r2 = (x: number) => Math.round(x * 100) / 100
const scegliPesato = <T,>(r: () => number, xs: T[], w: (x: T) => number): T | undefined => {
  const ws = xs.map(x => Math.max(0, w(x))), s = ws.reduce((a, b) => a + b, 0); if (!(s > 0)) return xs[Math.floor(r() * xs.length)]
  let u = r() * s; for (let i = 0; i < xs.length; i++) { u -= ws[i]; if (u <= 0) return xs[i] } return xs[xs.length - 1]
}

/** la mano di un abitante: se non c'è nasce dai suoi geni e da quanto ha letto del quaderno di Copibolo */
export function manoDi(V: VitaM, id: string, B: Biblioteca, car?: Record<string, number>): Mano | null {
  const v = V.ab[id]; if (!v?.corpo) return null
  if (v.mano) return v.mano
  assicuraMano(v.corpo, car)
  const g = manoGeni(v.corpo), z = { s: (v.corpo.z ^ 0x9e3779b9) >>> 0 }
  const r = () => { z.s = (z.s * 1664525 + 1013904223) >>> 0; return z.s / 4294967296 }
  const at = <T,>(xs: T[], x: number) => xs[Math.min(xs.length - 1, Math.floor(x * xs.length))]
  const firma: FirmaMano = {
    face: at(B.facce, g.carattere), tone: at(B.toni, g.tono), margine: r2(0.03 + g.margine * 0.09), griglia: at([3, 4, 6] as const, g.griglia),
    angolo: at(['bl', 'br', 'tl', 'tr'] as const, g.angolo), maxTesti: g.testi < 0.5 ? 1 : 2, forza: r2(0.1 + g.forza * 0.6), regole: [], storia: [{ day: V.giorno, cambio: 'nasce la mano' }],
  }
  const gusto: Features = {
    vuoto: r2(0.08 + g.vuoto * 0.7), densita: r2(0.08 + g.densita * 0.7), contrasto: r2(0.2 + g.contrasto * 0.75), saturazione: r2(0.05 + g.saturazione * 0.85),
    complessita: r2(0.1 + g.complessita * 0.8), diagonali: r2(0.05 + g.diagonali * 0.75), terzi: r2(0.3 + g.ordine * 0.6), squilibrio: r2(0.1 + (1 - g.ordine) * 0.6),
  }
  // quanto sa del sapere comune: lo studio è nei geni, ma ognuno ha letto cose diverse
  const sa: Mano['sa'] = {}
  for (const k of SAPERI) sa[k] = r2(clamp(0.05 + g.studio * 0.45 * (0.4 + r()) + (k === 'codice' ? g.codice * 0.5 : k === 'regia' ? g.regia * 0.4 : 0)))
  // gli strumenti: ne conosce una parte dal quaderno (di più chi studia), con l'esperienza di Copibolo un po' sbiadita
  const tools: Record<string, ToolSense> = {}
  for (const [t, s] of Object.entries(B.tools).sort((a, b) => b[1].uses - a[1].uses).slice(0, 24)) if (r() < 0.15 + (sa.quaderno ?? 0) * 0.6) tools[t] = { uses: Math.min(s.uses, 2 + Math.round((sa.quaderno ?? 0) * 12)), gain: r2(0.5 + (s.gain - 0.5) * 0.6), effect: soloGusto(s.effect) }
  v.mano = { firma, gusto, tools, metodi: {}, sa, opere: [], g0: V.giorno }
  return v.mano
}
const soloGusto = (f: Features): Features => Object.fromEntries(Object.entries(f).filter(([k]) => (GUSTO as readonly string[]).includes(k) || k === 'forma' || k === 'rumore').map(([k, x]) => [k, r2(x)]))

/** l'umore viene dal corpo: la chimica e i bisogni di adesso */
export function umoreDi(v: AbM): Mood {
  const b = v.bisogni ?? {}, c = v.corpo, S = (k: string) => c ? c.s[['premio', 'punizione', 'adrenalina', 'novita', 'caffe', 'vino'].indexOf(k)] ?? 0 : 0
  const sc: Record<Mood, number> = {
    cupo: (b.paura ?? 0) * 1.2 + S('punizione') * 1.5, inquieto: (b.rabbia ?? 0) * 1.3 + S('adrenalina') * 1.2 + S('caffe') * 0.4,
    annoiato: (b.svago ?? 0) * 0.8, curioso: S('novita') * 1.5 + (b.ispirazione ?? 0) * 0.7, giocoso: S('premio') * 1.4 + S('vino') * 0.8, calmo: 0.35,
  }
  return (Object.keys(sc) as Mood[]).sort((x, y) => sc[y] - sc[x])[0]
}

// ── indossare la mano: per la durata di un lavoro lo stato di Copibolo ha la firma, gli strumenti, l'umore di chi lavora ─
type Scuolabile = AgentState & { scuola?: { firma: unknown } }
export type AlLavoro = { id: string; nome: string; mano: Mano; con?: string; conNome?: string; metodo?: Metodo; geni?: Partial<Record<string, number>> }
/** quanto chi lavora esce dalla via maestra (il copione di Copibolo, il consiglio del linguaggio, la proposta comandata):
 *  la voglia di novità, la curiosità, il temperamento e il disordine spingono fuori; l'imitazione tiene dentro. 0..1 */
export function liberta(chi: AlLavoro | null = alLavoro()): number {
  const g = chi?.geni; if (!g) return 0.3
  const x = 0.1 + 0.25 * (g.novita ?? 0.5) + 0.2 * (g.curiosita ?? 0.5) + 0.2 * (g.temperamento ?? 0.5) + 0.2 * (1 - (g.ordine ?? 0.5)) - 0.15 * (g.imitazione ?? 0.5)
  return Math.round(Math.max(0.02, Math.min(0.95, x)) * 100) / 100
}
/** quanti gesti vuole fare su una tavola: tanti se ama la complessità, se insiste, se è curioso; pochi se ama il vuoto */
export function gestiDi(chi: AlLavoro | null, r: () => number): number {
  if (!chi) return 0
  const g = chi.geni ?? {}, G = chi.mano.gusto
  const x = 0.3 * (G.complessita ?? 0.5) + 0.2 * (g.ostinazione ?? 0.5) + 0.2 * (g.curiosita ?? 0.5) + 0.15 * (G.densita ?? 0.4) + 0.15 * (1 - (G.vuoto ?? 0.4))
  return Math.max(1, Math.round((2 + 40 * x * x) * (0.6 + 0.8 * r())))
}
const PILA: AlLavoro[] = []
/** chi sta lavorando adesso (per gli strumenti che scrivono codice: tengono quello che hanno scritto nella sua mano) */
export const alLavoro = (): AlLavoro | null => PILA[PILA.length - 1] ?? null

/** i tratti del gusto che chi usa il software regola dalla Bottega (0..1) */
export const TRATTI = [
  ['densita', 'Densità'], ['vuoto', 'Vuoto'], ['contrasto', 'Contrasto'], ['saturazione', 'Saturazione'],
  ['complessita', 'Complessità'], ['simmetria', 'Simmetria'], ['diagonali', 'Diagonali'], ['curve', 'Curve'],
  ['linee', 'Linee'], ['punti', 'Punti'], ['ripetizione', 'Ripetizione'], ['rumore', 'Grana'],
  ['orizzontali', 'Orizzontali'], ['superfici', 'Superfici'],
] as const
/** la Bottega dell'utente: per la durata di una proposta lavora la mano di chi usa il software, con il suo gusto
 *  (gli strumenti comandati propongono secondo quel gusto). Senza gusto, il caso come prima */
export function conGusto<T>(gusto: Features | null, fn: () => T): T {
  if (!gusto) return fn()
  const mano: Mano = { firma: { face: '', tone: '', margine: 0.06, griglia: 4, angolo: 'bl', maxTesti: 2, forza: 0.4, regole: [], storia: [] }, gusto, tools: {}, metodi: {}, sa: { codice: 0 }, opere: [], g0: 0 }
  PILA.push({ id: 'utente', nome: 'tu', mano })
  try { return fn() } finally { PILA.pop() }
}

export function indossa(st: AgentState, chi: AlLavoro, umore: Mood, temperatura: number): () => void {
  const S = st as Scuolabile, g = (v: number) => v
  const prima = { mood: st.mood, temperature: st.temperature, wundtPeak: st.wundtPeak, tools: st.tools, firma: S.scuola?.firma }
  const usiPrima: Record<string, number> = Object.fromEntries(Object.entries(chi.mano.tools).map(([k, x]) => [k, x.uses]))
  st.mood = umore; st.temperature = temperatura; st.wundtPeak = g(0.25 + (chi.mano.gusto.complessita ?? 0.5) * 0.15 + (chi.mano.sa.atlante ?? 0) * 0.1 + ((chi.mano.metodi.codice?.[0] ?? 0) > 0 ? 0.1 : 0))
  st.tools = chi.mano.tools
  if (S.scuola) S.scuola.firma = chi.mano.firma
  PILA.push(chi)
  return () => {
    const i = PILA.lastIndexOf(chi); if (i >= 0) PILA.splice(i, 1)
    // Copibolo è tutti: quello che la mano ha imparato sugli strumenti entra anche nell'esperienza comune
    for (const [k, x] of Object.entries(chi.mano.tools)) {
      x.effect = soloGusto(x.effect); x.gain = r2(x.gain)
      const n = x.uses - (usiPrima[k] ?? 0); if (n <= 0) continue
      const c = prima.tools[k] ?? (prima.tools[k] = { uses: 0, effect: {}, gain: 0.5 })
      c.uses += n; c.gain += (x.gain - c.gain) * Math.min(0.3, n / Math.max(10, c.uses))
    }
    st.mood = prima.mood; st.temperature = prima.temperature; st.wundtPeak = prima.wundtPeak; st.tools = prima.tools
    if (S.scuola && prima.firma) S.scuola.firma = prima.firma
  }
}

/** come lavora oggi: tra i metodi possibili, quelli che conosce (quanto ha consultato quella parte del sapere), pesati da
 * come gli sono andati, dalla curiosità per quelli che ha provato poco e dall'ostinazione per l'ultimo */
export function scegliMetodo(V: VitaM, id: string, r: () => number, possibili: Metodo[]): Metodo {
  const M = V.ab[id]?.mano, c = V.ab[id]?.corpo
  if (!M || !c) return 'libero'
  const g = manoGeni(c)
  const conosciuti = possibili.filter(m => m === 'libero' || r() < 0.15 + (M.sa[FONTE[m]] ?? 0))
  const m = scegliPesato(r, conosciuti.length ? conosciuti : ['libero' as Metodo], m => {
    const [n, e] = M.metodi[m] ?? [0, 0.5]
    return Math.exp(2.5 * (e - 0.5)) * (1 + g.curiosita * 1.5 / Math.sqrt(n + 1)) * (M.ultimo === m ? 1 + g.ostinazione * 1.5 : 1) * (m === 'codice' ? 0.4 + g.codice * 1.6 : 1)
  }) ?? 'libero'
  M.ultimo = m
  return m
}

/** chi lavora: chi ha più voglia (ispirazione, bellezza), chi ha una commissione, chi non ha già lavorato oggi. Con
 * `cerchia` (il regista di una sequenza) pesano gli amici e chi stima */
export function scegliAutore(V: VitaM, r: () => number, o: { giornoAgente: number; preferisci?: string; cerchia?: string; escludi?: Set<string> } = { giornoAgente: 0 }): string | null {
  const ids = Object.keys(V.ab).filter(id => V.ab[id].corpo && (V.ab[id].corpo!.st ?? 0) >= 1 && !o.escludi?.has(id))
  if (!ids.length) return null
  return scegliPesato(r, ids, id => {
    const v = V.ab[id], b = v.bisogni ?? {}, oggi = (v.mano?.opere ?? []).filter(x => x.g === o.giornoAgente).length
    let w = (0.15 + (b.ispirazione ?? 0) + 0.7 * (b.bellezza ?? 0)) * (1 + (v.corpo ? manoGeni(v.corpo).curiosita : 0.5)) * 0.5 ** oggi
    if (o.preferisci === id) w *= 12
    if (o.cerchia) { const rr = V.ab[o.cerchia]?.rel?.[id]; w *= 1 + 3 * Math.max(0, rr?.aff ?? 0) + 2 * Math.max(0, rr?.stima ?? 0) }
    return w
  }) ?? null
}
/** a quattro mani: un amico, se c'è voglia di compagnia e un legame */
export function coautore(V: VitaM, id: string, r: () => number): string | undefined {
  const v = V.ab[id]; if (!v || r() > 0.15 + (v.bisogni?.compagnia ?? 0) * 0.4) return undefined
  const amici = Object.entries(v.rel ?? {}).filter(([k, x]) => x.aff > 0.35 && V.ab[k]?.corpo && (V.ab[k].corpo!.st ?? 0) >= 1)
  return amici.length ? scegliPesato(r, amici, ([, x]) => x.aff)?.[0] : undefined
}
/** il regista di una sequenza: chi sa mettere in fila (gene, sapere) e chi la città stima */
export function scegliRegista(V: VitaM, r: () => number): string | null {
  const ids = Object.keys(V.ab).filter(id => V.ab[id].corpo && (V.ab[id].corpo!.st ?? 0) >= 2)
  const stimato: Record<string, number> = {}
  for (const v of Object.values(V.ab)) for (const [k, x] of Object.entries(v.rel ?? {})) stimato[k] = (stimato[k] ?? 0) + Math.max(0, x.stima)
  const mx = Math.max(1, ...Object.values(stimato))
  return scegliPesato(r, ids, id => { const v = V.ab[id]; return (0.1 + manoGeni(v.corpo!).regia + (v.mano?.sa.regia ?? 0)) * (0.3 + (stimato[id] ?? 0) / mx) * (0.5 + (v.bisogni?.ispirazione ?? 0)) }) ?? null
}

/** l'esito di un lavoro torna a chi l'ha fatto: il metodo si rafforza o si indebolisce, il gusto si sposta verso quello
 * che è riuscito, il corpo ne riceve premio o punizione, la voglia di fare si placa; l'opera va in mostra */
export function esito(V: VitaM, id: string, w: { id: string; interest: number; kept: boolean; parola: string; f: Features; tools: string[]; con?: string; pn?: number[] }, metodo: Metodo, giornoAgente: number) {
  const v = V.ab[id], M = v?.mano; if (!v || !M) return
  const e = clamp(w.interest) * (w.kept ? 1 : 0.4)
  const [n, m0] = M.metodi[metodo] ?? [0, 0.5]; M.metodi[metodo] = [Math.min(n + 1, 30), r2(m0 + (e - m0) / Math.min(n + 1, 30))]
  consulta(M, FONTE[metodo], Math.random, 0.04) // si impara usando
  M.opere = [...M.opere, { id: w.id, g: giornoAgente, v: r2(w.interest), k: (w.kept ? 1 : 0) as 0 | 1, m: metodo, w: w.parola, con: w.con }].slice(-40)
  if (w.kept && w.interest > 0.5) for (const k of GUSTO) if (w.f[k] !== undefined && M.gusto[k] !== undefined) M.gusto[k] = r2(M.gusto[k] + 0.06 * (w.f[k] - M.gusto[k]))
  if (w.kept && w.interest > 0.6) M.firma.forza = r2(Math.min(0.9, M.firma.forza + 0.01))
  if (v.corpo) inietta(v.corpo, w.kept ? { premio: 0.15 + 0.3 * e, novita: 0.1 } : { punizione: 0.15 })
  v.bisogni.ispirazione = clamp((v.bisogni.ispirazione ?? 0) - 0.5 * e - 0.1); v.bisogni.bellezza = clamp((v.bisogni.bellezza ?? 0) - 0.35 * e)
  v.diario.push({ g: V.giorno, testo: w.kept ? `Ho fatto una tavola su «${w.parola}»${w.con ? ' a quattro mani' : ''}: ${e > 0.55 ? 'mi piace davvero' : 'regge'}.` : `Ho provato una tavola su «${w.parola}» e l'ho buttata.`, peso: w.kept ? 0.4 + e : -0.3, tag: 'opera', chi: w.con })
  V.mostra = [...(V.mostra ?? []), { id: w.id, a: id, con: w.con, g: V.giorno, v: r2(w.interest), k: (w.kept ? 1 : 0) as 0 | 1, w: w.parola, m: metodo, f: soloGusto(w.f), t: w.tools.slice(0, 5), pn: w.pn }].slice(-80)
}

// le preposizioni davanti ai nomi con l'articolo (la redattrice → della redattrice, il Ghigno → al Ghigno)
const di_ = (n: string) => n.replace(/^il /, 'del ').replace(/^lo /, 'dello ').replace(/^la /, 'della ').replace(/^l'/, "dell'").replace(/^(?!del |dello |della |dell')/, 'di ')
const a_ = (n: string) => n.replace(/^il /, 'al ').replace(/^lo /, 'allo ').replace(/^la /, 'alla ').replace(/^l'/, "all'").replace(/^(?!al |allo |alla |all')/, 'a ')
/** la mostra: ogni giorno la città guarda le opere nuove. A chi guarda piacciono quanto somigliano al suo gusto e quanto
 * sono riuscite; a chi piace molto prova a fare così (il gusto si sposta, prende in mano gli strumenti, impara il metodo);
 * chi le ha fatte riceve l'accoglienza della città, che pesa più del suo stesso sguardo */
export function guardaMostra(V: VitaM, r: () => number, nomeDi: (id: string) => string): string[] {
  const detti: string[] = []
  for (const o of (V.mostra ?? []).filter(x => x.visti === undefined && x.k)) {
    const autore = V.ab[o.a]; if (!autore) { o.visti = 0; continue }
    const amici = Object.entries(autore.rel ?? {}).filter(([k, x]) => x.aff > 0.25 && V.ab[k]?.mano).map(([k]) => k)
    const altri = Object.keys(V.ab).filter(k => k !== o.a && V.ab[k].mano && !amici.includes(k))
    const chi = [...amici.sort(() => r() - 0.5).slice(0, 8), ...altri.sort(() => r() - 0.5).slice(0, 6)]
    let somma = 0, n = 0, meglio: [string, number] | null = null
    for (const k of chi) {
      const v = V.ab[k], M = v.mano!; if (!v.corpo) continue
      const g = manoGeni(v.corpo)
      const keys = Object.keys(o.f).filter(x => M.gusto[x] !== undefined)
      const vicino = keys.length ? 1 - keys.reduce((a, x) => a + Math.abs(o.f[x] - M.gusto[x]), 0) / keys.length : 0.5
      // gli occhi: la tavola vista davvero (il suo codice visivo) e la parola su cui è fatta accendono il corpo a fungo;
      // quello che ha imparato dalle cose viste e dai bisogni placati dice quanto vale per lui, e cosa gli ricorda
      let valore = 0, ricordo: string | undefined
      const F = o.pn ? fungoDi(k, v) : null
      if (F && o.pn) {
        const vis = Float32Array.from(o.pn)
        const kcVista = kenyon(F, proiezione(vis))
        const sim = riconosci(F, kcVista, 3).find(x => x.nome !== o.w && !x.nome.startsWith('senso:') && x.somiglianza > 0.5)
        ricordo = sim?.nome
        valore = senti(F, proiezione(vis, glomeruli(sensoDi(o.w)))).totale
        ricorda(F, o.w, kcVista)
      }
      const piace = clamp(0.45 * vicino + 0.4 * o.v + (F ? 0.15 * clamp(0.5 + valore * 3) : 0.15 * 0.5) + (r() - 0.5) * 0.2)
      if (F) { dopamina(F, { bellezza: (piace - 0.5) * 2 }); riponi(k, v, F)
        if (ricordo && r() < 0.25) v.diario.push({ g: V.giorno, testo: `La tavola ${di_(nomeDi(o.a))} su «${o.w}» mi ha fatto pensare a «${ricordo}».`, peso: 0.3, tag: 'vista', chi: o.a }) }
      somma += piace; n++
      v.bisogni.bellezza = clamp((v.bisogni.bellezza ?? 0) - 0.15 * piace)
      inietta(v.corpo, { premio: 0.08 * piace, novita: 0.05 })
      const rel = v.rel[o.a] ?? (v.rel[o.a] = { aff: 0, stima: 0, ore: 0, ultimo: V.giorno, litigi: 0 } as never)
      rel.stima = r2(clamp(rel.stima + 0.06 * (piace - 0.5), -1, 1)); rel.aff = r2(clamp(rel.aff + 0.02 * (piace - 0.4), -1, 1))
      // il contrario, davanti a quello che piace a tutti, se ne allontana: la città non diventa una sola mano
      if (o.v > 0.55 && r() < g.ostinazione * 0.15 + (g.temperamento > 0.6 ? 0.1 : 0)) for (const x of keys) M.gusto[x] = r2(clamp(M.gusto[x] - 0.04 * (o.f[x] - M.gusto[x]) + (r() - 0.5) * 0.04))
      else if (piace > 0.62 && r() < 0.03 + g.imitazione * 0.25) {
        for (const x of keys) M.gusto[x] = r2(M.gusto[x] + 0.05 * (o.f[x] - M.gusto[x]))
        for (const t of o.t) { const s = M.tools[t] ?? (M.tools[t] = { uses: 0, effect: {}, gain: 0.5 }); s.gain = r2(s.gain + 0.05 * (0.7 - s.gain)) }
        consulta(M, FONTE[o.m], r, 0.05) // il metodo si impara guardando
        M.maestri = { ...(M.maestri ?? {}), [o.a]: (M.maestri?.[o.a] ?? 0) + 1 }
        if (!meglio || piace > meglio[1]) meglio = [k, piace]
      }
    }
    o.visti = n; o.acc = n ? r2(somma / n) : 0
    // l'accoglienza torna all'autore: è il giudizio della città
    if (autore.corpo && n) { inietta(autore.corpo, o.acc! > 0.55 ? { premio: 0.2 * o.acc!, legame: 0.05 } : { punizione: 0.1 * (0.55 - o.acc!) * 4 }); if (autore.mano) { const [m, e] = autore.mano.metodi[o.m] ?? [1, 0.5]; autore.mano.metodi[o.m] = [m, r2(e + 0.15 * (o.acc! - e))]; const op = autore.mano.opere.find(x => x.id === o.id); if (op) op.acc = o.acc } }
    if (meglio && detti.length < 2) detti.push(`La tavola ${di_(nomeDi(o.a))} su «${o.w}» l'hanno guardata in ${n}; ${a_(nomeDi(meglio[0]))} è piaciuta tanto che adesso prova a fare così.`)
    else if (n >= 6 && o.acc! < 0.35 && detti.length < 2) detti.push(`La tavola ${di_(nomeDi(o.a))} su «${o.w}» non è piaciuta quasi a nessuno.`)
  }
  return detti
}

/** consultare: chi legge in biblioteca, lavora in officina o parla con chi sa, impara un po' del sapere di Copibolo */
export function consulta(M: Mano | undefined, quale: Sapere | 'qualunque', r: () => number, quanto = 0.004) {
  if (!M) return
  const k: Sapere = quale === 'qualunque' ? SAPERI[Math.floor(r() * SAPERI.length)] : quale
  M.sa[k] = r2(clamp((M.sa[k] ?? 0) + quanto * (1.2 - (M.sa[k] ?? 0))))
}
/** chi si vuole bene si passa il mestiere: il sapere di chi sa di più scende un po' verso chi sa di meno */
export function insegna(A: Mano | undefined, B: Mano | undefined, r: () => number) {
  if (!A || !B || r() > 0.08) return
  const k = SAPERI[Math.floor(r() * SAPERI.length)], a = A.sa[k] ?? 0, b = B.sa[k] ?? 0
  if (a > b) B.sa[k] = r2(b + 0.05 * (a - b)); else A.sa[k] = r2(a + 0.05 * (b - a))
}
/** la notte si dimentica un po': quello che non si usa scende (così il sapere resta di chi lo frequenta) */
export function dimentica(M: Mano | undefined) {
  if (!M) return
  for (const k of SAPERI) if (M.sa[k]) M.sa[k] = Math.round(M.sa[k]! * 0.985 * 1000) / 1000
}
/** un figlio eredita la mano dai geni (incrociati); dai genitori riceve anche un po' di quello che sanno */
export function eredita(V: VitaM, figlio: string, genitori: string[]) {
  const M = V.ab[figlio]?.mano, P = genitori.map(k => V.ab[k]?.mano).filter(Boolean) as Mano[]
  if (!M || !P.length) return
  for (const k of SAPERI) M.sa[k] = r2(Math.max(M.sa[k] ?? 0, P.reduce((a, x) => a + (x.sa[k] ?? 0), 0) / P.length * 0.35))
}

/** per il sito: la mano in breve */
export function manoPerIlSito(M?: Mano) {
  if (!M) return undefined
  const metodi = Object.entries(M.metodi).sort((a, b) => (b[1]![0] * b[1]![1]) - (a[1]![0] * a[1]![1])).slice(0, 3).map(([k, [n, e]]) => `${k} (${n}, ${Math.round(e * 100)}%)`)
  return { firma: `${M.firma.face}, ${M.firma.tone}`, gusto: M.gusto, sa: M.sa, metodi, opere: M.opere.length, maestri: Object.keys(M.maestri ?? {}).length }
}
