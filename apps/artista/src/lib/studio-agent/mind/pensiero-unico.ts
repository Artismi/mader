/**
 * Il pensiero unico: una cosa pensata a tutti i livelli insieme, da un abitante, col suo cervello. Non sostituisce niente
 * (le capacità di prima restano dove sono e funzionano da sole): le lega in un solo ragionamento.
 *
 *  · concettuale: il genere e i generi sopra (lessico + enciclopedia);
 *  · semantico e relazionale: com'è fatta (parti con quantità e posto), di cosa, dove sta, a cosa serve, a cosa somiglia
 *    (reader/descrizione.ts), e le sue credenze su quella cosa (mind/mente.ts);
 *  · visivo e immaginifico: l'immagine mentale (mind/immagine.ts), guardata con gli occhi composti e riconosciuta dal
 *    corpo a fungo («mi ricorda un lampione»);
 *  · musicale e ritmico: un motivo dalla cosa, con corrispondenze tra sensi che hanno una fonte:
 *      valenza → modo (maggiore se piace, minore se no: Hevner 1935; Juslin e Laukka 2003),
 *      eccitazione → tempo (Juslin e Laukka 2003),
 *      grandezza → registro (grande = grave: Spence 2011, rassegna delle corrispondenze crossmodali),
 *      forma tonda o spigolosa → timbro morbido o aspro (bouba/kiki: Köhler 1929; Ramachandran e Hubbard 2001),
 *      numero di parti → pulsazioni di un ritmo euclideo (Toussaint 2005);
 *  · dinamico: se la cosa si muove (animali, veicoli, verbi di moto nella descrizione) e con che energia;
 *  · rappresentativo e valutativo: il valore per lui adesso (individuo.ts: fungo × bisogni + credenze) e quanto è acceso.
 * Ne esce una salienza (quanto il pensiero vuole lo spazio di lavoro), una frase che lo dice a tutti i livelli, e i pezzi
 * che servono alle mani (l'immagine per disegnare, il motivo per suonare).
 */
import { descrizione } from '../reader/descrizione'
import { chiave, frase as fraseMente, type Mente } from './mente'
import { cervelloDi, type StatoAbitante } from './individuo'
import { immagina, formeCaricate, type ImmagineMentale } from './immagine'
import type { Vista } from './guardare'
import type { Spazio } from './spazio'
import { aggiorna } from './spazio'
import { art, genere as genereDi } from '../voice/lingua'
const IRR: Record<string, string> = { ala: 'ali', uovo: 'uova', dito: 'dita', osso: 'ossa', braccio: 'braccia', mano: 'mani', orecchio: 'orecchie', ginocchio: 'ginocchia', labbro: 'labbra', paio: 'paia' }
const plurale = (w: string) => IRR[w] ?? w.split(' ').map((x, i) => i ? x : x.replace(/co$/, 'chi').replace(/go$/, 'ghi').replace(/ca$/, 'che').replace(/[oe]$/, 'i').replace(/a$/, 'e')).join(' ')

export interface Motivo { modo: 'maggiore' | 'minore'; bpm: number; registro: 'grave' | 'medio' | 'acuto'; timbro: 'morbido' | 'aspro'; ritmo: number[]; pulsazioni: number; passi: number }
export interface Pensiero {
  parola: string
  concetto: { genere: string | null; catena: string[] }
  relazioni: { parti: string[]; attributi: string[]; dove?: string; serve?: string; somiglia?: string }
  credenze: string[]
  immagine: { pezzi: number; lingua: string; ricorda?: string; da?: string; pensiero?: ImmagineMentale['pensiero'] } | null
  suono: Motivo
  dinamica: { si_muove: boolean; energia: number }
  valore: number; eccitazione: number
  /** quanto il pensiero vuole lo spazio di lavoro */
  forza: number
  /** il pensiero detto, a tutti i livelli */
  frase: string
}

