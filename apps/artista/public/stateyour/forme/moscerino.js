// moscerino.js — il cervello di un moscerino che impara a dire, da una parola, l'indirizzo di una forma solida.
//
// È lo schema del CORPO A FUNGO della drosofila, la parte dove la mosca impara gli odori:
//   odore → GLOMERULI      la parola non entra come stringa ma come le sue voci nel lessico (i sensi, gli antenati
//                          «è un», le parti, ciò di cui è parte: strumenti/estrai_parole.mjs); ogni voce cade in un
//                          glomerulo, scelto dalla sorgente. Parole vicine nel lessico hanno odori che si somigliano.
//   → CELLULE DI KENYON    tante, ognuna ascolta pochi glomeruli presi a caso; un'inibizione comune (il neurone APL)
//                          lascia accese solo le più eccitate. Il codice è rado: ogni parola accende un piccolo gruppo.
//   → USCITE (MBON)        la somma dei pesi delle cellule accese. Qui le uscite sono i numeri di pochi PEZZI
//                          (sagoma.js): c'è o non c'è, che primitiva è, dove sta, quanto è larga e alta, come si stringe.
// Si impara solo sulle sinapsi Kenyon → uscita, come nella mosca. Glomeruli e collegamenti restano quelli di nascita.
//
// Come si impara: senza gradiente. Si scuotono a caso TUTTI i pesi insieme, un po' in un verso e un po' nel verso opposto
// (coppie speculari), si guarda con il giudice (sagoma.voto, in bit) quale scossa ha fatto meglio su tutte le parole,
// e si sposta il cervello verso le scosse buone (strategie evolutive: Rechenberg e Schwefel, anni '60–'70; la stima
// del gradiente dalle scosse è quella di Salimans e altri 2017). Ogni scossa viene dalla sorgente: stesso nome, stesso
// cervello; un altro ramo della sorgente, un altro moscerino che impara a modo suo (indirizzi paralleli).
//
// I numeri dell'anatomia (ricordati dalla letteratura, da ricontrollare sulle fonti prima di citarli altrove):
//   circa 51 glomeruli nel lobo antennale; circa 2000 cellule di Kenyon per lato; ogni cellula riceve in media
//   6–7 ingressi da glomeruli presi senza un disegno apparente (Caron e altri 2013); a un odore risponde circa il 5–10%
//   delle cellule (Turner e altri 2008; Honegger e altri 2011); 34 MBON di 21 tipi (Aso e altri 2014).
import { sorgente } from '../camera/eventi.js';
import { TIPI_PEZZO, voto, voto3d, bersaglio, testoPezzi, lingua } from './sagoma.js';
import { modiPer, spessoreDi, voxel } from './occhio.js';
import { leggiDisegno } from './lettura.js';

export const ANATOMIA = Object.freeze({ glomeruli: 51, kenyon: 2000, ingressi: 7, accese: 0.05 });
export const PEZZI = 6;
// c'è; il tipo (un'uscita per tipo, vince la più alta: nessuno è favorito quando sono pari); cx, cz, w, d, h, k;
// doppio (a specchio) e tolto (scava): sì se l'uscita è positiva
export const PER_PEZZO = 1 + TIPI_PEZZO.length + 6 + 2;
export const USCITE = PEZZI * PER_PEZZO;

export const OPZIONI = Object.freeze({
  coppie: 24, // scosse per generazione (ognuna con la sua speculare)
  sigma: 0.15, // ampiezza della scossa di un'uscita
  passo: 1, // quanto si sposta il cervello verso le scosse buone (in sigma, per la somma dei ranghi diviso le coppie)
  prudente: false, // tenere il passo solo se il cervello migliora (dopo insegna(): vicino a una buona forma)
});

const sig = (x) => 1 / (1 + Math.exp(-x));
const normale = (u, k) => { const a = u(2 * k), b = u(2 * k + 1); return Math.sqrt(-2 * Math.log(1 - a)) * Math.cos(2 * Math.PI * b); };

