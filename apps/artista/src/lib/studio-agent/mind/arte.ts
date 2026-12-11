// La ricerca artistica libera (PROGETTO-COSCIENZA.md): ognuno ha due spinte, la CURIOSITÀ (cosa cercare, quanto lontano) e
// l'AMBIZIONE (quanto insistere, quanto rischiare). Quando una cosa gli torna in mente per giorni e le spinte bastano, nasce
// un'ossessione: «voglio trovare il modo di rappresentare il cervello». La cosa si scompone in parti (dal lessico: le parti
// che WordNet conosce), ognuna un problema aperto. Ogni giorno si legge (le voci che toccano il tema o una parte), si
// aprono studi quando in biblioteca c'è poco (e gli studi vanno a cercare fuori), si lavora su una parte con un mezzo
// (uno shader, un disegno a mano, un testo, una deduzione), e l'opera ha versioni. Dentro Copibolo si parla di opere: la
// tavola è solo il formato con cui la Redazione porta fuori. Le spinte si nutrono dei fatti: avanzare nutre l'ambizione,
// trovare nutre la curiosità, essere ignorati ferisce, e il carattere decide se ci si arrende o si raddoppia.
import { relationsOf, known, posDi, categorieNome } from '../reader/concepts'
import { art, genere } from '../voice/lingua'
import { frase } from './parla'
import { fraseDi, type Tesi } from './ragiona'
import type { Carattere } from './citta'

export type Spinte = { curiosita: number; ambizione: number; base: [number, number] }
export type Mezzo = 'shader' | 'disegno' | 'testo' | 'deduzione'
export type Idea = { g: number; mezzo: Mezzo; testo: string; da?: string }
export type Parte = { nome: string; fatta: number; idee: Idea[] }
export type RicercaArte = { id: string; chi: string; tema: string; desiderio: string; nata: number; stato: 'viva' | 'finita' | 'lasciata'; parti: Parte[]; visione: string[]; fonti: string[]; fame: number; versioni: { g: number; n: number; testo: string }[]; ultimo: number; generiche?: boolean }
export type Arte = { spinte: Record<string, Spinte>; ricerche: RicercaArte[]; n: number; /** le tavole vive di ognuno (mind/tavoleVive) */ tavole?: import('./tavoleVive').Tavole; /** il gusto per i mezzi: cresce con quello che uno giudica riuscito */ gusto?: Record<string, Partial<Record<Mezzo, number>>> }
type VoceMin = { id: string; nome: string; t: string; def?: string; fatto?: string; testo?: string; parole?: string[] }

const cl = (x: number) => Math.max(0.05, Math.min(1, x))
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 1000) / 1000 }

/** le spinte di uno: dal carattere, con un po' di suo; col tempo tornano verso la base */
export function spinteDi(A: Arte, id: string, c?: Partial<Carattere>): Spinte {
  if (A.spinte[id]) return A.spinte[id]
  const k = (x?: number) => x ?? 0.3
  const cu = cl(0.2 + 0.45 * k(c?.visionario) + 0.25 * k(c?.prudente) + 0.3 * (hash(id) - 0.5))
  const am = cl(0.2 + 0.35 * k(c?.testardo) + 0.35 * k(c?.trascinatore) - 0.15 * k(c?.malinconico) + 0.3 * (hash(id + '*') - 0.5))
  return (A.spinte[id] = { curiosita: cu, ambizione: am, base: [cu, am] })
}
export function nutri(S: Spinte, k: 'curiosita' | 'ambizione', d: number) { S[k] = cl(S[k] + d) }
/** un colpo all'ambizione: chi è testardo raddoppia, chi è malinconico si arrende un po' */
export function ferita(S: Spinte, c?: Partial<Carattere>) { const t = c?.testardo ?? 0.3, m = c?.malinconico ?? 0.3; nutri(S, 'ambizione', t > 0.6 ? 0.05 : -0.08 - 0.08 * m) }
/** «com'è fatto il cervello», «com'è fatta la memoria», «come sono fatte le forbici» */
const comeFatto = (w: string) => { const G = genere(w), pl = G.n === 'p'; return pl ? `come sono ${G.g === 'f' ? 'fatte' : 'fatti'}` : `com'è ${G.g === 'f' ? 'fatta' : 'fatto'}` }
const ritorna = (S: Spinte) => { S.curiosita += (S.base[0] - S.curiosita) * 0.05; S.ambizione += (S.base[1] - S.ambizione) * 0.05 }

