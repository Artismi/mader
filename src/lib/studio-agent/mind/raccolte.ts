// Le raccolte: le tavole vecchie le curano gli abitanti. Ognuno, quando gli va, può mettere in deposito una tavola che
// trova inutile (resta tutta, non si cancella niente: chiunque la può ripescare), fare una sua moodboard (il nome, quali
// tavole, come disporle: dal suo gusto e dai suoi geni), aprire un'area tematica, aggiungere o togliere tavole dalle
// raccolte sue o degli amici, riordinarle, rinominarle, unirsi a curarle. Nessuna regola dice cosa tenere: ognuno guarda
// le tavole con il suo gusto. Puro: niente DOM, gira anche in node.
import { vuole, scegliPer } from './individuo'
import { manoGeni, type Corpo } from './cervello'
import type { Mano } from './mani'

export type OperaR = { id: string; day: number; interest?: number; kept?: boolean; title?: string; intention?: { word?: string }; visual?: { features?: Record<string, number> }; autore?: { id: string; nome: string } }
export type Posto = { id: string; x: number; y: number; s: number; rot: number; da: string; perche?: string }
export type Disposizione = 'griglia' | 'fila' | 'cerchio' | 'nuvola' | 'libera'
export type Raccolta = { id: string; tipo: 'moodboard' | 'area'; nome: string; autore: string; curatori: string[]; tema?: string; perche: string; g0: number; g: number; disposizione: Disposizione; tavole: Posto[]; storia: { g: number; chi: string; fa: string }[] }
export type Depositata = { da: string; g: number; perche: string }
export type Raccolte = { raccolte: Raccolta[]; deposito: Record<string, Depositata>; ripescate?: Record<string, { da: string; g: number }> }

type AbR = { corpo?: Corpo; mano?: Mano; rel: Record<string, { aff: number }>; argomenti?: Record<string, number>; diario: { g: number; testo: string; peso: number; tag: string }[] }
type VitaR = { ab: Record<string, AbR>; giorno: number; cronaca: { g: number; testo: string }[]; raccolte?: Raccolte }

const r2 = (x: number) => Math.round(x * 1000) / 1000
const GUSTO = ['vuoto', 'densita', 'contrasto', 'saturazione', 'complessita', 'diagonali', 'terzi', 'squilibrio']
/** quanto una tavola è come la vuole lui (0-1), dal suo gusto */
const piace = (M: Mano, o: OperaR) => {
  const f = o.visual?.features; if (!f) return 0.4
  const ks = GUSTO.filter(k => typeof f[k] === 'number' && typeof M.gusto[k] === 'number')
  return ks.length ? 1 - ks.reduce((a, k) => a + Math.abs(f[k] - M.gusto[k]), 0) / ks.length : 0.4
}
const dista = (a?: Record<string, number>, b?: Record<string, number>) => {
  if (!a || !b) return 1
  const ks = Object.keys(a).filter(k => typeof b[k] === 'number'); return ks.length ? ks.reduce((t, k) => t + Math.abs(a[k] - b[k]), 0) / ks.length : 1
}
const parolaDi = (o: OperaR) => (o.intention?.word ?? '').toLowerCase()
const titolo = (o: OperaR) => (o.title && o.title.replace(/[—\-\s·]/g, '').length > 2 ? o.title.replace(/^\d+\/\d+ · /, '') : parolaDi(o) ? `una tavola su «${parolaDi(o)}»` : o.id.slice(0, 8))
/** «a» davanti al nome di una raccolta: all'area, al muro, a «storia» */
const a_ = (n: string) => n.startsWith("l'") ? `all'${n.slice(2)}` : n.startsWith('il ') ? `al ${n.slice(3)}` : `a ${n}`
/** «di» davanti a un nome: dell'astronoma, del geometra, della filosofa, di Gino */
const di_ = (n: string) => n.startsWith("l'") ? `dell'${n.slice(2)}` : n.startsWith('il ') ? `del ${n.slice(3)}` : n.startsWith('lo ') ? `dello ${n.slice(3)}` : n.startsWith('la ') ? `della ${n.slice(3)}` : `di ${n}`
const pick = <T,>(r: () => number, xs: T[]) => xs[Math.floor(r() * xs.length)]
const campione = <T,>(r: () => number, xs: T[], n: number) => { const out: T[] = []; for (let i = 0; i < n && xs.length; i++) out.push(xs[Math.floor(r() * xs.length)]); return out }