// ---------- la nascita: glomeruli e collegamenti dalla sorgente, i pesi piccoli e a caso
// I GIUDICI: 'sagoma' guarda solo di fronte (il disegno com'è); 'solido' confronta in 3D, a cubetti, con le immagini
// mentali del disegno (occhio.js: le due ammesse dalla categoria della parola, occhio.modiPer) e tiene la più vicina:
// lì contano anche la profondità, la rotondità e gli spigoli.
export const CUBI = 16; // il lato del cubo del giudice in 3D: metà del disegno, per fare presto

export function nasci(nome = 'moscerino', rami = null, { giudice = 'sagoma' } = {}) {
  const fonte = sorgente(`forme/${nome}`, rami), { glomeruli: G, kenyon: K, ingressi: I } = ANATOMIA;
  const scegli = fonte.serie('collegamenti'), da = new Int32Array(K * I);
  for (let k = 0; k < K * I; k++) da[k] = Math.min(G - 1, Math.floor(scegli(k) * G));
  const W = new Float32Array(K * USCITE), u = fonte.serie('pesi di nascita');
  for (let k = 0; k < W.length; k++) W[k] = normale(u, k) * 0.5;
  // nasce con tutti i pezzi aperti (la soglia del «c'è» a +1, uno scarto delle uscite): è il giudice a chiuderli.
  // Un pezzo chiuso non si vede, e quello che non si vede non riceve più giudizi: se nascessero chiusi, a caso, molti
  // resterebbero chiusi per sempre.
  // Doppio e tolto nascono a −1: un pezzo comincia singolo e aggiunto, e a scavare o a specchiarsi ci arriva se conviene.
  const b = new Float32Array(USCITE);
  for (let p = 0; p < PEZZI; p++) { const o = p * PER_PEZZO; b[o] = 1; b[o + PER_PEZZO - 2] = -1; b[o + PER_PEZZO - 1] = -1; }
  return { nome, fonte, da, W, b, giudice, generazione: 0 };
}

// ---------- l'odore di una parola, nei glomeruli
export function odore(m, voci) {
  const G = ANATOMIA.glomeruli, o = new Float32Array(G), dove = m.fonte.sotto('glomeruli');
  for (const v of voci) o[Math.min(G - 1, Math.floor(dove(v) * G))] += 1;
  let s = 0; for (const x of o) s += x * x; s = Math.sqrt(s) || 1;
  for (let i = 0; i < G; i++) o[i] /= s;
  return o;
}

// le cellule di Kenyon accese: le più eccitate, una quota fissa (l'APL); a parità vince l'indice più basso
export function kenyon(m, o) {
  const { kenyon: K, ingressi: I, accese } = ANATOMIA, e = new Float32Array(K);
  for (let k = 0; k < K; k++) { let s = 0; for (let i = 0; i < I; i++) s += o[m.da[k * I + i]]; e[k] = s; }
  const ordine = Array.from({ length: K }, (_, k) => k).sort((a, b) => e[b] - e[a] || a - b);
  return Int32Array.from(ordine.slice(0, Math.round(K * accese)).filter((k) => e[k] > 0));
}

export function uscite(m, accese, W = m.W, b = m.b, out = new Float32Array(USCITE)) {
  const s = 1 / Math.sqrt(Math.max(1, accese.length));
  for (let u = 0; u < USCITE; u++) out[u] = b[u];
  for (const k of accese) { const r = k * USCITE; for (let u = 0; u < USCITE; u++) out[u] += W[r + u] * s; }
  return out;
}