export const ricercaDi = (A: Arte, id: string) => A.ricerche.find(x => x.chi === id && x.stato === 'viva')

/** le parti di una cosa: quelle che il lessico conosce; se non ne conosce, gli aspetti di chi la vuole rappresentare */
const CONCRETE = new Set(['animale', 'oggetto', 'corpo', 'cibo', 'luogo', 'cosa naturale', 'pianta', 'sostanza', 'forma'])
export const concreto = (w: string) => categorieNome(w).slice(0, 2).some(c => CONCRETE.has(c))
function partiDi(tema: string): string[] {
  if (!concreto(tema)) return ['forma', 'movimento', 'senso']
  const p = [...new Set(relationsOf(tema, 4).filter(t => t.rel === 'p' && t.a === tema).map(t => t.b).filter(b => /^[a-zàèéìòù]+( [a-zàèéìòù]+)?$/.test(b)))].slice(0, 6)
  return p.length >= 2 ? p : ['forma', 'movimento', 'senso']
}
/** una cosa che si può voler rappresentare: un nome che il lessico conosce */
export const rappresentabile = (w: string) => /^[a-zàèéìòù]{4,}$/.test(w) && !/^(tavol|opera|ricerca|redazione)/.test(w) && known(w) && posDi(w).has('n')

/** può nascere un'ossessione: un tema che torna (con la sua forza) e le spinte che bastano */
export function nasce(A: Arte, chi: string, g: number, temi: { tema: string; forza: number }[], r: () => number, c?: Partial<Carattere>): RicercaArte | undefined {
  if (ricercaDi(A, chi)) return undefined
  // un'ossessione è personale: pesa meno un tema su cui sono già in tanti; le cose concrete si rappresentano meglio
  const S = spinteDi(A, chi, c), quanti = (tema: string) => A.ricerche.filter(x => x.stato === 'viva' && x.tema === tema).length
  const buoni = temi.filter(t => rappresentabile(t.tema) && !A.ricerche.some(x => x.chi === chi && x.tema === t.tema && g - x.nata < 30))
    .map(t => ({ ...t, forza: t.forza * (concreto(t.tema) ? 1.4 : 0.8) / (1 + quanti(t.tema)) }))
  // nessuno sta a guardare: chi non ha un tema da rappresentare fa una ricerca concettuale (le cose astratte vanno agli
  // shader e alle parole); le spinte decidono quanto presto, non se. (Prima: nasceva di rado, solo con curiosità e
  // ambizione forti insieme e solo sulle cose rappresentabili.)
  const astratti = temi.filter(t => !rappresentabile(t.tema) && !A.ricerche.some(x => x.chi === chi && x.tema === t.tema && g - x.nata < 30)).map(t => ({ ...t, forza: t.forza * 0.7 / (1 + quanti(t.tema)) }))
  const t = buoni.sort((a, b) => b.forza - a.forza)[0] ?? astratti.sort((a, b) => b.forza - a.forza)[0]
  if (!t || r() > 0.3 + 0.7 * Math.pow(S.curiosita * S.ambizione, 0.7)) return undefined
  const il = art(t.tema, 'det')
  const desiderio = S.ambizione > S.curiosita + 0.15 ? `Voglio fare ${il} che nessuno ha mai fatto` : S.curiosita > S.ambizione + 0.15 ? `Voglio capire ${comeFatto(t.tema)} ${il}, e farlo vedere` : `Voglio trovare il modo di rappresentare ${il}`
  const R: RicercaArte = { id: 'ar' + (++A.n), chi, tema: t.tema, desiderio, nata: g, stato: 'viva', parti: partiDi(t.tema).map(nome => ({ nome, fatta: 0, idee: [] })), generiche: partiDi(t.tema)[0] === 'forma', visione: [], fonti: [], fame: Math.round(5 + S.curiosita * 45), versioni: [], ultimo: g }
  A.ricerche.push(R); if (A.ricerche.length > 700) A.ricerche.splice(0, A.ricerche.length - 700)
  return R
}

