/**
 * Il cervello di ognuno, come un solo organo: tutte le azioni di un abitante passano da qui.
 * Mette insieme quello che c'è già, senza rifarlo:
 *  · il corpo e la chimica di Creatures (mind/cervello.ts): pulsioni, sostanze, geni;
 *  · il corpo a fungo (mind/fungo.ts): il valore che le cose hanno per lui, per pulsione, imparato vedendo e vivendo;
 *  · il senso delle parole (reader/descrizione.ts via guardare.sensoDi): com'è fatta una cosa, di che genere è;
 *  · la mente simbolica (mind/mente.ts): credenze e ragioni;
 *  · gli occhi, l'immagine mentale, la mano (eyes/occhio-composto, mind/immagine, hands/movimento).
 *
 * Tre domande, sempre le stesse, per ogni azione (parlare, scegliere cosa fare, su cosa lavorare, cosa guardare):
 *  1. `valuta`: quanto vale questa cosa per me, ADESSO? È la valenza del fungo per ogni pulsione pesata da quanto quella
 *     pulsione è forte ora (cosa conta dipende dal bisogno: il pane vale per chi ha fame), più la credenza «x vale»;
 *  2. `eccitazione`: quanto sono acceso (adrenalina, novità, tensione): alza la voglia di parlare e di agire;
 *  3. `esito`: com'è andata. I bisogni scesi sono premio, quelli saliti punizione: la dopamina insegna al fungo, sulle
 *     cellule della cosa appena fatta o detta. Così la prossima volta varrà di più o di meno.
 * Per non rifare i conti a ogni ora, i valori restano in memoria finché il fungo non impara qualcosa di nuovo.
 * Puro: niente DOM.
 */
import { PULSIONI, SOST, type Pulsione, type Corpo } from './cervello'
import { fungoDi, riponi, senti, proiezione, glomeruli, dopamina, type Fungo, type FungoCompatto } from './fungo'
import { sensoDi } from './guardare'
import { chiave, type Mente } from './mente'

export interface StatoAbitante { fungo?: FungoCompatto; corpo?: Corpo; bisogni?: Record<string, number> }
export interface Cervello {
  id: string
  valuta: (parola: string) => number
  eccitazione: () => number
  /** fa partire le cellule della cosa (prima di farla o dirla): l'esito poi si lega a quelle */
  attende: (parola: string, insieme?: boolean) => void
  esito: (segnale: Partial<Record<Pulsione, number>>) => void
  /** premio dal cambio dei bisogni: prima e dopo (scendere è premio) */
  esitoDaBisogni: (prima: Record<string, number>, dopo: Record<string, number>) => void
  /** sceglie tra opzioni (ognuna con le parole che la dicono) col suo valore, più o meno a caso secondo l'eccitazione */
  scegli: <T>(opzioni: { o: T; parole: string[]; base?: number }[], r: () => number) => T | null
}

const memoria = new Map<string, { gen: number; v: Map<string, number[]> }>()
const generazione = new Map<string, number>()

