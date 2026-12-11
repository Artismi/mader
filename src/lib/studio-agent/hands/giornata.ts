// La giornata libera e l'assemblea del giorno.
// Durante il giorno non c'è un ciclo: ognuno ha davanti tutto quello che può fare e sceglie, guardando il suo stato,
// cosa gli conta di più adesso: iniziare una tavola, tornarci sopra, studiare (l'atelier), portare un suo pezzo nella
// tavola di un altro, animare una sua tavola, collegarla a un'altra. Può fare più cose, nell'ordine che vuole; chi
// stamattina non ha fatto niente viene prima. Tutti gli strumenti che ci sono (il disegno a mano, gli shader, la seduta
// con i suoi occhi, i testi) sono mani a disposizione, non un binario.
// L'assemblea del giorno è fissa: un facilitatore che cambia, ognuno racconta cosa ha fatto e perché, gli altri
// commentano, si vedono i legami tra le tavole e si decide per consenso cosa collegare e cosa è pronto per uscire.
import type { Sheet } from './sheet'
import { emptySheet, fullLayer } from './sheet'
import { textLayer } from './tools'
import { serializza, ricostruisci } from './cassetto'
import { seduta, type Seduto, type Pezzo } from './seduta'
import { lavoraRicerche } from './atelier'
import * as T from '../transport'
import type { Arte } from '../mind/arte'
import { tavoleDi, nuova, versione, collega, affinita, ultima, migliore, diChi, type TavolaViva, type Elemento, type AnimaStrato } from '../mind/tavoleVive'
import type { Features } from '../core/types'
import { uid } from '../core/rng'

type Ab = Record<string, { corpo?: unknown; rel?: Record<string, { aff?: number }>; mano?: { firma?: { tone?: string; face?: string } } }>
type Ric = { chi: string; tema: string; desiderio?: string; stato?: string; mani?: number; parti?: { nome: string; img?: string; voto?: number; idee?: { mezzo?: string; testo?: string }[] }[] }
export type Fatto = { chi: string; azione: string; detto: string; tavola?: string }
export type Ctx = { A: Arte & { attivi?: Record<string, number> }; ab: Ab; g: number; r: () => number; nome: (id: string) => string; geni: (id: string) => Record<string, number>; frase: (id: string) => string | null
  gusto: (f: Features) => number; tono: (id: string) => { bg: string; ink: string; face: string }; reelVicino: boolean; tempo: number; log: (m: string) => void; legame?: (a: string, b: string) => number; ingl?: (w: string) => string }

