// alfabeto.js — le forme solide come indirizzi.
//
// Un indirizzo di forma è un piccolo programma: poche primitive e poche operazioni, scritte in un sottoinsieme di
// Sculta-Pipe (il linguaggio di Sculta, github.com/wrong-nebula/forma), così che lo stesso testo si possa dare a Sculta
// per avere la mesh, il .glb, lo .step. Qui l'indirizzo non ha bisogno di Sculta: si valuta come CAMPO DI DISTANZA
// (negativo dentro, positivo fuori), che è tutto ciò che serve per confrontarlo con un bersaglio.
//
//   primitive   box(sx, sy, sz)          centrata nell'origine
//               cyl(r, h, axis=z)        centrato nell'origine, asse x | y | z
//               sphere(r)
//               revolve([(r, z), ...])   profilo girato attorno a z (si chiude da solo a r = 0)
//   posizione   at=(x, y, z) o at=[(x, y, z), ...]   più copie: la loro unione
//   operazioni  add(b), cut(b), move(x, y, z), rot(rx, ry, rz) (gradi; prima x, poi y, poi z)
//
// Il nodo dell'albero:
//   { t: 'box', s: [sx, sy, sz] }   { t: 'cyl', r, h, asse }   { t: 'sphere', r }   { t: 'revolve', p: [[r, z], ...] }
//   { t: 'at', a, at: [[x, y, z], ...] }   { t: 'add', a, b }   { t: 'cut', a, b }
//   { t: 'move', a, v: [x, y, z] }   { t: 'rot', a, g: [rx, ry, rz] }
//
// Il PESO dell'indirizzo è la sua lunghezza in bit (come peso() in src/camera/lingua.js per i luoghi): ogni nodo costa
// log₂ del numero dei tipi, ogni numero il codice γ di Elias del suo intero alla grana q, ogni lista il γ della sua
// lunghezza, ogni asse log₂ 3. È un codice prefisso: il testo si rilegge senza separatori.
//
// Differenza nota con Sculta: Sculta fa i cerchi come poligoni (32 lati di regola); qui sono cerchi veri. Un 32-gono
// inscritto ha il 99,4% dell'area del cerchio.

export const TIPI = Object.freeze(['box', 'cyl', 'sphere', 'revolve', 'at', 'add', 'cut', 'move', 'rot']);
export const ASSI = Object.freeze(['x', 'y', 'z']);
export const GRANA_ANGOLO = 1; // gradi: la grana degli angoli di rot()

// ---------- costruttori
export const box = (sx, sy, sz) => ({ t: 'box', s: [sx, sy, sz] });
export const cyl = (r, h, asse = 'z') => ({ t: 'cyl', r, h, asse });
export const sfera = (r) => ({ t: 'sphere', r });
export const tornio = (p) => ({ t: 'revolve', p: p.map(([r, z]) => [r, z]) });
export const posa = (a, at) => ({ t: 'at', a, at: (Array.isArray(at[0]) ? at : [at]).map((c) => [...c]) });
export const unisci = (a, b) => ({ t: 'add', a, b });
export const togli = (a, b) => ({ t: 'cut', a, b });
export const sposta = (a, v) => ({ t: 'move', a, v: [...v] });
export const ruota = (a, g) => ({ t: 'rot', a, g: [...g] });
export const copia = (n) => JSON.parse(JSON.stringify(n));

// ---------- il campo di distanza
const RAD = Math.PI / 180;

