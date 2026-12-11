/**
 * Enciclopedia: gli incipit delle voci di Wikipedia in italiano (testo CC BY-SA 4.0,
 * © autori di Wikipedia, https://it.wikipedia.org — fonte: dump CirrusSearch itwiki,
 * vedi public/lessico/LICENZA-Wikipedia.txt) per tutti i nomi del lessico e per le voci
 * che i loro incipit citano. Niente modelli: la rete si ricava qui, con regole
 * sull'italiano, leggendo ogni definizione quando serve.
 *
 * Da una voce: definizione (prima frase), genere prossimo («è un mammifero» → collegato al
 * synset del lessico), parti con quantità («comprende cinque dita»), attributi (colori,
 * materiali, misure con numeri e unità, taglia, forma), luogo, funzione, somiglianze,
 * rimandi (ogni parola dell'incipit che ha una voce). Parti e attributi si ereditano
 * risalendo gli iperonimi: il cavallo ha quello che hanno i mammiferi.
 */
import { senses, senso, posDi, sensoInfo, catenaIperonimi, categorieNome, tuttiSensi } from './concepts'

export const FONTE = 'Wikipedia in lingua italiana (incipit delle voci), CC BY-SA 4.0 — https://it.wikipedia.org'

/** il file: voci = [titolo, testo, rimandi (superficie, indice voce, …)], idx = parola → voci */
interface Dati { fonte: string; licenza: string; data: string; voci: [string, string, (string | number)[]?][]; idx: Record<string, number[]> }

let dati: Dati | null = null
let carica: Promise<boolean> | null = null

async function leggiGz(r: Response): Promise<Dati | null> {
  const buf = new Uint8Array(await r.arrayBuffer())
  let testo: string
  if (buf[0] === 0x1f && buf[1] === 0x8b) {
    const s = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))
    testo = await new Response(s).text()
  } else testo = new TextDecoder().decode(buf) // il server l'ha già scompattato
  return JSON.parse(testo)
}
export function loadEnciclopedia(url = '/lessico/enciclopedia.json.gz'): Promise<boolean> {
  if (dati) return Promise.resolve(true)
  if (carica) return carica
  carica = fetch(url).then(r => (r.ok ? leggiGz(r) : null)).then(d => { dati = d; return !!d }).catch(() => false)
  return carica
}
export const enciclopediaPronta = () => !!dati
export const numeroVoci = () => dati?.voci.length ?? 0

// ── parole ──
const ART = new Set(['il', 'lo', 'la', "l'", 'i', 'gli', 'le', 'un', 'uno', 'una', "un'", 'del', 'dello', 'della', "dell'", 'dei', 'degli', 'delle', 'al', 'allo', 'alla', "all'", 'ai', 'agli', 'alle', 'dal', 'dallo', 'dalla', "dall'", 'dai', 'dagli', 'dalle', 'nel', 'nello', 'nella', "nell'", 'nei', 'negli', 'nelle', 'sul', 'sullo', 'sulla', "sull'", 'sui', 'sugli', 'sulle', 'col', 'coi', 'suo', 'sua', 'suoi', 'sue', 'loro', 'questo', 'questa', 'ogni', 'ciascun', 'ciascuna', 'quale', 'quali'])
const PREP = new Set(['di', 'a', 'da', 'in', 'con', 'su', 'per', 'tra', 'fra', 'come', 'che', 'e', 'o', 'od', 'ed', 'ma', 'né', 'non', 'si', 'ci', 'ne', 'cui', 'è', 'sono', 'più', 'meno', 'molto', 'anche', 'solo', 'spesso', 'talvolta', 'generalmente', 'solitamente', 'detto', 'detta', 'chiamato', 'chiamata', 'quando', 'dove', 'mentre', 'se'])
const NUM: Record<string, number> = { un: 1, uno: 1, una: 1, "un'": 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, undici: 11, dodici: 12, tredici: 13, quattordici: 14, quindici: 15, sedici: 16, venti: 20, trenta: 30, quaranta: 40, cinquanta: 50, cento: 100, mille: 1000, paio: 2, coppia: 2, ambo: 2, entrambi: 2, entrambe: 2 }
const MOLTI = new Set(['numerosi', 'numerose', 'molti', 'molte', 'diversi', 'diverse', 'vari', 'varie', 'parecchi', 'parecchie', 'tanti', 'tante', 'innumerevoli', 'alcuni', 'alcune', 'pochi', 'poche'])
const FISICO = new Set(['oggetto fatto', 'animale', 'pianta', 'corpo', 'sostanza', 'cosa naturale', 'forma', 'cibo'])
const COLORI = ['bianc', 'ner', 'ross', 'verd', 'giall', 'blu', 'azzurr', 'marron', 'grigi', 'rosa', 'viola', 'violett', 'arancion', 'arancio', 'brun', 'fulv', 'castan', 'dorat', 'argentat', 'purpure', 'scarlatt', 'cremisi', 'turchin', 'celest', 'beige', 'avorio', 'rossiccio', 'rossastr', 'giallastr', 'verdastr', 'nerastr', 'biancastr', 'grigiastr', 'bluastr', 'baio', 'sauro', 'pezzat', 'maculat', 'striat', 'variopint', 'screziat']
const MATERIALI = ['legno', 'metallo', 'ferro', 'acciaio', 'ghisa', 'vetro', 'cristallo', 'plastica', 'ceramica', 'terracotta', 'porcellana', 'maiolica', 'argilla', 'pietra', 'marmo', 'granito', 'oro', 'argento', 'bronzo', 'rame', 'ottone', 'stagno', 'piombo', 'alluminio', 'carta', 'cartone', 'stoffa', 'tessuto', 'cuoio', 'pelle', 'lana', 'seta', 'cotone', 'lino', 'canapa', 'gomma', 'osso', 'avorio', 'cera', 'cemento', 'mattoni', 'paglia', 'vimini', 'bambù', 'sughero', 'resina', 'pelliccia', 'feltro', 'corda', 'tela']
const FORME = ['rotond', 'circolar', 'sferic', 'quadrat', 'rettangolar', 'triangolar', 'ovale', 'ovali', 'ovoidal', 'cilindric', 'conic', 'piatt', 'appuntit', 'allungat', 'arcuat', 'curv', 'dritt', 'erett', 'cav', 'cubic', 'piramidal', 'affusolat', 'ricurv', 'lanceolat', 'lobat', 'dentellat', 'liscio', 'lisci', 'ruvid', 'spinos', 'pelos', 'arrotondat', 'tozz', 'snell', 'slanciat']
const TAGLIA = ['piccol', 'grand', 'gross', 'enorm', 'minuscol', 'gigantesc', 'mini', 'lung', 'cort', 'alt', 'bass', 'larg', 'strett', 'sottil', 'spess', 'leggero', 'leggera', 'pesant', 'medio', 'media', 'medie', 'medi']
const UNITA: Record<string, string> = { mm: 'mm', millimetri: 'mm', cm: 'cm', centimetri: 'cm', dm: 'dm', m: 'm', metri: 'm', metro: 'm', km: 'km', chilometri: 'km', g: 'g', grammi: 'g', kg: 'kg', chili: 'kg', chilogrammi: 'kg', t: 't', tonnellate: 't', l: 'l', litri: 'l', ml: 'ml', cl: 'cl', anni: 'anni', mesi: 'mesi', giorni: 'giorni', '°c': '°C', ha: 'ha', ettari: 'ha', 'km²': 'km²', 'm²': 'm²' }
const MISURA: [RegExp, string][] = [[/^(lung|lunghezza)/, 'lunghezza'], [/^(alt|altezza|statura)/, 'altezza'], [/^(larg|larghezza)/, 'larghezza'], [/^(pes|peso)/, 'peso'], [/^diametr/, 'diametro'], [/^(apertura|ali)/, 'apertura alare'], [/^(profond)/, 'profondità'], [/^(vive|vita|longev|età)/, 'durata della vita'], [/^(superficie|estens)/, 'superficie'], [/^(capacità|contiene)/, 'capacità']]