const MANI = ['tavola', 'inchiostro', 'figura', 'campo', 'parola', 'ritmo']
const vero = (C: Ctx, id: string) => /^c\d+-/.test(id) && !!C.ab[id]?.corpo
const ricerche = (C: Ctx) => ((C.A.ricerche ?? []) as unknown as Ric[]).filter(R => R.stato === 'viva')
const carica = (src: string) => new Promise<HTMLCanvasElement | null>(ok => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d')!.drawImage(i, 0, 0); ok(c) }; i.onerror = () => ok(null); i.src = src })
const mezzo = (p: { idee?: { mezzo?: string }[] }) => p.idee?.[p.idee.length - 1]?.mezzo ?? ''

/** il pezzo migliore della ricerca di uno (un disegno, uno shader, un testo fatto immagine) */
async function pezzoDi(C: Ctx, chi: string): Promise<Pezzo | null> {
  // (i lavori di parole non entrano come immagine di un foglio: il loro testo diventa il testo della tavola)
  const R = ricerche(C).find(x => x.chi === chi), q = R?.parti?.filter(p => p.img && !['testo', 'deduzione'].includes(mezzo(p))).sort((a, b) => (b.voto ?? 0) - (a.voto ?? 0))[0]; if (!R || !q?.img) return null
  const cv = await carica(q.img); if (!cv) return null
  return { id: `${R.chi}:${R.tema}:${q.nome}`, chi: R.chi, tema: R.tema, parte: q.nome, cv, perche: `porto ${q.nome} della mia ricerca su «${R.tema}», fatto ${mezzo(q) === 'shader' ? 'con uno shader' : mezzo(q) === 'disegno' ? 'a mano' : 'a parole'}${R.desiderio ? `, perché ${R.desiderio.replace(/^./, x => x.toLowerCase())}` : ''}.` }
}
const seduto = (C: Ctx, id: string): Seduto => ({ id, nome: C.nome(id), geni: C.geni(id), tema: ricerche(C).find(R => R.chi === id)?.tema })
/** chi passa a dare una mano: gli amici, e chi ricerca cose vicine */
function vicini(C: Ctx, chi: string, tema: string | undefined, n: number): string[] {
  const amici = Object.entries(C.ab[chi]?.rel ?? {}).filter(([id, x]) => (x.aff ?? 0) > 0.2 && vero(C, id)).sort((a, b) => (b[1].aff ?? 0) - (a[1].aff ?? 0)).map(([id]) => id)
  const affini = tema ? ricerche(C).filter(R => R.chi !== chi && vero(C, R.chi)).map(R => ({ id: R.chi, v: R.tema === tema ? 1 : (C.legame?.(R.tema, tema) ?? 0) })).filter(x => x.v > 0.2).sort((a, b) => b.v - a.v).map(x => x.id) : []
  return [...new Set([...amici.slice(0, 2), ...affini.slice(0, 3)])].filter(id => id !== chi).sort(() => C.r() - 0.5).slice(0, n)
}
const elementiDi = (s: Sheet, pezzi: Pezzo[]): Elemento[] => s.layers.filter(l => !l.meta?.text).map(l => { const p = pezzi.find(x => 'pz:' + x.id === l.id); return { kind: l.kind, tema: p?.tema, chi: p?.chi, dove: [l.x, l.y] as [number, number] } })
async function salva(s: Sheet, T0: TavolaViva, g: number): Promise<string> { const id = `${T0.id}-v${T0.versioni.length + 1}-g${g}-${uid().slice(0, 4)}`; await T.riponiFoglio(id, JSON.stringify(serializza(s))); return id }
async function apri(V: { foglio: string }): Promise<Sheet | null> { const j = await T.prendiFoglio(V.foglio).catch(() => null); if (!j) return null; try { return await ricostruisci(JSON.parse(j)) } catch { return null } }

// ── le azioni ────────────────────────────────────────────────────────────────────────────────────────────────────
async function inizia(C: Ctx, chi: string): Promise<Fatto | null> {
  const R = ricerche(C).find(x => x.chi === chi), mio = await pezzoDi(C, chi); if (!R || !mio) return null
  const tono = C.tono(chi), W = 1080, H = 1350, TT = tavoleDi(C.A)
  // il punto di partenza: il suo pezzo grande, e se trova qualcuno vicino, un pezzo suo accanto; il testo è una frase sua
  const amici = vicini(C, chi, R.tema, 3), altri = (await Promise.all(amici.map(id => pezzoDi(C, id)))).filter((x): x is Pezzo => !!x)
  let s = emptySheet(W, H, tono.bg)
  s = { ...s, layers: [{ ...fullLayer(s, 'fondo-' + uid(), 'fondo', (() => { const c = document.createElement('canvas'); c.width = 8; c.height = 10; const g = c.getContext('2d')!; g.fillStyle = tono.bg; g.fillRect(0, 0, 8, 10); return c })()) }] }
  s.layers.push({ id: 'pz:' + mio.id, kind: 'disegno', canvas: mio.cv, x: 0.5, y: 0.42, scale: 0.72, rot: 0, alpha: 1, blend: 'multiply' })
  // il testo: quello che ha scritto o dedotto nella sua ricerca (il suo pensiero), poi il suo desiderio; il diario solo se manca tutto
  const scritti = (R.parti ?? []).flatMap(p => (p.idee ?? []).filter(i => ['testo', 'deduzione'].includes(i.mezzo ?? '') && i.testo && i.testo.length > 12 && i.testo.length < 180).map(i => i.testo!))
  const testo = scritti[scritti.length - 1] ?? R.desiderio ?? C.frase(chi) ?? R.tema
  s = await textLayer(s, { text: testo, face: tono.face as never, sizePx: Math.round(W * 0.045), color: tono.ink, x: 0.5, y: 0.86, align: 'center', maxW: 0.78 })
  const { T: TV } = nuova(TT, chi, R.tema, [R.tema, ...(R.desiderio ?? '').toLowerCase().split(/[^a-zàèéìòù]+/).filter(w => w.length > 4), ...testo.toLowerCase().split(/[^a-zàèéìòù]+/).filter(w => w.length > 5)], C.g)
  const S2 = seduta({ tavola: s, seduti: [seduto(C, chi), ...amici.map(id => seduto(C, id))], pezzi: [mio, ...altri], r: C.r, gusto: C.gusto, giri: 5, tentativi: 6, carta: tono.bg })
  for (const v of S2.verbale.slice(1)) C.log(`  ${v}`)
  versione(TV, { g: C.g, foglio: await salva(S2.tavola, TV, C.g), anima: [], voto: S2.dopo, nota: 'la prima versione', chi, elementi: elementiDi(S2.tavola, [mio, ...altri]) })
  return { chi, azione: 'inizia', tavola: TV.id, detto: `ha iniziato una tavola su «${R.tema}»${altri.length ? ` con un pezzo di ${altri.map(p => C.nome(p.chi)).join(' e ')}` : ''}` }
}
async function ritorna(C: Ctx, chi: string, TV: TavolaViva): Promise<Fatto | null> {
  const V = ultima(TV); if (!V) return null; const s = await apri(V); if (!s) return null
  const tono = C.tono(chi), amici = vicini(C, chi, TV.concetto, 3), pezzi = (await Promise.all([chi, ...amici].map(id => pezzoDi(C, id)))).filter((x): x is Pezzo => !!x)
  const S2 = seduta({ tavola: s, seduti: [seduto(C, chi), ...amici.map(id => seduto(C, id))], pezzi, r: C.r, gusto: C.gusto, giri: 5, tentativi: 6, carta: tono.bg, facilitatori: [] })
  if (S2.dopo <= V.voto + 0.01) return { chi, azione: 'ritorna', tavola: TV.id, detto: `è tornato sulla tavola «${TV.concetto}», ma non ha trovato come migliorarla` }
  const mosse = S2.verbale.filter(x => /si tiene/.test(x)).map(x => x.split(': ').slice(1).join(': ').split('. Si prova')[0]).slice(0, 2)
  versione(TV, { g: C.g, foglio: await salva(S2.tavola, TV, C.g), anima: V.anima, voto: S2.dopo, nota: mosse.join('; ') || 'ritocchi', chi, elementi: elementiDi(S2.tavola, pezzi) })
  return { chi, azione: 'ritorna', tavola: TV.id, detto: `è tornato sulla tavola «${TV.concetto}» (${Math.round(V.voto * 100)} → ${Math.round(S2.dopo * 100)}): ${mosse.join('; ') || 'ritocchi'}` }
}
async function porta(C: Ctx, chi: string, TV: TavolaViva): Promise<Fatto | null> {
  const V = ultima(TV), mio = await pezzoDi(C, chi); if (!V || !mio) return null; const s = await apri(V); if (!s) return null
  const at = s.layers.findIndex(l => !!l.meta?.text), L = s.layers.slice(); L.splice(at < 0 ? L.length : at, 0, { id: 'pz:' + mio.id, kind: 'disegno', canvas: mio.cv, x: 0.25 + C.r() * 0.5, y: 0.3 + C.r() * 0.4, scale: 0.3, rot: 0, alpha: 0.9, blend: 'multiply' })
  const autore = await pezzoDi(C, TV.chi), pezzi = [mio, ...(autore ? [autore] : [])]
  const S2 = seduta({ tavola: { ...s, layers: L }, seduti: [seduto(C, TV.chi), seduto(C, chi)], pezzi, r: C.r, gusto: C.gusto, giri: 4, tentativi: 6, carta: s.bg })
  if (S2.dopo < V.voto - 0.02) return { chi, azione: 'porta', tavola: TV.id, detto: `ha proposto un suo pezzo per la tavola di ${C.nome(TV.chi)}, ma con quello non regge: ${C.nome(TV.chi)} non lo tiene` }
  versione(TV, { g: C.g, foglio: await salva(S2.tavola, TV, C.g), anima: V.anima, voto: S2.dopo, nota: `${C.nome(chi)} ci porta ${mio.parte} della sua ricerca su «${mio.tema}»`, chi, elementi: elementiDi(S2.tavola, pezzi) })
  return { chi, azione: 'porta', tavola: TV.id, detto: `ha portato ${mio.parte} (ricerca su «${mio.tema}») nella tavola di ${C.nome(TV.chi)} su «${TV.concetto}»` }
}
function anima(C: Ctx, chi: string, TV: TavolaViva): Fatto | null {
  const V = ultima(TV); if (!V) return null; const g = C.geni(chi), G = (k: string) => g[k] ?? 0.5
  // le mani che vuole, dal suo gusto: chi ama il vuoto lascia che la tavola si costruisca, chi ama il contrasto l'inchiostro,
  // chi è curioso la sabbia della musica o il campo dei numeri, chi scrive la parola, chi ha forza il ritmo
  const vuole: Record<string, number> = { tavola: G('vuoto'), inchiostro: G('contrasto'), figura: G('curiosita') * 0.8 + G('complessita') * 0.3, campo: G('codice') * 0.7 + G('complessita') * 0.3, parola: G('testi'), ritmo: G('forza') * 0.8 }
  const ord = MANI.slice().sort((a, b) => (vuole[b] + C.r() * 0.3) - (vuole[a] + C.r() * 0.3)), n = 1 + Math.round(G('complessita') * 2)
  const strati: AnimaStrato[] = ord.slice(0, n).map((m, i) => ({ mano: m, chi, fondi: i ? (G('contrasto') > 0.6 ? 'multiply' : 'source-over') : 'source-over', alfa: i ? 0.4 + G('forza') * 0.5 : 1 }))
  V.anima = strati
  return { chi, azione: 'anima', tavola: TV.id, detto: `ha animato la tavola «${TV.concetto}»: ${strati.map(x => x.mano).join(', ')}` }
}
function collegaUna(C: Ctx, chi: string, TV: TavolaViva, altra: TavolaViva, v: number): Fatto {
  collega(tavoleDi(C.A), TV.id, altra.id)
  return { chi, azione: 'collega', tavola: TV.id, detto: `ha collegato la sua tavola «${TV.concetto}» con quella di ${C.nome(altra.chi)} su «${altra.concetto}» (affinità ${Math.round(v * 100)})` }
}

/** la giornata libera: ognuno sceglie dal suo stato; chi ha fatto meno negli ultimi giorni viene prima */
export async function giornataLibera(C: Ctx): Promise<Fatto[]> {
  const t0 = performance.now(), TT = tavoleDi(C.A), att = (C.A.attivi ??= {}), fatti: Fatto[] = []
  const gente = Object.keys(C.ab).filter(id => vero(C, id) && ricerche(C).some(R => R.chi === id)).sort((a, b) => (att[a] ?? -1) - (att[b] ?? -1) || C.r() - 0.5)
  for (const chi of gente) {
    if (performance.now() - t0 > C.tempo) break
    const g = C.geni(chi), G = (k: string) => g[k] ?? 0.5, mie = diChi(TT, chi).filter(t => t.stato !== 'uscita'), R = ricerche(C).find(x => x.chi === chi)
    const haPezzo = !!R?.parti?.some(p => p.img)
    // può fare più cose di fila, finché ne ha voglia (ambizione, forza)
    for (let k = 0; k < 1 + Math.round(G('forza') * 2) && performance.now() - t0 < C.tempo; k++) {
      const peggiore = mie.filter(t => t.versioni.length).sort((a, b) => (migliore(a)!.voto) - (migliore(b)!.voto))[0]
      const senzaAnima = mie.find(t => t.versioni.length && !ultima(t)!.anima.length)
      const altre = TT.l.filter(t => t.chi !== chi && t.stato !== 'uscita' && t.versioni.length)
      const perPorta = R ? altre.map(t => ({ t, v: t.concetto === R.tema ? 1 : (C.legame?.(R.tema, t.concetto) ?? 0) + affinita(t, { ...t, parole: [R.tema] } as TavolaViva) })).sort((a, b) => b.v - a.v)[0] : undefined
      const perLegame = mie.filter(t => t.versioni.length).flatMap(t => altre.filter(o => !t.legami.includes(o.id)).map(o => ({ t, o, v: affinita(t, o, C.legame) }))).sort((a, b) => b.v - a.v)[0]
      // quanto conta adesso ogni cosa (lo stato, non un ordine)
      const u: Record<string, number> = {
        inizia: haPezzo ? 0.9 / (1 + mie.length) : 0,
        ritorna: peggiore ? (1 - migliore(peggiore)!.voto) * 0.9 + (C.reelVicino ? 0.2 : 0) : 0,
        studia: R ? ((R.mani ?? -9) >= C.g ? 0.05 : 0.45 + G('curiosita') * 0.2) : 0,
        porta: perPorta && haPezzo ? perPorta.v * (0.3 + G('imitazione') * 0.4) : 0,
        anima: senzaAnima ? 0.45 + (C.reelVicino ? 0.3 : 0) : 0,
        collega: perLegame ? perLegame.v * 0.6 : 0,
      }
      const scelta = Object.entries(u).map(([a, v]) => ({ a, v: v + (C.r() - 0.5) * 0.25 * (0.5 + G('temperamento')) })).sort((a, b) => b.v - a.v)[0]
      if (!scelta || scelta.v < 0.08) break
      let f: Fatto | null = null
      try {
        if (scelta.a === 'inizia') f = await inizia(C, chi)
        else if (scelta.a === 'ritorna' && peggiore) f = await ritorna(C, chi, peggiore)
        else if (scelta.a === 'studia') { const out = await lavoraRicerche(C.A, { g: C.g, r: C.r, nome: C.nome, ingl: C.ingl, chi: [chi], tempo: 25000 }); f = { chi, azione: 'studia', detto: out[0] ?? 'ha studiato' } }
        else if (scelta.a === 'porta' && perPorta) f = await porta(C, chi, perPorta.t)
        else if (scelta.a === 'anima' && senzaAnima) f = anima(C, chi, senzaAnima)
        else if (scelta.a === 'collega' && perLegame) f = collegaUna(C, chi, perLegame.t, perLegame.o, perLegame.v)
      } catch (e) { C.log(`${C.nome(chi)} prova a ${scelta.a}, ma non riesce (${e instanceof Error ? e.message.slice(0, 60) : e})`) }
      if (!f) break
      fatti.push(f); att[chi] = C.g; C.log(`${C.nome(chi)} ${f.detto}.`)
      if (f.azione === 'inizia') mie.push(TT.l[TT.l.length - 1])
    }
  }
  return fatti
}

// ── l'assemblea del giorno ───────────────────────────────────────────────────────────────────────────────────────
/** fissa, ogni giorno: un facilitatore che cambia, ognuno racconta, si commenta, si vedono i legami, si decide insieme */
export function assembleaDelGiorno(C: Ctx, fatti: Fatto[], facilitatori: string[] = []): { verbale: string[]; facilitatore: string } {
  const TT = tavoleDi(C.A), verbale: string[] = [], presenti = [...new Set(fatti.map(f => f.chi))]
  if (!presenti.length) return { verbale: ['Assemblea: oggi non c\'è niente da raccontare.'], facilitatore: '' }
  const G = (id: string, k: string) => C.geni(id)[k] ?? 0.5
  const fac = presenti.filter(id => !facilitatori.includes(id)).sort((a, b) => (G(b, 'curiosita') + (1 - G(b, 'temperamento')) + C.r() * 0.5) - (G(a, 'curiosita') + (1 - G(a, 'temperamento')) + C.r() * 0.5))[0] ?? presenti[0]
  verbale.push(`Assemblea del giorno: facilita ${C.nome(fac)}. Presenti ${presenti.length}. Ordine del giorno: cosa ha fatto ognuno, i legami tra le tavole, cosa è pronto.`)
  // ognuno racconta (in ordine di mano alzata: chi ha fatto di più, chi ha più voglia di parlare)
  const giri = presenti.map(id => ({ id, n: fatti.filter(f => f.chi === id).length, v: G(id, 'testi') + C.r() * 0.3 })).sort((a, b) => b.n + b.v - a.n - a.v)
  for (const p of giri.slice(0, 12)) verbale.push(`${C.nome(p.id)}: ${fatti.filter(f => f.chi === p.id).map(f => f.detto).slice(0, 3).join('; ')}.`)
  if (giri.length > 12) verbale.push(`(e altri ${giri.length - 12} raccontano più in breve)`)
  // i legami: tavole di oggi che raccontano storie vicine; chi le ha viste lo propone, se nessuno è contrario si collegano
  const oggi = [...new Set(fatti.map(f => f.tavola).filter(Boolean))].map(id => TT.l.find(t => t.id === id)!).filter(Boolean)
  const coppie = oggi.flatMap((a, i) => oggi.slice(i + 1).map(b => ({ a, b, v: affinita(a, b, C.legame) }))).filter(x => x.a.chi !== x.b.chi && !x.a.legami.includes(x.b.id) && x.v > 0.25).sort((a, b) => b.v - a.v).slice(0, 4)
  // ogni proposta si discute: chi parla la porta, gli altri la pesano col loro metro; chi la trova sotto la sua soglia
  // obietta e spiega; si passa se nessuno blocca (chi non è convinto ma non blocca si fa da parte)
  const voci = presenti.slice().sort(() => C.r() - 0.5).slice(0, 10)
  const discuti = (chi: string, proposta: string, valore: (id: string) => number, soglia: (id: string) => number, perche: (id: string) => string) => {
    const pesi = voci.filter(id => id !== chi).map(id => ({ id, d: valore(id) - soglia(id) }))
    const blocca = pesi.filter(x => x.d < -0.12), dubbi = pesi.filter(x => x.d < 0 && x.d >= -0.12)
    verbale.push(`${C.nome(chi)} propone ${proposta}. ${blocca.length ? `${blocca.map(x => `${C.nome(x.id)} blocca (${perche(x.id)})`).join('; ')}: non passa.` : `Nessuno blocca${dubbi.length ? `; ${dubbi.map(x => C.nome(x.id)).join(' e ')} ${dubbi.length > 1 ? 'si fanno' : 'si fa'} da parte` : ''}: passa.`}`)
    return !blocca.length }
  for (const { a, b, v } of coppie) { const chi = presenti.filter(id => id !== a.chi && id !== b.chi).sort(() => C.r() - 0.5)[0] ?? a.chi
    // quanto due tavole stanno insieme lo vede ognuno a modo suo: chi ama l'ordine vuole storie molto vicine
    const ok = discuti(chi, `di collegare «${a.concetto}» di ${C.nome(a.chi)} e «${b.concetto}» di ${C.nome(b.chi)}`, () => v, id => 0.3 + G(id, 'simmetria') * 0.3 + G(id, 'ostinazione') * 0.15, id => `per ${C.nome(id)} raccontano cose troppo diverse`)
    if (ok) collega(TT, a.id, b.id) }
  // cosa è pronto: chi l'ha fatta lo propone quando è venuta meglio delle sue altre; gli altri la guardano col loro metro
  // (chi ha più forza e più contrasto chiede di più) e possono chiedere un altro giro
  for (const t of TT.l.filter(t => t.stato === 'aperta' && t.versioni.length >= 2 && presenti.includes(t.chi))) { const best = migliore(t)!.voto, sue = diChi(TT, t.chi).filter(x => x !== t && x.versioni.length).map(x => migliore(x)!.voto), media = sue.length ? sue.reduce((s, v) => s + v, 0) / sue.length : 0.4
    if (best < media || best <= 0.3) continue
    if (discuti(t.chi, `che la tavola «${t.concetto}» è pronta (${t.versioni.length} versioni, al ${Math.round(best * 100)}%)`, () => best, id => 0.4 + G(id, 'forza') * 0.25 + G(id, 'contrasto') * 0.15, id => `${C.nome(id)} chiede ancora un giro`)) t.stato = 'pronta' }
  return { verbale, facilitatore: fac }
}
