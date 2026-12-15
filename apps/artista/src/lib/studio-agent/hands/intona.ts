// Intonare: ogni generatore ha i suoi colori (il cosmo i suoi bagliori, il cristallo i suoi lilla, lo shader i suoi verdi),
// ma la tavola sta dentro un mondo di colore, quello della serie. Un designer non butta via l'immagine: la porta nella
// tavolozza tenendone la luce (una mappa di sfumatura sui colori della serie, dal più scuro al più chiaro). Solo le
// immagini che escono dal mondo; i grigi stanno con tutto e restano come sono. Quanto le porta dentro dipende da quanto
// sono lontane: chi è appena fuori si accorda un poco, chi è lontanissimo quasi del tutto (un poco della sua tinta resta).
import type { Sheet, Layer } from './sheet'
import { newCanvas } from './sheet'
import { lab, dE } from '../mind/redazioneReel'

type Lab = [number, number, number]
const TXT = (l: Layer) => !!l.meta?.text || /testo|tipografia|etichette|firma|piastra|fascia|filetto/.test(l.kind)

const labRGB = (r: number, g: number, b: number): Lab => lab('#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join(''))

/** quanto i colori di un livello escono dalla tavolozza: per ogni punto colorato la distanza dal colore più vicino della
 *  serie, in media (una macchia iridescente ha la media grigia ma ogni suo punto è lontano) */
function fuoriDi(cv: HTMLCanvasElement, P: Lab[]): { d: number; quota: number } | null {
  const S = 32, t = newCanvas(S, S), g = t.getContext('2d', { willReadFrequently: true })!; g.drawImage(cv, 0, 0, S, S)
  const d = g.getImageData(0, 0, S, S).data
  let n = 0, nc = 0, tot = 0
  for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; if (a < 0.2) continue; n += a
    const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]); if (mx - mn < 28) continue
    const c = labRGB(d[i], d[i + 1], d[i + 2]); nc += a; tot += a * Math.min(...P.map(p => dE(p, c))) }
  if (!n || nc < n * 0.12) return null
  return { d: tot / nc, quota: nc / n }
}
/** il colore di un livello: la media delle sue parti colorate (pesata per opacità), e quanta parte è colorata */
export function tintaDi(cv: HTMLCanvasElement): { c: Lab; quota: number } | null {
  const S = 48, t = newCanvas(S, S), g = t.getContext('2d', { willReadFrequently: true })!; g.drawImage(cv, 0, 0, S, S)
  const d = g.getImageData(0, 0, S, S).data
  let n = 0, nc = 0, R = 0, G = 0, B = 0
  for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; if (a < 0.2) continue; n += a
    const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]); if (mx - mn < 28) continue
    nc += a; R += d[i] * a; G += d[i + 1] * a; B += d[i + 2] * a }
  if (!n || nc < n * 0.12) return null
  return { c: labRGB(R / nc, G / nc, B / nc), quota: nc / n }
}

/** la mappa di sfumatura: la luce di ogni punto letta sui colori della serie (dal più scuro al più chiaro) */
function mappa(cv: HTMLCanvasElement, tav: string[], k: number): HTMLCanvasElement {
  const out = newCanvas(cv.width, cv.height), g = out.getContext('2d', { willReadFrequently: true })!; g.drawImage(cv, 0, 0)
  const d = g.getImageData(0, 0, out.width, out.height), hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
  const T = tav.filter(h => /^#[0-9a-f]{6}$/i.test(h)).map(hex).sort((a, b) => (a[0] * 0.3 + a[1] * 0.59 + a[2] * 0.11) - (b[0] * 0.3 + b[1] * 0.59 + b[2] * 0.11))
  if (T.length < 2) return cv
  for (let i = 0; i < d.data.length; i += 4) { if (!d.data[i + 3]) continue
    const l = (d.data[i] * 0.3 + d.data[i + 1] * 0.59 + d.data[i + 2] * 0.11) / 255, p = l * (T.length - 1), a = Math.floor(p), f = p - a, c0 = T[a], c1 = T[Math.min(T.length - 1, a + 1)]
    for (let q = 0; q < 3; q++) d.data[i + q] = d.data[i + q] * (1 - k) + (c0[q] + (c1[q] - c0[q]) * f) * k }
  g.putImageData(d, 0, 0); return out
}

/** porta nel mondo di colore della serie le immagini che ne escono. tav: i colori della serie (carta compresa);
 *  tolleranza: il ΔE oltre il quale un'immagine «non è della serie» (quella della redazione) */
export function intona(s: Sheet, tav: string[], o: { tolleranza?: number; carta?: string; inchiostro?: string } = {}): { s: Sheet; note: string[] } {
  const tol = o.tolleranza ?? 30, scala = [...new Set([o.inchiostro, ...tav, o.carta].filter((x): x is string => !!x && /^#[0-9a-f]{6}$/i.test(x)))]
  if (scala.length < 2) return { s, note: [] }
  const P = scala.map(lab), note: string[] = []
  const layers = s.layers.map(l => {
    if (TXT(l) || l.alpha < 0.08) return l
    // una composizione col registro dei suoi gesti si rifà gesto per gesto (genesi): i suoi colori sono già quelli della tavolozza
    if ((l.canvas as HTMLCanvasElement & { registro?: unknown }).registro) return l
    const t = fuoriDi(l.canvas, P); if (!t) return l
    const d = t.d; if (d <= tol) return l
    const k = Math.max(0.45, Math.min(0.9, (d - tol) / 35 + 0.45)) * (0.7 + 0.3 * t.quota)
    note.push(`${l.genera?.tool ?? l.kind} (ΔE ${Math.round(d)}) portato nei colori della serie al ${Math.round(k * 100)}%`)
    return { ...l, canvas: mappa(l.canvas, scala, k) }
  })
  return { s: note.length ? { ...s, layers } : s, note }
}
