// sagoma.js — il giudice del moscerino: quanto un indirizzo di forma somiglia a come le persone disegnano una parola.
//
// Le persone disegnano di fronte (Quick, Draw!). L'indirizzo è solido; lo si guarda di fronte, lungo y: x a destra,
// z in alto, il quadro è [-1, 1]² come il riquadro del disegno (che tiene le proporzioni: il lato lungo tocca i bordi).
//
// Il moscerino scrive con PEZZI, posati nel piano di fronte (y = 0), che si COMBINANO:
//   blocco   box(w, d, h)                                  d è la profondità
//   colonna  cyl(w/2, h)                                   in piedi, lungo z
//   palla    sphere(w/2)
//   cono     revolve([(w/2, −h/2), (k·w/2, h/2)])          tronco di cono: k = 0 punta, k = 1 colonna, k > 1 svasato
//   tetto    box(w, d, h) | cut(…) | cut(…)                il prisma a due falde: un blocco con gli spigoli di sopra
//                                                          tagliati da due cubi ruotati (rot attorno a y)
// e ogni pezzo può essere
//   doppio   due copie a specchio, in cx e in −cx (at=[(cx, 0, cz), (−cx, 0, cz)]): le gambe, le torri, le orecchie;
//   tolto    invece di aggiungersi, scava (cut) in quello che fanno gli altri: la porta, il foro, l'arco.
// L'indirizzo scritto è Sculta-Pipe espanso (alfabeto.scrivi), ma il PESO è quello della lingua dei pezzi: il tipo
// (log₂ 5), le due scelte (doppio, tolto: 2 bit), i suoi numeri in codice γ alla grana. I pezzi sono una libreria,
// come le funzioni che DreamCoder impara: il loro costo si paga una volta per tutte le parole, non a ogni forma.
//
// Il VOTO è in bit, come nel decodificatore (decodifica3d.js): i bit dell'indirizzo più i bit per dire dove la sua forma
// sbaglia rispetto al bersaglio (bitInsieme dello scarto morbido). Vince l'indirizzo che, insieme ai suoi errori, si
// scrive più corto: un pezzo in più vale se toglie più errori di quanto costa scriverlo.
//   voto     di fronte: la sagoma del solido contro il disegno;
//   voto3d   in 3D, a cubetti, contro le immagini mentali del disegno (occhio.js).
import * as A from './alfabeto.js';
import { bitInsieme } from './decodifica3d.js';

export const TIPI_PEZZO = Object.freeze(['blocco', 'colonna', 'palla', 'cono', 'tetto']);

// ---------- il bersaglio: la sagoma della parola, riga 0 in alto. Una cella è dentro se la maggioranza di chi ha
// disegnato l'ha riempita (come la lettura a celle doppie del decodificatore, t ≥ ½). La media sfumata come bersaglio
// non va: anche la forma giusta sbaglierebbe di mezzo in ogni cella incerta, e il voto non distinguerebbe più niente.
export function densita(voce) {
  const b = typeof Buffer !== 'undefined' ? Buffer.from(voce.sagoma, 'base64') : Uint8Array.from(atob(voce.sagoma), (c) => c.charCodeAt(0));
  const T = new Float32Array(voce.n * voce.n);
  for (let i = 0; i < T.length; i++) T[i] = b[i] / 255;
  return T;
}
export const maggioranza = (voce) => densita(voce).map((t) => (t >= 0.5 ? 1 : 0));

// Ma la maggioranza di migliaia di disegni è una media, e una media è tonda: la casa perde gli spigoli, la sedia lo
// schienale. Il bersaglio vero è UN disegno, uno dei più tipici (k = 0 il primo), riempito dove i tratti lo chiudono.
export function bersaglio(voce, k = 0) {
  const b = typeof Buffer !== 'undefined' ? Buffer.from(voce.disegni[k], 'base64') : Uint8Array.from(atob(voce.disegni[k]), (c) => c.charCodeAt(0));
  const T = new Float32Array(voce.n * voce.n);
  for (let i = 0; i < T.length; i++) T[i] = (b[i >> 3] >> (7 - (i & 7))) & 1;
  return T;
}

// la grana dei numeri: quella della cella del quadro (come granaDi(h) nel decodificatore)
export const granaQuadro = (n) => A.granaDi(2 / n);

