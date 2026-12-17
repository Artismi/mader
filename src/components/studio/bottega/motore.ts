/**
 * La bottega per chi usa il software: gli strumenti con cui l'Artista Osservatore fa le sue tavole
 * (generatori, pattern, materie, luci, trasformazioni) messi in mano all'utente.
 *
 * Una creazione è una catena di passi: ogni passo è uno strumento, i suoi parametri e il seme del suo
 * caso. La catena si rifà da capo a ogni modifica, quindi cambiare un passo, rilanciarne il seme o
 * toglierlo non distrugge niente. Una catena salvata è una ricetta: rigenerata con semi nuovi dà
 * varianti sempre diverse dello stesso progetto (un modello procedurale).
 */
import { TOOLS, applica, toolById, type Params, type Tool, type ToolCtx } from '@/lib/studio-agent/hands/tools'
import { flatten, newCanvas, type Sheet } from '@/lib/studio-agent/hands/sheet'
import { rng } from '@/lib/studio-agent/core/rng'
import type { Intention, Mood, ShaderSource } from '@/lib/studio-agent/core/types'
import { TONES, type Tone } from '@/components/studio/genera/recipes'
import { conGusto } from '@/lib/studio-agent/mind/mani'

export { TONES, type Tone }

// ─── formati ────────────────────────────────────────────────────────────────
export const FORMATI = [
  { id: '4:5', label: 'Post 4:5', W: 1080, H: 1350 },
  { id: '1:1', label: 'Quadrato', W: 1080, H: 1080 },
  { id: '9:16', label: 'Storia 9:16', W: 1080, H: 1920 },
  { id: '16:9', label: 'Slide 16:9', W: 1920, H: 1080 },
  { id: 'A4', label: 'Poster A4', W: 1240, H: 1754 },
  { id: 'banner', label: 'Banner', W: 1500, H: 500 },
] as const
export type FormatoId = typeof FORMATI[number]['id']
export const formato = (id: string) => FORMATI.find(f => f.id === id) ?? FORMATI[0]

// ─── il catalogo, raccontato a chi usa il software ──────────────────────────
export const NATURE: Record<Tool['nature'], { label: string; hint: string }> = {
  segno: { label: 'Segni e generatori', hint: 'ricette, pennelli, alberi, flussi, cerchi di Fourier' },
  struttura: { label: 'Strutture', hint: 'geometrie, cristalli, atomi, grafici, ombre' },
  ripetizione: { label: 'Pattern e ripetizioni', hint: 'pattern, ornati, caleidoscopi, universi infiniti' },
  materia: { label: 'Materie e filtri', hint: 'grana, effetti, retini, muffe, rocce, texture' },
  luce: { label: 'Luci e fondi', hint: 'look, fondi, luce di scena, cosmo' },
  trasformazione: { label: 'Trasformazioni', hint: 'deformare, sciami, dither, vetro, acqua' },
  vuoto: { label: 'Tagli e vuoti', hint: 'togliere e tagliare' },
  parola: { label: 'Parole', hint: 'testo e parole come immagine' },
}
const ORDINE_NATURE: Tool['nature'][] = ['segno', 'ripetizione', 'struttura', 'materia', 'luce', 'trasformazione', 'vuoto', 'parola']

/** nomi più chiari per chi non ha vissuto in città */
const NOMI: Record<string, string> = {
  semina: 'Ricetta a sorpresa', materia: 'Effetto', luce: 'Look fotografico', scrivi: 'Testo', shader: 'Shader (GLSL)',
  schiaccia: 'Unisci i livelli', ricetta: 'Ricetta della città', codice: 'Codice vivo', fotocosmo: 'Fotografia del cosmo',
  atomi: 'Atomi', cosmo: 'Cosmo', roccia: 'Roccia', ondine: 'Righe d\'onda', epicicli: 'Cerchi di Fourier', stiro: 'Pixel stretch',
}
/** quando uno strumento non si può usare: cosa serve, detto in chiaro (il clic sul pulsante lo mostra) */
const SERVE: Record<string, string> = {
  ripeti: 'Prima metti sul foglio un disegno da ripetere (non solo un pattern o la grana): per esempio «Forma geometrica», «Atomi» o «Cosmo».',
  ornato: 'Prima metti sul foglio un disegno piccolo da ripetere: per esempio «Forma geometrica».',
  tasselli: 'Servono almeno due disegni sul foglio (lo sfondo non conta): per esempio «Pattern» e poi «Forma geometrica».',
  grafico: 'Servono dei numeri. Nelle «Parole» scrivi almeno cinque righe con un nome e un numero, per esempio «Gennaio 12».',
  ombra: 'Serve una sagoma piena che non copra tutto il foglio: per esempio «Parola come immagine» (scrivi prima una parola nelle «Parole»).',
  luce3d: 'Serve un disegno più piccolo del foglio, per esempio «Forma geometrica» o «Atomi» (e una sola luce per foglio).',
  schiaccia: 'Servono almeno cinque disegni da unire (lo sfondo non conta).',
  acqua: 'Servono almeno due disegni sul foglio (lo sfondo non conta): per esempio «Pattern» e poi «Forma geometrica».',
  particelle: 'Serve un disegno più piccolo del foglio (non un testo): per esempio «Forma geometrica» o «Atomi».',
  sciame: 'Serve un disegno più piccolo del foglio (non un testo): per esempio «Forma geometrica» o «Atomi».',
  tratteggio: 'Servono almeno due disegni che non siano testo (lo sfondo non conta): per esempio «Pattern» e «Roccia».',
  togli: 'Servono almeno due disegni sul foglio, oltre al motivo di base.',
  scrivi: 'Scrivi almeno una parola nelle «Parole», qui sopra.',
  parola: 'Scrivi almeno una parola nelle «Parole», qui sopra.',
  shader: 'Serve uno shader: scrivilo o incollalo in «I tuoi shader», in fondo.',
}
export const cosaServe = (id: string) => SERVE[id] ?? 'Prima aggiungi un passo che disegni qualcosa sul foglio: per esempio «Pattern» o «Fondo».'

