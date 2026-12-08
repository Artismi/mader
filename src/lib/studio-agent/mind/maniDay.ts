// Il passaggio di mano nella giornata di lavoro: chi fa la tavola (o la sequenza), con quale mano e con quale metodo.
// Tiene insieme mani.ts (puro) e quello che solo lo studio ha: i caratteri, i toni, la temperatura degli umori.
import type { AgentState, Features, Intention, Work } from '../core/types'
import { FACES } from '@/components/studio/genera/fonts'
import { TONES } from '@/components/studio/genera/recipes'
import { MOOD_TEMPERATURE } from './intention'
import { manoGeni } from './cervello'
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
  const chi: AlLavoro = { id, nome: nomeDi(st, id), mano, con, conNome: con ? nomeDi(st, con) : undefined, metodo }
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

/** l'argomento suo: a volte chi lavora porta la parola che gli sta a cuore invece di quella del giorno */
export function parolaSua(st: AgentState, id: string, r: () => number): string | null {
  const a = vitaDi(st)?.ab[id]?.argomenti; if (!a) return null
  const top = Object.entries(a).filter(([k]) => k.length > 3 && !k.includes(' ')).sort((x, y) => y[1] - x[1]).slice(0, 3)
  return top.length && r() < 0.35 ? top[Math.floor(r() * top.length)][0] : null
}

/** riprendere: una tavola sua, o di chi ammira, tra quelle di cui c'è il genoma */
export function ripresaDi(st: AgentState, M: Mano, r: () => number) {
  const V = vitaDi(st), rep = st.repertorio ?? []
  const mie = new Set(M.opere.filter(o => o.k).map(o => o.id))
  const maestri = Object.keys(M.maestri ?? {}), loro = new Set(maestri.flatMap(m => (V?.ab[m]?.mano?.opere ?? []).filter(o => o.k).map(o => o.id)))
  const cand = rep.filter(g => mie.has(g.workId) || loro.has(g.workId))
  if (!cand.length) return null
  const g = cand[Math.floor(r() * cand.length)]
  return { genome: g, sua: mie.has(g.workId) }
}

/** il lavoro finito torna a chi l'ha fatto (e a chi l'ha fatto con lui) */
export function restituisci(st: AgentState, t: Turno, w: Work) {
  const V = vitaDi(st); if (!V) return
  const dati = { id: w.id, interest: w.interest, kept: w.kept, parola: w.intention?.word ?? '', f: w.visual?.features ?? {}, tools: [...new Set(w.gestures.filter(g => g.kept).map(g => g.tool))], con: t.chi.con }
  esito(V as never, t.chi.id, dati, t.chi.metodo ?? 'libero', st.day)
  if (t.chi.con && V.ab[t.chi.con]?.mano) esito(V as never, t.chi.con, { ...dati, con: t.chi.id }, t.chi.metodo ?? 'libero', st.day)
}
