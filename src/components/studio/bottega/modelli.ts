/**
 * Modelli procedurali: un modello non è una grafica fissa ma una regola. Sceglie stile, impaginazione,
 * formato e (se serve) un'arte generata dalla bottega; a ogni «Crea» il motore di composizione dello
 * Studio impagina tavole nuove con palette, ornamenti, fondi e decorazioni tirati a sorte entro le
 * scelte dello stile. Il contenuto è quello dell'utente; i testi restano modificabili sul foglio.
 */
import { STYLES, LAYOUTS, DECOR_IDS, FORMATS as COMPOSE_FORMATS, type ComposeBoard, type ComposeContent, type DecorId } from '@/lib/design/compose-spec'
import { rng, pick, shuffle, chance } from '@/lib/studio-agent/core/rng'
import { variante, immagine, ricetteMie, IMPOSTAZIONI_BASE, TONES, type Catena, type Impostazioni } from './motore'

export { STYLES, LAYOUTS, COMPOSE_FORMATS }

/** arti generative pronte (catene della bottega rigenerate a ogni variante) */
export const ARTI: Record<string, { label: string; catena: Catena }> = {
  nessuna: { label: 'Nessuna', catena: { passi: [] } },
  cosmo: { label: 'Cosmo', catena: { passi: [{ tool: 'cosmo', seme: 0, p: {} }, { tool: 'grana', seme: 0, p: {} }] } },
  cristallo: { label: 'Cristallo', catena: { passi: [{ tool: 'fondo', seme: 0, p: {} }, { tool: 'cristallo', seme: 0, p: {} }] } },
  camera: { label: 'Camera a bolle', catena: { passi: [{ tool: 'fondo', seme: 0, p: {} }, { tool: 'camera', seme: 0, p: {} }] } },
  universo: { label: 'Pattern infinito', catena: { passi: [{ tool: 'universo', seme: 0, p: {} }] } },
  caleido: { label: 'Caleidoscopio', catena: { passi: [{ tool: 'semina', seme: 0, p: {} }, { tool: 'flusso', seme: 0, p: {} }, { tool: 'caleido', seme: 0, p: {} }] } },
  albero: { label: 'Albero', catena: { passi: [{ tool: 'fondo', seme: 0, p: {} }, { tool: 'albero', seme: 0, p: {} }, { tool: 'grana', seme: 0, p: {} }] } },
  muffa: { label: 'Muffa', catena: { passi: [{ tool: 'fondo', seme: 0, p: {} }, { tool: 'muffa', seme: 0, p: {} }] } },
  roccia: { label: 'Roccia', catena: { passi: [{ tool: 'roccia', seme: 0, p: {} }] } },
  atomi: { label: 'Atomi', catena: { passi: [{ tool: 'fondo', seme: 0, p: {} }, { tool: 'atomi', seme: 0, p: {} }] } },
  flusso: { label: 'Campo di flusso', catena: { passi: [{ tool: 'fondo', seme: 0, p: {} }, { tool: 'flusso', seme: 0, p: {} }, { tool: 'retino', seme: 0, p: {} }] } },
  epicicli: { label: 'Cerchi di Fourier', catena: { passi: [{ tool: 'fondo', seme: 0, p: {} }, { tool: 'epicicli', seme: 0, p: {} }] } },
  ricetta: { label: 'Ricetta del laboratorio', catena: { passi: [{ tool: 'semina', seme: 0, p: {} }, { tool: 'luce', seme: 0, p: {} }] } },
}

export interface Modello {
  id: string
  label: string
  uso: string
  style: string
  layout: string
  format: string
  arte?: keyof typeof ARTI | string
  density?: ComposeBoard['density']
  /** contenuto d'esempio, finché l'utente non scrive il suo */
  esempio: ComposeContent
}

