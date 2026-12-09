// ── la biblioteca di Copibolo ──
// Un fondo di raccolte scritte nella forma del manuale della residenza (Strumenti disobbedienti): capitoli con una domanda,
// CONCETTI (nome, definizione, di chi, in quale opera, quando), CASI (dove, quando, chi, cosa è successo, cosa è successo
// dopo), incantesimi, citazioni, letture. Ogni voce ha dei LEGAMI ad altre voci, anche di altre raccolte: così una raccolta
// apre le altre (dalla nave di Teseo al santuario di Ise, dal cargo al problema dell'induzione).
// Gli abitanti la CONSULTANO (in biblioteca, al leggio: prendono la voce più vicina a quello che hanno in testa, o seguono un
// legame dell'ultima letta), e quello che leggono diventa un fatto vero (fatti.ts, «lettura»), da raccontare, su cui farsi
// domande con risposta vera. Quando una voce ha un VUOTO (una persona nominata e mai spiegata, un concetto senza definizione)
// chi se ne accorge lo segna; il giro va a cercarlo fuori (Wikipedia, Wikizionario) e la biblioteca si completa, con la fonte
// e il nome di chi l'ha chiesto. Anche la città si scrive dentro: i culti nati e le imprese diventano voci della raccolta
// «Cronache di Copibolo», nella stessa forma. Puro: niente DOM, niente rete (la ricerca la fa il giro).

export type TipoVoce = 'concetto' | 'caso' | 'citazione' | 'lettura' | 'persona'
export type Voce = {
  id: string; t: TipoVoce; cap?: string; nome: string; def?: string; testo?: string; chi?: string[]; opera?: string; anno?: number; quando?: string
  dove?: string; fatto?: string; poi?: string; parole?: string[]; legami?: string[]; wiki?: string; incanto?: boolean; dubbio?: string
  r?: string; da?: string; g?: number; fonte?: string
}
export type Capitolo = { id: string; nome: string; sotto?: string; domanda: string; citazione?: { testo: string; chi: string; anno?: number }; ponte?: string }
export type Raccolta = { id: string; nome: string; nota?: string; capitoli: Capitolo[]; voci: Voce[] }
export type Lacuna = { id: string; voce: string; campo: 'chi' | 'def'; q: string; da: string[]; g: number; tentativi: number; ultimo?: number }
export type Biblioteca = { aggiunte: Record<string, Voce>; lacune: Lacuna[]; letti: Record<string, string[]>; oggi: Record<string, number>; colmate: number; n: number }

export const nuovaBiblioteca = (): Biblioteca => ({ aggiunte: {}, lacune: [], letti: {}, oggi: {}, colmate: 0, n: 0 })

import type { Tesi } from './ragiona'

// ── il fondo: si carica una volta (dal giro), poi è di tutti ──
let FONDO = new Map<string, Voce>()
let RACCOLTE: Raccolta[] = []
let TESI: Record<string, (string | null)[][]> = {}
export function caricaFondo(rs: Raccolta[], tesi: Record<string, (string | null)[][]> = {}) {
  RACCOLTE = rs; FONDO = new Map(); TESI = tesi
  for (const R of rs) for (const v of R.voci) FONDO.set(v.id, { ...v, r: R.id })
}
/** le tesi di una voce (le relazioni vere su cui si ragiona), con quello che serve per dirle: è un caso? dove, quando, chi */
export function tesiDi(B: Biblioteca | undefined, id: string): Tesi[] {
  const v = voce(B, id), T = TESI[id]; if (!v || !T) return []
  return T.map(([s, vb, o, lega], i) => ({ s: s!, v: vb!, o, lega: lega as Tesi['lega'], voce: id, i, caso: v.t === 'caso', quando: quando(v) || undefined, dove: v.dove, chi: v.chi?.join(' e '), opera: v.opera }))
}
export const casiLegati = (B: Biblioteca | undefined, id: string) => (voce(B, id)?.legami ?? []).filter(x => voce(B, x)?.t === 'caso')
export const fondoPronto = () => FONDO.size > 0
export const raccolte = () => RACCOLTE
export const capitoloDi = (v: Voce) => RACCOLTE.find(R => R.id === v.r)?.capitoli.find(c => c.id === v.cap)
/** una voce: l'aggiunta (completata o nuova) vince sul fondo */
export const voce = (B: Biblioteca | undefined, id: string): Voce | undefined => B?.aggiunte[id] ?? FONDO.get(id)
export const tutte = (B?: Biblioteca): Voce[] => { const m = new Map(FONDO); for (const [k, v] of Object.entries(B?.aggiunte ?? {})) m.set(k, v); return [...m.values()] }

