// Prova della mano come corpo: npx tsx scripts/prova-mano.mts
// Soglie fissate prima: (1) β stimato dai tratti entro 1/3 ± 0,1 (la legge dei due terzi si vede); (2) Fitts: il tempo
// cresce con l'indice di difficoltà; (3) 6 abitanti, stesso soggetto, 8 tratti ciascuno: il centroide più vicino della
// firma riconosce la mano almeno nell'80% dei casi; (4) la stanchezza alza il tremore.
import { manoMotoria, tratto, firma, tempoFitts, minimoJerk, stanca } from '../src/lib/studio-agent/hands/manoCorpo'

const cerchio = (cx: number, cy: number, R: number, ex = 1): [number, number][] => Array.from({ length: 200 }, (_, i) => { const a = i / 199 * Math.PI * 2; return [cx + R * Math.cos(a), cy + R * ex * Math.sin(a)] })
const soggetti = [cerchio(100, 100, 60, 0.5), cerchio(100, 100, 40), [[10, 10], [80, 120], [150, 20], [190, 150]] as [number, number][]]
const mani = [1, 2, 3, 4, 5, 6].map(s => manoMotoria(s * 7919, {}, 0.2 + s * 0.1))
const media = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length
let errori = 0
// 1. la legge dei due terzi su un'ellisse
// misurata come in laboratorio: a 1 kHz, su un'ellisse grande (240×120 px: su figure piccole il rumore pesa troppo sulla curvatura)
const betas = mani.map(M => firma(tratto(M, cerchio(300, 300, 240, 0.5), 3, 1 / 1000))[1])
console.log(`1. β stimati: ${betas.map(b => b.toFixed(2)).join(' ')} (veri: ${mani.map(M => M.beta.toFixed(2)).join(' ')}; attesi vicino a 0,33)`)
if (betas.some(b => Math.abs(b - 1 / 3) > 0.1)) { console.log('✗ la legge dei due terzi non si vede'); errori++ }
// 2. Fitts
const M0 = mani[0], tt = [[50, 20], [200, 20], [200, 4]].map(([D, W]) => tempoFitts(M0, D, W))
console.log(`2. Fitts: ${tt.map(t => t.toFixed(3) + ' s').join(' < ')}`)
if (!(tt[0] < tt[1] && tt[1] < tt[2])) { console.log('✗ Fitts'); errori++ }
// 3. riconoscere la mano dalla firma (stesso soggetto, tratti diversi)
const F = (M: typeof M0, k: number) => { const via = minimoJerk(M, soggetti[2]); return [...firma(tratto(M, soggetti[0], 100 + k)), ...firma(tratto(M, via, 200 + k))] }
const dati = mani.map(M => Array.from({ length: 8 }, (_, k) => F(M, k)))
const dim = dati[0][0].length, sd = Array.from({ length: dim }, (_, d) => { const xs = dati.flat().map(f => f[d]), m = media(xs); return Math.sqrt(media(xs.map(x => (x - m) ** 2))) || 1 })
let giusti = 0, tot = 0
for (let i = 0; i < mani.length; i++) for (let k = 0; k < 8; k++) {
  const q = dati[i][k]; let best = -1, bd = Infinity
  for (let j = 0; j < mani.length; j++) { const altri = dati[j].filter((_, kk) => !(j === i && kk === k)), c = Array.from({ length: dim }, (_, d) => media(altri.map(f => f[d]))); const dd = c.reduce((s, x, d) => s + ((x - q[d]) / sd[d]) ** 2, 0); if (dd < bd) { bd = dd; best = j } }
  tot++; if (best === i) giusti++
}
console.log(`3. riconoscere la mano dal tratto: ${giusti}/${tot} (a caso ${Math.round(tot / mani.length)})`)
if (giusti / tot < 0.8) { console.log('✗ le mani non si riconoscono'); errori++ }
// 4. la stanchezza
const j0 = firma(tratto(M0, soggetti[1], 9, 1 / 1000))[2]; stanca(M0, 0.8); const j1 = firma(tratto(M0, soggetti[1], 9, 1 / 1000))[2]
console.log(`4. tremore (log): riposato ${j0.toFixed(2)}, stanco ${j1.toFixed(2)}`)
if (!(j1 > j0)) { console.log('✗ la stanchezza non si vede'); errori++ }
// 5. il circuito mano–occhio: in un tratto lento e accurato (la vista corregge i gesti lenti, non quelli balistici:
//    Woodworth 1899), guardando la punta resta più vicina alla linea voluta che a occhi chiusi
{ const dev = (o: number) => { const M = { ...manoMotoria(4242, { ordine: 0 }, 0.3), occhio: o, K: 60 }; let d = 0, n = 0; for (let k = 0; k < 6; k++) for (const p of tratto(M, cerchio(200, 200, 120), 500 + k, 1 / 1000)) { d += Math.abs(Math.hypot(p.x - 200, p.y - 200) - 120); n++ } return d / n }
  const chiusi = dev(0), aperti = dev(0.6)
  console.log(`5. scarto dalla linea voluta: a occhi chiusi ${chiusi.toFixed(2)} px, guardando ${aperti.toFixed(2)} px`)
  if (!(aperti < chiusi * 0.9)) { console.log('✗ il circuito mano–occhio non corregge'); errori++ } }
console.log(errori ? `${errori} errori` : 'tutto bene'); process.exit(errori ? 1 : 0)
