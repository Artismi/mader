// Prova della vista nella città: npx tsx scripts/prova-mostra-vista.mts
// Alcuni abitanti guardano in mostra tavole col loro codice visivo; il corpo a fungo impara, si compatta nello stato
// e torna uguale; la parola scelta dopo risente di quello che è piaciuto.
let semeR = 99; const rr = () => ((semeR = (semeR * 1103515245 + 12345) >>> 0) / 4294967296) // caso con seme: la prova deve dare sempre lo stesso esito
import { genesi } from '../src/lib/studio-agent/mind/cervello'
import { manoDi, esito, guardaMostra } from '../src/lib/studio-agent/mind/mani'
import { occhioDiRaster } from '../src/lib/studio-agent/eyes/occhio-composto'
import { fungoDi, compatta, scompatta } from '../src/lib/studio-agent/mind/fungo'
import { valoreParola, credenzeDalCorpo } from '../src/lib/studio-agent/mind/guardare'
import { pesa } from '../src/lib/studio-agent/mind/mente'

// una tavola come raster: fondo e un disco, del colore dato
const tavola = (fondo: number[], disco: number[]) => { const w = 64, h = 64, rgb = new Float32Array(w * h * 3); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = Math.hypot(x - 32, y - 32) < 16 ? disco : fondo; rgb.set(c, (y * w + x) * 3) } return { w, h, rgb } }
const ab = ['ada', 'bruno', 'cleo', 'dario', 'elsa', 'fede'].map(id => ({ id, nome: id, carattere: {} as never }))
const V = { ab: {} as Record<string, any>, giorno: 1, cronaca: [] as { g: number; testo: string }[], mostra: [] as any[] }
for (const a of ab) { V.ab[a.id] = { bisogni: { bellezza: 0.6, ispirazione: 0.5 }, rel: {}, diario: [], corpo: genesi(a as never, 1, true) } }
for (const a of ab) manoDi(V as never, a.id, { facce: ['a'], toni: ['t'], tools: {} })
// ada fa tavole rosse molto riuscite su «rosa»; bruno tavole grigie scartate su «nebbia»
const rossa = occhioDiRaster(tavola([0.95, 0.92, 0.85], [0.85, 0.1, 0.15])), grigia = occhioDiRaster(tavola([0.5, 0.5, 0.5], [0.45, 0.45, 0.45]))
for (let g = 1; g <= 6; g++) {
  V.giorno = g
  esito(V as never, 'ada', { id: 'r' + g, interest: 0.9, kept: true, parola: 'rosa', f: {}, tools: [], pn: rossa }, 'libero', g)
  esito(V as never, 'bruno', { id: 'g' + g, interest: 0.2, kept: true, parola: 'nebbia', f: {}, tools: [], pn: grigia }, 'libero', g)
  guardaMostra(V as never, rr, id => id)
}
let errori = 0
const conFungo = Object.keys(V.ab).filter(k => V.ab[k].fungo)
console.log('abitanti con un corpo a fungo:', conFungo.length, '— dimensione media nello stato:', Math.round(conFungo.reduce((s, k) => s + JSON.stringify(V.ab[k].fungo).length, 0) / Math.max(1, conFungo.length)), 'caratteri')
const k = conFungo.find(x => x !== 'ada' && x !== 'bruno') ?? conFungo[0]
const F = fungoDi(k, V.ab[k]), G = scompatta(JSON.parse(JSON.stringify(compatta(F))))
const vr = valoreParola(F, 'rosa'), vn = valoreParola(F, 'nebbia'), vr2 = valoreParola(G, 'rosa')
console.log(`per ${k}: rosa ${vr.toFixed(3)}, nebbia ${vn.toFixed(3)}; dopo salvato e ricaricato: rosa ${vr2.toFixed(3)}`)
console.log('diari:', Object.values(V.ab).flatMap((v: any) => v.diario.filter((d: any) => d.tag === 'vista').map((d: any) => d.testo)).slice(0, 3))
// dal corpo alla mente: il valore imparato diventa credenza «x vale», e la mente la sostiene
const Mn = { cr: {}, stile: { diretto: 1, causa: 1, categoria: 1, analogia: 1, esempio: 1, opposto: 1, fiducia: 1 }, esp: 0, convinti: 0, convinto: 0 } as any
const dette = credenzeDalCorpo(Mn, F, ['rosa', 'nebbia'], 7, 0.005)
const cr = pesa(Mn, { s: 'rosa', r: 'vale', o: 'bene' }, rr).s, cn = pesa(Mn, { s: 'nebbia', r: 'vale', o: 'bene' }, rr).s
console.log(`credenze dal corpo: ${dette.join(', ')}; «la rosa vale» ${cr.toFixed(2)}, «la nebbia vale» ${cn.toFixed(2)}`)
if (!(cr > 0 && cr > cn)) { console.log('✗ il corpo non arriva alla mente'); errori++ }
if (conFungo.length < 3) { console.log('✗ pochi hanno guardato'); errori++ }
if (!(vr > vn)) { console.log('✗ la tavola riuscita non vale più di quella scartata'); errori++ }
if (Math.abs(vr - vr2) > 0.02) { console.log('✗ il fungo non torna uguale dopo il salvataggio'); errori++ }
console.log(errori ? `${errori} errori` : 'tutto bene'); process.exit(errori ? 1 : 0)
