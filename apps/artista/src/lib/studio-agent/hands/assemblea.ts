// L'assemblea del reel. Prima di girare, chi ha fatto le tavole di oggi e chi cura si mettono intorno al tavolo (come la
// riunione: mind/riunione). Non c'è un modo fisso di fare un reel: tutte le mani che la città ha per far muovere le cose
// sono sul tavolo, e ognuno le vuole secondo la sua mano (i geni del suo corpo: vuoto, contrasto, curiosità, codice,
// temperamento, testi…).
//  - Prima si decide COME: o uno dei modi interi che ci sono già (tavole animate, coreografo, montaggio a inquadrature,
//    regia di carte), o il reel A STRATI, dove ogni tavola la anima chi l'ha fatta con la mano che preferisce, e gli altri
//    ci mettono sopra la loro, a quattro o sei mani;
//  - poi la MUSICA, che compongono loro, sempre: un brano intero (suono/opera), con un tema che torna, le voci che si
//    rispondono e una fine vera. Non si prende un brano già fatto né una canzone letta da un indirizzo: si decide che
//    carattere avrà (cantato, da ballare, quieto, a dialogo) per consenso, a giri di parola (chi propone, chi obietta, chi
//    si lascia convincere), e il verbale lo racconta; poi lo scrivono e lo suonano insieme;
//  - le mani a strati: la TAVOLA che si costruisce (hands/animata), l'INCHIOSTRO che rivela prima i neri, la FIGURA di
//    sabbia che la musica disegna su una lastra che vibra (suono/figura: Chladni, Kirchhoff), il CAMPO dei modi della
//    musica in potenza (le linee nodali dei suoi numeri), la PAROLA che respira col volume, il RITMO che pulsa sugli
//    attacchi. Chi aggiunge una mano sceglie anche come si fonde (moltiplica, schiarisce, sovrappone) e quanto pesa.
// Niente è deciso prima e nessuno decide per gli altri: le propensioni vengono dai geni, le scelte dal dialogo, e chi sa fare
// una mano la insegna a chi la vuole usare.
import { Muxer, ArrayBufferTarget } from 'mp4-muxer'
import type { Sheet } from './sheet'
import { flatten } from './sheet'
import { animazioneACaso, pianoTavola, disegnaTavola, rigeneratore } from './animata'
import { renderFx, fxPadding } from '@/components/studio/fx/render'
import { newFx, type FxEntry, type FxId } from '@/components/studio/fx/catalog'
import { TEXT_STYLES } from '@/components/studio/fx/text-styles'
import { ensureFont } from '@/components/studio/libraries/font-loader'
import { riunisci, type OperaIn, type Persona } from '../mind/riunione'
import { wavDi, type Musicista } from '../suono/insieme'
import { componiOpera, CARATTERI, type Carattere } from '../suono/opera'
import { cervelloRegistrato } from '../mind/individuo'
import { leggi, figura as campoPotenza, type Spettro } from '../suono/potenza'
import { figuraDi, disegnaFigura, MATERIALI, picchi, vibrazione, modi, type Lastra } from '../suono/figura'
import { stileAttivo } from './stile'
import { FACES } from '@/components/studio/genera/fonts'

export type Partecipante = { id: string; nome: string; geni: Record<string, number>; interessi: Record<string, number> }
export const MANI = ['tavola', 'inchiostro', 'figura', 'campo', 'parola', 'ritmo'] as const
export type Mano = typeof MANI[number]
/** la musica la compongono sempre loro: si decide il carattere del brano */
export const MUSICHE = CARATTERI
export type Musica = Carattere
export const MODI = ['strati', 'tavole', 'coreografo', 'montaggio', 'regia'] as const
export type Modo = typeof MODI[number]
export type Strato = { mano: Mano; chi: string; fondi: GlobalCompositeOperation; alfa: number }
export type Decisione = { modo: Modo; musica: Musica; ordine: number[]; frasi: string[]; titolo: string; sezioni: { chi: string; strati: Strato[] }[]; lastra: Lastra; verbale: string[]; testo: boolean }

const G = (p: Partecipante, k: string) => p.geni[k] ?? 0.5
// quanto ognuno vuole ogni cosa: dai geni della sua mano (dichiarato, non tarato)
const VUOLE_MODO: Record<Modo, (p: Partecipante, n: number) => number> = {
  strati: (p, n) => 0.3 + G(p, 'curiosita') * 0.35 + G(p, 'novita') * 0.3 + Math.min(0.3, n * 0.06),
  tavole: p => 0.2 + G(p, 'vuoto') * 0.45 + (1 - G(p, 'temperamento')) * 0.2,
  coreografo: p => 0.15 + G(p, 'temperamento') * 0.35 + G(p, 'complessita') * 0.3,
  montaggio: p => 0.15 + G(p, 'forza') * 0.35 + G(p, 'contrasto') * 0.3,
  regia: p => 0.15 + G(p, 'ordine') * 0.4 + G(p, 'testi') * 0.25,
}
const VUOLE_MUSICA: Record<Musica, (p: Partecipante, n: number) => number> = {
  canto: p => 0.25 + G(p, 'ordine') * 0.25 + G(p, 'testi') * 0.2 + (1 - G(p, 'novita')) * 0.15,
  danza: p => 0.15 + G(p, 'temperamento') * 0.35 + G(p, 'forza') * 0.3,
  quiete: p => 0.15 + G(p, 'vuoto') * 0.4 + (1 - G(p, 'temperamento')) * 0.3,
  dialogo: (p, n) => 0.15 + G(p, 'curiosita') * 0.3 + G(p, 'imitazione') * 0.2 + Math.min(0.3, n * 0.06),
}
const VUOLE_MANO: Record<Mano, (p: Partecipante) => number> = {
  tavola: p => 0.35 + G(p, 'vuoto') * 0.3 + (1 - G(p, 'novita')) * 0.25,
  inchiostro: p => 0.2 + G(p, 'contrasto') * 0.4 + (1 - G(p, 'saturazione')) * 0.2 + G(p, 'studio') * 0.2,
  figura: p => 0.2 + G(p, 'curiosita') * 0.35 + G(p, 'complessita') * 0.25 + G(p, 'codice') * 0.2,
  campo: p => 0.15 + G(p, 'complessita') * 0.3 + G(p, 'ordine') * 0.3 + G(p, 'codice') * 0.25,
  parola: p => 0.05 + G(p, 'testi') * 0.7,
  ritmo: p => 0.1 + G(p, 'temperamento') * 0.45 + G(p, 'forza') * 0.3,
}
const NOMI_MANO: Record<Mano, string> = { tavola: 'la tavola che si costruisce', inchiostro: 'l\'inchiostro che rivela', figura: 'la sabbia che la musica disegna', campo: 'il campo dei numeri della musica', parola: 'la parola che respira', ritmo: 'il ritmo che pulsa' }
const NOMI_MUSICA: Record<Musica, string> = { canto: 'un brano cantato, con un tema che torna', danza: 'un brano da ballare', quiete: 'un brano quieto', dialogo: 'un brano a dialogo, con gli assoli a turno' }
const NOMI_MODO: Record<Modo, string> = { strati: 'il reel a strati, ognuno con la sua mano', tavole: 'le tavole animate intere', coreografo: 'il coreografo', montaggio: 'il montaggio a inquadrature', regia: 'la regia di carte' }

