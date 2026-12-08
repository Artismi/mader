// I nomi sono degli abitanti. Li scelgono i genitori per i figli (a modo loro: il nome di un nonno, una parola che amano,
// un impasto dei due nomi, il nome di chi ammirano, un suono inventato), se li danno tra amici come soprannomi (da quello
// che uno fa, da quello che disegna, da com'è), e ognuno può cambiarsi il nome: dopo un fatto forte, per gioco, per
// diventare un altro, o per tornare a quello di nascita. Un soprannome che usano in tanti, alla fine, resta.
// Puro: niente DOM. La storia dei nomi di ognuno sta nella sua vita (VitaAb.nomi); il nome in uso è Abitante.nome.

import { manoGeni, type Corpo } from './cervello'
import type { Mano } from './mani'

export type Nomi = { nato: string; storia: { g: number; nome: string; perche: string }[]; sopr?: Record<string, { da: string[]; n: number }> }
type Ab = { id: string; nome: string; fem?: boolean; carattere?: Record<string, number> }
type V0 = { bisogni: Record<string, number>; rel: Record<string, { aff: number; stima: number }>; diario: { g: number; testo: string; peso: number; tag: string; chi?: string }[]; corpo?: Corpo; mano?: Mano; argomenti?: Record<string, number>; fatte?: Partial<Record<string, number>>; nomi?: Nomi }

