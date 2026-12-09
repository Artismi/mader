// ── il laboratorio condiviso ──
// La sequenza non è più una serie di tavole fatte una per uno: è un banco comune. Chi lavora sceglie cosa fare (dai geni,
// dal gusto, da quello che sul banco manca): chi forgia un elemento o un simbolo, chi interroga il concetto, chi stratifica
// i pezzi degli altri, chi corregge quello che c'è, chi anima. Chi analizza misura ogni pezzo contro la memoria di chi l'ha
// fatto (troppo uguale a sé = banale; troppo lontano = non è più suo), con la banda di ognuno (chi cerca il nuovo la vuole
// più in là). Pubblicare è della collettività: esce solo quello che piace ad almeno due cerchie di gusto diverse.
import type { AgentState, Features } from '../core/types'
import type { AlLavoro } from './mani'
import type { Coreografia, Ingresso, Vita, Uscita, Ordine, Direzione, Ruolo } from '../hands/coreografo'

export type Attivita = 'forgia' | 'interroga' | 'stratifica' | 'correggi' | 'anima' | 'componi'
/** Laban: peso (−1 leggero … +1 forte), tempo (−1 sostenuto … +1 improvviso), spazio (−1 indiretto … +1 diretto), flusso (−1 libero … +1 legato) */
export type Effort = { peso: number; tempo: number; spazio: number; flusso: number }
export type Pezzo = { workId: string; tipo: 'elemento' | 'simbolo' | 'tavola' | 'domanda' | 'correzione' | 'strati'; autore: string; nome: string; genitori: string[]; giorno: number; perche: string; f: Features; credito?: string[] }
export type Banco = { pezzi: Pezzo[]; memoria: Record<string, Features[]> }

const GUSTI = ['densita', 'vuoto', 'contrasto', 'curve', 'diagonali', 'simmetria', 'rumore', 'superfici']
const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x))
const G = (chi: AlLavoro, k: string, d = 0.5) => chi.geni?.[k] ?? d
const gu = (chi: AlLavoro, k: string) => chi.mano.gusto[k] ?? 0.45

export function banco(st: AgentState): Banco {
  const S = st as AgentState & { banco?: Banco }
  return (S.banco ??= { pezzi: [], memoria: {} })
}

/** cosa fa chi arriva al banco: ogni attività ha un peso dai suoi geni e dal suo gusto, e cresce se sul banco manca */
export function scegliAttivita(B: Banco, chi: AlLavoro, r: () => number, o: { i: number; N: number; ruolo: string; prima: boolean; giorno: number; messi?: number }): { att: Attivita; perche: string } {
  const oggi = B.pezzi.filter(p => p.giorno === o.giorno)
  const altrui = B.pezzi.filter(p => p.autore !== chi.id).length
  const elementi = oggi.filter(p => p.tipo === 'elemento' || p.tipo === 'simbolo').length
  const w: Record<Attivita, number> = {
    forgia: (0.3 + 0.5 * G(chi, 'ostinazione') + 0.4 * gu(chi, 'vuoto') + (elementi < 2 ? 0.6 : 0)) * ((o.messi ?? 0) >= 3 ? 0.35 : 1),
    // comporre dai messi da parte: la via principale quando ci sono elementi fatti con cura da più mani
    componi: (o.messi ?? 0) >= 3 ? 1.2 + 0.6 * G(chi, 'ordine') + 0.4 * G(chi, 'imitazione') + 0.3 * gu(chi, 'simmetria') : 0,
    interroga: 0.2 + 0.6 * G(chi, 'curiosita') + 0.3 * G(chi, 'novita') + (['domanda', 'parola', 'silenzio'].includes(o.ruolo) ? 0.8 : 0),
    stratifica: altrui >= 2 ? 0.2 + 0.5 * G(chi, 'imitazione') + 0.5 * gu(chi, 'densita') + (elementi >= 2 ? 0.5 : 0) : 0,
    correggi: o.prima ? 0 : 0.15 + 0.6 * G(chi, 'ordine') + 0.3 * (1 - G(chi, 'novita')),
    anima: 0.2 + 0.5 * G(chi, 'temperamento') + 0.3 * gu(chi, 'curve') + 0.2 * gu(chi, 'diagonali'),
  }
  if (o.i === 0) { w.correggi = 0; w.stratifica *= 0.3 } // la copertina non nasce da una correzione
  const tot = Object.values(w).reduce((a, b) => a + b, 0)
  let x = r() * tot, att: Attivita = 'forgia'
  for (const [k, v] of Object.entries(w) as [Attivita, number][]) if ((x -= v) <= 0) { att = k; break }
  const forte = (Object.entries(w) as [Attivita, number][]).sort((a, b) => b[1] - a[1])[0][0]
  const perche = att === 'forgia' ? (elementi < 2 ? 'sul banco mancano elementi' : 'ostinazione, ama il vuoto')
    : att === 'interroga' ? 'è curioso del concetto' : att === 'stratifica' ? `ci sono ${altrui} pezzi degli altri da mettere insieme`
      : att === 'correggi' ? 'ama l\'ordine: rimette a posto quello che c\'è' : att === 'componi' ? `ci sono ${o.messi} elementi messi da parte` : 'ha temperamento: vuole che si muova'
  return { att, perche: att === forte ? perche : `${perche} (non è la sua cosa più forte: prova)` }
}

