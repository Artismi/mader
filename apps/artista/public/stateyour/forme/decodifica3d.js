// decodifica3d.js — da una forma solida al suo indirizzo.
//
// La sorella in tre dimensioni di pattern/src/decodifica.js (dall'immagine al seme). Il bersaglio è una griglia di celle
// piene e vuote (griglia.js: da una mesh .stl o da un indirizzo). Si cerca il programma più corto dell'alfabeto
// (alfabeto.js) che la rifà.
//
// I passi:
//   1. lettura    per ognuno dei tre assi, la forma si taglia a fette. In ogni fetta: le celle piene, i BUCHI (il vuoto
//                 chiuso, che non tocca il bordo), il loro centro e la loro area.
//   2. famiglie   dalle fette si propongono indirizzi di tre famiglie, per ogni asse:
//                   piastra   un prisma (box o cyl) forato da cilindri passanti, i fori uguali in una sola lista at=[…]
//                   tornio    un profilo girato attorno all'asse (revolve), semplificato con Douglas e Peucker alla
//                             grana della griglia, più il foro assiale se c'è
//                   blocchi   un'unione di box: le fette uguali si raggruppano, in ognuna i rettangoli più grandi uno
//                             dopo l'altro, e i box uguali di gruppi vicini si fondono
//   3. regolazione i numeri dei migliori candidati si regolano (Nelder e Mead) per avvicinare la forma al bersaglio; lo
//                 scarto è misurato con celle sfumate (la copertura di una cella va da 0 a 1 entro mezza cella dal bordo),
//                 così che un piccolo spostamento cambi lo scarto anche se non cambia nessuna cella intera.
//   4. scelta     la LUNGHEZZA MINIMA DI DESCRIZIONE (Rissanen): bit dell'indirizzo + bit per dire quali celle sbaglia.
//                 L'indirizzo più corto che sbaglia poco vince su quello lungo che non sbaglia niente, e su quello corto
//                 che sbaglia molto. Il confronto è con la forma «nuda»: la lista delle sue celle piene. Una forma
//                 qualsiasi ha un indirizzo lungo quanto lei (biblioteca.js): lì la decodifica non comprime niente.
//
// Parametri liberi, scritti nel risultato: OPZIONI.

import * as A from './alfabeto.js';
import { grigliaDa, riempiDaCampo, riquadroTriangoli, riempiDaTriangoli, riquadroDaCampo } from './griglia.js';

export const OPZIONI = Object.freeze({
  celle: 40,          // celle sul lato più lungo della forma: la grana della lettura (il bersaglio ne ha FINEZZA volte tante)
  regolati: 4,        // quanti candidati, i migliori prima della regolazione, si regolano
  passiRegola: 40,    // passi di Nelder e Mead per numero regolato (con un tetto)
  tettoRegola: 500,
  blocchiMassimi: 12, // quanti box al più in un'unione
});

const lg2 = Math.log2;

