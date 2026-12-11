/**
 * Descrizione simbolica di ogni cosa: com'è fatta (parti con quantità e posizione), di che colore,
 * materiale e misura, dove sta, a cosa serve. Si mettono insieme, con sole regole:
 *  1. l'incipit dell'enciclopedia (reader/enciclopedia.ts);
 *  2. le sezioni descrittive delle voci di Wikipedia (Descrizione, Morfologia, Anatomia, Caratteristiche…),
 *     public/lessico/descrizioni.json.gz — CC BY-SA 4.0, autori di Wikipedia;
 *  3. le definizioni del Wikizionario per i nomi (anche quelli senza voce), coi loro aggettivi correlati,
 *     public/lessico/dizionario.json.gz — CC BY-SA 4.0, autori di Wikizionario;
 *  4. le relazioni parte/tutto del lessico (MultiWordNet) e poche regole fisse («quadrupede» → quattro zampe);
 *  5. i rimandi all'indietro del dizionario («criniera: crini del collo del cavallo» → il cavallo ha la criniera sul collo);
 *  6. l'eredità: quello che manca si prende dal genere più vicino che lo sa (un puledro è fatto come un cavallo).
 * Ogni pezzo dice da dove viene (fonte) e se è ereditato (da).
 */
import { senses, senso, sensoInfo, catenaIperonimi, categorieNome, relationsOf } from './concepts'
import { analizza, leggiTesto, lemmaDi, catenaGeneri, genereDiFrase, voce, type Parte, type Attributo, type Analisi } from './enciclopedia'

export type Fonte = 'enciclopedia' | 'descrizione' | 'dizionario' | 'lessico' | 'regola' | 'rimando' | 'schizzo'
export interface ParteD extends Parte { fonte: Fonte }
export interface AttributoD extends Attributo { fonte: Fonte }
export interface Descrizione {
  parola: string
  /** il genere prossimo e la catena dei generi sopra */
  genere: string | null; catena: string[]
  definizioni: { testo: string; fonte: Fonte }[]
  parti: ParteD[]; attributi: AttributoD[]
  luoghi: string[]; funzioni: string[]; somiglianze: string[]
  /** aggettivi che il dizionario dice tipici della cosa (baio, pezzato, focoso…) */
  tipici: string[]
  /** true se qualcosa è detto della cosa stessa; false se è tutto ereditato dal genere */
  propria: boolean
  /** quante parti ha lo schema imparato dagli schizzi, se c'è */
  schizzo?: { esemplari: number; parti: number }
}

interface Diz { d: string[]; a?: string[]; h?: string[] }
let sezioni: Record<string, string> | null = null
let diz: Record<string, Diz> | null = null
let carica: Promise<boolean> | null = null

async function gz(url: string): Promise<any> {
  const r = await fetch(url); if (!r.ok) return null
  const buf = new Uint8Array(await r.arrayBuffer())
  const txt = buf[0] === 0x1f && buf[1] === 0x8b ? await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text() : new TextDecoder().decode(buf)
  return JSON.parse(txt)
}
/** carica sezioni descrittive e dizionario (l'enciclopedia e il lessico si caricano a parte) */
export function loadDescrizioni(urlSez = '/lessico/descrizioni.json.gz', urlDiz = '/lessico/dizionario.json.gz'): Promise<boolean> {
  if (sezioni && diz) return Promise.resolve(true)
  if (carica) return carica
  carica = Promise.all([gz(urlSez).catch(() => null), gz(urlDiz).catch(() => null)]).then(([s, d]) => {
    sezioni = s?.s ?? {}; diz = d?.voci ?? {}; rimandiInversi = null
    return !!(s || d)
  })
  return carica
}
export const descrizioniPronte = () => !!(sezioni && diz)