/** ritmo euclideo E(k, n): k colpi distribuiti il più possibile uguali su n passi (algoritmo di Bjorklund, Toussaint 2005) */
export function euclideo(k: number, n: number): number[] {
  const out: number[] = []; let b = 0
  for (let i = 0; i < n; i++) { b += k; if (b >= n) { b -= n; out.push(1) } else out.push(0) }
  return out
}
const MOTO = /\b(corr|vol|nuot|cammin|galopp|salt|striscia|si muov|trasport|viaggi|ruot|gir)\w*/i

/** pensare una cosa a tutti i livelli, col cervello di chi la pensa */
export function pensa(id: string, store: StatoAbitante & { immagini?: ImmagineMentale['pensiero'][] }, parola: string, o: { mente?: Mente | null; vista?: Vista | null; r: () => number }): Pensiero {
  const w = parola.toLowerCase(), D = descrizione(w), C = cervelloDi(id, store, o.mente)
  const valore = C.valuta(w), eccitazione = C.eccitazione()
  // concetto e relazioni
  const parti = (D?.parti ?? []).filter(p => !p.da || p.fonte === 'regola').slice(0, 4).map(p => `${typeof p.quantita === 'number' && p.quantita > 1 ? p.quantita + ' ' + plurale(p.parte) : p.parte}${p.dove ? ` (${/^(in|sul|sulla|sui|nel|nella|al|alla|ai|lungo|tra|sopra|sotto)\b/.test(p.dove) ? '' : 'su '}${p.dove})` : ''}`)
  const attributi = (D?.attributi ?? []).filter(a => !a.da && a.tipo !== 'famiglia').slice(0, 3).map(a => a.tipo === 'misura' ? `${a.valore} ${a.numero}${a.unita}` : a.valore)
  // credenze sue su questa cosa
  const credenze = o.mente ? Object.entries(o.mente.cr).filter(([k]) => k.startsWith(w + '|')).sort((a, b) => Math.abs(b[1].w) * b[1].c - Math.abs(a[1].w) * a[1].c).slice(0, 2).map(([k, x]) => { const [s, r, ob] = k.split('|'); return fraseMente({ s, r: r as never, o: ob }, x.w, o.r) }) : []
  // l'immagine mentale, guardata
  const F = formeCaricate()
  const m = F ? immagina(F, w, o.vista ?? null) : null
  const immagine = m ? { pezzi: m.pezzi.length, lingua: m.lingua, ricorda: m.riconosciuto && m.riconosciuto.nome !== w && m.riconosciuto.somiglianza > 0.2 ? m.riconosciuto.nome : undefined, da: m.da, pensiero: m.pensiero } : null
  if (m) store.immagini = [...(store.immagini ?? []).filter(x => x.p !== m.pensiero.p), m.pensiero].slice(-12)
  // dinamica
  const testo = [...(D?.funzioni ?? []), ...(D?.definizioni.map(d => d.testo) ?? [])].join(' ')
  const animato = /mammifer|uccell|pesc|insett|rettil|animal|veicol/.test([w, ...(D?.catena ?? [])].join(' '))
  const si_muove = animato || MOTO.test(testo)
  // suono: le corrispondenze tra i sensi
  const tonda = m ? m.pezzi.filter(p => p.tipo === 'palla').length / Math.max(1, m.pezzi.length) : 0.5
  const taglia = (D?.attributi ?? []).find(a => a.tipo === 'taglia')?.valore ?? ''
  const grande = /grand|gross|enorm|gigant|alt/.test(taglia) || /mammifer|albero|edificio|torre|montagn|cavall|elefant|giraff/.test([w, ...(D?.catena ?? [])].join(' '))
  const piccolo = /piccol|minuscol|mini/.test(taglia) || /insett|uccell|fiore|seme/.test([w, ...(D?.catena ?? [])].join(' '))
  const pulsazioni = Math.max(2, Math.min(7, Math.max(m?.pezzi.length ?? 0, (D?.parti.length ?? 0) - 1, 3))), passi = m?.pezzi.some(p => p.doppio) ? 8 : 12
  const suono: Motivo = {
    modo: valore >= 0 ? 'maggiore' : 'minore',
    bpm: Math.round(60 + 100 * eccitazione + (si_muove ? 20 : 0)),
    registro: grande ? 'grave' : piccolo ? 'acuto' : 'medio',
    timbro: tonda >= 0.5 ? 'morbido' : 'aspro',
    ritmo: euclideo(pulsazioni, passi), pulsazioni, passi,
  }
  const livelli = [D?.genere, parti.length, credenze.length, immagine, true, si_muove].filter(Boolean).length
  const forza = Math.min(1.5, Math.abs(valore) * 1.5 + eccitazione * 0.4 + livelli * 0.08)
  // la frase: un solo pensiero che passa per tutti i livelli
  const fem = genereDi(w).g === 'f', ag = (x: string) => fem ? x.replace(/o$/, 'a') : x, lo = fem ? 'la' : 'lo'
  const pz: string[] = []
  pz.push(`${capo(art(w, 'det'))}${D?.genere ? `: ${art(D.genere, 'ind')}` : ''}${parti.length ? `, con ${parti.join(', ')}` : ''}${attributi.length ? `; ${attributi.join(', ')}` : ''}`)
  if (immagine) pz.push(`${lo} vedo in ${immagine.pezzi} ${immagine.pezzi === 1 ? 'pezzo' : 'pezzi'}${immagine.ricorda ? `, come ${art(immagine.ricorda, 'ind')}` : ''}`)
  if (credenze.length) pz.push(credenze[0])
  pz.push(`${si_muove ? 'si muove, ' : ''}${lo} sento ${suono.registro === 'grave' ? 'grave' : suono.registro === 'acuto' ? 'acut' + (fem ? 'a' : 'o') : 'a mezza voce'}, ${ag(suono.timbro)}, in ${suono.modo}, ${suono.pulsazioni} colpi su ${suono.passi}`)
  if (Math.abs(valore) > 0.05) pz.push(valore > 0 ? 'mi fa bene pensarci' : 'mi mette a disagio')
  return { parola: w, concetto: { genere: D?.genere ?? null, catena: D?.catena.slice(0, 3) ?? [] }, relazioni: { parti, attributi, dove: D?.luoghi[0], serve: D?.funzioni[0], somiglia: D?.somiglianze[0] }, credenze, immagine, suono, dinamica: { si_muove, energia: eccitazione }, valore, eccitazione, forza, frase: pz.join('; ') + '.' }
}
const capo = (t: string) => (t ? t[0].toUpperCase() + t.slice(1) : t)

/** il pensiero entra in gara nello spazio di lavoro (spazio.ts), con la sua forza; il resto lo fa lo spazio */
export function nelloSpazio(S: Spazio | undefined, g: number, P: Pensiero): Spazio {
  return aggiorna(S, g, [{ k: 'pensiero:' + P.parola, tipo: 'pensiero', forza: P.forza, perché: P.frase, da: g, irrisolto: Math.abs(P.valore) > 0.3 }])
}

/** il pensiero è già stato fatto oggi? (per non rifarlo a ogni ora) */
export function giaPensato(store: { pensieri?: { p: string; g: number }[] }, parola: string, g: number) { return !!store.pensieri?.some(x => x.p === parola && x.g === g) }
export function ricordaPensiero(store: { pensieri?: { p: string; g: number; f: string }[] }, P: Pensiero, g: number) { store.pensieri = [...(store.pensieri ?? []).filter(x => x.p !== P.parola), { p: P.parola, g, f: P.frase }].slice(-20) }

// il valore della credenza come numero, per chi vuole confrontare
export const credenzaVale = (M: Mente | null | undefined, w: string) => M?.cr[chiave({ s: w, r: 'vale', o: 'bene' })]?.w ?? 0