// ---------- la misura
function lnGamma(x) {
  // Lanczos (g = 7, 9 termini): basta per i bit di un binomiale
  const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
    12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lnGamma(1 - x);
  x -= 1; let a = c[0]; const t = x + 7.5;
  for (let i = 1; i < 9; i++) a += c[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}
// i bit per indicare k celle tra N: quante sono (γ) e quali (log₂ del binomiale)
export const bitInsieme = (k, N) => A.gamma(k + 1) + (lnGamma(N + 1) - lnGamma(k + 1) - lnGamma(N - k + 1)) / Math.LN2;

function confronta(G, occ, f) {
  let errori = 0, inter = 0, unione = 0;
  for (let i = 0; i < G.N; i++) {
    const p = f(G.X[i], G.Y[i], G.Z[i]) < 0 ? 1 : 0, t = occ[i];
    if (p !== t) errori++;
    if (p & t) inter++;
    if (p | t) unione++;
  }
  return { errori, iou: unione ? inter / unione : 1 };
}

// t: quanto di ogni cella è pieno (0…1)
function scartoMorbido(G, t, f) {
  const k = 1 / G.h; let s = 0;
  for (let i = 0; i < G.N; i++) {
    let c = 0.5 - f(G.X[i], G.Y[i], G.Z[i]) * k;
    c = c < 0 ? 0 : c > 1 ? 1 : c;
    s += Math.abs(c - t[i]);
  }
  return s;
}

// la griglia a celle doppie, col bersaglio come frazione piena di ognuna (per leggere e regolare in fretta); occ può
// essere già una frazione
function dimezza(G, occ) {
  const dim = G.dim.map((d) => Math.ceil(d / 2)), h = 2 * G.h, o = G.o.map((x) => x + G.h / 2);
  const N = dim[0] * dim[1] * dim[2], X = new Float64Array(N), Y = new Float64Array(N), Z = new Float64Array(N), t = new Float64Array(N);
  let i = 0;
  for (let k = 0; k < dim[2]; k++) for (let j = 0; j < dim[1]; j++) for (let a = 0; a < dim[0]; a++, i++) {
    X[i] = o[0] + a * h; Y[i] = o[1] + j * h; Z[i] = o[2] + k * h;
    let s = 0;
    for (let c = 0; c < 8; c++) {
      const aa = 2 * a + (c & 1), jj = 2 * j + ((c >> 1) & 1), kk = 2 * k + (c >> 2);
      if (aa < G.dim[0] && jj < G.dim[1] && kk < G.dim[2]) s += occ[aa + G.dim[0] * (jj + G.dim[1] * kk)];
    }
    t[i] = s / 8;
  }
  return { G2: { dim, o, h, N, X, Y, Z }, t };
}

// la forma canonica: senza i posti nulli (at=(0, 0, 0), move(0, 0, 0))
function canonico(n) {
  switch (n.t) {
    case 'at': { const a = canonico(n.a); return n.at.length === 1 && n.at[0].every((x) => x === 0) ? a : { ...n, a }; }
    case 'move': { const a = canonico(n.a); return n.v.every((x) => x === 0) ? a : { ...n, a }; }
    case 'rot': return { ...n, a: canonico(n.a) };
    case 'add': case 'cut': return { ...n, a: canonico(n.a), b: canonico(n.b) };
    default: return n;
  }
}

function valuta(albero, G, occ, q) {
  const n = canonico(A.quantizzaAlbero(albero, q));
  const { errori, iou } = confronta(G, occ, A.compila(n));
  const indirizzo = A.peso(n, q), residuo = bitInsieme(errori, G.N);
  return { albero: n, errori, iou, bit: { indirizzo, residuo, totale: indirizzo + residuo } };
}

// ---------- 1. la lettura a fette
// per l'asse a: u e v sono gli altri due, k l'asse
const PERM = { z: [0, 1, 2], x: [1, 2, 0], y: [0, 2, 1] };

function fette(G, occ, asse) {
  const [pu, pv, pk] = PERM[asse], [nu, nv, nk] = [G.dim[pu], G.dim[pv], G.dim[pk]];
  const passo = [1, G.dim[0], G.dim[0] * G.dim[1]];
  const fetta = (k, Tipo = Uint8Array) => {
    const m = new Tipo(nu * nv);
    for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) m[u + nu * v] = occ[u * passo[pu] + v * passo[pv] + k * passo[pk]];
    return m;
  };
  // le coordinate del mondo
  const mondo = (d, i) => G.o[d] + i * G.h;
  return { pu, pv, pk, nu, nv, nk, fetta, mondo };
}

