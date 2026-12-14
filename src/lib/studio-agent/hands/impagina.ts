/**
 * L'impaginazione dei motivi (Cristallo, la camera dei pattern, l'universo di stateyour): un motivo non si butta sulla
 * pagina in un punto a caso, si impagina. Le forme sono quelle della decorazione e dell'editoria:
 *
 *   carta       carta da parati a tutta pagina, il modulo ripetuto a specchio (nessuna giunta) un numero intero di volte
 *   fregio      una fascia orizzontale tra due filetti, su una riga della griglia (testata, terzo, metà, piede)
 *   fasce       due o tre fregi a ritmo regolare
 *   colonna     una fascia verticale su una colonna della griglia
 *   cornice     il motivo come bordo, attorno a un campo vuoto, con il filetto interno
 *   riquadro    un rettangolo della griglia, come un'immagine in pagina, con il suo filetto
 *   medaglione  un cerchio (o un arco) sull'asse, con il doppio filetto
 *   emblema     il modulo una volta sola, sull'asse, alla sezione aurea: il motivo come stemma
 *   meta        mezza pagina (sinistra, destra, sopra, sotto), il bordo netto sulla griglia
 *
 * Tutto sta su una griglia a 12 colonne con i margini; il modulo è un divisore esatto della forma che riempie, così il
 * ritmo chiude. Il motivo si rende alla misura vera del modulo (niente ingrandimenti sfocati).
 */
import { newCanvas } from './sheet'
import type { Rnd } from '../core/rng'

export type Forma = 'carta' | 'fregio' | 'fasce' | 'colonna' | 'cornice' | 'riquadro' | 'medaglione' | 'emblema' | 'meta'
export interface Impaginazione {
  forma: Forma
  /** quante volte il modulo sta nel lato corto della forma */
  n: number
  /** dove, sulla griglia: riga o colonna (0..1, già agganciata), lato per la metà */
  dove: number
  lato?: 'sinistra' | 'destra' | 'sopra' | 'sotto'
  /** quanto occupa (fascia, cornice, riquadro): frazione del lato corto */
  misura: number
  filetti: boolean
  /** rotazione del motivo dentro la forma: 0, un quarto, o la diagonale */
  giro: 0 | 1 | 2
}

const SEZ = [0.12, 1 / 3, 0.5, 2 / 3, 0.88]
const pk = <T,>(r: Rnd, a: readonly T[]) => a[Math.floor(r() * a.length)]

/** a tutta pagina (fondo, campo) o come figura: le forme adatte a ciascun ruolo */
export function proponiImpaginazione(r: Rnd, pieno: boolean): Impaginazione {
  const forma: Forma = pieno ? pk(r, ['carta', 'carta', 'cornice', 'meta', 'fasce', 'colonna'] as const) : pk(r, ['fregio', 'riquadro', 'medaglione', 'emblema', 'emblema', 'colonna', 'fasce'] as const)
  return { forma, n: pk(r, forma === 'carta' ? [2, 3, 4, 6] : [1, 2, 3]), dove: pk(r, SEZ), lato: pk(r, ['sinistra', 'destra', 'sopra', 'sotto'] as const), misura: 0.12 + r() * 0.2, filetti: r() < 0.7, giro: r() < 0.7 ? 0 : r() < 0.6 ? 1 : 2 }
}

type Rett = { x: number; y: number; w: number; h: number }
/** la misura del modulo per una forma: serve a rendere il motivo alla risoluzione giusta prima di impaginarlo */
export function modulo(W: number, H: number, imp: Impaginazione): number {
  const m = Math.min(W, H), forme = rettangoli(W, H, imp)
  if (imp.forma === 'carta') return Math.round(W / imp.n)
  if (imp.forma === 'emblema') return Math.round(m * (0.42 + imp.misura))
  if (imp.forma === 'medaglione') return Math.round((forme[0]?.w ?? m * 0.6) / imp.n)
  const r0 = forme[0]; if (!r0) return Math.round(m / 3)
  return Math.round(Math.min(r0.w, r0.h) / imp.n)
}