// dalle uscite ai pezzi
export function pezziDa(out) {
  const pezzi = [], T = TIPI_PEZZO.length;
  for (let p = 0; p < PEZZI; p++) {
    const o = p * PER_PEZZO;
    if (out[o] <= 0) continue;
    let t = 0; for (let i = 1; i < T; i++) if (out[o + 1 + i] > out[o + 1 + t]) t = i;
    const v = o + 1 + T;
    // Gli stessi numeri valgono per tutti i tipi, e devono voler dire la stessa cosa: se un tipo ne ignorasse uno, quel
    // numero andrebbe alla deriva, e passare a un altro tipo darebbe una forma a caso (la scossa sarebbe scartata e
    // il pezzo resterebbe del tipo di prima per sempre). Così la palla è larga quanto la media di larghezza e altezza,
    // La profondità invece è sua (fino a 2, il quadro intero: uno scavo può passare da parte a parte).
    const tipo = TIPI_PEZZO[t], w = 2 * sig(out[v + 2]), h = 2 * sig(out[v + 4]), wp = tipo === 'palla' ? (w + h) / 2 : w;
    pezzi.push({
      tipo, cx: Math.tanh(out[v]), cz: Math.tanh(out[v + 1]),
      w: wp, d: 2 * sig(out[v + 3]), h: tipo === 'palla' ? wp : h, k: 2 * sig(out[v + 5]),
      doppio: out[v + 6] > 0, tolto: out[v + 7] > 0,
    });
  }
  return pezzi;
}

// ---------- le parole, pronte per il cervello
export function prepara(m, dati, parole) {
  return parole.map((p) => {
    const voce = dati.parole[p];
    if (!voce) throw new Error(`moscerino: «${p}» non è tra le parole disegnate`);
    const T = bersaglio(voce), w = { parola: p, n: voce.n, T, accese: kenyon(m, odore(m, voce.odori)) };
    if (m.giudice === 'solido') { w.modi = modiPer(voce.categoria); w.V = w.modi.map((modo) => voxel(spessoreDi(modo, T, voce.n), voce.n, CUBI)); }
    return w;
  });
}

// quello che il moscerino dice per una parola preparata
export function di(m, w, W = m.W, b = m.b) {
  const pezzi = pezziDa(uscite(m, w.accese, W, b));
  const v = m.giudice === 'solido' ? voto3d(pezzi, w.V, CUBI, w.n) : voto(pezzi, w.T, w.n);
  return { parola: w.parola, ...v, testo: testoPezzi(pezzi, w.n, nomeDi(w.parola)), lingua: lingua(v.pezzi, nomeDi(w.parola)) };
}
const nomeDi = (p) => p.normalize('NFD').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'forma';

