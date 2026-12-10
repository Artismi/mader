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
export function scheletro(M: Uint8Array, N: number): Uint8Array {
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
/** quante volte si passa da vuoto a pieno girando attorno a un punto dello scheletro: 1 punta, 2 linea, 3+ incrocio */
export function attraversa(S: Uint8Array, N: number, i: number): number { const x = i % N, y = (i / N) | 0, g = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]].map(([dx, dy]) => { const X = x + dx, Y = y + dy; return X >= 0 && Y >= 0 && X < N && Y < N && S[Y * N + X] ? 1 : 0 })
  let t = 0; for (let k = 0; k < 8; k++) if (!g[k] && g[(k + 1) % 8]) t++; return g.every(v => v) ? 0 : t }
/** i rami dello scheletro, da nodo a nodo, ognuno come lista di punti; ogni punto di linea sta in un ramo solo */
export function ramiDi(S: Uint8Array, N: number): number[][] {
  const nodo = (i: number) => attraversa(S, N, i) !== 2, visto = new Uint8Array(N * N), rami: number[][] = []
  const vic = (i: number) => { const x = i % N, y = (i / N) | 0, o: number[] = []; for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]]) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < N && Y < N && S[Y * N + X]) o.push(Y * N + X) } return o }
  const cammina = (da: number, j0: number) => { const r = [da, j0]; visto[j0] = 1; let cur = j0
    while (!nodo(cur)) { const nx = vic(cur).find(j => !visto[j] && !r.includes(j)) ?? vic(cur).find(j => nodo(j) && j !== da && !r.includes(j)); if (nx === undefined) break; r.push(nx); if (!nodo(nx)) visto[nx] = 1; cur = nx; if (r.length > N * 4) break }
    return r }
  for (let i = 0; i < N * N; i++) if (S[i] && nodo(i)) for (const j of vic(i)) if (!visto[j] && !nodo(j)) rami.push(cammina(i, j))
  // anelli senza nodi (un contorno chiuso)
  for (let i = 0; i < N * N; i++) if (S[i] && !visto[i] && !nodo(i)) { visto[i] = 1; const j = vic(i).find(q => !visto[q]); if (j !== undefined) rami.push(cammina(i, j)) }
  return rami
}
/** la sagoma pulita: chiusa e aperta (via i peli e le crepe), il pezzo più grande, i buchi piccoli riempiti */
export function pulisciSagoma(M0: Uint8Array, N: number): Uint8Array {
  const morf = (A: Uint8Array, r: number, pieno: boolean) => { const B = new Uint8Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = pieno ? 0 : 1
      for (let dy = -r; dy <= r && (pieno ? !v : v); dy++) for (let dx = -r; dx <= r; dx++) { if (dx * dx + dy * dy > r * r) continue; const X = x + dx, Y = y + dy, a = X >= 0 && Y >= 0 && X < N && Y < N ? A[Y * N + X] : 0; if (pieno && a) { v = 1; break } if (!pieno && !a) { v = 0; break } }
      B[y * N + x] = v } return B }
  const r = Math.max(1, Math.round(N / 96)); let M = morf(morf(M0, r, true), r, false); M = morf(morf(M, r, false), r, true)
  const comp = (A: Uint8Array, val: number) => { const lab = new Int32Array(N * N).fill(-1), dim: number[] = [], tocca: boolean[] = []; for (let i = 0; i < N * N; i++) { if (A[i] !== val || lab[i] >= 0) continue; const id = dim.length, st = [i]; lab[i] = id; let c = 0, t = false
      while (st.length) { const q = st.pop()!, x = q % N, y = (q / N) | 0; c++; if (!x || !y || x === N - 1 || y === N - 1) t = true; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const j = Y * N + X; if (A[j] === val && lab[j] < 0) { lab[j] = id; st.push(j) } } }
      dim.push(c); tocca.push(t) } return { lab, dim, tocca } }
  const c = comp(M, 1); if (!c.dim.length) return M0; const big = c.dim.indexOf(Math.max(...c.dim)), tot = c.dim[big]
  const out = Uint8Array.from(c.lab, v => v === big ? 1 : 0), h = comp(out, 0)
  for (let i = 0; i < N * N; i++) if (!out[i] && h.lab[i] >= 0 && !h.tocca[h.lab[i]] && h.dim[h.lab[i]] < tot * 0.04) out[i] = 1
  return out
}
export function capisci(M0: Uint8Array, N: number, o: { correggi?: boolean } = {}): Forma {
  let n = 0, sx = 0, sy = 0; for (let i = 0; i < N * N; i++) if (M0[i]) { n++; sx += i % N; sy += (i / N) | 0 }
  const cx = sx / Math.max(1, n), cy = sy / Math.max(1, n), sim = simmetrie(M0, N, cx, cy)
  // la correzione: una simmetria forte (sopra il 85%) vuol dire che le differenze sono della foto, non della cosa
  let M = M0
  // (una figura viva non si corregge: un leone di tre quarti non è simmetrico, e la foto non sbaglia)
  if (o.correggi !== false && sim.valore > 0.85) { M = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) { if (!M0[i]) continue; const x = i % N - cx, y = ((i / N) | 0) - cy
      const altre: Pt[] = sim.tipo === 'speculare' ? [[x * Math.cos(2 * sim.angolo) + y * Math.sin(2 * sim.angolo), x * Math.sin(2 * sim.angolo) - y * Math.cos(2 * sim.angolo)]] : Array.from({ length: sim.ordine - 1 }, (_, k) => { const t = 2 * Math.PI * (k + 1) / sim.ordine; return [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)] as Pt })
      let voti = 1; for (const [X, Y] of altre) { const xx = Math.round(X + cx), yy = Math.round(Y + cy); if (xx >= 0 && yy >= 0 && xx < N && yy < N && M0[yy * N + xx]) voti++ }
      if (voti * 2 > altre.length + 1) M[i] = 1 }
    // e quello che manca da una parte si prende dall'altra
    const M2 = Uint8Array.from(M); for (let i = 0; i < N * N; i++) { if (!M[i]) continue; const x = i % N - cx, y = ((i / N) | 0) - cy; if (sim.tipo === 'speculare') { const X = x * Math.cos(2 * sim.angolo) + y * Math.sin(2 * sim.angolo), Y = x * Math.sin(2 * sim.angolo) - y * Math.cos(2 * sim.angolo), xx = Math.round(X + cx), yy = Math.round(Y + cy); if (xx >= 0 && yy >= 0 && xx < N && yy < N) M2[yy * N + xx] = 1 } } M = M2 }
  M = pulisciSagoma(M, N)
  const D = distanza(M, N), S = scheletro(M, N)
  // i rami: le punte e gli incroci si riconoscono da quante volte si passa da vuoto a pieno girando attorno al punto
  // (contare i vicini sbaglia sulle scalette dello scheletro). Un ramo che finisce dentro il corpo (corto rispetto allo
  // spessore dove si attacca) non è una parte: è un dentino del bordo, e va via. Si ripete finché ce ne sono.
  const minimo = Math.max(3, Math.sqrt(n) * 0.06)
  let rami = ramiDi(S, N)
  for (let giro = 0; giro < 8; giro++) { let tolti = 0
    for (const r of rami) { if (rami.length <= 2) break
      const a = r[0], z = r[r.length - 1], pa = attraversa(S, N, a) === 1, pz = attraversa(S, N, z) === 1
      if (pa === pz) continue
      const attacco = pa ? z : a, L = r.length
      // un dentino del bordo è lungo quanto la differenza di spessore tra attacco e punta: oltre, è una parte vera (una gamba)
      const punta = pa ? a : z
      if (L < minimo * 0.5 + (D[attacco] - D[punta]) * 1.1) { for (const k of r) if (k !== attacco) S[k] = 0; tolti++ } }
    if (!tolti) break; rami = ramiDi(S, N) }
  const lis = <T extends number | Pt>(a: T[], w = 3): T[] => a.map((_, q) => { const f = a.slice(Math.max(0, q - w), q + w + 1); return (typeof f[0] === 'number' ? (f as number[]).reduce((s, v) => s + v, 0) / f.length : [(f as Pt[]).reduce((s, v) => s + v[0], 0) / f.length, (f as Pt[]).reduce((s, v) => s + v[1], 0) / f.length]) as T })
  const tubi: Tubo[] = rami.filter(r => r.length >= 3).map(r => ({ asse: lis(r.map(k => [k % N, (k / N) | 0] as Pt)), larghezza: lis(r.map(k => D[k]), 4) }))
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

