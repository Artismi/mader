// Prove di suono/orecchio.ts. Soglie fissate PRIMA di misurare (11 dicembre 2026), da non allargare.
// Uso (da mader/):  npx esbuild apps/artista/prove/orecchio.prova.ts --bundle --platform=node --format=esm --outfile=/tmp/o.mjs && node /tmp/o.mjs
// Le frasi vere sono un quarto dei corali che il modello (conteggiMeta) non ha visto e che non sono nel riferimento;
// di loro il file ha solo i tratti. Le frasi a caso hanno le stesse lunghezze (6–12 note) e passano per lo stesso giudice.
//  A = passeggiata cromatica: intervalli uniformi fra −7 e +7.
//  B = passeggiata «furba»: intervalli estratti dalla distribuzione d'ordine 0 dei corali, poi piegati sulla scala.
//  O1 l'orecchio si aspetta Bach: sorpresa mediana delle frasi vere ≤ quella di A − 1 bit, e ≤ quella di B − 0,25 bit.
//  O2 l'orecchio preferisce Bach: in coppie a caso (vera, finta) il voto della vera è più alto nel ≥ 90 % contro A
//     e nel ≥ 75 % contro B.
//  O3 stessi numeri: lo stesso ingresso dà lo stesso voto.
import { tratti, voto, NOMI_TRATTI, type Conteggi, type Riferimento, type Tratti } from '../../../src/lib/studio-agent/suono/orecchio'
import DATI from '../../../src/lib/studio-agent/suono/orecchio_corali.json'

let rosse = 0; const esito = (nome: string, ok: boolean, msg: string) => { console.log(`${ok ? 'VERDE' : 'ROSSA'} ${nome}: ${msg}`); if (!ok) rosse++ }
const C = DATI.conteggiMeta as unknown as Conteggi, R = DATI.riferimento as unknown as Riferimento
const vere: Tratti[] = (DATI.prova as number[][]).map(r => Object.fromEntries(NOMI_TRATTI.map((k, j) => [k, r[j]])) as Tratti)
let s = 12345; const caso = () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32
const MAG = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10]
const I0 = Object.entries(C.I0['']).map(([k, v]) => [Number(k), v] as const), totI0 = I0.reduce((a, [, v]) => a + v, 0)
const estraiI0 = () => { let r = caso() * totI0; for (const [k, v] of I0) { r -= v; if (r <= 0) return k } return 0 }
function finta(tipo: 'A' | 'B'): Tratti {
  const n = 6 + Math.floor(caso() * 7), tonica = Math.floor(caso() * 12), minore = caso() < 0.5, sc = minore ? MIN : MAG
  const inScala = (m: number) => sc.includes(((m - tonica) % 12 + 12) % 12)
  let m = 60 + tonica + sc[Math.floor(caso() * 7)]; const f = [m]
  for (let i = 1; i < n; i++) { if (tipo === 'A') m += Math.floor(caso() * 15) - 7
    else { m += estraiI0(); if (!inScala(m)) m += inScala(m + 1) ? 1 : -1 }
    f.push(m) }
  return tratti(C, f, tonica, minore)
}
const med = (a: number[]) => { const o = [...a].sort((x, y) => x - y); return o[o.length >> 1] }
const A = Array.from({ length: 600 }, () => finta('A')), B = Array.from({ length: 600 }, () => finta('B'))
{ const mv = med(vere.map(t => t.sorpresa)), ma = med(A.map(t => t.sorpresa)), mb = med(B.map(t => t.sorpresa))
  esito('O1 si aspetta Bach', mv <= ma - 1 && mv <= mb - 0.25, `vere ${mv.toFixed(2)} bit, A ${ma.toFixed(2)}, B ${mb.toFixed(2)} (${vere.length} frasi vere)`) }
{ const coppie = (F: Tratti[]) => { let ok = 0; for (let i = 0; i < 2000; i++) { const v = vere[Math.floor(caso() * vere.length)], f = F[Math.floor(caso() * F.length)]; if (voto(R, v).voto > voto(R, f).voto) ok++ } return ok / 2000 }
  const pa = coppie(A), pb = coppie(B)
  esito('O2 preferisce Bach', pa >= 0.9 && pb >= 0.75, `contro A ${(pa * 100).toFixed(1)} %, contro B ${(pb * 100).toFixed(1)} %`) }
{ const f = [67, 69, 71, 72, 71, 69, 67, 66, 67], a = voto(R, tratti(C, f, 7, false), 0.4), b = voto(R, tratti(C, f, 7, false), 0.4)
  esito('O3 stessi numeri', JSON.stringify(a) === JSON.stringify(b), a.voto.toFixed(4)) }
if (rosse) { console.log(`${rosse} prove rosse`); process.exit(1) }
