// occhio.js — l'immagine mentale: da un disegno piatto, un solido immaginato.
//
// Chi guarda il disegno di una tazza non vede un foglio: vede una cosa tonda, spessa dove il disegno è largo e sottile
// dove è stretto. Qui l'immaginazione è una regola sola: ogni punto dentro la sagoma è il centro di una sfera grande
// quanto la sua distanza dal bordo (la sfera più grande che ci sta), e la cosa immaginata è l'unione di tutte queste
// sfere. È la trasformata dell'asse mediano di Blum (1967) presa alla lettera in 3D; il gonfiare un disegno così è lo
// stesso gesto di Teddy (Igarashi e altri 1999).
//
// Ne vengono:
//   spessore     per ogni cella del disegno, metà dello spessore della cosa immaginata (davanti a +s, dietro a −s);
//   profondita   la mappa di profondità vista di fronte: quanto è vicino all'occhio ogni punto (1 = il più vicino);
//   voxel        la cosa immaginata a cubetti, m³: il bersaglio del giudice in 3D (sagoma.voto3d);
//   nuvola       i punti della sua superficie, per guardarla.
// Il quadro è quello di sagoma.js: x a destra, z in alto, [-1, 1]; y è la profondità, l'occhio sta a y = −∞.
const D2 = (a, b) => a * a + b * b;

// la distanza di ogni cella piena dal bordo: dal centro della cella vuota più vicina, meno mezza cella (il bordo sta a
// metà strada tra un centro pieno e uno vuoto)
export function distanze(T, n) {
  const D = new Float32Array(n * n), vuote = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (!T[j * n + i]) vuote.push(i, j);
  // anche il fuori del quadro è vuoto: la cornice di celle subito oltre il bordo
  for (let k = -1; k <= n; k++) vuote.push(k, -1, k, n, -1, k, n, k);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    if (!T[j * n + i]) continue;
    let m = Infinity;
    for (let v = 0; v < vuote.length; v += 2) { const d = D2(vuote[v] - i, vuote[v + 1] - j); if (d < m) m = d; }
    D[j * n + i] = Math.sqrt(m) - 0.5;
  }
  return D;
}

// metà dello spessore: la sfera più alta che passa sopra quella cella, tra tutte le sfere massime
export function spessore(T, n) {
  const D = distanze(T, n), S = new Float32Array(n * n), passo = 2 / n, centri = [];
  for (let k = 0; k < n * n; k++) if (D[k] > 0) centri.push(k % n, (k / n) | 0, D[k]);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let m = 0;
    for (let c = 0; c < centri.length; c += 3) {
      const r = centri[c + 2], d = D2(centri[c] - i, centri[c + 1] - j);
      if (d < r * r) { const h = r * r - d; if (h > m) m = h; }
    }
    S[j * n + i] = Math.sqrt(m) * passo;
  }
  return S;
}

// I MODI DI IMMAGINARE. Le sfere vanno bene per le cose nate (una nuvola, un albero, un cane); non per tutte:
//   palla   l'unione delle sfere massime (sopra): tondo, spesso dove è largo;
//   cubo    l'unione dei CUBI massimi (la distanza dal bordo misurata come il re degli scacchi, il massimo tra
//           orizzontale e verticale): facce piatte davanti e dietro, spigoli vivi; una casa resta una casa;
//   tornio  la cosa gira attorno al suo asse verticale (quello della sagoma: la media delle colonne piene): ogni riga
//           è un disco largo quanto la riga. Una tazza, un faro, una candela, un fungo.
// Nessuno dei tre è giusto per tutto. Il giudice (sagoma.voto3d) li prova tutti e tiene quello che il solido spiega
// meglio, pagando log₂ 3 bit per dire quale: chi guarda sceglie come immaginare.
export const MODI = Object.freeze(['palla', 'cubo', 'tornio']);

