// ── la redazione dei testi: le parole di una tavola si studiano, non si inventano ──
// Tutta la città lavora ai testi della tavola, divisa in sottosquadre. I LETTORI vanno in biblioteca e leggono le voci
// vicine al tema della tavola (concetti, casi, citazioni, con chi l'ha detto, in quale opera, quando). I CERCATORI vanno
// fuori (Wikipedia, Wikizionario) per il tema e per i vuoti che i lettori hanno trovato: quello che trovano completa la
// biblioteca, con la fonte e il nome di chi l'ha chiesto. Gli SCRITTORI, con il materiale davanti, propongono un testo
// ciascuno (una definizione, un caso con il suo luogo e la sua data, una citazione, quello che si è trovato fuori, il
// legame fra il tema e una voce). Poi votano tutti: vince il testo che dice qualcosa di vero sul tema della tavola, con
// la sua fonte. Se niente è pertinente, la redazione lo dice e la tavola tiene il suo testo.
import * as T from '../transport'
import { fondoPronto, caricaFondo, consulta, tutte, voce as voceDi, lacuneDi, segnala, colma, estratto, chiEra, quando, primaFrase, type Biblioteca, type Voce, type Raccolta } from './biblioteca'

export type Redattore = { id: string; nome: string; geni: Record<string, number> }
export type TestoTavola = { titolo: string; corpo?: string; fonte?: string }
export type EsitoRedazione = { testi: TestoTavola; verbale: string[]; voce?: string; materiale: number; forma?: string }

const g = (p: Redattore, k: string) => p.geni[k] ?? 0.5
/** l'articolo determinativo maschile o femminile giusto davanti a un nome (il, lo, l', la) */
const art = (n: string) => { const w = n.trim().toLowerCase(); if (/^[aeiouàèéìòù]/.test(w)) return "l'"; if (/(a|tà|tù|[zsg]ione|trice)$/.test(w.split(' ')[0]) && !/(ema|amma|oma|ista)$/.test(w.split(' ')[0])) return 'la '; return /^(s[^aeiou]|z|gn|ps|x|y|pn)/.test(w) ? 'lo ' : 'il ' }
/** un nome al plurale (molteplici bozze, i quanti, le cose): primo nome in -i, o due parole in -e */
const plurale = (n: string) => { const w = n.trim().toLowerCase().split(/\s+/); return /i$/.test(w[0]) && !/(si|ti|ri)$/.test(w[0]) && w[0].length > 3 || (w.length > 1 && /e$/.test(w[0]) && /e$/.test(w[w.length - 1]) && !/(ione|ore|ale|ile|ente|ante)$/.test(w[0])) }
const cap = (s: string) => s ? s.charAt(0).toUpperCase() + s.slice(1) : s
const radice = (w: string) => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').slice(0, Math.max(4, Math.min(6, w.length - 2)))
const VUOTE = new Set('della delle degli dello nella nelle negli sulla sulle come cosa sono anche dove quando perché perche questo questa quello quella essere fare fatto sempre ancora chi pensa passando potrebbe servire dato buca avercela debba fosse fossero sarebbe stato stata tavola tavole città citta giorno capitolo'.split(' '))
const conTempo = <T2>(p: Promise<T2>, ms: number) => Promise.race([p, new Promise<null>(res => setTimeout(() => res(null), ms))])
/** taglia a una frase finita entro n caratteri */
const entro = (t: string, n: number) => { t = t.replace(/\s+/g, ' ').trim(); if (t.length <= n) return t; const s = t.slice(0, n), k = Math.max(s.lastIndexOf('. '), s.lastIndexOf('? '), s.lastIndexOf('! ')); return k > n * 0.45 ? s.slice(0, k + 1) : s.replace(/[\s,;:][^\s,;:]*$/, '') + '…' }
const paroleDi = (t: string) => (t.match(/[A-Za-zÀ-ÿ]{4,}/g) ?? []).map(w => w.toLowerCase()).filter(w => !VUOTE.has(w))