export function compila(n) {
  switch (n.t) {
    case 'box': {
      const hx = Math.abs(n.s[0]) / 2, hy = Math.abs(n.s[1]) / 2, hz = Math.abs(n.s[2]) / 2;
      return (x, y, z) => {
        const qx = Math.abs(x) - hx, qy = Math.abs(y) - hy, qz = Math.abs(z) - hz;
        const ox = qx > 0 ? qx : 0, oy = qy > 0 ? qy : 0, oz = qz > 0 ? qz : 0;
        const m = qx > qy ? (qx > qz ? qx : qz) : (qy > qz ? qy : qz);
        return Math.sqrt(ox * ox + oy * oy + oz * oz) + (m < 0 ? m : 0);
      };
    }
    case 'cyl': {
      const r = Math.abs(n.r), hh = Math.abs(n.h) / 2;
      const f = (a, b, c) => {
        const dr = Math.sqrt(a * a + b * b) - r, dz = Math.abs(c) - hh;
        const or = dr > 0 ? dr : 0, oz = dz > 0 ? dz : 0, m = dr > dz ? dr : dz;
        return Math.sqrt(or * or + oz * oz) + (m < 0 ? m : 0);
      };
      if (n.asse === 'x') return (x, y, z) => f(y, z, x);
      if (n.asse === 'y') return (x, y, z) => f(x, z, y);
      return f;
    }
    case 'sphere': { const r = Math.abs(n.r); return (x, y, z) => Math.sqrt(x * x + y * y + z * z) - r; }
    case 'revolve': {
      const p = n.p; let z0 = Infinity, z1 = -Infinity;
      for (const [, z] of p) { if (z < z0) z0 = z; if (z > z1) z1 = z; }
      const R = (z) => {
        let best = -Infinity;
        for (let i = 0; i < p.length - 1; i++) {
          const ra = p[i][0], za = p[i][1], rb = p[i + 1][0], zb = p[i + 1][1];
          const lo = za < zb ? za : zb, hi = za < zb ? zb : za;
          if (z < lo || z > hi) continue;
          const r = hi === lo ? Math.max(ra, rb) : ra + (rb - ra) * (z - za) / (zb - za);
          if (r > best) best = r;
        }
        return best;
      };
      // oltre le estremità conta anche il raggio: la distanza dal disco dell'estremità più vicina
      return (x, y, z) => {
        const dz = Math.max(z0 - z, z - z1), rr = Math.sqrt(x * x + y * y) - R(z < z0 ? z0 : z > z1 ? z1 : z);
        if (dz > 0) return rr > 0 ? Math.sqrt(rr * rr + dz * dz) : dz;
        return Math.max(rr, dz);
      };
    }
    case 'at': {
      const f = compila(n.a), c = n.at;
      if (c.length === 1) { const [cx, cy, cz] = c[0]; return (x, y, z) => f(x - cx, y - cy, z - cz); }
      return (x, y, z) => { let d = Infinity; for (const [cx, cy, cz] of c) { const e = f(x - cx, y - cy, z - cz); if (e < d) d = e; } return d; };
    }
    case 'add': { const a = compila(n.a), b = compila(n.b); return (x, y, z) => Math.min(a(x, y, z), b(x, y, z)); }
    case 'cut': { const a = compila(n.a), b = compila(n.b); return (x, y, z) => Math.max(a(x, y, z), -b(x, y, z)); }
    case 'move': { const f = compila(n.a), [vx, vy, vz] = n.v; return (x, y, z) => f(x - vx, y - vy, z - vz); }
    case 'rot': {
      // R = Rz·Ry·Rx (prima x, poi y, poi z); il punto si riporta indietro con Rᵀ
      const f = compila(n.a);
      const [a, b, c] = n.g.map((g) => g * RAD);
      const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
      const m = [cc * cb, cc * sb * sa - sc * ca, cc * sb * ca + sc * sa,
        sc * cb, sc * sb * sa + cc * ca, sc * sb * ca - cc * sa,
        -sb, cb * sa, cb * ca];
      return (x, y, z) => f(m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z);
    }
    default: throw new Error(`alfabeto: tipo sconosciuto «${n.t}»`);
  }
}

// ---------- i numeri dell'albero, come riferimenti (per chi li regola: decodifica3d.js)
export function numeri(n, fuori = []) {
  const v = (o, k) => fuori.push([o, k]);
  switch (n.t) {
    case 'box': v(n.s, 0); v(n.s, 1); v(n.s, 2); break;
    case 'cyl': v(n, 'r'); v(n, 'h'); break;
    case 'sphere': v(n, 'r'); break;
    case 'revolve': for (const q of n.p) { v(q, 0); v(q, 1); } break;
    case 'at': numeri(n.a, fuori); for (const c of n.at) { v(c, 0); v(c, 1); v(c, 2); } break;
    case 'add': case 'cut': numeri(n.a, fuori); numeri(n.b, fuori); break;
    case 'move': numeri(n.a, fuori); v(n.v, 0); v(n.v, 1); v(n.v, 2); break;
    case 'rot': numeri(n.a, fuori); break; // gli angoli restano: sono una scelta d'asse, non una misura
    default: throw new Error(`alfabeto: tipo sconosciuto «${n.t}»`);
  }
  return fuori;
}

// ---------- la grana e i numeri scritti
// la grana decimale di un passo: la potenza di dieci non più grande del passo
export const granaDi = (passo) => 10 ** Math.floor(Math.log10(passo));
export const quantizza = (x, q) => { const v = Math.round(x / q) * q; return Object.is(v, -0) ? 0 : v; };
function cifre(q) { return Math.max(0, Math.ceil(-Math.log10(q) - 1e-9)); }
function numeroScritto(x, q) {
  const v = quantizza(x, q), s = v.toFixed(cifre(q));
  const t = s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
  return t === '-0' ? '0' : t;
}
export function quantizzaAlbero(n, q) {
  const m = copia(n);
  for (const [o, k] of numeri(m)) o[k] = quantizza(o[k], q);
  return m;
}