// i buchi di una fetta: il vuoto che il bordo non raggiunge (4-vicini)
function buchi(m, nu, nv) {
  const segno = new Int32Array(nu * nv); // 0 da vedere, -1 fuori, >0 buco
  const coda = [];
  const semina = (i) => { if (!m[i] && segno[i] === 0) { segno[i] = -1; coda.push(i); } };
  for (let u = 0; u < nu; u++) { semina(u); semina(u + nu * (nv - 1)); }
  for (let v = 0; v < nv; v++) { semina(nu * v); semina(nu - 1 + nu * v); }
  const espandi = (val) => {
    while (coda.length) {
      const i = coda.pop(), u = i % nu, v = (i / nu) | 0;
      for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = u + du, b = v + dv; if (a < 0 || b < 0 || a >= nu || b >= nv) continue;
        const j = a + nu * b; if (!m[j] && segno[j] === 0) { segno[j] = val; coda.push(j); }
      }
    }
  };
  espandi(-1);
  const lista = [];
  for (let i = 0; i < nu * nv; i++) if (!m[i] && segno[i] === 0) {
    const id = lista.length + 1; segno[i] = id; coda.push(i); espandi(id);
    let area = 0, su = 0, sv = 0;
    for (let j = 0; j < nu * nv; j++) if (segno[j] === id) { area++; su += j % nu; sv += (j / nu) | 0; }
    lista.push({ area, u: su / area, v: sv / area });
  }
  let pieno = 0, su = 0, sv = 0, u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (let i = 0; i < nu * nv; i++) if (m[i] || segno[i] > 0) {
    const u = i % nu, v = (i / nu) | 0; pieno++; su += u; sv += v;
    if (m[i]) { if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
  }
  return { buchi: lista, riempita: pieno, cu: pieno ? su / pieno : 0, cv: pieno ? sv / pieno : 0, u0, u1, v0, v1 };
}

function intervallo(F) {
  let k0 = -1, k1 = -1;
  for (let k = 0; k < F.nk; k++) if (F.fetta(k).some((x) => x)) { if (k0 < 0) k0 = k; k1 = k; }
  return [k0, k1];
}

// il punto del mondo da (u, v, k) di un asse
function punto(F, u, v, k) {
  const p = [0, 0, 0]; p[F.pu] = F.mondo(F.pu, u); p[F.pv] = F.mondo(F.pv, v); p[F.pk] = F.mondo(F.pk, k); return p;
}

// ---------- 2. le famiglie
function piastra(G, occ, asse) {
  const F = fette(G, occ, asse), [k0, k1] = intervallo(F); if (k0 < 0) return [];
  const km = Math.round((k0 + k1) / 2), B = buchi(F.fetta(km), F.nu, F.nv);
  const h = G.h, L = (k1 - k0 + 1) * h, km0 = (k0 + k1) / 2;
  const s = [0, 0, 0]; s[F.pu] = (B.u1 - B.u0 + 1) * h; s[F.pv] = (B.v1 - B.v0 + 1) * h; s[F.pk] = L;
  const centroRet = punto(F, (B.u0 + B.u1) / 2, (B.v0 + B.v1) / 2, km0);
  const centroDisco = punto(F, B.cu, B.cv, km0);
  const basi = [A.posa(A.box(...s), centroRet), A.posa(A.cyl(Math.sqrt(B.riempita / Math.PI) * h, L, asse), centroDisco)];
  // i fori uguali (alla grana) in una lista sola
  const q = A.granaDi(h), gruppi = new Map();
  for (const b of B.buchi) {
    const r = A.quantizza(Math.sqrt(b.area / Math.PI) * h, q);
    if (!gruppi.has(r)) gruppi.set(r, []);
    gruppi.get(r).push(punto(F, b.u, b.v, km0));
  }
  return basi.map((base) => {
    let n = base;
    for (const [r, centri] of gruppi) n = A.togli(n, A.posa(A.cyl(r, 2 * L, asse), centri));
    return { famiglia: 'piastra', asse, albero: n };
  });
}