// ---------- i pezzi, alla grana: è la forma scritta, non quella pensata, a essere giudicata
export function quantizzaPezzi(pezzi, q) {
  const Q = (x) => A.quantizza(x, q);
  // i pezzi tondi si scrivono col raggio (e il cono con le sue mezze altezze): è il raggio a stare sulla grana
  const tondo = (t) => t === 'colonna' || t === 'palla' || t === 'cono';
  return pezzi.map((p) => {
    const w = tondo(p.tipo) ? 2 * Math.max(q, Q(p.w / 2)) : Math.max(q, Q(p.w));
    const h = p.tipo === 'cono' ? 2 * Math.max(q, Q(p.h / 2)) : Math.max(q, Q(p.h));
    // il cono: il raggio di sopra, alla grana; k è quello che ne resta
    const r1 = p.tipo === 'cono' ? Math.max(0, Q((p.k ?? 1) * w / 2)) : w / 2;
    return { tipo: p.tipo, cx: Q(p.cx), cz: Q(p.cz), w, d: Math.max(q, Q(p.d ?? p.w)), h, k: r1 / (w / 2), r1, doppio: !!p.doppio, tolto: !!p.tolto };
  });
}

// il tetto: le due falde sono i lati di un cubo di lato 4 ruotato attorno a y. La falda destra passa per il mezzo del
// lato (w/4, 0) con la normale verso fuori (h, w/2); l'angolo si scrive in gradi interi (la grana di rot) e il centro
// del cubo alla grana q. Il giudice usa questi numeri già arrotondati: giudica quello che è scritto.
const LATO_TAGLIO = 4;
function falde(p, q) {
  const phi = Math.round(-Math.atan2(p.w / 2, p.h) * 180 / Math.PI), a = phi * Math.PI / 180;
  const nx = Math.cos(a), nz = -Math.sin(a);
  const cx = A.quantizza(p.w / 4 + nx * LATO_TAGLIO / 2, q), cz = A.quantizza(nz * LATO_TAGLIO / 2, q);
  return { phi, c: Math.cos(a), s: Math.sin(a), cx, cz };
}

const posti = (p) => (p.doppio ? [[p.cx, 0, p.cz], [-p.cx, 0, p.cz]] : [[p.cx, 0, p.cz]]);

// il pezzo posato. Il tetto si scrive già al suo posto (Sculta-Pipe vuole una primitiva in testa a ogni catena): il
// blocco in at=, i due cubi delle falde ruotati e spostati (rot, poi move), uno per copia.
function posato(p, q) {
  const r = p.w / 2;
  if (p.tipo !== 'tetto') {
    const prim = p.tipo === 'blocco' ? A.box(p.w, p.d, p.h) : p.tipo === 'colonna' ? A.cyl(r, p.h)
      : p.tipo === 'palla' ? A.sfera(r) : A.tornio([[r, -p.h / 2], [p.r1 ?? p.k * r, p.h / 2]]);
    return A.posa(prim, posti(p));
  }
  const f = falde(p, q), cubo = A.box(LATO_TAGLIO, LATO_TAGLIO, LATO_TAGLIO);
  let n = null;
  for (const [x, , z] of posti(p)) {
    const t = A.togli(A.togli(A.posa(A.box(p.w, p.d, p.h), [x, 0, z]), A.sposta(A.ruota(cubo, [0, f.phi, 0]), [x + f.cx, 0, z + f.cz])),
      A.sposta(A.ruota(cubo, [0, 180 - f.phi, 0]), [x - f.cx, 0, z + f.cz]));
    n = n ? A.unisci(n, t) : t;
  }
  return n;
}

export function alberoDaPezzi(pezzi, q = 1e-3) {
  let albero = null;
  for (const p of pezzi) if (!p.tolto) { const n = posato(p, q); albero = albero ? A.unisci(albero, n) : n; }
  if (!albero) return null; // scavare nel niente non fa niente
  for (const p of pezzi) if (p.tolto) albero = A.togli(albero, posato(p, q));
  return albero;
}