function rettangoli(W: number, H: number, imp: Impaginazione): Rett[] {
  const m = Math.min(W, H), mg = m * 0.06, col = (W - 2 * mg) / 12, snapY = (y: number) => mg + Math.round((y * H - mg) / col) * col
  const sp = Math.max(col, Math.round(m * imp.misura / col) * col)
  switch (imp.forma) {
    case 'fregio': { const y = Math.min(H - mg - sp, Math.max(mg, snapY(imp.dove) - sp / 2)); return [{ x: mg, y, w: W - 2 * mg, h: sp }] }
    case 'fasce': { const k = 3, passo = (H - 2 * mg - sp) / (k - 1); return Array.from({ length: k }, (_, i) => ({ x: mg, y: mg + i * passo, w: W - 2 * mg, h: sp })) }
    case 'colonna': { const c = Math.round(imp.dove * 12), w = Math.max(2, Math.round(sp / col)) * col, x = Math.min(W - mg - w, Math.max(mg, mg + c * col - w / 2)); return [{ x, y: mg, w, h: H - 2 * mg }] }
    case 'riquadro': { const w = col * (6 + Math.round(imp.misura * 12)), h = Math.min(H - 2 * mg, w * (imp.giro === 1 ? 1.25 : 0.8)), x = (W - w) / 2, y = Math.min(H - mg - h, Math.max(mg, snapY(imp.dove) - h / 2)); return [{ x, y, w, h }] }
    case 'medaglione': { const d = Math.min(W - 2 * mg, col * (7 + Math.round(imp.misura * 10))), y = Math.min(H - mg - d, Math.max(mg, snapY(Math.min(0.62, imp.dove)) - d / 2)); return [{ x: (W - d) / 2, y, w: d, h: d }] }
    case 'meta': return [imp.lato === 'sinistra' ? { x: 0, y: 0, w: W / 2, h: H } : imp.lato === 'destra' ? { x: W / 2, y: 0, w: W / 2, h: H } : imp.lato === 'sopra' ? { x: 0, y: 0, w: W, h: H / 2 } : { x: 0, y: H / 2, w: W, h: H / 2 }]
    case 'cornice': return [{ x: 0, y: 0, w: W, h: H }]
    default: return [{ x: 0, y: 0, w: W, h: H }]
  }
}

/** il modulo ripetuto a specchio dentro un rettangolo, allineato al suo centro: le giunte combaciano sempre */
function tessi(g: CanvasRenderingContext2D, mot: HTMLCanvasElement, R: Rett, T: number, giro: 0 | 1 | 2) {
  g.save(); g.beginPath(); g.rect(R.x, R.y, R.w, R.h); g.clip()
  g.translate(R.x + R.w / 2, R.y + R.h / 2); if (giro === 1) g.rotate(Math.PI / 2); if (giro === 2) g.rotate(Math.PI / 4)
  const D = Math.hypot(R.w, R.h) / 2, n = Math.ceil(D / T) + 1
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    g.save(); g.translate(i * T, j * T); g.scale(Math.abs(i) % 2 ? -1 : 1, Math.abs(j) % 2 ? -1 : 1); g.drawImage(mot, -T / 2, -T / 2, T, T); g.restore()
  }
  g.restore()
}

/** dispone il motivo (reso alla misura di `modulo`) secondo l'impaginazione; restituisce una pagina trasparente */
export function impagina(mot: HTMLCanvasElement, W: number, H: number, imp: Impaginazione, colore: string): HTMLCanvasElement {
  const out = newCanvas(W, H), g = out.getContext('2d')!, m = Math.min(W, H), T = modulo(W, H, imp), lw = Math.max(1, m * 0.0018)
  const filetto = (R: Rett, dentro = 0) => { if (!imp.filetti) return; g.save(); g.strokeStyle = colore; g.lineWidth = lw; g.strokeRect(R.x - dentro, R.y - dentro, R.w + 2 * dentro, R.h + 2 * dentro); g.restore() }
  switch (imp.forma) {
    case 'carta': tessi(g, mot, { x: 0, y: 0, w: W, h: H }, T, imp.giro); break
    case 'emblema': { const y = H * 0.382; g.drawImage(mot, W / 2 - T / 2, Math.max(m * 0.06, y - T / 2), T, T); break }
    case 'medaglione': { const R = rettangoli(W, H, imp)[0], cx = R.x + R.w / 2, cy = R.y + R.h / 2, rr = R.w / 2
      g.save(); g.beginPath(); g.arc(cx, cy, rr, 0, Math.PI * 2); g.clip(); tessi(g, mot, R, T, imp.giro); g.restore()
      if (imp.filetti) { g.strokeStyle = colore; g.lineWidth = lw; for (const k of [1, 1.035]) { g.beginPath(); g.arc(cx, cy, rr * k, 0, Math.PI * 2); g.stroke() } }
      break }
    case 'cornice': { const t = Math.round(m * (0.07 + imp.misura * 0.3)), Rs: Rett[] = [{ x: 0, y: 0, w: W, h: t }, { x: 0, y: H - t, w: W, h: t }, { x: 0, y: t, w: t, h: H - 2 * t }, { x: W - t, y: t, w: t, h: H - 2 * t }]
      const Tm = Math.round(t / Math.max(1, Math.round(imp.n / 2)))
      for (const R of Rs) tessi(g, mot, R, Tm, 0)
      filetto({ x: t, y: t, w: W - 2 * t, h: H - 2 * t }, -lw * 3)
      break }
    default: for (const R of rettangoli(W, H, imp)) { tessi(g, mot, R, T, imp.giro); if (imp.forma !== 'meta') { filetto(R, lw * 4) } }
  }
  return out
}

export const descriviImpaginazione = (imp: Impaginazione) => ({ carta: 'carta da parati', fregio: 'un fregio tra due filetti', fasce: 'tre fasce a ritmo', colonna: 'una colonna', cornice: 'una cornice attorno al vuoto', riquadro: 'un riquadro in pagina', medaglione: 'un medaglione', emblema: 'un emblema sull\'asse', meta: 'mezza pagina' } as Record<Forma, string>)[imp.forma]