// ---------- una generazione di apprendimento
// Le sinapsi scosse sono solo quelle delle cellule accese da qualche parola: le altre non cambiano nulla di ciò che il
// giudice vede, e scuoterle sarebbe solo rumore.
export function generazione(m, insieme, opzioni = {}) {
  const O = { ...OPZIONI, ...opzioni };
  const righe = [...new Set(insieme.flatMap((w) => [...w.accese]))].sort((a, b) => a - b);
  const posto = new Map(righe.map((k, i) => [k, i]));
  const D = righe.length * USCITE + USCITE; // le sinapsi in gioco e le soglie delle uscite
  // un'uscita somma le sinapsi delle cellule accese diviso √(accese): scuotendo ognuna di σ, l'uscita si scuote di σ;
  // la soglia di un'uscita è una sinapsi sola, la si scuote di σ/√(accese) perché pesi quanto le altre
  const A = Math.max(1, Math.round(ANATOMIA.kenyon * ANATOMIA.accese)), sw = O.sigma, sb = O.sigma / Math.sqrt(A);
  const fonte = m.fonte.sotto(`generazione ${m.generazione}`);
  const W = new Float32Array(m.W), b = new Float32Array(m.b);
  const valuta = () => insieme.map((w) => di(m, w, W, b).bit);
  const applica = (eps, segno) => {
    let d = 0;
    for (const k of righe) { const r = k * USCITE; for (let u = 0; u < USCITE; u++, d++) W[r + u] = m.W[r + u] + segno * sw * eps[d]; }
    for (let u = 0; u < USCITE; u++, d++) b[u] = m.b[u] + segno * sb * eps[d];
  };
  const prove = [];
  for (let c = 0; c < O.coppie; c++) {
    const u = fonte.serie(`scossa ${c}`), eps = new Float32Array(D);
    for (let d = 0; d < D; d++) eps[d] = normale(u, d);
    applica(eps, +1); const piu = valuta();
    applica(eps, -1); const meno = valuta();
    prove.push({ eps, piu, meno });
  }
  // Ogni parola giudica le scosse per conto suo, in ranghi (conta l'ordine, non la scala dei bit), centrati: la scossa
  // migliore −0.5, la peggiore +0.5. Il suo giudizio vale solo per le sinapsi che la toccano: quelle delle sue cellule
  // accese e le soglie (che toccano tutte le parole: lì il giudizio è la media).
  const g = new Float32Array(D);
  insieme.forEach((w, i) => {
    const tutti = prove.flatMap((p, c) => [[p.piu[i], 2 * c], [p.meno[i], 2 * c + 1]]).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    const rango = new Float32Array(2 * O.coppie);
    tutti.forEach(([, j], r) => { rango[j] = r / (tutti.length - 1) - 0.5; });
    prove.forEach((p, c) => {
      const f = rango[2 * c] - rango[2 * c + 1];
      if (!f) return;
      for (const k of w.accese) { const d0 = posto.get(k) * USCITE; for (let u = 0; u < USCITE; u++) g[d0 + u] += f * p.eps[d0 + u]; }
      const d0 = righe.length * USCITE; for (let u = 0; u < USCITE; u++) g[d0 + u] += f * p.eps[d0 + u] / insieme.length;
    });
  });
  // ci si sposta contro il rango (rango basso = pochi bit = meglio)
  const Wprima = O.prudente ? new Float32Array(m.W) : null, bprima = O.prudente ? new Float32Array(m.b) : null;
  if (O.prudente) O.prima = bitMedi(m, insieme);
  const scala = O.passo / O.coppie;
  let d = 0;
  for (const k of righe) { const r = k * USCITE; for (let u = 0; u < USCITE; u++, d++) m.W[r + u] -= scala * sw * g[d]; }
  for (let u = 0; u < USCITE; u++, d++) m.b[u] -= scala * sb * g[d];
  // il passo si tiene solo se il cervello, su tutte le parole, è migliorato (se no si torna indietro): le scosse
  // dicono una direzione, non quanto andarci, e vicino a una buona forma un passo intero la rovinerebbe
  if (O.prudente) {
    const dopo = bitMedi(m, insieme);
    if (dopo > O.prima) { m.W.set(Wprima); m.b.set(bprima); }
  }
  m.generazione++;
  let migliore = 0;
  insieme.forEach((_, i) => { migliore += Math.min(...prove.map((p) => Math.min(p.piu[i], p.meno[i]))); });
  return { generazione: m.generazione, migliore: migliore / insieme.length, sinapsi: D };
}

export function bitMedi(m, insieme) {
  let s = 0; for (const w of insieme) s += di(m, w).bit; return s / insieme.length;
}

