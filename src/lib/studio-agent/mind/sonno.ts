/**
 * Il sonno: di notte ognuno dorme e sogna, col suo cervello. Non sostituisce niente di quello che la notte già faceva
 * (cervello.sogno di Creatures, l'immagine mentale, le credenze dal corpo): ci si aggiunge, con regole che hanno una fonte.
 *
 *  1. la memoria degli episodi (Tulving): la giornata diventa episodi (dove, con chi, cosa, quanto valeva). Si dimentica
 *     con la curva di Ebbinghaus, R = e^(−t/S); ogni volta che un episodio viene ripassato la sua stabilità S cresce;
 *  2. sonno lento, il ripasso (replay: Wilson e McNaughton 1994): il cervello riattiva gli episodi del giorno, prima quelli
 *     carichi di emozione (il sonno consolida di più ciò che ha emozionato: Payne e altri 2008), e la dopamina li rinforza
 *     nella direzione che avevano;
 *  3. sonno REM, il sogno: si ricombinano elementi di episodi diversi, del giorno (il residuo diurno) e di qualche giorno
 *     prima (l'effetto di ritardo del sogno, 5–7 giorni: Nielsen e altri 2004), con associazioni lontane (il REM favorisce
 *     i legami deboli: Stickgold e altri 1999; Cai e altri 2009). Le cose che fanno paura ci entrano di più (la teoria della
 *     simulazione della minaccia: Revonsuo 2000). Il sogno ha un luogo, qualcuno, una cosa ibrida (l'immagine mentale di
 *     due cose fuse: i pezzi di una con i pezzi dell'altra), un suono;
 *  4. sveglia-sonno (Hinton e altri 1995): il sogno genera un'immagine e gli occhi la guardano; se ci riconoscono qualcosa,
 *     il legame tra le due cose diventa una credenza debole («x con y», fonte «sogno»): un'idea nuova per il giorno dopo;
 *  5. l'omeostasi sinaptica (Tononi e Cirelli 2006): i pesi tornano piano verso il neutro (fungo.riposa, già nella notte);
 *  6. al risveglio: il sogno resta come argomento (continuità: Domhoff, Schredl) e lascia un umore (un incubo accende,
 *     un bel sogno calma).
 * Puro: niente DOM.
 */
import { cervelloDi, type StatoAbitante } from './individuo'
import { posDi, relationsOf, verbi, categorieNome } from '../reader/concepts'
import { lemmaDi } from '../reader/enciclopedia'
import { immagina, rendi, formeCaricate, ripensa, type Pezzo } from './immagine'
import { guarda } from '../eyes/occhio-composto'
import { kenyon, proiezione, riconosci } from './fungo'
import { impara, type Mente } from './mente'
import { pensa } from './pensiero-unico'
import type { Vista } from './guardare'
import { art } from '../voice/lingua'

export interface Episodio { g: number; dove: string; con: string[]; parole: string[]; valore: number; S: number }
export interface Sogno { g: number; testo: string; elementi: string[]; luogo: string; con: string[]; ibrido?: [string, string]; ricorda?: string; tono: number; incubo: boolean }
export interface Ora { h: number; luogo: string; fa: string; con: string[] }
export interface Giornata { g: number; ore: Ora[]; diario: { testo: string; peso: number }[] }
type Store = StatoAbitante & { episodi?: Episodio[]; sogni?: Sogno[]; argomenti?: Record<string, number>; immagini?: { p: string; f: 'i' | 'p'; v: number }[]; macro?: Record<string, number> }

