// Il tavolo: l'impalcatura delle decisioni collettive. L'impalcatura fissa *che cosa* si decide (le domande, le opzioni,
// quali geni c'entrano con quali opzioni, le misure del redattore, le poche regole ferme) e *come* si arriva a una
// decisione (a giri, per consenso: hands/assemblea.ts). *Che cosa* si decide lo dicono le menti sedute: ognuna col suo
// gusto (i geni del suo corpo), con la sua memoria (una Beta per opzione, che impara da come sono andate le serie che ha
// deciso), aperta o ostinata secondo il temperamento. Il regista propone e chi tende a imitare lo segue un po' di più.
import type { AgentState } from '../core/types'
import { consensua, type Partecipante } from '../hands/assemblea'
import type { Redazione, Tema, Voce } from '../eyes/redattore'
import type { Affinita } from './brief'
import { campionaBraccio, premiaBraccio } from './bandito'

export interface Tavolo { P: Partecipante[]; regista?: string; nome: (id: string) => string; verbale: string[]; r: () => number; st: AgentState }

const G = (p: Partecipante, k: string) => p.geni[k] ?? 0.5
const memoria = (chi: string, domanda: string) => `${chi}|${domanda}`

/** una domanda al tavolo: ognuno la pesa col suo gusto e la sua memoria; il regista apre e chi imita lo segue un poco */
export function decidi(T: Tavolo, domanda: string, cosa: string, opzioni: string[], aff: Affinita, nomi?: Record<string, string>): string {
  if (!T.P.length) return opzioni[0]
  const mem = new Map(T.P.map(p => [p.id, Object.fromEntries(opzioni.map(k => { const c = campionaBraccio(T.st, memoria(p.id, domanda), k, T.r); return [k, c] }))]))
  const base = (p: Partecipante, k: string) => {
    const m = mem.get(p.id)![k]
    // la memoria pesa di più per chi ha più esperienza di quella domanda; la curiosità premia quello che non ha mai provato
    const esperienza = Math.min(1, m.n / 6)
    return aff(p.geni, p.id, k) + esperienza * 0.5 * (m.v - 0.5) + (m.n === 0 ? 0.06 * G(p, 'curiosita') : 0)
  }
  const reg = T.P.find(p => p.id === T.regista)
  const suaDelRegista = reg ? opzioni.slice().sort((a, b) => base(reg, b) - base(reg, a))[0] : null
  const vuole = (p: Partecipante, k: string) => base(p, k) + (suaDelRegista === k && p.id !== T.regista ? 0.12 * G(p, 'imitazione') + 0.04 : 0)
  const N = nomi ?? Object.fromEntries(opzioni.map(k => [k, k]))
  return consensua(T.P, opzioni, vuole, T.r, N, T.nome, cosa, T.verbale).vince
}

/** dall'esito di una serie (0..1) imparano tutti quelli che erano al tavolo, ognuno nella sua memoria */
export function imparaAlTavolo(st: AgentState, menti: string[] | undefined, scelte: Record<string, string> | undefined, x: number, peso = 1) {
  if (!menti?.length || !scelte) return
  for (const chi of menti) for (const [d, s] of Object.entries(scelte)) premiaBraccio(st, memoria(chi, d), s, x, peso)
}