// Douglas e Peucker su una polilinea [[r, z], ...]
function semplifica(p, tol) {
  if (p.length < 3) return p.slice();
  let iMax = 0, dMax = -1;
  const [ax, ay] = p[0], [bx, by] = p[p.length - 1], lx = bx - ax, ly = by - ay, l = Math.hypot(lx, ly);
  for (let i = 1; i < p.length - 1; i++) {
    const d = l ? Math.abs(ly * (p[i][0] - ax) - lx * (p[i][1] - ay)) / l : Math.hypot(p[i][0] - ax, p[i][1] - ay);
    if (d > dMax) { dMax = d; iMax = i; }
  }
  if (dMax <= tol) return [p[0], p[p.length - 1]];
  return [...semplifica(p.slice(0, iMax + 1), tol).slice(0, -1), ...semplifica(p.slice(iMax), tol)];
}

// t: la frazione piena di ogni cella (se c'è): il raggio di una fetta viene dall'area vera, non dalle celle intere,
// e le fette a cavallo di un gradino non inventano raggi di mezzo
function tornio(G, occ, asse, t = null) {
  const F = fette(G, occ, asse), [k0, k1] = intervallo(F); if (k0 < 0) return [];
  const h = G.h, L = (k1 - k0 + 1) * h;
  const lette = []; let su = 0, sv = 0, sw = 0;
  const Ft = t ? fette(G, t, asse) : null;
  for (let k = k0; k <= k1; k++) {
    const B = buchi(F.fetta(k), F.nu, F.nv);
    if (Ft) { let a = 0; for (const x of Ft.fetta(k, Float64Array)) a += x; B.area = a + B.buchi.reduce((s, b) => s + b.area, 0); } else B.area = B.riempita;
    lette.push(B); su += B.cu * B.riempita; sv += B.cv * B.riempita; sw += B.riempita;
  }
  const cu = su / sw, cv = sv / sw;
  // il foro assiale di una fetta: un solo buco, col centro entro metà del suo raggio dall'asse
  const foro = (B) => {
    if (B.buchi.length !== 1) return 0;
    const b = B.buchi[0], r = Math.sqrt(b.area / Math.PI);
    return Math.hypot(b.u - cu, b.v - cv) <= r / 2 ? r * h : 0;
  };
  const zk = (k) => F.mondo(F.pk, k);
  const fuori = [], dentro = [];
  lette.forEach((B, i) => {
    const k = k0 + i, r = Math.sqrt(B.area / Math.PI) * h, ri = foro(B);
    fuori.push([r, zk(k) - h / 2], [r, zk(k) + h / 2]);
    dentro.push([ri, zk(k) - h / 2], [ri, zk(k) + h / 2]);
  });
  const p = semplifica(fuori, h / 2);
  // revolve gira attorno a z: per un altro asse si ruota (rot(0, 90, 0) porta z su x, rot(-90, 0, 0) porta z su y)
  const sulAsse = (n) => {
    const c = punto(F, cu, cv, 0); c[F.pk] = 0;
    if (asse === 'x') n = A.ruota(n, [0, 90, 0]);
    if (asse === 'y') n = A.ruota(n, [-90, 0, 0]);
    return c.some((x) => x !== 0) ? A.sposta(n, c) : n;
  };
  const senza = sulAsse(A.tornio(p));
  const candidati = [{ famiglia: 'tornio', asse, albero: senza }];
  const conForo = dentro.filter(([r]) => r > 0).length;
  if (conForo > lette.length) { // il foro c'è in più di metà delle fette (ogni fetta dà due punti)
    const raggi = dentro.filter((_, i) => i % 2 === 0).map(([r]) => r).filter((r) => r > 0);
    const rMedio = raggi.reduce((s, r) => s + r, 0) / raggi.length;
    const costante = raggi.every((r) => Math.abs(r - rMedio) <= h / 2);
    const cKm = punto(F, cu, cv, (k0 + k1) / 2);
    const bore = costante ? A.posa(A.cyl(rMedio, 2 * L, asse), cKm) : sulAsse(A.tornio(semplifica(dentro, h / 2)));
    // il foro si toglie dal pezzo intero: prima la base sull'asse, poi il taglio
    candidati.push({ famiglia: 'tornio', asse, albero: A.togli(senza, bore) });
  }
  return candidati;
}