const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
export const idPersona = (nome: string) => 'persona:' + slug(nome)
const pick = <T,>(r: () => number, xs: readonly T[]) => xs[Math.floor(r() * xs.length)]
const paroleDi = (v: Voce) => [...(v.parole ?? []), ...`${v.nome} ${v.def ?? ''}`.toLowerCase().match(/[a-zàèéìòù]{5,}/g) ?? []]
const radice = (w: string) => w.toLowerCase().slice(0, Math.max(4, w.length - 2))

/** quando: la data detta come la direbbe uno (il secolo se è antico, «il 1971» se è un anno) */
export function quando(v: Voce): string {
  if (v.quando) return v.quando
  if (v.anno == null) return ''
  return v.anno < 0 ? `${-v.anno} a.C.` : String(v.anno)
}
export const primaFrase = (t?: string) => (t ?? '').split(/(?<=[.!?»])\s+(?=[A-ZÀÈÉÌÒÙ«])/)[0].trim()

// ── consultare: la voce più vicina a quello che uno ha in testa, oppure un legame dell'ultima letta ──
export function consulta(B: Biblioteca, chi: string, o: { parole: string[]; r: () => number; g: number }): Voce | undefined {
  const { r } = o, letti = (B.letti[chi] ??= []), gia = new Set(letti)
  const ultima = letti.length ? voce(B, letti[letti.length - 1]) : undefined
  const legabili = (ultima?.legami ?? []).map(id => voce(B, id)).filter((v): v is Voce => !!v && v.t !== 'lettura' && !gia.has(v.id))
  let scelta: Voce | undefined
  // una volta su due si segue un filo: dall'ultima voce letta a una legata (spesso in un'altra raccolta)
  if (legabili.length && r() < 0.5) scelta = pick(r, legabili)
  else {
    const mie = o.parole.map(radice)
    const cand = tutte(B).filter(v => v.t !== 'lettura' && v.t !== 'persona' && !gia.has(v.id)).map(v => {
      const ps = paroleDi(v).map(radice), tocca = mie.filter(m => ps.some(p => p === m || p.startsWith(m) || m.startsWith(p))).length
      return { v, s: tocca * 2 + (v.incanto ? 0.4 : 0) + r() * 1.2 }
    }).sort((a, b) => b.s - a.s).slice(0, 6)
    scelta = cand.length ? cand[Math.floor(r() * Math.min(3, cand.length))].v : undefined
  }
  if (!scelta) return undefined
  letti.push(scelta.id); if (letti.length > 80) letti.shift()
  B.oggi[chi] = (B.oggi[chi] ?? 0) + 1
  return scelta
}
export const lettiOggi = (B: Biblioteca, chi: string) => B.oggi[chi] ?? 0
export const nuovoGiorno = (B: Biblioteca) => { B.oggi = {} }

// ── le persone: chi è nominato in una voce è spiegato solo se qualcuno l'ha cercato ──
export function chiEra(B: Biblioteca | undefined, nome: string): string | undefined {
  const p = B?.aggiunte[idPersona(nome)]
  return p?.def
}
/** «Hans Haacke è un artista tedesco…» → «Un artista tedesco…» (detto da chi risponde) */
export function descrizione(def: string, nome: string): string {
  const t = def.replace(/^[^]*?\s(?:è stat[oa]|fu|era|è)\s/, '')
  return t === def ? def : t.charAt(0).toUpperCase() + t.slice(1)
}