/** una voce tocca la ricerca se ne nomina il tema o una parte (la parola intera o una flessione) */
const flessa = (w: string) => { const rad = w.length > 5 ? w.slice(0, -1) : w; return (p: string) => p === w || (p.startsWith(rad) && p.length <= w.length + 2) }
function tocca(v: VoceMin, parole: string[]): string | undefined {
  const testo = `${v.nome} ${v.def ?? ''} ${v.fatto ?? ''} ${v.testo ?? ''} ${(v.parole ?? []).join(' ')}`.toLowerCase().split(/[^a-zàèéìòù]+/)
  return parole.find(w => testo.some(flessa(w)))
}
const detta = (t: Tesi) => { const s = frase(fraseDi(t, 'pres')); return s.charAt(0).toUpperCase() + s.slice(1) + '.' }

export type Ctx = { voci: () => VoceMin[]; tesiDi: (id: string) => Tesi[]; studia: (chi: string, tema: string, domanda: string) => boolean; nome: (id: string) => string; r: () => number; g: number }
/** un giorno di ricerca: leggere, cercare quando c'è poco, lavorare su una parte, contare le versioni. Ritorna le righe di cronaca */
export function giornoDiRicerca(A: Arte, R: RicercaArte, ctx: Ctx, c?: Partial<Carattere>): string[] {
  const { r, g } = ctx, S = spinteDi(A, R.chi, c), out: string[] = [], chi = ctx.nome(R.chi), il = art(R.tema, 'det')
  ritorna(S)
  // leggere: una voce nuova che tocca il tema o una parte; quello che dice entra nella visione
  const parole = [R.tema, ...(R.generiche ? [] : R.parti.map(p => p.nome))]
  const nuove = ctx.voci().filter(v => v.t !== 'persona' && !R.fonti.includes(v.id)).map(v => ({ v, w: tocca(v, parole) })).filter(x => x.w)
  for (const { v, w } of nuove.sort(() => r() - 0.5).slice(0, 1 + Math.round(S.curiosita * 2))) {
    R.fonti.push(v.id); nutri(S, 'curiosita', 0.01)
    const t = ctx.tesiDi(v.id).find(t => [t.s, t.o ?? ''].some(x => x.toLowerCase().includes(w!.slice(0, Math.max(4, w!.length - 1)))))
    if (t) { const d = detta(t); if (!R.visione.includes(d)) R.visione.push(d); R.visione = R.visione.slice(-14) }
  }
  // la fame: se le fonti sono meno di quelle che vuole, apre uno studio sulla parte meno conosciuta (lo studio cerca anche fuori)
  if (R.fonti.length < R.fame) {
    const p = R.parti.slice().sort((a, b) => a.idee.length - b.idee.length)[0]
    if (p && ctx.studia(R.chi, p.nome, `Cosa si sa ${art(p.nome, 'di')}? Per ${il} me ne serve di più.`)) out.push(`${chi} ha in biblioteca ${R.fonti.length} letture ${art(R.tema, 'su')}; ne vuole ${R.fame}: comincia a studiare ${art(p.nome, 'det')}.`)
  }
  // lavorare: la parte più indietro, con un mezzo; l'idea viene da una lettura che la tocca, se c'è
  if (r() < 0.35 + 0.5 * S.ambizione) {
    const p = R.parti.slice().sort((a, b) => a.fatta - b.fatta)[0]
    // il mezzo: quello che gli piace (il gusto cresce con quello che ha giudicato riuscito); la curiosità a volte ne prova un altro
    const mezzi: Mezzo[] = ['shader', 'disegno', 'testo', 'deduzione'], gu = (A.gusto ??= {})[R.chi] ??= {}
    // (il disegno parte un po' favorito: è la mano che fa vedere le cose; poi decide il gusto)
    const pesi = mezzi.map(m => r() < S.curiosita * 0.3 ? 1 : Math.max(0.05, gu[m] ?? (m === 'disegno' ? 2 : 1))), tot = pesi.reduce((a, b) => a + b, 0)
    let q = r() * tot, mezzo: Mezzo = mezzi[0]; for (let i = 0; i < mezzi.length; i++) if ((q -= pesi[i]) <= 0) { mezzo = mezzi[i]; break }
    const fonte = R.fonti.map(id => ctx.voci().find(v => v.id === id)).filter((v): v is VoceMin => !!v && !!tocca(v, R.generiche ? [R.tema] : [p.nome, R.tema])).sort(() => r() - 0.5).pop()
    const tesi = fonte ? ctx.tesiDi(fonte.id)[0] : undefined
    const lp = art(p.nome, 'det')
    const vis = R.visione.length ? R.visione[Math.floor(r() * R.visione.length)].replace(/\.$/, '') : ''
    const testo = mezzo === 'shader' ? `${lp}: uno shader che cresce${fonte ? `, pensando a «${fonte.nome}»` : ''}`
      : mezzo === 'disegno' ? `${lp}: un disegno a mano${fonte ? `, da «${fonte.nome}»` : ''}`
      : mezzo === 'testo' ? `${lp}: un testo${tesi ? ` — «${detta(tesi)}»` : ''}`
      : `${lp}: una deduzione${vis ? ` — ${vis.charAt(0).toLowerCase() + vis.slice(1)}` : ''}`
    p.idee.push({ g, mezzo, testo, da: fonte?.id }); p.idee = p.idee.slice(-6)
    const prima = Math.floor(R.parti.reduce((a, x) => a + x.fatta, 0))
    p.fatta = Math.min(1, p.fatta + 0.15 + 0.25 * S.ambizione + (fonte ? 0.1 : 0)); R.ultimo = g; nutri(S, 'ambizione', 0.02)
    const dopo = Math.floor(R.parti.reduce((a, x) => a + x.fatta, 0))
    if (dopo > prima) { const n = R.versioni.length + 1, desc = R.parti.filter(x => x.idee.length).map(x => x.idee[x.idee.length - 1].testo).slice(0, 3).join('; ')
      R.versioni.push({ g, n, testo: desc }); out.push(`${chi} ha una versione nuova ${art(R.tema, 'di')} (la ${n}ª): ${desc}.`) }
  }
  // finire o lasciare
  if (R.parti.every(p => p.fatta >= 1)) { R.stato = 'finita'; nutri(S, 'ambizione', 0.15); out.push(`${chi} ha finito ${il}: ${R.versioni.length} versioni, ${R.fonti.length} letture. ${R.visione.slice(-1)[0] ?? ''}`.trim()) }
  else if (g - R.ultimo > 6 && S.ambizione < 0.3) { R.stato = 'lasciata'; out.push(`${chi} lascia ${il} a metà.`) }
  return out
}

