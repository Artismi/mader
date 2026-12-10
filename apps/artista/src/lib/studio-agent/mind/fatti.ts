// ── i fatti della città ──
// Un solo registro di cose successe davvero (Porto Vecchio: «Fatto è il solo registro dei fatti del mondo»): le opere fatte,
// con le loro qualità e chi le ha scelte; le conversazioni; i gesti sui muri; le notizie lette. Tutto quello che gli abitanti
// dicono parte da qui: un fatto raccontato, una domanda su un fatto con la sua risposta vera, due fatti accostati, una regola
// tirata fuori dai fatti (giusta o sbagliata, dipende da quanti fatti uno si accontenta di vedere). Puro: niente DOM.

import { art } from '../voice/lingua'

export type Fatto = { id: number; g: number; v: 'opera' | 'discussione' | 'gesto' | 'notizia' | 'lettura'; chi: string; con?: string[]; parole: string[]; a: Record<string, string>; esito?: string; voti?: string[]; visti?: number; testo?: string }
export type Fatti = { n: number; l: Fatto[] }

export function registra(F: Fatti, f: Omit<Fatto, 'id'>): Fatto {
  const x = { ...f, id: ++F.n } as Fatto
  // un tetto per tipo: le discussioni (tante ogni giorno) non devono scacciare le opere (poche) né le letture
  F.l.push(x)
  const TETTO: Record<Fatto['v'], number> = { opera: 260, discussione: 120, gesto: 60, notizia: 60, lettura: 160 }
  const quanti = F.l.filter(y => y.v === x.v).length
  if (quanti > TETTO[x.v]) F.l.splice(F.l.findIndex(y => y.v === x.v), 1)
  return x
}