// ── i vuoti: quello che una voce nomina senza spiegare ──
export function lacuneDi(B: Biblioteca, v: Voce): Omit<Lacuna, 'id' | 'da' | 'g' | 'tentativi'>[] {
  const out: Omit<Lacuna, 'id' | 'da' | 'g' | 'tentativi'>[] = []
  if (v.r === 'copibolo') return out // la città sa chi sono i suoi: non si cercano fuori
  for (const n of v.chi ?? []) if (!/^(situazionisti|servizi segreti|principio|google|convenzione)/i.test(n) && !chiEra(B, n)) out.push({ voce: v.id, campo: 'chi', q: n })
  if (v.t === 'concetto' && !v.def) out.push({ voce: v.id, campo: 'def', q: v.wiki ?? v.nome })
  return out
}
/** chi si accorge del vuoto lo segna: se c'è già, ci aggiunge il suo nome (più nomi, prima si cerca) */
export function segnala(B: Biblioteca, l: Omit<Lacuna, 'id' | 'da' | 'g' | 'tentativi'>, chi: string, g: number): Lacuna {
  const gia = B.lacune.find(x => x.q === l.q && x.campo === l.campo)
  if (gia) { if (!gia.da.includes(chi)) gia.da.push(chi); return gia }
  const x: Lacuna = { ...l, id: 'lac' + (++B.n), da: [chi], g, tentativi: 0 }
  B.lacune.push(x); if (B.lacune.length > 200) B.lacune.sort((a, b) => b.da.length - a.da.length).splice(200)
  return x
}
/** cosa cercare oggi: i vuoti segnati da più persone, poi i più vecchi; chi ha fallito tre volte aspetta */
export const daCercare = (B: Biblioteca, n: number, g = 0) => B.lacune.filter(l => l.tentativi < 3 || g - (l.ultimo ?? l.g) >= 5).sort((a, b) => b.da.length - a.da.length || a.g - b.g).slice(0, n)

/** dal testo trovato fuori, la definizione: la prima frase, senza parentesi, solo se parla davvero di quello che si cercava */
export function estratto(testo: string | undefined, q: string): string | null {
  if (!testo) return null
  const pulito = testo.replace(/\([^()]*\)/g, '').replace(/\([^()]*\)/g, '').replace(/\s+/g, ' ').replace(/\s([,.;:])/g, '$1').trim()
  let f = primaFrase(pulito)
  if (f.length < 25) f = pulito.split(/(?<=[.!?])\s+/).slice(0, 2).join(' ')
  if (f.length > 260) f = f.slice(0, 257).replace(/[\s,;:][^\s,;:]*$/, '') + '…'
  // vale solo se parla davvero di quello che si cercava: per una persona tutte le parole del nome, per un concetto almeno una
  const chiavi = q.toLowerCase().split(/[\s-]+/).filter(w => w.length > 2 && !/^(di|de|del|della|von|van|da|il|la)$/.test(w))
  const c = (w: string) => f.toLowerCase().includes(w.slice(0, Math.max(4, w.length - 2)))
  if (chiavi.length && !(/^[A-ZÀ-Ý]/.test(q) ? chiavi.every(c) : chiavi.some(c))) return null
  if (/^(può riferirsi|si può riferire|disambigua)/i.test(f) || / può riferirsi a/.test(f) || /nome proprio di persona/.test(f)) return null
  return f
}
/** il vuoto colmato: la persona diventa una voce, il concetto prende la definizione; con la fonte e chi l'ha chiesto */
export function colma(B: Biblioteca, l: Lacuna, def: string, fonte: string, g: number): Voce | undefined {
  let v: Voce | undefined
  if (l.campo === 'chi') { v = { id: idPersona(l.q), t: 'persona', nome: l.q, def, fonte, da: l.da[0], g, r: 'persone', legami: [l.voce] }; B.aggiunte[v.id] = v }
  else { const base = voce(B, l.voce); if (base) { v = { ...base, def, fonte, da: l.da[0], g }; B.aggiunte[v.id] = v } }
  B.lacune = B.lacune.filter(x => x !== l); B.colmate++
  return v
}
/** non trovato: un tentativo in meno; dopo tre si riprova solo a distanza di giorni (le voci di Wikipedia cambiano) */
export const fallisce = (l: Lacuna, g = 0) => { l.tentativi = l.tentativi >= 3 ? 1 : l.tentativi + 1; l.ultimo = g }