/** il voto: ognuno dà le sue preferenze (più netto chi ha più temperamento), si sommano; vince la più votata */
function vota<K extends string>(P: Partecipante[], scelte: readonly K[], vuole: (p: Partecipante, k: K) => number, r: () => number) {
  const tot = Object.fromEntries(scelte.map(k => [k, 0])) as Record<K, number>, primo: Record<string, K> = {}
  for (const p of P) { const t = 2 + G(p, 'temperamento') * 6, v = scelte.map(k => Math.exp(t * (vuole(p, k) + (r() - 0.5) * 0.2)))
    const s = v.reduce((a, b) => a + b, 0); scelte.forEach((k, i) => (tot[k] += v[i] / s)); primo[p.id] = scelte[v.indexOf(Math.max(...v))] }
  const vince = scelte.slice().sort((a, b) => tot[b] - tot[a])[0]
  return { vince, primo, tot }
}

/** il consenso, non il voto: si parla a giri. Ognuno propone quello che gli sta più a cuore; chi è aperto si sposta un
 *  poco verso quello che propongono gli altri, chi ha temperamento tiene il punto e obietta. Si chiude quando c'è una
 *  proposta che nessuno rifiuta (chi non è convinto ma non blocca si fa da parte); se dopo quattro giri non c'è, si
 *  prende quella che scontenta meno chi è più scontento. Nessuno decide per gli altri. */
export function consensua<K extends string>(P: Partecipante[], scelte: readonly K[], vuole: (p: Partecipante, k: K) => number, r: () => number, nomi: Record<K, string>, nome: (id: string) => string, cosa: string, verbale: string[]) {
  const pref = new Map(P.map(p => [p.id, Object.fromEntries(scelte.map(k => [k, vuole(p, k) + (r() - 0.5) * 0.15])) as Record<K, number>]))
  const top = (id: string) => scelte.slice().sort((a, b) => pref.get(id)![b] - pref.get(id)![a])[0]
  const soglia = (p: Partecipante) => 0.12 + (1 - G(p, 'temperamento')) * 0.25 // quanto lontano dal suo meglio accetta ancora
  const rifiuta = (p: Partecipante, k: K) => pref.get(p.id)![k] < pref.get(p.id)![top(p.id)] - soglia(p)
  const righe: string[] = []
  let scelta: K | null = null
  for (let giro = 1; giro <= 4 && !scelta; giro++) {
    const proposte = new Map<K, string[]>(); for (const p of P) { const k = top(p.id); proposte.set(k, [...(proposte.get(k) ?? []), nome(p.id)]) }
    if (giro === 1) righe.push(`${cap(cosa)}: ${[...proposte.entries()].map(([k, chi]) => `${chi.join(' e ')} ${chi.length > 1 ? 'propongono' : 'propone'} ${nomi[k]}`).join('; ')}`)
    // una proposta che nessuno rifiuta: tra quelle sul tavolo, la più condivisa
    const ok = [...proposte.keys()].filter(k => !P.some(p => rifiuta(p, k))).sort((a, b) => P.reduce((s, p) => s + pref.get(p.id)![b], 0) - P.reduce((s, p) => s + pref.get(p.id)![a], 0))
    if (ok.length) { scelta = ok[0]; break }
    // le obiezioni, e chi si sposta: aperto chi ha poco temperamento e chi tende a imitare; l'ostinato resta dov'è
    const obiez = P.flatMap(p => [...proposte.keys()].filter(k => rifiuta(p, k)).map(k => ({ p, k }))).slice(0, 2)
    for (const { p, k } of obiez) righe.push(`${nome(p.id)} non ci sta su ${nomi[k]}`)
    const media = Object.fromEntries(scelte.map(k => [k, P.reduce((s, p) => s + pref.get(p.id)![k], 0) / P.length])) as Record<K, number>
    for (const p of P) { const ap = (1 - G(p, 'temperamento')) * 0.35 + G(p, 'imitazione') * 0.25 + 0.05, m = pref.get(p.id)!, prima = top(p.id)
      for (const k of scelte) m[k] += (media[k] - m[k]) * ap
      if (top(p.id) !== prima) righe.push(`${nome(p.id)} cambia idea: ${nomi[top(p.id)]}`) }
  }
  const forzata = !scelta
  if (!scelta) scelta = scelte.slice().sort((a, b) => Math.min(...P.map(p => pref.get(p.id)![b] - pref.get(p.id)![top(p.id)])) - Math.min(...P.map(p => pref.get(p.id)![a] - pref.get(p.id)![top(p.id)])))[0]
  const daParte = P.filter(p => top(p.id) !== scelta).map(p => nome(p.id))
  righe.push(forzata ? `Non si arriva a un sì pieno: si sceglie ${nomi[scelta]}, che non scontenta troppo nessuno${daParte.length ? ` (${daParte.join(', ')} ${daParte.length > 1 ? 'si fanno' : 'si fa'} da parte)` : ''}`
    : `Ci si accorda: ${nomi[scelta]}${daParte.length ? ` (per ${daParte.join(' e ')} non è il meglio, ma non ${daParte.length > 1 ? 'bloccano' : 'blocca'})` : ', tutti d\'accordo'}`)
  verbale.push(righe.join('. ') + '.')
  return { vince: scelta, primo: Object.fromEntries(P.map(p => [p.id, top(p.id)])) as Record<string, K> }
}

