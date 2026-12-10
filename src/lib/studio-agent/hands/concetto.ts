// La tavola di un concetto. Non si mettono insieme pezzi a caso: ogni elemento sta lì per quello che vuol dire.
// Il soggetto è quello su cui l'abitante ha lavorato (la sua versione migliore, disegnata a mano); un altro disegno suo si
// posa dove ha senso rispetto al soggetto (la rosa nella mano: dove le dita si attaccano al palmo, cioè dove le parti
// libere della figura si uniscono al corpo); uno shader dà al soggetto materia e luce (dentro la sua sagoma, e un alone
// attorno); lo sfondo è un campo del suo codice, spento, nei colori del concetto; un'opera astratta sua che si associa
// fa da aura dietro; il testo parla del soggetto; un filtro chiude. Restituisce anche dove sta ogni cosa, per animarla.
import type { Parti } from './parti'
type Pt = [number, number]
export type Elemento = { cv: HTMLCanvasElement; P: Parti }
export type Posti = { soggetto: { x: number; y: number; lato: number }; presa: Pt; oggetto?: { x: number; y: number; lato: number; ang: number } }

const mascheraDi = (P: Parti, lato: number) => { const N = P.N, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d')!, id = g.createImageData(N, N); for (let i = 0; i < N * N; i++) if (P.M[i]) id.data[i * 4 + 3] = 255; g.putImageData(id, 0, 0)
  const o = document.createElement('canvas'); o.width = o.height = Math.round(lato); const og = o.getContext('2d')!; og.filter = 'blur(1px)'; og.drawImage(c, 0, 0, o.width, o.height); return o }

/** dove si tiene una cosa: il punto dove le parti libere (le dita) si attaccano al corpo (il palmo), nella griglia della figura */
export function presaDi(P: Parti): Pt {
  const libere = P.parti.filter(p => p.madre === P.radice && p.giunto)
  if (libere.length) { const g = libere.reduce((s, p) => [s[0] + p.giunto![0], s[1] + p.giunto![1]] as Pt, [0, 0] as Pt); return [g[0] / libere.length, g[1] / libere.length] }
  return P.parti[P.radice].c
}