/** il cervello di un abitante: costruito al volo dal suo stato (che resta l'unica memoria, compatta) */
export function cervelloDi(id: string, store: StatoAbitante, mente?: Mente | null): Cervello {
  const F = (): Fungo => fungoDi(id, store as { fungo?: FungoCompatto })
  const gen = () => generazione.get(id) ?? 0
  // la valenza per pulsione di una parola (dal fungo), tenuta in memoria finché il fungo non cambia
  const valenze = (w: string): number[] => {
    let M = memoria.get(id); if (!M || M.gen !== gen()) { M = { gen: gen(), v: new Map() }; memoria.set(id, M) }
    let v = M.v.get(w)
    if (!v) { const s = senti(F(), proiezione(null, glomeruli(sensoDi(w)))); v = PULSIONI.map(p => s.valenza[p]); if (M.v.size > 400) M.v.clear(); M.v.set(w, v) }
    return v
  }
  const bis = () => store.bisogni ?? {}
  const valuta = (w: string) => {
    const v = valenze(w), b = bis()
    let s = 0; PULSIONI.forEach((p, i) => { s += v[i] * (0.3 + 1.4 * (b[p] ?? 0)) }) // conta di più per le pulsioni che premono
    const cr = mente?.cr[chiave({ s: w, r: 'vale', o: 'bene' })]; if (cr) s += cr.w * cr.c * 0.5
    return s
  }
  const sost = (k: string) => { const i = (SOST as readonly string[]).indexOf(k); return i >= 0 && store.corpo ? store.corpo.s[i] ?? 0 : 0 }
  const eccitazione = () => Math.min(1, sost('adrenalina') * 0.6 + sost('novita') * 0.4 + (bis().rabbia ?? 0) * 0.3 + (bis().paura ?? 0) * 0.3)
  // l'attenzione su una cosa: le tracce delle cose sentite prima si spengono (sennò il premio di questa finirebbe anche su
  // quelle: la paura del ragno sulla rosa vista in sogno un attimo prima); `insieme` tiene le tracce (più parole di una stessa cosa)
  const attende = (w: string, insieme = false) => { const f = F(); if (!insieme) f.traccia.fill(0); senti(f, proiezione(null, glomeruli(sensoDi(w)))) }
  const esito = (seg: Partial<Record<Pulsione, number>>) => {
    if (!Object.values(seg).some(x => x && Math.abs(x) > 0.01)) return
    const f = F(); dopamina(f, seg); riponi(id, store as { fungo?: FungoCompatto }, f); generazione.set(id, gen() + 1)
  }
  const esitoDaBisogni = (prima: Record<string, number>, dopo: Record<string, number>) => {
    const seg: Partial<Record<Pulsione, number>> = {}
    for (const p of PULSIONI) { const d = (prima[p] ?? 0) - (dopo[p] ?? 0); if (Math.abs(d) > 0.02) seg[p] = Math.max(-1, Math.min(1, d * 3)) }
    esito(seg)
  }
  const scegli = <T,>(opzioni: { o: T; parole: string[]; base?: number }[], r: () => number): T | null => {
    if (!opzioni.length) return null
    // l'eccitazione rende la scelta più netta (si va dritti verso quello che vale); la calma la lascia più aperta
    const beta = 3 + 6 * eccitazione()
    const pesi = opzioni.map(x => Math.exp(beta * ((x.base ?? 0) + x.parole.reduce((s, w) => s + valuta(w), 0) / Math.max(1, x.parole.length))))
    let t = r() * pesi.reduce((a, b) => a + b, 0)
    for (let i = 0; i < opzioni.length; i++) if ((t -= pesi[i]) <= 0) { opzioni[i].parole.forEach((w, k) => attende(w, k > 0)); return opzioni[i].o }
    return opzioni[opzioni.length - 1].o
  }
  return { id, valuta, eccitazione, attende, esito, esitoDaBisogni, scegli }
}

// ── il registro: chiunque nella città (mani, assemblea, atelier) può chiedere il cervello di un abitante ──
const registro = new Map<string, { store: StatoAbitante; mente?: Mente | null }>()
/** la vita registra ogni giorno lo stato di ognuno: da lì le altre parti del programma raggiungono il suo cervello */
export function registra(id: string, store: StatoAbitante, mente?: Mente | null) { registro.set(id, { store, mente }) }
/** il cervello di un abitante registrato (o null se non è della città, o la città non gira) */
export function cervelloRegistrato(id: string): Cervello | null { const x = registro.get(id); return x ? cervelloDi(id, x.store, x.mente) : null }
export const statoRegistrato = (id: string) => registro.get(id) ?? null

/** quanti impulsi ha speso il suo fungo finora (vedere, sentire, pensare costano: la stanchezza ne viene) */
export function impulsiDi(id: string, store: StatoAbitante): number { return store.fungo ? fungoDi(id, store as { fungo?: FungoCompatto }).impulsi : 0 }
