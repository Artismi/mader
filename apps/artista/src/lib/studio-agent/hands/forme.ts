/**
 * Capire una forma qualsiasi, senza schemi scritti per le singole cose. Ogni cosa è fatta di PARTI A TUBO (i cilindri
 * generalizzati di Binford e Marr): un asse, anche curvo, e una larghezza che cambia lungo l'asse. Un vaso è un tubo dritto con
 * due tubi piccoli per le anse; un albero è un tubo che si ramifica; un cavallo è un corpo con quattro zampe, un collo, una testa.
 *  1. lo SCHELETRO: l'asse centrale della sagoma (assottigliamento di Zhang-Suen), ripulito dai rametti corti;
 *  2. le PARTI: ogni ramo dello scheletro, tra due incroci o un incrocio e una punta, con l'asse ordinato e la larghezza misurata
 *     (la distanza dal bordo) punto per punto, lisciati;
 *  3. le SIMMETRIE, trovate e non dichiarate: speculare a qualsiasi angolo, rotazionale; quelle forti correggono la foto;
 *  4. il DISEGNO: ogni parte rifatta come un tubo col suo volume, la luce da un lato;
 *  5. il GIOCO: la caricatura dei profili, piegare gli assi, scambiare parti tra cose diverse, rompere una simmetria, ripetere.
 */
type Pt = [number, number]
export type Tubo = { asse: Pt[]; larghezza: number[] }
export type Forma = { tubi: Tubo[]; simmetria: { tipo: 'speculare' | 'rotazionale' | 'nessuna'; angolo: number; ordine: number; valore: number }; cx: number; cy: number; N: number }

function distanza(M: Uint8Array, N: number): Float32Array {
  const D = new Float32Array(N * N); for (let i = 0; i < N * N; i++) D[i] = M[i] ? 1e9 : 0
  const v = (x: number, y: number) => x < 0 || y < 0 || x >= N || y >= N ? 0 : D[y * N + x]
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (D[i]) D[i] = Math.min(D[i], v(x - 1, y) + 1, v(x, y - 1) + 1, v(x - 1, y - 1) + 1.414, v(x + 1, y - 1) + 1.414) }
  for (let y = N - 1; y >= 0; y--) for (let x = N - 1; x >= 0; x--) { const i = y * N + x; if (D[i]) D[i] = Math.min(D[i], v(x + 1, y) + 1, v(x, y + 1) + 1, v(x + 1, y + 1) + 1.414, v(x - 1, y + 1) + 1.414) }
  return D
}
/** assottigliare fino all'asse (Zhang-Suen) */
function scheletro(M: Uint8Array, N: number): Uint8Array {
  const S = Uint8Array.from(M), nb = (i: number) => { const x = i % N, y = (i / N) | 0, g = (dx: number, dy: number) => { const X = x + dx, Y = y + dy; return X < 0 || Y < 0 || X >= N || Y >= N ? 0 : S[Y * N + X] }; return [g(0, -1), g(1, -1), g(1, 0), g(1, 1), g(0, 1), g(-1, 1), g(-1, 0), g(-1, -1)] }
  for (let cambiato = true, giro = 0; cambiato && giro < 200; giro++) { cambiato = false
    for (const passo of [0, 1]) { const via: number[] = []
      for (let i = 0; i < N * N; i++) { if (!S[i]) continue; const p = nb(i), B = p.reduce((a, b) => a + b, 0); if (B < 2 || B > 6) continue
        let A = 0; for (let k = 0; k < 8; k++) if (!p[k] && p[(k + 1) % 8]) A++; if (A !== 1) continue
        if (passo === 0 ? (p[0] * p[2] * p[4] === 0 && p[2] * p[4] * p[6] === 0) : (p[0] * p[2] * p[6] === 0 && p[0] * p[4] * p[6] === 0)) via.push(i) }
      for (const i of via) S[i] = 0; if (via.length) cambiato = true } }
  return S
}
const vicini8 = (S: Uint8Array, N: number, i: number) => { const x = i % N, y = (i / N) | 0, out: number[] = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < N && Y < N && S[Y * N + X]) out.push(Y * N + X) } return out }

/** le simmetrie: speculare a ogni angolo e rotazionale, misurate come sovrapposizione della sagoma con se stessa trasformata */
function simmetrie(M: Uint8Array, N: number, cx: number, cy: number): Forma['simmetria'] {
  const pts: number[] = []; for (let i = 0; i < N * N; i++) if (M[i]) pts.push(i)
  const prova = (f: (x: number, y: number) => Pt) => { let ok = 0; for (let k = 0; k < pts.length; k += 3) { const i = pts[k], [X, Y] = f(i % N - cx, ((i / N) | 0) - cy), x = Math.round(X + cx), y = Math.round(Y + cy); if (x >= 0 && y >= 0 && x < N && y < N && M[y * N + x]) ok++ } return ok / Math.ceil(pts.length / 3) }
  let best: Forma['simmetria'] = { tipo: 'nessuna', angolo: 0, ordine: 1, valore: 0 }
  for (let a = 0; a < 180; a += 5) { const t = a * Math.PI / 180, c = Math.cos(2 * t), s = Math.sin(2 * t), v = prova((x, y) => [x * c + y * s, x * s - y * c]); if (v > best.valore) best = { tipo: 'speculare', angolo: t, ordine: 2, valore: v } }
  for (const k of [3, 4, 5, 6, 8]) { const t = 2 * Math.PI / k, c = Math.cos(t), s = Math.sin(t), v = prova((x, y) => [x * c - y * s, x * s + y * c]); if (v > best.valore + 0.02) best = { tipo: 'rotazionale', angolo: 0, ordine: k, valore: v } }
  return best
}