export const MODELLI: Modello[] = [
  { id: 'annuncio', label: 'Annuncio svizzero', uso: 'post, lanci, comunicazioni', style: 'svizzero', layout: 'eroe', format: 'verticale',
    esempio: { eyebrow: 'Nuovo', title: 'Il lavoro si vede', subtitle: 'Una mostra di progetti in tre giorni', cta: 'Dal 12 marzo', brand: 'Studio' } },
  { id: 'poster-gigante', label: 'Manifesto gigante', uso: 'poster, slogan di 1–4 parole', style: 'poster', layout: 'gigante', format: 'poster',
    esempio: { title: 'Fare rumore', subtitle: 'Festival di arti sonore', meta: ['12—14.06', 'Milano'], brand: 'Rumore' } },
  { id: 'copertina-cosmo', label: 'Copertina cosmica', uso: 'copertine, storie, uscite musicali', style: 'cromo', layout: 'copertina', format: 'storia', arte: 'cosmo',
    esempio: { eyebrow: 'Fuori ora', title: 'Orbite', subtitle: 'Il nuovo disco', cta: 'Ascolta' } },
  { id: 'galleria-cristallo', label: 'Galleria generativa', uso: 'portfolio, opere, prodotti', style: 'galleria', layout: 'galleria', format: 'verticale', arte: 'cristallo',
    esempio: { title: 'Reticolo n. 7', subtitle: 'Stampa a pigmenti, 50×70', meta: ['2026', 'Serie Cristalli'], brand: 'Galleria' } },
  { id: 'arte-flusso', label: 'Arte e titolo', uso: 'poster d\'impatto senza foto', style: 'tech', layout: 'arte', format: 'verticale',
    esempio: { eyebrow: 'Talk', title: 'Sistemi che disegnano', subtitle: 'Generative design dal vivo', cta: 'Iscriviti' } },
  { id: 'manifesto-avanguardia', label: 'Manifesto d\'avanguardia', uso: 'mostre, eventi culturali', style: 'brutalista', layout: 'manifesto', format: 'poster',
    esempio: { title: 'Contro la forma', subtitle: 'Mostra collettiva', body: 'Venti artisti rompono la griglia.', meta: ['Spazio 9', 'Ingresso libero'] } },
  { id: 'citazione', label: 'Citazione editoriale', uso: 'testimonianze, pensieri', style: 'editoriale', layout: 'citazione', format: 'quadrato',
    esempio: { title: 'Citazione', quote: 'Il design è il modo in cui una cosa funziona.', author: 'Steve Jobs' } },
  { id: 'numeri', label: 'Numeri e risultati', uso: 'report, statistiche', style: 'tech', layout: 'numeri', format: 'verticale',
    esempio: { title: 'Un anno di lavoro', stats: [{ value: '48', label: 'progetti' }, { value: '12', label: 'clienti' }, { value: '3', label: 'premi' }] } },
  { id: 'elenco-riso', label: 'Elenco risograph', uso: 'consigli, servizi, passaggi', style: 'riso', layout: 'elenco', format: 'verticale',
    esempio: { title: 'Cinque regole', items: ['Guarda prima di fare', 'Togli il superfluo', 'Una cosa per volta', 'Sbaglia presto', 'Firma il lavoro'] } },
  { id: 'scheda-lusso', label: 'Invito di lusso', uso: 'inviti, offerte, biglietti', style: 'lusso', layout: 'scheda', format: 'verticale',
    esempio: { eyebrow: 'Sei invitato', title: 'Serata di gala', subtitle: 'Sabato 21 dicembre, ore 20', cta: 'RSVP', brand: 'Maison' } },
  { id: 'rivista', label: 'Pagina di rivista', uso: 'articoli, newsletter', style: 'editoriale', layout: 'rivista', format: 'a4',
    esempio: { eyebrow: 'Saggio', title: 'La città che disegna', subtitle: 'Come un software impara a guardare', body: 'Ogni strumento ha un senso che si impara usandolo. Le tavole nascono da catene di gesti, e ogni gesto si può rifare.', brand: 'Quaderni' } },
  { id: 'bento', label: 'Bento', uso: 'lanci, servizi, riepiloghi', style: 'morbido', layout: 'bento', format: 'quadrato',
    esempio: { title: 'Tutto in uno', subtitle: 'Strumenti, effetti, generatori', stats: [{ value: '60+', label: 'strumenti' }], tags: ['Pattern', 'Filtri', 'Modelli'], cta: 'Prova' } },
  { id: 'tipografico', label: 'Poster tipografico', uso: 'eventi, mostre, festival', style: 'poster', layout: 'tipografico', format: 'poster', arte: 'universo',
    esempio: { title: 'Nuove forme', subtitle: 'Settimana del design', meta: ['8—14 aprile', 'Torino'], details: [{ label: 'Luogo', value: 'Ex fabbrica' }, { label: 'Ore', value: '10—22' }] } },
  { id: 'manuale', label: 'Tavola tecnica', uso: 'prodotti, processi', style: 'tech', layout: 'manuale', format: 'orizzontale',
    esempio: { title: 'Anatomia di un pattern', items: ['Modulo', 'Simmetria', 'Ripetizione', 'Variazione'], details: [{ label: 'Scala', value: '1:1' }] } },
  { id: 'collage', label: 'Collage organico', uso: 'cultura, artigianato', style: 'organico', layout: 'collage', format: 'verticale', arte: 'muffa',
    esempio: { eyebrow: 'Laboratorio', title: 'Mani in pasta', subtitle: 'Corso di ceramica', cta: 'Iscriviti', tags: ['Argilla', 'Tornio'] } },
  { id: 'drop', label: 'Drop streetwear', uso: 'moda, musica, lanci', style: 'brutalista', layout: 'drop', format: 'storia', arte: 'caleido',
    esempio: { title: 'Drop 04', subtitle: 'Capsule invernale', cta: 'Venerdì 18:00', brand: 'Marchio' } },
  { id: 'diviso-retro', label: 'Diviso anni 70', uso: 'eventi con immagine', style: 'retro', layout: 'diviso', format: 'orizzontale', arte: 'albero',
    esempio: { eyebrow: 'Concerto', title: 'Radici', subtitle: 'Live all\'aperto', cta: 'Biglietti', meta: ['Parco Nord', '20:30'] } },
  { id: 'neon', label: 'Notte neon', uso: 'club, serate, musica', style: 'neon', layout: 'eroe', format: 'storia',
    esempio: { eyebrow: 'Stanotte', title: 'Luce bassa', subtitle: 'DJ set fino all\'alba', cta: 'Lista' } },
  { id: 'bauhaus', label: 'Bauhaus', uso: 'annunci, didattica', style: 'bauhaus', layout: 'eroe', format: 'quadrato',
    esempio: { eyebrow: 'Corso', title: 'Forma e colore', subtitle: 'Dodici lezioni di composizione', cta: 'Da ottobre' } },
  { id: 'minimale', label: 'Minimale', uso: 'annunci calmi, identità', style: 'minimal', layout: 'eroe', format: 'verticale', density: 'essenziale',
    esempio: { title: 'Meno, meglio', subtitle: 'Studio di progettazione', brand: 'Studio' } },
]