export function assemblea(o: { partecipanti: Partecipante[]; fogli: Sheet[]; autori: (string | undefined)[]; temi: string[]; voti: number[]; titolo: string; possibili?: Modo[]; r: () => number }): Decisione {
  const { r } = o, P = o.partecipanti.filter((p, i, l) => l.findIndex(q => q.id === p.id) === i), n = P.length, verbale: string[] = []
  const nome = (id: string) => P.find(p => p.id === id)?.nome ?? id
  verbale.push(`Al tavolo in ${n}: ${P.map(p => p.nome).join(', ')}.`)
  const racconta = <K extends string>(cosa: string, v: { vince: K; primo: Record<string, K> }, nomi: Record<K, string>) => {
    const per = new Map<K, string[]>(); for (const [id, k] of Object.entries(v.primo) as [string, K][]) per.set(k, [...(per.get(k) ?? []), nome(id)])
    verbale.push(`${cap(cosa)}: ${[...per.entries()].map(([k, chi]) => `${chi.join(' e ')} ${chi.length > 1 ? 'vogliono' : 'vuole'} ${nomi[k]}`).join('; ')}. Passa ${nomi[v.vince]}.`) }
  const possibili = (o.possibili ?? [...MODI]) as Modo[]
  // (il voto e il suo racconto restano qui sotto, non si usano più: si decide per consenso)
  void vota; void racconta
  const vm = possibili.length === 1 ? { vince: possibili[0] } : consensua(P, possibili, (p, k) => VUOLE_MODO[k](p, n), r, NOMI_MODO, nome, 'come', verbale)
  const vs = consensua(P, MUSICHE, (p, k) => VUOLE_MUSICA[k](p, n), r, NOMI_MUSICA, nome, 'la musica', verbale)
  // l'ordine e le frasi: la riunione (chi porta cosa, il filo dei legami tra i temi)
  const opere: OperaIn[] = o.fogli.map((_, i) => ({ id: String(i), chi: o.autori[i] ?? P[i % n].id, nome: nome(o.autori[i] ?? P[i % n].id), tema: o.temi[i] ?? o.titolo, parte: '', voto: o.voti[i] ?? 0.5, img: '' }))
  const persone: Persona[] = P.map(p => ({ chi: p.id, nome: p.nome, gusto: p.geni, interessi: p.interessi }))
  let ordine = o.fogli.map((_, i) => i), frasi = o.fogli.map(() => ''), titolo = o.titolo
  try { const D = riunisci(opere.map(x => ({ ...x, chi: x.id + ':' + x.chi })), persone.map(p => p), r, { quante: o.fogli.length })
    if (D.passi.length === o.fogli.length) { ordine = D.passi.map(x => +x.opera.id); frasi = D.passi.map(x => x.frase); titolo = D.titolo || titolo } } catch { /* l'ordine resta quello delle tavole */ }
  // la lastra: materiale e spessore li sceglie chi vuole di più la sabbia
  const fig = P.slice().sort((a, b) => VUOLE_MANO.figura(b) - VUOLE_MANO.figura(a))[0]
  const mats = Object.keys(MATERIALI), mat = MATERIALI[mats[Math.floor((G(fig, 'contrasto') * 0.7 + r() * 0.3) * mats.length) % mats.length]]
  const lastra: Lastra = { materiale: mat, lato: 0.3 + G(fig, 'vuoto') * 0.2, spessore: 0.0015 + G(fig, 'forza') * 0.002, eccitazione: [0.12 + r() * 0.3, 0.1 + r() * 0.35] }
  // le sezioni: chi ha fatto la tavola la anima con la sua mano preferita; gli altri, se gli va, ci mettono sopra la loro
  const insegna: string[] = [], rotte: string[] = []
  const sezioni = ordine.map(i => {
    const chi = o.autori[i] && P.some(p => p.id === o.autori[i]) ? o.autori[i]! : P.slice().sort((a, b) => (b.interessi[o.temi[i]] ?? 0) - (a.interessi[o.temi[i]] ?? 0) + (r() - 0.5) * 0.4)[0].id
    // la base è sempre la tavola (che si costruisce, o che l'inchiostro rivela): il reel è la ricerca delle tavole, la musica
    // ci vive dentro. Prima la base poteva essere la sabbia o il campo da soli, e la tavola spariva dietro la musica
    const A = P.find(p => p.id === chi)!, basi: Mano[] = ['tavola', 'inchiostro']
    const base = basi.map(m => ({ m, v: VUOLE_MANO[m](A) + (r() - 0.5) * 0.35 })).sort((a, b) => b.v - a.v)[0].m
    const strati: Strato[] = [{ mano: base, chi, fondi: 'source-over', alfa: 1 }]
    // chi ha fatto la tavola e ama la sabbia o il campo li mette lui, nei vuoti della sua tavola
    const suaMusica = (['figura', 'campo'] as Mano[]).map(m => ({ m, v: VUOLE_MANO[m](A) + (r() - 0.5) * 0.3 })).sort((a, b) => b.v - a.v)[0]
    if (suaMusica.v > 0.55) strati.push({ mano: suaMusica.m, chi, fondi: G(A, 'contrasto') > 0.6 ? 'multiply' : 'source-over', alfa: 0.45 + G(A, 'forza') * 0.4 })
    for (const p of P.slice().sort(() => r() - 0.5)) {
      // la regola delle tre mani: chi ha voglia di novità e testardaggine la può stravolgere e metterci la sua lo stesso
      const ribelle = G(p, 'novita') > 0.68 && (G(p, 'ostinazione') > 0.6 || G(p, 'temperamento') > 0.7)
      if (strati.length >= 3 && !(ribelle && strati.length < 5)) break
      if (strati.length >= 3) rotte.push(`${p.nome} stravolge la regola delle tre mani`)
      const m = MANI.filter(x => x !== base && !strati.some(s => s.mano === x)).map(x => ({ x, v: VUOLE_MANO[x](p) + (r() - 0.5) * 0.3 })).sort((a, b) => b.v - a.v)[0]
      if (!m || m.v < 0.55 + (p.id === chi ? 0.1 : 0)) continue
      // la competenza si condivide: se al tavolo c'è chi quella mano la sa fare meglio, gliela insegna e la fanno insieme
      const maestro = P.filter(q => q.id !== p.id).sort((a, b) => VUOLE_MANO[m.x](b) - VUOLE_MANO[m.x](a))[0]
      if (maestro && VUOLE_MANO[m.x](maestro) > VUOLE_MANO[m.x](p) + 0.08) insegna.push(`${maestro.nome} mostra a ${p.nome} come si fa ${NOMI_MANO[m.x]}`)
      strati.push({ mano: m.x, chi: p.id, fondi: G(p, 'contrasto') > 0.6 ? 'multiply' : G(p, 'saturazione') > 0.6 ? 'screen' : G(p, 'complessita') > 0.6 ? 'overlay' : 'source-over', alfa: 0.35 + G(p, 'forza') * 0.5 })
    }
    return { chi, strati }
  })
  if (vm.vince === 'strati') for (const [k, s] of sezioni.entries()) verbale.push(`Tavola ${k + 1}: ${nome(s.chi)} con ${NOMI_MANO[s.strati[0].mano]}${s.strati.slice(1).map(x => `, ${nome(x.chi)} ci mette ${NOMI_MANO[x.mano]}`).join('')}.`)
  if (rotte.length) verbale.push(`${[...new Set(rotte)].join('; ')}.`)
  if (insegna.length) verbale.push(`Ci si insegna: ${[...new Set(insegna)].slice(0, 4).join('; ')}.`)
  const testo = P.some(p => G(p, 'testi') > 0.55)
  return { modo: vm.vince, musica: vs.vince, ordine, frasi, titolo, sezioni, lastra, verbale, testo }
}

/** ascoltare un brano: dove sta il suo peso nelle frequenze (baricentro stimato dall'energia della derivata) e quanto è
 *  forte; serve a capire se c'è davvero della musica prima di usarla */
