// Il vissuto: quello che è successo davvero a uno, detto con le sue parole. Il cervello tiene gli episodi (cervello.ts,
// `Ricordo`: che cosa ho fatto, dove, a che ora, con chi, com'è andata, quanto me l'aspettavo, che cosa è cambiato nei
// bisogni). Qui un episodio diventa un FATTO: una proposizione che la mente sa ragionare («il torchio è il contrario
// della noia») e il racconto che la regge («ieri pomeriggio ero al torchio, da solo, e la noia è sparita»).
// Serve a due cose: avere di che parlare (le cose della propria vita, non solo i principi del mestiere) e avere delle
// PROVE: quando uno dice perché, o quando non è d'accordo, porta un caso suo («io ci sono stata stamattina, e niente»).
// È l'induzione dagli esempi e la revisione con le prove di NARS (Wang 2013, «Non-Axiomatic Logic») [a memoria] in
// piccolo: una credenza pratica vale per quanti casi la reggono e quanti la smentiscono. Puro.

import type { Prop } from './mente'
import { PULSIONI, TRATTI, LUOGHI_T, PAROLA_P, type Corpo, type Ricordo, type Pulsione } from './cervello'

export type Fatto = { p: Prop; w: number; testo: string; ore: number; forza: number; a: string; ep: Ricordo; scena: string; fem: boolean }

const LUOGO: Record<string, string> = { casa: 'a casa', piazza: 'in piazza', mensa: 'alla mensa', biblioteca: 'in biblioteca', bottega: 'in bottega', officina: 'in officina',
  osservatorio: "all'osservatorio", archivio: "all'archivio", assemblea: "all'assemblea", guardaroba: 'al guardaroba', fontana: 'alla fontana', giardino: 'in giardino', sala: 'in sala', confine: 'al confine', strada: 'per strada' }
// che cosa è successo a un bisogno, detto senza genere (scende: è passato; sale: è venuto)
const GIU: Record<Pulsione, string> = { fame: 'mi è passata la fame', sonno: 'ho recuperato il sonno', cura: 'mi sono tolto lo sporco di dosso', compagnia: 'la solitudine è passata',
  svago: 'la noia è sparita', rabbia: 'mi è sbollita la rabbia', paura: 'la paura se n\'è andata', ispirazione: 'mi sono venute delle idee', materiali: 'ho trovato i materiali che mi servivano', bellezza: 'ho visto qualcosa di bello' }
const SU: Record<Pulsione, string> = { fame: 'mi è venuta una gran fame', sonno: 'mi è venuto sonno', cura: 'mi sono sporcato tutto', compagnia: 'mi sono sentito solo',
  svago: 'mi sono annoiato a morte', rabbia: 'mi è salita la rabbia', paura: 'mi è venuta paura', ispirazione: 'non mi è venuta nessuna idea', materiali: 'ho finito i materiali', bellezza: 'era tutto brutto' }
const femm = (t: string, fem: boolean) => fem ? t.replace(/\b(tolto|sporcato|sentito|annoiato)\b/g, m => m.slice(0, -1) + 'a') : t

/** quando, rispetto ad adesso: «stamattina», «ieri sera», «tre giorni fa» */
export function quando(ep: Ricordo, ora: number): string {
  const fa = ora - ep.o, h = ep.t.map(i => TRATTI[i]).find(x => x?.startsWith('h:'))?.slice(2) ?? ''
  const fascia = ({ mattina: 'mattina', pomeriggio: 'pomeriggio', sera: 'sera', notte: 'notte' } as Record<string, string>)[h] ?? ''
  const oggiH = ora % 24, giorni = Math.floor((fa + (24 - oggiH)) / 24) // quanti cambi di giorno ci sono stati
  if (fa <= 2) return 'poco fa'
  if (giorni <= 0) return fascia === 'notte' ? 'stanotte' : fascia ? 'st' + (fascia === 'pomeriggio' ? 'o pomeriggio' : fascia === 'mattina' ? 'amattina' : 'asera') : 'oggi'
  if (giorni === 1) return fascia === 'notte' ? "l'altra notte" : 'ieri' + (fascia ? (fascia === 'mattina' ? ' mattina' : ' ' + fascia) : '')
  if (giorni <= 6) return `${['', '', 'due', 'tre', 'quattro', 'cinque', 'sei'][giorni]} giorni fa`
  return "qualche tempo fa"
}
const conChi = (ep: Ricordo) => { const t = new Set(ep.t.map(i => TRATTI[i])); if (ep.x?.some((q, j) => j % 2 === 0 && PULSIONI[q] === 'compagnia' && (ep.x![j + 1] ?? 0) < -0.05)) return t.has('c:amico') ? 'con un amico' : '' // («da solo: la solitudine è passata» non si dice)
  return t.has('c:amico') ? 'con un amico' : t.has('c:rivale') ? 'con uno che non sopporto' : t.has('c:gente') ? 'in mezzo alla gente' : t.has('c:solo') ? 'da solo' : '' }
