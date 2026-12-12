// Prova dei ragionamenti: npx tsx scripts/prova-ragionare.mts [giorni]
// Gli abitanti parlano e pensano con quello che hanno vissuto (mind/vissuto.ts), non solo con i principi del mestiere.
// Soglie fissate prima:
//  1. almeno il 10% delle conversazioni parte da un fatto della propria vita («ieri sera ero alla fontana…»);
//  2. almeno il 5% porta un caso vissuto come prova (a un perché, per dare ragione o torto);
//  3. nessuno, dopo un «non so dire perché», si fida a scatola chiusa (salvo i creduloni);
//  4. «ci sono passato / l'ho provato io» solo per le cose che si possono provare (gli oggetti della città);
//  5. nessun sogno uguale scritto due volte dalla stessa persona; nei sogni niente «colpi su 12»; niente «di il».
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
const parole = ['rosa', 'mare', 'casa', 'cavallo', 'nebbia', 'ragno', 'albero', 'sedia', 'luna', 'pane', 'fiume', 'uccello', 'torre', 'giardino', 'notte', 'fuoco']
const r0 = rng(5)
const works = Array.from({ length: 32 }, (_, i) => {
  const w = parole[i % parole.length], f: Record<string, number> = {}; for (const k of ['peso', 'vuoto', 'contrasto', 'densita', 'saturazione', 'complessita', 'squilibrio', 'diagonali']) f[k] = r0()
  return { id: 'w' + i, day: 1 + (i >> 3), createdAt: '', title: `${w} ${parole[(i * 7) % parole.length]}`, text: `una tavola su ${w}`, intention: { word: w, register: 'poetico', targets: {}, tools: [], why: '' }, mood: {}, readings: [], gestures: [{ tool: ['rect', 'circle', 'text', 'pen'][i % 4], params: {}, kept: true, delta: 0.1 }], visual: { features: f, words: [], palette: [] }, debate: { args: [], accepted: [], verdict: 'tiene', verbale: [] }, interest: r0(), progress: 0, novelty: 0, kept: true, image: '' }
}) as any[]
const T = territorio(works, { seme: 3 })
const C: any = fondaCitta(works, T, 11)
import { OGG } from '../src/lib/studio-agent/mind/vita'
import { NOMI } from '../src/lib/studio-agent/mind/mente'
const giorni = +(process.argv[2] ?? 3)
for (let d = 1; d <= giorni; d++) { const oggi = await giornata(C, works, T, { seme: d * 31, ricerche: 0 }); viviGiornata(C, T, rng(d * 977 + C.giorno), oggi as never) }
const V = C.vita, conv: any[] = V.conversazioni ?? []
let errori = 0; const no = (m: string) => { console.log('✗ ' + m); errori++ }, si = (m: string) => console.log('✓ ' + m)
const ero = / ero (al|alla|allo|all'|ai|agli|alle|a) /
const daFatto = conv.filter(c => ero.test(c.turni[0].testo)).length, conProva = conv.filter(c => c.turni.some((t: any, i: number) => i > 0 && ero.test(t.testo))).length
const q1 = daFatto / conv.length, q2 = conProva / conv.length
;(q1 >= 0.1 ? si : no)(`conversazioni che partono da un fatto: ${daFatto}/${conv.length} (${(q1 * 100).toFixed(0)}%)`)
;(q2 >= 0.05 ? si : no)(`conversazioni con un caso vissuto come prova: ${conProva} (${(q2 * 100).toFixed(0)}%)`)
const ab = new Map<string, any>([...C.abitanti, ...(V.popolo ?? [])].map((a: any) => [a.id, a]))
let fiducieCieche = 0; for (const c of conv) c.turni.forEach((t: any, i: number) => { if (i && c.turni[i - 1].atto === 'ammette' && t.atto === 'si fida' && (ab.get(t.chi)?.carattere?.credulone ?? 0) < 0.6) fiducieCieche++ })
;(fiducieCieche === 0 ? si : no)(`fiducie a scatola chiusa dopo un «non so perché»: ${fiducieCieche}`)
const provabili = new Set([...Object.keys(OGG), ...Object.values(NOMI).flat()])
let sbagliate = 0, es = ''; for (const c of conv) for (const t of c.turni) { const m = t.testo.match(/^(?:[^,:.]*[,:] )?(?:di sicuro |è chiaro che |direi che |secondo me |mi sa che |forse )?(?:il |lo |la |l'|i |gli |le )?([a-zàèéìòù ]+?) (?:conta|vale|funziona|è necessari[oa]|non regge|è un problema|non serve a niente|è debole)[^.]*, (?:ci sono passato|l'ho provato io|l'ho sentito addosso|lo so per esperienza)/i); if (m && !provabili.has(m[1].trim())) { sbagliate++; es ||= t.testo } }
;(sbagliate === 0 ? si : no)(`«ci sono passato» per cose che non si provano: ${sbagliate}${es ? ' (es. ' + es + ')' : ''}`)
const sogni = Object.entries(V.ab).flatMap(([id, v]: any) => (v.diario ?? []).filter((x: any) => x.tag === 'sogno' || x.tag === 'incubo').map((x: any) => ({ id, t: x.testo })))
const doppi = sogni.length - new Set(sogni.map(x => x.id + '|' + x.t)).size, colpi = sogni.filter(x => /colpi su/.test(x.t)).length, diIl = sogni.filter(x => /\bdi (il|lo|la|l') /.test(x.t)).length
;(doppi === 0 && colpi === 0 && diIl === 0 ? si : no)(`sogni: ${sogni.length}, ripetuti ${doppi}, con «colpi su» ${colpi}, con «di il» ${diIl}`)
const ded = conv.filter(c => c.turni.some((t: any) => t.atto === 'deduce'))
console.log(`(informativo) conversazioni dove qualcuno trova la condizione, «dipende»: ${ded.length}${ded[0] ? ' — es. ' + ded[0].turni.find((t: any) => t.atto === 'deduce').testo : ''}`)
console.log(errori ? `\n${errori} prove fallite` : '\ntutto bene')
process.exit(errori ? 1 : 0)