// ---------- il collasso: il moscerino che guarda la cosa
// L'istinto (il cervello imparato) dà una prima forma per la parola. Poi il moscerino GUARDA il disegno: i pesi delle
// cellule accese da quella parola, e solo quelli, si scuotono ancora, una scossa per ramo della sorgente
// (`collasso/<parola>`, ramo 0, 1, 2…), e si tiene la scossa che il giudice preferisce (una strategia (1+1) con la
// regola di 1/5 di Rechenberg: se riesce più di una volta su cinque la scossa cresce, se no cala). Mentre pensa a
// quella cosa il cervello ha pesi suoi; il cervello imparato non cambia.
// Quello che resta è il PENSIERO: la fila dei rami tenuti. Con il nome del moscerino e la parola, il pensiero basta a
// rifare la forma (gli stessi rami danno le stesse scosse); i suoi bit sono quelli degli scarti tra un ramo tenuto e
// il successivo, in codice γ. È un indirizzo della forma scritto nella lingua del moscerino: tanto più corto quanto
// più l'istinto c'era già vicino.
export function collassa(m, w, { prove = 400, sigma = OPZIONI.sigma * 2 } = {}) {
  const fonte = m.fonte.sotto(`collasso/${w.parola}`), righe = [...w.accese], D = righe.length * USCITE;
  const W = new Float32Array(m.W), passi = [], prima_ = new Float32Array(D);
  let ora = di(m, w, W), s = sigma, ultimo = -1, bitPensiero = 0;
  const prima = ora;
  for (let k = 0; k < prove; k++) {
    const u = fonte.serie(`ramo ${k}`), eps = new Float32Array(D);
    for (let d = 0; d < D; d++) eps[d] = normale(u, d);
    // la prova su una copia delle sole righe in gioco: se la si scarta si torna ai valori di prima esatti
    // (togliere la scossa non li ridarebbe al bit, e ripensa() non tornerebbe)
    let d = 0;
    for (const c of righe) { const r = c * USCITE; for (let o = 0; o < USCITE; o++, d++) { prima_[d] = W[r + o]; W[r + o] += s * eps[d]; } }
    const prova = di(m, w, W);
    if (prova.bit < ora.bit) {
      ora = prova; passi.push(k); bitPensiero += 2 * Math.floor(Math.log2(k - ultimo)) + 1; ultimo = k; s *= 1.5;
    } else {
      d = 0;
      for (const c of righe) { const r = c * USCITE; for (let o = 0; o < USCITE; o++, d++) W[r + o] = prima_[d]; }
      s *= 1.5 ** -0.25;
    }
  }
  // anche il numero dei rami tenuti va detto (γ), perché il pensiero si possa leggere senza separatori
  bitPensiero += 2 * Math.floor(Math.log2(passi.length + 1)) + 1;
  return { ...ora, istinto: prima, pensiero: passi, bitPensiero, bitDetto: bitPensiero + ora.residuo };
}

// il pensiero riletto: dal nome del moscerino, dalla parola e dalla fila dei rami tenuti, la stessa forma
// (la scossa di ogni ramo e la sua ampiezza si rifanno: l'ampiezza dipende solo da quali rami sono stati tenuti)
export function ripensa(m, w, pensiero, { prove = 400, sigma = OPZIONI.sigma * 2 } = {}) {
  const fonte = m.fonte.sotto(`collasso/${w.parola}`), righe = [...w.accese], D = righe.length * USCITE;
  const W = new Float32Array(m.W), tenuti = new Set(pensiero);
  let s = sigma;
  const fine = pensiero.length ? Math.max(...pensiero) : -1;
  for (let k = 0; k <= fine && k < prove; k++) {
    if (tenuti.has(k)) {
      const u = fonte.serie(`ramo ${k}`);
      let d = 0;
      for (const c of righe) { const r = c * USCITE; for (let o = 0; o < USCITE; o++, d++) W[r + o] += s * normale(u, d); }
      s *= 1.5;
    } else s *= 1.5 ** -0.25;
  }
  return di(m, w, W);
}