// il peso nella lingua dei pezzi
const NUMERI = { blocco: ['w', 'd', 'h'], colonna: ['w', 'h'], palla: ['w'], cono: ['w', 'h', 'r1'], tetto: ['w', 'd', 'h'] };
export function pesoPezzi(pezzi, q) {
  let b = A.gamma(pezzi.length + 1);
  for (const p of pezzi) {
    b += Math.log2(TIPI_PEZZO.length) + 2 + A.bitNumero(p.cx, q) + A.bitNumero(p.cz, q);
    for (const k of NUMERI[p.tipo]) {
      // la profondità del blocco e del tetto: un bit per dire «uguale alla larghezza» (la base quadrata, il caso
      // comune), altrimenti il bit e il numero. Così un blocco non costa più di una colonna solo perché ha un numero in più.
      if (k === 'd') { b += 1 + (p.d === p.w ? 0 : A.bitNumero(p.d, q)); continue; }
      b += A.bitNumero(p[k], q);
    }
  }
  return b;
}

// ---------- a cubetti, a copertura morbida (mezza cella di sfumatura sul bordo)
// la distanza (negativa dentro) di un pezzo, nel suo riferimento: le stesse formule di alfabeto.compila
function scatola(x, y, z, hx, hy, hz) {
  const qx = Math.abs(x) - hx, qy = Math.abs(y) - hy, qz = Math.abs(z) - hz;
  const ox = qx > 0 ? qx : 0, oy = qy > 0 ? qy : 0, oz = qz > 0 ? qz : 0, m = qx > qy ? (qx > qz ? qx : qz) : (qy > qz ? qy : qz);
  return Math.sqrt(ox * ox + oy * oy + oz * oz) + (m < 0 ? m : 0);
}
function distanza3D(p, f, x, y, z) {
  const r = p.w / 2, hh = p.h / 2;
  if (p.tipo === 'palla') return Math.sqrt(x * x + y * y + z * z) - r;
  if (p.tipo === 'blocco') return scatola(x, y, z, r, p.d / 2, hh);
  if (p.tipo === 'tetto') {
    const L = LATO_TAGLIO / 2, dx = x - f.cx, dz = z - f.cz, ex = x + f.cx;
    // il cubo destro ruotato di phi, il sinistro di 180 − phi: si riporta il punto nel riferimento del cubo con Rᵀ
    const destra = scatola(f.c * dx - f.s * dz, y, f.s * dx + f.c * dz, L, L, L);
    const sinistra = scatola(-f.c * ex - f.s * dz, y, f.s * ex - f.c * dz, L, L, L);
    return Math.max(scatola(x, y, z, r, p.d / 2, hh), -destra, -sinistra);
  }
  const rho = Math.sqrt(x * x + y * y);
  if (p.tipo === 'colonna') {
    const dr = rho - r, dz = Math.abs(z) - hh, or = dr > 0 ? dr : 0, oz = dz > 0 ? dz : 0, m = dr > dz ? dr : dz;
    return Math.sqrt(or * or + oz * oz) + (m < 0 ? m : 0);
  }
  // il tronco di cono come revolve a due punti
  const r1 = p.r1 ?? p.k * r, zc = z < -hh ? -hh : z > hh ? hh : z, R = r + (r1 - r) * (zc + hh) / p.h, dz = Math.abs(z) - hh, rr = rho - R;
  if (dz > 0) return rr > 0 ? Math.sqrt(rr * rr + dz * dz) : dz;
  return Math.max(rr, dz);
}

// i cubetti di un gruppo di pezzi (gli aggiunti o i tolti): la copertura più alta
function copri(pezzi, q, m, V) {
  const passo = 2 / m, cella = (v) => Math.floor((v + 1) / passo);
  for (const p of pezzi) {
    const f = p.tipo === 'tetto' ? falde(p, q) : null;
    const r = Math.max(p.w / 2, p.tipo === 'cono' ? (p.r1 ?? p.k * p.w / 2) : 0), ry = p.tipo === 'blocco' || p.tipo === 'tetto' ? p.d / 2 : r, hz = p.tipo === 'palla' ? p.w / 2 : p.h / 2;
    for (const [px, , pz] of posti(p)) {
      const i0 = Math.max(0, cella(px - r) - 1), i1 = Math.min(m - 1, cella(px + r) + 1);
      const k0 = Math.max(0, cella(-ry) - 1), k1 = Math.min(m - 1, cella(ry) + 1);
      const j0 = Math.max(0, cella(-(pz + hz)) - 1), j1 = Math.min(m - 1, cella(-(pz - hz)) + 1);
      for (let j = j0; j <= j1; j++) {
        const z = 1 - (j + 0.5) * passo - pz;
        for (let i = i0; i <= i1; i++) {
          const x = -1 + (i + 0.5) * passo - px, base = (j * m + i) * m;
          for (let k = k0; k <= k1; k++) {
            const c = 0.5 - distanza3D(p, f, x, -1 + (k + 0.5) * passo, z) / passo;
            if (c > 0) { const v = c < 1 ? c : 1; if (v > V[base + k]) V[base + k] = v; }
          }
        }
      }
    }
  }
  return V;
}