// il rettangolo più grande di una maschera (istogramma con la pila)
export function rettangoloMassimo(m, nu, nv) {
  const alt = new Int32Array(nu); let best = null;
  for (let v = 0; v < nv; v++) {
    for (let u = 0; u < nu; u++) alt[u] = m[u + nu * v] ? alt[u] + 1 : 0;
    const pila = [];
    for (let u = 0; u <= nu; u++) {
      const a = u < nu ? alt[u] : 0;
      while (pila.length && alt[pila[pila.length - 1]] >= a) {
        const t = pila.pop(), H = alt[t], u0 = pila.length ? pila[pila.length - 1] + 1 : 0, area = H * (u - u0);
        if (H > 0 && (!best || area > best.area)) best = { area, u0, u1: u - 1, v0: v - H + 1, v1: v };
      }
      pila.push(u);
    }
  }
  return best;
}

function blocchi(G, occ, asse, O) {
  const F = fette(G, occ, asse), [k0, k1] = intervallo(F); if (k0 < 0) return [];
  const uguale = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
  // i gruppi di fette uguali
  const gruppi = []; let prima = null;
  for (let k = k0; k <= k1; k++) {
    const m = F.fetta(k);
    if (prima && uguale(prima.m, m)) prima.k1 = k; else { prima = { m, k0: k, k1: k }; gruppi.push(prima); }
  }
  const aperti = [], chiusi = [];
  for (const g of gruppi) {
    const m = g.m.slice(), rett = [];
    for (let r; rett.length < O.blocchiMassimi && (r = rettangoloMassimo(m, F.nu, F.nv));) {
      rett.push(r);
      for (let v = r.v0; v <= r.v1; v++) for (let u = r.u0; u <= r.u1; u++) m[u + F.nu * v] = 0;
    }
    // un box uguale nel gruppo di sotto si allunga invece di cominciarne uno nuovo
    const ancora = [];
    for (const r of rett) {
      const i = aperti.findIndex((b) => b.k1 === g.k0 - 1 && b.u0 === r.u0 && b.u1 === r.u1 && b.v0 === r.v0 && b.v1 === r.v1);
      if (i >= 0) { const b = aperti.splice(i, 1)[0]; b.k1 = g.k1; ancora.push(b); }
      else ancora.push({ ...r, k0: g.k0, k1: g.k1 });
    }
    chiusi.push(...aperti.splice(0)); aperti.push(...ancora);
  }
  chiusi.push(...aperti);
  const h = G.h;
  const scatole = chiusi.map((b) => {
    const s = [0, 0, 0]; s[F.pu] = (b.u1 - b.u0 + 1) * h; s[F.pv] = (b.v1 - b.v0 + 1) * h; s[F.pk] = (b.k1 - b.k0 + 1) * h;
    return { vol: s[0] * s[1] * s[2], n: A.posa(A.box(...s), punto(F, (b.u0 + b.u1) / 2, (b.v0 + b.v1) / 2, (b.k0 + b.k1) / 2)) };
  }).sort((a, b) => b.vol - a.vol).slice(0, O.blocchiMassimi);
  const candidati = []; let n = null;
  for (const s of scatole) { n = n ? A.unisci(n, s.n) : s.n; candidati.push({ famiglia: 'blocchi', asse, albero: A.copia(n) }); }
  return candidati;
}