// ── la lingua dei fatti: dice quello che c'è nei campi, niente di più ──
const LUCE: Record<string, string> = { alba: 'all\'alba', notte: 'di notte', piena: 'in piena luce', radente: 'con la luce radente' }
/** come si dice una qualità in una regola: «le tavole ___ escono» */
export function qualita(k: string, v: string): string {
  if (k === 'luce') return LUCE[v] ?? v
  if (k === 'materia') return `con la materia ${v}`
  if (k === 'peso') return v === 'pesante' ? 'pesanti' : 'leggere'
  if (k === 'ritmo') return v === 'fermo' ? 'ferme' : v === 'pulsante' ? 'che pulsano' : 'disperse'
  if (k === 'scala') return v === 'intima' ? 'piccole' : 'monumentali'
  if (k === 'strumento') return `fatte con ${/^[aeiou]/i.test(v) ? 'l\'' : /^(s[^aeiou]|z|gn|ps|x|y)/i.test(v) ? 'lo ' : 'il '}${v}`
  if (k === 'parola') return `su «${v}»`
  if (k === 'colore') return `con il ${v}`
  return `${k} ${v}`
}
export const elenco = (xs: string[]) => xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} e ${xs.at(-1)}`
const NUM = ['zero', 'una', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove', 'dieci', 'undici', 'dodici']
export const quante = (n: number) => NUM[n] ?? String(n)

/** il fatto detto da chi l'ha fatto */
export function racconta(f: Fatto, nome: (id: string) => string): string {
  if (f.v === 'opera' && f.a.idea) return `Ho lavorato ${art(f.parole[0] ?? 'opera', 'a')}: ${f.a.idea}.`
  if (f.v === 'opera') return `Ho fatto un'opera su «${elenco(f.parole.slice(0, 2))}», ${LUCE[f.a.luce] ?? ''}${f.a.materia ? `, materia ${f.a.materia}` : ''}. ${f.esito === 'esce' ? 'La Redazione l\'ha portata fuori.' : f.esito === 'resta' ? 'La Redazione l\'ha lasciata dentro.' : ''}`.replace(/ ,/g, ',').replace(/,\s*\./g, '.').replace(/,\s*,/g, ',').trim()
  if (f.v === 'discussione') return `Ho discusso ${art(f.parole[0], 'di')} con ${elenco((f.con ?? []).map(nome))}. ${f.esito ? `${f.esito.charAt(0).toUpperCase()}${f.esito.slice(1)}.` : ''}`.trim()
  if (f.v === 'gesto') return f.testo ?? `Ho lasciato «${f.parole[0]}» su un muro.`
  if (f.v === 'lettura') return lettura(f)
  return `Ho letto: «${f.testo ?? f.parole.join(' ')}»${f.a.fonte ? ` (${f.a.fonte})` : ''}.`
}
// la lettura: nessun modo fisso di raccontarla. Si può cominciare dal fatto nudo, dalla fine, dalla persona, dal dettaglio che
// tocca quello che uno ha in testa, o dalla domanda del capitolo; si può dire tutto o un pezzo. Le parole sono quelle della voce
const fine = (t: string) => /[.!?…»]$/.test(t) ? t : `${t}.`
const Su = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
const giu = (t: string) => /^[A-ZÀÈÉÌÒÙ][a-zàèéìòù]/.test(t) && !/^[A-Z][a-z]+ [A-Z]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t
export type Taglio = 'nudo' | 'pieno' | 'fine' | 'persona' | 'dettaglio' | 'domanda'
/** i tagli che una lettura permette (dipende da cosa c'è scritto nella voce) */
export function tagliLettura(f: Fatto): Taglio[] {
  const a = f.a, t: Taglio[] = ['nudo', 'dettaglio']
  if (a.tipo !== 'citazione') t.push('pieno')
  if (a.poi) t.push('fine')
  if (a.chi && a.tipo === 'concetto' && a.def) t.push('persona')
  if (a.domanda) t.push('domanda')
  return t
}
/** i pezzi di una voce: frasi e membri di frase, per dire solo quello che colpisce */
function pezzi(f: Fatto): string[] {
  const tutto = [f.a.fatto ?? f.testo ?? '', f.a.poi ?? '', f.a.spiega ?? ''].join(' ')
  return tutto.split(/(?<=[.!?])\s+|:\s+|;\s+/).map(x => x.trim().replace(/[,;:]$/, '')).filter(x => x.length > 25 && x.length < 200)
}
export function raccontaLettura(f: Fatto, t: Taglio, parole: string[] = []): string {
  const a = f.a, chi = a.chi?.split('|') ?? [], dove = a.dove?.split(',')[0], testo = f.testo ?? ''
  if (a.tipo === 'citazione' && t !== 'domanda') return `«${a.nome}»${chi[0] && t !== 'nudo' ? ` (${chi[0]}${a.quando ? `, ${a.quando}` : ''})` : ''}.`
  switch (t) {
    case 'domanda': return a.domanda ?? fine(Su(testo))
    case 'fine': { const p = fine(Su(a.poi ?? testo)), nominato = chi[0] && p.includes(chi[0].split(' ').at(-1)!), coda = [nominato ? '' : chi[0], dove && !p.includes(dove) ? dove : ''].filter(Boolean)
      return coda.length ? `${p} ${Su(coda.join(', '))}.` : p }
    case 'persona': return fine(`Per ${chi.length > 1 ? `${chi[0]} e ${chi[1]}` : chi[0]} ${giu(a.def ?? testo)}`)
    case 'pieno': return a.tipo === 'caso'
      ? `${[dove, a.quando].filter(Boolean).map((x, i) => i ? x : Su(x!)).join(', ')}${dove || a.quando ? '. ' : ''}${fine(Su(a.fatto ?? testo).split(/(?<=[.!?])\s+/).slice(0, 2).join(' '))}`
      : `«${Su(a.nome)}»${chi[0] ? `, ${chi[0]}` : ''}${a.opera ? `, «${a.opera}»` : ''}${a.quando ? `, ${a.quando}` : ''}: ${fine(giu(a.def ?? testo))}`
    case 'dettaglio': {
      const ps = pezzi(f), rad = parole.map(w => w.toLowerCase().slice(0, Math.max(4, w.length - 2)))
      const tocca = ps.find(x => rad.some(w => x.toLowerCase().includes(w))) ?? ps.slice().sort((x, y) => x.length - y.length)[0]
      return fine(Su(tocca ?? testo))
    }
    default: return a.tipo === 'concetto' ? fine(Su(a.def ?? testo)) : fine(Su(testo))
  }
}
/** quello che un taglio ha già detto: le domande su questo non hanno più senso */
export const dettoDa = (t: Taglio): string[] => t === 'pieno' ? ['Dove?', 'Quando?', 'Di chi è l\'idea?', 'Chi l\'ha detta?'] : t === 'fine' ? ['E poi?'] : t === 'persona' ? ['Di chi è l\'idea?'] : []
function lettura(f: Fatto): string { return raccontaLettura(f, 'pieno') }
/** lo stesso fatto detto in breve, da chi risponde (non si ripete «ho fatto una tavola» due volte di fila) */
export function breve(f: Fatto, nome: (id: string) => string): string {
  if (f.v === 'lettura') return `Io ho letto ${f.a.tipo === 'concetto' ? `di «${f.a.nome}»` : `«${f.a.nome}»`}${f.a.quando && f.a.tipo === 'caso' ? `, ${f.a.quando}` : ''}.`
  if (f.v !== 'opera') return racconta(f, nome)
  return `Io su «${elenco(f.parole.slice(0, 2))}», ${LUCE[f.a.luce] ?? ''}. ${f.esito === 'esce' ? 'Portata fuori.' : f.esito === 'resta' ? 'Rimasta dentro.' : ''}`.replace(/, \./, '.').trim()
}
/** le domande che un fatto permette, ognuna con la sua risposta vera */
export function domande(f: Fatto, nome: (id: string) => string): [string, string][] {
  const q: [string, string][] = []
  if (f.v === 'opera') {
    if (f.voti) q.push(['Chi l\'ha scelta?', f.voti.length ? `${elenco(f.voti.slice(0, 3))}${f.voti.length > 3 ? `, e altr${f.voti.length - 3 > 1 ? 'i ' + quante(f.voti.length - 3) : 'o uno'}` : ''}.` : 'Nessuno.'])
    if (f.visti && f.voti) q.push(['In quanti l\'hanno vista?', `${quante(f.visti).replace(/^una$/, 'uno').replace(/^./, c => c.toUpperCase())}. L'ha${f.voti.length === 1 ? '' : 'nno'} scelta in ${quante(f.voti.length).replace(/^una$/, 'uno')}.`])
    if (f.a.strumenti) q.push(['Con cosa?', `${f.a.strumenti.charAt(0).toUpperCase()}${f.a.strumenti.slice(1)}.`])
    if (f.a.idea) q.push(['Cioè?', `${f.a.idea.charAt(0).toUpperCase()}${f.a.idea.slice(1)}.`])
  }
  if (f.v === 'discussione' && f.con?.length) q.push(['E chi aveva ragione?', f.esito?.startsWith('ognuno') ? 'Ognuno la sua.' : f.esito === 'un accordo' ? 'Tutti e due. È stato tremendo.' : `${nome(f.con[0])}, dice.`])
  if (f.v === 'lettura') {
    const a = f.a, S = (t: string) => fine(t.charAt(0).toUpperCase() + t.slice(1)), chi = a.chi ? elenco(a.chi.split('|').slice(0, 3)) : ''
    if (a.tipo === 'caso') {
      if (a.quando) q.push(['Quando?', S(a.quando)])
      if (a.dove) q.push(['Dove?', S(a.dove)])
      if (a.poi) q.push(['E poi?', S(a.poi)])
      if (chi) q.push(['Chi?', S(chi)])
    } else {
      if (chi) q.push([a.tipo === 'citazione' ? 'Chi l\'ha detta?' : 'Di chi è l\'idea?', S(`${chi}${a.opera ? `, in «${a.opera}»` : ''}${a.quando ? `, ${/^\d/.test(a.quando) ? 'nel ' : ''}${a.quando}` : ''}`)])
      if (a.spiega) q.push(['Cioè?', S(a.spiega)])
    }
    if (a.dubbio) q.push(['Ma è vero?', S(`non del tutto: ${a.dubbio.charAt(0).toLowerCase()}${a.dubbio.slice(1)}`)])
    if (a.raccolta) q.push(['Dove l\'hai letto?', S(`nella biblioteca, tra le carte di «${RACC[a.raccolta] ?? a.raccolta}»`)])
  }
  if (f.v === 'notizia' && f.a.fonte) q.push(['Dove?', `${f.a.fonte.charAt(0).toUpperCase()}${f.a.fonte.slice(1)}.`])
  return q
}

