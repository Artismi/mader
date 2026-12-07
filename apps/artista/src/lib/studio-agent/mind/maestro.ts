// Il maestro: «Strumenti disobbedienti», il manuale della residenza di Andrea. Non un elenco di regole da applicare, ma un
// esempio di come si pensa e si parla: comincia da una storia vera (un posto, un anno, delle persone, una cosa fatta),
// dice cosa mostra, poi gira la domanda verso di noi; frasi corte, cose concrete, niente fuffa; dubita anche di se stesso.
// Copibolo lo legge come legge tutto (in ordine, un passo alla volta, come i giorni della residenza: da qui imparano anche
// la retorica, l'atlante e il lessico), e in più ne studia la forma:
//  - il profilo della sua voce (quanto sono lunghe le frasi, quante cose concrete — anni, nomi, numeri — quante domande,
//    quanto «noi», quante parole astratte), contro cui si misurano le sue didascalie;
//  - il modo in cui i discorsi vanno da un passo all'altro (racconto → principio → domanda → noi…), imparato contando;
//  - le storie che racconta, che diventano materiale: per le didascalie e per le conversazioni della città.
// Puro.

import type { AgentState } from '../core/types'

export type Funzione = 'racconto' | 'principio' | 'domanda' | 'noi' | 'citazione' | 'invito' | 'altro'
export type Profilo = { frase: number; concrete: number; domande: number; noi: number; astratte: number; virgole: number }
export type Racconto = { t: string; cap: string; parole: string[] }
export type Maestro = { titolo: string; letto: number; profilo: Profilo; trans: Record<string, Record<string, number>>; racconti: Racconto[]; firma: number }

