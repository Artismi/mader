// Prova del pensiero unico (mind/pensiero-unico.ts): npx tsx scripts/prova-pensiero.mts
// Soglie fissate prima: (1) ogni livello c'è (concetto, relazioni, immagine, suono, dinamica) per cose concrete;
// (2) il motivo segue le corrispondenze: una cosa che piace va in maggiore e una che fa paura in minore, una grande più
// grave di una piccola, un animale si muove e una sedia no; (3) il pensiero entra nello spazio di lavoro, e uno che pesa
// di più al corpo ci entra prima.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { loadConcepts } from '../src/lib/studio-agent/reader/concepts'
import { loadEnciclopedia } from '../src/lib/studio-agent/reader/enciclopedia'
import { loadDescrizioni } from '../src/lib/studio-agent/reader/descrizione'
import { loadGeneri } from '../src/lib/studio-agent/voice/lingua'
import { caricaForme } from '../src/lib/studio-agent/mind/immagine'
import { cervelloDi } from '../src/lib/studio-agent/mind/individuo'
import { pensa, nelloSpazio } from '../src/lib/studio-agent/mind/pensiero-unico'
import { nuovaVista } from '../src/lib/studio-agent/mind/guardare'

globalThis.fetch = (async (u: string) => { try { return new Response(readFileSync(join(process.cwd(), 'public', u))) } catch { return new Response(null, { status: 404 }) } }) as typeof fetch
await loadConcepts(); await loadEnciclopedia(); await loadDescrizioni(); await loadGeneri().catch(() => false)
await caricaForme(pathToFileURL(join(process.cwd(), 'apps/artista/public/stateyour/forme') + '/').href, async u => JSON.parse(readFileSync(new URL(u), 'utf8')))
let s = 5; const r = () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296)
const st: any = { bisogni: { bellezza: 0.7, paura: 0.7 } }
const C = cervelloDi('ada', st); for (let i = 0; i < 6; i++) { C.attende('rosa'); C.esito({ bellezza: 1 }); C.attende('ragno'); C.esito({ paura: -1 }) }
const V = { ...nuovaVista(3), fungo: (await import('../src/lib/studio-agent/mind/fungo')).fungoDi('ada', st) }
const P: Record<string, ReturnType<typeof pensa>> = {}
for (const w of ['rosa', 'ragno', 'giraffa', 'sedia', 'uccello']) { P[w] = pensa('ada', st, w, { vista: V, r }); console.log(`· ${P[w].frase}`) }
let errori = 0
for (const w of ['giraffa', 'sedia', 'uccello']) { const p = P[w]; if (!p.concetto.genere || !p.relazioni.parti.length || !p.immagine || !p.suono.ritmo.length) { console.log(`✗ livelli mancanti per ${w}`); errori++ } }
const reg = { grave: 0, medio: 1, acuto: 2 }
if (P.rosa.suono.modo !== 'maggiore' || P.ragno.suono.modo !== 'minore') { console.log('✗ valenza → modo'); errori++ }
if (!(reg[P.giraffa.suono.registro] < reg[P.uccello.suono.registro])) { console.log('✗ grandezza → registro'); errori++ }
if (!P.giraffa.dinamica.si_muove || P.sedia.dinamica.si_muove) { console.log('✗ dinamica'); errori++ }
let S = nelloSpazio(undefined, 1, P.sedia); S = nelloSpazio(S, 1, P.ragno)
console.log('spazio di lavoro:', S.dentro.map(c => `${c.k} (${c.forza.toFixed(2)})`).join(', '))
if (S.dentro[0]?.k !== 'pensiero:ragno') { console.log('✗ il pensiero che pesa di più non entra per primo'); errori++ }
console.log(errori ? `${errori} errori` : 'tutto bene'); process.exit(errori ? 1 : 0)
