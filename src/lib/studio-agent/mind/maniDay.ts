// Il passaggio di mano nella giornata di lavoro: chi fa la tavola (o la sequenza), con quale mano e con quale metodo.
// Tiene insieme mani.ts (puro) e quello che solo lo studio ha: i caratteri, i toni, la temperatura degli umori.
import type { AgentState, Features, Intention, Work } from '../core/types'
import { FACES } from '@/components/studio/genera/fonts'
import { TONES } from '@/components/studio/genera/recipes'
import { MOOD_TEMPERATURE } from './intention'
import { manoGeni } from './cervello'
import { cervelloDi, registra, vedeEImpara } from './individuo'
import { inDeposito } from './raccolte'
import { manoDi, umoreDi, indossa, scegliMetodo, esito, eredita, type AlLavoro, type Mano, type Metodo } from './mani'

type AbV = { bisogni: Record<string, number>; rel: Record<string, { aff: number; stima: number }>; diario: { g: number; testo: string; peso: number; tag: string }[]; corpo?: import('./cervello').Corpo; mano?: Mano; argomenti?: Record<string, number> }
export type VitaD = { ab: Record<string, AbV>; giorno: number; cronaca: { g: number; testo: string }[]; popolo?: { id: string; nome: string }[]; mostra?: import('./mani').Mostra[] }
type ConCitta = AgentState & { citta?: { abitanti?: { id: string; nome: string; carattere?: Record<string, number> }[]; vita?: VitaD } }

export const vitaDi = (st: AgentState): VitaD | null => (st as ConCitta).citta?.vita ?? null
export const nomeDi = (st: AgentState, id: string) => (st as ConCitta).citta?.abitanti?.find(a => a.id === id)?.nome ?? vitaDi(st)?.popolo?.find(a => a.id === id)?.nome ?? id
const carDi = (st: AgentState, id: string) => (st as ConCitta).citta?.abitanti?.find(a => a.id === id)?.carattere

/** ogni abitante con un corpo ha la sua mano (chi nasce la prende dai geni e un po' del sapere dai genitori) */
export function preparaMani(st: AgentState): VitaD | null {
  const V = vitaDi(st); if (!V) return null
  const B = { facce: Object.keys(FACES), toni: TONES.map(t => t.id), tools: st.tools }
  // ognuno col suo cervello registrato: lo studio (day.ts) e le mani lo raggiungono anche prima della vita della città
  for (const [id, v] of Object.entries(V.ab)) if (v.corpo) registra(id, v as never, (v as { mente?: never }).mente)
  for (const [id, v] of Object.entries(V.ab)) if (v.corpo && !v.mano) { manoDi(V as never, id, B, carDi(st, id)); if (v.corpo.genitori?.length) eredita(V as never, id, v.corpo.genitori) }
  return V
}

export const DESCRIVI: Record<Metodo, string> = {
  libero: 'a mano libera, con gli strumenti che conosce', enunciato: "da una frase dell'atlante", scena: 'costruendo una scena', linguaggio: 'dentro un linguaggio della scuola',
  ripresa: 'riprendendo una tavola e cambiandola', sferzata: 'rompendo apposta il suo modo', esercizio: 'con un esercizio della scuola', codice: 'scrivendo codice nuovo',
}

export type Turno = { chi: AlLavoro; togli: () => void; prima: { mood: string } }
/** l'abitante prende la sua mano: umore dal corpo, temperatura dal temperamento; se ci sono metodi possibili ne sceglie uno */
export function prendiMano(st: AgentState, id: string, r: () => number, possibili?: Metodo[], con?: string): Turno | null {
  const V = vitaDi(st); if (!V) return null
  const v = V.ab[id]; const mano = v?.mano; if (!v?.corpo || !mano) return null
  const umore = umoreDi(v as never), g = manoGeni(v.corpo)
  const metodo = possibili?.length ? scegliMetodo(V as never, id, r, possibili) : undefined
  const chi: AlLavoro = { id, nome: nomeDi(st, id), mano, con, conNome: con ? nomeDi(st, con) : undefined, metodo, geni: g }
  const prima = { mood: st.mood }
  const togli = indossa(st, chi, umore, Math.round(MOOD_TEMPERATURE[umore] * (0.7 + 0.6 * g.temperamento) * 100) / 100)
  return { chi, togli, prima }
}

/** il gusto di chi lavora entra nell'intenzione: i tre tratti in cui è più sé stesso (più lontani dal mezzo) */
export function gustoInIntenzione(it: Intention, M: Mano, con?: Mano) {
  const g: Features = { ...M.gusto }
  if (con) for (const k of Object.keys(g)) if (con.gusto[k] !== undefined) g[k] = (g[k] + con.gusto[k]) / 2 // a quattro mani: si incontrano a metà
  const forti = Object.entries(g).sort((a, b) => Math.abs(b[1] - 0.45) - Math.abs(a[1] - 0.45)).slice(0, 3)
  for (const [k, x] of forti) it.targets[k] = it.targets[k] !== undefined ? (it.targets[k] + x) / 2 : x
  // gli strumenti che ama (quelli che gli hanno dato di più) entrano tra quelli che ha in mente
  const amati = Object.entries(M.tools).filter(([, s]) => s.uses >= 3).sort((a, b) => b[1].gain - a[1].gain).slice(0, 2).map(([t]) => t)
  it.tools = [...new Set([...amati, ...it.tools])]
}