// ---------- 3. la regolazione (Nelder e Mead)
function regola(albero, D, O) {
  const { G2, t } = D;
  const n = A.copia(albero), rif = A.numeri(n), dim = rif.length;
  if (!dim) return n;
  const leggiV = () => rif.map(([o, k]) => o[k]);
  const metti = (x) => { rif.forEach(([o, k], i) => { o[k] = x[i]; }); };
  const f = (x) => { metti(x); return scartoMorbido(G2, t, A.compila(n)); };
  const x0 = leggiV(), passo = G2.h;
  let S = [x0, ...x0.map((_, i) => { const x = x0.slice(); x[i] += passo; return x; })].map((x) => ({ x, f: f(x) }));
  const massimo = Math.min(O.tettoRegola, O.passiRegola * dim);
  for (let it = 0; it < massimo; it++) {
    S.sort((a, b) => a.f - b.f);
    const c = new Array(dim).fill(0);
    for (let i = 0; i < dim; i++) for (let j = 0; j < dim; j++) c[j] += S[i].x[j] / dim;
    const peggio = S[dim], verso = (t) => c.map((cj, j) => cj + t * (peggio.x[j] - cj));
    const r = verso(-1), fr = f(r);
    if (fr < S[0].f) { const e = verso(-2), fe = f(e); S[dim] = fe < fr ? { x: e, f: fe } : { x: r, f: fr }; }
    else if (fr < S[dim - 1].f) S[dim] = { x: r, f: fr };
    else {
      const k = fr < peggio.f ? verso(-0.5) : verso(0.5), fk = f(k);
      if (fk < Math.min(fr, peggio.f)) S[dim] = { x: k, f: fk };
      else S = S.map((s, i) => (i === 0 ? s : (() => { const x = s.x.map((v, j) => S[0].x[j] + 0.5 * (v - S[0].x[j])); return { x, f: f(x) }; })()));
    }
  }
  S.sort((a, b) => a.f - b.f); metti(S[0].x);
  return n;
}

// ---------- 4. tutto insieme
// Il bersaglio arriva a celle FINI (FINEZZA volte la grana della lettura). Si legge a celle doppie, e si giudica a celle
// fini: una curva letta a celle diventa una scaletta, e una scaletta di box la rifà esatta alla grana a cui è stata letta,
// ma sbaglia lungo tutto il bordo a una grana più fine; la curva vera no. Giudicare alla grana della lettura premierebbe
// la scaletta: i cerchi non si troverebbero mai.
export const FINEZZA = 2;