/** Laban dal corpo e dal gusto: chi ha contrasto pesa, chi ha temperamento è improvviso, chi ha ordine è diretto e legato */
export function effortDi(chi: AlLavoro): Effort {
  return {
    peso: cl(2 * gu(chi, 'contrasto') - 1 + 0.4 * (gu(chi, 'densita') - gu(chi, 'vuoto')), -1, 1),
    tempo: cl(2 * G(chi, 'temperamento') - 1 + 0.3 * (gu(chi, 'diagonali') - gu(chi, 'curve')), -1, 1),
    spazio: cl(G(chi, 'ordine') - G(chi, 'curiosita') + 0.5 * (gu(chi, 'simmetria') - 0.5), -1, 1),
    flusso: cl(2 * G(chi, 'ordine') - 1 - 0.4 * (gu(chi, 'rumore') - 0.5), -1, 1),
  }
}
export const mediaEffort = (es: Effort[]): Effort | undefined => es.length ? {
  peso: es.reduce((a, e) => a + e.peso, 0) / es.length, tempo: es.reduce((a, e) => a + e.tempo, 0) / es.length,
  spazio: es.reduce((a, e) => a + e.spazio, 0) / es.length, flusso: es.reduce((a, e) => a + e.flusso, 0) / es.length,
} : undefined
export function descriviEffort(e: Effort): string {
  const s = (x: number, a: string, b: string) => Math.abs(x) < 0.15 ? '' : x < 0 ? a : b
  return [s(e.peso, 'leggero', 'forte'), s(e.tempo, 'sostenuto', 'improvviso'), s(e.spazio, 'indiretto', 'diretto'), s(e.flusso, 'libero', 'legato')].filter(Boolean).join(', ') || 'neutro'
}

/** l'Effort sopra i verbi del coreografo: ogni ruolo cambia ingresso, vita, uscita, ampiezza, ritardi e direzione */
export function applicaEffort(c: Coreografia, e: Effort): void {
  for (const ru of Object.keys(c.gesti) as Ruolo[]) {
    const g = c.gesti[ru]
    g.ampiezza = cl(g.ampiezza * 0.4 + 0.6 * (0.55 + 0.45 * e.peso), 0.1, 1)
    g.lag = cl(g.lag * 0.4 + 0.6 * (0.5 - 0.5 * e.tempo))
    g.sfalsa = cl(g.sfalsa * 0.4 + 0.6 * (0.5 - 0.4 * e.tempo + 0.3 * (1 - e.flusso) / 2))
    if (ru !== 'linea' && ru !== 'testo') g.ingresso = (e.peso > 0.3 ? (e.tempo > 0 ? 'cadi' : 'componi') : e.peso < -0.3 ? (e.tempo > 0 ? 'appari' : 'cresci') : g.ingresso) as Ingresso
    if (ru !== 'testo') g.vita = (e.flusso > 0.4 ? (e.tempo > 0.3 ? 'vibra' : 'fermo') : e.flusso < -0.4 ? (e.spazio < 0 ? 'orbita' : 'scivola') : e.spazio < -0.3 ? 'ondeggia' : e.peso < -0.3 ? 'respira' : g.vita) as Vita
    g.uscita = (e.tempo > 0.4 ? 'via' : e.tempo < -0.4 ? 'sfalda' : e.flusso > 0.5 ? 'resta' : g.uscita) as Uscita
    g.ordine = (e.spazio > 0.4 ? 'grandezza' : e.spazio < -0.4 ? 'caso' : g.ordine) as Ordine
    g.direzione = (e.spazio > 0.4 ? (ru === 'figura' ? 'centro' : 'asse') : e.spazio < -0.4 ? 'lati' : g.direzione) as Direzione
  }
}