// ── imparare le figure dalle immagini, e inventarne di nuove da quello che si è imparato ──
// Niente scheletro scritto: le parti (i tubi), le loro lunghezze, gli spessori e gli angoli vengono dalle figure viste. Più
// figure fanno una conoscenza: com'è di solito una parte che sta in quella direzione dal centro, e quanto varia. Un personaggio
// nuovo prende una figura vista come base, sostituisce alcune parti con quelle di altre figure (che stavano nella stessa
// direzione), le piega dentro la varietà che ha visto (o oltre, se esagera) e ne cambia gli spessori.
export type Conoscenza = { figure: Forma[] }
/** una figura normalizzata: alta 1, col centro nell'origine (così figure diverse si confrontano) */
export function normalizza(F: Forma): Forma {
  // l'ingombro vero: l'asse più lo spessore (lo scheletro da solo è più corto del corpo)
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
  for (const t of F.tubi) t.asse.forEach(([x, y], i) => { const w = t.larghezza[i]; x0 = Math.min(x0, x - w); x1 = Math.max(x1, x + w); y0 = Math.min(y0, y - w); y1 = Math.max(y1, y + w) })
  const h = Math.max(y1 - y0, x1 - x0) || 1, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2
  return { ...F, cx: 0, cy: 0, N: 1, tubi: F.tubi.map(t => ({ asse: t.asse.map(([x, y]) => [(x - cx) / h, (y - cy) / h] as Pt), larghezza: t.larghezza.map(w => w / h) })) } }
