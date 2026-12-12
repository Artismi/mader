/**
 * Guardare e capire: l'occhio composto (eyes/occhio-composto.ts) e il corpo a fungo (mind/fungo.ts) legati alle parole
 * e alla loro descrizione simbolica (reader/descrizione.ts). Tutto a regole, niente modelli.
 *
 *  · guardando un'immagine col suo titolo, l'abitante accende insieme la vista e il senso della cosa (genere, parti,
 *    attributi della descrizione): la cosa lascia due impronte, una solo visiva (per riconoscerla vedendola) e una mista;
 *  · guardando senza titolo, riconosce dalla vista e da lì sa quello che la descrizione dice («ha quattro zampe»);
 *  · immaginando una parola senza vederla, si accendono le cellule del senso: il valore imparato guardando passa alla
 *    parola e alle cose che le somigliano per descrizione (il puledro eredita la paura del cavallo). È l'atteggiamento.
 * I tratti restituiti si possono dare a cervello.percepisci (le chiavi «vista:…» e «vedo:…»).
 */
import { nuovoOcchio, guarda, type Immagine, type Occhio } from '../eyes/occhio-composto'
import { nuovoFungo, glomeruli, proiezione, senti, kenyon, ricorda, riconosci, dopamina, type Fungo } from './fungo'
import { descrizione, descrizioniPronte } from '../reader/descrizione'
import type { Pulsione } from './cervello'
import { art } from '../voice/lingua'
import { impara } from './mente'

export interface Vista { occhio: Occhio; fungo: Fungo }
/** gli occhi e il corpo a fungo di un abitante (l'occhio ha la stessa forma per tutti; il cablaggio del fungo è suo) */
/** l'occhio (stessa forma per tutti) */
export function occhioComune(): Occhio { return (occhioComune_ ??= nuovoOcchio()) }
let occhioComune_: Occhio | null = null
export function nuovaVista(seme: number): Vista { return { occhio: occhioComune(), fungo: nuovoFungo(seme) } }

/**
 * Il senso di una parola come tratti pesati: la cosa stessa come genere (così il puledro, che è un cavallo, condivide
 * il tratto «g:cavallo» col cavallo), i generi sopra (sempre più deboli), le parti, gli attributi, gli aggettivi tipici.
 */
const cacheS = new Map<string, Record<string, number>>()
export function sensoDi(parola: string): Record<string, number> {
  const hit = cacheS.get(parola); if (hit) return hit
  const t = sensoVero(parola); if (descrizioniPronte()) { if (cacheS.size > 20000) cacheS.clear(); cacheS.set(parola, t) } return t
}
function sensoVero(parola: string): Record<string, number> {
  const D = descrizione(parola); const w = parola.toLowerCase()
  const t: Record<string, number> = { [`g:${w}`]: 1 }
  if (!D) return t
  D.catena.slice(0, 4).forEach((g, i) => { t[`g:${g}`] = Math.max(t[`g:${g}`] ?? 0, 0.9 - i * 0.2) })
  for (const p of D.parti.slice(0, 10)) t[`p:${p.parte}`] = p.da ? 0.25 : 0.4
  for (const a of D.attributi.slice(0, 6)) t[`a:${a.tipo}:${a.valore}`] = 0.3
  for (const x of D.tipici.slice(0, 4)) t[`t:${x}`] = 0.3
  return t
}

/** guarda un'immagine (con il nome della cosa, se lo sa): impara le impronte, sente il valore, dice cosa crede di vedere */
export function guardaCosa(V: Vista, img: Immagine, nome?: string, o: { prima?: Immagine; passi?: number } = {}) {
  const g = guarda(V.occhio, img, { passi: o.passi ?? 3, prima: o.prima })
  const pnVista = proiezione(g.sguardi[0].pn)
  const kcVista = kenyon(V.fungo, pnVista)
  const visti = riconosci(V.fungo, kcVista, 3).filter(x => !x.nome.startsWith('senso:'))
  const creduto = nome ?? (visti[0] && visti[0].somiglianza > 0.15 ? visti[0].nome : undefined)
  // vista e senso insieme: è questo che la dopamina lega al valore
  const pn = proiezione(g.sguardi[0].pn, creduto ? glomeruli(sensoDi(creduto)) : null)
  const s = senti(V.fungo, pn)
  if (nome) { ricorda(V.fungo, nome, kcVista); ricorda(V.fungo, `senso:${nome}`, s.kc) }
  const tratti: Record<string, number> = { ...g.tratti }
  if (creduto) tratti[`vedo:${creduto}`] = nome ? 1 : visti[0].somiglianza
  return { tratti, creduto, sicurezza: nome ? 1 : visti[0]?.somiglianza ?? 0, candidati: visti, valenza: s.valenza, valore: s.totale, percorso: g.percorso, impulsi: g.impulsi }
}