export function voxelPezzi(pezzi, m, V = new Float32Array(m * m * m), q = 1e-3) {
  V.fill(0);
  copri(pezzi.filter((p) => !p.tolto), q, m, V);
  const tolti = pezzi.filter((p) => p.tolto);
  if (tolti.length) { const C = copri(tolti, q, m, new Float32Array(m * m * m)); for (let k = 0; k < V.length; k++) if (C[k] > 0) V[k] = Math.min(V[k], 1 - C[k]); }
  return V;
}

// la sagoma di fronte: il solido a cubetti alla grana del disegno, guardato lungo y (la copertura più alta della fila).
// È voxelPezzi(pezzi, n) proiettato, ma senza fare tutto il cubo: ogni pezzo è simmetrico in y e più largo nel mezzo,
// quindi la sua copertura più alta in una fila è nel cubetto più vicino a y = 0 (y = passo/2). Solo dove c'è un pezzo
// tolto si guarda tutta la fila: lo scavo può essere meno profondo della cosa, e allora di fronte non si vede.
export function sagomaPezzi(pezzi, n, S = new Float32Array(n * n), q = 1e-3) {
  S.fill(0);
  const passo = 2 / n, y0 = passo / 2, cella = (v) => Math.floor((v + 1) / passo);
  const riquadro = (p, px, pz) => {
    const r = Math.max(p.w / 2, p.tipo === 'cono' ? p.r1 ?? 0 : 0), hz = p.tipo === 'palla' ? p.w / 2 : p.h / 2;
    return [Math.max(0, cella(px - r) - 1), Math.min(n - 1, cella(px + r) + 1), Math.max(0, cella(-(pz + hz)) - 1), Math.min(n - 1, cella(-(pz - hz)) + 1)];
  };
  const aggiunti = pezzi.filter((p) => !p.tolto), tolti = pezzi.filter((p) => p.tolto);
  for (const p of aggiunti) {
    const f = p.tipo === 'tetto' ? falde(p, q) : null;
    for (const [px, , pz] of posti(p)) {
      const [i0, i1, j0, j1] = riquadro(p, px, pz);
      for (let j = j0; j <= j1; j++) {
        const z = 1 - (j + 0.5) * passo - pz;
        for (let i = i0; i <= i1; i++) {
          const c = 0.5 - distanza3D(p, f, -1 + (i + 0.5) * passo - px, y0, z) / passo;
          if (c > 0) { const k = j * n + i, v = c < 1 ? c : 1; if (v > S[k]) S[k] = v; }
        }
      }
    }
  }
  if (!tolti.length) return S;
  const scavate = new Uint8Array(n * n);
  for (const p of tolti) for (const [px, , pz] of posti(p)) {
    const [i0, i1, j0, j1] = riquadro(p, px, pz);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (S[j * n + i] > 0) scavate[j * n + i] = 1;
  }
  const copre = (lista, x, y, z) => {
    let c = 0;
    for (const p of lista) {
      const f = p.tipo === 'tetto' ? falde(p, q) : null;
      for (const [px, , pz] of posti(p)) { const v = 0.5 - distanza3D(p, f, x - px, y, z - pz) / passo; if (v > c) c = v; }
    }
    return c > 1 ? 1 : c;
  };
  for (let c = 0; c < n * n; c++) {
    if (!scavate[c]) continue;
    const x = -1 + (c % n + 0.5) * passo, z = 1 - (((c / n) | 0) + 0.5) * passo;
    let s = 0;
    for (let k = 0; k < n; k++) {
      const y = -1 + (k + 0.5) * passo, a = copre(aggiunti, x, y, z);
      if (a <= s) continue;
      const v = Math.min(a, 1 - copre(tolti, x, y, z));
      if (v > s) { s = v; if (s >= 1) break; }
    }
    S[c] = s;
  }
  return S;
}