// ---------- il peso, in bit
const lg2 = Math.log2;
export const gamma = (k) => 2 * Math.floor(lg2(k)) + 1; // k ≥ 1
export const bitNumero = (x, q) => { const k = Math.round(x / q), z = k >= 0 ? 2 * k : -2 * k - 1; return gamma(z + 1); };

export function peso(n, q) {
  const tipo = lg2(TIPI.length);
  switch (n.t) {
    case 'box': return tipo + n.s.reduce((s, x) => s + bitNumero(x, q), 0);
    case 'cyl': return tipo + bitNumero(n.r, q) + bitNumero(n.h, q) + lg2(ASSI.length);
    case 'sphere': return tipo + bitNumero(n.r, q);
    case 'revolve': return tipo + gamma(n.p.length) + n.p.reduce((s, [r, z]) => s + bitNumero(r, q) + bitNumero(z, q), 0);
    case 'at': return tipo + peso(n.a, q) + gamma(n.at.length) + n.at.reduce((s, c) => s + c.reduce((t, x) => t + bitNumero(x, q), 0), 0);
    case 'add': case 'cut': return tipo + peso(n.a, q) + peso(n.b, q);
    case 'move': return tipo + peso(n.a, q) + n.v.reduce((s, x) => s + bitNumero(x, q), 0);
    case 'rot': return tipo + peso(n.a, q) + n.g.reduce((s, x) => s + bitNumero(x, GRANA_ANGOLO), 0);
    default: throw new Error(`alfabeto: tipo sconosciuto «${n.t}»`);
  }
}

// ---------- la forma scritta (Sculta-Pipe)
const PRIMITIVE = new Set(['box', 'cyl', 'sphere', 'revolve']);

export function scrivi(n, { q = 1e-3, nome = 'forma' } = {}) {
  const N = (x) => numeroScritto(x, q), A = (x) => numeroScritto(x, GRANA_ANGOLO);
  const terna = (c, f = N) => `(${c.map(f).join(', ')})`;
  const posto = (at) => (at.length === 1 ? terna(at[0]) : `[${at.map((c) => terna(c)).join(', ')}]`);
  const righe = []; let k = 0;
  const primitiva = (p, extra = '') => {
    switch (p.t) {
      case 'box': return `box(${p.s.map(N).join(', ')}${extra})`;
      case 'cyl': return `cyl(${N(p.r)}, ${N(p.h)}${p.asse && p.asse !== 'z' ? `, axis=${p.asse}` : ''}${extra})`;
      case 'sphere': return `sphere(${N(p.r)}${extra})`;
      case 'revolve': return `revolve([${p.p.map(([r, z]) => `(${N(r)}, ${N(z)})`).join(', ')}]${extra})`;
      default: throw new Error(`alfabeto: «${p.t}» non è una primitiva`);
    }
  };
  // una catena: la base e le operazioni in fila
  const catena = (m) => {
    const ops = [];
    while (m.t === 'add' || m.t === 'cut' || m.t === 'move' || m.t === 'rot') { ops.push(m); m = m.a; }
    ops.reverse();
    let base;
    if (PRIMITIVE.has(m.t)) base = primitiva(m);
    else if (m.t === 'at' && PRIMITIVE.has(m.a.t)) base = primitiva(m.a, `, at=${posto(m.at)}`);
    else throw new Error(`alfabeto: la base di una catena dev'essere una primitiva, non «${m.t}»`);
    const pezzi = ops.map((o) => {
      if (o.t === 'move') return `move(${o.v.map(N).join(', ')})`;
      if (o.t === 'rot') return `rot(${o.g.map(A).join(', ')})`;
      const b = o.b;
      let arg;
      if (PRIMITIVE.has(b.t)) arg = primitiva(b);
      else if (b.t === 'at' && PRIMITIVE.has(b.a.t)) arg = `${primitiva(b.a)}, at=${posto(b.at)}`;
      else { const v = `_t${++k}`; righe.push(`${v} = ${catena(b)}`); arg = v; }
      return `${o.t}(${arg})`;
    });
    return [base, ...pezzi].join('\n  | ');
  };
  const corpo = `${nome} = ${catena(n)}`;
  return [...righe, corpo].join('\n') + '\n';
}