/** il corpo dice com'è andata dopo aver guardato (il bisogno calato = premio, cresciuto o ferita = punizione) */
export const sentiPoi = (V: Vista, segnale: Partial<Record<Pulsione, number>>) => dopamina(V.fungo, segnale)

/** immaginare una parola senza vederla: il valore che ha per l'abitante, per pulsione e in tutto */
export function immagina(V: Vista, parola: string) {
  const s = senti(V.fungo, proiezione(null, glomeruli(sensoDi(parola))))
  return { valenza: s.valenza, valore: s.totale }
}

const plurale = (w: string) => w.split(' ').map((x, i) => i ? x : x.replace(/co$/, 'chi').replace(/go$/, 'ghi').replace(/ca$/, 'che').replace(/[oe]$/, 'i').replace(/a$/, 'e')).join(' ')
/** cosa sa dire di quello che vede: il nome creduto e la sua descrizione in breve */
export function diciCosaVedi(V: Vista, img: Immagine): string | null {
  const r = guardaCosa(V, img)
  if (!r.creduto) return null
  const D = descrizione(r.creduto)
  const parti = D?.parti.filter(p => !p.da).slice(0, 4).map(p => typeof p.quantita === 'number' && p.quantita > 1 ? `${p.quantita} ${plurale(p.parte)}` : p.parte) ?? []
  const certo = r.sicurezza > 0.4 ? '' : 'forse '
  return `${certo}${art(r.creduto, 'ind')}${D?.genere ? `, ${art(D.genere, 'ind')}` : ''}${parti.length ? `: ha ${parti.join(', ')}` : ''}${r.valore > 0.05 ? ' — mi piace' : r.valore < -0.05 ? ' — mi mette a disagio' : ''}`
}

/** il valore di una parola per un corpo a fungo, senza vederla (per scegliere di cosa parlare o su cosa lavorare) */
export function valoreParola(F: Fungo, parola: string): number { return senti(F, proiezione(null, glomeruli(sensoDi(parola)))).totale }

/**
 * Dal corpo alla mente: quello che il corpo a fungo ha imparato (il valore delle cose viste e vissute) diventa credenza
 * «x vale», con poca fiducia e la fonte «pelle» (l'istinto: la fonte «corpo» è per le cose provate davvero). Così l'atteggiamento, che nessuno ha scritto, entra nei discorsi: in
 * piazza ognuno lo sostiene o lo difende con le ragioni della sua mente (mente.ts, conversa.ts).
 */
export function credenzeDalCorpo(M: import('./mente').Mente, F: Fungo, parole: string[], g: number, soglia = 0.04): string[] {
  const dette: string[] = []
  for (const w of parole) {
    const v = valoreParola(F, w); if (Math.abs(v) < soglia) continue
    impara(M, { s: w, r: 'vale', o: 'bene' }, Math.tanh(v * 8), 0.35, 'pelle', g); dette.push(w) // una sensazione, non un'esperienza: «lo sento a pelle», non «ci sono passato»
  }
  return dette
}

/** i tratti visivi di una cosa già vista (il suo codice di 64 numeri): luce, contrasto, figure, cielo, moto, bordi, colore */
export function trattiDaPn(pn: number[]): Record<string, number> {
  return { 'vista:luce': pn[56] ?? 0, 'vista:contrasto': pn[57] ?? 0, 'vista:figure': pn[58] ?? 0, 'vista:cielo-sopra': (pn[59] ?? 0.5) * 2 - 1, 'vista:bordi': pn[62] ?? 0, 'vista:blu-verde': (pn[63] ?? 0.5) - 0.5 }
}
