// Il montaggio del discorso: ogni opera ha la sua sezione (più lunga se è piaciuta di più), con un'animazione che viene da
// come è stata fatta (un disegno a mano si inchiostra davanti a chi guarda: prima i neri, poi i grigi; un lavoro di codice
// respira e scorre; il resto si avvicina piano), e si passa alla successiva come dice il legame (un legame forte si fonde
// nell'altra, una parola in comune passa con una tendina che segue la luce, un salto è un taglio netto). Sotto, la frase
// del discorso si scrive lettera per lettera. Ogni fotogramma è calcolato: il montaggio dà una funzione `fotogramma(t)`.
import type { Discorso } from '../mind/riunione'
export type Montaggio = { durata: number; fotogramma: (g: CanvasRenderingContext2D, t: number) => void; sezioni: { da: number; a: number }[] }

export async function monta(D: Discorso, W: number, H: number, o: { carta: string; inchiostro: string; carattere?: string }): Promise<Montaggio> {
  const imgs = await Promise.all(D.passi.map(p => new Promise<HTMLImageElement>(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(im); im.src = p.opera.img })))
  // la luce di ogni immagine, per l'inchiostratura e per la tendina
  const luci = imgs.map(im => { const c = document.createElement('canvas'), S = 256; c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(im, 0, 0, S, S); const d = g.getImageData(0, 0, S, S).data, L = new Float32Array(S * S); for (let i = 0; i < S * S; i++) L[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255 + ((i * 2654435761) % 1000) / 1000 * 0.08; return { L, S } })
  const durate = D.passi.map(p => 4.5 + Math.min(4, p.peso * 3)), sezioni: { da: number; a: number }[] = []; let t0 = 1.6
  for (const d of durate) { sezioni.push({ da: t0, a: t0 + d }); t0 += d }
  const durata = t0 + 1.5, lato = Math.min(W, H) * 0.86
  const scena = (g: CanvasRenderingContext2D, i: number, u: number, alfa = 1) => { const p = D.passi[i], im = imgs[i], via = p.opera.via ?? ''
    const zoom = 1 + u * 0.08, x = (W - lato * zoom) / 2, y = (H - lato * zoom) / 2 - H * 0.05
    g.globalAlpha = alfa
    if (via === 'amano' || via === 'misto') { // si inchiostra: la soglia di luce sale col tempo (prima i neri)
      const { L, S } = luci[i], c = document.createElement('canvas'); c.width = c.height = S; const cg = c.getContext('2d')!; cg.drawImage(im, 0, 0, S, S); const d = cg.getImageData(0, 0, S, S), soglia = Math.min(1.1, u * 1.8)
      for (let k = 0; k < S * S; k++) if (L[k] > soglia) d.data[k * 4 + 3] = 0; cg.putImageData(d, 0, 0); g.drawImage(c, x, y, lato * zoom, lato * zoom) }
    else if (via === 'astratto' || via === 'figura') { // respira e scorre
      const s = 1.05 + 0.05 * Math.sin(u * Math.PI * 2), dx = Math.sin(u * 3) * lato * 0.03; g.drawImage(im, x - (s - 1) * lato / 2 + dx, y - (s - 1) * lato / 2, lato * s * zoom, lato * s * zoom) }
    else g.drawImage(im, x, y, lato * zoom, lato * zoom)
    g.globalAlpha = 1 }
  const scritta = (g: CanvasRenderingContext2D, testo: string, u: number) => { const n = Math.floor(testo.length * Math.min(1, u * 2.2)), righe: string[] = []; let riga = ''
    g.font = `${Math.round(W * 0.042)}px ${o.carattere ?? 'Georgia, serif'}`
    for (const p of testo.slice(0, n).split(' ')) { if (g.measureText(riga + ' ' + p).width > W * 0.84) { righe.push(riga); riga = p } else riga = riga ? riga + ' ' + p : p } righe.push(riga)
    g.fillStyle = o.inchiostro; righe.forEach((r, k) => g.fillText(r, W * 0.08, H * 0.82 + k * W * 0.055)) }
  const fotogramma = (g: CanvasRenderingContext2D, t: number) => {
    g.fillStyle = o.carta; g.fillRect(0, 0, W, H)
    if (t < 1.6) { g.fillStyle = o.inchiostro; g.font = `${Math.round(W * 0.075)}px ${o.carattere ?? 'Georgia, serif'}`; g.globalAlpha = Math.min(1, t); g.fillText(`«${D.titolo}»`, W * 0.08, H * 0.45); g.globalAlpha = 1; return }
    const i = sezioni.findIndex(s => t >= s.da && t < s.a)
    if (i < 0) { g.fillStyle = o.inchiostro; g.font = `${Math.round(W * 0.05)}px ${o.carattere ?? 'Georgia, serif'}`; g.globalAlpha = Math.max(0, 1 - (t - sezioni[sezioni.length - 1].a)); g.fillText(D.passi.map(p => p.opera.nome).join(' · '), W * 0.08, H * 0.5); g.globalAlpha = 1; return }
    const s = sezioni[i], u = (t - s.da) / (s.a - s.da), passo = D.passi[i]
    // il passaggio dalla sezione prima, nei primi 0.8 secondi, come dice il legame
    const tr = (t - s.da) / 0.8
    if (i > 0 && tr < 1) { const forte = !passo.legame.startsWith('da '), comune = passo.legame.includes('si toccano')
      if (!forte) { scena(g, i, u); if (tr < 0.15) { g.fillStyle = o.inchiostro; g.globalAlpha = 0.6; g.fillRect(0, 0, W, H); g.globalAlpha = 1 } }
      else if (comune) { scena(g, i - 1, 1); g.save(); g.beginPath(); g.rect(0, 0, W * tr, H); g.clip(); g.fillStyle = o.carta; g.fillRect(0, 0, W, H); scena(g, i, u); g.restore() }
      else { scena(g, i - 1, 1, 1 - tr); scena(g, i, u, tr) } }
    else scena(g, i, u)
    scritta(g, passo.frase, u) }
  return { durata, fotogramma, sezioni }
}