/** la parola la sceglie chi lavora: quella che Copibolo ha letto oggi (chi studia la prende di più), quella che gli sta a
 * cuore (dai suoi argomenti), o quella su cui sta già lavorando (chi insiste ci torna). Ritorna null se tiene quella del giorno */
export function parolaSua(st: AgentState, id: string, r: () => number): string | null {
  const v = vitaDi(st)?.ab[id]; if (!v?.corpo) return null
  const g = manoGeni(v.corpo), ok = (k: string) => k.length > 3 && !k.includes(' ') && /^[a-zàèéìòù]+$/.test(k)
  const sue = Object.entries(v.argomenti ?? {}).filter(([k]) => ok(k)).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([k]) => k)
  const ancora = (v.mano?.opere ?? []).filter(o => o.k && ok(o.w)).slice(-1)[0]?.w
  const W = { giorno: 0.4 + g.studio, sua: sue.length ? 0.3 + g.curiosita * 0.8 : 0, ancora: ancora ? 0.2 + g.ostinazione * 1.2 : 0 }
  let u = r() * (W.giorno + W.sua + W.ancora)
  if ((u -= W.giorno) <= 0) return null
  if ((u -= W.sua) <= 0) {
    // tra i suoi argomenti sceglie più volentieri quelli che per lui valgono (il corpo a fungo: cose viste e bisogni placati)
    if (sue.length > 1) return cervelloDi(id, v as never).scegli(sue.map(k => ({ o: k, parole: [k] })), r) ?? sue[0]
    return sue[Math.floor(r() * sue.length)]
  }
  return ancora ?? null
}
/** una frase sua da scrivere sulla tavola: quello che pensa, o una cosa forte che gli è successa (dal suo diario) */
export function fraseSua(st: AgentState, id: string, r: () => number): string | null {
  const v = vitaDi(st)?.ab[id] as (AbV & { pensiero?: string }) | undefined; if (!v) return null
  const forti = (v.diario ?? []).filter(d => Math.abs(d.peso) >= 0.4 && d.testo.length > 12 && d.testo.length < 140 && !['bisogno', 'nome'].includes(d.tag)).slice(-12)
  const cand = [...(v.pensiero && v.pensiero.length < 160 ? [v.pensiero] : []), ...forti.map(d => d.testo)]
  if (!cand.length) return null
  const t = cand[Math.floor(r() * cand.length)].trim()
  return t.charAt(0).toUpperCase() + t.slice(1)
}

/** riprendere: una tavola sua, o di chi ammira, tra quelle di cui c'è il genoma */
export function ripresaDi(st: AgentState, M: Mano, r: () => number) {
  const V = vitaDi(st), rep = st.repertorio ?? []
  const mie = new Set(M.opere.filter(o => o.k).map(o => o.id))
  const maestri = Object.keys(M.maestri ?? {}), loro = new Set(maestri.flatMap(m => (V?.ab[m]?.mano?.opere ?? []).filter(o => o.k).map(o => o.id)))
  const dep = inDeposito(V as never) // quello che la città ha messo in deposito non si riprende (finché qualcuno non lo ripesca)
  const cand = rep.filter(g => (mie.has(g.workId) || loro.has(g.workId)) && !dep.has(g.workId))
  if (!cand.length) return null
  const g = cand[Math.floor(r() * cand.length)]
  return { genome: g, sua: mie.has(g.workId) }
}

/** il lavoro finito torna a chi l'ha fatto (e a chi l'ha fatto con lui) */
export function restituisci(st: AgentState, t: Turno, w: Work) {
  const V = vitaDi(st); if (!V) return
  const dati = { id: w.id, interest: w.interest, kept: w.kept, parola: w.intention?.word ?? '', f: w.visual?.features ?? {}, tools: [...new Set(w.gestures.filter(g => g.kept).map(g => g.tool))], con: t.chi.con, pn: w.visual?.occhio }
  esito(V as never, t.chi.id, dati, t.chi.metodo ?? 'libero', st.day)
  // chi l'ha fatta la guarda coi suoi occhi: quello che vede e la sua parola si legano a com'è andata (riuscita, tenuta)
  const e = (w.interest ?? 0.5) - 0.5, seg = { ispirazione: Math.max(-1, Math.min(1, e * 2)), bellezza: w.kept ? 0.3 : -0.2 }
  vedeEImpara(t.chi.id, w.visual?.occhio, [dati.parola].filter(Boolean), seg); if (t.chi.con) vedeEImpara(t.chi.con, w.visual?.occhio, [dati.parola].filter(Boolean), seg)
  if (t.chi.con && V.ab[t.chi.con]?.mano) esito(V as never, t.chi.con, { ...dati, con: t.chi.id }, t.chi.metodo ?? 'libero', st.day)
}