const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1)
const parolaBuona = (w: string) => /^[a-zàèéìòù]{4,9}$/.test(w)
const primo = (n: string) => n.replace(/^(il|lo|la|i|gli|le)\s+|^l'/i, '').split(/\s+/)[0]
/** chi ha per nome un ruolo («l'urbanista», «chi pensa a "storia"»): non ha un nome da accorciare o da unire */
const ruolo = (n: string) => /^[a-zàèéìòù]/.test(n) || /«/.test(n)
/** al femminile o al maschile, se si può (Elio → Elia, Marta → Marto: qualcuno lo farà apposta) */
const genere = (n: string, fem: boolean) => fem ? n.replace(/o$/, 'a') : n.replace(/a$/, 'o')
const VOC = 'aeiou'
function sillabe(n: string): string[] { const s = n.toLowerCase().replace(/[^a-zàèéìòù]/g, ''); return s.match(/[^aeiouàèéìòù]*[aeiouàèéìòù]+(?:[^aeiouàèéìòù](?=[^aeiouàèéìòù]))?/g) ?? [s] }

export type Ragione = 'famiglia' | 'parola' | 'impasto' | 'maestro' | 'inventato' | 'tradizione'
/** il nome del figlio: lo scelgono i genitori, ognuno con la sua indole (il più deciso dei due ha l'ultima parola) */
export function nomeDelFiglio(x: Ab, y: Ab, vx: V0, vy: V0, fem: boolean, r: () => number, tradizione: string[], nomeDi: (id: string) => string): { nome: string; perche: string } {
  const decide = r() < 0.5 ? [x, vx] as const : [y, vy] as const, [a, va] = decide
  const g = va.corpo ? manoGeni(va.corpo) : null, c = a.carattere ?? {}
  const W: Record<Ragione, number> = {
    tradizione: 0.6 + (c.prudente ?? 0.4), famiglia: 0.4 + (c.malinconico ?? 0.4) + (g?.ostinazione ?? 0.5) * 0.5, parola: 0.3 + (g?.curiosita ?? 0.5) + (c.visionario ?? 0.4),
    impasto: 0.3 + (c.ironico ?? 0.4) * 0.8, maestro: 0.1 + (g?.imitazione ?? 0.5) * (Object.keys(va.mano?.maestri ?? {}).length ? 1.2 : 0.2), inventato: 0.1 + (c.contrario ?? 0.4) + (g?.curiosita ?? 0.5) * 0.5,
  }
  const tot = Object.values(W).reduce((s, w) => s + w, 0); let u = r() * tot, ragione: Ragione = 'tradizione'
  for (const [k, w] of Object.entries(W) as [Ragione, number][]) { u -= w; if (u <= 0) { ragione = k; break } }
  const nonni = [...(vx.corpo?.genitori ?? []), ...(vy.corpo?.genitori ?? [])]
  switch (ragione) {
    case 'famiglia': {
      if (nonni.length && r() < 0.6) { const n = nonni[Math.floor(r() * nonni.length)], nn = primo(nomeDi(n)); if (nn.length > 2 && !ruolo(nomeDi(n))) return { nome: genere(nn, fem), perche: `come ${fem ? 'la' : 'il'} ${fem ? 'nonna' : 'nonno'}, ${nomeDi(n)}` } }
      const pp = r() < 0.5 ? x.nome : y.nome, p = primo(pp); if (p.length > 2 && !ruolo(pp)) return { nome: genere(p, fem), perche: `come ${pp}` }
      break
    }
    case 'parola': {
      const amate = [...Object.entries(va.argomenti ?? {}), ...(va.mano?.opere ?? []).filter(o => o.k).map(o => [o.w, o.v] as [string, number])].filter(([w]) => parolaBuona(w)).sort((p, q) => q[1] - p[1]).slice(0, 5)
      if (amate.length) { const w = amate[Math.floor(r() * amate.length)][0]; return { nome: cap(w), perche: `per la parola che ${a.nome} ama di più` } }
      break
    }
    case 'impasto': {
      const A = sillabe(primo(x.nome)), B = sillabe(primo(y.nome))
      if (A.length && B.length && !ruolo(x.nome) && !ruolo(y.nome)) { const n = cap(genere(A.slice(0, Math.max(1, Math.ceil(A.length / 2))).join('') + B.slice(Math.floor(B.length / 2)).join(''), fem)); if (n.length >= 3 && n.length <= 10) return { nome: n, perche: `un pezzo del nome di ${x.nome} e uno di ${y.nome}` } }
      break
    }
    case 'maestro': {
      const m = Object.entries(va.mano?.maestri ?? {}).sort((p, q) => q[1] - p[1])[0]?.[0]
      if (m && !ruolo(nomeDi(m))) { const nn = primo(nomeDi(m)); if (nn.length > 2) return { nome: genere(cap(nn), fem), perche: `come ${nomeDi(m)}, di cui ${a.nome} ammira le tavole` } }
      break
    }
    case 'inventato': {
      const lettere = (x.nome + y.nome).toLowerCase().replace(/[^a-z]/g, '').split('').filter(ch => !VOC.includes(ch))
      const k = 2 + Math.floor(r() * 2); let n = ''
      for (let i = 0; i < k; i++) n += (lettere[Math.floor(r() * lettere.length)] ?? 'n') + VOC[Math.floor(r() * 5)]
      return { nome: cap(genere(n, fem)), perche: 'un nome che non aveva nessuno' }
    }
  }
  return { nome: tradizione[Math.floor(r() * tradizione.length)], perche: 'un nome di qui' }
}

/** i soprannomi: tra amici ci si chiama per quello che uno fa, disegna o è. Un soprannome dato da tanti resta */
export function soprannomi(ab: Record<string, V0>, persone: Ab[], g: number, r: () => number, cosaFa: (k: string) => string | undefined): string[] {
  const detti: string[] = [], per = new Map(persone.map(p => [p.id, p]))
  for (const p of persone) {
    const v = ab[p.id]; if (!v?.rel) continue
    for (const [k, R] of Object.entries(v.rel)) {
      if (R.aff < 0.4 || r() > 0.002) continue
      const q = per.get(k), vq = ab[k]; if (!q || !vq) continue
      const s = inventaSoprannome(q, vq, r, cosaFa); if (!s || s === q.nome) continue
      vq.nomi ??= { nato: q.nome, storia: [] }; vq.nomi.sopr ??= {}
      const S = vq.nomi.sopr[s] ??= { da: [], n: 0 }; S.n++; if (!S.da.includes(p.id)) S.da.push(p.id)
      // resta, se lo usano in tre (e lui se lo tiene: il contrario lo rifiuta più spesso)
      if (S.da.length >= 4 && S.n >= 6 && r() < 0.1 - (q.carattere?.contrario ?? 0.4) * 0.08 && !rinominatoDa(vq, g, 60)) {
        const prima = q.nome; q.nome = (s.startsWith('il ') || s.startsWith('la ')) && !ruolo(prima) ? `${primo(prima)} ${s}` : s
        if (persone.some(z => z !== q && z.nome === q.nome)) { q.nome = prima; continue } // quel nome ce l'ha già qualcuno
        vq.nomi.storia.push({ g, nome: q.nome, perche: `lo chiamano così in ${S.da.length}` }); vq.nomi.sopr = {}
        vq.diario.push({ g, testo: `Ormai tutti mi chiamano ${q.nome}.`, peso: 0.4, tag: 'nome' })
        if (detti.length < 2) detti.push(`Ormai tutti chiamano ${prima} «${q.nome}».`)
      }
    }
  }
  return detti
}
// gli oggetti di tutti i giorni non fanno un soprannome (nessuno è «il Letto»)
const COMUNI = new Set(['letto', 'cucina', 'catino', 'mensa', 'tavolata', 'caffe', 'erbe', 'bancone', 'panchina', 'fontana'])
const rinominatoDa = (v: V0, g: number, giorni: number) => (v.nomi?.storia ?? []).some(x => g - x.g < giorni)
function inventaSoprannome(q: Ab, v: V0, r: () => number, cosaFa: (k: string) => string | undefined): string | null {
  const modi: (() => string | null)[] = [
    // da quello che fa di più
    () => { const top = Object.entries(v.fatte ?? {}).filter(([k]) => !COMUNI.has(k)).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))[0]?.[0]; const f = top ? cosaFa(top) : undefined; const w = f?.split(/\s+/).filter(x => parolaBuona(x) && !/^(della|dello|delle|degli|dell|sotto|sopra|nella|nello)$/.test(x)).pop(); return w ? cap(w) : null },
    // da quello che disegna
    () => { const w = (v.mano?.opere ?? []).filter(o => o.k && parolaBuona(o.w)).map(o => o.w); return w.length ? cap(w[Math.floor(r() * w.length)]) : null },
    // da com'è
    () => { const c = q.carattere ?? {}, top = Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0]; const T: Record<string, [string, string]> = { testardo: ['il Mulo', 'la Mula'], ironico: ['il Ghigno', 'la Ghigna'], malinconico: ['il Grigio', 'la Grigia'], visionario: ['il Lunatico', 'la Lunatica'], trascinatore: ['il Tamburo', 'la Tromba'], prudente: ['il Cauto', 'la Cauta'], contrario: ['il Bastian', 'la Bastiana'], credulone: ['il Beato', 'la Beata'] }; const x = top ? T[top] : undefined; return x ? x[q.fem ? 1 : 0] : null },
    // dal suo nome, accorciato o allungato
    () => { if (ruolo(q.nome)) return null; const n = primo(q.nome).toLowerCase(); if (n.length < 4 || !/^[a-zàèéìòù]+$/.test(n)) return null
      if (r() < 0.5) return cap(n.replace(/[aeiouàèéìòù]$/, '') + (q.fem ? 'ina' : 'ino')) // Sandro → Sandrino
      const s = sillabe(n); let t = ''; for (const x of s) { t += x; if (t.length >= 3 && /[aeiou]$/.test(t)) break } return t.length >= 3 && t.length < n.length && /[aeiou]$/.test(t) ? cap(t) : null },
  ]
  for (let i = 0; i < 4; i++) { const s = modi[Math.floor(r() * modi.length)](); if (s && s.length >= 3) return s }
  return null
}

