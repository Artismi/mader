/**
 * Il ritaglio del soggetto: un taglio di grafo (lo stesso principio di GrabCut, senza nessuna AI). Due modelli di colore, uno
 * per il soggetto e uno per lo sfondo (famiglie di tinte: misture di gaussiane); ogni punto sceglie da che parte stare per il
 * suo colore, e tagliare tra due vicini costa tanto più quanto si somigliano: così il confine cade sui bordi veri, anche in
 * mezzo alla trama. Si ripete ricalcolando i modelli, e la sagoma si stringe sul soggetto. Il taglio minimo si trova con un
 * flusso massimo (push-relabel) sulla griglia.
 */
type L3 = [number, number, number]
type G = { w: number; m: L3; v: L3 }

function kmedie(X: L3[], k: number): G[] {
  if (!X.length) return [{ w: 1, m: [0.5, 0, 0], v: [0.05, 0.05, 0.05] }]
  let C = Array.from({ length: k }, (_, i) => X[Math.floor((i + 0.5) * X.length / k)].slice() as L3)
  const lab = new Int32Array(X.length)
  for (let it = 0; it < 6; it++) { const s = C.map(() => [0, 0, 0, 0]); X.forEach((p, i) => { let b = 0, bd = Infinity; C.forEach((c, j) => { const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2; if (d < bd) { bd = d; b = j } }); lab[i] = b; s[b][0] += p[0]; s[b][1] += p[1]; s[b][2] += p[2]; s[b][3]++ }); C = s.map((x, j) => x[3] ? [x[0] / x[3], x[1] / x[3], x[2] / x[3]] as L3 : C[j]) }
  const out: G[] = C.map(m => ({ w: 0, m, v: [0, 0, 0] as L3 }))
  X.forEach((p, i) => { const g = out[lab[i]]; g.w++; for (let q = 0; q < 3; q++) g.v[q] += (p[q] - g.m[q]) ** 2 })
  return out.filter(g => g.w > 0).map(g => ({ w: g.w / X.length, m: g.m, v: g.v.map(x => Math.max(1e-4, x / g.w)) as L3 }))
}
const nll = (M: G[], p: L3) => { let s = 0; for (const g of M) { const e = ((p[0] - g.m[0]) ** 2 / g.v[0] + (p[1] - g.m[1]) ** 2 / g.v[1] + (p[2] - g.m[2]) ** 2 / g.v[2]) / 2; s += g.w * Math.exp(-e) / Math.sqrt(g.v[0] * g.v[1] * g.v[2]) } return -Math.log(s + 1e-12) }

/** flusso massimo su una griglia N×N con 4 vicini (push-relabel FIFO con riallineamento globale): ritorna chi sta dalla parte della sorgente */
function taglio(N: number, src: Float32Array, snk: Float32Array, wH: Float32Array, wV: Float32Array): Uint8Array {
  const V = N * N, ex = new Float32Array(V), h = new Int32Array(V), cs = new Float32Array(V), ct = new Float32Array(V)
  // capacità residue dei lati: per ogni nodo verso destra (R), sinistra (Lf), giù (D), su (U)
  const R = new Float32Array(V), Lf = new Float32Array(V), D = new Float32Array(V), U = new Float32Array(V)
  for (let i = 0; i < V; i++) { const x = i % N; if (x < N - 1) { R[i] = wH[i]; Lf[i + 1] = wH[i] } if (i + N < V) { D[i] = wV[i]; U[i + N] = wV[i] } }
  // le capacità verso sorgente e pozzo: si spinge subito dalla sorgente
  for (let i = 0; i < V; i++) { const m = Math.min(src[i], snk[i]); cs[i] = src[i] - m; ct[i] = snk[i] - m; ex[i] = cs[i] }
  const inCoda = new Uint8Array(V), coda: number[] = []
  const rietichetta = () => { // distanza dal pozzo nel grafo residuo (BFS all'indietro)
    h.fill(V); const q: number[] = []; for (let i = 0; i < V; i++) if (ct[i] > 1e-9) { h[i] = 1; q.push(i) }
    for (let k = 0; k < q.length; k++) { const i = q[k], x = i % N, d = h[i] + 1
      if (x > 0 && h[i - 1] === V && R[i - 1] > 1e-9) { h[i - 1] = d; q.push(i - 1) }
      if (x < N - 1 && h[i + 1] === V && Lf[i + 1] > 1e-9) { h[i + 1] = d; q.push(i + 1) }
      if (i >= N && h[i - N] === V && D[i - N] > 1e-9) { h[i - N] = d; q.push(i - N) }
      if (i + N < V && h[i + N] === V && U[i + N] > 1e-9) { h[i + N] = d; q.push(i + N) } } }
  rietichetta()
  for (let i = 0; i < V; i++) if (ex[i] > 1e-9 && h[i] < V) { coda.push(i); inCoda[i] = 1 }
  let lavori = 0
  while (coda.length) {
    const i = coda.shift()!; inCoda[i] = 0
    while (ex[i] > 1e-9 && h[i] < V) {
      if (ct[i] > 1e-9 && h[i] === 1) { const f = Math.min(ex[i], ct[i]); ct[i] -= f; ex[i] -= f; continue }
      const x = i % N; let mosso = false, minH = V
      const prova = (j: number, cap: Float32Array, rev: Float32Array) => { if (cap[i] <= 1e-9) return; if (h[j] === h[i] - 1) { const f = Math.min(ex[i], cap[i]); cap[i] -= f; rev[j] += f; ex[i] -= f; ex[j] += f; if (!inCoda[j] && h[j] < V) { coda.push(j); inCoda[j] = 1 } mosso = true } else if (h[j] < minH) minH = h[j] }
      if (x < N - 1) prova(i + 1, R, Lf); if (ex[i] > 1e-9 && x > 0) prova(i - 1, Lf, R); if (ex[i] > 1e-9 && i + N < V) prova(i + N, D, U); if (ex[i] > 1e-9 && i >= N) prova(i - N, U, D)
      if (!mosso && ex[i] > 1e-9) { h[i] = ct[i] > 1e-9 ? 1 : minH + 1; if (h[i] >= V) break }
      if (++lavori % (V * 2) === 0) rietichetta()
    }
  }
  // chi non arriva più al pozzo nel residuo sta col soggetto (il taglio minimo)
  rietichetta(); const S = new Uint8Array(V); for (let i = 0; i < V; i++) S[i] = h[i] >= V ? 1 : 0
  return S
}