/** capire la forma di una sagoma: simmetria (e correzione se forte), scheletro, tubi */
export function capisci(M0: Uint8Array, N: number): Forma {
  let n = 0, sx = 0, sy = 0; for (let i = 0; i < N * N; i++) if (M0[i]) { n++; sx += i % N; sy += (i / N) | 0 }
  const cx = sx / Math.max(1, n), cy = sy / Math.max(1, n), sim = simmetrie(M0, N, cx, cy)
  // la correzione: una simmetria forte (sopra il 85%) vuol dire che le differenze sono della foto, non della cosa
  let M = M0
  if (sim.valore > 0.85) { M = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) { if (!M0[i]) continue; const x = i % N - cx, y = ((i / N) | 0) - cy
      const altre: Pt[] = sim.tipo === 'speculare' ? [[x * Math.cos(2 * sim.angolo) + y * Math.sin(2 * sim.angolo), x * Math.sin(2 * sim.angolo) - y * Math.cos(2 * sim.angolo)]] : Array.from({ length: sim.ordine - 1 }, (_, k) => { const t = 2 * Math.PI * (k + 1) / sim.ordine; return [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)] as Pt })
      let voti = 1; for (const [X, Y] of altre) { const xx = Math.round(X + cx), yy = Math.round(Y + cy); if (xx >= 0 && yy >= 0 && xx < N && yy < N && M0[yy * N + xx]) voti++ }
      if (voti * 2 > altre.length + 1) M[i] = 1 }
    // e quello che manca da una parte si prende dall'altra
    const M2 = Uint8Array.from(M); for (let i = 0; i < N * N; i++) { if (!M[i]) continue; const x = i % N - cx, y = ((i / N) | 0) - cy; if (sim.tipo === 'speculare') { const X = x * Math.cos(2 * sim.angolo) + y * Math.sin(2 * sim.angolo), Y = x * Math.sin(2 * sim.angolo) - y * Math.cos(2 * sim.angolo), xx = Math.round(X + cx), yy = Math.round(Y + cy); if (xx >= 0 && yy >= 0 && xx < N && yy < N) M2[yy * N + xx] = 1 } } M = M2 }
  const D = distanza(M, N), S = scheletro(M, N)
  // via i rametti corti (le punte che finiscono presto: dentini del bordo)
  const minimo = Math.max(4, Math.sqrt(n) * 0.12)
  for (let giro = 0; giro < 3; giro++) { for (let i = 0; i < N * N; i++) { if (!S[i] || vicini8(S, N, i).length !== 1) continue
      const via = [i]; let prev = -1, cur = i; while (via.length <= minimo) { const nx = vicini8(S, N, cur).filter(j => j !== prev && !via.includes(j)); if (nx.length !== 1) break; prev = cur; cur = nx[0]; if (vicini8(S, N, cur).length > 2) break; via.push(cur) }
      if (via.length <= minimo) for (const j of via) S[j] = 0 } }
  // i tubi: si percorre lo scheletro da un nodo (punta o incrocio) al successivo
  const nodo = (i: number) => vicini8(S, N, i).length !== 2, fatto = new Set<string>(), tubi: Tubo[] = []
  for (let i = 0; i < N * N; i++) { if (!S[i] || !nodo(i)) continue
    for (const j0 of vicini8(S, N, i)) { const key = `${Math.min(i, j0)}-${Math.max(i, j0)}`; if (fatto.has(key)) continue
      const cam = [i, j0]; fatto.add(key); let prev = i, cur = j0
      while (!nodo(cur)) { const nx = vicini8(S, N, cur).filter(j => j !== prev); if (!nx.length) break; prev = cur; cur = nx[0]; fatto.add(`${Math.min(prev, cur)}-${Math.max(prev, cur)}`); cam.push(cur); if (cam.length > N * 4) break }
      if (cam.length < 3) continue
      // asse e larghezza, lisciati
      const asse = cam.map(k => [k % N, (k / N) | 0] as Pt), lar = cam.map(k => D[k])
      const lis = <T extends number | Pt>(a: T[], w = 3): T[] => a.map((_, q) => { const f = a.slice(Math.max(0, q - w), q + w + 1); return (typeof f[0] === 'number' ? (f as number[]).reduce((s, v) => s + v, 0) / f.length : [(f as Pt[]).reduce((s, v) => s + v[0], 0) / f.length, (f as Pt[]).reduce((s, v) => s + v[1], 0) / f.length]) as T })
      tubi.push({ asse: lis(asse), larghezza: lis(lar, 4) }) } }
  // se lo scheletro è un punto solo (una forma tonda), un tubo corto al centro
  if (!tubi.length) tubi.push({ asse: [[cx, cy - 1], [cx, cy + 1]], larghezza: [D[Math.round(cy) * N + Math.round(cx)], D[Math.round(cy) * N + Math.round(cx)]] })
  return { tubi, simmetria: sim, cx, cy, N }
}