// il posto si dice solo se la cosa sta in più posti e il ricordo ne ha uno di quelli (il torchio è in bottega: non serve dirlo)
const dove = (ep: Ricordo, possibili?: string[]) => { if (!possibili || possibili.length < 2) return ''; const l = ep.t.map(i => TRATTI[i]).find(x => x?.startsWith('l:') && possibili.includes(x.slice(2)))?.slice(2); return l && (LUOGHI_T as readonly string[]).includes(l) ? LUOGO[l] : '' }
/** «al torchio», «alla tavolata della mensa», «a una panchina» */
export const aCosa = (label: string) => label.replace(/^(il|lo|la|l'|i|gli|le|un|una|uno) ?/, (m, a) => ({ il: 'al ', lo: 'allo ', la: 'alla ', "l'": "all'", i: 'ai ', gli: 'agli ', le: 'alle ', un: 'a un ', una: 'a una ', uno: 'a uno ' } as Record<string, string>)[a] ?? m)

/** il cambiamento più grande nei bisogni in un episodio: [pulsione, quanto] (negativo: è sceso) */
function principale(ep: Ricordo): [Pulsione, number] | null {
  if (!ep.x?.length) return null; let b: [Pulsione, number] | null = null
  for (let j = 0; j < ep.x.length; j += 2) { const p = PULSIONI[ep.x[j]], q = ep.x[j + 1]; if (p && (!b || Math.abs(q) > Math.abs(b[1]))) b = [p, q] }
  return b && Math.abs(b[1]) > 0.05 ? b : null
}

/** i fatti di una vita: gli episodi che si possono raccontare, dal più vivo (forte e recente) */
export function fattiDi(c: Corpo | undefined, o: { label: (a: string) => string | undefined; dove?: (a: string) => string[]; fem?: boolean; max?: number }): Fatto[] {
  const E = c?.epi; if (!E?.length) return []
  const ora = c!.ore ?? 0, out: Fatto[] = []
  for (const ep of E) {
    const lab = o.label(ep.a); if (!lab) continue
    const m = principale(ep), fa = ora - ep.o, forza = (ep.s ?? Math.abs(ep.R)) * 0.995 ** fa
    // la proposizione che l'episodio regge: «x è il contrario di quel bisogno» se l'ha tolto; se l'ha fatto salire, il contrario
    const p: Prop = m ? { s: ep.a, r: 'contro', o: PAROLA_P[m[0]] } : { s: ep.a, r: 'vale', o: 'bene' }, w = m ? (m[1] < 0 ? 1 : -1) : Math.sign(ep.R) || 1
    const q = quando(ep, ora), parti = [`${q === 'poco fa' ? 'Poco fa' : q[0].toUpperCase() + q.slice(1)} ero ${aCosa(lab)}`, dove(ep, o.dove?.(ep.a)), conChi(ep)].filter(Boolean)
    // la sorpresa: se è andata molto meglio o molto peggio di come pensavo, lo dico
    const bene = m ? m[1] < 0 : ep.R > 0, sorpresa = ep.d === undefined ? '' : ep.d > 0 ? (bene ? pick2(ep.o, ['e non me l\'aspettavo', 'meglio di quanto pensassi']) : 'ma pensavo peggio') : (bene ? pick2(ep.o, ['ma mi aspettavo di più', 'però meno di quanto speravo']) : pick2(ep.o, ['e ci contavo', 'e non me l\'aspettavo proprio']))
    const esito = m ? femm(m[1] < 0 ? GIU[m[0]] : SU[m[0]], !!o.fem) : ep.R > 0 ? 'è andata bene' : 'è andata male'
    out.push({ p, w, testo: `${parti.join(', ')}: ${esito}${sorpresa ? ', ' + sorpresa : ''}`, ore: fa, forza, a: ep.a, ep, scena: parti.join(', '), fem: !!o.fem })
  }
  return out.sort((a, b) => b.forza - a.forza).slice(0, o.max ?? 24)
}
const pick2 = (k: number, l: string[]) => l[Math.abs(k) % l.length]

/** le prove di una proposizione nella propria vita: i casi che la reggono e quelli che la smentiscono (NARS: w+ e w−) */
export function prove(F: Fatto[], p: Prop): { pro: Fatto[]; contro: Fatto[] } {
  const pro: Fatto[] = [], contro: Fatto[] = [], bi = PULSIONI.findIndex(q => PAROLA_P[q] === p.o)
  for (const f of F) {
    if (f.p.s !== p.s) continue
    if (p.r === 'vale') { const s = f.ep.R; if (Math.abs(s) > 0.05) (s > 0 ? pro : contro).push(f) }
    else if (p.r === 'contro' && bi >= 0 && f.ep.x) { // quel bisogno, in quell'episodio: è sceso (regge) o salito o rimasto lì (smentisce)
      let q: number | undefined; for (let j = 0; j < f.ep.x.length; j += 2) if (f.ep.x[j] === bi) q = f.ep.x[j + 1]
      if (q === undefined) continue
      const P = PULSIONI[bi], esito = q < -0.04 ? GIU[P] : q > 0.04 ? SU[P] : RESTA[P], g = { ...f, testo: `${f.scena}: ${femm(esito, f.fem)}` }
      ;(q < -0.04 ? pro : contro).push(g) }
  }
  return { pro, contro }
}
const RESTA: Record<Pulsione, string> = { fame: 'la fame è rimasta tale e quale', sonno: 'il sonno è rimasto', cura: 'sono rimasto sporco come prima', compagnia: 'mi sono sentito solo lo stesso',
  svago: 'la noia è rimasta lì', rabbia: 'la rabbia non è passata', paura: 'la paura è rimasta', ispirazione: 'nessuna idea', materiali: 'niente materiali', bellezza: 'niente di bello' }
/** frequenza e fiducia alla NARS: f = w+/w, c = w/(w+1) */
export const veritaDa = (pro: number, contro: number) => { const w = pro + contro; return { f: w ? pro / w : 0.5, c: w / (w + 1) } }