/** ritagliare: P sono i colori (Lab) della griglia N×N, `forse` il soggetto di partenza, `quadro` dove sta l'immagine */
export function ritaglia(P: L3[], N: number, forse: Uint8Array, quadro: { ox: number; oy: number; W: number; H: number }, giri = 3): Uint8Array {
  const { ox, oy, W, H } = quadro, V = N * N, dentro = (i: number) => { const x = i % N, y = (i / N) | 0; return x >= ox && y >= oy && x < ox + W && y < oy + H }
  // di sicuro sfondo: fuori dal quadro e la cornice sottile del quadro dove non c'è il soggetto di partenza
  const certoFondo = new Uint8Array(V); for (let i = 0; i < V; i++) { const x = i % N, y = (i / N) | 0; if (!dentro(i) || ((x < ox + 2 || y < oy + 2 || x >= ox + W - 2 || y >= oy + H - 2) && !forse[i])) certoFondo[i] = 1 }
  let M: Uint8Array = Uint8Array.from(forse)
  // il peso dei lati: tanto più forte quanto i vicini si somigliano
  let somma = 0, n = 0; for (let i = 0; i < V; i++) { if (i % N < N - 1) { somma += (P[i][0] - P[i + 1][0]) ** 2 + (P[i][1] - P[i + 1][1]) ** 2 + (P[i][2] - P[i + 1][2]) ** 2; n++ } }
  const beta = 1 / (2 * Math.max(1e-6, somma / n)), gamma = 6
  const wH = new Float32Array(V), wV = new Float32Array(V)
  for (let i = 0; i < V; i++) { if (i % N < N - 1) wH[i] = gamma * Math.exp(-beta * ((P[i][0] - P[i + 1][0]) ** 2 + (P[i][1] - P[i + 1][1]) ** 2 + (P[i][2] - P[i + 1][2]) ** 2)); if (i + N < V) wV[i] = gamma * Math.exp(-beta * ((P[i][0] - P[i + N][0]) ** 2 + (P[i][1] - P[i + N][1]) ** 2 + (P[i][2] - P[i + N][2]) ** 2)) }
  for (let g = 0; g < giri; g++) {
    const fg: L3[] = [], bg: L3[] = []; for (let i = 0; i < V; i += 2) { if (!dentro(i)) continue; (M[i] ? fg : bg).push(P[i]) }
    if (fg.length < 20 || bg.length < 20) break
    const Mf = kmedie(fg, 5), Mb = kmedie(bg, 5), src = new Float32Array(V), snk = new Float32Array(V)
    for (let i = 0; i < V; i++) { if (certoFondo[i]) { snk[i] = 1e6; continue } src[i] = nll(Mb, P[i]); snk[i] = nll(Mf, P[i]) }
    M = taglio(N, src, snk, wH, wV)
  }
  return M
}