// ---------- insegnare: la lettura dell'occhio scritta nelle sinapsi
// L'occhio (lettura.js) legge il disegno in pezzi. Quei pezzi si traducono in uscite (uscitePer, l'inverso di pezziDa),
// e le uscite si scrivono nelle sinapsi Kenyon → uscita delle cellule accese dalla parola, con la regola del delta
// (Widrow e Hoff 1960): l'errore di ogni uscita corregge, in parti uguali, le sinapsi che l'hanno prodotta. È il modo in
// cui il corpo a fungo impara davvero: la dopamina cambia le sinapsi delle cellule accese, e solo quelle. Le parole
// che condividono cellule si disturbano un poco: per questo si ripassa più volte.
const logit = (y) => Math.log(y / (1 - y));
const dentro = (y, a = 1e-3) => Math.min(1 - a, Math.max(a, y));
export function uscitePer(pezzi) {
  const out = new Float32Array(USCITE), T = TIPI_PEZZO.length;
  for (let p = 0; p < PEZZI; p++) {
    const o = p * PER_PEZZO, x = pezzi[p];
    if (!x) { out[o] = -1; for (let i = 0; i < T; i++) out[o + 1 + i] = 0; out[o + PER_PEZZO - 2] = -1; out[o + PER_PEZZO - 1] = -1; continue; }
    out[o] = 1;
    for (let i = 0; i < T; i++) out[o + 1 + i] = TIPI_PEZZO[i] === x.tipo ? 1 : -1;
    const v = o + 1 + T, w = x.tipo === 'palla' ? x.w : x.w, h = x.tipo === 'palla' ? x.w : x.h;
    out[v] = Math.atanh(dentro((x.cx + 1) / 2) * 2 - 1); out[v + 1] = Math.atanh(dentro((x.cz + 1) / 2) * 2 - 1);
    out[v + 2] = logit(dentro(w / 2)); out[v + 3] = logit(dentro((x.d ?? w) / 2)); out[v + 4] = logit(dentro(h / 2));
    out[v + 5] = logit(dentro((x.k ?? 1) / 2)); out[v + 6] = x.doppio ? 1 : -1; out[v + 7] = x.tolto ? 1 : -1;
  }
  return out;
}

// la lettura di una parola preparata, con il giudice del moscerino
export function leggi(m, w) {
  const giudice = m.giudice === 'solido' ? (P) => voto3d(P, w.V, CUBI, w.n).bit : (P) => voto(P, w.T, w.n).bit;
  return leggiDisegno(w.T, w.n, { giudice, pezzi: PEZZI });
}

// Con `pulita` si insegna senza bersagli finti:
// - i pezzi vanno in un ordine fisso (prima gli aggiunti, poi per tipo, dal basso), così il tetto di una parola e quello
//   di un'altra cadono nello stesso posto;
// - in un posto vuoto conta solo il «c'è» (che deve dire no): il tipo e i numeri di un pezzo che non c'è non si
//   insegnano;
// - impara anche la soglia, che è di tutte le parole.
// È la regola del delta normalizzata (Nagumo e Noda 1967): l'ingresso è (s,…,s,1) con |x|² = A·s² + 1 = 2, e il passo ½
// diviso |x|² dà ¼ alle sinapsi; la soglia ne prende un N-esimo, perché la condividono N parole.
// In ogni caso il moscerino si ricorda quello che gli è stato insegnato (`ricorda`).
export const ordinaPezzi = (pezzi) => [...pezzi].sort((a, b) => (!!a.tolto - !!b.tolto) || TIPI_PEZZO.indexOf(a.tipo) - TIPI_PEZZO.indexOf(b.tipo) || a.cz - b.cz || a.cx - b.cx);
export function insegna(m, insieme, letture, { giri = 30, pulita = false } = {}) {
  const pezzi = letture.map((l) => (pulita ? ordinaPezzi(l.pezzi) : l.pezzi));
  const bersagli = pezzi.map((p) => uscitePer(p)), out = new Float32Array(USCITE);
  const conta = pezzi.map((p) => { const k = new Uint8Array(USCITE).fill(1); if (pulita) for (let q = p.length; q < PEZZI; q++) for (let i = 1; i < PER_PEZZO; i++) k[q * PER_PEZZO + i] = 0; return k; });
  for (let g = 0; g < giri; g++) {
    insieme.forEach((w, i) => {
      uscite(m, w.accese, m.W, m.b, out);
      const s = 1 / Math.sqrt(Math.max(1, w.accese.length));
      if (!pulita) {
        // l'errore diviso le cellule accese: ognuna ne corregge la sua parte (passo ½: metà dell'errore per volta)
        for (const k of w.accese) { const r = k * USCITE; for (let u = 0; u < USCITE; u++) m.W[r + u] += 0.5 * (bersagli[i][u] - out[u]) * s; }
        return;
      }
      for (let u = 0; u < USCITE; u++) {
        if (!conta[i][u]) continue;
        const e = 0.25 * (bersagli[i][u] - out[u]);
        for (const k of w.accese) m.W[k * USCITE + u] += e * s;
        m.b[u] += e / insieme.length;
      }
    });
  }
  ricorda(m, insieme, letture);
}