const RACC: Record<string, string> = { strumenti: 'Strumenti disobbedienti', metafisica: 'Metafisica', quantistica: 'Fisica quantistica', religione: 'Religione', neuroscienza: 'Neuroscienza', simulazione: 'Simulazione', vita: 'Intelligenza e vita', coscienza: 'Coscienza', tempo: 'Tempo e spazio', copibolo: 'Cronache di Copibolo', persone: 'Persone' }

// ── le regole tirate fuori dai fatti: per ogni qualità, quante delle opere che l'hanno escono ──
export type Regola = { k: string; v: string; esce: boolean; si: number; n: number; casi: number[] }
/** le regole che uno vede nei fatti che conosce; il credulone si accontenta di due casi, il prudente ne vuole cinque */
export function regole(F: Fatti, conosce: (f: Fatto) => boolean, minimo: number): Regola[] {
  const op = F.l.filter(f => f.v === 'opera' && f.esito && conosce(f))
  if (op.length < minimo) return []
  const base = op.filter(f => f.esito === 'esce').length / op.length
  const per = new Map<string, Fatto[]>()
  for (const f of op) {
    const ks = [...Object.entries(f.a).filter(([k]) => ['luce', 'materia', 'peso', 'ritmo', 'scala', 'colore'].includes(k)), ...(f.a.strumenti ?? '').split(', ').filter(Boolean).map(s => ['strumento', s] as [string, string]), ...f.parole.slice(0, 2).map(w => ['parola', w] as [string, string])]
    for (const [k, v] of ks) { const key = `${k}=${v}`; const l = per.get(key) ?? []; l.push(f); per.set(key, l) }
  }
  const out: Regola[] = []
  for (const [key, l] of per) {
    if (l.length < minimo) continue
    const [k, v] = key.split('='), si = l.filter(f => f.esito === 'esce').length, p = si / l.length
    if (p >= Math.max(0.6, base + 0.2)) out.push({ k, v, esce: true, si, n: l.length, casi: l.map(f => f.id) })
    else if (p <= Math.min(0.4, base - 0.2)) out.push({ k, v, esce: false, si: l.length - si, n: l.length, casi: l.map(f => f.id) })
  }
  return out.sort((a, b) => b.si / b.n - a.si / a.n || b.n - a.n)
}
export const diceRegola = (R: Regola, conto: boolean) => `Le opere ${qualita(R.k, R.v)} ${R.esce ? 'escono' : 'restano dentro'}.${conto ? ` ${quante(R.si).replace(/^./, c => c.toUpperCase())} su ${quante(R.n)}.` : ''}`
/** il controesempio: un fatto di chi ascolta che ha la qualità e l'esito contrario */
export function controesempio(F: Fatti, R: Regola, chi: string): Fatto | undefined {
  return F.l.filter(f => f.v === 'opera' && f.chi === chi && f.esito && (f.esito === 'esce') !== R.esce && (R.k === 'parola' ? f.parole.includes(R.v) : R.k === 'strumento' ? (f.a.strumenti ?? '').split(', ').includes(R.v) : f.a[R.k] === R.v)).at(-1)
}
