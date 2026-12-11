// Prove di suono/figura.ts. Soglie fissate PRIMA di misurare (11 dicembre 2026), da non allargare.
// Uso (da mader/):  npx esbuild apps/artista/prove/figura.prova.ts --bundle --platform=node --format=esm --outfile=/tmp/figura.prova.mjs && node /tmp/figura.prova.mjs
//  P1 orecchio: tre sinusoidi 220 / 330 / 523,25 Hz (ampiezze 0,5 / 0,3 / 0,2) → le prime tre trovate entro 0,5 Hz e 5 %.
//  P2 sabbia sui nodi: lastra di vetro 0,3 m × 2 mm scossa alla frequenza propria del modo (3,3), dal punto (0,37; 0,41);
//     dopo 10 s almeno l'80 % dei granelli sta entro 0,03 del lato da una linea nodale (x o y = 0, 1/3, 2/3, 1).
//     A caso ci starebbe circa il 33 %.
//  P3 stessi bit: due figure con lo stesso seme danno la stessa sabbia, bit per bit.
import { picchi, figuraDi, frequenzaModo, MATERIALI, type Lastra } from '../../../src/lib/studio-agent/suono/figura'

const sr = 44100, sinusoidi = (fs: [number, number][], sec: number) => { const L = new Float32Array(sr * sec); for (let i = 0; i < L.length; i++) for (const [f, a] of fs) L[i] += a * Math.sin(2 * Math.PI * f * i / sr); return L }
let rosse = 0; const esito = (nome: string, ok: boolean, msg: string) => { console.log(`${ok ? 'VERDE' : 'ROSSA'} ${nome}: ${msg}`); if (!ok) rosse++ }

{ const atteso: [number, number][] = [[220, 0.5], [330, 0.3], [523.25, 0.2]], L = sinusoidi(atteso, 1), p = picchi(L, null, sr, 0.5, 32)
  const ok = atteso.every(([f, a], k) => Math.abs(p[k].f - f) <= 0.5 && Math.abs(p[k].a - a) / a <= 0.05)
  esito('P1 orecchio', ok, p.slice(0, 3).map(x => `${x.f.toFixed(2)} Hz ${x.a.toFixed(3)}`).join(', ')) }

const lastra: Lastra = { materiale: MATERIALI.vetro, lato: 0.3, spessore: 0.002, eccitazione: [0.37, 0.41] }
{ const f33 = frequenzaModo(lastra, 3, 3), L = sinusoidi([[f33, 0.5]], 11), F = figuraDi({ L, R: L, sr }, { lastra, granelli: 20000, S: 96, seme: 7 })
  F.avanza(10); const { x, y } = F.sabbia, vicino = (u: number) => Math.min(...[0, 1 / 3, 2 / 3, 1].map(c => Math.abs(u - c))) <= 0.03
  let n = 0; for (let i = 0; i < x.length; i++) if (vicino(x[i]) || vicino(y[i])) n++
  esito('P2 sabbia sui nodi', n / x.length >= 0.8, `${(100 * n / x.length).toFixed(1)} % sui nodi (f33 = ${f33.toFixed(1)} Hz, spinta ${F.spinta.toExponential(2)})`) }

{ const L = sinusoidi([[440, 0.3], [660, 0.2]], 3), a = figuraDi({ L, R: L, sr }, { lastra, granelli: 5000, S: 64, seme: 3 }), b = figuraDi({ L, R: L, sr }, { lastra, granelli: 5000, S: 64, seme: 3 })
  a.avanza(2); b.avanza(1); b.avanza(2)
  let ug = true; for (let i = 0; i < 5000; i++) if (a.sabbia.x[i] !== b.sabbia.x[i] || a.sabbia.y[i] !== b.sabbia.y[i]) ug = false
  esito('P3 stessi bit', ug, ug ? 'identiche (anche arrivando a 2 s passando da 1 s)' : 'diverse') }

console.log(rosse ? `${rosse} rosse` : 'tutte verdi'); if (rosse) process.exitCode = 1
