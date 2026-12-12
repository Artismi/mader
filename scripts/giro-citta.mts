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
const giorni = +(process.argv[2] ?? 4)
const parole = ['rosa', 'mare', 'casa', 'cavallo', 'nebbia', 'ragno', 'albero', 'sedia', 'luna', 'pane', 'fiume', 'uccello', 'torre', 'giardino', 'notte', 'fuoco']
const r0 = rng(5)
const works = Array.from({ length: 32 }, (_, i) => {
  const w = parole[i % parole.length], f: Record<string, number> = {}; for (const k of ['peso', 'vuoto', 'contrasto', 'densita', 'saturazione', 'complessita', 'squilibrio', 'diagonali']) f[k] = r0()
  return { id: 'w' + i, day: 1 + (i >> 3), createdAt: '', title: `${w} ${parole[(i * 7) % parole.length]}`, text: `una tavola su ${w}`, intention: { word: w, register: 'poetico', targets: {}, tools: [], why: '' }, mood: {}, readings: [], gestures: [{ tool: ['rect', 'circle', 'text', 'pen'][i % 4], params: {}, kept: true, delta: 0.1 }], visual: { features: f, words: [], palette: [] }, debate: { args: [], accepted: [], verdict: 'tiene', verbale: [] }, interest: r0(), progress: 0, novelty: 0, kept: true, image: '' }
}) as any[]
const T = territorio(works, { seme: 3 })
const C: any = fondaCitta(works, T, 11)
console.log(`città: ${C.abitanti.length} abitanti, ${works.length} tavole\n`)
const t0 = Date.now()
for (let d = 1; d <= giorni; d++) {
  const oggi = await giornata(C, works, T, { seme: d * 31, ricerche: 0 })
  viviGiornata(C, T, rng(d * 977 + C.giorno), oggi as never)
  const V = C.vita, g = V.giorno
  const diari = Object.entries(V.ab).flatMap(([id, v]: any) => (v.diario ?? []).filter((x: any) => x.g === g).map((x: any) => ({ id, ...x })))
  const tag = (t: string) => diari.filter(x => x.tag === t)
  console.log(`── giorno ${g} (${((Date.now() - t0) / 1000).toFixed(0)} s): ${diari.length} righe di diario; sogni ${tag('sogno').length}, incubi ${tag('incubo').length}, immagini ${tag('immagine').length}, vista ${tag('vista').length}; conversazioni ${(V.conversazioni ?? []).filter((c: any) => c.g === g).length}`)
}
const V = C.vita, nome = (id: string) => C.abitanti.find((a: any) => a.id === id)?.nome ?? V.popolo?.find((a: any) => a.id === id)?.nome ?? id
const tutti = Object.entries(V.ab).flatMap(([id, v]: any) => (v.diario ?? []).map((x: any) => ({ id, ...x })))
for (const t of ['sogno', 'incubo', 'immagine', 'vista']) { const xs = tutti.filter(x => x.tag === t).slice(-3); if (xs.length) { console.log(`\n${t}:`); for (const x of xs) console.log(`  ${nome(x.id)}: ${x.testo}`) } }
const conv = (V.conversazioni ?? []).slice(-2)
for (const c of conv) { console.log(`\nconversazione (${c.tema}):`); for (const t of c.turni.slice(0, 5)) console.log(`  ${nome(t.chi)}: ${t.testo}`) }
const pens = (V.cronaca ?? []).slice(-4); if (pens.length) { console.log('\ncronaca:'); for (const x of pens) console.log('  ' + x.testo) }
const conF = Object.values(V.ab).filter((v: any) => v.fungo).length, ep = Object.values(V.ab).reduce((s: number, v: any) => s + (v.episodi?.length ?? 0), 0)
console.log(`\ncorpi a fungo: ${conF}; episodi in memoria: ${ep}; stato della vita: ${(JSON.stringify(V).length / 1e6).toFixed(1)} MB`)
{ // i nomi delle cose: per ogni cosa di cui si è parlato, quanti la chiamano col nome più diffuso
  const per: Record<string, Record<string, number>> = {}
  for (const v of Object.values(V.ab) as any[]) for (const [k, X] of Object.entries(v.mente?.les ?? {}) as any) { const n = Object.entries(X as Record<string, number>).sort((a, b) => b[1] - a[1])[0]?.[0]; if (n) (per[k] ??= {})[n] = (per[k][n] ?? 0) + 1 }
  const righe = Object.entries(per).map(([k, c]) => { const t = Object.values(c).reduce((a, b) => a + b, 0), [n, m] = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; return { k, t, s: `${k} → «${n}» ${m}/${t}` } }).sort((a, b) => b.t - a.t)
  if (righe.length) console.log(`nomi delle cose (chi la chiama col nome più diffuso / chi ne ha uno): ${righe.slice(0, 8).map(x => x.s).join('; ')}`)
}
if (process.env.PESI) { const pesi: Record<string, number> = {}; for (const v of Object.values(V.ab) as any[]) for (const [k, x] of Object.entries(v)) pesi[k] = (pesi[k] ?? 0) + JSON.stringify(x ?? null).length
  for (const [k, x] of Object.entries(V)) if (k !== 'ab') pesi['V.' + k] = JSON.stringify(x ?? null).length
  console.log(Object.entries(pesi).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, x]) => `${k} ${(x / 1e6).toFixed(2)} MB`).join(' · ')) }
{ // ogni numero da un cervello (mind/agire.ts): quanti hanno imparato dalle loro ore, e quanto si sono allontanati dal caso
  const conOra = Object.values(V.ab).filter((v: any) => v.manoLibera?.b?.['attivita:ora']).length
  const cop = (C as any).copibolo
  console.log(`cervelli che hanno imparato dalle loro ore: ${conOra}; Copibolo ha un cervello: ${cop ? 'sì' : 'no'}`) }