/** come dispone le tavole: chi ama l'ordine in griglia o in fila, chi no a nuvola o libere; la simmetria vuole il cerchio */
function disposizioneDi(g: ReturnType<typeof manoGeni>, M: Mano, r: () => number): Disposizione {
  const o = g.ordine, sim = M.gusto.terzi ?? 0.5
  const w: [Disposizione, number][] = [['griglia', o * 2], ['fila', o * (1 - (M.gusto.vuoto ?? 0.4))], ['cerchio', sim * 0.8], ['nuvola', (1 - o) * 1.2], ['libera', (1 - o) * (M.gusto.squilibrio ?? 0.3) * 2]]
  let u = r() * w.reduce((a, [, x]) => a + x, 0); for (const [d, x] of w) if ((u -= x) <= 0) return d
  return 'nuvola'
}
/** i posti sul piano (0-1): li calcola la disposizione, con lo scarto del suo gusto per le diagonali */
function disponi(R: Raccolta, M: Mano, r: () => number) {
  const n = R.tavole.length, d = R.disposizione, inc = (M.gusto.diagonali ?? 0.3)
  R.tavole.forEach((t, i) => {
    let x = 0.5, y = 0.5, s = 0.18
    if (d === 'griglia') { const c = Math.ceil(Math.sqrt(n)); x = (i % c + 0.5) / c; y = (Math.floor(i / c) + 0.5) / Math.ceil(n / c); s = 0.8 / c }
    else if (d === 'fila') { x = (i + 0.5) / n; y = 0.5; s = Math.min(0.3, 0.9 / n) }
    else if (d === 'cerchio') { const a = i / n * Math.PI * 2; x = 0.5 + Math.cos(a) * 0.35; y = 0.5 + Math.sin(a) * 0.35; s = Math.min(0.25, 1.6 / n) }
    else if (d === 'nuvola') { const a = i * 2.39996, q = Math.sqrt((i + 0.5) / n) * 0.42; x = 0.5 + Math.cos(a) * q; y = 0.5 + Math.sin(a) * q; s = 0.12 + 0.12 * r() }
    else { x = 0.1 + 0.8 * r(); y = 0.1 + 0.8 * r(); s = 0.08 + 0.2 * r() }
    t.x = r2(x); t.y = r2(y); t.s = r2(s); t.rot = r2((d === 'griglia' || d === 'fila' ? 0 : (r() - 0.5) * 0.5) * (0.3 + inc))
  })
}

type Atto = 'deposita' | 'ripesca' | 'moodboard' | 'area' | 'aggiungi' | 'togli' | 'riordina' | 'rinomina' | 'cura'

/** un giorno di raccolte: qualcuno, quando gli va, mette mano alle tavole vecchie. Ritorna le righe per la cronaca */
/** l'occhio di ognuno (eyes/occhioDi.ts), se chi chiama ce l'ha: sceglie le tavole per le moodboard al posto delle misure del
 *  gusto, e quello che uno mette nella sua moodboard lo insegna al suo occhio. Le moodboard sono la faccia visibile dell'occhio */