// ── chi analizza: la novità contro la memoria di chi l'ha fatto ──
const dist = (a: Features, b: Features) => { let s = 0, n = 0; for (const k of Object.keys(a)) if (typeof a[k] === 'number' && typeof b[k] === 'number' && isFinite(a[k]) && isFinite(b[k])) { s += (a[k] - b[k]) ** 2; n++ } return n ? Math.sqrt(s / n) : 0 }
/** la banda di Wundt di ognuno: sotto è banale (rifà sé stesso), sopra non lo riconosce più. Chi ha novità la sposta in alto */
export function bandaDi(chi: AlLavoro): [number, number] { const n = G(chi, 'novita'); return [0.25 + 0.35 * n, 1.6 + 1.4 * n] }
export function analizza(B: Banco, chi: AlLavoro, f: Features): { d: number; banda: [number, number]; esito: 'banale' | 'suo' | 'estraneo' | 'primo' } {
  const mia = B.memoria[chi.id] ?? []
  const banda = bandaDi(chi)
  if (mia.length < 2) return { d: 1, banda, esito: 'primo' }
  // la scala: quanto sono lontani tra loro i pezzi recenti di tutti (così la banda non dipende dalle unità delle misure)
  const tutti = Object.values(B.memoria).flat().slice(-40)
  let s = 0, n = 0
  for (let i = 0; i < tutti.length; i++) for (let j = i + 1; j < tutti.length; j += 3) { s += dist(tutti[i], tutti[j]); n++ }
  const scala = n ? s / n : 1
  const d = Math.min(...mia.slice(-12).map(m => dist(f, m))) / (scala || 1)
  return { d, banda, esito: d < banda[0] ? 'banale' : d > banda[1] ? 'estraneo' : 'suo' }
}

// ── la pubblicazione è della collettività ──
/** la cerchia di gusto di ognuno: il tratto in cui è più sé stesso */
export const cerchiaDi = (chi: { mano: { gusto: Features } }) => GUSTI.slice().sort((a, b) => Math.abs((chi.mano.gusto[b] ?? 0.45) - 0.45) - Math.abs((chi.mano.gusto[a] ?? 0.45) - 0.45))[0]
const piace = (gusto: Features, f: Features) => { let s = 0, n = 0; for (const k of GUSTI) if (typeof f[k] === 'number' && typeof gusto[k] === 'number') { s += Math.abs(f[k] - gusto[k]); n++ } return n ? 1 - s / n : 0.5 }
export type Votante = { id: string; nome: string; mano: { gusto: Features }; curiosita: number }
/** chi vota: chi gli piace, e di quali cerchie. Esce se piace ad almeno due cerchie diverse */
/** giudica: il suo occhio (true se gli piace davvero, rispetto a come giudica di solito); senza, i numeri del gusto */
export function credito(votanti: Votante[], autore: string, f: Features, giudica?: (v: Votante) => boolean): { cerchie: string[]; chi: string[]; esce: boolean; si: Votante[] } {
  const si = votanti.filter(v => v.id !== autore && (giudica ? giudica(v) : piace(v.mano.gusto, f) >= 0.86 - 0.1 * v.curiosita))
  const cerchie = [...new Set(si.map(cerchiaDi))]
  return { cerchie, chi: si.map(v => v.nome), esce: cerchie.length >= 2, si }
}

export function deposita(B: Banco, p: Pezzo): void {
  B.pezzi = [...B.pezzi, p].slice(-160)
  const m = (B.memoria[p.autore] ??= []); m.push(p.f); if (m.length > 24) m.splice(0, m.length - 24)
}
/** i pezzi degli altri da stratificare: quelli fatti a mano propria (elementi, simboli), preferiti se di un'altra cerchia */
export function pezziDaStratificare(B: Banco, chi: AlLavoro, r: () => number, quanti: number, evita?: Set<string>): Pezzo[] {
  const mia = cerchiaDi(chi)
  // un pezzo già messo dentro un'altra tavola di questa sequenza non si rimette: la sequenza diventerebbe una tavola sola
  const c = B.pezzi.filter(p => p.autore !== chi.id && !evita?.has(p.workId) && !evita?.has(`a:${p.autore}`)).slice(-30).map(p => ({ p, w: (p.tipo === 'elemento' || p.tipo === 'simbolo' ? 2 : 1) * (p.credito?.some(x => x !== mia) ? 1.5 : 1) * r() }))
  return c.sort((a, b) => b.w - a.w).slice(0, quanti).map(x => x.p)
}
