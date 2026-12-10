// La tavola a strati. Un'opera non è un gesto solo: è un foglio dove i gesti si posano uno sull'altro, giorno dopo giorno.
// Gli ingredienti vengono dal lavoro dell'abitante (i suoi campi di codice, le sue figure disegnate a mano, le parole della
// sua ricerca, le trame che ha visto); la tavola li stratifica con i gesti di chi compone su carta: un campo di fondo,
// una figura grande che fa da finestra (dentro, il codice), figure più piccole ripetute o spostate, segni di misura e di
// registro, una fascia di testo, timbri, velature in moltiplica o in luce. Quanti strati, quanto vuoto, quanto contrasto,
// che diagonali: lo decide il suo gusto. Ogni strato aggiunto lascia traccia (non si cancella quello che c'era).
export type Ingrediente = { tipo: 'campo' | 'figura' | 'parola' | 'trama'; cv?: HTMLCanvasElement; testo?: string; peso?: number }
export type Strato = { gesto: string; dice: string }

const hexRgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
/** la sagoma di una figura disegnata (dove c'è inchiostro o colore, chiusa): per usarla come finestra */
function sagomaDi(cv: HTMLCanvasElement, S: number): HTMLCanvasElement {
  const m = document.createElement('canvas'); m.width = m.height = S; const g = m.getContext('2d', { willReadFrequently: true })!; g.drawImage(cv, 0, 0, S, S)
  const d = g.getImageData(0, 0, S, S), a = d.data, fondo = [a[0], a[1], a[2]]
  for (let i = 0; i < S * S; i++) { const dd = Math.abs(a[i * 4] - fondo[0]) + Math.abs(a[i * 4 + 1] - fondo[1]) + Math.abs(a[i * 4 + 2] - fondo[2]); const on = dd > 40 && a[i * 4 + 3] > 20; a[i * 4] = a[i * 4 + 1] = a[i * 4 + 2] = 0; a[i * 4 + 3] = on ? 255 : 0 }
  g.putImageData(d, 0, 0); g.filter = 'blur(3px)'; g.drawImage(m, 0, 0); g.filter = 'none'
  const e = g.getImageData(0, 0, S, S); for (let i = 0; i < S * S; i++) e.data[i * 4 + 3] = e.data[i * 4 + 3] > 60 ? 255 : 0; g.putImageData(e, 0, 0); return m
}