export interface Richiesta {
  modello: Modello
  contenuto: ComposeContent
  formato?: string
  arte?: string
  /** quante tavole diverse dello stesso modello */
  varianti: number
  /** una serie coerente (stessa palette e stessa arte, carosello numerato) invece di varianti libere */
  serie?: boolean
  densita?: ComposeBoard['density']
  seme?: number
}

/** un modello a caso: stile e impaginazione compatibili, contenuto d'esempio del modello più vicino */
export function sorprendimi(seme = Math.floor(Math.random() * 1e9)): Modello {
  const r = rng(seme), base = pick(r, MODELLI), st = pick(r, STYLES)
  const lay = pick(r, LAYOUTS.filter(l => !l.needsImage || base.arte || r() < 0.4))
  return { ...base, id: `caso-${seme}`, label: `${st.label} · ${lay.label}`, style: st.id, layout: lay.id, arte: lay.needsImage ? pick(r, Object.keys(ARTI).filter(k => k !== 'nessuna')) : base.arte }
}

async function arteDi(id: string | undefined, format: string, palette: { bg: string; ink: string; accent: string }, seme: number): Promise<string | undefined> {
  // l'arte è una di quelle pronte o una ricetta salvata dall'utente nella bottega ('mia:<id>')
  const a = id?.startsWith('mia:') ? ricetteMie().find(x => x.id === id.slice(4)) : id ? ARTI[id] : undefined
  if (!a || !a.catena.passi.length) return undefined
  const f = COMPOSE_FORMATS[format] ?? COMPOSE_FORMATS.verticale
  // l'arte si fa nella misura della tavola, con i colori della palette scelta
  const imp: Impostazioni = { ...IMPOSTAZIONI_BASE, formato: '4:5', tono: TONES[0].id, colori: [palette.bg, palette.ink, palette.accent], parole: '', qualita: 0.5 }
  const v = await variante(a.catena, imp, seme)
  const s = v.fogli[v.fogli.length - 1]
  const lato = Math.max(f.w, f.h)
  const fit = { ...s, W: f.w, H: f.h }
  // il foglio della bottega ha un suo formato: lo si ridisegna centrato nel formato della tavola
  const c = immagine(s, Math.min(1, lato / Math.max(s.W, s.H)))
  const out = document.createElement('canvas'); out.width = fit.W; out.height = fit.H
  const g = out.getContext('2d')!
  g.fillStyle = palette.bg; g.fillRect(0, 0, out.width, out.height)
  const k = Math.max(out.width / c.width, out.height / c.height)
  g.drawImage(c, (out.width - c.width * k) / 2, (out.height - c.height * k) / 2, c.width * k, c.height * k)
  return out.toDataURL('image/jpeg', 0.9)
}