// le cose nominate: nomi che non sono anche verbi («guarda», «visto» no), al singolare
const PARTICIPI = new Set(['visto', 'vista', 'fatto', 'fatta', 'detto', 'detta', 'preso', 'presa', 'messo', 'messa', 'scritto', 'letto', 'stato', 'stata', 'venuto', 'andato', 'trovato', 'guardato', 'sentito'])
/** una forma di verbo coniugata (guarda, mangiano, trovato): la radice più una desinenza dà un infinito del lessico */
function verbale(w: string): boolean {
  if (PARTICIPI.has(w)) return true
  const V = verbi()
  for (const d of ['a', 'e', 'i', 'o', 'ano', 'ono', 'ato', 'ata', 'ati', 'ate', 'ito', 'ita', 'uto', 'uta', 'ando', 'endo', 'ava', 'eva', 'iva']) if (w.endsWith(d)) { const r = w.slice(0, -d.length); if (V.has(r + 'are') || V.has(r + 'ere') || V.has(r + 'ire')) return true }
  return false
}
// nei sogni compaiono cose: animali, piante, oggetti, cibi, parti del corpo, cose della natura (non «noia» o «sonno»)
const CONCRETE = new Set(['animale', 'pianta', 'oggetto fatto', 'cibo', 'corpo', 'cosa naturale', 'sostanza'])
const nomi = (t: string) => [...new Set((t.toLowerCase().match(/[a-zàèéìòù]{4,}/g) ?? []).filter(w => { const p = posDi(w); return p.has('n') && !p.has('v') && !verbale(w) }).map(lemmaDi).filter(w => !/^(cosa|cose|bene|resto|parte)$/.test(w) && categorieNome(w).some(c => CONCRETE.has(c))))]
// «la cantina» → «nella cantina»
const in_ = (l: string) => l.replace(/^il /, 'nel ').replace(/^lo /, 'nello ').replace(/^la /, 'nella ').replace(/^l'/, "nell'").replace(/^i /, 'nei ').replace(/^gli /, 'negli ').replace(/^le /, 'nelle ').replace(/^(?!nel|nello|nella|nell'|nei|negli|nelle)/, 'a ')
const pick0 = <T,>(r: () => number, l: T[]) => l[Math.floor(r() * l.length)]
const ritenzione = (e: Episodio, g: number) => Math.exp(-(g - e.g) / e.S)

/** la giornata diventa episodi: le ore di fila nello stesso posto e con la stessa gente sono un episodio solo */
export function episodiDelGiorno(G: Giornata, valuta: (w: string) => number): Episodio[] {
  const out: Episodio[] = []
  for (const o of G.ore) {
    const luoghi = new Set(nomi(o.luogo)), u = out[out.length - 1], parole = nomi(o.fa).filter(w => !luoghi.has(w)).slice(0, 4)
    if (u && u.dove === o.luogo && u.con.join() === o.con.join()) { for (const w of parole) if (!u.parole.includes(w)) u.parole.push(w); continue }
    out.push({ g: G.g, dove: o.luogo, con: o.con.slice(0, 3), parole, valore: 0, S: 1.5 })
  }
  // quello che ha scritto nel diario oggi è un episodio anche lui (è ciò che gli è rimasto)
  for (const d of G.diario) { const p = nomi(d.testo).slice(0, 4); if (p.length) out.push({ g: G.g, dove: '', con: [], parole: p, valore: d.peso, S: 1.5 + Math.abs(d.peso) * 2 }) }
  for (const e of out) e.valore = e.valore || e.parole.reduce((s, w) => s + valuta(w), 0) / Math.max(1, e.parole.length)
  return out.filter(e => e.parole.length)
}

/** due cose fuse in un'immagine sola: i pezzi della prima con quelli dell'altra (spostati un po'), come nei sogni */
function ibrido(a: Pezzo[], b: Pezzo[], r: () => number): Pezzo[] {
  const da = a.slice(0, Math.max(1, Math.ceil(a.length * 0.6))), db = b.slice(0, Math.max(1, Math.ceil(b.length * 0.5)))
  return [...da, ...db.map(p => ({ ...p, cx: Math.max(-0.9, Math.min(0.9, p.cx * 0.7 + (r() - 0.5) * 0.3)), cz: Math.max(-0.9, Math.min(0.9, p.cz + 0.15)) }))].slice(0, 7)
}

/**
 * Una notte: ripassa, sogna, guarda il sogno, si sveglia. Restituisce il sogno (con la frase per il diario).
 * `nome` dà il nome di chi ha incontrato; `vista` sono i suoi occhi e il suo fungo.
 */
export function dormi(id: string, store: Store, G: Giornata, o: { mente?: Mente | null; vista?: Vista | null; nome: (id: string) => string; r: () => number; fem?: boolean }): Sogno | null {
  const { r } = o, C = cervelloDi(id, store, o.mente)
  // 1. gli episodi: quelli di oggi entrano, i vecchi sbiadiscono
  const oggi = episodiDelGiorno(G, w => C.valuta(w))
  const tutti = [...(store.episodi ?? []), ...oggi].filter(e => ritenzione(e, G.g) > 0.08)
  // 2. sonno lento: il ripasso, prima ciò che ha emozionato (al massimo cinque episodi)
  const daRipassare = oggi.slice().sort((a, b) => Math.abs(b.valore) - Math.abs(a.valore)).slice(0, 5)
  for (const e of daRipassare) {
    if (Math.abs(e.valore) < 0.02) continue
    // un episodio carico si riattiva più volte nella notte (da una a tre), ognuna rinforza un po' la direzione che aveva
    const volte = Math.min(3, 1 + Math.round(Math.abs(e.valore) * 6))
    for (let k = 0; k < volte; k++) { e.parole.forEach((w, j) => C.attende(w, j > 0)); C.esito(e.valore > 0 ? { bellezza: 0.25, compagnia: e.con.length ? 0.15 : 0 } : { paura: -0.25 }) }
    e.S += 1 // ripassato: si ricorderà più a lungo
  }
  store.episodi = tutti.sort((a, b) => b.g - a.g || Math.abs(b.valore) - Math.abs(a.valore)).slice(0, 40)
  // 3. il sogno: elementi da episodi diversi (residuo di oggi, a volte uno di 5–7 giorni fa), pesati dall'emozione;
  //    quelli che fanno paura pesano una volta e mezza
  const peso = (e: Episodio) => (Math.abs(e.valore) * (e.valore < 0 ? 1.5 : 1) + 0.05) * ritenzione(e, G.g)
  const pesca = (lista: Episodio[]) => { const t0 = lista.reduce((s, e) => s + peso(e), 0); let t = r() * t0; for (const e of lista) if ((t -= peso(e)) <= 0) return e; return lista[0] }
  const recenti = tutti.filter(e => G.g - e.g <= 1), lontani = tutti.filter(e => G.g - e.g >= 5 && G.g - e.g <= 7)
  if (!recenti.length) return null
  const e1 = pesca(recenti), e2 = lontani.length && r() < 0.4 ? pesca(lontani) : pesca(recenti.filter(e => e !== e1).length ? recenti.filter(e => e !== e1) : recenti)
  const a = e1.parole[Math.floor(r() * e1.parole.length)]
  let b = e2.parole.find(w => w !== a && !/^(bene|cose?|resto)$/.test(w)) ?? e2.parole[0]
  // un'associazione lontana: a volte la seconda cosa è un vicino di senso della prima, preso due passi più in là
  if (r() < 0.35) { const v1 = relationsOf(a, 2).map(x => x.b).filter(w => /^[a-zàèéìòù]+$/.test(w)); const v2 = v1.length ? relationsOf(v1[Math.floor(r() * v1.length)], 2).map(x => x.b).filter(w => /^[a-zàèéìòù]+$/.test(w) && w !== a && categorieNome(w).some(c => CONCRETE.has(c))) : []; if (v2.length) b = v2[Math.floor(r() * v2.length)] }
  const luogo = (r() < 0.5 ? e1.dove : e2.dove) || e1.dove || e2.dove || 'un posto che non conosco'
  const con = [...new Set([...e1.con, ...e2.con])].slice(0, 2)
  // 4. la cosa ibrida, immaginata e guardata (sveglia-sonno): cosa ci riconosce?
  let ricorda: string | undefined, ibr: [string, string] | undefined
  const F = formeCaricate()
  if (F && a && b && a !== b) {
    const ia = immagina(F, a, null), ib = immagina(F, b, null)
    if (ia && ib) {
      ibr = [a, b]
      if (o.vista) {
        const img = rendi(F, ibrido(ia.pezzi, ib.pezzi, r))
        const kc = kenyon(o.vista.fungo, proiezione(guarda(o.vista.occhio, img, { passi: 2 }).sguardi[0].pn))
        const x = riconosci(o.vista.fungo, kc, 3).find(z => !z.nome.startsWith('senso:') && z.somiglianza > 0.2)
        ricorda = x?.nome
      }
      // il legame del sogno diventa un'idea debole per domani
      if (o.mente) impara(o.mente, { s: a, r: 'con', o: b }, 0.5, 0.2, 'sogno', G.g)
    }
  }
  // il suono del sogno, dal pensiero della cosa più carica
  const tono = (e1.valore + e2.valore) / 2, incubo = tono < -0.15 || (e1.valore < -0.3 && r() < 0.6)
  let suono = ''
  try { const P = pensa(id, store, a, { mente: o.mente, vista: o.vista, r }), fitto = P.suono.pulsazioni / Math.max(1, P.suono.passi), triste = incubo || P.suono.modo !== 'maggiore'
    // la musica del sogno detta come la si ricorda, e non sempre (prima ogni sogno diceva «3 colpi su 12, in maggiore»)
    if (r() < 0.45) suono = `${pick0(r, ['in sottofondo', 'da qualche parte', 'lontano'])} ${P.suono.registro === 'grave' ? 'suonava una cosa bassa' : P.suono.registro === 'acuto' ? 'suonava una cosa acuta, come di vetro' : 'si sentiva una musica piano'}, ${fitto > 0.5 ? 'fitta, che non si fermava' : fitto < 0.3 ? 'lenta, con dei vuoti' : 'regolare'}${triste ? ', triste' : ''}` } catch { /* senza dati: il sogno è muto */ }
  // i macro-pezzi: nel sonno si ripassano anche le proprie immagini mentali, e le coppie di pezzi che tornano (un corpo
  // con due colonne a specchio sotto, una palla sopra una colonna) diventano il suo modo di dare forma alle cose
  // (l'idea delle astrazioni che si estraggono dai programmi già trovati: DreamCoder, Ellis e altri 2021; ShapeCoder)
  if (F && store.immagini?.length) {
    const m: Record<string, number> = {}
    for (const t of store.immagini) {
      const pz = ripensa(F, t).slice().sort((x, y) => y.cz - x.cz), firma = (p: Pezzo) => `${p.tolto ? '−' : ''}${p.tipo}${p.doppio ? '×2' : ''}`
      for (let i = 0; i + 1 < pz.length; i++) { const k = `${firma(pz[i])} sopra ${firma(pz[i + 1])}`; m[k] = (m[k] ?? 0) + 1 }
    }
    store.macro = Object.fromEntries(Object.entries(m).sort((x, y) => y[1] - x[1]).slice(0, 8))
  }
  // 5–6. il risveglio: il sogno resta come argomento e lascia un umore
  if (store.argomenti) for (const w of [a, b]) if (w) store.argomenti[w] = (store.argomenti[w] ?? 0) + 0.3
  // (l'umore del risveglio va alla chimica del corpo, non al valore delle cose: lo fa chi chiama, con `incubo` e `tono`)
  const chi = con.map(o.nome).filter(Boolean)
  const cosa = ibr ? `${art(a, 'ind')} che aveva qualcosa ${/^[aeiou]/.test(b) ? "d'" : 'di '}${b}` : art(a, 'ind')
  const fx = o.fem ? 'a' : 'o', pick = <T,>(l: T[]) => l[Math.floor(r() * l.length)]
  const risveglio = incubo ? pick([`Mi sono svegliat${fx} col cuore in gola.`, 'Ho acceso la luce e non riuscivo a riaddormentarmi.', `Mi sono svegliat${fx} sudat${fx}.`])
    : tono > 0.25 ? pick([`Mi sono svegliat${fx} content${fx}.`, 'Mi è rimasta addosso una specie di allegria.', 'Avrei voluto restarci ancora.'])
    : tono > 0.05 ? pick(['Al risveglio era già sbiadito.', 'Non era brutto, solo strano.', 'Ci ho pensato mentre facevo colazione.'])
    : pick(['Al risveglio non sapevo cosa voleva dire.', 'Non so perché me lo ricordo.', 'Ne è rimasto solo un pezzo.'])
  const testo = `${incubo ? 'Ho avuto un incubo' : 'Ho sognato'}: ero ${luogo === 'un posto che non conosco' ? 'in ' + luogo : in_(luogo)}${chi.length ? ` con ${chi.join(' e ')}` : ''}, c'era ${cosa}${ricorda ? `, sembrava ${art(ricorda, 'ind')}` : ''}${suono ? `; ${suono}` : ''}. ${risveglio}`
  const testoOk = testo.replace(/\bdi (il|lo|la|i|gli|le) /g, (_m, x) => ({ il: 'del ', lo: 'dello ', la: 'della ', i: 'dei ', gli: 'degli ', le: 'delle ' } as Record<string, string>)[x]).replace(/\bdi l'/g, "dell'").replace(/c'era (delle|dei|degli|due) ([^,;.]*?) che aveva /, "c'erano $1 $2 che avevano ").replace(/c'era (delle|dei|degli|due) /, "c'erano $1 ")
  // lo stesso sogno di un'altra notte non si riscrive (non ci si ricordano tutti i sogni: quello ripetuto sfuma)
  if (store.sogni?.some(x => x.testo === testoOk)) return null
  const S: Sogno = { g: G.g, testo: testoOk, elementi: [a, b].filter(Boolean), luogo, con, ibrido: ibr, ricorda, tono, incubo }
  store.sogni = [...(store.sogni ?? []), S].slice(-7)
  return S
}
