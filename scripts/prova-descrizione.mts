// Prova della descrizione simbolica: npx tsx scripts/prova-descrizione.mts
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { loadConcepts } from '../src/lib/studio-agent/reader/concepts'
import { loadEnciclopedia } from '../src/lib/studio-agent/reader/enciclopedia'
import { loadDescrizioni, descrizione, descrivi, copertura } from '../src/lib/studio-agent/reader/descrizione'

globalThis.fetch = (async (u: string) => { try { return new Response(readFileSync(join(process.cwd(), 'public', u))) } catch { return new Response(null, { status: 404 }) } }) as typeof fetch
if (!(await loadConcepts() && await loadEnciclopedia() && await loadDescrizioni())) { console.error('dati mancanti'); process.exit(1) }
let errori = 0
const atteso: Record<string, [string, number | null][]> = {
  cavallo: [['zampa', 4], ['criniera', null], ['coda', null]], cane: [['zampa', 4]], uccello: [['ala', 2], ['becco', null]],
  rosa: [['petalo', null]], mano: [['dito', 5]], sedia: [['gamba', null], ['schienale', null]], vaso: [], albero: [['tronco', null]],
  puledro: [['zampa', 4]], ragno: [['zampa', 8]],
}
for (const [w, parti] of Object.entries(atteso)) {
  console.log('\n' + descrivi(w))
  const D = descrizione(w)!
  for (const [p, n] of parti) { const x = D.parti.find(y => y.parte === p); if (!x || (n !== null && x.quantita !== n)) { console.log(`  ✗ manca ${n ?? ''} ${p}`); errori++ } }
}
const lex = JSON.parse(readFileSync('public/lessico/lessico.json', 'utf8'))
const nomi = Object.keys(lex.lex).filter(k => lex.lex[k].some((i: number) => lex.syn[i][2] === 'n'))
const camp = nomi.filter((_, i) => i % 50 === 0)
console.log('\ncopertura su', camp.length, 'nomi a campione:', copertura(camp))
console.log(errori ? `\n${errori} errori` : '\ntutto bene')
process.exit(errori ? 1 : 0)
