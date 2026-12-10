// Il 3D pensato in 2D a strati (come lo sprite stacking): la cosa si affetta in fette orizzontali piatte, ogni fetta è un
// disegno visto dall'alto; impilandole una sopra l'altra, a un passo di distanza, e girandole tutte insieme, la cosa
// sembra solida. Le fette si ricavano da una sola vista di fianco: a ogni altezza la sagoma dà la larghezza, lo spessore
// lo immagina l'abitante (tondo se la cosa è tornita, schiacciato se è una figura), e il colore del bordo della fetta è
// quello dell'immagine in quel punto (davanti), lo stesso un po' più scuro dietro (che non si vede, si immagina).
type Pt = [number, number]
export type Pila = { fette: HTMLCanvasElement[]; D: number; passo: number }

/** affettare: M è la sagoma (N×N), img il disegno o la foto nella stessa griglia */
export function affetta(M: Uint8Array, img: ImageData, N: number, o: { spessore?: number; D?: number } = {}): Pila {
  const D = o.D ?? 96, fette: HTMLCanvasElement[] = []
  let top = N, bot = 0; for (let i = 0; i < N * N; i++) if (M[i]) { const y = (i / N) | 0; top = Math.min(top, y); bot = Math.max(bot, y) }
  // quanto è tornita: il centro delle righe sta su una linea
  const cen: number[] = [], amp: number[] = []; for (let y = top; y <= bot; y++) { let l = -1, r = -1; for (let x = 0; x < N; x++) if (M[y * N + x]) { if (l < 0) l = x; r = x } cen.push(l < 0 ? NaN : (l + r) / 2); amp.push(l < 0 ? 0 : (r - l + 1) / 2) }
  const amax = Math.max(...amp) || 1, cm = cen.filter(v => !isNaN(v)).reduce((s, v, _, a) => s + v / a.length, 0)
  const dev = Math.sqrt(cen.filter(v => !isNaN(v)).reduce((s, v, _, a) => s + (v - cm) ** 2 / a.length, 0)) / amax, sp = o.spessore ?? (dev < 0.08 ? 1 : 0.45)
  const sc = D / (2 * amax * 1.05), d = img.data
  for (let y = top; y <= bot; y++) { const c = document.createElement('canvas'); c.width = c.height = D; fette.push(c)
    const g = c.getContext('2d')!, id = g.createImageData(D, D), row = y * N
    // la fetta di questa altezza: per ogni tratto pieno della riga (una figura può avere più pezzi: due gambe), un'ellisse
    let x = 0; while (x < N) { while (x < N && !M[row + x]) x++; if (x >= N) break; const l = x; while (x < N && M[row + x]) x++; const r = x - 1
      const cx = (l + r) / 2, a = (r - l + 1) / 2, b = Math.max(0.6, dev < 0.08 ? a * sp : Math.min(a, amax * 0.5) * Math.max(sp, 0.85)), oxs = (cx - cm) * sc
      for (let Y = 0; Y < D; Y++) for (let X = 0; X < D; X++) { const u = (X - D / 2 - oxs) / (a * sc), v = (Y - D / 2) / (b * sc); if (u * u + v * v > 1) continue
        // il punto della superficie sopra cui sta: l'angolo attorno all'asse; davanti (v>0) si legge l'immagine, dietro la si riflette
        const t = Math.atan2(u, Math.abs(v) || 1e-6), sx = Math.round(cx + Math.sin(t) * a * Math.min(1, Math.hypot(u, v))), q = (row + Math.max(0, Math.min(N - 1, sx))) * 4, k = (Y * D + X) * 4
        const dentro = 1 - Math.hypot(u, v), f = v > 0 ? 1 : 0.72, buio = dentro > 0.15 ? 0.82 : 1
        id.data[k] = d[q] * f * buio; id.data[k + 1] = d[q + 1] * f * buio; id.data[k + 2] = d[q + 2] * f * buio; id.data[k + 3] = 255 } }
    g.putImageData(id, 0, 0) }
  return { fette, D, passo: 1 }
}

/** disegnare la pila: girata di `giro`, vista da un'altezza `alzo` (0 di fianco, π/2 dall'alto), dal basso in alto */
export function rendiPila(P: Pila, S: number, giro: number, alzo: number, o: { fondo?: string; ombra?: boolean } = {}): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d')!
  if (o.fondo) { g.fillStyle = o.fondo; g.fillRect(0, 0, S, S) }
  const n = P.fette.length, k = S * 0.62 / Math.max(P.D, n * Math.cos(alzo) + P.D * Math.sin(alzo)), squash = Math.max(0.05, Math.sin(alzo)), passo = Math.cos(alzo) * k
  const base = S / 2 + (n * passo) / 2
  if (o.ombra !== false) { g.save(); g.translate(S / 2, base + 4); g.scale(1, squash); g.fillStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.arc(0, 0, P.D * k * 0.45, 0, 7); g.fill(); g.restore() }
  // dal fondo della cosa verso la cima: ogni fetta è più su di un passo, e copre quella sotto
  for (let i = n - 1; i >= 0; i--) { const h = n - 1 - i; g.save(); g.translate(S / 2, base - h * passo); g.scale(1, squash); g.rotate(giro); g.drawImage(P.fette[i], -P.D * k / 2, -P.D * k / 2, P.D * k, P.D * k)
    // e la fetta di sotto si ripete mezzo passo più su, così fra due fette non resta una riga vuota
    g.restore() }
  return c
}