/** le parole del tema di una tavola: prima quelle tra «», poi i nomi della scheda, poi le altre parole (non i nomi propri) */
export function temaDi(o: { titolo?: string; corpo?: string; a?: string; b?: string; parola?: string }, nomi: Set<string> = new Set()): string[] {
  const out: string[] = [], add = (w?: string, libera = true) => { const x = (w ?? '').toLowerCase().trim(); if (x.length >= 4 && !VUOTE.has(x) && !(libera && nomi.has(x)) && !out.includes(x)) out.push(x) }
  // le parole tra «» sono il tema anche quando un abitante porta quel nome («chi pensa a «storia»»)
  for (const t of [o.titolo, o.corpo]) for (const m of (t ?? '').matchAll(/«([^»]{3,40})»/g)) add(m[1], false)
  add(o.a); add(o.b)
  for (const t of [o.titolo, o.corpo]) for (const w of (t ?? '').match(/(?<![A-Za-zÀ-ÿ])[a-zà-ÿ][a-zà-ÿ]{3,}/g) ?? []) add(w)
  // la parola della giornata chiude il tema: accompagna, non comanda
  const sei = out.slice(0, 5); if (o.parola) { const x = o.parola.toLowerCase().trim(); if (x.length >= 4 && !sei.includes(x)) sei.push(x) }
  return sei
}

/** il fondo della biblioteca, se il giro non l'ha ancora caricato (le raccolte stanno nel sito, accanto alle tavole) */
let caricando: Promise<boolean> | null = null
export function assicuraFondo(): Promise<boolean> {
  if (fondoPronto()) return Promise.resolve(true)
  if (typeof fetch === 'undefined') return Promise.resolve(false)
  return (caricando ??= (async () => {
    try {
      const nomi = (await (await fetch('/biblioteca/raccolte/index.json')).json()) as string[]
      const rs = (await Promise.all(nomi.map(async n => (await fetch(`/biblioteca/raccolte/${n}`)).json()))) as Raccolta[]
      const tesi = Object.assign({}, ...await Promise.all(rs.map(async R => { try { const x = await fetch(`/biblioteca/raccolte/tesi-${R.id}.json`); return x.ok ? await x.json() : {} } catch { return {} } })))
      caricaFondo(rs, tesi); return true
    } catch { caricando = null; return false }
  })())
}

/** quanto una voce parla del tema: le parole del tema che ritrovo nel nome, nella definizione, nel fatto */
function pertinenza(tema: string[], testo: string): number {
  const ps = paroleDi(testo).map(radice), rs = tema.flatMap(t => t.split(/\s+/)).filter(w => w.length >= 4).map(radice)
  return rs.reduce((n, m, i) => n + (ps.some(p => p === m || p.startsWith(m) || m.startsWith(p)) ? (i === 0 ? 1.5 : 1) : 0), 0)
}
const testoDi = (v: Voce) => [v.nome, v.def, v.testo, v.fatto, v.poi, ...(v.parole ?? [])].filter(Boolean).join(' ')
const diChi = (v: Voce) => [v.chi?.join(' e '), v.opera ? `«${v.opera}»` : '', v.anno ? String(v.anno) : quando(v)].filter(Boolean).join(', ')
const fonteDi = (v: Voce) => v.fonte ? `fonte: ${v.fonte.replace(/^https?:\/\//, '').replace(/^([^/]+)\/wiki\//, '$1 — ').replace(/_/g, ' ').slice(0, 60)}` : v.opera ? `fonte: ${v.opera}${v.chi?.length ? ` — ${v.chi.join(', ')}` : ''}${v.anno ? `, ${v.anno}` : ''}` : `fonte: biblioteca di Copibolo, ${v.nome}`