/** in conversazione: a che punto è, cosa non sa ancora fare; l'altro gli passa una lettura che lui non ha, o racconta la sua */
export function parlaDiRicerca(A: Arte, a: string, b: string, o: { letti: (id: string) => string[]; voce: (id: string) => VoceMin | undefined; r: () => number }): { chi: string; testo: string }[] | null {
  const R = ricercaDi(A, a); if (!R) return null
  const il = art(R.tema, 'det'), dietro = R.parti.slice().sort((x, y) => x.fatta - y.fatta)[0], avanti = R.parti.slice().sort((x, y) => y.fatta - x.fatta)[0]
  const fatto = avanti.idee.length ? `${avanti.idee[avanti.idee.length - 1].testo}` : ''
  const righe = [{ chi: a, testo: `${R.desiderio}. ${fatto ? `Per ora: ${fatto}. ` : ''}${dietro.idee.length ? `${art(dietro.nome, 'det').replace(/^./, s => s.toUpperCase())} ancora non mi convince.` : `${art(dietro.nome, 'det').replace(/^./, s => s.toUpperCase())} non so ancora come farlo.`}` }]
  if (R.visione.length && o.r() < 0.6) righe.push({ chi: a, testo: `Ho letto che ${R.visione[R.visione.length - 1].replace(/^./, s => s.toLowerCase())}` })
  // l'altro: una sua lettura che tocca una parte e che A non ha
  const sua = o.letti(b).map(o.voce).find((v): v is VoceMin => !!v && !R.fonti.includes(v.id) && !!tocca(v, [R.tema, ...R.parti.map(p => p.nome)]))
  const Rb = ricercaDi(A, b)
  if (sua) { const d = (sua.fatto ?? sua.def ?? '').split(/(?<=[.!?])\s/)[0]; righe.push({ chi: b, testo: `Hai letto «${sua.nome}»? ${d}` }); righe.push({ chi: a, testo: 'No. Me lo segno.' }); R.fonti.push(sua.id) }
  else if (Rb) righe.push({ chi: b, testo: `Io sto ${art(Rb.tema, 'su')}. ${Rb.desiderio}.` })
  else righe.push({ chi: b, testo: `E perché proprio ${il}?` }, { chi: a, testo: spinteDi(A, a).ambizione > spinteDi(A, a).curiosita ? `Perché nessuno l'ha mai fatto bene.` : `Perché non lo capisco.` })
  return righe
}