const dir = (t: Tubo) => { const m = t.asse[t.asse.length >> 1]; return Math.atan2(m[1], m[0]) }
const lung = (t: Tubo) => t.asse.reduce((s, p, i) => i ? s + Math.hypot(p[0] - t.asse[i - 1][0], p[1] - t.asse[i - 1][1]) : 0, 0)
const dAng = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))
/** inventare un personaggio da quello che si è visto */
export function inventaDaFigure(C: Conoscenza, r: () => number, esagera = 0.4): Forma | null {
  if (!C.figure.length) return null
  const base = C.figure[Math.floor(r() * C.figure.length)], G: Forma = { ...base, tubi: [] }
  const tutte = C.figure.flatMap(f => f.tubi.map(t => ({ t, f })))
  for (const t of base.tubi) {
    let scelto = t
    // a volte la parte viene da un'altra figura: una che stava nella stessa direzione dal centro
    if (r() < 0.35 + esagera * 0.3) { const simili = tutte.filter(x => x.f !== base && dAng(dir(x.t), dir(t)) < 0.6 && lung(x.t) > lung(t) * 0.4); if (simili.length) scelto = simili[Math.floor(r() * simili.length)].t }
    // la parte nuova si attacca dove stava la vecchia (stesso inizio), lunga quanto la vecchia (o più, se esagera)
    const k = (lung(t) / (lung(scelto) || 1)) * (1 + (r() - 0.5) * esagera * 0.8), [x0, y0] = scelto.asse[0], [bx, by] = t.asse[0]
    // la posa: piegata attorno all'attacco, dentro la varietà vista (le parti sottili si piegano di più: arti, code, colli)
    const sottile = (scelto.larghezza.reduce((a, b) => a + b, 0) / scelto.larghezza.length) < 0.03, ang = (r() - 0.5) * (sottile ? 1.2 : 0.3) * (1 + esagera * 1.5), c = Math.cos(ang), s = Math.sin(ang)
    G.tubi.push({ asse: scelto.asse.map(([x, y]) => { const dx = (x - x0) * k, dy = (y - y0) * k; return [bx + dx * c - dy * s, by + dx * s + dy * c] as Pt }), larghezza: scelto.larghezza.map(w => w * k * (1 + (r() - 0.5) * esagera)) })
  }
  return normalizza(G)
}
/** disegnare una figura normalizzata in un riquadro */
export function disegnaFigura(F: Forma, S: number, colore: string, o: { scuro?: string; chiaro?: string; luce?: number } = {}): HTMLCanvasElement {
  const G: Forma = { ...F, N: S, cx: S / 2, cy: S / 2, tubi: F.tubi.map(t => ({ asse: t.asse.map(([x, y]) => [S / 2 + x * S * 0.8, S / 2 + y * S * 0.8] as Pt), larghezza: t.larghezza.map(w => w * S * 0.8) })) }
  return disegnaForma(G, S, colore, o)
}
/** il giudizio prima di imparare: una figura è una cosa sola, staccata dai bordi, non tutta l'immagine, con qualche parte */
export function valeLaPena(M: Uint8Array, N: number, F: Forma, q = { ox: 0, oy: 0, W: N, H: N }): string | null {
  // i bordi sono quelli dell'immagine dentro la griglia (non della griglia)
  let n = 0, lati = 0; const t = [0, 0, 0, 0], X0 = q.ox, X1 = q.ox + q.W - 1, Y0 = q.oy, Y1 = q.oy + q.H - 1; for (let i = 0; i < N * N; i++) { if (!M[i]) continue; n++; const x = i % N, y = (i / N) | 0; if (x < X0 + 3) t[0]++; if (x > X1 - 3) t[1]++; if (y < Y0 + 3) t[2]++; if (y > Y1 - 3) t[3]++ }
  const lv = q.H * 0.3, lo = q.W * 0.3; if (t[0] > lv) lati++; if (t[1] > lv) lati++; if (t[2] > lo) lati++; if (t[3] > lo) lati++
  if (n / (q.W * q.H) > 0.5) return 'è tutta l\'immagine, non una figura'
  if ((t[0] > lv && t[1] > lv) || (t[2] > lo && t[3] > lo) || lati >= 3) return 'esce dal quadro: ne vedo un pezzo'
  let bx0 = N, bx1 = 0, by0 = N, by1 = 0; for (let i = 0; i < N * N; i++) if (M[i]) { const x = i % N, y = (i / N) | 0; bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y) }
  const fw = (bx1 - bx0) / q.W, fh = (by1 - by0) / q.H
  if ((fw > 0.8 && fh < 0.3) || (fh > 0.8 && fw < 0.08)) return 'una striscia da parte a parte: un orizzonte, non una figura'
  if (F.tubi.length < 2) return 'una forma sola, senza parti'
  if (F.tubi.length > 24) return 'troppo confusa, non ci capisco le parti'
  return null
}