export function ascolta(s: { L: Float32Array; sr: number }): { centro: number; forza: number } {
  let e = 0, d = 0; const L = s.L
  for (let i = 1; i < L.length; i++) { e += L[i] * L[i]; const x = L[i] - L[i - 1]; d += x * x }
  return { centro: e ? s.sr / (2 * Math.PI) * Math.sqrt(d / e) : 0, forza: Math.sqrt(e / Math.max(1, L.length)) }
}
/** accordare la lastra alla musica: si provano misure e spessori e si tiene la lastra che il brano fa vibrare a figure
 *  (dove la vibrazione ha ventri e nodi netti, la sabbia scappa dai ventri e disegna le linee); `figure` dice quanto */
export function accorda(P: Lastra, s: { L: Float32Array; R: Float32Array; sr: number }, r: () => number): { lastra: Lastra; figure: number } {
  const S = 40, dur = s.L.length / s.sr, istanti = [0.2, 0.4, 0.6, 0.8].map(k => k * dur)
  const contrasto = (Q: Lastra) => { const el = modi(Q, 20000, S); let c = 0
    for (const t of istanti) { const a = vibrazione(Q, picchi(s.L, s.R, s.sr, t, 8), S, el); let m = 0, m2 = 0; for (const v of a) { const x = Math.abs(v); m += x; m2 += x * x } m /= a.length; c += m ? Math.sqrt(Math.max(0, m2 / a.length - m * m)) / m : 0 }
    return c / istanti.length }
  let best = { lastra: P, figure: contrasto(P) }
  for (let k = 0; k < 14; k++) { const Q: Lastra = { ...best.lastra, lato: Math.max(0.12, Math.min(0.9, best.lastra.lato * Math.exp((r() - 0.5) * 0.9))), spessore: Math.max(0.0005, Math.min(0.008, best.lastra.spessore * Math.exp((r() - 0.5) * 0.9))) }
    const c = contrasto(Q); if (c > best.figure) best = { lastra: Q, figure: c } }
  return best
}

const cap = (t: string) => t[0].toUpperCase() + t.slice(1)

// ── la musica ────────────────────────────────────────────────────────────────────────────────────────────────────
export type Suono = { L: Float32Array; R: Float32Array; sr: number; durata: number; descrizione: string[]; spettro?: Spettro; wav: Blob; tavole?: { da: number; a: number }[]; opera?: ReturnType<typeof componiOpera> }
const wavBlob = (L: Float32Array, R: Float32Array, sr: number) => new Blob([wavDi({ L, R, sr, descrizione: [] }) as BlobPart], { type: 'audio/wav' })
/** i musicisti: chi siede al tavolo, ognuno col suo cervello acceso (quanto è acceso fa la musica più fitta, quello che il
 *  tema vale per lui la fa più piena o più storta: la valenza va nel modo, Hevner; Juslin e Laukka; la calma lascia più
 *  vuoto). L'ordine è quello delle tavole: apre chi ha fatto la prima. */
export function musicistiDi(D: Pick<Decisione, 'sezioni' | 'ordine'>, P: Partecipante[], temi: string[]): Musicista[] {
  const conCervello = (id: string, g: Record<string, number>, tema: string) => { const c = cervelloRegistrato(id); if (!c) return g
    const e = c.eccitazione(), v = tema ? tema.toLowerCase().split(/\s+/).filter(w => /^[a-zàèéìòù]{4,}$/.test(w)).slice(0, 3).reduce((s, w) => s + c.valuta(w), 0) : 0
    const m = (k: string, x: number) => Math.max(0, Math.min(1, (g[k] ?? 0.5) * 0.6 + x * 0.4))
    return { ...g, densita: m('densita', 0.3 + 0.6 * e), vuoto: m('vuoto', 0.6 - 0.5 * e), squilibrio: m('squilibrio', v < 0 ? 0.8 : 0.2), contrasto: m('contrasto', Math.min(1, Math.abs(v) * 2)) } }
  const ids = [...new Set([...D.sezioni.map(s => s.chi), ...P.map(p => p.id)])].filter(id => P.some(p => p.id === id)).slice(0, 6)
  return ids.map(id => { const p = P.find(q => q.id === id)!, k = D.sezioni.findIndex(s => s.chi === id), tema = (k >= 0 ? temi[D.ordine[k]] : undefined) ?? temi[0] ?? ''; return { chi: p.nome || id, gusto: conCervello(id, p.geni, tema), tema } })
}
/** la musica del reel: la compongono loro, un brano intero; le tavole cadono sui confini delle sue sezioni */
export function musicaDi(D: Decisione, P: Partecipante[], temi: string[], o: { seme: number; secondi?: number }): Suono {
  const op = componiOpera({ musicisti: musicistiDi(D, P, temi), titolo: D.titolo, tavole: D.sezioni.length, seme: o.seme, carattere: D.musica, secondi: o.secondi })
  return { L: op.L, R: op.R, sr: op.sr, durata: op.durata, descrizione: op.descrizione, spettro: leggi(D.titolo), wav: wavBlob(op.L, op.R, op.sr), tavole: op.tavole, opera: op }
}