/** strumenti che hanno senso solo dentro la città (memorie, collezioni, codice di un abitante) */
const SOLO_CITTA = new Set(['ricetta', 'codice', 'fotocosmo'])

export interface VoceCatalogo { id: string; label: string; nature: Tool['nature'] }
export function catalogo(): { nature: Tool['nature']; label: string; hint: string; voci: VoceCatalogo[] }[] {
  const visti = new Set<string>()
  const voci = TOOLS.filter(t => !SOLO_CITTA.has(t.id) && !visti.has(t.id) && visti.add(t.id))
    .map(t => ({ id: t.id, label: NOMI[t.id] ?? t.label.replace(/:.*$/, ''), nature: t.nature }))
  return ORDINE_NATURE.map(n => ({ nature: n, ...NATURE[n], voci: voci.filter(v => v.nature === n) })).filter(g => g.voci.length)
}
export const nomeStrumento = (id: string) => NOMI[id] ?? toolById(id)?.label.replace(/:.*$/, '') ?? id

// ─── shader: quelli scritti dall'utente e alcuni di serie ───────────────────
const SHADER_DI_SERIE: ShaderSource[] = [
  { id: 'serie-onde', url: 'studio:onde', license: 'Creative OS', uses: 0, gain: 0, code: `void mainImage(out vec4 o, in vec2 f){ vec2 u=f/iResolution.xy; float t=iTime*.2+u_seed*10.; float v=sin(u.x*12.+t)+sin(u.y*9.-t*1.3)+sin((u.x+u.y)*7.+t*.7); vec3 c=.5+.5*cos(v+vec3(0.,2.,4.)); o=vec4(c,1.); }` },
  { id: 'serie-celle', url: 'studio:celle', license: 'Creative OS', uses: 0, gain: 0, code: `vec2 h(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p+u_seed)*43758.5453);} void mainImage(out vec4 o, in vec2 f){ vec2 u=f/iResolution.y*6.; vec2 i=floor(u),g=fract(u); float d=9.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 b=vec2(x,y); vec2 r=b+h(i+b)-g; d=min(d,dot(r,r));} float v=sqrt(d); o=vec4(vec3(v*v*1.4, v*.8, .3+v*.5),1.); }` },
  { id: 'serie-anelli', url: 'studio:anelli', license: 'Creative OS', uses: 0, gain: 0, code: `void mainImage(out vec4 o, in vec2 f){ vec2 u=(f-.5*iResolution.xy)/iResolution.y; float r=length(u), a=atan(u.y,u.x); float v=sin(r*40.-iTime+sin(a*6.+u_seed*6.)*2.); o=vec4(vec3(smoothstep(-.2,.2,v)),1.); }` },
]
const SHADER_KEY = 'cos-studio:shader'
export function shaderUtente(): ShaderSource[] {
  try { return JSON.parse(localStorage.getItem(SHADER_KEY) || '[]') } catch { return [] }
}
export function salvaShader(nome: string, code: string) {
  const xs = shaderUtente().filter(s => s.url !== `utente:${nome}`)
  xs.push({ id: `utente-${Date.now().toString(36)}`, url: `utente:${nome}`, license: 'tuo', uses: 0, gain: 0, code })
  localStorage.setItem(SHADER_KEY, JSON.stringify(xs.slice(-30)))
}