export type OcchioR = { piace: (id: string, o: OperaR) => number | undefined; ama: (id: string, o: OperaR) => void }
export function curaRaccolte(V: VitaR, opere: OperaR[], r: () => number, nomeDi: (id: string) => string, giornoAgente: number, occhio?: OcchioR): string[] {
  const R = (V.raccolte ??= { raccolte: [], deposito: {} }), out: string[] = []
  if (opere.length < 20) return out
  const vecchie = opere.filter(o => o.day <= giornoAgente - 15)
  if (!vecchie.length) return out
  const inRaccolta = new Set(R.raccolte.flatMap(x => x.tavole.map(t => t.id)))
  const perId = new Map(opere.map(o => [o.id, o]))
  const nota = (v: AbR, testo: string, peso: number) => { v.diario.push({ g: V.giorno, testo, peso, tag: 'raccolte' }); if (v.diario.length > 30) v.diario.shift() }
  for (const [id, v] of Object.entries(V.ab)) {
    if (!v.corpo || !v.mano) continue
    const g = manoGeni(v.corpo), M = v.mano, nome = nomeDi(id)
    // quanto gli va di curare: chi ama l'ordine e chi studia di più, chi è curioso un po'
    if (!vuole(id, 0.004 + 0.012 * g.ordine + 0.006 * g.curiosita + 0.004 * g.studio, r)) continue
    const mie = R.raccolte.filter(x => x.autore === id || x.curatori.includes(id))
    const amiche = R.raccolte.filter(x => !mie.includes(x) && (v.rel[x.autore]?.aff ?? 0) > 0.3)
    const W: [Atto, number][] = [
      ['deposita', 0.8 + g.ordine * 1.2 + g.ostinazione * 0.4], ['ripesca', Object.keys(R.deposito).length > 3 ? 0.1 + g.curiosita * 0.3 + (1 - g.ordine) * 0.15 : 0],
      ['moodboard', mie.filter(x => x.tipo === 'moodboard').length < 3 ? 0.3 + g.curiosita * 0.5 + (M.gusto.complessita ?? 0.4) * 0.3 : 0.05],
      ['area', 0.1 + g.studio * 0.4 + g.regia * 0.3], ['aggiungi', mie.length || amiche.length ? 0.6 + g.imitazione * 0.3 : 0],
      ['togli', mie.some(x => x.tavole.length > 4) ? 0.25 + g.ordine * 0.3 : 0], ['riordina', mie.length ? 0.15 + (1 - g.ordine) * 0.4 : 0],
      ['rinomina', mie.length ? 0.05 + (1 - g.ostinazione) * 0.1 : 0], ['cura', amiche.length ? 0.15 + g.imitazione * 0.4 : 0],
    ]
    let u = r() * W.reduce((a, [, x]) => a + x, 0), atto: Atto = 'deposita'
    for (const [a, x] of W) if ((u -= x) <= 0) { atto = a; break }
    // le parole che gli stanno a cuore: per i nomi e per scegliere
    const sue = Object.entries(v.argomenti ?? {}).filter(([k]) => /^[a-zàèéìòù]{4,}$/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k]) => k)
    const scegli = (n: number, tema?: string) => {
      const pool = campione(r, vecchie.filter(o => !R.deposito[o.id]), 160)
      return [...new Map(pool.map(o => [o.id, o])).values()].map(o => ({ o, w: (occhio?.piace(id, o) ?? piace(M, o)) + (tema && parolaDi(o) === tema ? 0.5 : 0) + (o.interest ?? 0.4) * 0.2 + r() * 0.15 * (1 + g.curiosita) }))
        .sort((a, b) => b.w - a.w).slice(0, n)
    }
    if (atto === 'deposita') {
      // inutile per lui: una tavola debole, non tenuta, che non è in nessuna raccolta, o il doppione di una tavola migliore
      const cand = campione(r, vecchie.filter(o => !R.deposito[o.id] && !inRaccolta.has(o.id)), 60)
      let best: { o: OperaR; perche: string; w: number } | null = null
      for (const o of cand) {
        const p = piace(M, o), int = o.interest ?? 0.5
        const gemella = campione(r, vecchie, 25).find(x => x.id !== o.id && (x.interest ?? 0) > int && dista(o.visual?.features, x.visual?.features) < 0.025)
        const w = (1 - p) * 0.6 + (1 - int) * 0.6 + (o.kept === false ? 0.3 : 0) + (gemella ? 0.5 : 0)
        // la ragione è quella che pesa di più per lui
        const ragioni: [string, number][] = [[`è il doppione di una tavola migliore («${titolo(perId.get(gemella?.id ?? '') ?? o)}»)`, gemella ? 0.5 : 0], ['è lontanissima dal suo gusto e non serve a nessuna raccolta', (1 - p) * 0.6], ['non dice niente: nessuno ci si è mai fermato', (1 - int) * 0.6], ['non l\'aveva tenuta neanche chi l\'ha fatta', o.kept === false ? 0.3 : 0]]
        const perche = ragioni.sort((a, b) => b[1] - a[1])[0][0]
        if (!best || w > best.w) best = { o, perche, w }
      }
      // si deposita solo se è convinto: chi è esigente (ostinazione) lo fa di più
      if (best && best.w > 0.75 - g.ostinazione * 0.2) {
        R.deposito[best.o.id] = { da: id, g: V.giorno, perche: best.perche }
        const t = `${nome} mette in deposito «${titolo(best.o)}»: ${best.perche}.`
        out.push(t); nota(v, `ho messo in deposito una tavola: ${best.perche}`, 0.2)
      }
    } else if (atto === 'ripesca') {
      // il deposito non è una tomba: chi trova lì dentro una tavola che gli piace la riporta fuori, e lo dice
      const dep = Object.keys(R.deposito).map(k => perId.get(k)).filter((o): o is OperaR => !!o)
      const o = dep.map(o => ({ o, p: piace(M, o) })).sort((a, b) => b.p - a.p)[0]
      if (o && o.p > 0.7 && !/doppione/.test(R.deposito[o.o.id].perche)) {
        const chi = R.deposito[o.o.id].da; delete R.deposito[o.o.id]; (R.ripescate ??= {})[o.o.id] = { da: id, g: V.giorno }
        out.push(`${nome} ripesca dal deposito «${titolo(o.o)}»${chi !== id ? `, che ci aveva messo ${nomeDi(chi)}` : ''}: ci ritrova il suo gusto al ${Math.round(o.p * 100)}%.`)
        nota(v, 'ho ripescato una tavola dal deposito', 0.3)
        if (chi !== id && V.ab[chi]) { const rel = (V.ab[chi].rel[id] ??= { aff: 0 } as never) as { aff: number }; rel.aff -= 0.02 }
      }
    } else if (atto === 'moodboard' || atto === 'area') {
      // il tema: un argomento suo, o (per un'area) la parola più frequente tra le vecchie che non ha ancora un'area
      let tema: string | undefined
      if (atto === 'area') {
        const conta: Record<string, number> = {}; for (const o of campione(r, vecchie, 400)) { const w = parolaDi(o); if (w.length > 3) conta[w] = (conta[w] ?? 0) + 1 }
        const hanno = new Set(R.raccolte.filter(x => x.tipo === 'area').map(x => x.tema))
        tema = Object.entries(conta).filter(([w]) => !hanno.has(w)).sort((a, b) => b[1] - a[1] + (r() - 0.5) * 3)[0]?.[0]
      } else tema = r() < 0.6 ? scegliPer(id, sue, r, w => [w]) : undefined
      const n = atto === 'area' ? 12 + Math.floor(r() * 16) : 5 + Math.floor((M.gusto.densita ?? 0.4) * 10)
      const scelte = scegli(n, tema).filter(x => atto === 'moodboard' || parolaDi(x.o) === tema || r() < 0.2)
      if (scelte.length >= 3) {
        const nomeR = atto === 'area' ? `l'area di «${tema}»` : tema ? (r() < 0.5 ? `«${tema}» secondo ${nome}` : `${tema}, ${['appunti', 'quello che resta', 'muro', 'tavolo', 'scorte', 'materiali', 'per dopo'][Math.floor(r() * 7)]}`) : `il muro ${di_(nome)}`
        const X: Raccolta = { id: `rc${V.giorno}-${id}-${Math.floor(r() * 1e4)}`, tipo: atto, nome: nomeR, autore: id, curatori: [id], tema, perche: atto === 'area' ? `«${tema}» torna in tante tavole e non aveva un posto` : tema ? `«${tema}» come lo vede chi l'ha aperta` : 'le tavole del suo gusto', g0: V.giorno, g: V.giorno, disposizione: disposizioneDi(g, M, r), tavole: scelte.map(x => ({ id: x.o.id, x: 0, y: 0, s: 0, rot: 0, da: id })), storia: [{ g: V.giorno, chi: id, fa: 'apre' }] }
        disponi(X, M, r); R.raccolte.push(X); for (const t of X.tavole) inRaccolta.add(t.id)
        out.push(`${nome} apre ${atto === 'area' ? 'un\'area tematica' : 'una moodboard'}, ${X.nome}: ${X.tavole.length} tavole ${X.disposizione === 'griglia' ? 'in griglia' : X.disposizione === 'fila' ? 'in fila' : X.disposizione === 'cerchio' ? 'in cerchio' : X.disposizione === 'nuvola' ? 'a nuvola' : 'sparse come vengono'}.`)
        nota(v, `ho aperto ${X.nome}`, 0.35)
      }
    } else if (atto === 'aggiungi' || atto === 'cura') {
      const X = atto === 'cura' ? pick(r, amiche) : pick(r, [...mie, ...amiche])
      if (!X) continue
      if (atto === 'cura' && !X.curatori.includes(id)) { X.curatori.push(id); X.storia.push({ g: V.giorno, chi: id, fa: 'si unisce' }); out.push(`${nome} si unisce a curare ${X.nome} con ${nomeDi(X.autore)}.`) }
      const gia = new Set(X.tavole.map(t => t.id))
      const nuove = scegli(3, X.tema).filter(x => !gia.has(x.o.id)).slice(0, 1 + Math.floor(r() * 3))
      if (nuove.length) {
        if (X.tipo === 'moodboard' && X.autore === id) for (const x of nuove) occhio?.ama(id, x.o)
        for (const x of nuove) X.tavole.push({ id: x.o.id, x: 0, y: 0, s: 0, rot: 0, da: id, perche: X.tema && parolaDi(x.o) === X.tema ? `parla di «${X.tema}»` : 'ci sta bene' })
        X.g = V.giorno; X.storia.push({ g: V.giorno, chi: id, fa: `aggiunge ${nuove.length}` }); disponi(X, M, r)
        if (atto === 'aggiungi') out.push(`${nome} aggiunge ${nuove.length} ${nuove.length > 1 ? 'tavole' : 'tavola'} ${a_(X.nome)}.`)
      }
    } else if (atto === 'togli') {
      const X = pick(r, mie.filter(x => x.tavole.length > 4)); if (!X) continue
      const peggio = X.tavole.map(t => ({ t, p: perId.get(t.id) ? piace(M, perId.get(t.id)!) : 0 })).sort((a, b) => a.p - b.p)[0]
      X.tavole = X.tavole.filter(t => t !== peggio.t); X.g = V.giorno; X.storia.push({ g: V.giorno, chi: id, fa: 'toglie 1' }); disponi(X, M, r)
      out.push(`${nome} toglie una tavola da ${X.nome}${peggio.t.da !== id ? `, l'aveva messa ${nomeDi(peggio.t.da)}` : ''}: non ci stava.`)
      if (peggio.t.da !== id && V.ab[peggio.t.da]) { const rel = (V.ab[peggio.t.da].rel[id] ??= { aff: 0 } as never) as { aff: number }; rel.aff -= 0.03 }
    } else if (atto === 'riordina') {
      const X = pick(r, mie); if (!X) continue
      const prima = X.disposizione; X.disposizione = disposizioneDi(g, M, r)
      if (X.disposizione === prima && r() < 0.5) X.tavole.sort(() => r() - 0.5)
      disponi(X, M, r); X.g = V.giorno; X.storia.push({ g: V.giorno, chi: id, fa: `riordina (${X.disposizione})` })
      out.push(`${nome} riordina ${X.nome}: ${prima === X.disposizione ? 'cambia l\'ordine delle tavole' : `da ${prima} a ${X.disposizione}`}.`)
    } else if (atto === 'rinomina') {
      const X = pick(r, mie.filter(x => x.tipo === 'moodboard')); const w = pick(r, sue)
      if (!X || !w) continue
      const prima = X.nome; X.nome = r() < 0.5 ? `«${w}»` : `${w} e ${X.tema ?? 'il resto'}`; X.g = V.giorno; X.storia.push({ g: V.giorno, chi: id, fa: `rinomina da ${prima}` })
      out.push(`${nome} cambia nome a ${prima}: ora è ${X.nome}.`)
    }
  }
  // le raccolte abbandonate (nessuno le tocca da molto e chi le ha aperte non c'è più) restano, ma si chiudono
  for (const X of R.raccolte) if (!V.ab[X.autore] && X.curatori.every(c => !V.ab[c]) && V.giorno - X.g > 60) X.storia.push({ g: V.giorno, chi: '', fa: 'resta chiusa' })
  if (out.length) V.cronaca.push(...out.slice(0, 6).map(testo => ({ g: V.giorno, testo })))
  return out
}

/** per il sito: le raccolte con i posti, il deposito con le ragioni */
export function raccoltePerIlSito(R: Raccolte | undefined, nomeDi: (id: string) => string) {
  if (!R) return null
  return {
    raccolte: R.raccolte.map(x => ({ id: x.id, tipo: x.tipo, nome: x.nome, autore: nomeDi(x.autore), curatori: x.curatori.map(nomeDi), tema: x.tema, perche: x.perche, disposizione: x.disposizione, g0: x.g0, g: x.g, tavole: x.tavole.map(t => ({ ...t, da: nomeDi(t.da) })) })),
    deposito: Object.entries(R.deposito).map(([id, d]) => ({ id, da: nomeDi(d.da), g: d.g, perche: d.perche })),
  }
}
/** le tavole in deposito: escono dal territorio e dalle riprese, finché qualcuno non le ripesca */
export const inDeposito = (V: { raccolte?: Raccolte } | null | undefined) => new Set(Object.keys(V?.raccolte?.deposito ?? {}))
