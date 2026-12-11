// Prova del sonno (mind/sonno.ts): npx tsx scripts/prova-sonno.mts
// Otto giornate finte: in giardino guarda le rose (gli piacciono), in cantina trova un ragno (gli fa paura), in cucina
// mangia il pane. Soglie fissate prima:
//  1. il ripasso consolida: dopo le notti il ragno fa più paura a chi ha dormito che a chi non ha dormito;
//  2. i sogni pescano dalle giornate, e la cosa che fa paura ci entra più spesso di quanto entri nelle giornate;
//  3. i ricordi svaniscono: gli episodi vecchi e senza emozione spariscono, quelli carichi restano;
//  4. il sogno lascia un'idea nuova (una credenza «x con y» di fonte sogno) e una frase per il diario.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { loadConcepts } from '../src/lib/studio-agent/reader/concepts'
import { loadEnciclopedia } from '../src/lib/studio-agent/reader/enciclopedia'
import { loadDescrizioni } from '../src/lib/studio-agent/reader/descrizione'
import { loadGeneri } from '../src/lib/studio-agent/voice/lingua'
import { caricaForme } from '../src/lib/studio-agent/mind/immagine'
import { cervelloDi } from '../src/lib/studio-agent/mind/individuo'
import { dormi } from '../src/lib/studio-agent/mind/sonno'
import { occhioComune } from '../src/lib/studio-agent/mind/guardare'
import { fungoDi } from '../src/lib/studio-agent/mind/fungo'

globalThis.fetch = (async (u: string) => { try { return new Response(readFileSync(join(process.cwd(), 'public', u))) } catch { return new Response(null, { status: 404 }) } }) as typeof fetch
await loadConcepts(); await loadEnciclopedia(); await loadDescrizioni(); await loadGeneri().catch(() => false)
await caricaForme(pathToFileURL(join(process.cwd(), 'apps/artista/public/stateyour/forme') + '/').href, async u => JSON.parse(readFileSync(new URL(u), 'utf8')))
let s = 11; const r = () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296)
const nuovo = (id: string) => { const st: any = { bisogni: { paura: 0.5, bellezza: 0.5, fame: 0.4 }, argomenti: {} }; const C = cervelloDi(id, st)
  for (let i = 0; i < 3; i++) { C.attende('ragno'); C.esito({ paura: -0.6 }); C.attende('rosa'); C.esito({ bellezza: 0.6 }) } return st }
const dorme = nuovo('dorme'), sveglio = nuovo('sveglio')
const mente: any = { cr: {}, stile: { diretto: 1, causa: 1, categoria: 1, analogia: 1, esempio: 1, opposto: 1, fiducia: 1 }, esp: 0, convinti: 0, convinto: 0 }
const giorno = (g: number) => ({ g, ore: [
  { h: 9, luogo: 'il giardino', fa: 'guarda le rose', con: ['bea'] }, { h: 10, luogo: 'il giardino', fa: 'guarda le rose', con: ['bea'] },
  { h: 13, luogo: 'la cucina', fa: 'mangia il pane', con: [] }, { h: 18, luogo: 'la cantina', fa: 'trova un ragno', con: [] }],
  diario: g === 1 ? [{ testo: 'Ho visto un aquilone in piazza.', peso: 0.05 }] : [] })
const sogni: string[][] = []
const valoreDi = (st: any) => cervelloDi(st === dorme ? 'dorme' : 'sveglio', st).valuta('ragno')
const v0 = valoreDi(dorme)
for (let g = 1; g <= 8; g++) {
  const S = dormi('dorme', dorme, giorno(g), { mente, vista: { occhio: occhioComune(), fungo: fungoDi('dorme', dorme) }, nome: id => id === 'bea' ? 'Bea' : id, r })
  if (S) { sogni.push(S.elementi); if (g <= 2 || g === 8) console.log(`notte ${g}: ${S.testo}`) }
}
const vd = valoreDi(dorme), vs = valoreDi(sveglio)
let errori = 0
console.log(`1. il ragno vale ${v0.toFixed(3)} prima; dopo 8 notti ${vd.toFixed(3)} per chi dorme, ${vs.toFixed(3)} per chi non dorme`)
if (!(vd < vs)) { console.log('✗ il ripasso non consolida'); errori++ }
const conRagno = sogni.filter(e => e.includes('ragno')).length / Math.max(1, sogni.length)
console.log(`2. sogni con il ragno: ${(conRagno * 100).toFixed(0)}% (nelle giornate il ragno è 1 episodio su 3, 33%)`)
if (!(sogni.length >= 6 && conRagno > 0.33)) { console.log('✗ la minaccia non entra di più nei sogni'); errori++ }
const ep = dorme.episodi as any[]
const aquilone = ep.some((e: any) => e.parole.includes('aquilone')), ragnoVecchio = ep.some((e: any) => e.g <= 2 && e.parole.includes('ragno'))
console.log(`3. dopo 8 giorni l'aquilone del primo giorno ${aquilone ? 'c\'è ancora' : 'è dimenticato'}; i ragni dei primi giorni ${ragnoVecchio ? 'si ricordano' : 'sono dimenticati'} (episodi tenuti: ${ep.length})`)
if (aquilone || !ragnoVecchio) { console.log("✗ l'oblio non segue l'emozione"); errori++ }
const idee = Object.entries(mente.cr).filter(([, x]: any) => x.da === 'sogno').map(([k]) => k)
console.log(`4. idee nate nei sogni: ${idee.slice(0, 4).join(', ')}`)
if (!idee.length) { console.log('✗ il sogno non lascia idee'); errori++ }
console.log('5. il suo modo di dare forma (macro-pezzi):', JSON.stringify(dorme.macro ?? {}))
if (!dorme.macro || !Object.keys(dorme.macro).length) { console.log('✗ niente macro-pezzi'); errori++ }
console.log(errori ? `${errori} errori` : 'tutto bene'); process.exit(errori ? 1 : 0)