// ─── il contesto di un gesto ────────────────────────────────────────────────
export interface Impostazioni {
  formato: string
  tono: string
  /** parole che gli strumenti di testo scrivono (una per riga: ogni gesto ne sceglie una) */
  parole: string
  /** il gusto di chi usa il software (0..1 per tratto), o null per lasciar fare al caso */
  gusto: Record<string, number> | null
  /** colori propri (sostituiscono la tavolozza del tono) */
  colori?: string[]
  qualita: number
  /** una misura propria al posto di quella del formato (le anteprime piccole dei generatori) */
  misura?: { W: number; H: number }
}
export const IMPOSTAZIONI_BASE: Impostazioni = { formato: '4:5', tono: 'carta', parole: 'Creative OS', gusto: null, qualita: 0.5 }

export const tonoDi = (id: string): Tone => TONES.find(t => t.id === id) ?? TONES[0]

function ctxDi(imp: Impostazioni, seme: number): ToolCtx {
  const r = rng(seme), tone = tonoDi(imp.tono)
  const parole = imp.parole.split('\n').map(s => s.trim()).filter(Boolean)
  const intention: Intention = { word: parole[0] ?? '', register: parole.length ? 'poetico' : 'silenzio', targets: imp.gusto ?? {}, tools: [], why: 'scelta di chi usa il software' }
  const mood: Mood = 'curioso'
  return {
    r, tone, intention, mood,
    say: () => parole.length ? parole[Math.floor(r() * parole.length)] : '',
    shaders: [...SHADER_DI_SERIE, ...shaderUtente()],
    quality: imp.qualita,
    noText: !parole.length,
    tipoOk: !!parole.length,
    // le righe che finiscono con un numero («Gennaio 12», «vendite: 40») sono dati per il grafico
    dati: parole.map(l => l.match(/^(.*?)[\s:=]+(-?\d+(?:[.,]\d+)?)\s*%?$/)).filter((m): m is RegExpMatchArray => !!m && !!m[1].trim())
      .map(m => ({ label: m[1].trim(), v: parseFloat(m[2].replace(',', '.')) })),
    colori: imp.colori?.length ? imp.colori : [tone.bg, tone.ink, tone.acc],
    liberta: 0.3,
  }
}

// ─── la catena ──────────────────────────────────────────────────────────────
export interface Passo {
  tool: string
  seme: number
  p: Params
  /** gli id dei livelli che c'erano quando il passo è stato proposto: i parametri che li nominano si rimappano */
  prima?: string[]
  /** regolazioni fisse: restano queste a ogni variante (il resto lo propone lo strumento) */
  forza?: Params
  /** il caso di questo passo scelto a mano (le varianti lo tengono; gli altri passi restano quelli del seme generale) */
  semeFisso?: number
}
export interface Catena { passi: Passo[] }

export const nuovoSeme = () => Math.floor(Math.random() * 1e9)

export function foglioVuoto(imp: Impostazioni): Sheet {
  const f = imp.misura ?? formato(imp.formato), t = tonoDi(imp.tono)
  return { W: f.W, H: f.H, bg: imp.colori?.[0] ?? t.bg, layers: [] }
}

/** gli strumenti che si possono usare adesso su questo foglio */
export function disponibili(s: Sheet, imp: Impostazioni): Set<string> {
  const c = ctxDi(imp, 1), ok = new Set<string>()
  for (const t of TOOLS) { try { if (!SOLO_CITTA.has(t.id) && t.available(s, c)) ok.add(t.id) } catch { /* strumento che non sa dirlo */ } }
  return ok
}

/** propone i parametri di uno strumento sul foglio dato (con il gusto dell'utente, se c'è) */
export function proponi(tool: string, s: Sheet, imp: Impostazioni, seme = nuovoSeme()): Passo | null {
  const t = toolById(tool); if (!t) return null
  try {
    const p = conGusto(imp.gusto, () => t.propose(s, ctxDi(imp, seme)))
    return { tool, seme, p: JSON.parse(JSON.stringify(p ?? {}, (_k, v) => (v instanceof HTMLCanvasElement ? undefined : v))), prima: s.layers.map(l => l.id) }
  } catch (e) { console.warn('[bottega] proposta', tool, e); return null }
}

/** rimappa nei parametri gli id dei livelli di quando il passo è nato con quelli del foglio di adesso */
function rimappa(p: Params, prima: string[] | undefined, s: Sheet): Params {
  if (!prima?.length) return p
  const mappa = new Map(prima.map((id, i) => [id, s.layers[i]?.id ?? id]))
  const giro = (v: unknown): unknown => typeof v === 'string' ? (mappa.get(v) ?? v) : Array.isArray(v) ? v.map(giro) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, giro(x)])) : v
  return giro(p) as Params
}

/** applica un passo a un foglio */
export async function eseguiPasso(s: Sheet, passo: Passo, imp: Impostazioni): Promise<Sheet> {
  const t = toolById(passo.tool); if (!t) return s
  try { return await applica(t, s, rimappa(passo.p, passo.prima, s), ctxDi(imp, passo.seme ^ 0x5bd1e995)) }
  catch (e) { console.warn('[bottega] passo', passo.tool, e); return s }
}

