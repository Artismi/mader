// griglia.js — il bersaglio come griglia di celle piene e vuote.
//
// La griglia copre il riquadro della forma con celle cubiche di lato h (n celle sul lato più lungo, più due celle di
// margine per parte, così che il bordo sia sempre vuoto). Si riempie in due modi:
//   · da un indirizzo (alfabeto.js): una cella è piena se il campo di distanza al suo centro è negativo;
//   · da una mesh .stl: per ogni colonna (x, y) si lancia un raggio lungo z, si contano le facce attraversate e si
//     riempie tra un'entrata e un'uscita (la parità). La mesh deve essere chiusa; se non lo è, la parità sbaglia e lo
//     si vede nella somiglianza.
// Funziona nel browser e in Node.

export const MARGINE = 2;

export function grigliaDa(min, max, n) {
  const lati = [0, 1, 2].map((d) => max[d] - min[d]);
  const h = Math.max(...lati) / n;
  if (!(h > 0)) throw new Error('griglia: la forma è vuota o piatta');
  const dim = lati.map((l) => Math.max(1, Math.ceil(l / h - 1e-9)) + 2 * MARGINE);
  // l'origine è il centro della cella (0, 0, 0); la forma sta in mezzo
  const o = [0, 1, 2].map((d) => (min[d] + max[d]) / 2 - (dim[d] * h) / 2 + h / 2);
  const N = dim[0] * dim[1] * dim[2];
  // le coordinate dei centri, per chi valuta molte volte lo stesso campo
  const X = new Float64Array(N), Y = new Float64Array(N), Z = new Float64Array(N);
  let i = 0;
  for (let k = 0; k < dim[2]; k++) for (let j = 0; j < dim[1]; j++) for (let a = 0; a < dim[0]; a++, i++) {
    X[i] = o[0] + a * h; Y[i] = o[1] + j * h; Z[i] = o[2] + k * h;
  }
  return { dim, o, h, N, X, Y, Z };
}

export const indice = (G, a, j, k) => a + G.dim[0] * (j + G.dim[1] * k);

export function riempiDaCampo(G, f) {
  const occ = new Uint8Array(G.N);
  for (let i = 0; i < G.N; i++) occ[i] = f(G.X[i], G.Y[i], G.Z[i]) < 0 ? 1 : 0;
  return occ;
}

// il riquadro di un campo, cercato su una griglia larga e poi ristretto (per i bersagli dati come indirizzo). Una cella
// conta se il campo al suo centro è sotto la sua mezza diagonale: così una parte più sottile della cella non sfugge.
export function riquadroDaCampo(f, raggio, n = 64) {
  let min = [-raggio, -raggio, -raggio], max = [raggio, raggio, raggio];
  for (let giro = 0; giro < 2; giro++) {
    const G = grigliaDa(min, max, n), tocca = G.h * Math.sqrt(3) / 2;
    const a = [Infinity, Infinity, Infinity], b = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < G.N; i++) if (f(G.X[i], G.Y[i], G.Z[i]) < tocca) {
      const p = [G.X[i], G.Y[i], G.Z[i]];
      for (let d = 0; d < 3; d++) { a[d] = Math.min(a[d], p[d] - G.h); b[d] = Math.max(b[d], p[d] + G.h); }
    }
    if (a[0] === Infinity) throw new Error('griglia: il campo è vuoto in quel raggio');
    min = a; max = b;
  }
  return { min, max };
}

// ---------- STL
export function leggiSTL(dati) {
  const u8 = dati instanceof Uint8Array ? dati : new Uint8Array(dati);
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (u8.length >= 84) {
    const n = dv.getUint32(80, true);
    if (84 + 50 * n === u8.length) {
      const T = new Float64Array(9 * n);
      for (let t = 0; t < n; t++) for (let c = 0; c < 9; c++) T[9 * t + c] = dv.getFloat32(84 + 50 * t + 12 + 4 * c, true);
      return T;
    }
  }
  const testo = new TextDecoder().decode(u8), v = [];
  const re = /vertex\s+(\S+)\s+(\S+)\s+(\S+)/g; let m;
  while ((m = re.exec(testo))) v.push(Number(m[1]), Number(m[2]), Number(m[3]));
  if (!v.length || v.length % 9) throw new Error('griglia: STL illeggibile');
  return Float64Array.from(v);
}