// ── le cronache: la città scrive le sue voci, nella stessa forma ──
export function cronaca(B: Biblioteca, v: Omit<Voce, 'id' | 'r'>): Voce {
  const x: Voce = { ...v, id: 'cop-' + (++B.n), r: 'copibolo' }
  // si lega da sé alle voci del mondo che hanno le stesse parole (la città si riconosce in un caso di fuori)
  if (!x.legami?.length) {
    const mie = paroleDi(x).map(radice)
    x.legami = [...FONDO.values()].filter(f => f.t !== 'lettura').map(f => ({ f, s: paroleDi(f).map(radice).filter(p => mie.includes(p)).length })).filter(z => z.s >= 2).sort((a, b) => b.s - a.s).slice(0, 2).map(z => z.f.id)
  }
  B.aggiunte[x.id] = x
  const cop = Object.keys(B.aggiunte).filter(k => k.startsWith('cop-'))
  if (cop.length > 150) delete B.aggiunte[cop[0]]
  return x
}

// ── la lettura come fatto: quello che c'è scritto, niente di più ──
export function fattoDi(v: Voce): { parole: string[]; a: Record<string, string>; testo: string } {
  const a: Record<string, string> = { voce: v.id, tipo: v.t, nome: v.nome }
  if (v.r) a.raccolta = v.r
  const q = quando(v); if (q) a.quando = q
  if (v.dove) a.dove = v.dove
  if (v.chi?.length) a.chi = v.chi.join('|')
  if (v.opera) a.opera = v.opera
  if (v.poi) a.poi = primaFrase(v.poi)
  if (v.def) a.def = primaFrase(v.def)
  if (v.testo) a.spiega = primaFrase(v.testo)
  if (v.dubbio) a.dubbio = v.dubbio
  if (v.fatto) a.fatto = v.fatto
  const C = capitoloDi(v); if (C?.domanda) a.domanda = C.domanda
  const testo = v.t === 'caso' ? primaFrase(v.fatto) : v.t === 'citazione' ? v.nome : primaFrase(v.def ?? v.testo)
  return { parole: (v.parole ?? []).slice(0, 4), a, testo }
}
/** la scheda come la vede il sito: raccolte, voci lette di più, vuoti aperti, quello che la città ha aggiunto */
export function bibliotecaPerIlSito(B: Biblioteca | undefined) {
  if (!B) return undefined
  const conta: Record<string, number> = {}
  for (const l of Object.values(B.letti)) for (const id of l) conta[id] = (conta[id] ?? 0) + 1
  return {
    raccolte: RACCOLTE.map(R => ({ id: R.id, nome: R.nome, voci: R.voci.length })),
    piuLette: Object.entries(conta).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([id, n]) => ({ id, nome: voce(B, id)?.nome ?? id, n })),
    vuoti: B.lacune.slice(0, 20).map(l => ({ q: l.q, campo: l.campo, da: l.da.length })),
    aggiunte: Object.values(B.aggiunte).slice(-30).map(v => ({ id: v.id, nome: v.nome, t: v.t, def: v.def, fonte: v.fonte, g: v.g })),
    colmate: B.colmate,
  }
}
