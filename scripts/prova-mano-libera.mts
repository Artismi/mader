// Prova della mano libera (mind/mano-libera.ts): npx tsx scripts/prova-mano-libera.mts
// Uno strumento finto con tre numeri liberi (dove, quanto grande, quanto forte) e una regola che dice quanto è riuscito:
// per «mare» la mossa buona è in basso, larga, leggera; per «fuoco» in alto, stretta, forte. Nessun elenco: la mano
// impara i numeri giusti per ogni parola da sola, gesto dopo gesto. Soglie fissate prima: dopo 400 gesti l'errore
// medio scende sotto la metà di quello del caso, e le due parole hanno mosse diverse (contesto).
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { loadConcepts } from '../src/lib/studio-agent/reader/concepts'
import { loadEnciclopedia } from '../src/lib/studio-agent/reader/enciclopedia'
import { loadDescrizioni } from '../src/lib/studio-agent/reader/descrizione'
import { nuovaMano, flusso, contesto, compattaMano, scompattaMano } from '../src/lib/studio-agent/mind/mano-libera'
globalThis.fetch = (async (u: string) => { try { return new Response(readFileSync(join(process.cwd(), 'public', u))) } catch { return new Response(null, { status: 404 }) } }) as typeof fetch
await loadConcepts(); await loadEnciclopedia(); await loadDescrizioni()
let s = 3; const caso = () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296)
const bersaglio: Record<string, number[]> = { mare: [0.2, 0.8, 0.25], fuoco: [0.85, 0.2, 0.9] }
const strumento = (r: () => number) => ({ y: r(), largo: r(), forza: r() }) // la «propose» di uno strumento: chiede numeri
const errore = (p: { y: number; largo: number; forza: number }, w: string) => Math.hypot(p.y - bersaglio[w][0], p.largo - bersaglio[w][1], p.forza - bersaglio[w][2])
const M = nuovaMano(), X: Record<string, Float32Array> = { mare: contesto('mare'), fuoco: contesto('fuoco') }
const media = (w: string, r: () => number) => { let e = 0; for (let i = 0; i < 50; i++) e += errore(strumento(r), w); return e / 50 }
const eCaso = (media('mare', caso) + media('fuoco', caso)) / 2
for (let i = 0; i < 400; i++) { const w = i % 2 ? 'mare' : 'fuoco', f = flusso(M, 'pennello', X[w], caso), p = strumento(f.r); f.fine(-errore(p, w)) }
const prova = (w: string) => { const M2 = { ...M, sigma: 0.05 }; let e = 0; const ps: number[][] = []; for (let i = 0; i < 30; i++) { const f = flusso(M2, 'pennello', X[w], caso), p = strumento(f.r); e += errore(p, w); ps.push([p.y, p.largo, p.forza]) } return { e: e / 30, p: [0, 1, 2].map(k => ps.reduce((a, q) => a + q[k], 0) / ps.length) } }
const pm = prova('mare'), pf = prova('fuoco')
console.log(`errore medio: a caso ${eCaso.toFixed(3)}; con la mano allenata «mare» ${pm.e.toFixed(3)}, «fuoco» ${pf.e.toFixed(3)} (esplorazione ora ${M.sigma.toFixed(2)})`)
console.log(`mossa per «mare»: ${pm.p.map(x => x.toFixed(2)).join(' ')} (bersaglio ${bersaglio.mare.join(' ')}); per «fuoco»: ${pf.p.map(x => x.toFixed(2)).join(' ')} (bersaglio ${bersaglio.fuoco.join(' ')})`)
const c = compattaMano(M), M3 = scompattaMano(JSON.parse(JSON.stringify(c)))
console.log(`nello stato: ${JSON.stringify(c).length} caratteri`)
let errori = 0
// una mano nuova non toglie varietà: i suoi numeri sono uniformi come il caso (nessuna variante preferita prima di imparare)
{ const N = nuovaMano(), cnt = [0, 0, 0, 0, 0]; for (let i = 0; i < 5000; i++) { const f = flusso(N, 'x', X.mare, caso); cnt[Math.floor(f.r() * 5)]++ }
  console.log('mano nuova, 5 varianti su 5000 tiri:', cnt.join(' '))
  if (cnt.some(c => Math.abs(c - 1000) > 120)) { console.log('✗ la mano nuova non è uniforme'); errori++ } }
if (!((pm.e + pf.e) / 2 < eCaso / 2)) { console.log('✗ la mano non impara'); errori++ }
if (Math.abs(pm.p[0] - pf.p[0]) < 0.3) { console.log('✗ la mossa non dipende dalla parola'); errori++ }
if (Math.abs(M3.b.pennello[0] - M.b.pennello[0]) > 0.1) { console.log('✗ salvata male'); errori++ }
console.log(errori ? `${errori} errori` : 'tutto bene'); process.exit(errori ? 1 : 0)