export function scriviSTL(T) {
  const n = T.length / 9, buf = new ArrayBuffer(84 + 50 * n), dv = new DataView(buf);
  dv.setUint32(80, n, true);
  for (let t = 0; t < n; t++) {
    const p = (c) => T[9 * t + c];
    const ux = p(3) - p(0), uy = p(4) - p(1), uz = p(5) - p(2), vx = p(6) - p(0), vy = p(7) - p(1), vz = p(8) - p(2);
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    const b = 84 + 50 * t;
    dv.setFloat32(b, nx, true); dv.setFloat32(b + 4, ny, true); dv.setFloat32(b + 8, nz, true);
    for (let c = 0; c < 9; c++) dv.setFloat32(b + 12 + 4 * c, p(c), true);
  }
  return new Uint8Array(buf);
}

export function riquadroTriangoli(T) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < T.length; i += 3) for (let d = 0; d < 3; d++) { if (T[i + d] < min[d]) min[d] = T[i + d]; if (T[i + d] > max[d]) max[d] = T[i + d]; }
  return { min, max };
}

export function riempiDaTriangoli(G, T) {
  const [nx, ny, nz] = G.dim, h = G.h;
  // un raggio che passa esattamente su uno spigolo lo conterebbe due volte: le colonne si spostano di una frazione
  // irrazionale della cella, uguale per tutte
  const sx = h * 1e-6 * Math.SQRT2, sy = h * 1e-6 * Math.PI / 3;
  const colpi = Array.from({ length: nx * ny }, () => []);
  for (let t = 0; t < T.length; t += 9) {
    const ax = T[t], ay = T[t + 1], az = T[t + 2], bx = T[t + 3], by = T[t + 4], bz = T[t + 5], cx = T[t + 6], cy = T[t + 7], cz = T[t + 8];
    const d = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (d === 0) continue; // una faccia verticale: il raggio la sfiora e non la attraversa
    const i0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - G.o[0] - sx) / h)), i1 = Math.min(nx - 1, Math.floor((Math.max(ax, bx, cx) - G.o[0] - sx) / h));
    const j0 = Math.max(0, Math.ceil((Math.min(ay, by, cy) - G.o[1] - sy) / h)), j1 = Math.min(ny - 1, Math.floor((Math.max(ay, by, cy) - G.o[1] - sy) / h));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const px = G.o[0] + i * h + sx, py = G.o[1] + j * h + sy;
      const u = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / d;
      const v = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / d;
      const w = 1 - u - v;
      if (u < 0 || v < 0 || w < 0) continue;
      colpi[i + nx * j].push(u * az + v * bz + w * cz);
    }
  }
  const occ = new Uint8Array(G.N);
  for (let c = 0; c < nx * ny; c++) {
    const z = colpi[c]; if (z.length < 2) continue;
    z.sort((a, b) => a - b);
    let p = 0;
    for (let k = 0; k < nz; k++) {
      const zk = G.o[2] + k * h;
      while (p < z.length && z[p] <= zk) p++;
      if (p % 2 === 1) occ[c + nx * ny * k] = 1;
    }
  }
  return occ;
}

// una mesh chiusa da un campo: per le prove (il bersaglio .stl di una forma nota). Facce cubiche sul bordo delle celle
// piene di una griglia fine: grossolana ma chiusa per costruzione.
export function triangoliDaCelle(G, occ) {
  const [nx, ny, nz] = G.dim, h = G.h, T = [];
  const pieno = (a, j, k) => a >= 0 && j >= 0 && k >= 0 && a < nx && j < ny && k < nz && occ[a + nx * (j + ny * k)] === 1;
  const quad = (p0, p1, p2, p3) => { T.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3); };
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let a = 0; a < nx; a++) {
    if (!pieno(a, j, k)) continue;
    const x0 = G.o[0] + (a - 0.5) * h, y0 = G.o[1] + (j - 0.5) * h, z0 = G.o[2] + (k - 0.5) * h, x1 = x0 + h, y1 = y0 + h, z1 = z0 + h;
    if (!pieno(a - 1, j, k)) quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    if (!pieno(a + 1, j, k)) quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]);
    if (!pieno(a, j - 1, k)) quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
    if (!pieno(a, j + 1, k)) quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]);
    if (!pieno(a, j, k - 1)) quad([x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]);
    if (!pieno(a, j, k + 1)) quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
  }
  return Float64Array.from(T);
}
