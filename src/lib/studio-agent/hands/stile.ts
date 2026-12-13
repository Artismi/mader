// Lo stile della serie, attivo mentre si fa una sequenza: lo decide il brief (mind/brief.ts) una volta, e da lì in poi
// ogni livello che entra in una tavola lo rispetta: le fusioni ammesse, i due caratteri (uno per i titoli, uno per il
// testo), il numero di livelli. Sta qui (e non nel brief) perché lo leggono i livelli e la scrittura, al livello più basso.
import type { FaceId } from '@/components/studio/genera/fonts'

export type Fusione = 'source-over' | 'multiply' | 'screen' | 'overlay' | 'soft-light' | 'darken' | 'lighten'
export interface StileSerie {
  nome: string
  /** il carattere dei titoli e quello del testo: due, non trenta */
  display: FaceId
  testo: FaceId
  /** i colori con un ruolo: fondo, inchiostro, un accento (più al più un colore di servizio) */
  palette: { fondo: string; inchiostro: string; accento: string; servizio?: string }
  fusioni: Fusione[]
  /** quante cose (non testo) al più in una tavola: fondo, un protagonista, una materia, qualche segno */
  livelliMax: number
  /** quanto vuoto vuole la serie (0..1) */
  vuoto: number
  /** quanti trattamenti (filtri, effetti) al più sopra la costruzione: 0 vuol dire nessuno */
  trattamenti: number
  /** come si muove nei reel */
  movimento: 'fermo' | 'lento' | 'vivo'
  /** il rapporto della scala modulare dei corpi (1.333 quarta, 1.5 quinta, 1.618 aurea) */
  scala?: number
  /** la sagoma della serie: le impaginazioni dei testi che si alternano nelle tavole interne (un carosello ha un modello) */
  modi?: string[]
  /** il passaggio fra le tavole nel reel */
  passaggio?: 'dissolvenza' | 'taglio' | 'scorrimento'
  /** le scelte fatte dal bandito, da premiare dopo */
  scelte?: Record<string, string>
  /** chi ha deciso al tavolo: imparano tutti dall'esito */
  menti?: string[]
  /** le colonne della gabbia (fuori dal 9:16) */
  colonne?: number
  /** il messaggio in una frase e l'idea visiva centrale: il resto della serie li serve */
  messaggio: string
  idea: string
  perche: string[]
}

let ATTIVO: StileSerie | null = null
export const stileAttivo = () => ATTIVO
export function attivaStile(s: StileSerie | null) { ATTIVO = s }

/** il carattere da usare: quello dello stile, per ruolo (grande = display, piccolo = testo); senza stile quello chiesto */
export function carattereDi(chiesto: FaceId, grande: boolean): FaceId {
  if (!ATTIVO) return chiesto
  return grande ? ATTIVO.display : ATTIVO.testo
}
/** la fusione ammessa: una d'effetto fuori dallo stile diventa la più vicina tra quelle ammesse */
export function fusioneDi(chiesta: string): string {
  if (!ATTIVO || (ATTIVO.fusioni as string[]).includes(chiesta)) return chiesta
  const scura = ['multiply', 'darken', 'color-burn', 'difference', 'exclusion', 'hard-light'].includes(chiesta)
  const ok = ATTIVO.fusioni as string[]
  return scura && ok.includes('multiply') ? 'multiply' : !scura && ok.includes('screen') ? 'screen' : 'source-over'
}
