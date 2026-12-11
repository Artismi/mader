// lettura.js — l'occhio che legge un disegno in PEZZI che si combinano (sagoma.js): niente scosse a caso, una lettura.
//
// Come il decodificatore 3D (decodifica3d.js) legge un solido in famiglie, qui si legge un disegno pezzo per pezzo,
// e ogni pezzo si tiene solo se fa risparmiare bit (indirizzo più errori, sagoma.voto o voto3d):
//   1. si guarda quello che manca (celle del disegno non ancora coperte) e quello che avanza (coperte ma vuote nel
//      disegno);
//   2. le proposte, prese dalla forma di quello che manca:
//        il rettangolo più grande               → blocco, colonna
//        il disco più grande (asse mediano)     → palla
//        quello che sta sopra il rettangolo      → tetto, cono (il tetto della casa, la guglia, la chioma)
//        il rettangolo più grande che avanza     → un blocco TOLTO (la porta, lo spazio tra le gambe)
//      e ognuna anche DOPPIA, a specchio, se sta fuori dal mezzo;
//   3. ogni proposta si regola da sola (una ricerca a passi, Hooke e Jeeves 1961: si prova ogni numero un passo su e
//      un passo giù, si tiene il meglio, il passo si dimezza), gli altri pezzi fermi;
//   4. vince la proposta che costa meno; se non fa risparmiare, la lettura è finita;
//   5. ogni pezzo prova gli altri tipi nello stesso posto; alla fine si regolano tutti insieme.
// È deterministica: lo stesso disegno, la stessa lettura.
import { rettangoloMassimo } from './decodifica3d.js';
import { distanze } from './occhio.js';
import { voto, sagomaPezzi, quantizzaPezzi, granaQuadro } from './sagoma.js';

export const OPZIONI = Object.freeze({ pezzi: 8, passiRegola: 6 });

const NUMERI = { blocco: ['cx', 'cz', 'w', 'h', 'd'], colonna: ['cx', 'cz', 'w', 'h'], palla: ['cx', 'cz', 'w'], cono: ['cx', 'cz', 'w', 'h', 'k'], tetto: ['cx', 'cz', 'w', 'h', 'd'] };

// la ricerca a passi su un pezzo (o su tutti): i numeri si spostano di un passo, poi di mezzo, e così via
function regola(pezzi, quali, giudica, n, passi) {
  let ora = giudica(pezzi), P = pezzi.map((p) => ({ ...p }));
  let passo = 4 * (2 / n);
  for (let g = 0; g < passi; g++, passo /= 2) {
    for (let migliora = true, giri = 0; migliora && giri < 6; giri++) {
      migliora = false;
      for (const i of quali) for (const k of NUMERI[P[i].tipo]) for (const s of [1, -1]) {
        const Q = P.map((p) => ({ ...p }));
        const quadra = Q[i].d === Q[i].w;
        Q[i][k] += s * (k === 'k' ? passo / 2 : passo);
        if (k === 'w' && quadra) Q[i].d = Q[i].w; // la base quadrata resta quadrata
        if (Q[i].w <= 0 || Q[i].h <= 0 || Q[i].d <= 0 || Q[i].k < 0) continue;
        const v = giudica(Q);
        if (v < ora - 1e-9) { ora = v; P = Q; migliora = true; }
      }
    }
  }
  return { pezzi: P, bit: ora };
}

