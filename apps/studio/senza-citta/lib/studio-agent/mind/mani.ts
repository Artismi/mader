/**
 * Creative OS Studio — la mano senza città.
 * In Creative OS chi lavora è un abitante con la sua mano (gusto, firma, saperi). Qui la mano è
 * quella di chi usa il software: il gusto lo regola dalla Bottega (densità, contrasto, simmetria…)
 * e gli strumenti comandati (mind/comandi) propongono secondo quel gusto. Senza gusto impostato
 * gli strumenti propongono dal caso, come prima.
 */
import type { Features } from '../core/types'

export const METODI = ['libero'] as const
export type Metodo = typeof METODI[number]
export const SAPERI = ['quaderno', 'atlante', 'scuola', 'linguaggi', 'archivio', 'codice', 'regia'] as const
export type Sapere = typeof SAPERI[number]
export type FirmaMano = { face: string; tone: string; margine: number; griglia: 3 | 4 | 6; angolo: 'bl' | 'br' | 'tl' | 'tr'; maxTesti: 1 | 2; forza: number; regole: string[]; storia: { day: number; cambio: string }[] }
export type Mano = {
  firma: FirmaMano
  gusto: Features
  tools: Record<string, { uses: number; gain: number; effect: Features }>
  metodi: Record<string, [number, number]>
  sa: Partial<Record<Sapere, number>>
  shader?: unknown[]
  opere: unknown[]
}
export type AlLavoro = { id: string; nome: string; mano: Mano; geni?: Partial<Record<string, number>> }

/** i tratti del gusto che l'utente può regolare (0..1) */
export const TRATTI = [
  ['densita', 'Densità'], ['vuoto', 'Vuoto'], ['contrasto', 'Contrasto'], ['saturazione', 'Saturazione'],
  ['complessita', 'Complessità'], ['simmetria', 'Simmetria'], ['diagonali', 'Diagonali'], ['curve', 'Curve'],
  ['linee', 'Linee'], ['punti', 'Punti'], ['ripetizione', 'Ripetizione'], ['rumore', 'Grana'],
  ['orizzontali', 'Orizzontali'], ['superfici', 'Superfici'],
] as const

const PILA: AlLavoro[] = []
/** chi sta lavorando: l'utente, durante una proposta fatta con il suo gusto */
export const alLavoro = (): AlLavoro | null => PILA[PILA.length - 1] ?? null
/** per la durata di una proposta lavora la mano di chi usa il software, con il suo gusto. Senza gusto, il caso */
export function conGusto<T>(gusto: Features | null, fn: () => T): T {
  if (!gusto) return fn()
  const mano: Mano = { firma: { face: '', tone: '', margine: 0.06, griglia: 4, angolo: 'bl', maxTesti: 2, forza: 0.4, regole: [], storia: [] }, gusto, tools: {}, metodi: {}, sa: { codice: 0 }, opere: [] }
  PILA.push({ id: 'utente', nome: 'tu', mano })
  try { return fn() } finally { PILA.pop() }
}
export function liberta(): number { return 0.3 }
export function gestiDi(): number { return 0 }