// ── regole fisse: parole che dicono da sole com'è fatta una cosa ──
const MORFO: Record<string, [string, number][]> = {
  quadrupede: [['zampa', 4]], bipede: [['gamba', 2]], esapode: [['zampa', 6]], insetto: [['zampa', 6], ['antenna', 2]],
  aracnide: [['zampa', 8]], ragno: [['zampa', 8]], ottopode: [['tentacolo', 8]], polpo: [['tentacolo', 8]],
  uccello: [['ala', 2], ['zampa', 2], ['becco', 1]], alato: [['ala', 2]], cornuto: [['corno', 2]], pennuto: [['penna', 0]],
  mammifero: [['pelo', 0], ['zampa', 4], ['coda', 1]], pesce: [['pinna', 0], ['branchia', 0]], tetrapode: [['arto', 4]], vertebrato: [['colonna vertebrale', 1], ['testa', 1]],
  primate: [['mano', 2]], equino: [['zoccolo', 4]], ungulato: [['zoccolo', 4]], felino: [['artiglio', 0], ['coda', 1]],
  albero: [['tronco', 1], ['ramo', 0], ['radice', 0]], fiore: [['petalo', 0], ['stelo', 1]], sedia: [['gamba', 4], ['schienale', 1], ['sedile', 1]],
  tavolo: [['gamba', 4], ['piano', 1]], veicolo: [['ruota', 0]], bicicletta: [['ruota', 2], ['manubrio', 1], ['sella', 1], ['pedale', 2]],
  automobile: [['ruota', 4]], casa: [['porta', 1], ['finestra', 0], ['tetto', 1]], volto: [['occhio', 2], ['naso', 1], ['bocca', 1]],
}