export function tavolaDiConcetto(o: { soggetto: Elemento; oggetto?: Elemento; campo?: HTMLCanvasElement; astratto?: HTMLCanvasElement; testo: string; titolo: string; tav: string[]; gusto: Record<string, number>; S: number; r: () => number; t?: number }): { cv: HTMLCanvasElement; posti: Posti; dice: string[] } {
  const { S, r, tav } = o, gu = (k: string) => o.gusto[k] ?? 0.5, carta = tav[tav.length - 1], inchiostro = tav[0], t = o.t ?? 1, dice: string[] = []
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d')!
  // lo sfondo: il campo del suo codice, sfocato e schiarito verso la carta (non deve gridare)
  g.fillStyle = carta; g.fillRect(0, 0, S, S)
  if (o.campo) { g.filter = `blur(${Math.round(S * 0.012)}px)`; g.globalAlpha = 0.35 + gu('contrasto') * 0.25; g.drawImage(o.campo, 0, 0, S, S); g.filter = 'none'; g.globalAlpha = 1; dice.push('come sfondo un campo del mio codice, spento') }
  // il soggetto: grande, sui terzi o al centro
  const lato = S * (0.62 + gu('densita') * 0.12), sx = (S - lato) * (gu('terzi') > 0.55 ? 0.3 : 0.5), sy = (S - lato) * 0.55, N = o.soggetto.P.N, k = lato / N
  // l'aura: l'opera astratta dietro il soggetto, sfumata in tondo
  if (o.astratto) { const a = document.createElement('canvas'); a.width = a.height = Math.round(lato * 1.3); const ag = a.getContext('2d')!; ag.drawImage(o.astratto, 0, 0, a.width, a.height); ag.globalCompositeOperation = 'destination-in'; const gr = ag.createRadialGradient(a.width / 2, a.height / 2, a.width * 0.1, a.width / 2, a.height / 2, a.width / 2); gr.addColorStop(0, 'rgba(0,0,0,0.95)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); ag.fillStyle = gr; ag.fillRect(0, 0, a.width, a.height)
    g.globalAlpha = 0.55 + 0.25 * Math.sin(t * Math.PI); g.drawImage(a, sx - lato * 0.15, sy - lato * 0.15); g.globalAlpha = 1; dice.push('dietro, come un\'aura, una mia opera astratta che ci sta') }
  // l'alone del soggetto (la sua sagoma, sfocata, nel colore caldo) e la materia: lo shader dentro la sagoma
  const M = mascheraDi(o.soggetto.P, lato)
  { const h = document.createElement('canvas'); h.width = h.height = M.width; const hg = h.getContext('2d')!; hg.drawImage(M, 0, 0); hg.globalCompositeOperation = 'source-in'; hg.fillStyle = tav[2] ?? tav[1]; hg.fillRect(0, 0, h.width, h.height)
    g.filter = `blur(${Math.round(S * 0.025)}px)`; g.globalAlpha = 0.6; g.drawImage(h, sx, sy); g.filter = 'none'; g.globalAlpha = 1 }
  if (o.campo) { const m = document.createElement('canvas'); m.width = m.height = M.width; const mg = m.getContext('2d')!; mg.drawImage(o.campo, 0, 0, m.width, m.height); mg.globalCompositeOperation = 'destination-in'; mg.drawImage(M, 0, 0)
    g.globalAlpha = 0.5; g.drawImage(m, sx, sy); g.globalAlpha = 1; dice.push('dentro la figura, la materia del codice') }
  g.globalCompositeOperation = 'multiply'; g.drawImage(o.soggetto.cv, sx, sy, lato, lato); g.globalCompositeOperation = 'source-over'
  // l'oggetto, dove si tiene: la presa, nella tavola
  const pr = presaDi(o.soggetto.P), presa: Pt = [sx + pr[0] * k, sy + pr[1] * k], posti: Posti = { soggetto: { x: sx, y: sy, lato }, presa }
  if (o.oggetto) { const lo = lato * (0.42 + gu('squilibrio') * 0.15), ang = -0.25 + (r() - 0.5) * 0.3, ON = o.oggetto.P.N
    // il gambo (il fondo della sua sagoma) va sulla presa; l'oggetto entra dal basso con l'animazione (t)
    let bot = 0, cx = 0, n = 0; for (let i = 0; i < ON * ON; i++) if (o.oggetto.P.M[i]) { const y = (i / ON) | 0; bot = Math.max(bot, y); cx += i % ON; n++ } cx /= Math.max(1, n)
    const ko = lo / ON, ox = presa[0] - cx * ko, oy = presa[1] - bot * ko + (1 - Math.min(1, t * 1.5)) * S * 0.3
    g.save(); g.translate(presa[0], presa[1]); g.rotate(ang); g.translate(-presa[0], -presa[1]); g.globalAlpha = Math.min(1, t * 2); g.globalCompositeOperation = 'multiply'; g.drawImage(o.oggetto.cv, ox, oy, lo, lo); g.restore(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'
    posti.oggetto = { x: ox, y: oy, lato: lo, ang }; dice.push('l\'altra cosa che ho disegnato la metto dove la mano la tiene') }
  // il testo: il titolo grande, e la frase sul soggetto
  g.fillStyle = inchiostro; g.font = `italic ${Math.round(S * 0.07)}px Georgia, serif`; g.fillText(o.titolo, S * 0.07, S * 0.11)
  g.font = `${Math.round(S * 0.028)}px Georgia, serif`; const righe: string[] = []; let riga = ''
  for (const w of o.testo.split(' ')) { if (g.measureText(riga + ' ' + w).width > S * 0.82) { righe.push(riga); riga = w } else riga = riga ? riga + ' ' + w : w } righe.push(riga)
  righe.slice(0, 4).forEach((x, i) => g.fillText(x, S * 0.07, S * (0.88 + i * 0.038)))
  // il filtro: grana e un velo ai bordi
  const d = g.getImageData(0, 0, S, S); for (let i = 0; i < S * S; i++) { const x = i % S, y = (i / S) | 0, v = 1 - 0.25 * Math.pow(Math.hypot(x / S - 0.5, y / S - 0.5) * 1.4, 2), n2 = (r() - 0.5) * 14; for (let q = 0; q < 3; q++) d.data[i * 4 + q] = Math.max(0, Math.min(255, d.data[i * 4 + q] * v + n2)) } g.putImageData(d, 0, 0)
  return { cv, posti, dice }
}
