// ── i fatti della città ──
// Un solo registro di cose successe davvero (Porto Vecchio: «Fatto è il solo registro dei fatti del mondo»): le opere fatte,
// con le loro qualità e chi le ha scelte; le conversazioni; i gesti sui muri; le notizie lette. Tutto quello che gli abitanti
// dicono parte da qui: un fatto raccontato, una domanda su un fatto con la sua risposta vera, due fatti accostati, una regola
// tirata fuori dai fatti (giusta o sbagliata, dipende da quanti fatti uno si accontenta di vedere). Puro: niente DOM.

export type Fatto = { id: number; g: number; v: 'opera' | 'discussione' | 'gesto' | 'notizia'; chi: string; con?: string[]; parole: string[]; a: Record<string, string>; esito?: string; voti?: string[]; visti?: number; testo?: string }
export type Fatti = { n: number; l: Fatto[] }

export function registra(F: Fatti, f: Omit<Fatto, 'id'>): Fatto {
  const x = { ...f, id: ++F.n } as Fatto
  F.l.push(x); if (F.l.length > 600) F.l.splice(0, F.l.length - 600)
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
  if (f.v === 'opera') return `Ho fatto una tavola su «${elenco(f.parole.slice(0, 2))}», ${LUCE[f.a.luce] ?? ''}${f.a.materia ? `, materia ${f.a.materia}` : ''}. ${f.esito === 'esce' ? 'È uscita.' : f.esito === 'resta' ? 'È rimasta sul banco.' : ''}`.replace(/ ,/g, ',').trim()
  if (f.v === 'discussione') return `Ho discusso di ${f.parole[0]} con ${elenco((f.con ?? []).map(nome))}. ${f.esito ? `${f.esito.charAt(0).toUpperCase()}${f.esito.slice(1)}.` : ''}`.trim()
  if (f.v === 'gesto') return f.testo ?? `Ho lasciato «${f.parole[0]}» su un muro.`
  return `Ho letto: «${f.testo ?? f.parole.join(' ')}»${f.a.fonte ? ` (${f.a.fonte})` : ''}.`
}
/** lo stesso fatto detto in breve, da chi risponde (non si ripete «ho fatto una tavola» due volte di fila) */
export function breve(f: Fatto, nome: (id: string) => string): string {
  if (f.v !== 'opera') return racconta(f, nome)
  return `Io su «${elenco(f.parole.slice(0, 2))}», ${LUCE[f.a.luce] ?? ''}. ${f.esito === 'esce' ? 'Uscita.' : f.esito === 'resta' ? 'Rimasta sul banco.' : ''}`.replace(/, \./, '.').trim()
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
  if (f.v === 'notizia' && f.a.fonte) q.push(['Dove?', `${f.a.fonte.charAt(0).toUpperCase()}${f.a.fonte.slice(1)}.`])
  return q
}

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
export const diceRegola = (R: Regola, conto: boolean) => `Le tavole ${qualita(R.k, R.v)} ${R.esce ? 'escono' : 'restano sul banco'}.${conto ? ` ${quante(R.si).replace(/^./, c => c.toUpperCase())} su ${quante(R.n)}.` : ''}`
/** il controesempio: un fatto di chi ascolta che ha la qualità e l'esito contrario */
export function controesempio(F: Fatti, R: Regola, chi: string): Fatto | undefined {
  return F.l.filter(f => f.v === 'opera' && f.chi === chi && f.esito && (f.esito === 'esce') !== R.esce && (R.k === 'parola' ? f.parole.includes(R.v) : R.k === 'strumento' ? (f.a.strumenti ?? '').split(', ').includes(R.v) : f.a[R.k] === R.v)).at(-1)
}