// la stessa sagoma presa dal campo 3D (per le prove: i cubetti devono dire quello che dice il solido)
export function sagomaAlbero(albero, n, strati = 24) {
  const f = A.compila(albero), S = new Float32Array(n * n), passo = 2 / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = -1 + (i + 0.5) * passo, z = 1 - (j + 0.5) * passo;
    for (let s = 0; s < strati; s++) if (f(x, -1 + (s + 0.5) * 2 / strati, z) <= 0) { S[j * n + i] = 1; break; }
  }
  return S;
}

// ---------- il voto
// (oltre metà delle celle sbagliate il conto dei sottoinsiemi tornerebbe a scendere: la forma rovesciata, giusta solo
// dove non c'è niente, costerebbe poco. Si ferma al massimo: sbagliare più di metà vale quanto sbagliarne metà.)
const errori = (X, Vi) => {
  let E = 0, I = 0, U = 0;
  for (let k = 0; k < Vi.length; k++) { const s = X[k], t = Vi[k]; E += Math.abs(s - t); I += Math.min(s, t); U += Math.max(s, t); }
  return { residuo: bitInsieme(Math.min(E, Vi.length / 2), Vi.length), iou: U > 0 ? I / U : 1 };
};

export function voto(pezzi, T, n, S = null) {
  const q = granaQuadro(n), P = quantizzaPezzi(pezzi, q);
  S = sagomaPezzi(P, n, S ?? undefined, q);
  const e = errori(S, T), indirizzo = pesoPezzi(P, q);
  return { bit: indirizzo + e.residuo, indirizzo, residuo: e.residuo, iou: e.iou, pezzi: P, q, albero: alberoDaPezzi(P, q) };
}

// il voto in 3D: il bersaglio è l'immagine mentale a cubetti (occhio.voxel). La grana dei numeri resta quella del
// disegno (n), perché l'indirizzo è lo stesso. V può essere una lista di immagini mentali (lo stesso disegno immaginato
// in modi diversi, occhio.MODI): vince quella che il solido spiega meglio, e dire quale costa log₂ di quante sono.
export function voto3d(pezzi, V, m, n = m, X = null) {
  const q = granaQuadro(n), P = quantizzaPezzi(pezzi, q);
  X = voxelPezzi(P, m, X ?? undefined, q);
  const lista = V instanceof Uint8Array || V instanceof Float32Array ? [V] : V, scelta = lista.length > 1 ? Math.log2(lista.length) : 0;
  const indirizzo = pesoPezzi(P, q);
  let meglio = null;
  lista.forEach((Vi, quale) => { const e = errori(X, Vi); if (!meglio || e.residuo < meglio.residuo) meglio = { ...e, quale }; });
  const residuo = meglio.residuo + scelta;
  return { bit: indirizzo + residuo, indirizzo, residuo, iou: meglio.iou, immaginata: meglio.quale, pezzi: P, q, albero: alberoDaPezzi(P, q) };
}

// la forma nella lingua dei pezzi: una riga per pezzo
const f2 = (x) => String(+x.toFixed(3));
export function lingua(pezzi, nome = 'forma') {
  if (!pezzi.length) return `${nome} = (niente)`;
  const righe = pezzi.map((p) => {
    const num = NUMERI[p.tipo].map((k) => f2(p[k])).join(', ');
    return `${p.tolto ? '− ' : '+ '}${p.tipo}(${num}) a (${f2(p.cx)}, ${f2(p.cz)})${p.doppio ? ' ×2 a specchio' : ''}`;
  });
  return `${nome} =\n  ${righe.join('\n  ')}`;
}

export const testoPezzi = (pezzi, n, nome = 'forma') => {
  const q = granaQuadro(n), albero = alberoDaPezzi(quantizzaPezzi(pezzi, q), q);
  return albero ? A.scrivi(albero, { q, nome }) : `${nome} = (niente)`;
};