// ---------- la memoria delle forme, l'istinto che sceglie, lo sguardo tra i ricordi
// Il confronto su parole mai viste (ricerca/esperimenti) ha detto tre cose:
// - l'odore (i synset hashati nei glomeruli) non predice la forma: la correlazione di rango tra somiglianza d'odore e
//   somiglianza dei disegni è zero;
// - l'istinto che MESCOLA i numeri di forme diverse fa una forma che non è nessuna, peggio della forma vuota; RICHIAMARE
//   una forma intera fa meglio;
// - a generalizzare è l'occhio: guardare il disegno tra le forme ricordate e poi collassare costa meno della metà.
// La memoria è una cellula d'uscita per ogni cosa imparata, che tiene le cellule di Kenyon che l'hanno accesa (Hebb: un
// colpo solo) e la forma che l'occhio ci aveva letto.
export function ricorda(m, insieme, letture) {
  m.ricordi ??= [];
  insieme.forEach((w, i) => {
    const r = { parola: w.parola, accese: Int32Array.from(w.accese), pezzi: letture[i].pezzi.map((p) => ({ ...p })) };
    const j = m.ricordi.findIndex((x) => x.parola === w.parola);
    if (j < 0) m.ricordi.push(r); else m.ricordi[j] = r;
  });
}

// l'istinto che sceglie: vince il ricordo con più cellule accese in comune con la parola (a parità, il primo ricordato)
export function richiama(m, w) {
  if (!m.ricordi?.length) return null;
  const mie = new Set(w.accese);
  let meglio = null, quante = -1;
  for (const r of m.ricordi) { let c = 0; for (const k of r.accese) if (mie.has(k)) c++; if (c > quante) { quante = c; meglio = r; } }
  const v = giudizio(m, w, meglio.pezzi);
  return { parola: w.parola, ...v, ricordo: meglio.parola, comuni: quante, lingua: lingua(v.pezzi, nomeDi(w.parola)), testo: testoPezzi(v.pezzi, w.n, nomeDi(w.parola)) };
}
const giudizio = (m, w, pezzi) => (m.giudice === 'solido' ? voto3d(pezzi, w.V, CUBI, w.n) : voto(pezzi, w.T, w.n));

