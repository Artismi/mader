// Il titolista: le frasi della città sono cronaca («passando da Bancone la Lunatica a chi pensa a «storia»», «Chi pensa a
// «storia» mi ha dato buca»). Vere, ma scritte a stampo: messe in testa a una tavola gridano il generatore. Un artista
// titola per sottrazione: tiene la cosa (la parola, il nodo fra due parole), lascia cadere i nomi e il verbo di servizio,
// e la cronaca scende nel corpo, dove continua a dire da dove viene la tavola. Qui si riconoscono gli stampi e se ne ricava
// un titolo breve in una delle forme che si trovano sui fogli d'autore (la parola sola, la coppia, lo studio, la serie).
// Non tocca un titolo che non è a stampo ed è già breve.

type Rnd = () => number

export interface Titolo { titolo: string; corpo?: string; come: string }

// i nomi dei cittadini: Maiuscola (+ «il/la» + Maiuscola), escluse le parole a inizio frase
const NOME = /\b[A-ZÀ-Ý][\wà-ÿ']+(?:\s+(?:il|la|lo|l'|dei|del|della|di)\s*[A-ZÀ-Ý][\wà-ÿ']+)?/g
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const fin = (s: string) => /[.!?»]$/.test(s.trim()) ? s.trim() : s.trim() + '.'

/** il nodo di una frase a stampo: le parole che contano, e che stampo è */
function nodo(t: string): { stampo: string; a?: string; b?: string } | null {
  let m: RegExpMatchArray | null
  if ((m = t.match(/^passando da (.+?) a chi pensa a «([^»]+)»/i))) return { stampo: 'passaggio', a: m[2] }
  if ((m = t.match(/^passando da (.+?),\s*(.+?) è diventata una storia su (.+?)(?: \(|$)/i))) return { stampo: 'passaggio', a: m[3] }
  if ((m = t.match(/^chi pensa a «([^»]+)»\s*(.*)$/i))) return { stampo: /buca/.test(m[2]) ? 'assenza' : 'chi', a: m[1] }
  if ((m = t.match(/^cosa sai fare con «([^»]+)» che potrebbe servire a (?:una |un |uno |la |il |lo |l')?([\wà-ÿ]+)/i))) return { stampo: 'uso', a: m[1], b: m[2] }
  if ((m = t.match(/^e se «?([^»?]+?)»? fosse «?([^»?]+?)»?\?/i))) return { stampo: 'se', a: m[1], b: m[2] }
  if ((m = t.match(/^come si fa a ([^?]{3,40})\?/i))) return { stampo: 'come', a: m[1] }
  if (/mi ha dato buca/i.test(t)) { const q = t.match(/«([^»]+)»/); return { stampo: 'assenza', a: q?.[1] } }
  if ((m = t.match(/«([^»]{3,30})»/)) && t.replace(NOME, '').length > 40) return { stampo: 'citazione', a: m[1] }
  return null
}

// le forme, per stampo: chi titola sceglie quella che non ha appena usato
const FORME: Record<string, ((a: string, b?: string) => string)[]> = {
  passaggio: [a => cap(a), a => `${cap(a)}, di passaggio`, a => `Passaggio per ${a}`, a => `${cap(a)} (che passa di mano)`],
  chi: [a => cap(a), a => `Per chi pensa a ${a}`, a => `${cap(a)}, un pensiero`],
  assenza: [a => `${cap(a)}, da solo`, a => `${cap(a)} (non è venuto nessuno)`, a => `Appuntamento con ${a}`, a => `${cap(a)}, a vuoto`],
  uso: [(a, b) => `${cap(a)} per ${b}`, (a, b) => `${cap(a)} / ${b}`, (a, b) => `Da ${a} a ${b}`, (a, b) => `${cap(a)} contro ${b}`],
  se: [(a, b) => `${cap(a)} come ${b}`, (a, b) => `${cap(a)} / ${b}`, (a, b) => `${cap(a)}, o ${b}`, (a, b) => `E se ${a} fosse ${b}?`],
  come: [a => `Come si fa a ${a}?`, a => `Istruzioni per ${a}`, a => `Per ${a}`, a => `Studio per ${a}`],
  citazione: [a => cap(a), a => `Studio per ${a}`, a => `${cap(a)}, ancora`],
}

const usate = new Map<string, number>()

/** il titolo d'autore: per un titolo a stampo una forma breve, la cronaca nel corpo. `serie` è il numero della tavola nel giro */
export function titoloDAutore(t: string | undefined, corpo: string | undefined, r: Rnd): Titolo | null {
  if (!t) return null
  let orig = t.replace(/\s*(…|\.\.\.)\s*$/, '').trim()
  if (orig === orig.toUpperCase()) orig = cap(orig.toLowerCase())  // la cronaca scritta tutta maiuscola torna voce
  // la frase intera come protagonista (come nelle tavole vere: «Ho trascinato chi pensa a «concetto» in biblioteca…»):
  // la cronaca in grande, e sotto quello che c'era nel corpo
  // il titolo è una parola sola e il corpo ha una frase della misura giusta: la frase sale in grande, la parola resta nella testatina
  { const f0 = corpo?.trim().match(/^[^?!.]*[?!.]/)?.[0]?.trim() ?? corpo?.trim() ?? ''
    if (orig.length < 26 && f0.length >= 26 && f0.length <= 150 && r() < 0.45) { const resto = corpo!.trim().slice(f0.length).trim()
      return { titolo: fin(cap(f0)), corpo: resto.length >= 12 ? cap(resto.length > 220 ? resto.slice(0, 220).replace(/\s+\S*$/, '') + '…' : resto) : undefined, come: 'frase' } } }
  if (orig.length >= 26 && orig.length <= 150 && r() < 0.45) { const cc = corpo?.trim() ?? '', testa = orig.slice(0, 20).toLowerCase(), k = cc.toLowerCase().indexOf(testa)
    // il corpo non ripete la frase: se la contiene, resta solo quello che viene dopo
    let c: string | undefined = !cc || orig.toLowerCase().includes(cc.slice(0, 20).toLowerCase()) ? undefined : k >= 0 ? cc.slice(k).replace(/^[^?!.]*[?!.]?\s*/, '').trim() : cc
    if (c && c.length < 12) c = undefined; if (c) c = cap(c)
    return { titolo: fin(cap(orig)), corpo: c && c.length > 220 ? c.slice(0, 220).replace(/\s+\S*$/, '') + '…' : c, come: 'frase' } }
  const n = nodo(orig)
  if (!n || !n.a) return null
  const a = n.a.trim().toLowerCase(), b = n.b?.trim().toLowerCase()
  if (a.length < 3 || a.length > 32) return null
  const forme = FORME[n.stampo] ?? FORME.citazione
  // la forma meno usata (a pari merito, il caso)
  const ordine = forme.map((f, i) => ({ f, i, u: (usate.get(`${n.stampo}:${i}`) ?? 0) + r() * 0.9 })).sort((x, y) => x.u - y.u)
  const scelta = ordine[0]
  usate.set(`${n.stampo}:${scelta.i}`, (usate.get(`${n.stampo}:${scelta.i}`) ?? 0) + 1)
  const titolo = scelta.f(a, b)
  if (titolo.toLowerCase() === orig.toLowerCase()) return null
  // la cronaca scende nel corpo: una frase finita, e quello che c'era già (finché sta in un paragrafo)
  const prima = orig.match(/^[^?!.]*[?!.]/)?.[0] ?? orig
  const cronaca = n.stampo === 'come' ? orig.slice(prima.length).trim() : fin(cap(orig))
  let c = [cronaca, corpo?.trim()].filter(x => x && !(corpo && x !== corpo && corpo.includes(x))).join(' ').trim()
  if (corpo && cronaca && corpo.trim().startsWith(cronaca.slice(0, 20))) c = corpo.trim()
  if (c.toLowerCase().startsWith(titolo.toLowerCase())) c = c.slice(titolo.length).trim()
  c = cap(c)
  if (c.length > 220) c = c.slice(0, 220).replace(/\s+\S*$/, '').replace(/[,;:]$/, '') + '…'
  return { titolo, corpo: c || undefined, come: n.stampo }
}