function proposte(T, S, n) {
  const passo = 2 / n, manca = new Uint8Array(n * n), avanza = new Uint8Array(n * n), out = [];
  for (let c = 0; c < n * n; c++) { manca[c] = T[c] && S[c] < 0.5 ? 1 : 0; avanza[c] = !T[c] && S[c] >= 0.5 ? 1 : 0; }
  const daRett = (r) => ({ cx: -1 + (r.u0 + r.u1 + 1) / 2 * passo, cz: 1 - (r.v0 + r.v1 + 1) / 2 * passo, w: (r.u1 - r.u0 + 1) * passo, h: (r.v1 - r.v0 + 1) * passo });
  const r = rettangoloMassimo(manca, n, n);
  if (r) {
    const g = daRett(r);
    out.push({ tipo: 'blocco', ...g, d: g.w, k: 1 }, { tipo: 'colonna', ...g, d: g.w, k: 1 });
    // sopra il rettangolo: il riquadro di ciò che manca nelle righe sopra, nelle colonne vicine
    let i0 = n, i1 = -1, j0 = n;
    for (let j = 0; j < r.v0; j++) for (let i = 0; i < n; i++) if (manca[j * n + i]) { i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); }
    if (i1 >= 0) {
      const t = { cx: -1 + (i0 + i1 + 1) / 2 * passo, cz: 1 - (j0 + r.v0) / 2 * passo, w: (i1 - i0 + 1) * passo, h: (r.v0 - j0) * passo };
      out.push({ tipo: 'tetto', ...t, d: g.w, k: 1 }, { tipo: 'cono', ...t, d: t.w, k: 0 });
    }
  }
  // il disco più grande
  const D = distanze(manca, n); let m = 0, c0 = -1;
  for (let c = 0; c < n * n; c++) if (D[c] > m) { m = D[c]; c0 = c; }
  if (c0 >= 0) { const w = 2 * m * passo; out.push({ tipo: 'palla', cx: -1 + (c0 % n + 0.5) * passo, cz: 1 - (((c0 / n) | 0) + 0.5) * passo, w, h: w, d: w, k: 1 }); }
  // lo scavo: il rettangolo più grande che avanza, passante
  const x = rettangoloMassimo(avanza, n, n);
  if (x) out.push({ tipo: 'blocco', ...daRett(x), d: 2, k: 1, tolto: true });
  // a specchio
  for (const p of [...out]) if (Math.abs(p.cx) > 2 * passo) out.push({ ...p, doppio: true });
  return out;
}

// giudice: (pezzi) → bit. Di regola sagoma.voto sul disegno; per leggere in 3D se ne passa un altro (sagoma.voto3d).
export function leggiDisegno(T, n, { giudice = null, ...opzioni } = {}) {
  const O = { ...OPZIONI, ...opzioni }, giudica = giudice ?? ((P) => voto(P, T, n).bit), q = granaQuadro(n);
  let pezzi = [], bit = giudica(pezzi);
  const storia = [{ pezzi: [], bit }];
  for (let g = 0; g < O.pezzi; g++) {
    const S = sagomaPezzi(quantizzaPezzi(pezzi, q), n, undefined, q);
    let meglio = null;
    for (const p of proposte(T, S, n)) {
      const r = regola([...pezzi, p], [pezzi.length], giudica, n, O.passiRegola);
      if (!meglio || r.bit < meglio.bit) meglio = r;
    }
    if (!meglio || meglio.bit >= bit) break;
    pezzi = meglio.pezzi; bit = meglio.bit;
    storia.push({ pezzi, bit });
  }
  // 5. lo scambio dei tipi: ogni pezzo prova a essere un altro tipo nello stesso riquadro (un tetto dove la lettura ha
  //    messo una palla, un blocco dove ha messo una colonna), regolato da solo; si tiene se fa risparmiare
  for (let i = 0; i < pezzi.length; i++) {
    for (const tipo of ['blocco', 'colonna', 'palla', 'cono', 'tetto']) {
      if (tipo === pezzi[i].tipo) continue;
      const p = pezzi[i], prova = { ...p, tipo, w: tipo === 'palla' ? Math.max(p.w, p.h) : p.w, h: tipo === 'palla' ? Math.max(p.w, p.h) : p.h, d: p.d ?? p.w, k: tipo === 'cono' ? 0 : 1 };
      const r = regola(pezzi.map((x, j) => (j === i ? prova : x)), [i], giudica, n, O.passiRegola);
      if (r.bit < bit - 1e-9) { pezzi = r.pezzi; bit = r.bit; }
    }
  }
  if (pezzi.length) { const r = regola(pezzi, pezzi.map((_, i) => i), giudica, n, O.passiRegola); pezzi = r.pezzi; bit = r.bit; }
  return { pezzi, bit, storia };
}
