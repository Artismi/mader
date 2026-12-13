// Il redattore: guarda la tavola come la guarda un art director prima di mandarla in stampa. Non misura la texture: controlla
// le cose che un designer non lascerebbe passare (si legge? sta nei margini? i testi si pestano? quanti caratteri? c'è una
// gerarchia? quanti allineamenti? un solo punto di attenzione? quanti livelli e quali fusioni?). I difetti duri bocciano;
// gli altri tolgono qualità. La qualità (0..1) sostituisce l'"interesse" in ogni scelta di che cosa tenere e pubblicare.
import type { Features } from '../core/types'
import type { Sheet, Layer } from '../hands/sheet'
import { contrastoReale } from './judgement'

export interface Redazione { qualita: number; duri: string[]; difetti: string[]; misure: Record<string, number> }

const TESTO = /testo|tipografia|etichette|firma|piastra/
const FUSIONI_OK = new Set(['source-over', 'multiply', 'screen', 'overlay', 'soft-light', 'darken', 'lighten'])

/** il riquadro di un livello sulla tavola, in frazioni */
export function scatolaDi(s: Sheet, l: Layer) {
  const lato = Math.min(s.W, s.H) * l.scale, k = lato / Math.max(l.canvas.width, l.canvas.height)
  const w = l.canvas.width * k, h = l.canvas.height * k, c = Math.abs(Math.cos(l.rot)), sn = Math.abs(Math.sin(l.rot))
  const W = (w * c + h * sn) / s.W, H = (w * sn + h * c) / s.H
  return { x0: l.x - W / 2, x1: l.x + W / 2, y0: l.y - H / 2, y1: l.y + H / 2, w: W, h: H }
}
const inter = (a: ReturnType<typeof scatolaDi>, b: ReturnType<typeof scatolaDi>) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0))

export function redattore(s: Sheet, f?: Features, o: { margine?: number; safe?: { alto: number; basso: number } } = {}): Redazione {
  const duri: string[] = [], difetti: string[] = [], m: Record<string, number> = {}
  let pena = 0
  const testi = s.layers.filter(l => l.meta?.text && l.alpha > 0.2)
  const cose = s.layers.filter(l => !l.meta && !TESTO.test(l.kind))
  const lato = Math.min(s.W, s.H)
  // 1. si legge: il contrasto vero sotto le lettere (WCAG: 4,5 per il testo, 3 per il display grande)
  let peggio = 21
  for (const l of testi) { const cr = contrastoReale(s, l), grande = l.meta!.size >= lato * 0.045, soglia = grande ? 3 : 4.5; peggio = Math.min(peggio, cr / soglia)
    if (cr < soglia * 0.8) duri.push(`«${l.meta!.text.slice(0, 24)}» non si legge (contrasto ${cr.toFixed(1)}:1)`)
    else if (cr < soglia) { difetti.push(`«${l.meta!.text.slice(0, 24)}» si legge a fatica (${cr.toFixed(1)}:1)`); pena += 0.08 } }
  m.contrasto = testi.length ? Math.min(2, peggio) : 1
  // 2. i margini: nessun testo fuori dalla gabbia (e nei reel nemmeno nelle fasce coperte dall'interfaccia)
  const mg = o.margine ?? 0.035
  for (const l of testi) { const b = scatolaDi(s, l)
    if (b.x0 < mg * 0.5 || b.x1 > 1 - mg * 0.5 || b.y0 < mg * 0.5 || b.y1 > 1 - mg * 0.5) duri.push(`«${l.meta!.text.slice(0, 24)}» esce dai margini`)
    else if (o.safe && (b.y0 < o.safe.alto || b.y1 > 1 - o.safe.basso)) { difetti.push(`«${l.meta!.text.slice(0, 24)}» sta dove l'interfaccia la copre`); pena += 0.1 } }
  // 3. i testi non si pestano
  for (let i = 0; i < testi.length; i++) for (let j = i + 1; j < testi.length; j++) { const a = scatolaDi(s, testi[i]), b = scatolaDi(s, testi[j]), x = inter(a, b)
    if (x > 0.15 * Math.min(a.w * a.h, b.w * b.h)) duri.push(`«${testi[i].meta!.text.slice(0, 16)}» e «${testi[j].meta!.text.slice(0, 16)}» si sovrappongono`) }
  // 4. le famiglie: al più due (un display e un testo)
  const fam = new Set(testi.map(l => l.meta!.font?.family ?? '?')); m.famiglie = fam.size
  if (fam.size > 3) duri.push(`${fam.size} caratteri diversi`); else if (fam.size === 3) { difetti.push('tre caratteri diversi'); pena += 0.1 }
  // 5. la gerarchia: il titolo comanda (almeno 1,6 volte il testo che viene dopo), e non due titoli uguali
  const corpi = testi.map(l => l.meta!.size).sort((a, b) => b - a)
  if (corpi.length >= 2) { const rap = corpi[0] / corpi[1]; m.gerarchia = rap
    if (rap < 1.25) { difetti.push(`nessuna gerarchia (titolo ${rap.toFixed(2)}× il resto)`); pena += 0.12 } else if (rap < 1.6) pena += 0.04 }
  // 6. gli allineamenti: i testi stanno su pochi assi (bordi sinistri, centri, bordi destri)
  if (testi.length >= 2) { const assi: number[] = []
    for (const l of testi) { const b = scatolaDi(s, l), cand = [b.x0, l.x, b.x1]; if (!assi.some(a => cand.some(c => Math.abs(a - c) < 0.015))) assi.push(b.x0) }
    m.allineamenti = assi.length; if (assi.length > 3) { difetti.push(`${assi.length} allineamenti diversi`); pena += 0.04 * (assi.length - 3) } }
  // 7. un punto di attenzione: la cosa più grande pesa chiaramente più della seconda
  const aree = cose.filter(l => l.scale < 0.99).map(l => { const b = scatolaDi(s, l); return b.w * b.h * l.alpha }).sort((a, b) => b - a)
  if (aree.length >= 2) { m.fuoco = aree[0] / Math.max(1e-6, aree[1]); if (m.fuoco < 1.3 && aree.length >= 3) { difetti.push('nessun punto focale: le cose pesano tutte uguale'); pena += 0.08 } }
  // 8. l'economia: quanti livelli e quali fusioni
  m.livelli = cose.length
  if (cose.length > 9) { duri.push(`${cose.length} livelli: un accumulo`) } else if (cose.length > 6) { difetti.push(`${cose.length} livelli`); pena += 0.03 * (cose.length - 6) }
  const strane = s.layers.filter(l => !FUSIONI_OK.has(l.blend)).length; m.fusioni = strane
  if (strane > 1) { difetti.push(`${strane} fusioni d'effetto (difference, exclusion…)`); pena += 0.05 * strane }
  // 9. il respiro: né vuota né piena fino all'orlo
  if (f) { m.vuoto = f.vuoto ?? 0.3
    if ((f.vuoto ?? 0.3) < 0.06 && (f.complessita ?? 0) > 0.6) { difetti.push('piena fino all\'orlo, senza respiro'); pena += 0.12 }
    if ((f.rumore ?? 0) > 0.55) { difetti.push('rumorosa'); pena += 0.08 }
    if ((f.densita ?? 0.3) < 0.04 && !testi.length) { difetti.push('vuota'); pena += 0.15 } }
  const qualita = Math.max(0, Math.min(1, 1 - pena - 0.25 * duri.length))
  return { qualita, duri, difetti, misure: m }
}