// Lo sguardo: il moscerino guarda il disegno e sceglie, tra le forme che ricorda, quella che il giudice preferisce
// (dire quale costa log₂ dei ricordi). Con `pezzi` poi compone: aggiunge, uno alla volta, il pezzo ricordato (di
// qualunque forma) che fa risparmiare di più, finché ne trova (dire quale costa log₂ dei pezzi ricordati). Poi collassa
// nelle 84 uscite partendo da lì: una strategia (1+1) con la regola di 1/5, una scossa per ramo della sorgente
// (`sguardo/<parola>`), come `collassa` ma nelle uscite, dove la scossa tocca la forma e non le sinapsi. Il pensiero (la
// partenza e i rami tenuti) si rilegge con `riguarda`.
export function guarda(m, w, { prove = 250, sigma = OPZIONI.sigma * 2, pezzi = false } = {}) {
  if (!m.ricordi?.length) throw new Error('moscerino: non ricorda ancora nessuna forma (prima insegna)');
  let meglio = null;
  m.ricordi.forEach((r, i) => { const b = giudizio(m, w, r.pezzi).bit; if (!meglio || b < meglio.bit) meglio = { i, bit: b }; });
  let partenza = m.ricordi[meglio.i].pezzi.map((p) => ({ ...p })), scelta = Math.log2(m.ricordi.length), aggiunti = 0;
  if (pezzi) {
    const visti = new Set(), lib = [];
    for (const r of m.ricordi) for (const p of r.pezzi) { const k = JSON.stringify(p); if (!visti.has(k)) { visti.add(k); lib.push(p); } }
    let ora = meglio.bit;
    while (partenza.length < PEZZI) {
      let qui = null;
      for (const p of lib) { const b = giudizio(m, w, [...partenza, p]).bit; if (b < ora && (!qui || b < qui.bit)) qui = { p, bit: b }; }
      if (!qui) break;
      partenza = [...partenza, { ...qui.p }]; ora = qui.bit; aggiunti++;
    }
    scelta += aggiunti * Math.log2(lib.length) + 2 * Math.floor(Math.log2(aggiunti + 1)) + 1;
  }
  const bitPartenza = giudizio(m, w, partenza).bit;
  const fonte = m.fonte.sotto(`sguardo/${w.parola}`), prova = new Float32Array(USCITE), passi = [];
  let ora = uscitePer(partenza), bit = giudizio(m, w, pezziDa(ora)).bit, s = sigma, ultimo = -1, bitPensiero = 0;
  for (let k = 0; k < prove; k++) {
    const u = fonte.serie(`ramo ${k}`);
    for (let j = 0; j < USCITE; j++) prova[j] = ora[j] + s * normale(u, j);
    const b = giudizio(m, w, pezziDa(prova)).bit;
    if (b < bit) { ora = Float32Array.from(prova); bit = b; passi.push(k); bitPensiero += 2 * Math.floor(Math.log2(k - ultimo)) + 1; ultimo = k; s *= 1.5; }
    else s *= 1.5 ** -0.25;
  }
  bitPensiero += 2 * Math.floor(Math.log2(passi.length + 1)) + 1;
  const v = giudizio(m, w, pezziDa(ora));
  return { parola: w.parola, ...v, ricordo: m.ricordi[meglio.i].parola, bitRicordo: meglio.bit, aggiunti, partenza, bitPartenza, scelta, pensiero: passi, bitPensiero,
    bitDetto: scelta + bitPensiero + v.residuo, uscite: ora, lingua: lingua(v.pezzi, nomeDi(w.parola)), testo: testoPezzi(v.pezzi, w.n, nomeDi(w.parola)) };
}

// lo sguardo riletto: dalla partenza (il nome di un ricordo, o i pezzi composti) e dai rami tenuti, la stessa forma
export function riguarda(m, w, partenza, pensiero, { sigma = OPZIONI.sigma * 2 } = {}) {
  const pezzi = typeof partenza === 'string' ? m.ricordi.find((x) => x.parola === partenza).pezzi : partenza;
  const fonte = m.fonte.sotto(`sguardo/${w.parola}`), tenuti = new Set(pensiero), ora = uscitePer(pezzi);
  let s = sigma;
  const fine = pensiero.length ? Math.max(...pensiero) : -1;
  for (let k = 0; k <= fine; k++) {
    if (tenuti.has(k)) { const u = fonte.serie(`ramo ${k}`); for (let j = 0; j < USCITE; j++) ora[j] += s * normale(u, j); s *= 1.5; }
    else s *= 1.5 ** -0.25;
  }
  return { parola: w.parola, ...giudizio(m, w, pezziDa(ora)) };
}

// la divisione tra parole da imparare e parole tenute da parte (mai viste): un terzo da parte, scelto dalla sorgente
// (`forme/divisione`), non a mano. È quella degli esperimenti in ricerca/esperimenti.
export function divisione(parole) {
  const fonte = sorgente('forme/divisione'), ord = [...parole].sort((a, b) => fonte.serie(a)(0) - fonte.serie(b)(0) || (a < b ? -1 : 1));
  const k = Math.round(parole.length / 3);
  return { viste: ord.slice(k).sort(), nuove: ord.slice(0, k).sort() };
}
