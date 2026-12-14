// La gabbia: margini, colonne, una linea di base, una scala modulare di corpi. Un designer impagina dentro una griglia
// (Müller-Brockmann, «Grid Systems»; Bringhurst sulla scala e la misura): i testi partono dagli stessi bordi, i corpi
// stanno in rapporto fra loro, le righe sono lunghe quanto si legge. Qui la gabbia è un insieme di funzioni che
// aggiustano di poco quello che l'impaginazione propone: lo spirito resta suo, gli allineamenti diventano veri.
import { stileAttivo } from './stile'

export interface Gabbia {
  /** margini in frazioni del foglio */
  m: { x: number; top: number; bottom: number }
  colonne: number
  /** spazio fra le colonne, frazione di W */
  canale: number
  /** i bordi sinistri delle colonne (frazioni di W), più il bordo destro dell'ultima */
  bordi: number[]
  /** il passo della linea di base, frazione di H */
  base: number
  /** i corpi ammessi, in px */
  corpi: number[]
}

/** la gabbia di un formato: 9:16 ha bande alte e basse coperte dall'interfaccia (margini più grandi) */
export function gabbiaDi(W: number, H: number, scala = 1.5, corpoBase = 0.022, colonneChieste?: number): Gabbia {
  const M = Math.min(W, H), alto = H / W > 1.5
  const m = { x: 0.06, top: alto ? 0.1 : 0.06, bottom: alto ? 0.16 : 0.06 }
  const colonne = alto ? 4 : colonneChieste ?? 6, canale = 0.02
  const cw = (1 - 2 * m.x - (colonne - 1) * canale) / colonne
  const bordi: number[] = []
  for (let c = 0; c < colonne; c++) bordi.push(m.x + c * (cw + canale))
  bordi.push(1 - m.x)
  const b = corpoBase * M
  const corpi: number[] = []
  // passi di mezzo grado (come la scala di Bringhurst): fra un corpo e l'altro non c'è un salto che dimezza un titolo
  for (let k = -4; k <= 14; k++) corpi.push(b * Math.pow(scala, k / 2))
  return { m, colonne, canale, bordi, base: (b * 1.4) / H, corpi }
}

let ATTUALE: Gabbia | null = null
/** la gabbia della tavola che si sta impaginando (c'è solo se c'è uno stile di serie) */
export function apriGabbia(W: number, H: number): Gabbia | null {
  const S = stileAttivo()
  ATTUALE = S ? gabbiaDi(W, H, S.scala ?? 1.5, 0.022, S.colonne) : null
  return ATTUALE
}
export const gabbia = () => ATTUALE

/** il corpo della scala più vicino per difetto (così chi rimpicciolisce finché entra non si blocca) */
export function corpoInScala(px: number): number {
  const G = ATTUALE; if (!G || px < G.corpi[0]) return px
  let best = G.corpi[0]
  // un gradino sopra va bene se è di poco (fino al 12%): una scala larga non deve dimezzare i titoli
  for (const c of G.corpi) if (c <= px * 1.12) best = c
  return best
}

/** porta il bordo sinistro di un testo (le lettere, non la tela con il suo margine) sul bordo di colonna più vicino */
export function aColonna(x0: number, pad: number, w: number): number {
  const G = ATTUALE; if (!G) return x0
  const vista = x0 + pad
  let best = vista, d = Infinity
  for (const b of G.bordi.slice(0, -1)) { const dd = Math.abs(b - vista); if (dd < d) { d = dd; best = b } }
  // un testo allineato a destra (che finisce vicino al margine destro) si allinea al bordo destro
  const fine = x0 + w - pad, destro = G.bordi[G.bordi.length - 1]
  // un testo che sta nella metà destra e finisce vicino al margine si allinea a destra; gli altri a sinistra
  if (x0 + w / 2 > 0.55 && Math.abs(fine - destro) < 0.06) return destro - w + pad
  // si sposta di poco: più in là la gabbia non è un aggiustamento, è un'altra impaginazione
  if (d > 0.06) return x0
  return Math.max(0, Math.min(1 - w, best - pad))
}

/** porta la prima riga sulla linea di base, dentro i margini alto e basso */
export function aBase(y0: number, pad: number, h: number): number {
  const G = ATTUALE; if (!G) return y0
  const vista = y0 + pad
  const k = Math.round((vista - G.m.top) / G.base)
  let y = G.m.top + k * G.base - pad
  if (y + h - pad > 1 - G.m.bottom) y -= Math.ceil((y + h - pad - (1 - G.m.bottom)) / G.base) * G.base
  if (y + pad < G.m.top) y = G.m.top - pad
  return y
}

/** la misura: quanto larga (frazione di W) per stare fra 35 e 55 caratteri a riga */
export function misura(sizePx: number, W: number, maxW: number, caratteri = 48): number {
  return Math.min(maxW, (caratteri * 0.5 * sizePx) / W)
}
