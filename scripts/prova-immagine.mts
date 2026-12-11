// Prova dell'immagine mentale: npx tsx scripts/prova-immagine.mts   (serve stateyour per i disegni: STATEYOUR=…)
// Un abitante impara le cose guardando disegni veri (Quick, Draw!: 6 disegni per ognuna delle 90 parole), poi:
//  A. riconosce disegni che non ha visto (gli altri 6) — il riferimento;
//  B. immagina le stesse cose (dal loro indirizzo) e le riconosce nelle proprie immagini mentali;
//  C. immagina cose che non sono tra le 90 (solo dalla descrizione) e dice com'è fatta l'immagine;
//  D. il pensiero conservato rifà la stessa forma.
// Soglia fissata prima: B almeno la metà di A, e molto sopra il caso (1/90).
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { loadConcepts } from '../src/lib/studio-agent/reader/concepts'
import { loadEnciclopedia } from '../src/lib/studio-agent/reader/enciclopedia'
import { loadDescrizioni } from '../src/lib/studio-agent/reader/descrizione'
import { nuovaVista } from '../src/lib/studio-agent/mind/guardare'
import { guarda } from '../src/lib/studio-agent/eyes/occhio-composto'
import { kenyon, proiezione, ricorda, riconosci } from '../src/lib/studio-agent/mind/fungo'
import { caricaForme, immagina, ripensa, sognaUnaCosa } from '../src/lib/studio-agent/mind/immagine'

const SY = process.env.STATEYOUR ?? '/home/user/artismi/stateyour'
globalThis.fetch = (async (u: string) => { try { return new Response(readFileSync(join(process.cwd(), 'public', u))) } catch { return new Response(null, { status: 404 }) } }) as typeof fetch
await loadConcepts(); await loadEnciclopedia(); await loadDescrizioni()
const base = pathToFileURL(join(process.cwd(), 'apps/artista/public/stateyour/forme') + '/').href
const F = (await caricaForme(base, async u => JSON.parse(readFileSync(new URL(u), 'utf8'))))!
const { bersaglio } = await import(join(SY, 'src/forme/sagoma.js'))
const dati = JSON.parse(readFileSync(join(SY, 'src/forme/dati/parole.json'), 'utf8')).parole
const img = (T: ArrayLike<number>, n: number) => { const data = new Uint8ClampedArray(n * n * 4); for (let i = 0; i < n * n; i++) { const v = T[i] ? 25 : 240; data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = v; data[i * 4 + 3] = 255 } return { width: n, height: n, data } }
const V = nuovaVista(42)
const vedi = (im: ReturnType<typeof img>) => kenyon(V.fungo, proiezione(guarda(V.occhio, im, { passi: 2 }).sguardi[0].pn))
const parole = Object.keys(dati).filter(p => F.indirizzi[p])
for (const p of parole) for (let k = 0; k < 6; k++) ricorda(V.fungo, p, vedi(img(bersaglio(dati[p], k), dati[p].n)))
let a = 0, b = 0, tot = 0
const errB: string[] = []
for (const p of parole) {
  for (let k = 6; k < 12 && k < dati[p].disegni.length; k++) { tot++; if (riconosci(V.fungo, vedi(img(bersaglio(dati[p], k), dati[p].n)), 1)[0]?.nome === p) a++ }
  const m = immagina(F, p, V)!
  if (m.riconosciuto?.nome === p) b++; else if (errB.length < 6) errB.push(`${p}→${m.riconosciuto?.nome}`)
}
const accA = a / tot, accB = b / parole.length
console.log(`A. disegni non visti riconosciuti: ${(accA * 100).toFixed(0)}% (${a}/${tot});  caso ${(100 / parole.length).toFixed(1)}%`)
console.log(`B. immagini mentali riconosciute come sé: ${(accB * 100).toFixed(0)}% (${b}/${parole.length})  errori: ${errB.join(', ')}`)
const nuove = ['giraffa', 'cammello', 'lampada', 'sgabello', 'tartaruga', 'tavolino', 'campanile', 'gru'].filter(p => !F.indirizzi[p])
console.log('C. cose mai disegnate, dalla sola descrizione:')
let coer = 0, nc = 0
for (const p of nuove) { const m = immagina(F, p, V); if (!m) continue; nc++; coer += m.coerenza; console.log(`   ${p}: ${m.pezzi.length} pezzi, coerenza ${m.coerenza.toFixed(2)}, le somiglia: ${m.riconosciuto?.nome ?? '—'}\n     ${m.lingua.split('\n').slice(1, 5).join(' ').replace(/\s+/g, ' ')}`) }
const m0 = immagina(F, 'giraffa', V)!, rif = ripensa(F, m0.pensiero)
const uguale = JSON.stringify(rif) === JSON.stringify(m0.pezzi)
console.log(`D. il pensiero ${JSON.stringify(m0.pensiero)} (${JSON.stringify(m0.pensiero).length} byte) rifà la forma: ${uguale ? 'sì' : 'no'}`)
// E. di notte, nella vita della città: il diario e il pensiero conservato
const store: Record<string, any> = {}
const frasi = ['giraffa', 'casa', 'sedia'].map(w => sognaUnaCosa('ada', store, w, V))
console.log('E. sogni:', frasi.join(' | '), `— pensieri tenuti: ${store.immagini?.length}`)
let errori = 0
if (frasi.some(f => !f) || store.immagini?.length !== 3) { console.log('✗ il sogno non lascia il pensiero'); errori++ }
if (!(accB >= accA / 2 && accB > 5 / parole.length)) { console.log('✗ le immagini mentali si riconoscono troppo poco'); errori++ }
if (!nc || coer / nc < 0.5) { console.log('✗ le immagini dalle parti non rispettano la descrizione'); errori++ }
if (!uguale) { console.log('✗ il pensiero non rifà la forma'); errori++ }
console.log(errori ? `${errori} errori` : 'tutto bene'); process.exit(errori ? 1 : 0)