/** cambiarsi il nome: raro, più probabile dopo un fatto forte; chi è contrario o visionario lo fa di più. Si può tornare
 * al nome di nascita, prendersi un soprannome, una parola sua, il nome di chi si ama o se ne inventa uno */
export function rinomina(q: Ab, v: V0, g: number, r: () => number, nomeDi: (id: string) => string, occupato: (n: string) => boolean = () => false): string | null {
  const c = q.carattere ?? {}
  // un fatto forte: un figlio, un lutto, un passaggio d'età, un'opera che ha commosso
  const forte = v.diario.some(d => d.g >= g - 1 && (['nascita', 'lutto', 'stadio'].includes(d.tag) || (d.tag === 'opera' && d.peso >= 1.2)))
  if (rinominatoDa(v, g, 90) || r() > 0.0002 * (1 + 2 * (c.contrario ?? 0.4) + 2 * (c.visionario ?? 0.4)) * (forte ? 8 : 1)) return null
  v.nomi ??= { nato: q.nome, storia: [] }
  const prima = q.nome, opz: [string, string][] = []
  if (v.nomi.nato !== q.nome) opz.push([v.nomi.nato, 'torna al nome di quando è nato'])
  for (const [s, S] of Object.entries(v.nomi.sopr ?? {})) if (S.n >= 2) opz.push([s, 'si prende il soprannome che gli danno'])
  const w = Object.entries(v.argomenti ?? {}).filter(([k]) => parolaBuona(k)).sort((a, b) => b[1] - a[1])[0]?.[0]; if (w) opz.push([cap(w), `per «${w}», la parola che non lo lascia`])
  const caro = Object.entries(v.rel).sort((a, b) => b[1].aff - a[1].aff)[0]; if (caro && caro[1].aff > 0.5 && !ruolo(v.nomi.nato) && !ruolo(nomeDi(caro[0]))) { const n = primo(nomeDi(caro[0])); if (n.length > 2 && n !== primo(q.nome)) opz.push([`${primo(v.nomi.nato)} di ${n}`, `per ${nomeDi(caro[0])}`]) }
  const s = sillabe(primo(q.nome).toLowerCase()); if (!ruolo(q.nome) && s.length >= 2 && r() < 0.3) opz.push([cap(s.reverse().join('')), 'il suo nome rovesciato'])
  const libere = opz.filter(([n]) => n === v.nomi!.nato || !occupato(n)) // un nome che ha già un altro non lo si prende
  if (!libere.length) return null
  const [nome, perche] = libere[Math.floor(r() * libere.length)]
  if (!nome || nome === prima) return null
  q.nome = nome; v.nomi.storia.push({ g, nome, perche })
  v.diario.push({ g, testo: `Da oggi mi chiamo ${nome}.`, peso: 0.6, tag: 'nome' })
  return `Da oggi ${prima} si fa chiamare ${nome}: ${perche}.`
}