/** mettere ordine nelle ricerche nate con regole vecchie: parti rifatte (le cose astratte non hanno «cappello» e «chiusa»),
 *  il desiderio accordato, e su un tema inseguito da troppi restano i due più avanti (gli altri lasciano) */
export function riordina(A: Arte, g: number): string[] {
  const out: string[] = []
  for (const R of A.ricerche.filter(x => x.stato === 'viva')) {
    const giuste = partiDi(R.tema)
    if (giuste.join() !== R.parti.map(p => p.nome).join() && R.parti.every(p => p.fatta < 0.5)) { R.parti = giuste.map(nome => ({ nome, fatta: 0, idee: [] })); R.generiche = giuste[0] === 'forma' }
    R.desiderio = R.desiderio.replace(/(com'è|come sono) fatt[oaie] /, `${comeFatto(R.tema)} `)
    if (!rappresentabile(R.tema)) { R.stato = 'lasciata'; R.ultimo = g } // la tavola non è una cosa da rappresentare: è solo il formato d'uscita
  }
  const perTema = new Map<string, RicercaArte[]>()
  for (const R of A.ricerche.filter(x => x.stato === 'viva')) perTema.set(R.tema, [...(perTema.get(R.tema) ?? []), R])
  // nessuno è obbligato a lasciare: chi vede un altro molto più avanti sullo stesso tema giudica lui. Chi ha poca ambizione
  // e non è testardo può lasciare; gli altri continuano (a volte proprio per superarlo)
  const avanti = (R: RicercaArte) => R.fonti.length + R.versioni.length * 5
  for (const [, rs] of perTema) if (rs.length > 1) { const primo = rs.reduce((a, b) => avanti(b) > avanti(a) ? b : a)
    for (const R of rs) if (R !== primo && avanti(primo) > avanti(R) * 2 + 5) { const S = spinteDi(A, R.chi); if (S.ambizione < 0.3 && Math.random() < 0.2) { R.stato = 'lasciata'; R.ultimo = g; out.push(`lascia ${R.tema}: qualcuno è molto più avanti`) } else if (S.ambizione > 0.6) nutri(S, 'ambizione', 0.02) } }
  return out
}