const ANNO = /\b(1[5-9]\d\d|20[0-2]\d)\b/, NOME = /(?:^|[\s(«"])[A-ZÀ-Ü][a-zà-ü]{2,}(?:\s[A-ZÀ-Ü][a-zà-ü]+)?/g
const ASTRATTE = /\b\w+(?:ità|ismo|ismi|zione|zioni|enza|enze|anza|anze|ivit)\b/gi
const NOI = /\b(noi|ci|nostr[oaie]|ognuno|chiunque|insieme)\b/gi
const frasiDi = (t: string) => t.replace(/\s+/g, ' ').split(/(?<=[.!?])\s+(?=[A-ZÀ-Ü«"])/).filter(f => f.length > 3)

/** la voce di un testo, in numeri */
export function profiloDi(t: string): Profilo {
  const fr = frasiDi(t), n = Math.max(1, fr.length), parole = t.split(/\s+/).filter(Boolean).length || 1
  const nomi = fr.filter(f => (f.slice(1).match(NOME) ?? []).length > 0 || ANNO.test(f) || /\d/.test(f)).length
  return { frase: parole / n, concrete: nomi / n, domande: fr.filter(f => f.trim().endsWith('?')).length / n, noi: (t.match(NOI) ?? []).length / parole * 100, astratte: (t.match(ASTRATTE) ?? []).length / parole * 100, virgole: (t.match(/,/g) ?? []).length / n }
}
/** quanto un testo suona come il maestro: 0 lontanissimo, 1 uguale (scarti relativi, pesati) */
export function vicinanza(P: Profilo, t: string) {
  const q = profiloDi(t), d = (a: number, b: number, s: number) => Math.min(1, Math.abs(a - b) / s)
  const D = d(q.frase, P.frase, P.frase * 0.6) * 1.2 + d(q.concrete, P.concrete, 0.5) * 1.5 + d(q.domande, P.domande, 0.25) + d(q.noi, P.noi, 2) * 0.8 + d(q.astratte, P.astratte, 3) * 1.3 + d(q.virgole, P.virgole, 2) * 0.5
  return 1 - D / 6.3
}

/** a cosa serve un paragrafo nel discorso */
export function funzione(p: string): Funzione {
  const t = p.trim()
  if (/^["“«].{10,}["”»]\s*[—–-]\s*[A-ZÀ-Ü]/.test(t)) return 'citazione'
  if (t.endsWith('?') || (t.match(/\?/g) ?? []).length >= 2) return 'domanda'
  if (ANNO.test(t.slice(0, 160)) && (t.slice(1, 200).match(NOME) ?? []).length) return 'racconto'
  if (/\b(la domanda (per noi|si può rivolgere)|per noi|anche a noi|vale anche per noi|la residenza|in questi (otto )?giorni)\b/i.test(t)) return 'noi'
  if (/^(si |ognuno |prendere |portare |scrivere |provare )|\b(si fa|si prova|si decide|si porta|si scrive)\b/i.test(t.slice(0, 120))) return 'invito'
  if (/\b(è|sono|diventa|serve|significa|vuol dire)\b/.test(t) && !ANNO.test(t)) return 'principio'
  return 'altro'
}

const STOPW = new Set('della delle degli dello nella nelle negli sulla sulle questo questa quello quella sono come anche dove quando perché però dopo prima ancora fanno fare fatto essere stato stata tutti tutte molto ogni altri altre loro nostro nostra cosa cose'.split(' '))
const paroleDi = (t: string) => [...new Set(t.toLowerCase().split(/[^a-zàèéìòù]+/).filter(w => w.length > 4 && !STOPW.has(w)))]

/** studiare il maestro (una volta, e di nuovo se il testo cambia) */
export function studia(st: AgentState, titolo: string, testo: string): Maestro {
  const S = st as AgentState & { maestro?: Maestro }, firma = testo.length
  if (S.maestro && S.maestro.firma === firma) return S.maestro
  const pars = testo.split(/\n\s*\n/).map(x => x.trim()).filter(Boolean)
  const trans: Record<string, Record<string, number>> = {}, racconti: Racconto[] = []
  let cap = '', prima: Funzione | null = null
  for (const p of pars) {
    if (p.startsWith('#')) { if (!/^## (Mattina|Pomeriggio|Sera|Incontro|Insieme|Proiezione|Redazione)$/i.test(p)) cap = p.replace(/^#+\s*/, ''); prima = null; continue }
    if (p.length < 60) continue
    const f = funzione(p)
    if (prima) { const T = (trans[prima] ??= {}); T[f] = (T[f] ?? 0) + 1 }
    prima = f
    if (f === 'racconto') { const fr = frasiDi(p); let t = ''; for (const x of fr) { if ((t + ' ' + x).length > 280) break; t = (t + ' ' + x).trim() } if (t.length > 60 && /^[A-ZÀ-Ü«"]/.test(t) && !/\b[A-Z] [a-zà-ù]{2,}/.test(t.replace(/\b[AEIO] /g, ''))) racconti.push({ t, cap, parole: paroleDi(p).slice(0, 24) }) }
  }
  const corpo = pars.filter(p => !p.startsWith('#') && p.length >= 60).join('\n\n')
  S.maestro = { titolo, letto: S.maestro?.letto ?? 0, profilo: profiloDi(corpo), trans, racconti: racconti.slice(0, 160), firma }
  return S.maestro
}

/** il prossimo passo da leggere: in ordine, come i giorni della residenza (e poi daccapo) */
export function prossimoPasso(st: AgentState, testo: string, n = 5): { start: number; testo: string } {
  const M = (st as AgentState & { maestro?: Maestro }).maestro, pars = testo.split(/\n\s*\n/).filter(p => p.length > 200)
  const start = (M?.letto ?? 0) % Math.max(1, pars.length); if (M) M.letto = start + n
  return { start, testo: pars.slice(start, start + n).join('\n\n') }
}

/** una storia del maestro che tocca le parole di cui si parla (o nessuna, se non ce n'è una giusta) */
export function storiaPer(st: AgentState, parole: string[], r: () => number, usate: string[] = []): Racconto | null {
  const M = (st as AgentState & { maestro?: Maestro }).maestro; if (!M?.racconti.length) return null
  const ps = parole.map(w => w.toLowerCase().slice(0, 5)).filter(w => w.length >= 4)
  const c = M.racconti.filter(x => !usate.includes(x.t)).map(x => ({ x, v: x.parole.filter(w => ps.some(p => w.startsWith(p))).length + r() * 0.5 })).sort((a, b) => b.v - a.v)[0]
  return c && c.v >= 1 ? c.x : null
}

/** il prossimo passo del discorso secondo il maestro: dopo un racconto, di solito… (le transizioni contate nel testo) */
export function dopoDi(st: AgentState, f: Funzione, r: () => number): Funzione {
  const T = (st as AgentState & { maestro?: Maestro }).maestro?.trans[f]; if (!T) return 'principio'
  const tot = Object.values(T).reduce((a, b) => a + b, 0); let x = r() * tot
  for (const [k, v] of Object.entries(T)) { x -= v; if (x <= 0) return k as Funzione }
  return 'principio'
}
