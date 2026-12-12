// La città che gira senza interfaccia: npx tsx scripts/giro-citta.mts [giorni]
// Tavole finte su parole concrete (per avere un territorio), poi le giornate vere della città (citta.giornata +
// vita.viviGiornata), con tutto acceso: cervello, occhi, immagini mentali, pensiero unico, sonno. Stampa cosa è successo.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { loadConcepts, loadInglese } from '../src/lib/studio-agent/reader/concepts'
import { loadEnciclopedia } from '../src/lib/studio-agent/reader/enciclopedia'
import { loadDescrizioni } from '../src/lib/studio-agent/reader/descrizione'
import { loadGeneri } from '../src/lib/studio-agent/voice/lingua'
import { caricaForme } from '../src/lib/studio-agent/mind/immagine'
import { territorio } from '../src/lib/studio-agent/mind/territorio'
import { fondaCitta, giornata } from '../src/lib/studio-agent/mind/citta'
import { viviGiornata } from '../src/lib/studio-agent/mind/vita'
import { rng } from '../src/lib/studio-agent/core/rng'

globalThis.fetch = (async (u: string) => { try { return new Response(readFileSync(join(process.cwd(), 'public', String(u).replace(/^\//, '')))) } catch { return new Response(null, { status: 404 }) } }) as typeof fetch
await loadConcepts(); await loadInglese(); await loadGeneri().catch(() => false); await loadEnciclopedia(); await loadDescrizioni()
await caricaForme(pathToFileURL(join(process.cwd(), 'apps/artista/public/stateyour/forme') + '/').href, async u => JSON.parse(readFileSync(new URL(u), 'utf8')))
import { PULSIONI, modoCervello, MISURA, azzeraMisura, type Modo } from '../src/lib/studio-agent/mind/cervello'
// La misura del cervello: npx tsx scripts/misura-cervello.mts [modo] [giorni] [seme]
// Fa vivere la stessa città, con gli stessi semi, decidendo in un modo solo: pieno (con l'immaginazione), abitudine (senza:
// com'era prima), giornata (sempre il programma: la città prima del cervello), caso. Si misura come si vive: il livello medio
// dei bisogni, le ore in cui almeno un bisogno passa 0,8 (si soffre), il premio medio per ora, e quanto sbaglia l'immaginazione.
// I primi due giorni servono a imparare e non si contano.
const modo = (process.argv[2] ?? 'pieno') as Modo, giorni = +(process.argv[3] ?? 6), seme = +(process.argv[4] ?? 11)
modoCervello(modo)
const parole = ['rosa', 'mare', 'casa', 'cavallo', 'nebbia', 'ragno', 'albero', 'sedia', 'luna', 'pane', 'fiume', 'uccello', 'torre', 'giardino', 'notte', 'fuoco']
const r0 = rng(5)
const works = Array.from({ length: 32 }, (_, i) => {
  const w = parole[i % parole.length], f: Record<string, number> = {}; for (const k of ['peso', 'vuoto', 'contrasto', 'densita', 'saturazione', 'complessita', 'squilibrio', 'diagonali']) f[k] = r0()
  return { id: 'w' + i, day: 1 + (i >> 3), createdAt: '', title: `${w} ${parole[(i * 7) % parole.length]}`, text: `una tavola su ${w}`, intention: { word: w, register: 'poetico', targets: {}, tools: [], why: '' }, mood: {}, readings: [], gestures: [{ tool: ['rect', 'circle', 'text', 'pen'][i % 4], params: {}, kept: true, delta: 0.1 }], visual: { features: f, words: [], palette: [] }, debate: { args: [], accepted: [], verdict: 'tiene', verbale: [] }, interest: r0(), progress: 0, novelty: 0, kept: true, image: '' }
}) as any[]
const T = territorio(works, { seme: 3 })
const C: any = fondaCitta(works, T, seme)
const log = console.log; console.log = () => {}
const righe: string[] = []
for (let d = 1; d <= giorni; d++) {
  if (d === 3) azzeraMisura()
  const oggi = await giornata(C, works, T, { seme: d * 31 + seme, ricerche: 0 })
  viviGiornata(C, T, rng(d * 977 + C.giorno + seme), oggi as never)
}
console.log = log
const V = C.vita, M = MISURA, n = Math.max(1, M.ore)
const scelte = Object.values(V.ab).flatMap((v: any) => (v.oggi ?? []).filter((x: any) => x.fa && /: /.test(x.fa)).map((x: any) => x.fa))
const conv = (V.conversazioni ?? []).length
console.log(JSON.stringify({ modo, seme, ore: M.ore, bisogno: +(M.bisogno / n).toFixed(4), soffre: +(M.soffre / n).toFixed(4), premio: +(M.premio / n).toFixed(4), errore: M.previste ? +(M.errore / M.previste).toFixed(4) : null, immaginate: M.immaginate, conv, per: Object.fromEntries(PULSIONI.map((p, i) => [p, [+(M.per[i] / n).toFixed(2), +(M.alto[i] / n).toFixed(2)]])), esempi: scelte.filter((t: string) => /toglierà|farà bene|così dopo|ricordo/.test(t)).slice(0, 6) }))