export function spessoreCubo(T, n) {
  // la distanza a scacchiera dal bordo (meno mezza cella) e l'unione dei cubi: lo spessore in una cella è il più
  // grande dei mezzi lati dei cubi che la coprono
  const D = new Float32Array(n * n), vuote = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (!T[j * n + i]) vuote.push(i, j);
  for (let k = -1; k <= n; k++) vuote.push(k, -1, k, n, -1, k, n, k);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    if (!T[j * n + i]) continue;
    let m = Infinity;
    for (let v = 0; v < vuote.length; v += 2) { const d = Math.max(Math.abs(vuote[v] - i), Math.abs(vuote[v + 1] - j)); if (d < m) m = d; }
    D[j * n + i] = m - 0.5;
  }
  const S = new Float32Array(n * n), passo = 2 / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const r = D[j * n + i];
    if (!(r > 0)) continue;
    const a = Math.floor(r);
    for (let y = Math.max(0, j - a); y <= Math.min(n - 1, j + a); y++) for (let x = Math.max(0, i - a); x <= Math.min(n - 1, i + a); x++) {
      const k = y * n + x; if (r * passo > S[k]) S[k] = r * passo;
    }
  }
  return S;
}

export function spessoreTornio(T, n) {
  let somma = 0, conta = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (T[j * n + i]) { somma += i + 0.5; conta++; }
  const asse = conta ? somma / conta : n / 2, S = new Float32Array(n * n), passo = 2 / n;
  for (let j = 0; j < n; j++) {
    let R = 0;
    for (let i = 0; i < n; i++) if (T[j * n + i]) R = Math.max(R, Math.abs(i + 0.5 - asse) + 0.5);
    for (let i = 0; i < n; i++) {
      const d = Math.abs(i + 0.5 - asse);
      if (T[j * n + i] && d < R) S[j * n + i] = Math.sqrt(R * R - d * d) * passo;
    }
  }
  return S;
}

// Ma se il giudice potesse scegliere liberamente come immaginare, vincerebbe sempre la palla: un'unione di sfere si imita
// benissimo con delle sfere, e il moscerino farebbe palle per ogni cosa. Come immaginare lo decide l'occhio, prima della
// mano, da quello che sa della cosa (la categoria del lessico): le cose fatte sono squadrate o tornite, le cose nate
// sono tonde o tornite. Tra le due il giudice sceglie in bit.
export const modiPer = (categoria) => (categoria === 'oggetto fatto' ? ['cubo', 'tornio'] : ['palla', 'tornio']);

export const spessoreDi = (modo, T, n) => (modo === 'cubo' ? spessoreCubo(T, n) : modo === 'tornio' ? spessoreTornio(T, n) : spessore(T, n));

export function profondita(S) {
  let max = 0; for (const s of S) if (s > max) max = s;
  return S.map((s) => (s > 0 ? s / (max || 1) : 0));
}

// la cosa immaginata a cubetti: indice (j·m + i)·m + k, con j la riga (z dall'alto), i la colonna (x), k la profondità
// (y da −1 a 1). Il disegno è n×n; il cubo m³ con m che divide n o n che divide m.
export function voxel(S, n, m = n) {
  const V = new Uint8Array(m * m * m), passo = 2 / m;
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
    const s = S[Math.min(n - 1, Math.floor((j + 0.5) * n / m)) * n + Math.min(n - 1, Math.floor((i + 0.5) * n / m))];
    if (!(s > 0)) continue;
    for (let k = 0; k < m; k++) { const y = -1 + (k + 0.5) * passo; if (Math.abs(y) < s) V[(j * m + i) * m + k] = 1; }
  }
  return V;
}

// i punti della superficie: davanti e dietro per ogni cella, e i fianchi dove lo spessore cambia di più di un passo
export function nuvola(S, n) {
  const P = [], passo = 2 / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const s = S[j * n + i];
    if (!(s > 0)) continue;
    const x = -1 + (i + 0.5) * passo, z = 1 - (j + 0.5) * passo;
    P.push(x, -s, z, x, s, z);
    // i fianchi: verso la vicina più sottile, punti in colonna tra i due spessori
    let vicina = s;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = i + di, b = j + dj, t = a < 0 || b < 0 || a >= n || b >= n ? 0 : S[b * n + a];
      if (t < vicina) vicina = t;
    }
    for (let y = vicina + passo; y < s; y += passo) P.push(x, -y, z, x, y, z);
  }
  return Float32Array.from(P);
}

export function immagineMentale(T, n, modo = 'palla') {
  const S = spessoreDi(modo, T, n);
  return { n, modo, spessore: S, profondita: profondita(S), nuvola: nuvola(S, n) };
}