type Materiale = { k: 'voce'; v: Voce; da: Redattore; p: number } | { k: 'fuori'; q: string; testo: string; url: string; fonte: string; da: Redattore; p: number }
type Proposta = { di: Redattore; forma: string; t: TestoTavola; m: Materiale; p: number; concreto: number }

export async function redazione(o: {
  B: Biblioteca; chi: Redattore[]; tema: string[]; usate: Set<string>; r: () => number; giorno: number; nome?: (id: string) => string
  /** al più quante ricerche fuori (la rete costa tempo) */ cerca?: number; tempo?: number
  /** le forme delle ultime tavole della serie: chi vota le sente ripetute */ recenti?: string[]
}): Promise<EsitoRedazione | null> {
  const { B, r, tema } = o, verbale: string[] = []
  if (!o.chi.length || !tema.length) { verbale.push(`Redazione dei testi: ${!tema.length ? 'la tavola non ha un tema da studiare' : 'non c\'è nessuno'}.`); return { testi: { titolo: '' }, verbale, materiale: -1 } }
  const fondo = await assicuraFondo()
  // ── le sottosquadre: ognuno va dove il suo gusto lo porta ──
  const SQ = { lettori: (p: Redattore) => g(p, 'curiosita') * 0.8 + g(p, 'testi') * 0.5, cercatori: (p: Redattore) => g(p, 'novita') * 0.8 + g(p, 'ostinazione') * 0.5, scrittori: (p: Redattore) => g(p, 'testi') * 0.9 + g(p, 'forza') * 0.4 }
  const squadre: Record<keyof typeof SQ, Redattore[]> = { lettori: [], cercatori: [], scrittori: [] }
  for (const p of o.chi) { const k = (Object.keys(SQ) as (keyof typeof SQ)[]).map(k => ({ k, v: SQ[k](p) + r() * 0.4 })).sort((a, b) => b.v - a.v)[0].k; squadre[k].push(p) }
  for (const k of Object.keys(squadre) as (keyof typeof SQ)[]) if (!squadre[k].length) squadre[k].push(o.chi[Math.floor(r() * o.chi.length)])
  const primi = (k: keyof typeof SQ, n: number) => squadre[k].slice().sort((a, b) => SQ[k](b) - SQ[k](a)).slice(0, n)
  verbale.push(`Redazione dei testi: il tema è «${tema.slice(0, 3).join('», «')}». ${o.chi.length} abitanti si dividono: in biblioteca a leggere (${squadre.lettori.length}), fuori a cercare (${squadre.cercatori.length}), al tavolo a scrivere (${squadre.scrittori.length}); alla fine votano tutti.`)

  // ── i lettori in biblioteca ──
  const mat: Materiale[] = [], viste = new Set<string>()
  const CITTA = (v: Voce) => v.r === 'copibolo' || v.id.startsWith('cop-') || /copibolo/i.test(`${v.nome} ${v.dove ?? ''}`)
  const scaffale = fondo ? tutte(B).filter(v => v.t !== 'lettura' && v.t !== 'persona' && !CITTA(v) && !o.usate.has(v.id)).map(v => ({ v, p: pertinenza(tema, testoDi(v)) })).filter(x => x.p > 0).sort((a, b) => b.p - a.p) : []
  if (fondo) verbale.push(`  In biblioteca, sul tema, ci sono ${scaffale.length} voci${scaffale.length ? ` (la più vicina: «${scaffale[0].v.nome}»)` : ''}.`)
  if (fondo) for (const p of primi('lettori', 6)) {
    // il lettore prende la voce più vicina al tema che nessuno ha ancora in mano; se ha già un filo (una voce letta), una volta su tre lo segue
    const filo = [...viste].flatMap(id => voceDi(B, id)?.legami ?? []).map(id => voceDi(B, id)).filter((v): v is Voce => !!v && v.t !== 'lettura' && !CITTA(v) && !viste.has(v.id) && !o.usate.has(v.id))
    let v: Voce | undefined = filo.length && r() < 0.33 * (0.5 + g(p, 'curiosita')) ? filo[Math.floor(r() * filo.length)] : scaffale.filter(x => !viste.has(x.v.id)).slice(0, 3).sort((a, b) => b.p + r() * 0.8 - a.p - r() * 0.8)[0]?.v
    if (!v) v = consulta(B, p.id, { parole: tema, r, g: o.giorno })
    if (!v || viste.has(v.id) || o.usate.has(v.id) || CITTA(v)) continue
    viste.add(v.id); const pt = pertinenza(tema, testoDi(v)); mat.push({ k: 'voce', v, da: p, p: pt })
    const dc = diChi(v), cosa = v.t === 'caso' ? `il caso «${v.nome}»${v.dove ? ` (${v.dove}${v.anno ? `, ${v.anno}` : ''})` : ''}` : v.t === 'citazione' ? `una citazione${v.chi?.length ? ` di ${v.chi.join(' e ')}` : ''}` : `«${v.nome}»${dc ? ` (${dc})` : ''}`
    verbale.push(`  ${p.nome} legge in biblioteca ${cosa}: ${entro(primaFrase(v.def ?? v.fatto ?? v.testo ?? ''), 150)}${pt ? '' : ' Non c\'entra molto col tema, lo dice.'}`)
    for (const l of lacuneDi(B, v)) { segnala(B, l, p.id, o.giorno); verbale.push(`  ${p.nome} segna un vuoto: ${l.campo === 'chi' ? `chi è ${l.q}?` : `cosa vuol dire «${l.q}»?`}`) }
  }
  else verbale.push('  La biblioteca oggi non si apre: si lavora con quello che si trova fuori.')

  // ── i cercatori fuori: il tema, e i vuoti appena segnati (quello che si trova completa la biblioteca) ──
  const cercatori = primi('cercatori', 3), nCerca = o.cerca ?? 3, ms = o.tempo ?? 7000
  let rete = true, k = 0
  const fuori = async (q: string, def: boolean) => {
    let x = (await conTempo(T.read(`mode=voce&t=${encodeURIComponent(q)}`), ms))?.[0], e = estratto(x?.text, q)
    if (!e) { x = (await conTempo(T.read(`mode=cerca&q=${encodeURIComponent(q)}&n=1`), ms))?.[0]; e = estratto(x?.text, q) }
    if (!e && def) { const d = (await conTempo(T.define(q), ms))?.definition; if (d) { e = estratto(d, ''); x = { url: 'it.wiktionary.org', source: 'Wikizionario', title: q, text: d, kind: 'wiki' } as typeof x } }
    return e && x ? { e, url: x.url, fonte: x.source } : null }
  for (const q of tema.slice(0, 2)) {
    if (k >= nCerca || !rete) break
    const p = cercatori[k++ % cercatori.length]
    try { const f = await fuori(q, true)
      if (f) { mat.push({ k: 'fuori', q, testo: f.e, url: f.url, fonte: f.fonte, da: p, p: pertinenza(tema, f.e) + 1 }); verbale.push(`  ${p.nome} cerca fuori «${q}» (${f.fonte}): ${entro(f.e, 150)}`) }
      else { verbale.push(`  ${p.nome} cerca fuori «${q}»: ${'non trova niente che ne parli davvero'}.`); if (k === 1) rete = (await conTempo(T.read('mode=voce&t=Italia'), ms))?.length ? true : false } }
    catch { rete = false }
  }
  if (!rete) verbale.push('  Fuori non risponde nessuno: oggi la ricerca resta in biblioteca.')
  for (const l of B.lacune.filter(l => [...viste].includes(l.voce)).slice(0, Math.max(0, nCerca - k + 1))) {
    if (!rete) break
    const p = cercatori[k++ % cercatori.length], v = voceDi(B, l.voce)
    try { const f = await fuori(l.campo === 'def' ? (v?.wiki ?? l.q) : l.q, l.campo === 'def')
      if (f) { const nv = colma(B, l, f.e, f.url, o.giorno); verbale.push(`  ${p.nome} colma il vuoto (${l.campo === 'chi' ? `chi è ${l.q}` : `«${l.q}»`}): ${entro(f.e, 140)} La biblioteca si completa${nv ? `, con la fonte (${f.fonte})` : ''}.`) }
      else verbale.push(`  ${p.nome} cerca ${l.q}: fuori non c'è niente di sicuro; il vuoto resta segnato.`) }
    catch { rete = false }
  }
  if (!mat.length) { verbale.push('  Non c\'è materiale: la tavola tiene il suo testo.'); return { testi: { titolo: '' }, verbale, materiale: -1 } }

  // ── gli scrittori: ognuno prende un materiale e ne fa un testo, nella forma che gli somiglia ──
  const proposte: Proposta[] = []
  const ordinati = mat.slice().sort((a, b) => b.p - a.p)
  for (const [i, p] of primi('scrittori', 5).entries()) {
    const m = ordinati[i % ordinati.length]
    let t: TestoTavola | null = null, forma = ''
    if (m.k === 'voce') {
      const v = m.v, dc = diChi(v), def = v.def ?? '', fr = primaFrase(def || v.fatto || v.testo || '')
      const forme: [string, number, () => TestoTavola | null][] = [
        ['definizione', 0.5 + g(p, 'ostinazione'), () => v.t === 'concetto' && def ? { titolo: cap(v.nome), corpo: entro(`${def}${dc ? ` (${dc})` : ''}`, 230), fonte: fonteDi(v) } : null],
        ['frase', 0.4 + g(p, 'novita'), () => fr.length >= 30 && fr.length <= 130 ? { titolo: fr, corpo: entro(`${v.t === 'caso' ? v.nome : cap(v.nome)}${dc ? `: ${dc}` : ''}.${v.poi ? ` ${primaFrase(v.poi)}` : ''}`, 200), fonte: fonteDi(v) } : null],
        ['caso', 0.6 + g(p, 'curiosita'), () => v.t === 'caso' && v.fatto ? { titolo: [v.dove, v.anno ?? quando(v)].filter(Boolean).join(', ') || cap(v.nome), corpo: entro(`${v.fatto}${v.poi ? ` ${v.poi}` : ''}`, 230), fonte: fonteDi(v) } : null],
        ['domanda', 0.3 + g(p, 'curiosita') * 0.6, () => v.t === 'concetto' && def ? { titolo: plurale(v.nome) ? `Che cosa sono ${/e$/.test(v.nome.trim().split(/\s+/).pop()!) ? 'le' : /^(s[^aeiou]|z|gn|ps|[aeiou])/i.test(v.nome) ? 'gli' : 'i'} ${v.nome}?` : `Che cos'è ${art(v.nome)}${v.nome}?`, corpo: entro(def, 200), fonte: fonteDi(v) } : null],
        ['legame', 0.3 + g(p, 'novita') * 0.7, () => def || v.fatto ? { titolo: `${cap(tema[0])}, come ${v.t === 'caso' ? v.nome : `${art(v.nome)}${v.nome}`}`, corpo: entro(`${def || v.fatto}${dc ? ` (${dc})` : ''}`, 220), fonte: fonteDi(v) } : null],
        ['citazione', 1.2, () => v.t === 'citazione' && (v.testo || v.def) ? { titolo: `«${entro((v.testo ?? v.def)!, 120).replace(/^«|»$/g, '')}»`, corpo: dc ? cap(dc) : undefined, fonte: fonteDi(v) } : null],
      ]
      const ok = forme.map(([f, w, mk]) => ({ f, w: w + r() * 0.5, t: mk() })).filter(x => x.t).sort((a, b) => b.w - a.w)[0]
      if (ok) { t = ok.t; forma = ok.f }
    } else {
      const fr = primaFrase(m.testo)
      t = r() < 0.5 && fr.length >= 30 && fr.length <= 130 ? { titolo: fr, corpo: undefined, fonte: `fonte: ${m.fonte} — ${m.q}` } : { titolo: cap(m.q), corpo: entro(m.testo, 230), fonte: `fonte: ${m.fonte} — ${m.q}` }
      forma = 'ricerca'
    }
    if (!t || proposte.some(x => x.t.titolo === t!.titolo)) continue
    const concreto = m.k === 'voce' ? (m.v.chi?.length ? 1 : 0) + (m.v.opera ? 1 : 0) + (m.v.anno || m.v.quando ? 0.6 : 0) + (m.v.dove ? 0.6 : 0) : 1.2
    proposte.push({ di: p, forma, t, m, p: m.p, concreto })
    verbale.push(`  ${p.nome} scrive (${forma}): «${entro(t.titolo, 90)}»${t.corpo ? ` — ${entro(t.corpo, 90)}` : ''}`)
  }
  if (!proposte.length) { verbale.push('  Nessuno riesce a scriverne: la tavola tiene il suo testo.'); return { testi: { titolo: '' }, verbale, materiale: -1 } }

  // ── il voto di tutti: pertinente al tema, vero (chi, dove, quando, fonte), leggibile; e il gusto di ognuno ──
  const voti = new Map<Proposta, number>()
  const gusto = (q: Redattore, x: Proposta) => x.p * 1.2 + x.concreto * 0.5 - Math.max(0, (x.t.titolo.length - 90) / 60) - Math.max(0, ((x.t.corpo?.length ?? 0) - 220) / 80)
    + ((x.forma === 'frase' || x.forma === 'citazione') ? g(q, 'novita') - 0.5 : 0) + (x.forma === 'definizione' ? g(q, 'ostinazione') - 0.5 : 0)
    + ((x.forma === 'caso' || x.forma === 'ricerca') ? g(q, 'curiosita') - 0.5 : 0) + ((x.t.corpo?.length ?? 0) > 120 ? (g(q, 'testi') - 0.5) * 0.6 : 0) + (r() - 0.5) * 0.6 - (o.recenti ?? []).filter(f => f === x.forma).length * 0.7
  for (const q of o.chi) { const b = proposte.map(x => ({ x, s: gusto(q, x) })).sort((a, b) => b.s - a.s)[0].x; voti.set(b, (voti.get(b) ?? 0) + 1) }
  const classifica = [...voti.entries()].sort((a, b) => b[1] - a[1] || b[0].p - a[0].p)
  const W = classifica[0][0]
  if (W.p <= 0 && W.m.k === 'voce') { verbale.push(`  Al voto vince il testo di ${W.di.nome}, ma non parla del tema: la redazione non lo mette in tavola.`); return { testi: { titolo: '' }, verbale, materiale: -1 } }
  verbale.push(`  Al voto: ${classifica.map(([x, n]) => `${x.di.nome} ${n}`).join(', ')}. Entra il testo di ${W.di.nome} (${W.forma}), ${W.m.k === 'voce' ? `da «${W.m.v.nome}», letto in biblioteca da ${W.m.da.nome}` : `da quello che ${W.m.da.nome} ha trovato fuori`}.`)
  const contro = classifica[1]?.[0]
  if (contro) verbale.push(`  ${contro.di.nome} ci teneva al suo: «${contro.p > W.p ? 'il mio parlava di più del tema' : contro.concreto > W.concreto ? 'il mio aveva più fatti' : 'il mio era più bello da leggere'}».`)
  return { testi: W.t, verbale, voce: W.m.k === 'voce' ? W.m.v.id : undefined, materiale: mat.length, forma: W.forma }
}
void chiEra
