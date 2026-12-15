// Sfoltire: prima di impaginare, chi fa la tavola la guarda intera e toglie. Ogni passo (l'opera, il disegno dell'atelier,
// la seduta, i pezzi degli altri) ha messo le sue cose senza sapere delle altre: qui la tavola torna una sola immagine.
// Un fondo, al più una trama che fa da struttura e una pelle; poi tante figure quante il linguaggio ne regge (la sua
// direzione), le più grandi e vive. Le figure non si accavallano per caso: chi si pesta si sposta su un punto forte libero,
// o esce. I testi stanno sopra a tutto, e nessuna figura ci passa sopra: si sposta, si rimpicciolisce, o esce.
import type { Layer, Sheet } from './sheet'
import { scatola, type Scatola } from './posa'

const TXT = (l: Layer) => !!l.meta?.text || /testo|tipografia|etichette|firma|piastra|fascia/.test(l.kind)
const PELLE = /grana|retino|dither|materia|texture|velatura|carta/
const area = (b: Scatola) => Math.max(0, b.x1 - b.x0) * Math.max(0, b.y1 - b.y0)
const inter = (a: Scatola, b: Scatola) => area({ x0: Math.max(a.x0, b.x0), y0: Math.max(a.y0, b.y0), x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1) })
const PUNTI: [number, number][] = [[1 / 3, 1 / 3], [2 / 3, 1 / 3], [0.5, 0.4], [1 / 3, 0.62], [2 / 3, 0.62], [0.5, 0.58], [0.3, 0.45], [0.7, 0.45]]

export function sfoltisci(s0: Sheet, o: { figure: number; margine?: number; riserva?: Scatola[] }): { s: Sheet; note: string[] } {
  const s = { ...s0, layers: s0.layers.slice() }, note: string[] = [], M = o.margine ?? 0.06
  const pagina = (l: Layer) => l.scale >= 0.98 * Math.max(s.W, s.H) / Math.min(s.W, s.H) - 0.02 || l.kind === 'fondo'
  const T = s.layers.filter(TXT), P = s.layers.filter(l => !TXT(l) && pagina(l)), F = s.layers.filter(l => !TXT(l) && !pagina(l) && l.alpha > 0.05)
  const via = new Set<string>()
  // la pagina: il fondo (il primo), una struttura (la più viva delle altre), una pelle
  const pelli = P.filter((l, i) => i > 0 && PELLE.test((l.genera?.tool ?? '') + ' ' + l.kind)), strutture = P.filter((l, i) => i > 0 && !pelli.includes(l))
  const strutturaTenuta = strutture.find(l => /cristallo|camera|universo|pattern/.test(l.genera?.tool ?? l.kind)) ?? strutture[strutture.length - 1]
  for (const l of strutture) if (l !== strutturaTenuta) via.add(l.id)
  for (const l of pelli.slice(1)) via.add(l.id)
  const tolteP = [...via].length; if (tolteP) note.push(`tolgo ${tolteP} strati a tutta pagina (resta un fondo${strutturaTenuta ? ', una trama' : ''}${pelli.length ? ', una pelle' : ''})`)
  // le figure: le più grandi e presenti, fino a quante ne regge il linguaggio
  const N = Math.max(1, Math.min(3, Math.round(o.figure)))
  const rank = F.map(l => ({ l, v: area(scatola(s, l)) * l.alpha * (l.kind === 'disegno' ? 1.3 : 1) })).sort((a, b) => b.v - a.v)
  const tenute = rank.slice(0, N).map(x => x.l), fuori = rank.slice(N).map(x => x.l)
  for (const l of fuori) via.add(l.id)
  if (fuori.length) note.push(`tolgo ${fuori.length} figure di troppo (il linguaggio ne regge ${N})`)
  const boxT = T.filter(l => !/piastra|fascia/.test(l.kind)).map(l => scatola(s, l)).concat(o.riserva ?? [])
  // un posto per una figura: dentro i margini, lontano dai testi e dalle figure già posate
  const posa = (l: Layer, altri: Layer[]): boolean => {
    for (let k = 0; k < 3; k++) {
      let best: { x: number; y: number; c: number } | null = null
      for (const [x, y] of [[l.x, l.y] as [number, number], ...PUNTI]) {
        const b = scatola(s, { ...l, x, y }), a = area(b) || 1e-6
        if (b.x0 < M * 0.5 || b.y0 < M * 0.5 || b.x1 > 1 - M * 0.5 || b.y1 > 1 - M * 0.5) continue
        const cT = boxT.reduce((t, B) => t + inter(b, B) / Math.max(1e-6, Math.min(a, area(B))), 0)
        const cF = altri.reduce((t, x2) => { const B = scatola(s, x2); return t + inter(b, B) / Math.max(1e-6, Math.min(a, area(B))) }, 0)
        const c = cT * 3 + cF + Math.hypot(x - l.x, y - l.y) * 0.05
        if (!best || c < best.c) best = { x, y, c }
      }
      if (best && best.c < 0.25) { l.x = best.x; l.y = best.y; return true }
      l.scale *= 0.78
    }
    return false
  }
  const posate: Layer[] = []
  // poche figure, piccole: chi resta prende il posto di chi è uscito (la tavola spoglia non è una tavola calma, è vuota)
  const cresci = tenute.length <= 2 ? Math.sqrt((tenute.length === 1 ? 0.2 : 0.13) / Math.max(0.01, ...tenute.map(l => area(scatola(s, l))))) : 1
  for (const l0 of tenute) {
    const i = s.layers.indexOf(l0), l = { ...l0 }
    if (cresci > 1.08) { l.scale *= Math.min(1.5, cresci); note.push(`ingrandisco ${l.kind}: le figure sono poche`) }
    if (posa(l, posate)) { s.layers[i] = l; posate.push(l); if (l.x !== l0.x || l.y !== l0.y || l.scale !== l0.scale) note.push(`sposto ${l.kind} su un punto libero, lontano dai testi`) }
    else { via.add(l0.id); note.push(`${l0.kind} non trova posto senza coprire i testi o le altre figure: esce`) }
  }
  // i testi sopra a tutto, nell'ordine in cui erano
  const resto = s.layers.filter(l => !via.has(l.id) && !TXT(l)), testi = s.layers.filter(l => !via.has(l.id) && TXT(l))
  s.layers = [...resto, ...testi]
  return { s, note }
}