// ── girare a strati ──────────────────────────────────────────────────────────────────────────────────────────────
export async function giraAssemblea(o: { fogli: Sheet[]; D: Decisione; suono: Suono; temi: string[]; secondi: number[]; carta?: string; inchiostro?: string; carattere?: string; W?: number; H?: number; FPS?: number; provini?: number[] }): Promise<Blob | HTMLCanvasElement[]> {
  // la regia: lo stile della serie (se c'è) dà la carta, l'inchiostro, il carattere e quanto si muove la camera
  const SS = stileAttivo()
  const W = o.W ?? 1080, H = o.H ?? 1920, FPS = o.FPS ?? 24, { D, suono } = o, carta = o.carta ?? SS?.palette.fondo ?? '#efe9dd', ink = o.inchiostro ?? SS?.palette.inchiostro ?? '#1b1a17'
  const moto = SS?.movimento === 'fermo' ? 0.35 : SS?.movimento === 'vivo' ? 1.4 : 1
  // un passaggio solo per tutto il reel, scelto dal movimento: la grammatica del montaggio non cambia a ogni taglio
  const hT = [...D.titolo].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
  const passaggio: 'dissolvenza' | 'taglio' | 'scorrimento' = SS?.passaggio ?? (SS?.movimento === 'fermo' ? 'dissolvenza' : SS?.movimento === 'vivo' ? (hT % 2 ? 'taglio' : 'scorrimento') : (hT % 2 ? 'dissolvenza' : 'taglio'))
  D.verbale.push(`Regia: ${SS ? `stile «${SS.nome}», ` : ''}camera ${moto < 0.5 ? 'quasi ferma' : moto > 1.2 ? 'viva' : 'lenta'}, passaggi a ${passaggio}, i tagli sui confini delle frasi del brano e i colpi dalla partitura.`)
  // la redazione del montaggio: un reel ha uno stile, non la somma delle voglie di tutti. Una base per sezione (la tavola);
  // sopra al più una mano, e sempre la stessa in tutto il reel (la musica che si vede ha una sola forma); la parola grande
  // una volta, in apertura; niente anelli del ritmo sopra le figure
  {
    const voti: Record<string, number> = {}
    for (const sz of D.sezioni) for (const x of sz.strati.slice(1)) if (x.mano === 'figura' || x.mano === 'campo') voti[x.mano] = (voti[x.mano] ?? 0) + 1
    const musica = Object.entries(voti).sort((a, b) => b[1] - a[1])[0]?.[0]
    D.sezioni.forEach((sz, k) => {
      const base = sz.strati[0], sopra = sz.strati.slice(1).filter(x => x.mano === musica).slice(0, 1).map(x => ({ ...x, fondi: 'source-over' as const, alfa: Math.min(0.75, x.alfa) }))
      const parola = k === 0 ? sz.strati.slice(1).filter(x => x.mano === 'parola').slice(0, 1) : []
      sz.strati = [base, ...(parola.length ? parola : sopra)]
    })
  }
  const n = D.ordine.length, inizi: number[] = [], fini: number[] = []; let t0 = 1.2
  if (suono.tavole?.length === n) { // le tavole sui confini delle sezioni del brano; il titolo sta sull'attacco
    for (const x of suono.tavole) { inizi.push(Math.max(1.2, x.da)); fini.push(x.a) } t0 = fini[n - 1]
    // se le sezioni del brano danno a una tavola il triplo di un'altra, si divide il tempo in parti uguali, sulle battute
    const lun = inizi.map((a, j) => fini[j] - a)
    if (n > 1 && Math.max(...lun) > 2 * Math.min(...lun)) {
      const bar = suono.opera?.beat ? suono.opera.beat * 4 : 2, a0 = inizi[0], tot = t0 - a0
      for (let j = 0; j < n; j++) { inizi[j] = j ? fini[j - 1] : a0; fini[j] = j === n - 1 ? t0 : a0 + Math.max(1, Math.round((tot * (j + 1) / n) / bar)) * bar }
      D.verbale.push(`Regia: le sezioni del brano erano squilibrate (${lun.map(x => x.toFixed(1)).join('/')} s): ogni tavola ha lo stesso tempo, sulle battute.`)
    } }
  else { const scala = (suono.durata - 2.2) / o.secondi.reduce((a, b) => a + b, 0)
    for (const s of o.secondi) { inizi.push(t0); t0 += s * scala; fini.push(t0) } }
  const durata = suono.tavole ? suono.durata : Math.min(suono.durata, t0 + 1)
  // le tavole, ferme (per l'inchiostro) e da animare (per la tavola che si costruisce)
  const piatte = D.ordine.map(i => flatten(o.fogli[i], W / o.fogli[i].W))
  const luci = piatte.map(c => { const S = 200, k = document.createElement('canvas'); k.width = k.height = S; const g = k.getContext('2d', { willReadFrequently: true })!; g.drawImage(c, 0, 0, S, S); const d = g.getImageData(0, 0, S, S).data, L = new Float32Array(S * S); for (let i = 0; i < S * S; i++) L[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255; return { L, S } })
  const anim = D.ordine.map((_, k) => animazioneACaso(() => ((k * 2654435761) % 1000) / 1000)), rig = rigeneratore()
  const piani = D.ordine.map((i, k) => pianoTavola(o.fogli[i], anim[k], fini[k] - inizi[k]))
  // la musica come energia (per la parola e il ritmo) e come sabbia (per la figura)
  const finestra = Math.round(suono.sr / FPS), energia: number[] = []
  for (let f = 0; f * finestra < suono.L.length; f++) { let s = 0; for (let i = f * finestra; i < Math.min(suono.L.length, (f + 1) * finestra); i++) s += suono.L[i] * suono.L[i]; energia.push(Math.sqrt(s / finestra)) }
  const emax = Math.max(1e-6, ...energia), attacco = energia.map((e, k) => Math.max(0, e - (energia[k - 1] ?? 0)) / emax)
  // i colpi: dove l'energia sale sopra la sua media recente (gli attacchi, le battute); e il battito che ne resta, che decade
  const grezzi = energia.map((e, k) => { let m = 0; for (let j = 1; j <= 8; j++) m += energia[k - j] ?? e; return Math.max(0, e - (m / 8) * 1.1) / emax })
  const cmax = Math.max(1e-6, ...grezzi.slice().sort((a, b) => b - a).slice(0, Math.max(1, Math.round(grezzi.length * 0.02))))
  const colpi = grezzi.map(v => Math.min(1, v / cmax)), battito: number[] = []
  // i colpi veri: quelli scritti in partitura (cassa e rullante), non quelli indovinati dall'inviluppo del suono
  const op = suono.opera
  if (op && (op.cassa?.length || op.rullante?.length)) {
    colpi.fill(0)
    for (const t of op.cassa ?? []) { const f = Math.round(t * FPS); if (f >= 0 && f < colpi.length) colpi[f] = 1 }
    for (const t of op.rullante ?? []) { const f = Math.round(t * FPS); if (f >= 0 && f < colpi.length) colpi[f] = Math.max(colpi[f], 0.7) }
  }
  for (let k = 0; k < colpi.length; k++) battito.push(Math.max(colpi[k], (battito[k - 1] ?? 0) * 0.82))
  // chi mette la sabbia accorda prima la lastra al brano; se nessuna lastra vibra a figure, la sabbia non si mette
  if (D.sezioni.some(s => s.strati.some(x => x.mano === 'figura'))) { let k = 7; const rr = () => ((k = (k * 16807) % 2147483647) / 2147483647); const A = accorda(D.lastra, suono, rr)
    if (A.figure > 0.35) D.lastra = A.lastra; else for (const s of D.sezioni) s.strati = s.strati.filter((x, i) => x.mano !== 'figura' || (i === 0 && (x.mano = 'campo', true))) }
  const serveFigura = D.sezioni.some(s => s.strati.some(x => x.mano === 'figura'))
  const F = serveFigura ? figuraDi({ L: suono.L, R: suono.R, sr: suono.sr }, { lastra: D.lastra, granelli: 50000, S: 80, fps: FPS, seme: 7, passi: 6, colpo: t => colpi[Math.round(t * FPS)] ?? 0 }) : null
  // il campo: ogni sezione ha i numeri suoi (titolo, tema, chi la anima): prima era la stessa griglia di croci in ogni sezione
  const spettri = D.ordine.map((i, k) => suono.spettro && k === 0 ? suono.spettro : leggi(`${D.titolo}|${o.temi[i] ?? ''}|${D.sezioni[k]?.chi ?? ''}`))
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true })!
  const st = document.createElement('canvas'); st.width = W; st.height = H; const sg = st.getContext('2d', { willReadFrequently: true })!
  // la lastra a tutto fotogramma: un quadrato più alto del fotogramma, i suoi bordi restano fuori (niente riquadro)
  const lato = H * 1.08, lx = (W - lato) / 2, ly = (H - lato) / 2
  // dove la musica si posa: la sabbia, il campo e il ritmo non vanno sopra la tavola a caso. Si guarda la tavola (dove c'è
  // inchiostro e dove è vuota), si prende il vuoto più grande che c'è, e lì la lastra vibra; e dove la tavola ha le sue
  // figure la sabbia non entra (vive dietro, negli spazi che la tavola lascia). Se la tavola è piena, la lastra va dove
  // l'inchiostro è più leggero, più piccola
  const posti = D.ordine.map(i => { const f = o.fogli[i], bh = f.H * W / f.W, by = (H - bh) / 2, n = 48, c = document.createElement('canvas'); c.width = n; c.height = Math.round(n * f.H / f.W)
    const cg = c.getContext('2d', { willReadFrequently: true })!; cg.drawImage(flatten(f, n / f.W), 0, 0); const d = cg.getImageData(0, 0, c.width, c.height).data, m = c.width, q = c.height
    const cc = document.createElement('canvas').getContext('2d')!; cc.fillStyle = f.bg; cc.fillRect(0, 0, 1, 1); const b0 = cc.getImageData(0, 0, 1, 1).data
    const I = new Float32Array((m + 1) * (q + 1)) // l'inchiostro sommato (immagine integrale)
    for (let y = 0; y < q; y++) for (let x = 0; x < m; x++) { const j = (y * m + x) * 4, v = Math.abs(d[j] - b0[0]) + Math.abs(d[j + 1] - b0[1]) + Math.abs(d[j + 2] - b0[2]) > 60 ? 1 : 0; I[(y + 1) * (m + 1) + x + 1] = v + I[y * (m + 1) + x + 1] + I[(y + 1) * (m + 1) + x] - I[y * (m + 1) + x] }
    const somma = (x: number, y: number, l: number) => I[(y + l) * (m + 1) + x + l] - I[y * (m + 1) + x + l] - I[(y + l) * (m + 1) + x] + I[y * (m + 1) + x]
    let best = { x: 0, y: 0, l: m, v: 1e9 }
    for (const fr of [0.85, 0.7, 0.55, 0.42, 0.32]) { const l = Math.round(m * fr); let bb = { x: 0, y: 0, l, v: 1e9 }
      for (let y = 0; y + l <= q; y += 2) for (let x = 0; x + l <= m; x += 2) { const v = somma(x, y, l) / (l * l); if (v < bb.v) bb = { x, y, l, v } }
      if (bb.v < 0.06) { best = bb; break } if (bb.v < best.v * 0.7 || best.v === 1e9) best = bb }
    const k = W / m, lato = best.l * k, x = best.x * k, y = by + best.y * k
    // la maschera delle figure della tavola, per tenere la sabbia fuori dalle cose
    const mk = document.createElement('canvas'); mk.width = W; mk.height = H; const mg = mk.getContext('2d')!; const im = cg.createImageData(m, q)
    for (let p = 0; p < m * q; p++) { const j = p * 4, v = Math.abs(d[j] - b0[0]) + Math.abs(d[j + 1] - b0[1]) + Math.abs(d[j + 2] - b0[2]); im.data[j + 3] = Math.max(0, Math.min(255, (v - 30) * 3)) }
    cg.putImageData(im, 0, 0); mg.filter = 'blur(6px)'; mg.drawImage(c, 0, by, W, bh); mg.filter = 'none'
    const dove = `${best.y * k + lato / 2 < bh * 0.4 ? 'in alto' : best.y * k + lato / 2 > bh * 0.6 ? 'in basso' : 'a metà'}${x + lato / 2 < W * 0.4 ? ' a sinistra' : x + lato / 2 > W * 0.6 ? ' a destra' : ''}`
    return { lx: x, ly: y, lato, maschera: mk, vuoto: best.v < 0.06, dove } })
  for (const [k, s] of D.sezioni.entries()) for (const x of s.strati.slice(1)) if (x.mano === 'figura' || x.mano === 'campo' || x.mano === 'ritmo') { const P = posti[k]
    D.verbale.push(`Tavola ${k + 1}: ${x.mano === 'figura' ? 'la sabbia' : x.mano === 'campo' ? 'il campo' : 'il ritmo'} ${P.vuoto ? `nel vuoto ${P.dove}` : `dove l'inchiostro è più leggero, ${P.dove}`}, largo ${Math.round(P.lato / W * 100)}%, dietro le figure; vibra con la musica.`) }
  const figC = document.createElement('canvas'); figC.width = figC.height = 384
  const hexI = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) || 0)
  const campoC = document.createElement('canvas'), N = 160; campoC.width = campoC.height = N; const campoG = campoC.getContext('2d')!
  // la parola: ogni sezione il suo stile di testo, scelto dal titolo e dalla sezione; i glifi si disegnano una volta, gli
  // effetti dello stile (che spesso vivono: neon, glitch, colata, raggi, 3D) a ogni fotogramma
  const parole = new Map<number, { testo: HTMLCanvasElement; out: HTMLCanvasElement; fx: FxEntry[] } | null>()
  const parolaViva = async (k: number, w: string, t: number): Promise<HTMLCanvasElement | null> => {
    if (!parole.has(k)) { let v: { testo: HTMLCanvasElement; out: HTMLCanvasElement; fx: FxEntry[] } | null = null
      try { let h = 7; for (const ch of D.titolo + '|' + k) h = (h * 31 + ch.charCodeAt(0)) >>> 0
        const st = TEXT_STYLES[h % TEXT_STYLES.length]; await ensureFont(st.family, st.weight ?? 400).catch(() => false)
        const fx = st.fx.map(([id, va, extra]) => { const e0 = newFx(id as FxId, va); return { ...e0, p: { ...e0.p, ...(extra ?? {}) } } })
        const pad = Math.round(fxPadding({ fx }) + 40), c = document.createElement('canvas'), g2 = c.getContext('2d')!
        let corpo = Math.round(W * 0.16); const testo = st.upper ? w.toUpperCase() : w
        const fnt = () => `${st.weight ?? 400} ${corpo}px "${st.family}", Georgia, serif`
        g2.font = fnt(); while (g2.measureText(testo).width > W * 0.78 && corpo > 40) { corpo -= 4; g2.font = fnt() }
        c.width = Math.round(g2.measureText(testo).width + (st.tracking ?? 0) / 1000 * corpo * testo.length + pad * 2); c.height = Math.round(corpo * 1.4 + pad * 2)
        const g3 = c.getContext('2d')!; g3.font = fnt(); g3.fillStyle = st.fill; g3.textBaseline = 'middle'
        if ('letterSpacing' in g3) (g3 as unknown as { letterSpacing: string }).letterSpacing = `${(st.tracking ?? 0) / 1000 * corpo}px`
        g3.fillText(testo, pad, c.height / 2)
        const out = document.createElement('canvas'); out.width = c.width; out.height = c.height
        v = { testo: c, out, fx }
        D.verbale.push(`Tavola ${k + 1}: la parola «${testo}» in stile ${st.label.toLowerCase()}.`)
      } catch { v = null }
      parole.set(k, v) }
    const v = parole.get(k); if (!v) return null
    return renderFx(v.testo, v.out, { fx: v.fx }, 1, t) ? v.out : v.testo
  }
  const disegna = async (x: CanvasRenderingContext2D, mano: Mano, k: number, t: number, u: number, f: number, sopra = false) => {
    const i = D.ordine[k], P = sopra ? posti[k] : { lx, ly, lato }
    if (mano === 'tavola') await disegnaTavola(x, W, H, o.fogli[i], anim[k], piani[k], t - inizi[k], fini[k] - inizi[k], rig)
    else if (mano === 'inchiostro') { const { L, S } = luci[k], c = document.createElement('canvas'); c.width = c.height = S; const cg = c.getContext('2d')!; cg.drawImage(piatte[k], 0, 0, S, S); const d = cg.getImageData(0, 0, S, S), soglia = Math.min(1.05, 0.2 + u * 1.6)
      for (let p = 0; p < S * S; p++) if (L[p] > soglia) d.data[p * 4 + 3] = 0; cg.putImageData(d, 0, 0); x.save(); x.fillStyle = o.fogli[i].bg; x.fillRect(0, 0, W, H); x.restore(); x.imageSmoothingEnabled = true; const pw = piatte[k].width, ph = piatte[k].height, kk = Math.min(W / pw, H / ph); x.drawImage(c, (W - pw * kk) / 2, (H - ph * kk) / 2, pw * kk, ph * kk) }
    else if (mano === 'figura' && F) { F.avanza(t); sabbiaVista = true; const fg = figC.getContext('2d')!; fg.clearRect(0, 0, 384, 384); disegnaFigura(fg, F, 0, 0, 384, sopra ? { carta, inchiostro: ink, trasparente: true } : { carta, inchiostro: ink, alone: true }); x.imageSmoothingEnabled = true; x.drawImage(figC, P.lx, P.ly, P.lato, P.lato) }
    else if (mano === 'campo') { // le linee nodali dei numeri di questa sezione: sottili, d'inchiostro, il resto trasparente
      const w = campoPotenza(spettri[k] ?? spettri[0], D.lastra, N, t); let m = 1e-9; for (const v of w) m = Math.max(m, Math.abs(v)); const im = campoG.createImageData(N, N), I = hexI(ink)
      for (let p = 0; p < N * N; p++) { const a = Math.abs(w[p]) / m; im.data[p * 4] = I[0]; im.data[p * 4 + 1] = I[1]; im.data[p * 4 + 2] = I[2]; im.data[p * 4 + 3] = Math.round(255 * Math.min(1, Math.exp(-a * 45) * 1.4)) }
      campoG.putImageData(im, 0, 0); x.imageSmoothingEnabled = true; x.drawImage(campoC, P.lx, P.ly, P.lato, P.lato) }
    else if (mano === 'parola') { // la parola con uno degli stili di testo del software (cromo, oro, neon, glitch, riso, a secco…), viva nel tempo
      const e = energia[f] / emax, P2 = await parolaViva(k, (o.temi[i] ?? D.titolo).toUpperCase(), t)
      if (P2) { const sc = 1 + e * 0.08, w2 = P2.width * sc, h2 = P2.height * sc; x.drawImage(P2, (W - w2) / 2, H * 0.36 - h2 / 2, w2, h2) }
      else { const w = (o.temi[i] ?? D.titolo).toUpperCase(); x.fillStyle = ink; x.textAlign = 'center'; x.font = `${Math.round(W * (0.11 + e * 0.06))}px ${o.carattere ?? 'Georgia, serif'}`; x.fillText(w, W / 2, H * 0.5 + W * 0.04); x.textAlign = 'left' } }
    else if (mano === 'ritmo') { const a = attacco[f] ?? 0; for (let j = 0; j < 4; j++) { const rr = ((t * 0.9 + j / 4) % 1) * P.lato * 0.7; x.strokeStyle = ink; x.globalAlpha = (1 - rr / (P.lato * 0.7)) * (0.25 + a * 2); x.lineWidth = 2 + a * 30; x.beginPath(); x.arc(P.lx + P.lato / 2, P.ly + P.lato / 2, rr, 0, Math.PI * 2); x.stroke() } x.globalAlpha = 1 }
  }
  const provini = o.provini ? new Set(o.provini.map(t => Math.round(t * FPS))) : null, raccolti: HTMLCanvasElement[] = []
  const muxer = provini ? null : new Muxer({ target: new ArrayBufferTarget(), video: { codec: 'avc', width: W, height: H, frameRate: FPS }, fastStart: 'in-memory' })
  let errore: unknown = null
  const ve = provini ? null : new VideoEncoder({ output: (ch, m) => muxer!.addVideoChunk(ch, m), error: e => { errore = e } })
  ve?.configure({ codec: 'avc1.640028', width: W, height: H, bitrate: 12_000_000, framerate: FPS })
  // la sabbia si calcola solo dove si vede: con 50000 granelli e un brano intero (2–3 minuti, ~4000 fotogrammi) calcolarla
  // sempre portava il reel oltre i 45 minuti del giro
  let sabbiaVista = false
  // le parole: grandi, a capo, dentro la zona che Instagram non copre (sotto i 270 px in alto, sopra i 680 in basso, lontano
  // dai pulsanti a destra), su una fascia di carta che le stacca da quello che c'è sotto; mai più piccole di 38 px
  const carattere = SS ? `"${FACES[SS.display]?.family ?? 'Georgia'}", Georgia, serif` : o.carattere ?? 'Georgia, serif'
  const scrivi = (testo: string, px: number, yc: number, alfa = 1, fascia = true) => {
    const x0 = W * 0.07, largo = W * 0.72; let corpo = px, righe: string[] = []
    for (;;) { g.font = `${Math.round(corpo)}px ${carattere}`; righe = []; let riga = ''
      for (const p of testo.split(/\s+/)) { const prova = riga ? riga + ' ' + p : p; if (riga && g.measureText(prova).width > largo) { righe.push(riga); riga = p } else riga = prova }
      if (riga) righe.push(riga); if (righe.length * corpo * 1.18 <= H * 0.3 || corpo <= 38) break; corpo *= 0.9 }
    const passo = corpo * 1.18, alto = righe.length * passo, y0 = Math.max(H * 0.22, Math.min(H * 0.47 - alto, yc - alto / 2))
    g.save(); g.globalAlpha = alfa
    if (fascia) { const lw = Math.max(...righe.map(r => g.measureText(r).width)); g.globalAlpha = alfa * 0.86; g.fillStyle = carta; g.beginPath(); g.roundRect(x0 - corpo * 0.45, y0 - corpo * 0.3, lw + corpo * 0.9, alto + corpo * 0.45, corpo * 0.3); g.fill(); g.globalAlpha = alfa }
    g.fillStyle = ink; g.textBaseline = 'top'; righe.forEach((r, j) => g.fillText(r, x0, y0 + j * passo)); g.restore() }
  // una frase che ripete la stessa parola tra virgolette («storia» è un tipo di «storia») non dice niente: non si scrive
  const vuota = (fr: string) => { const q = fr.match(/«[^»]+»/g) ?? []; return q.length > 1 && new Set(q).size < q.length }
  for (let f = 0; f < Math.round(durata * FPS); f++) {
    const t = f / FPS
    if (F && !sabbiaVista && f > 0) F.salta(t); sabbiaVista = false
    if (provini && !provini.has(f)) continue
    g.fillStyle = carta; g.fillRect(0, 0, W, H)
    const k = inizi.findIndex((a, j) => t >= a && t < fini[j])
    if (k < 0) { const a = t < 1.2 ? Math.min(1, t * 1.5) : Math.max(0, 1 - (t - fini[n - 1]))
      // in testa il titolo, in coda chi ha suonato: grandi, e sotto la musica che si vede già (il campo, mai la carta vuota)
      if (F) { F.avanza(t); sabbiaVista = true; const fg = figC.getContext('2d')!; fg.clearRect(0, 0, 384, 384); disegnaFigura(fg, F, 0, 0, 384, { carta, inchiostro: ink, alone: true }); g.save(); g.globalAlpha = 0.55; g.drawImage(figC, lx, ly, lato, lato); g.restore() }
      // l'aggancio: nel primo secondo si vede già la prima tavola, con il titolo sopra (mai la carta vuota); la chiusa tiene
      // l'ultima tavola, che sfuma piano nella carta mentre resta il messaggio della serie (mai secondi di carta vuota)
      const testa = t < (inizi[0] ?? 1.2), kk = testa ? 0 : n - 1, P0 = piatte[kk]
      if (P0) { const pw = P0.width, ph = P0.height, sc = Math.min(W / pw, H / ph) * (testa ? 1.04 - 0.04 * Math.min(1, t / 1.2) : 1 + 0.03 * Math.min(1, t - fini[n - 1])); g.save(); g.fillStyle = o.fogli[D.ordine[kk]]?.bg ?? carta; g.fillRect(0, 0, W, H)
        g.globalAlpha = testa ? 1 : Math.max(0.3, 1 - (t - fini[n - 1]) / Math.max(0.5, durata - fini[n - 1]) * 0.7); g.drawImage(P0, (W - pw * sc) / 2, (H - ph * sc) / 2, pw * sc, ph * sc); g.restore() }
      const chiusa = SS?.messaggio && SS.messaggio !== D.titolo ? SS.messaggio : [...new Set(D.sezioni.map(s => s.chi))].length + ' mani'
      scrivi(testa ? `«${D.titolo}»` : chiusa, W * (testa ? 0.1 : 0.07), H * 0.36, testa ? a : Math.min(1, (t - fini[n - 1]) * 2), true) }
    else {
      const u = (t - inizi[k]) / (fini[k] - inizi[k]), S0 = D.sezioni[k]
      // ogni sezione parte dal fondo della sua tavola (con lo scorrimento si vede: la carta di un altro colore faceva una banda)
      g.fillStyle = o.fogli[D.ordine[k]]?.bg ?? carta; g.fillRect(0, 0, W, H)
      // la camera: una carrellata lenta per tutta la sezione (mai un fotogramma fermo) e un piccolo colpo sulle battute
      const zc = 1 + (0.06 * u + 0.022 * (battito[f] ?? 0)) * moto, px = W * 0.02 * moto * Math.sin(u * Math.PI * 2 + k)
      // lo scorrimento: la tavola esce in alto e la prossima entra dal basso, sul confine della frase
      const ease = (x: number) => x * x * (3 - 2 * x), dur = 0.35
      const oy = passaggio !== 'scorrimento' ? 0 : fini[k] - t < dur ? -H * ease(1 - (fini[k] - t) / dur) : k > 0 && t - inizi[k] < dur ? H * (1 - ease((t - inizi[k]) / dur)) : 0
      g.save(); g.translate(W / 2 + px, H / 2 + oy); g.scale(zc, zc); g.translate(-W / 2, -H / 2)
      // la tavola la mostra una mano sola (la tavola che si costruisce o l'inchiostro): due insieme fanno un doppio
      const S = { ...S0, strati: S0.strati.filter((x, j) => !(j > 0 && (x.mano === 'tavola' || x.mano === 'inchiostro') && S0.strati.slice(0, j).some(y => y.mano === 'tavola' || y.mano === 'inchiostro'))) }
      for (const [j, s] of S.strati.entries()) {
        if (j === 0) { await disegna(g, s.mano, k, t, u, f); continue }
        // la musica sopra una tavola: nel suo posto, fuori dalle figure, più forte quando la musica è più forte
        const sopra = (s.mano === 'figura' || s.mano === 'campo' || s.mano === 'ritmo') && (S.strati[0].mano === 'tavola' || S.strati[0].mano === 'inchiostro')
        sg.clearRect(0, 0, W, H); await disegna(sg, s.mano, k, t, u, f, sopra)
        if (sopra) { sg.save(); sg.globalCompositeOperation = 'destination-out'; sg.drawImage(posti[k].maschera, 0, 0); sg.restore() }
        const e = sopra ? 0.45 + 0.55 * Math.min(1, (energia[f] ?? 0) / emax * 1.6) : 1
        g.save(); g.globalCompositeOperation = s.fondi; g.globalAlpha = s.alfa * e * Math.min(1, u * 4, (1 - u) * 6 + 0.2); g.drawImage(st, 0, 0); g.restore()
      }
      g.restore()
      // il passaggio: l'ultimo terzo di secondo sfuma nella carta
      const r0 = fini[k] - t; if (passaggio === 'dissolvenza' && r0 < 0.3) { g.fillStyle = o.fogli[D.ordine[k]]?.bg ?? carta; g.globalAlpha = 1 - r0 / 0.3; g.fillRect(0, 0, W, H); g.globalAlpha = 1 }
      if (D.testo && o.D.frasi[k] && !vuota(o.D.frasi[k]) && !o.fogli[D.ordine[k]]?.layers.some(l => l.meta?.text) && !S0.strati.some(x => x.mano === 'parola')) { const fr = o.D.frasi[k], m = Math.floor(fr.length * Math.min(1, u * 2.2))
        scrivi(fr.slice(0, Math.max(1, m)), W * 0.062, H * 0.34, Math.min(1, u * 6, (fini[k] - t) * 3)) }
    }
    if (provini) { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d')!.drawImage(cv, 0, 0); raccolti.push(c); continue }
    const fr = new VideoFrame(cv, { timestamp: Math.round((f * 1e6) / FPS), duration: Math.round(1e6 / FPS) })
    ve!.encode(fr, { keyFrame: f % (FPS * 2) === 0 }); fr.close()
    if (ve!.encodeQueueSize > 6) await new Promise(res => setTimeout(res, 3))
    if (errore) throw errore
  }
  if (provini) return raccolti
  await ve!.flush(); muxer!.finalize()
  return new Blob([muxer!.target.buffer], { type: 'video/mp4' })
}
