/**
 * I menù aprono pannelli e schede che vivono in altri componenti: si parlano con un evento della finestra.
 */
import type { SchedaLibreria } from '../nomi'

export interface Apri {
  /** scheda del pannello di destra */
  scheda?: 'prop' | 'layers' | 'lib'
  /** sottoscheda di «Modifica» (per esempio 'fx' per gli effetti) */
  modifica?: string
  libreria?: SchedaLibreria
  /** scheda del pannello effetti e dove applicarli */
  effetti?: 'stili' | 'filtri' | 'regola' | 'effetti'
  dove?: 'elemento' | 'tavola'
}
const NOME = 'cos:apri'
let ultimo: { d: Apri; t: number } | null = null
export const apri = (d: Apri) => { ultimo = { d, t: Date.now() }; window.dispatchEvent(new CustomEvent<Apri>(NOME, { detail: d })) }
/** l'ultimo comando, se è appena arrivato (per chi si apre per effetto del comando) */
export const recente = (): Apri | null => (ultimo && Date.now() - ultimo.t < 1000 ? ultimo.d : null)
/** chi compare subito dopo (un pannello che si apre per effetto del comando) riceve comunque l'ultimo */
export function ascolta(fn: (d: Apri) => void) {
  if (ultimo && Date.now() - ultimo.t < 1000) { const d = ultimo.d; setTimeout(() => fn(d), 0) }
  const h = (e: Event) => fn((e as CustomEvent<Apri>).detail)
  window.addEventListener(NOME, h)
  return () => window.removeEventListener(NOME, h)
}