const PAROLE_CAT: Record<string, RegExp> = {
  animale: /\[(zoologia|mammalogia|ornitologia|ittiologia|entomologia|biologia)/, pianta: /\[(botanica|agricoltura|giardinaggio)/,
  corpo: /\[(anatomia|biologia|medicina)/, 'oggetto fatto': /\[(tecnologia|arredamento|falegnameria|abbigliamento|edilizia|meccanica|cucina)/,
  cibo: /\[(gastronomia|cucina|alimentazione)/,
}
/** le definizioni del dizionario per la parola, quella del senso giusto per prima */
function definizioniDiz(parola: string, generePref?: string | null, catPref?: string): string[] {
  const e = diz?.[parola]; if (!e) return []
  const s = senso(parola); const cat = catPref || (s ? sensoInfo(s.i)?.categoria ?? '' : '')
  const bag = new Set<string>(); if (s) for (const i of [s.i, ...catenaIperonimi(s.i, 5)]) sensoInfo(i)?.lemmi.forEach(l => bag.add(l))
  if (generePref) bag.add(generePref)
  const voto = (d: string) => (PAROLE_CAT[cat]?.test(d) ? 3 : 0) + (generePref && d.includes(generePref) ? 4 : 0) + d.split(/[^a-zàèéìòù]+/).filter(w => bag.has(w) || bag.has(lemmaDi(w))).length - (/^\[(fig|est|raro|spreg|scherz|gerg|volg|antiq|disus)/.test(d) ? 3 : 0)
  return e.d.map((d, k) => ({ d, v: voto(d) - k * 0.6 })).sort((a, b) => b.v - a.v).map(x => x.d)
}
const senzaAmbito = (d: string) => d.replace(/\[[^\]]*\]\s*,?\s*/g, '').replace(/^\s*,\s*/, '').trim()

// ── all'indietro: «criniera: l'insieme dei crini del collo del cavallo» → cavallo ha criniera, sul collo ──
let rimandiInversi: Map<string, { parte: string; dove?: string; frase: string }[]> | null = null
function inversi(): Map<string, { parte: string; dove?: string; frase: string }[]> {
  if (rimandiInversi) return rimandiInversi
  rimandiInversi = new Map()
  for (const [w, e] of Object.entries(diz ?? {})) {
    if (!categorieNome(w).includes('corpo') && !categorieNome(w).includes('animale') && !categorieNome(w).includes('pianta')) continue
    const d = e.d[0]; if (!d || !/^\[(biologia|zoologia|anatomia|botanica|mammalogia|ornitologia)/.test(d) && !/^(parte|ciascun|ognun|l'insieme|insieme|organo|appendice|estremità)/.test(senzaAmbito(d))) continue
    const t = senzaAmbito(d).toLowerCase()
    // «… del collo del cavallo o del leone»: l'ultimo «del X» (e gli «o del Y») sono i tutti; il «del Z» prima è il posto
    const m = t.match(/((?:(?:del|della|dello|dei|degli|delle|dell')\s*[a-zàèéìòù]+\s*)+)((?:\s*o\s+(?:del|della|dello|dei|degli|delle|dell')\s*[a-zàèéìòù]+)*)\s*$/)
    if (!m) continue
    const catena = [...m[1].matchAll(/(?:del|della|dello|dei|degli|delle|dell')\s*([a-zàèéìòù]+)/g)].map(x => lemmaDi(x[1]))
    const altri = [...(m[2] ?? '').matchAll(/(?:del|della|dello|dei|degli|delle|dell')\s*([a-zàèéìòù]+)/g)].map(x => lemmaDi(x[1]))
    const tutti = [catena[catena.length - 1], ...altri].filter(x => x && categorieNome(x).some(c => c === 'animale' || c === 'pianta' || c === 'oggetto fatto' || c === 'corpo'))
    const dove = catena.length > 1 ? catena[catena.length - 2] : undefined
    for (const tt of tutti) { if (tt === w) continue; const a = rimandiInversi.get(tt); const r = { parte: w, dove, frase: `${w}: ${senzaAmbito(d)}` }; if (a) a.push(r); else rimandiInversi.set(tt, [r]) }
  }
  return rimandiInversi
}

// ── la descrizione propria (senza eredità) ──
function aggiungiParte(xs: ParteD[], p: ParteD) {
  const q = xs.find(x => x.parte === p.parte)
  if (!q) { xs.push(p); return }
  if ((q.quantita == null || q.quantita === 'molti' || q.quantita === 0) && typeof p.quantita === 'number' && p.quantita > 0) q.quantita = p.quantita
  for (const a of p.attributi) if (!q.attributi.includes(a)) q.attributi.push(a)
  q.dove ??= p.dove
}
/** la categoria da cercare nel dizionario, dal genere detto dall'enciclopedia */
function categoriaDi(cat: string, genere: string): string { return /mammifer|uccell|pesc|rettil|insett|anfibi|animal|vertebrat/.test(genere) ? 'animale' : /piant|arbust|fior|erba|alber/.test(genere) ? 'pianta' : cat }
function aggiungiAttr(xs: AttributoD[], a: AttributoD) { if (!xs.some(y => y.tipo === a.tipo && y.valore === a.valore && y.di === a.di)) xs.push(a) }
const NON_PARTI = new Set(['specie', 'genere', 'famiglia', 'esemplare', 'individuo', 'maschio', 'femmina', 'adulto', 'giovane', 'cucciolo', 'popolazione', 'tipo', 'forma', 'struttura', 'insieme', 'prodotto', 'elemento', 'materiale', 'oggetto', 'cosa', 'animale', 'pianta', 'organismo', 'uomo', 'persona', 'essere umano', 'razza', 'varietà', 'colore', 'sostanza', 'interno', 'esterno', 'nota', 'cellula', 'molecola', 'atomo', 'cava', 'sagoma', 'legno', 'carattere', 'caratteristica', 'dimensione', 'dimensioni', 'aspetto', 'numero', 'esempio'])

const cacheP = new Map<string, Descrizione>()
function propria(parola: string): Descrizione {
  const hit = cacheP.get(parola); if (hit) return hit
  const D: Descrizione = { parola, genere: null, catena: [], definizioni: [], parti: [], attributi: [], luoghi: [], funzioni: [], somiglianze: [], tipici: [], propria: false }
  const versa = (a: Analisi, fonte: Fonte) => {
    for (const p of a.parti) if (!NON_PARTI.has(p.parte) && p.parte !== parola) aggiungiParte(D.parti, { ...p, fonte })
    for (const x of a.attributi) {
      // dalle sezioni lunghe solo quello che si lega con certezza alla cosa o alle sue parti
      if (fonte === 'descrizione' && (x.tipo === 'misura' && x.valore === 'dimensione' || (x.tipo === 'colore' || x.tipo === 'forma' || x.tipo === 'taglia') && x.di && x.di !== parola && !D.parti.some(p => p.parte === x.di))) continue
      aggiungiAttr(D.attributi, { ...x, fonte })
    }
    for (const [k, xs] of [['luoghi', a.luoghi], ['funzioni', a.funzioni], ['somiglianze', a.somiglianze]] as const) for (const s of xs) if (D[k].length < 6 && !D[k].includes(s)) D[k].push(s)
  }
  // 1. incipit
  const a = analizza(parola)
  if (a) { D.definizioni.push({ testo: a.definizione, fonte: 'enciclopedia' }); versa(a, 'enciclopedia'); D.genere = a.genere?.lemma ?? null }
  // 2. sezioni descrittive della stessa voce
  const v = voce(parola); const sez = v ? sezioni?.[v.titolo] : undefined
  if (sez) versa(leggiTesto(sez, parola, v!.titolo), 'descrizione')
  // 3. dizionario
  const gs = a?.genere?.synset != null ? sensoInfo(a.genere.synset) : null
  const defs = definizioniDiz(parola, a?.genere?.lemma, gs ? categoriaDi(gs.categoria, a!.genere!.lemma) : undefined)
  if (defs.length) {
    const d0 = senzaAmbito(defs[0])
    D.definizioni.push({ testo: d0, fonte: 'dizionario' })
    const g = genereDiFrase(`${parola} è un ${d0}`, parola)
    if (!D.genere && g) D.genere = g.lemma
    versa(leggiTesto(`${parola} è un ${d0}.`, parola), 'dizionario')
    // le parole della definizione che da sole dicono la forma («mammifero quadrupede»)
    // le altre definizioni dello stesso ambito («[botanica] il fiore della suddetta pianta») dicono altre cose della stessa cosa
    const amb = defs[0].match(/^\[[^\]]*\]/)?.[0]
    const stesse = [d0, ...(amb ? defs.slice(1).filter(d => d.startsWith(amb)).slice(0, 2).map(senzaAmbito) : [])]
    for (const d of stesse.slice(1)) versa(leggiTesto(`${parola} è un ${d}.`, parola), 'dizionario')
    for (const w of stesse.join(' ').toLowerCase().split(/[^a-zàèéìòù]+/)) for (const [pt, n] of MORFO[w] ?? []) aggiungiParte(D.parti, { parte: pt, quantita: n || 'molti', plurale: n !== 1, attributi: [], fonte: 'regola', frase: `${parola}: ${w}` })
    D.tipici = (diz?.[parola]?.a ?? []).slice(0, 12)
  }
  for (const [pt, n] of MORFO[parola] ?? []) aggiungiParte(D.parti, { parte: pt, quantita: n || 'molti', plurale: n !== 1, attributi: [], fonte: 'regola', frase: parola })
  // 4. lessico: «ha come parte»
  for (const r of relationsOf(parola, 1)) if (r.rel === 'p' && r.a === parola && !r.b.startsWith('(')) aggiungiParte(D.parti, { parte: r.b, quantita: null, plurale: false, attributi: [], fonte: 'lessico', frase: `${parola} ha come parte ${r.b}` })
  // 5. rimandi all'indietro dal dizionario
  for (const r of inversi().get(parola) ?? []) aggiungiParte(D.parti, { parte: r.parte, quantita: null, plurale: false, attributi: [], dove: r.dove, fonte: 'rimando', frase: r.frase })
  D.propria = D.definizioni.length > 0 || D.parti.length > 0
  if (cacheP.size > 3000) cacheP.clear()
  cacheP.set(parola, D)
  return D
}

/** la catena dei generi: quella dell'enciclopedia, o quella del lessico, o quella del dizionario */
function generi(parola: string, g: string | null): string[] {
  const c = catenaGeneri(parola, 8); if (c.length) return c
  if (g) return [g, ...catenaGeneri(g, 7)]
  const h = diz?.[parola]?.h?.[0]; if (h) return [h, ...catenaGeneri(h, 7)]
  const s = senso(parola); return s ? catenaIperonimi(s.i, 8).map(i => sensoInfo(i)?.lemmi[0] ?? '').filter(l => l && !l.startsWith('(')) : []
}
const ASTRATTI = new Set(['cosa', 'ente', 'entità', 'oggetto', 'tutto', 'essere', 'creatura', 'organismo', 'artefatto', 'struttura', 'insieme', 'gruppo', 'elemento', 'unità', 'parte', 'pezzo', 'oggetto fisico', 'materia', 'sostanza', 'bruto', 'astrazione'])

/**
 * La descrizione simbolica di una cosa: quello che si sa di lei, più quello che eredita dai suoi generi
 * (segnato con «da»). Se di lei non si sa niente, è tutta ereditata (propria = false).
 * Con lo schema degli schizzi (hands/schema.ts) aggiunge quante parti ha visto disegnate.
 */
const cacheD = new Map<string, Descrizione | null>()
export function descrizione(parola: string, schema?: { esemplari: { parti: unknown[] }[] } | null): Descrizione | null {
  if (!schema && sezioni && diz) { const k = parola.toLowerCase().trim(); if (cacheD.has(k)) return cacheD.get(k)!; const D = descrizioneVera(parola, null); if (cacheD.size > 20000) cacheD.clear(); cacheD.set(k, D); return D }
  return descrizioneVera(parola, schema)
}
function descrizioneVera(parola: string, schema?: { esemplari: { parti: unknown[] }[] } | null): Descrizione | null {
  const w = lemmaDi(parola.toLowerCase().trim())
  if (!senses(w).length && !diz?.[w] && !voce(w)) return null
  const P = propria(w)
  const D: Descrizione = { ...P, parti: P.parti.map(p => ({ ...p })), attributi: P.attributi.slice(), luoghi: P.luoghi.slice(), funzioni: P.funzioni.slice(), somiglianze: P.somiglianze.slice(), definizioni: P.definizioni.slice(), tipici: P.tipici.slice() }
  D.catena = generi(w, P.genere); D.genere ??= D.catena[0] ?? null
  const esc = new Set([w, ...D.catena])
  let k = 0
  const eccezioni = /^(primate|cetaceo|chirottero|pipistrello|sirenio|pinnipede|uomo|essere umano)$/
  const senzaZampe = D.catena.some(g => eccezioni.test(g)) || eccezioni.test(w)
  for (const g of D.catena) {
    if (ASTRATTI.has(g) || k++ > 5) continue
    for (const [pt, n] of MORFO[g] ?? []) if (!(senzaZampe && pt === 'zampa') && !D.parti.some(x => x.parte === pt)) D.parti.push({ parte: pt, quantita: n || 'molti', plurale: n !== 1, attributi: [], fonte: 'regola', frase: `${g}: ${pt}`, da: g })
    const G = propria(g)
    if (!D.definizioni.length && G.definizioni.length) D.definizioni.push({ testo: `(come ${g}) ${G.definizioni[0].testo}`, fonte: G.definizioni[0].fonte })
    for (const p of G.parti) if (!esc.has(p.parte) && !D.parti.some(x => x.parte === p.parte)) D.parti.push({ ...p, da: g })
    for (const x of G.attributi) if (x.tipo !== 'misura' && x.tipo !== 'famiglia' && !D.attributi.some(y => y.tipo === x.tipo && y.valore === x.valore)) D.attributi.push({ ...x, da: g })
    if (!P.propria && !D.luoghi.length && G.luoghi.length) D.luoghi.push(...G.luoghi.slice(0, 2))
    if (!P.propria && !D.funzioni.length && G.funzioni.length) D.funzioni.push(...G.funzioni.slice(0, 2))
  }
  // una parte non può essere un tipo della cosa stessa (il puledro non è una parte del cavallo)
  const radice = (x: string) => x.slice(0, Math.max(4, x.length - 2))
  D.parti = D.parti.filter(p => !catenaGeneri(p.parte, 4).includes(w) && ![w, ...D.catena].some(g => radice(p.parte) === radice(g)))
  if (schema?.esemplari?.length) D.schizzo = { esemplari: schema.esemplari.length, parti: Math.round(schema.esemplari.reduce((s, e) => s + e.parti.length, 0) / schema.esemplari.length) }
  return D
}

/** in parole: «cavallo: mammifero quadrupede…; ha 4 zampe, criniera (sul collo), coda…; …» */
export function descrivi(parola: string): string | null {
  const D = descrizione(parola); if (!D) return null
  const ps = D.parti.slice(0, 12).map(p => `${typeof p.quantita === 'number' && p.quantita > 0 ? p.quantita + ' ' : ''}${p.parte}${p.attributi.length ? ' ' + p.attributi.slice(0, 3).join(' ') : ''}${p.dove ? ` (${/^(in|sul|sulla|sui|sulle|nel|nella|al|alla|ai|lungo|tra|sopra|sotto|dietro|davanti)\b/.test(p.dove) ? '' : 'su '}${p.dove})` : ''}${p.da ? ` ⟵${p.da}` : ''}`)
  const at = D.attributi.filter(a => !a.da).slice(0, 6).map(a => a.tipo === 'misura' ? `${a.valore} ${a.numero}${a.fino ? '–' + a.fino : ''} ${a.unita}` : `${a.tipo} ${a.valore}${a.di ? ' (' + a.di + ')' : ''}`)
  return [`${D.parola}${D.propria ? '' : ' (ereditata)'}: ${D.definizioni[0]?.testo ?? ''}`, D.catena.length ? `generi: ${D.catena.slice(0, 5).join(' → ')}` : '', ps.length ? `parti: ${ps.join(', ')}` : '', at.length ? `attributi: ${at.join(', ')}` : '', D.tipici.length ? `tipici: ${D.tipici.slice(0, 6).join(', ')}` : '', D.luoghi.length ? `dove: ${D.luoghi[0]}` : '', D.funzioni.length ? `serve: ${D.funzioni[0]}` : ''].filter(Boolean).join('\n  ')
}

/** quante cose hanno una descrizione propria tra quelle date (per misurare la copertura) */
export function copertura(parole: string[]): { propria: number; ereditata: number; nulla: number } {
  let p = 0, e = 0, n = 0
  for (const w of parole) { const D = descrizione(w); if (!D) n++; else if (D.propria) p++; else if (D.parti.length || D.definizioni.length) e++; else n++ }
  return { propria: p, ereditata: e, nulla: n }
}