/** le tavole da impaginare per una richiesta */
export async function tavole(q: Richiesta): Promise<ComposeBoard[]> {
  const seme = q.seme ?? Math.floor(Math.random() * 1e9), r = rng(seme)
  const st = STYLES.find(s => s.id === q.modello.style) ?? STYLES[0]
  const format = q.formato || q.modello.format
  const arte = q.arte ?? q.modello.arte
  const n = Math.max(1, Math.min(12, q.varianti))
  const out: ComposeBoard[] = []
  const palFissa = Math.floor(r() * st.palettes.length)
  for (let i = 0; i < n; i++) {
    const palette = q.serie ? palFissa : (palFissa + i) % st.palettes.length
    const pal = st.palettes[palette]
    const extra = shuffle(r, (DECOR_IDS as DecorId[]).filter(d => !st.decor.includes(d))).slice(0, chance(r, 0.4) ? 1 : 0)
    const b: ComposeBoard = {
      name: `${q.modello.label}${n > 1 ? ` ${i + 1}` : ''}`,
      format, style: st.id, layout: q.modello.layout, palette,
      content: JSON.parse(JSON.stringify(q.contenuto)),
      density: q.densita ?? q.modello.density ?? (q.serie ? 'ricco' : pick(r, ['essenziale', 'ricco', 'ricco', 'massimo'] as const)),
      ornament: q.serie ? st.ornaments[0] : pick(r, st.ornaments),
      ...(extra.length ? { decor: [...st.decor, ...extra] } : {}),
      ...(st.bg?.kind === 'generative' && !q.serie && chance(r, 0.35) ? { background: pick(r, ['aurora', 'pesca', 'marmo', 'topo', 'bolle', 'notte', 'menta']) } : {}),
    }
    if (q.serie && n > 1) b.content.eyebrow = b.content.eyebrow || `${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`
    const url = await arteDi(arte, format, pal, q.serie ? seme : Math.floor(r() * 1e9))
    if (url) b.content.image = { url, alt: ARTI[arte as string]?.label ?? 'arte generata' }
    out.push(b)
  }
  return out
}

// ─── i modelli dell'utente ───────────────────────────────────────────────────
const MIEI_KEY = 'cos-studio:modelli'
export function modelliMiei(): Modello[] { try { return JSON.parse(localStorage.getItem(MIEI_KEY) || '[]') } catch { return [] } }
export function salvaModello(m: Modello) { localStorage.setItem(MIEI_KEY, JSON.stringify([m, ...modelliMiei().filter(x => x.id !== m.id)].slice(0, 60))) }
export function togliModello(id: string) { localStorage.setItem(MIEI_KEY, JSON.stringify(modelliMiei().filter(x => x.id !== id))) }