export function stratifica(ing: Ingrediente[], gusto: Record<string, number>, tav: string[], S: number, r: () => number, o: { titolo?: string } = {}): { cv: HTMLCanvasElement; strati: Strato[] } {
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d')!, strati: Strato[] = []
  const gu = (k: string, d = 0.5) => gusto[k] ?? d, carta = tav[tav.length - 1], inchiostro = tav[0], campi = ing.filter(i => i.tipo === 'campo' && i.cv), figure = ing.filter(i => i.tipo === 'figura' && i.cv), parole = ing.filter(i => i.tipo === 'parola' && i.testo), trame = ing.filter(i => i.tipo === 'trama' && i.cv)
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)]
  const nStrati = 4 + Math.round(gu('densita') * 5 + gu('complessita') * 3 - gu('vuoto') * 2)
  // 1. la carta, e un campo di fondo (un codice suo, in grande, spento o acceso secondo il contrasto)
  g.fillStyle = carta; g.fillRect(0, 0, S, S)
  if (campi.length && r() < 0.4 + gu('densita') * 0.5) { const c = pick(campi)!; g.globalAlpha = 0.25 + gu('contrasto') * 0.4; g.drawImage(c.cv!, 0, 0, S, S); g.globalAlpha = 1; strati.push({ gesto: 'campo', dice: 'un campo di codice come fondo' }) }
  // 2. la griglia di misura (righe sottili, a passo regolare o sbilanciato) e i segni di registro agli angoli
  if (r() < 0.3 + gu('terzi') * 0.6) { const n = 3 + Math.floor(r() * 6), sbil = gu('squilibrio'); g.strokeStyle = inchiostro; g.globalAlpha = 0.18; g.lineWidth = 1
    for (let i = 1; i < n; i++) { const x = S * Math.pow(i / n, 1 + (r() - 0.5) * sbil); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, S); g.stroke(); if (r() < 0.6) { g.beginPath(); g.moveTo(0, x); g.lineTo(S, x); g.stroke() } }
    g.globalAlpha = 0.7; for (const [x, y] of [[S * 0.04, S * 0.04], [S * 0.96, S * 0.04], [S * 0.04, S * 0.96], [S * 0.96, S * 0.96]]) { g.beginPath(); g.moveTo(x - 8, y); g.lineTo(x + 8, y); g.moveTo(x, y - 8); g.lineTo(x, y + 8); g.stroke(); g.beginPath(); g.arc(x, y, 4, 0, 7); g.stroke() }
    g.globalAlpha = 1; strati.push({ gesto: 'griglia', dice: `una griglia di ${n} campi e i segni di registro` }) }
  // 3. la figura grande come finestra: dentro, un campo di codice (la figura è fatta della sua materia)
  const grande = figure.length ? pick(figure)! : null
  if (grande && campi.length) { const lato = S * (0.55 + gu('densita') * 0.3), x = (S - lato) * (gu('terzi') > 0.55 ? (r() < 0.5 ? 0.15 : 0.85) : 0.5), y = (S - lato) * (0.3 + r() * 0.4), ang = (r() - 0.5) * gu('diagonali') * 0.5
    const fin = document.createElement('canvas'); fin.width = fin.height = Math.round(lato); const fg = fin.getContext('2d')!; fg.drawImage(pick(campi)!.cv!, 0, 0, fin.width, fin.height); fg.globalCompositeOperation = 'destination-in'; fg.drawImage(sagomaDi(grande.cv!, fin.width), 0, 0)
    g.save(); g.translate(x + lato / 2, y + lato / 2); g.rotate(ang); g.drawImage(fin, -lato / 2, -lato / 2); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.85; g.drawImage(grande.cv!, -lato / 2, -lato / 2, lato, lato); g.restore(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'
    strati.push({ gesto: 'finestra', dice: 'la figura grande, fatta della materia del codice' }) }
  // 4. figure più piccole: ripetute in fila, sparse, o una sola che esce dal foglio; in moltiplica (si sovrappongono come inchiostri)
  for (let k = 0; k < Math.min(figure.length + 1, Math.round(nStrati / 2)); k++) { const f = pick(figure); if (!f) break
    const modo = r(); g.globalCompositeOperation = 'multiply'
    if (modo < 0.35) { const n = 3 + Math.floor(r() * 5), lato = S / (n + 0.5), y = S * (0.1 + r() * 0.75); for (let i = 0; i < n; i++) { g.globalAlpha = 0.5 + 0.5 * ((i + 1) / n); g.drawImage(f.cv!, S * 0.03 + i * lato * (0.9 + r() * 0.2), y - lato / 2, lato, lato) } strati.push({ gesto: 'ripetizione', dice: `la figura ripetuta ${n} volte, come una sequenza` }) }
    else if (modo < 0.7) { const n = 2 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const lato = S * (0.12 + r() * 0.25); g.save(); g.translate(r() * S, r() * S); g.rotate((r() - 0.5) * gu('diagonali') * 1.5); g.globalAlpha = 0.6 + r() * 0.4; g.drawImage(f.cv!, -lato / 2, -lato / 2, lato, lato); g.restore() } strati.push({ gesto: 'sparse', dice: `${n} figure sparse, girate` }) }
    else { const lato = S * (0.9 + r() * 0.5); g.globalAlpha = 0.4; g.drawImage(f.cv!, S - lato * (0.4 + r() * 0.3), S - lato * (0.5 + r() * 0.3), lato, lato); strati.push({ gesto: 'fuori', dice: 'una figura enorme che esce dal foglio' }) }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over' }
  // 5. la trama: una fascia o una toppa di quello che ha visto, in luce o in moltiplica
  if (trame.length && r() < 0.3 + gu('densita') * 0.6) { const t = pick(trame)!, w = S * (0.2 + r() * 0.5), h = S * (0.05 + r() * 0.25), x = r() * (S - w), y = r() * (S - h)
    g.globalCompositeOperation = r() < 0.5 ? 'multiply' : 'screen'; g.globalAlpha = 0.7; g.drawImage(t.cv!, 0, 0, t.cv!.width, t.cv!.height * h / w, x, y, w, h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; strati.push({ gesto: 'toppa', dice: 'una toppa di trama' }) }
  // 6. i colori: una o due campiture piatte della tavolozza, in moltiplica (come una stampa a più passaggi)
  for (let k = 0; k < Math.round(gu('saturazione') * 2 + r()); k++) { const c = hexRgb(tav[1 + Math.floor(r() * Math.max(1, tav.length - 2))] ?? inchiostro); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgba(${c.join(',')},${0.35 + gu('contrasto') * 0.3})`
    if (r() < 0.5) { g.beginPath(); g.arc(r() * S, r() * S, S * (0.08 + r() * 0.25), 0, 7); g.fill() } else { const w = S * (0.1 + r() * 0.6); g.fillRect(r() * (S - w), r() * S * 0.8, w, S * (0.04 + r() * 0.3)) }
    g.globalCompositeOperation = 'source-over'; strati.push({ gesto: 'campitura', dice: 'una campitura di colore in sovrapposizione' }) }
  // 7. le parole: una fascia di testo (il titolo grande, frasi piccole della ricerca), dritta o in diagonale
  if (parole.length || o.titolo) { g.fillStyle = inchiostro; const ttl = o.titolo ?? parole[0].testo!
    g.font = `${Math.round(S * (0.06 + gu('contrasto') * 0.06))}px Georgia, serif`; g.save(); g.translate(S * 0.06, S * (r() < 0.5 ? 0.12 : 0.9)); g.rotate(gu('diagonali') > 0.6 ? -0.08 : 0); g.fillText(ttl.slice(0, 40), 0, 0); g.restore()
    g.font = `${Math.round(S * 0.022)}px Georgia, serif`; parole.slice(0, 4).forEach((p, i) => { g.globalAlpha = 0.75; g.fillText(p.testo!.slice(0, 70), S * 0.06, S * (0.2 + i * 0.035) + (r() < 0.5 ? S * 0.55 : 0)) }); g.globalAlpha = 1
    strati.push({ gesto: 'testo', dice: 'il titolo e qualche frase della ricerca' }) }
  // 8. i segni a mano sopra tutto: qualche tratto, freccia o cerchio che collega (il pensiero di chi compone)
  g.strokeStyle = inchiostro; g.lineWidth = 1.4; for (let k = 0; k < Math.round(gu('complessita') * 4); k++) { g.globalAlpha = 0.6; g.beginPath(); const x = r() * S, y = r() * S; if (r() < 0.5) { g.arc(x, y, S * (0.03 + r() * 0.08), 0, 7) } else { g.moveTo(x, y); g.quadraticCurveTo(r() * S, r() * S, r() * S, r() * S) } g.stroke() } g.globalAlpha = 1
  if (gu('complessita') > 0.3) strati.push({ gesto: 'segni', dice: 'segni a mano che collegano' })
  return { cv, strati }
}