// ---------- la lettura (lo stesso sottoinsieme)
function lessico(testo) {
  const t = [], re = /\s*(?:(#[^\n]*)|([A-Za-z_][A-Za-z_0-9]*)|(-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)|(.))/gy;
  let m;
  while ((m = re.exec(testo)) && m[0] !== '') {
    if (m[1]) continue;
    if (m[2]) t.push({ k: 'id', v: m[2] });
    else if (m[3]) t.push({ k: 'num', v: Number(m[3]) });
    else if (m[4] && !/\s/.test(m[4])) t.push({ k: 'p', v: m[4] });
  }
  return t;
}

export function leggi(testo) {
  // le righe che cominciano con «|» continuano quella di sopra
  const istruzioni = [];
  for (const riga of testo.split('\n')) {
    const r = riga.replace(/#.*$/, '').trim();
    if (!r) continue;
    if (r.startsWith('|') && istruzioni.length) istruzioni[istruzioni.length - 1] += ' ' + r;
    else istruzioni.push(r);
  }
  const amb = new Map(); let ultimo = null;
  for (const s of istruzioni) {
    const T = lessico(s); let i = 0;
    const vedi = () => T[i], prendi = (v) => { const x = T[i++]; if (!x || (v && x.v !== v)) throw new Error(`alfabeto: atteso «${v}» in «${s}»`); return x; };
    const valore = () => {
      const x = vedi();
      if (!x) throw new Error(`alfabeto: fine inattesa in «${s}»`);
      if (x.k === 'num') { i++; return x.v; }
      if (x.k === 'p' && x.v === '-' && T[i + 1]?.k === 'num') { i += 2; return -T[i - 1].v; }
      if (x.k === 'p' && (x.v === '(' || x.v === '[')) {
        const chiusa = x.v === '(' ? ')' : ']'; i++; const l = [];
        while (vedi()?.v !== chiusa) { l.push(valore()); if (vedi()?.v === ',') i++; }
        i++; return l;
      }
      if (x.k === 'id') {
        if (T[i + 1]?.v === '(') return chiamata();
        i++;
        if (ASSI.includes(x.v)) return x.v;
        if (!amb.has(x.v)) throw new Error(`alfabeto: «${x.v}» non è definito`);
        return copia(amb.get(x.v));
      }
      throw new Error(`alfabeto: «${x.v}» inatteso in «${s}»`);
    };
    const argomenti = () => {
      prendi('('); const pos = [], kw = {};
      while (vedi()?.v !== ')') {
        if (vedi()?.k === 'id' && T[i + 1]?.v === '=') { const k = T[i].v; i += 2; kw[k] = valore(); }
        else pos.push(valore());
        if (vedi()?.v === ',') i++;
      }
      prendi(')'); return { pos, kw };
    };
    const conPosto = (p, kw) => (kw.at !== undefined ? posa(p, kw.at) : p);
    function chiamata(sinistra = null) {
      const nome = prendi().v, { pos, kw } = argomenti();
      switch (nome) {
        case 'box': return conPosto(box(pos[0], pos[1], pos[2]), kw);
        case 'cyl': return conPosto(cyl(pos[0], pos[1], kw.axis ?? 'z'), kw);
        case 'sphere': return conPosto(sfera(pos[0]), kw);
        case 'revolve': return conPosto(tornio(pos[0]), kw);
        case 'add': case 'cut': {
          if (!sinistra) throw new Error(`alfabeto: ${nome}() va in una catena, dopo «|»`);
          const b = kw.at !== undefined ? posa(pos[0], kw.at) : pos[0];
          return nome === 'add' ? unisci(sinistra, b) : togli(sinistra, b);
        }
        case 'move': if (!sinistra) throw new Error('alfabeto: move() va dopo «|»'); return sposta(sinistra, pos);
        case 'rot': if (!sinistra) throw new Error('alfabeto: rot() va dopo «|»'); return ruota(sinistra, pos);
        default: throw new Error(`alfabeto: «${nome}» non fa parte di questo alfabeto`);
      }
    }
    const nome = prendi().v; prendi('=');
    let v = valore();
    while (vedi()?.v === '|') { i++; v = chiamata(v); }
    if (i !== T.length) throw new Error(`alfabeto: avanzo in «${s}»`);
    amb.set(nome, v);
    if (!nome.startsWith('_')) ultimo = nome;
  }
  if (!ultimo) throw new Error('alfabeto: nessuna forma con un nome (i nomi con «_» sono locali)');
  return amb.get(ultimo);
}