const tra = (w: string, radici: string[]) => radici.some(r => w.startsWith(r) && w.length <= r.length + 2)
function tok(s: string): string[] {
  return s.toLowerCase().replace(/[’`]/g, "'").match(/[a-zàèéìíòóùú]+'|\d+(?:[.,]\d+)*|[a-zàèéìíòóùú²°]+(?:-[a-zàèéìíòóùú]+)*|[.,;:()–-]/g) ?? []
}
const isNome = (w: string) => posDi(w).has('n')
const isAgg = (w: string) => { const p = posDi(w); return p.has('a') || /(ato|ata|ati|ate|uto|uta|uti|ute|ito|ita|iti|ite|ale|ali|oso|osa|osi|ose|ico|ica|ici|iche|ivo|iva|ivi|ive|ante|anti|ente|enti|ile|ili|ino|ina|ini|ine)$/.test(w) }
/** il lemma di una forma (plurale → singolare) secondo il lessico */
const cacheL = new Map<string, string>()
export function lemmaDi(w: string): string {
  const hit = cacheL.get(w); if (hit !== undefined) return hit
  const l = lemmaVero(w); if (senses('cavallo').length) { if (cacheL.size > 50000) cacheL.clear(); cacheL.set(w, l) } return l // in memoria solo a lessico caricato
}
function lemmaVero(w: string): string {
  const ss = senses(w); if (!ss.length) return w
  for (const i of ss) { const l = sensoInfo(i)?.lemmi.find(x => x === w || formeDi(w).includes(x)); if (l) return l }
  return w
}
function formeDi(w: string): string[] {
  const out = [w]
  const r: [RegExp, string][] = [[/chi$/, 'co'], [/ghi$/, 'go'], [/che$/, 'ca'], [/ghe$/, 'ga'], [/ci$/, 'co'], [/gi$/, 'go'], [/ie$/, 'ia'], [/i$/, 'o'], [/i$/, 'e'], [/e$/, 'a'], [/i$/, 'a'], [/a$/, 'o'], [/ia$/, 'io'], [/a$/, 'o']]
  for (const [re, rep] of r) if (re.test(w)) out.push(w.replace(re, rep))
  if (w === 'dita') out.push('dito'); if (w === 'ossa') out.push('osso'); if (w === 'uova') out.push('uovo'); if (w === 'braccia') out.push('braccio'); if (w === 'labbra') out.push('labbro'); if (w === 'ali') out.push('ala'); if (w === 'mani') out.push('mano'); if (w === 'orecchie') out.push('orecchio'); if (w === 'ginocchia') out.push('ginocchio')
  return out
}
const plurale = (w: string, l: string) => w !== l && /[ie]$/.test(w) || w === 'dita' || w === 'ossa' || w === 'braccia' || w === 'uova'

// ── la voce di una parola ──
function indici(parola: string): number[] {
  if (!dati) return []
  const w = parola.toLowerCase().trim()
  for (const f of formeDi(w)) { const v = dati.idx[f]; if (v?.length) return v }
  return []
}
/**
 * La voce di una parola, nel senso giusto se ne ha più d'uno (rosa il fiore, non il colore):
 * sceglie quella il cui testo condivide più parole con il significato del lessico e il contesto.
 */
export function voce(parola: string, ctx?: Set<string>): { titolo: string; testo: string; indice: number } | null {
  if (!dati) return null
  const vv = indici(parola); if (!vv.length) return null
  if (vv.length === 1) return { titolo: dati.voci[vv[0]][0], testo: dati.voci[vv[0]][1], indice: vv[0] }
  const bag = new Set<string>(ctx ?? [])
  const s = senso(parola.toLowerCase(), ctx)
  if (s) for (const i of [s.i, ...catenaIperonimi(s.i, 5)]) { const inf = sensoInfo(i); inf?.lemmi.forEach(l => l.split(' ').forEach(x => bag.add(x))); if (inf) bag.add(inf.categoria) }
  const PIANTA = ['pianta', 'piante', 'genere', 'specie', 'botanica'], ANIMALE = ['animale', 'mammifero', 'specie', 'zoologia', 'famiglia']
  const cat = s ? sensoInfo(s.i)?.categoria : ''
  let best = vv[0], bs = -1
  vv.forEach((v, k) => {
    const [t, x] = dati!.voci[v]; const ws = tok(t + ' ' + x.slice(0, 300))
    let sc = ws.reduce((a, w) => a + (bag.has(w) || bag.has(lemmaDi(w)) ? 1 : 0), 0) - k * 0.3
    if (cat === 'pianta' && ws.some(w => PIANTA.includes(w))) sc += 2
    if (cat === 'animale' && ws.some(w => ANIMALE.includes(w))) sc += 2
    if (!t.includes('(')) sc += 0.5
    const dom = t.match(/\(([^)]+)\)$/)?.[1] ?? ''
    if (/^(botanica|zoologia|anatomia|biologia|oggetto|arredamento|strumento|utensile|recipiente|animale|pianta|fiore|frutto|edilizia|architettura|abbigliamento|cucina|alimento|geografia|geologia|chimica|fisica)/.test(dom)) sc += 2
    if (/(araldica|cognome|nome|famiglia|film|album|singolo|gruppo musicale|brano|romanzo|rivista|fumetto|serie|videogioco|personaggio|azienda|nave|squadra|programma|opera|canzone|band|disambigua)/.test(dom)) sc -= 2
    if (sc > bs) { bs = sc; best = v }
  })
  return { titolo: dati.voci[best][0], testo: dati.voci[best][1], indice: best }
}

/** la prima frase, senza parentesi (nomi scientifici, date, pronunce) */
function primaFrase(testo: string): string {
  let t = testo
  for (let k = 0; k < 3; k++) t = t.replace(/\s*\([^()]*\)/g, '')
  const m = t.match(/^(.+?[a-zàèéìòù0-9)\]]{2})\.(\s+[A-ZÀÈÉÌÒÙ]|$)/)
  return (m ? m[1] + '.' : t).trim()
}
function frasi(testo: string): string[] {
  let t = testo; for (let k = 0; k < 3; k++) t = t.replace(/\s*\([^()]*\)/g, '')
  return t.split(/(?<=[a-zàèéìòù0-9]{2})\.\s+(?=[A-ZÀÈÉÌÒÙ])/).map(s => s.trim()).filter(Boolean)
}

export interface Genere { parola: string; lemma: string; synset: number | null; sensoParola: number | null; tipo?: string; modificatori: string[]; frase: string }
export interface Parte { parte: string; quantita: number | 'molti' | null; plurale: boolean; attributi: string[]; /** dove sta: «sul collo», «in cima» */ dove?: string; da?: string; frase: string }
export interface Attributo { tipo: 'colore' | 'materiale' | 'misura' | 'taglia' | 'forma' | 'famiglia'; valore: string; numero?: number; fino?: number; unita?: string; di?: string; da?: string }
export interface Analisi { titolo: string; /** la cosa di cui si parla (non è parte di sé stessa) */ soggetto?: string; definizione: string; genere: Genere | null; parti: Parte[]; attributi: Attributo[]; luoghi: string[]; funzioni: string[]; somiglianze: string[] }

const cache = new Map<number, Analisi>()
/** tutto quello che l'incipit dice, letto con le regole (una volta per voce) */
export function analizza(parola: string, ctx?: Set<string>): Analisi | null {
  const v = voce(parola, ctx); if (!v) return null
  const hit = cache.get(v.indice); if (hit) return hit
  const fs = frasi(v.testo)
  const def = primaFrase(v.testo)
  const a: Analisi = { titolo: v.titolo, soggetto: parola.toLowerCase(), definizione: def, genere: genereDa(def, parola, v.testo), parti: [], attributi: [], luoghi: [], funzioni: [], somiglianze: [] }
  for (const f of fs) leggiFrase(f, a)
  if (cache.size > 5000) cache.clear()
  cache.set(v.indice, a)
  return a
}
/**
 * Legge un testo qualsiasi sulla cosa (una sezione «Descrizione», una definizione del dizionario) con le stesse regole.
 * I titoli tra parentesi quadre («[Testa] …») dicono dove stanno le parti nominate sotto, se non lo dice la frase.
 */
export function leggiTesto(testo: string, soggetto: string, titolo = soggetto): Analisi {
  const a: Analisi = { titolo, soggetto: soggetto.toLowerCase(), definizione: '', genere: null, parti: [], attributi: [], luoghi: [], funzioni: [], somiglianze: [] }
  for (const pezzo of testo.split(/(?=\[[^\]]{2,40}\])/)) {
    const m = pezzo.match(/^\[([^\]]+)\]\s*/); const titoloSez = m?.[1].toLowerCase().trim()
    const prima = a.parti.length
    for (const f of frasi(pezzo.slice(m?.[0].length ?? 0).replace(/\{[^}]*\}\s*/g, ''))) leggiFrase(f, a)
    if (titoloSez && isNome(titoloSez) && categorieNome(lemmaDi(titoloSez)).includes('corpo')) {
      const sez = lemmaDi(titoloSez)
      for (const p of a.parti.slice(prima)) if (!p.dove && p.parte !== sez) p.dove = sez
    }
  }
  return a
}
export function definizione(parola: string, ctx?: Set<string>): string | null { return analizza(parola, ctx)?.definizione ?? null }

// «è un X», «sono una classe di X», «è l'organo …», «indica un X»
const COPULA = new Set(['è', 'sono', 'era', 'erano', 'indica', 'indicano', 'designa', 'denota', 'rappresenta', 'costituisce', 'consiste', 'definisce'])
const CONTENITORI = new Set(['tipo', 'tipi', 'genere', 'generi', 'specie', 'classe', 'famiglia', 'ordine', 'sottordine', 'gruppo', 'insieme', 'sorta', 'varietà', 'forma', 'categoria', 'termine', 'nome', 'parola', 'razza', 'sottospecie', 'complesso', 'serie', 'qualsiasi', 'qualunque', 'parte', 'porzione'])
/** il genere prossimo di una frase definitoria («X è un Y …») */
export function genereDiFrase(frase: string, parola: string, testo = frase): Genere | null { return genereDa(frase, parola, testo) }
function genereDa(frase: string, parola: string, testo: string): Genere | null {
  const t = tok(frase)
  let k = t.findIndex((w, i) => COPULA.has(w) && i > 0)
  if (k < 0) return null
  if (t[k] === 'consiste' && t[k + 1] === 'in') k++
  let j = k + 1, tipo: string | undefined
  while (j < t.length) {
    const w = t[j]
    if (ART.has(w) || w === 'di' || NUM[w] !== undefined || w === 'genericamente' || w === 'qualsiasi' || w === 'qualunque') { j++; continue }
    if (/^(genere|famiglia|ordine|classe|specie|sottospecie)$/.test(w) && /^(della|delle|del|dei|degli|dello|dell')$/.test(t[j + 1] ?? '')) { tipo ??= w; j += 2; continue }
    if (tipo && /^(genere|famiglia|ordine|classe)$/.test(tipo) && /^[a-zàèéìòù]+$/.test(w) && !PREP.has(w) && !ART.has(w)) break
    if (CONTENITORI.has(w) && t[j + 1] === 'di') { const testa = t.slice(j + 2, j + 8).find(x => !ART.has(x) && isNome(x)); if (testa && w !== 'parte' && w !== 'porzione') { tipo = w; j += 2; continue } if (w === 'parte' || w === 'porzione') { tipo = w; break } }
    if (isNome(w) && !((tra(w, TAGLIA) || tra(w, COLORI) || !posDi(w).has('n')) && isNome(t[j + 1] ?? '') && !PREP.has(t[j + 1] ?? ''))) break
    j++; if (j - k > 8) return null
  }
  let testa = t[j]; if (!testa || PREP.has(testa)) return null
  // «il cucciolo del cavallo», «la femmina del cane», «un giovane equino»: il genere è la cosa nominata dopo
  if (/^(cucciolo|cuccioli|piccolo|piccoli|giovane|giovani|femmina|femmine|maschio|maschi|esemplare|esemplari|individuo|individui|varietà|razza|razze|figlio|figli|prole)$/.test(testa)) {
    let k = j + 1; if (/^(del|della|dello|dell'|dei|degli|delle|di)$/.test(t[k] ?? '')) k++; while (ART.has(t[k] ?? '')) k++
    if (t[k] && isNome(t[k]) && !PREP.has(t[k])) { tipo = testa; j = k; testa = t[k] }
  }
  const lemma = lemmaDi(testa)
  const mod: string[] = []
  for (let i = j + 1; i < t.length && mod.length < 4; i++) { const w = t[i]; if (PREP.has(w) || ART.has(w) || /^[.,;:()–-]$/.test(w)) break; if (isAgg(w) && !(/(ente|ante|ato|ata|ati|ate|ito|ita|uto|uta)$/.test(w) && (PREP.has(t[i + 1] ?? '') || ART.has(t[i + 1] ?? '')))) mod.push(w); else break }
  // il synset: tra i significati del genere quello che sta sulla catena degli iperonimi della parola (o il più comune)
  // tra i significati della parola, quello sulla cui catena sta il genere detto dal testo: così si sa anche quale «pianta» è
  let synset: number | null = null, sensoParola: number | null = null
  const tutti = tuttiSensi(parola.toLowerCase()).filter(i => sensoInfo(i)?.pos === 'n')
  for (const i of tutti) {
    const j = catenaIperonimi(i, 12).find(h => { const l = sensoInfo(h)?.lemmi ?? []; return l.includes(lemma) && !l.includes(parola.toLowerCase()) })
    if (j !== undefined) { synset = j; sensoParola = i; break }
  }
  if (synset === null && tutti.length && !senses(lemma).some(i => sensoInfo(i)?.pos === 'n')) {
    // il significato della parola che somiglia di più al testo della voce (le parole della sua catena e la sua categoria)
    const bag = new Set(tok(testo).map(lemmaDi))
    const PAROLE_CAT: Record<string, RegExp> = { pianta: /\b(piant[ae]|botanic|fior[ei]|specie|arbust)/, animale: /\b(animal|specie|mammifer|uccell|pesc[ei]|insett)/, corpo: /\b(anatomi|organ|corpo)/, 'oggetto fatto': /\b(oggetto|strumento|usat|utilizzat|costruit)/ }
    let best = -1, bs = -1
    for (const i of tutti) {
      const inf = sensoInfo(i)!
      let sc = [i, ...catenaIperonimi(i, 6)].flatMap(h => sensoInfo(h)?.lemmi ?? []).filter(l => bag.has(l)).length
      if (PAROLE_CAT[inf.categoria]?.test(testo.toLowerCase())) sc += 2
      if (sc > bs) { bs = sc; best = i }
    }
    if (best >= 0) { sensoParola = best; synset = catenaIperonimi(best, 1)[0] ?? null }
  }
  if (synset === null) { const sg = senses(lemma).filter(i => sensoInfo(i)?.pos === 'n' && !sensoInfo(i)!.lemmi.includes(parola.toLowerCase())).sort((a, b) => (sensoInfo(a)!.lemmi[0] === lemma ? 0 : 1) - (sensoInfo(b)!.lemmi[0] === lemma ? 0 : 1)); synset = sg.find(i => FISICO.has(sensoInfo(i)!.categoria)) ?? sg[0] ?? null }
  return { parola: testa, lemma, synset, sensoParola, tipo, modificatori: mod, frase }
}

// ── le frasi: parti, attributi, luoghi, funzioni, somiglianze ──
const TRIG_PARTI = /^(ha|hanno|aveva|avevano|possiede|possiedono|presenta|presentano|comprende|comprendono|include|includono|porta|portano|mostra|mostrano)$/
const TRIG_DI = /^(dotat|munit|provvist|fornit|ricopert|copert|rivestit|armat)[oaie]$/
const TRIG_DA = /^(format|compost|costituit|caratterizzat)[oaie]$/
function leggiFrase(f: string, a: Analisi) {
  const t = tok(f)
  leggiSoggetti(t, a, f)
  for (let i = 0; i < t.length; i++) {
    const w = t[i]
    if (TRIG_PARTI.test(w)) leggiParti(t, i + 1, a, f)
    else if (TRIG_DI.test(w) && t[i + 1] === 'di') leggiParti(t, i + 2, a, f)
    else if (TRIG_DA.test(w) && /^(da|dal|dallo|dalla|dai|dagli|dalle|dall')$/.test(t[i + 1] ?? '')) leggiParti(t, t[i + 1] === 'da' ? i + 2 : i + 1, a, f, true)
    else if (w === 'presenza' && t[i + 1] === 'di') leggiParti(t, i + 2, a, f)
  }
  // colori e materiali nominati nella frase, con la parola a cui si riferiscono
  for (let i = 0; i < t.length; i++) {
    const w = t[i]
    if (tra(w, COLORI) && !isNome(w) || /^(colore|colorazione|mantello|manto|piumaggio)$/.test(t[i - 1] ?? '') && tra(w, COLORI)) {
      const di = [t[i - 1], t[i - 2]].find(x => x && isNome(x) && !tra(x, COLORI) && !/^(colore|colorazione|tinta)$/.test(x))
      aggiungi(a.attributi, { tipo: 'colore', valore: w, di: di ? lemmaDi(di) : undefined })
    }
    if (MATERIALI.includes(w) && (/^(di|in|materiali|come|da)$/.test(t[i - 1] ?? '') || /^(la|il|lo|l'|le|i|gli)$/.test(t[i - 1] ?? '') && /material|fatt|realizzat|costruit|usat/.test(f)) && /material|fatt|realizzat|costruit|prodott|in legno|in metallo|di legno|di metallo|lavorat/.test(f))
      aggiungi(a.attributi, { tipo: 'materiale', valore: w })
    if (tra(w, FORME) && i > 0 && isNome(t[i - 1]) && !ART.has(t[i - 1])) aggiungi(a.attributi, { tipo: 'forma', valore: w, di: lemmaDi(t[i - 1]) })
    if (/^(taglia|dimensioni|dimensione|statura)$/.test(w)) { const m = [t[i - 1], t[i + 1]].find(x => x && tra(x.split('-').pop()!, TAGLIA)); if (m) aggiungi(a.attributi, { tipo: 'taglia', valore: m }) }
    if (/^famiglia$|^ordine$|^genere$/.test(w) && /^[a-z]+(idae|inae|formes|aceae|ales)$/.test(t[i + 1] ?? '')) aggiungi(a.attributi, { tipo: 'famiglia', valore: `${w} ${t[i + 1]}` })
  }
  // misure: «lungo 13,6 km», «pesa tra 300 e 600 kg», «alto fino a 2 m»
  const num = (s: string) => parseFloat(s.replace(/\.(?=\d{3})/g, '').replace(',', '.'))
  for (let i = 0; i < t.length; i++) {
    if (!/^\d/.test(t[i])) continue
    let j = i + 1, fino: number | undefined
    if (/^(e|a|-|–)$/.test(t[j] ?? '') && /^\d/.test(t[j + 1] ?? '')) { fino = num(t[j + 1]); j += 2 }
    const u = UNITA[t[j] ?? '']; if (!u) continue
    const prima = t.slice(Math.max(0, i - 6), i).reverse()
    const dim = prima.map(x => MISURA.find(([re]) => re.test(x))?.[1]).find(Boolean)
    if (!dim && !['m', 'cm', 'mm', 'kg', 'g', 't'].includes(u)) continue
    aggiungi(a.attributi, { tipo: 'misura', valore: dim ?? 'dimensione', numero: num(t[i]), fino, unita: u })
  }
  // luogo / habitat
  const L = f.match(/\b(?:vive|vivono|diffus[oaie]|present[ei]|si trova(?:no)?|abita(?:no)?|originari[oaie] (?:di|del|della|dell'|dei|delle)|nativ[oaie] (?:di|del|della|dell'|dei|delle)|cresce|crescono|endemic[oaih]e? (?:di|del|della|dell'|dei|delle)|situat[oaie]|collocat[oaie]|si sviluppa(?:no)?|nidifica(?:no)?|popola(?:no)?)\s+((?:in|nel|nella|nei|nelle|negli|nell'|su|sul|sulla|sui|sulle|tra|fra|lungo|presso|sotto|sopra|dentro|all'interno|di|del|della|dell'|dei|delle|negli)?\s*[^,.;]{3,90})/i)
  if (L) aggiungiS(a.luoghi, L[1].trim())
  // funzione
  for (const m of f.matchAll(/\b(?:usat[oaie]|utilizzat[oaie]|impiegat[oaie]|adoperat[oaie]|serv(?:e|ono)|adibit[oaie]|destinat[oaie]|atto|atta|atti|atte|consente|consentono|permette|permettono|ha la funzione|ha il compito)\s+((?:per|a|ad|come|di|da|al|alla|allo|ai|alle)\s+[^,.;]{3,90})/gi)) aggiungiS(a.funzioni, m[1].trim())
  for (const m of f.matchAll(/\b(?:su|in|con|nel|nella|sul|sulla) cui\s+([^,.;]{3,90})/gi)) aggiungiS(a.funzioni, m[0].trim())
  for (const m of f.matchAll(/\bserve a\s+([^,.;]{3,90})|\bper\s+((?:[a-zàèéìòù]+(?:are|ere|ire|arsi|ersi|irsi))\b[^,.;]{0,80})/gi)) aggiungiS(a.funzioni, (m[1] ?? 'per ' + m[2]).trim())
  // somiglianze
  for (const m of f.matchAll(/\b(?:simil[ei]|somigliant[ei]|affin[ei]|analog[oaih]e?|paragonabil[ei]) (?:a|al|alla|allo|ai|alle|agli|all')\s*([^,.;]{3,60})|\b(?:somiglia(?:no)?|ricorda(?:no)?) (?:a |al |alla |allo |ai |alle |agli |all')?([^,.;]{3,60})|\ba forma di\s+([^,.;]{3,40})/gi)) aggiungiS(a.somiglianze, (m[1] ?? m[2] ?? ('a forma di ' + m[3])).trim())
}
function leggiParti(t: string[], i: number, a: Analisi, frase: string, dopoDa = false) {
  let q: number | 'molti' | null = null, preso = 0
  while (i < t.length && preso < 8) {
    const w = t[i]
    if (w === '(' ) { while (i < t.length && t[i] !== ')') i++; i++; continue }
    if (/^[.;:)]$/.test(w)) return
    if (w === ',' || w === 'e' || w === 'ed' || w === 'o' || (dopoDa && /^(da|dal|dallo|dalla|dai|dagli|dalle|dall')$/.test(w))) { q = null; i++; continue }
    if (/^(di|una|un|uno|un')$/.test(w) && preso === 0 && w === 'di') { i++; continue }
    if (NUM[w] !== undefined) { q = NUM[w]; if ((w === 'paio' || w === 'coppia') && t[i + 1] === 'di') i++; i++; continue }
    if (/^\d+$/.test(w)) { q = parseInt(w); i++; continue }
    if (MOLTI.has(w)) { q = 'molti'; i++; continue }
    if (ART.has(w)) { i++; continue }
    // aggettivi prima del nome
    const pre: string[] = []
    while (i < t.length && !isNome(t[i]) && isAgg(t[i]) && pre.length < 3) pre.push(t[i++])
    const n = t[i]
    if (!n || !isNome(n) || PREP.has(n)) {
      // «formata da un piano … chiamato seduta …, e da uno schienale»: si salta alla prossima «e da»
      if (!dopoDa) return
      let k = i + 1; while (k < t.length && k < i + 30 && !(t[k] === 'da' && /^(e|ed|,)$/.test(t[k - 1])) && !/^[.;]$/.test(t[k])) k++
      if (t[k] !== 'da') return
      i = k + 1; q = null; continue
    }
    const lemma = lemmaDi(n)
    if (!categorieNome(lemma).some(c => FISICO.has(c))) return
    const post: string[] = []; i++
    while (i < t.length && post.length < 3 && !PREP.has(t[i]) && !ART.has(t[i]) && isAgg(t[i]) && !(isNome(t[i]) && !isAgg(t[i]))) post.push(t[i++])
    if (t[i] === 'di' && t[i + 1] && !ART.has(t[i + 1]) && isNome(t[i + 1]) && !NUM[t[i + 1]]) { post.push('di ' + t[i + 1]); i += 2 }
    // «con pigostilo», «ricoperti di piumaggio»: complemento della parte, si salta
    if (t[i] === 'con' || /^(ricopert|copert|rivestit)[oaie]$/.test(t[i] ?? '')) { i += 2 }
    const [dove, i2] = luogoParte(t, i); i = i2
    const pl = plurale(n, lemma)
    if (!a.parti.some(p => p.parte === lemma) && lemma !== a.soggetto) a.parti.push({ parte: lemma, quantita: q, plurale: pl, attributi: [...pre, ...post], dove, frase })
    for (const x of [...pre, ...post]) { if (tra(x, COLORI)) aggiungi(a.attributi, { tipo: 'colore', valore: x, di: lemma }); else if (tra(x, FORME)) aggiungi(a.attributi, { tipo: 'forma', valore: x, di: lemma }); else if (tra(x, TAGLIA)) aggiungi(a.attributi, { tipo: 'taglia', valore: x, di: lemma }) }
    q = null; preso++
  }
}
const LUOGO_P = /^(sul|sulla|sullo|sui|sulle|sugli|sull'|nel|nella|nello|nei|nelle|negli|nell'|al|alla|allo|ai|alle|agli|all'|lungo|intorno|attorno|sopra|sotto|dietro|davanti|dentro|presso|tra|fra|verso|alla)$/
const POSTI = /^(cima|base|lati|lato|estremità|punta|apice|sommità|centro|fondo|bordo|bordi|margine|margini|parte|retro|fronte|dorso|ventre|sommità|interno|esterno)$/
/** «sul collo», «ai lati della testa», «in cima», «alla base»: dove sta una parte */
function luogoParte(t: string[], i: number): [string | undefined, number] {
  let w = t[i]
  if (w === 'in' && POSTI.test(t[i + 1] ?? '')) { let d = 'in ' + t[i + 1], k = i + 2; if (/^(al|alla|allo|ai|alle|agli|all'|del|della|dello|dei|degli|delle|dell')$/.test(t[k] ?? '') && isNome(t[k + 1] ?? '')) { d += ' ' + t[k] + ' ' + t[k + 1]; k += 2 } return [d, k] }
  if (!w || !LUOGO_P.test(w)) return [undefined, i]
  let k = i + 1; if (ART.has(t[k] ?? '')) k++
  const n = t[k]; if (!n || n.length < 3 || ART.has(n) || PREP.has(n) || !isNome(n)) return [undefined, i]
  const l = lemmaDi(n); if (!POSTI.test(n) && !categorieNome(l).some(c => c === 'corpo' || c === 'oggetto fatto' || c === 'pianta' || c === 'forma')) return [undefined, i]
  let d = t.slice(i, k + 1).join(' ').replace("' ", "'"); k++
  if (/^(del|della|dello|dei|degli|delle|dell')$/.test(t[k] ?? '') && isNome(t[k + 1] ?? '')) { d += ' ' + t[k] + ' ' + t[k + 1]; k += 2 }
  return [d.replace(/' /g, "'"), k]
}
/** «le orecchie sono dritte», «la coda è lunga e folta»: una parte come soggetto, con i suoi aggettivi */
function leggiSoggetti(t: string[], a: Analisi, frase: string) {
  for (let i = 0; i < t.length - 3; i++) {
    if (i > 0 && !/^[,;.:]$/.test(t[i - 1]) && !(i === 1 && /^(in|negli|nei)$/.test(t[0]))) continue
    if (!ART.has(t[i])) continue
    const n = t[i + 1]; if (!n || !isNome(n)) continue
    const l = lemmaDi(n); if (l === a.soggetto || GEN_P.has(l) || !categorieNome(l).some(c => FISICO.has(c))) continue
    let k = i + 2; const pre: string[] = []
    while (k < t.length && isAgg(t[k]) && !/^(è|sono)$/.test(t[k]) && pre.length < 2) pre.push(t[k++])
    if (!/^(è|sono|appare|appaiono|risulta|risultano)$/.test(t[k] ?? '')) continue
    k++; if (/^(molto|piuttosto|abbastanza|più|meno|generalmente|solitamente|spesso|relativamente|leggermente|assai|ben)$/.test(t[k] ?? '')) k++
    const att: string[] = []
    while (k < t.length && att.length < 4) { const w = t[k]; if (w === 'e' || w === ',') { k++; continue } if (isAgg(w) && !isNome(w) || tra(w, COLORI) || tra(w, FORME) || tra(w, TAGLIA)) { att.push(w); k++ } else break }
    if (!att.length) continue
    const [dove] = luogoParte(t, k)
    const p = a.parti.find(x => x.parte === l)
    if (p) { for (const x of att) if (!p.attributi.includes(x)) p.attributi.push(x); p.dove ??= dove }
    else a.parti.push({ parte: l, quantita: null, plurale: plurale(n, l), attributi: [...pre, ...att], dove, frase })
    for (const x of att) { if (tra(x, COLORI)) aggiungi(a.attributi, { tipo: 'colore', valore: x, di: l }); else if (tra(x, FORME)) aggiungi(a.attributi, { tipo: 'forma', valore: x, di: l }); else if (tra(x, TAGLIA)) aggiungi(a.attributi, { tipo: 'taglia', valore: x, di: l }) }
  }
}
const GEN_P = new Set(['specie', 'genere', 'famiglia', 'nome', 'termine', 'esemplare', 'esemplari', 'individuo', 'maschio', 'femmina', 'adulto', 'giovane', 'popolazione', 'parte', 'tipo', 'forma', 'colore', 'colorazione'])
function aggiungi(xs: Attributo[], x: Attributo) { if (!xs.some(y => y.tipo === x.tipo && y.valore === x.valore && y.di === x.di)) xs.push(x) }
function aggiungiS(xs: string[], s: string) { if (xs.length < 6 && !xs.includes(s)) xs.push(s) }

// ── API comode ──
export function genere(parola: string, ctx?: Set<string>): Genere | null { return analizza(parola, ctx)?.genere ?? null }
export function parti(parola: string, ctx?: Set<string>): Parte[] { return analizza(parola, ctx)?.parti ?? [] }
export function attributi(parola: string, ctx?: Set<string>): Attributo[] { return analizza(parola, ctx)?.attributi ?? [] }
export function luoghi(parola: string, ctx?: Set<string>): string[] { return analizza(parola, ctx)?.luoghi ?? [] }
export function funzioni(parola: string, ctx?: Set<string>): string[] { return analizza(parola, ctx)?.funzioni ?? [] }
export function somiglianze(parola: string, ctx?: Set<string>): string[] { return analizza(parola, ctx)?.somiglianze ?? [] }

/** ogni parola dell'incipit che ha una sua voce: la rete navigabile (prima i collegamenti di Wikipedia, poi le parole del lessico) */
export function rimandi(parola: string, ctx?: Set<string>): { parola: string; voce: string }[] {
  const v = voce(parola, ctx); if (!v || !dati) return []
  const out: { parola: string; voce: string }[] = [], visti = new Set<string>([v.titolo])
  const l = dati.voci[v.indice][2] ?? []
  for (let k = 0; k + 1 < l.length; k += 2) { const tt = dati.voci[l[k + 1] as number]?.[0]; if (tt && !visti.has(tt)) { visti.add(tt); out.push({ parola: String(l[k]), voce: tt }) } }
  for (const w of tok(v.testo)) {
    if (w.length < 4 || PREP.has(w) || ART.has(w)) continue
    const ii = indici(w); if (!ii.length) continue
    const tt = dati.voci[ii[0]][0]; if (visti.has(tt)) continue
    visti.add(tt); out.push({ parola: w, voce: tt })
  }
  return out
}

const GENERICI = new Set(['struttura', 'insieme', 'interno', 'prodotto', 'parte', 'elemento', 'tipo', 'forma', 'numero', 'serie', 'gruppo', 'specie', 'presenza', 'caratteristica', 'oggetto', 'cosa', 'materiale', 'sostanza', 'corpo', 'organismo', 'unità', 'entità', 'genere', 'classe', 'ordine', 'famiglia', 'termine', 'nome', 'insieme', 'sistema', 'complesso', 'varietà', 'esemplare', 'individuo'])
/** la catena dei significati sopra la parola: prima il genere detto dall'enciclopedia, poi gli iperonimi del lessico da lì */
function catenaSensi(parola: string, max: number): number[] {
  const g = genere(parola)
  if (g?.synset != null) return [g.synset, ...catenaIperonimi(g.synset, max - 1)]
  const s = senso(parola.toLowerCase()); return s ? catenaIperonimi(s.i, max) : []
}
/** la catena dei generi, dalla più vicina alla più lontana: cavallo → mammifero → vertebrato → … */
export function catenaGeneri(parola: string, max = 8): string[] {
  return [...new Set(catenaSensi(parola, max).map(i => sensoInfo(i)?.lemmi[0] ?? '').filter(l => l && !l.startsWith('(') && l !== parola))]
}
/** i generi da cui ereditare: solo quelli concreti (animale, pianta, oggetto…), letti nel senso giusto */
function antenati(parola: string, max: number): { lemma: string; ctx: Set<string> }[] {
  const ch = catenaSensi(parola, max)
  const ctx = new Set(ch.flatMap(i => sensoInfo(i)?.lemmi ?? []).flatMap(l => l.split(' ')))
  return ch.map(i => sensoInfo(i)!).filter(x => x && FISICO.has(x.categoria) && !GENERICI.has(x.lemmi[0]) && !x.lemmi[0].startsWith('(')).map(x => ({ lemma: x.lemmi[0], ctx }))
}
const parteBuona = (p: Parte, esclusi: Set<string>) => !GENERICI.has(p.parte) && !esclusi.has(p.parte)
/** parti con quantità, anche quelle ereditate risalendo i generi (segnate con «da») */
export function partiEreditate(parola: string, max = 6): Parte[] {
  const esc = new Set([parola, ...catenaGeneri(parola, 12), genere(parola)?.lemma ?? ''])
  const out = parti(parola).filter(p => parteBuona(p, esc))
  for (const g of antenati(parola, max)) for (const p of parti(g.lemma, g.ctx)) if (parteBuona(p, esc) && !out.some(x => x.parte === p.parte)) out.push({ ...p, da: g.lemma })
  return out
}
export function attributiEreditati(parola: string, max = 6): Attributo[] {
  const out = attributi(parola).slice()
  for (const g of antenati(parola, max)) for (const x of attributi(g.lemma, g.ctx)) if (x.tipo !== 'misura' && x.tipo !== 'famiglia' && !out.some(y => y.tipo === x.tipo && y.valore === x.valore)) out.push({ ...x, da: g.lemma })
  return out
}

/** in una riga: «cavallo: mammifero perissodattilo; ha …; colore …; vive …» */
export function riassunto(parola: string): string | null {
  const a = analizza(parola); if (!a) return null
  const bits: string[] = []
  if (a.genere) bits.push(`è un ${a.genere.tipo ? a.genere.tipo + ' di ' : ''}${[a.genere.lemma, ...a.genere.modificatori].join(' ')}`)
  const ps = partiEreditate(parola).slice(0, 8).map(p => `${p.quantita ? p.quantita + ' ' : ''}${p.parte}${p.attributi.length ? ' ' + p.attributi.join(' ') : ''}${p.da ? ` (da ${p.da})` : ''}`)
  if (ps.length) bits.push(`ha ${ps.join(', ')}`)
  const at = a.attributi.slice(0, 6).map(x => x.tipo === 'misura' ? `${x.valore} ${x.numero}${x.fino ? '–' + x.fino : ''} ${x.unita}` : `${x.tipo} ${x.valore}${x.di ? ' (' + x.di + ')' : ''}`)
  if (at.length) bits.push(at.join(', '))
  if (a.luoghi.length) bits.push(`sta ${a.luoghi[0]}`)
  if (a.funzioni.length) bits.push(`serve ${a.funzioni[0]}`)
  return `${parola}: ${bits.join('; ')}`
}