/** disegnare la forma capita: ogni tubo come una fila di dischi con la luce da un lato (il volume), poi il contorno */
export function disegnaForma(F: Forma, S: number, colore: string, o: { luce?: number; scuro?: string; chiaro?: string } = {}): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d')!, k = S / F.N, lx = Math.cos(o.luce ?? -2.3), ly = Math.sin(o.luce ?? -2.3)
  // prima la sagoma intera di un colore (così le giunture sono piene), poi il volume
  const dischi = (r0: number) => { for (const T of F.tubi) for (let i = 0; i < T.asse.length; i++) { const [x, y] = T.asse[i], r = Math.max(0.8, T.larghezza[i]) * k + r0; g.beginPath(); g.arc(x * k, y * k, r, 0, Math.PI * 2); g.fill() } }
  g.fillStyle = '#141414'; dischi(1.2); g.fillStyle = o.scuro ?? colore; dischi(0)
  for (const T of F.tubi) for (let i = 0; i < T.asse.length; i += 1) { const [x, y] = T.asse[i], r = Math.max(0.8, T.larghezza[i]) * k
    const gr = g.createRadialGradient(x * k + lx * r * 0.45, y * k + ly * r * 0.45, r * 0.05, x * k, y * k, r); gr.addColorStop(0, o.chiaro ?? colore); gr.addColorStop(0.55, colore); gr.addColorStop(1, (o.scuro ?? colore) + '00'); g.fillStyle = gr; g.beginPath(); g.arc(x * k, y * k, r * 0.92, 0, Math.PI * 2); g.fill() }
  return cv
}

// ── il gioco, generale: le stesse mosse per qualunque cosa ──
const clona = (F: Forma): Forma => ({ ...F, tubi: F.tubi.map(t => ({ asse: t.asse.map(p => [...p] as Pt), larghezza: [...t.larghezza] })) })
/** la caricatura: dove un tubo è più largo della sua media lo diventa ancora di più, dove è stretto si stringe */
export function caricaturaForma(F: Forma, quanto: number): Forma { const G = clona(F); for (const t of G.tubi) { const m = t.larghezza.reduce((a, b) => a + b, 0) / t.larghezza.length; t.larghezza = t.larghezza.map(w => Math.max(0.6, m + (w - m) * (1 + quanto * 2))) } return G }
/** piegare: gli assi si curvano attorno al centro, come se la cosa si torcesse */
export function piegaForma(F: Forma, quanto: number): Forma { const G = clona(F); for (const t of G.tubi) t.asse = t.asse.map(([x, y]) => { const dy = (y - F.cy) / F.N; return [x + Math.sin(dy * Math.PI * 2) * quanto * F.N * 0.12, y] as Pt }); return G }
/** innestare: i tubi più lunghi di un'altra cosa attaccati a questa (le zampe di un cavallo a un vaso) */
export function innesta(F: Forma, A: Forma, quanti = 2): Forma { const G = clona(F), lunghi = A.tubi.slice().sort((a, b) => b.asse.length - a.asse.length).slice(1, 1 + quanti)
  for (const t of lunghi) { const [ax, ay] = t.asse[0], sc = 0.8; G.tubi.push({ asse: t.asse.map(([x, y]) => [F.cx + (x - ax) * sc + (F.tubi[0]?.asse[0][0] ?? F.cx) - F.cx, F.cy + (y - ay) * sc] as Pt), larghezza: t.larghezza.map(w => w * sc) }) } return G }
/** ripetere attorno al centro: una simmetria rotazionale che la cosa non aveva */
export function ruotaForma(F: Forma, ordine: number): Forma { const G = clona(F); for (let k = 1; k < ordine; k++) { const a = 2 * Math.PI * k / ordine; for (const t of F.tubi) G.tubi.push({ asse: t.asse.map(([x, y]) => [F.cx + (x - F.cx) * Math.cos(a) - (y - F.cy) * Math.sin(a), F.cy + (x - F.cx) * Math.sin(a) + (y - F.cy) * Math.cos(a)] as Pt), larghezza: [...t.larghezza] }) } for (const t of G.tubi) t.larghezza = t.larghezza.map(w => w * 0.6); return G }