/** quanto conta un tema del redattore per una mente: l'impalcatura nomina il difetto, il gusto ne decide il peso */
const PESO: Record<Tema, (p: Partecipante) => number> = {
  leggibilita: p => 0.6 + 0.8 * G(p, 'testi'),
  margini: p => 0.6 + 0.8 * G(p, 'ordine'),
  interfaccia: p => 0.5 + 0.6 * G(p, 'ordine'),
  sovrapposizione: p => 0.5 + 0.6 * G(p, 'ordine') + 0.3 * (1 - G(p, 'novita')),
  famiglie: p => 0.4 + 0.9 * G(p, 'ordine'),
  gerarchia: p => 0.5 + 0.8 * G(p, 'testi'),
  allineamento: p => 0.2 + 1.2 * G(p, 'ordine'),
  fuoco: p => 0.4 + 0.8 * G(p, 'contrasto'),
  economia: p => 1.4 - 1.0 * G(p, 'complessita'),
  fusioni: p => 1.2 - 0.8 * G(p, 'novita'),
  respiro: p => 0.4 + 1.0 * G(p, 'vuoto'),
  rumore: p => 1.2 - 0.8 * G(p, 'complessita'),
  vuota: p => 1.3 - 1.0 * G(p, 'vuoto'),
  ripetuta: p => 0.7 + 0.6 * G(p, 'testi') + 0.3 * G(p, 'novita'),
  piastra: p => 0.6 + 0.8 * G(p, 'ordine'),
}
/** chi blocca un difetto duro: chi ci tiene e ha temperamento; le regole ferme le bloccano tutti */
const blocca = (p: Partecipante, v: Voce) => v.ferma || (v.dura && PESO[v.tema](p) * (0.7 + 0.6 * G(p, 'temperamento')) >= 0.85)

export interface GiudizioTavolo extends Redazione { individuali: Record<string, number>; verbale: string[] }
/** il redattore al tavolo: l'impalcatura misura e nomina, ognuno giudica col suo peso; è duro ciò che blocca la
 *  maggioranza (o una regola ferma), la qualità è quella di chi sta in mezzo (la mediana) */
export function giudicaInsieme(T: Tavolo, red: Redazione): GiudizioTavolo {
  if (!T.P.length) return { ...red, individuali: {}, verbale: [] }
  const individuali: Record<string, number> = {}
  for (const p of T.P) individuali[p.id] = Math.max(0, Math.min(1, 1 - red.voci.reduce((s, v) => s + v.peso * PESO[v.tema](p), 0)))
  const duri: string[] = [], verbale: string[] = []
  for (const v of red.voci.filter(v => v.dura)) {
    const chi = T.P.filter(p => blocca(p, v)), no = T.P.filter(p => !blocca(p, v))
    if (v.ferma || chi.length * 2 > T.P.length) { duri.push(v.testo); verbale.push(`${v.ferma ? 'regola ferma' : chi.map(p => T.nome(p.id)).slice(0, 3).join(' e ') + (chi.length > 1 ? ' bloccano' : ' blocca')}: ${v.testo}${no.length && !v.ferma ? ` (${no.map(p => T.nome(p.id)).slice(0, 2).join(' e ')} la lascerebbe${no.length > 1 ? 'ro' : ''} passare)` : ''}`) }
    else if (chi.length) verbale.push(`${chi.map(p => T.nome(p.id)).join(' e ')} non ci sta${chi.length > 1 ? 'nno' : ''} (${v.testo}), ma gli altri la lasciano passare`)
  }
  const q = Object.values(individuali).sort((a, b) => a - b), med = q[Math.floor(q.length / 2)]
  const difetti = [...red.difetti, ...red.voci.filter(v => v.dura && !duri.includes(v.testo)).map(v => v.testo)]
  return { ...red, qualita: Math.max(0, Math.min(1, med - 0.15 * duri.length)), duri, difetti, individuali, verbale }
}

/** una riparazione si tiene se la mediana sale e nessuno ci perde più di un poco (chi ci perde lo dice) */
export function accettaRiparazione(T: Tavolo, prima: GiudizioTavolo, dopo: GiudizioTavolo): { si: boolean; perche: string } {
  if (!T.P.length) return { si: dopo.qualita >= prima.qualita, perche: '' }
  const perde = T.P.filter(p => (dopo.individuali[p.id] ?? 0) < (prima.individuali[p.id] ?? 0) - 0.1)
  const si = dopo.qualita >= prima.qualita && dopo.duri.length <= prima.duri.length && !perde.some(p => G(p, 'temperamento') > 0.6)
  return { si, perche: perde.length ? `${perde.map(p => T.nome(p.id)).join(' e ')} ci perde${perde.length > 1 ? 'no' : ''}${si ? ', ma non blocca' : ' e blocca'}` : 'nessuno ci perde' }
}
