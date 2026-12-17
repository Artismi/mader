/**
 * Una tavola intera fatta da Copibolo: l'arte la fa lui con gli strumenti del sistema (lib/studio-agent/copibolo.ts:
 * parte da una delle sue tavole migliori, ci lavora con lo studio e il quaderno, la rifinisce con l'occhio), i caratteri
 * li sceglie da quello che ha imparato (il bandito), poi il motore di composizione impagina i tuoi testi sopra come
 * oggetti veri e modificabili. Serve sia al pannello dei generatori sia all'assistente («crea una tavola»).
 */
import { arteDiCopibolo, scelteDiCopibolo, tonoDa } from '@/lib/studio-agent/copibolo'
import { FORMATS, layoutOf, styleOf, type ComposeBoard } from '@/lib/design/compose-spec'
import { TONES } from '@/components/studio/genera/recipes'
import { rng, pick } from '@/lib/studio-agent/core/rng'

export interface RichiestaTavola {
  titolo: string
  sottotitolo?: string
  formato?: string
  tono?: string
  colori?: { bg: string; ink: string; accent: string }
  seme?: number
  partenza?: string
  passo?: (i: number, quanti: number, cosa: string) => void
}

/** gli stili che stanno bene sopra un'arte (puliti: lasciano parlare l'immagine) */
const STILI_ARTE = ['editoriale', 'svizzero', 'galleria', 'poster', 'minimal', 'riso']
const LAYOUT_ARTE = ['copertina', 'copertina', 'galleria', 'diviso']

const misuraDi = (b: Pick<ComposeBoard, 'format' | 'width' | 'height'>) => {
  const f = FORMATS[b.format ?? ''] ?? FORMATS.verticale ?? FORMATS.quadrato
  return { W: Math.round(b.width ?? f.w), H: Math.round(b.height ?? f.h) }
}

export async function tavolaDiCopibolo(q: RichiestaTavola): Promise<{ board: ComposeBoard; perche: string[] } | null> {
  const seme = q.seme ?? Math.floor(Math.random() * 1e9), r = rng(seme)
  const format = q.formato || 'verticale'
  const tone = tonoDa(q.colori, q.tono ?? pick(r, TONES).id)
  const { W, H } = misuraDi({ format })
  const arte = await arteDiCopibolo({ W, H, parole: [q.titolo, q.sottotitolo ?? ''], colori: { bg: tone.bg, ink: tone.ink, accent: tone.acc }, seme, partenza: q.partenza, passo: q.passo })
  if (!arte) return null
  const scelte = await scelteDiCopibolo(seme)
  const board: ComposeBoard = {
    name: q.titolo.slice(0, 32) || 'Tavola di Copibolo',
    format, style: pick(r, STILI_ARTE), layout: pick(r, LAYOUT_ARTE),
    colors: { bg: tone.bg, ink: tone.ink, accent: scelte.accento && !q.colori ? scelte.accento : tone.acc },
    content: { title: q.titolo, ...(q.sottotitolo ? { subtitle: q.sottotitolo } : {}), image: { url: arte.url, alt: 'arte di Copibolo' } },
    density: 'essenziale', noDecor: true, texture: 'nessuna', ornament: 'nessuno',
    ...(scelte.displayFont ? { displayFont: scelte.displayFont } : {}), ...(scelte.textFont ? { textFont: scelte.textFont } : {}),
  }
  return { board, perche: [...arte.perche, ...scelte.perche] }
}

/**
 * Per l'assistente: le tavole che chiedono un'immagine (o hanno solo la descrizione di una foto da generare) ricevono
 * l'arte di Copibolo, fatta con gli strumenti del sistema invece che da un generatore di immagini esterno.
 * Le foto vere restano dove l'utente le ha date (image.url) o le ha chieste (image.query).
 */
export async function arteNelleTavole(boards: ComposeBoard[]): Promise<string[]> {
  const note: string[] = []
  for (const b of boards) {
    const img = b.content?.image
    const serve = layoutOf(b.layout).needsImage || !!img
    if (!serve || img?.url) continue
    const st = styleOf(b.style), pal = { ...(st.palettes[Math.min(b.palette ?? 0, st.palettes.length - 1)] ?? st.palettes[0]), ...(b.colors ?? {}) }
    const { W, H } = misuraDi(b)
    const arte = await arteDiCopibolo({ W, H, parole: [b.content?.title ?? '', b.content?.subtitle ?? ''], colori: { bg: pal.bg, ink: pal.ink, accent: pal.accent } })
    if (!arte) continue
    b.content.image = { ...(img ?? {}), url: arte.url, alt: img?.alt ?? 'arte di Copibolo', prompt: undefined }
    if (!b.displayFont) { const sc = await scelteDiCopibolo(); if (sc.displayFont) b.displayFont = sc.displayFont }
    note.push(`${b.name ?? b.content?.title ?? 'tavola'}: ${arte.perche.join(' ')}`)
  }
  return note
}