/** rifà la catena; da: il foglio dopo ogni passo (fogli[0] è il foglio vuoto). Si può ripartire da un passo già fatto */
export async function esegui(c: Catena, imp: Impostazioni, o: { fogli?: Sheet[]; da?: number; stop?: () => boolean; passoFatto?: (i: number, s: Sheet) => void } = {}): Promise<Sheet[]> {
  const da = Math.max(0, Math.min(o.da ?? 0, (o.fogli?.length ?? 1) - 1, c.passi.length))
  const fogli = o.fogli && da > 0 ? o.fogli.slice(0, da + 1) : [foglioVuoto(imp)]
  for (let i = da; i < c.passi.length; i++) {
    if (o.stop?.()) break
    await new Promise(r => setTimeout(r, 0))
    const s = await eseguiPasso(fogli[i], c.passi[i], imp)
    fogli.push(s)
    o.passoFatto?.(i, s)
  }
  return fogli
}

/** varianti: ogni passo riceve un seme nuovo e ripropone i suoi parametri (stessa ricetta, altra opera) */
export async function variante(c: Catena, imp: Impostazioni, seme = nuovoSeme()): Promise<{ catena: Catena; fogli: Sheet[] }> {
  const r = rng(seme)
  let s = foglioVuoto(imp)
  const passi: Passo[] = [], fogli = [s]
  for (const p0 of c.passi) {
    await new Promise(res => setTimeout(res, 0))
    const fisso = (p0 as Passo & { fisso?: boolean }).fisso
    // il seme del passo si estrae sempre, così fissarne uno non cambia gli altri
    const semeDelPasso = Math.floor(r() * 1e9)
    const p0p = fisso ? { ...p0, prima: s.layers.map(l => l.id) } : proponi(p0.tool, s, imp, p0.semeFisso ?? semeDelPasso) ?? p0
    const p1 = p0.semeFisso !== undefined ? { ...p0p, semeFisso: p0.semeFisso } : p0p
    const p = p0.forza ? { ...p1, forza: p0.forza, p: { ...p1.p, ...p0.forza } } : p1
    passi.push(p)
    s = await eseguiPasso(s, p, imp)
    fogli.push(s)
  }
  return { catena: { passi }, fogli }
}

/** l'immagine finita di un foglio, nella misura data (1 = misura del formato) */
export function immagine(s: Sheet, scala = 1, trasparente = false): HTMLCanvasElement {
  if (!trasparente) return flatten(s, scala)
  const c = newCanvas(s.W * scala, s.H * scala), g = c.getContext('2d')!
  g.drawImage(flatten({ ...s, bg: 'transparent' }, scala), 0, 0)
  return c
}

// ─── le ricette dell'utente ─────────────────────────────────────────────────
export interface RicettaMia { id: string; nome: string; creata: string; imp: Impostazioni; catena: Catena; anteprima?: string }
const RICETTE_KEY = 'cos-studio:ricette'
export function ricetteMie(): RicettaMia[] {
  try { return JSON.parse(localStorage.getItem(RICETTE_KEY) || '[]') } catch { return [] }
}
export function salvaRicetta(r: Omit<RicettaMia, 'id' | 'creata'> & { id?: string }): RicettaMia {
  const tutte = ricetteMie()
  const nuova: RicettaMia = { ...r, id: r.id ?? `r${Date.now().toString(36)}`, creata: new Date().toISOString() }
  const xs = [nuova, ...tutte.filter(x => x.id !== nuova.id)].slice(0, 60)
  try { localStorage.setItem(RICETTE_KEY, JSON.stringify(xs)) }
  catch { localStorage.setItem(RICETTE_KEY, JSON.stringify(xs.map(x => ({ ...x, anteprima: undefined })))) }
  return nuova
}
export function togliRicetta(id: string) { localStorage.setItem(RICETTE_KEY, JSON.stringify(ricetteMie().filter(x => x.id !== id))) }
export function esportaRicetta(r: RicettaMia): Blob { return new Blob([JSON.stringify({ tipo: 'creative-os-ricetta', versione: 1, ...r, anteprima: undefined }, null, 2)], { type: 'application/json' }) }
export async function importaRicetta(f: File): Promise<RicettaMia | null> {
  try {
    const d = JSON.parse(await f.text())
    if (d?.tipo !== 'creative-os-ricetta' || !Array.isArray(d.catena?.passi)) return null
    return salvaRicetta({ nome: String(d.nome || f.name), imp: { ...IMPOSTAZIONI_BASE, ...d.imp }, catena: { passi: d.catena.passi.filter((p: Passo) => toolById(p.tool)) } })
  } catch { return null }
}