export function decodificaGriglia(G, occ, opzioni = {}) {
  const O = { ...OPZIONI, ...opzioni };
  // la lettura: celle doppie, piene se lo è almeno metà
  const D = dimezza(G, occ), L = D.G2, occL = new Uint8Array(L.N);
  for (let i = 0; i < L.N; i++) occL[i] = D.t[i] >= 0.5 ? 1 : 0;
  // la grana dei numeri: quella decimale della cella di lettura, o dieci volte più fine; sceglie la descrizione più corta
  const grane = [A.granaDi(L.h), A.granaDi(L.h) / 10];
  let pieni = 0; for (let i = 0; i < G.N; i++) pieni += occ[i];
  const nudo = bitInsieme(pieni, G.N);
  const candidati = [];
  for (const asse of A.ASSI) candidati.push(...piastra(L, occL, asse), ...tornio(G, occ, asse), ...blocchi(L, occL, asse, O));
  const migliore = (albero) => grane.map((q) => ({ q, ...valuta(albero, G, occ, q) })).sort((a, b) => a.bit.totale - b.bit.totale)[0];
  // la stima, alla grana della lettura: le celle fini sbagliate sono circa FINEZZA³ volte lo scarto sfumato contro la
  // frazione piena di ogni cella di lettura. Serve solo a scegliere chi giudicare per davvero.
  const stima = (albero) => grane.map((q) => {
    const n = canonico(A.quantizzaAlbero(albero, q)), E = Math.min(G.N, Math.round(FINEZZA ** 3 * scartoMorbido(L, D.t, A.compila(n))));
    const indirizzo = A.peso(n, q);
    return { q, albero: n, stimata: true, bit: { indirizzo, residuo: bitInsieme(E, G.N), totale: indirizzo + bitInsieme(E, G.N) } };
  }).sort((a, b) => a.bit.totale - b.bit.totale)[0];
  // la potatura dei profili: un punto di un revolve se ne va se senza di lui la descrizione stimata si accorcia
  // (le fette a metà in fondo e sui gradini lasciano punti che la forma non ha)
  const pota = (albero) => {
    let n = A.copia(albero), best = stima(n).bit.totale;
    const profili = []; (function giro(m) { if (m.t === 'revolve') profili.push(m); for (const k of ['a', 'b']) if (m[k]) giro(m[k]); })(n);
    for (const P of profili) for (let cambia = true; cambia && P.p.length > 2;) {
      cambia = false;
      for (let i = 0; i < P.p.length && P.p.length > 2; i++) {
        const tolto = P.p.splice(i, 1)[0], b = stima(n).bit.totale;
        if (b < best) { best = b; cambia = true; i--; } else P.p.splice(i, 0, tolto);
      }
    }
    return n;
  };
  for (const c of candidati) if (c.famiglia === 'tornio') c.albero = pota(c.albero);
  const prima = candidati.map((c) => ({ ...c, ...stima(c.albero) })).sort((a, b) => a.bit.totale - b.bit.totale);
  const scelti = prima.slice(0, O.regolati);
  // il migliore di ogni famiglia entra comunque nella regolazione
  for (const fam of ['piastra', 'tornio', 'blocchi']) { const b = prima.find((c) => c.famiglia === fam); if (b && !scelti.includes(b)) scelti.push(b); }
  // si regola a celle quattro volte quelle del bersaglio: la frazione piena porta il dettaglio che le celle perdono
  const D4 = dimezza(L, D.t);
  const regolati = scelti.map((c) => ({ famiglia: c.famiglia, asse: c.asse, ...migliore(regola(c.albero, D4, O)) }));
  // i migliori della stima, giudicati anche loro a celle fini (non sempre la regolazione migliora)
  const giudicati = prima.slice(0, O.regolati).map((c) => ({ famiglia: c.famiglia, asse: c.asse, ...migliore(c.albero) }));
  const tutti = [...giudicati, ...regolati].sort((a, b) => a.bit.totale - b.bit.totale);
  const m = tutti[0];
  return {
    testo: A.scrivi(m.albero, { q: m.q }),
    albero: m.albero, famiglia: m.famiglia, asse: m.asse,
    iou: m.iou, errori: m.errori,
    bit: { ...m.bit, nudo, rapporto: m.bit.totale / nudo },
    grana: m.q, griglia: { dim: G.dim, h: G.h, celle: G.N, piene: pieni, lettura: L.h },
    candidati: tutti.slice(0, 8).map((c) => ({ famiglia: c.famiglia, asse: c.asse, iou: c.iou, bit: Math.round(c.bit.totale), testo: A.scrivi(c.albero, { q: c.q }) })),
    opzioni: O,
  };
}

// la griglia del bersaglio: FINEZZA volte più fine della lettura
export const grigliaBersaglio = (min, max, celle = OPZIONI.celle) => grigliaDa(min, max, FINEZZA * celle);

export function decodificaSTL(dati, opzioni = {}) {
  const O = { ...OPZIONI, ...opzioni };
  if (!(dati instanceof Float64Array)) throw new Error('decodificaSTL: servono i triangoli (griglia.js, leggiSTL)');
  const { min, max } = riquadroTriangoli(dati);
  const G = grigliaBersaglio(min, max, O.celle);
  return decodificaGriglia(G, riempiDaTriangoli(G, dati), O);
}

// un bersaglio dato come indirizzo (testo o albero): per le prove e per vedere quanto si torna indietro
export function decodificaIndirizzo(indirizzo, opzioni = {}) {
  const O = { ...OPZIONI, ...opzioni };
  const albero = typeof indirizzo === 'string' ? A.leggi(indirizzo) : indirizzo, f = A.compila(albero);
  const { min, max } = riquadroDaCampo(f, opzioni.raggio ?? 10);
  const G = grigliaBersaglio(min, max, O.celle);
  return decodificaGriglia(G, riempiDaCampo(G, f), O);
}
