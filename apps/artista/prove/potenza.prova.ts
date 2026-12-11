// Prove di suono/potenza.ts. Soglie fissate PRIMA di misurare (11 dicembre 2026), da non allargare.
// Uso (da mader/):  npx esbuild apps/artista/prove/potenza.prova.ts --bundle --platform=node --format=esm --outfile=/tmp/p.mjs && node /tmp/p.mjs
//  Q1 stessi bit: lo stesso indirizzo dà lo stesso spettro e lo stesso suono, bit per bit.
//  Q2 dal ritmo ai numeri: per 30 indirizzi, su 4 cicli, la lettura del ritmo dà per ogni voce q/MCD(q, posti dei colpi),
//     la griglia che si sente davvero, nel 100 % delle voci.
//  Q3 dalla figura ai numeri: per gli stessi 30 indirizzi, per ogni voce, la lastra scossa a q·c e letta con la trasformata
//     in seni dà come modo più forte uno con m²+n² = q, nel 100 % delle voci.
//  Q4 andata e ritorno: ritmo → q → figura → q, uguale nel 100 % delle voci il cui q letto è somma di due quadrati
//     (gli altri si contano a parte: la lastra non ha un modo lì, risponde con un misto).
import { leggi, suona, ritmo, leggiRitmo, spostamento, leggiFigura, unitaLastra, euclideo } from '../../../src/lib/studio-agent/suono/potenza'
import { MATERIALI, type Lastra } from '../../../src/lib/studio-agent/suono/figura'

let rosse = 0; const esito = (nome: string, ok: boolean, msg: string) => { console.log(`${ok ? 'VERDE' : 'ROSSA'} ${nome}: ${msg}`); if (!ok) rosse++ }
const mcd = (a: number, b: number): number => b ? mcd(b, a % b) : a
const quadrati = (q: number) => { for (let m = 1; m * m < q; m++) { const n = Math.round(Math.sqrt(q - m * m)); if (n >= 1 && m * m + n * n === q) return true } return false }
const P: Lastra = { materiale: MATERIALI.vetro, lato: 0.3, spessore: 0.002, eccitazione: [0.37, 0.41] }, c = unitaLastra(P), N = 64
const ind = Array.from({ length: 30 }, (_, i) => `musica/${i}`)

{ const a = leggi('musica/7'), b = leggi('musica/7'), A = suona(a, 6, 22050), B = suona(b, 6, 22050)
  let ug = JSON.stringify(a) === JSON.stringify(b) && A.L.length === B.L.length; for (let i = 0; ug && i < A.L.length; i++) if (A.L[i] !== B.L[i] || A.R[i] !== B.R[i]) ug = false
  esito('Q1 stessi bit', ug, ug ? 'identici' : 'diversi') }

{ let tot = 0, ok = 0
  for (const s of ind) { const S = leggi(s), colpi = ritmo(S, S.ciclo * 4 - 1e-9), lett = leggiRitmo(colpi, S.ciclo)
    S.voci.forEach((v, i) => { const pos = euclideo(v.k, v.q, v.giro).map((x, j) => x ? j : -1).filter(j => j >= 0), g = pos.reduce((a, p) => mcd(a, p), v.q); tot++; if (lett.get(i) === v.q / g) ok++ }) }
  esito('Q2 dal ritmo ai numeri', ok === tot, `${ok} su ${tot}`) }

{ let tot = 0, ok = 0
  for (const s of ind) for (const v of leggi(s).voci) { tot++; const top = leggiFigura(spostamento(P, v.q * c, N), N)[0]; if (top.q === v.q) ok++ }
  esito('Q3 dalla figura ai numeri', ok === tot, `${ok} su ${tot}`) }

{ let tot = 0, ok = 0, senza = 0
  for (const s of ind) { const S = leggi(s), lett = leggiRitmo(ritmo(S, S.ciclo * 4 - 1e-9), S.ciclo)
    for (const q of lett.values()) { if (!quadrati(q)) { senza++; continue } tot++; if (leggiFigura(spostamento(P, q * c, N), N)[0].q === q) ok++ } }
  esito('Q4 andata e ritorno', ok === tot, `${ok} su ${tot} (più ${senza} griglie senza un modo della lastra)`) }

console.log(rosse ? `${rosse} rosse` : 'tutte verdi'); if (rosse) process.exitCode = 1
