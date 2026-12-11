// Prova del cervello di ognuno (mind/individuo.ts): npx tsx scripts/prova-individuo.mts
// Soglie fissate prima:
//  1. il valore dipende dal bisogno: dopo aver imparato che il pane toglie la fame, il pane vale di più a pancia vuota;
//  2. scegliere passa dal cervello: affamato sceglie il pane più spesso che annoiato (dove sceglie la musica);
//  3. parlare passa dal cervello: in 200 conversazioni chi apre parla più spesso del tema che pesa al suo corpo
//     (almeno il 20% in più che senza cervello), e l'esito della conversazione torna al suo fungo.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { loadConcepts } from '../src/lib/studio-agent/reader/concepts'
import { loadEnciclopedia } from '../src/lib/studio-agent/reader/enciclopedia'
import { loadDescrizioni } from '../src/lib/studio-agent/reader/descrizione'
import { cervelloDi, registra, vuole, scegliPer } from '../src/lib/studio-agent/mind/individuo'
import { conversa } from '../src/lib/studio-agent/mind/conversa'

globalThis.fetch = (async (u: string) => { try { return new Response(readFileSync(join(process.cwd(), 'public', u))) } catch { return new Response(null, { status: 404 }) } }) as typeof fetch
await loadConcepts(); await loadEnciclopedia(); await loadDescrizioni()
let s = 7; const r = () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296)
let errori = 0
// 1–2
const ada: any = { bisogni: { fame: 0.2, svago: 0.2 } }
const C = cervelloDi('ada', ada)
for (let i = 0; i < 6; i++) { C.attende('pane'); C.esito({ fame: 1 }); C.attende('musica'); C.esito({ svago: 1 }) }
ada.bisogni = { fame: 0.9, svago: 0.1 }; const vFame = C.valuta('pane'), sFame = C.valuta('musica')
ada.bisogni = { fame: 0.1, svago: 0.9 }; const vSazio = C.valuta('pane'), sNoia = C.valuta('musica')
console.log(`1. il pane vale ${vFame.toFixed(3)} a pancia vuota, ${vSazio.toFixed(3)} a pancia piena; la musica ${sNoia.toFixed(3)} annoiata, ${sFame.toFixed(3)} affamata`)
if (!(vFame > vSazio && sNoia > sFame)) { console.log('✗ il valore non dipende dal bisogno'); errori++ }
const conta = (b: Record<string, number>) => { ada.bisogni = b; let n = 0; for (let i = 0; i < 200; i++) if (C.scegli([{ o: 'pane', parole: ['pane'] }, { o: 'musica', parole: ['musica'] }], r) === 'pane') n++; return n }
const pAff = conta({ fame: 0.9, svago: 0.1 }), pAnn = conta({ fame: 0.1, svago: 0.9 })
console.log(`2. sceglie il pane ${pAff}/200 da affamata, ${pAnn}/200 da annoiata`)
if (!(pAff > pAnn + 20)) { console.log('✗ la scelta non passa dal cervello'); errori++ }
// 3. conversazioni
const car = new Proxy({}, { get: () => 0.5 }) as any
const gente = [{ id: 'ada', nome: 'Ada', carattere: car }, { id: 'bea', nome: 'Bea', carattere: car }] as any[]
const stile = { diretto: 1, causa: 1, categoria: 1, analogia: 1, esempio: 1, opposto: 1, fiducia: 1 }
const menti = () => ({ ada: { cr: { 'rosa|vale|bene': { w: 0.5, c: 0.6, da: 'letto', g: 1 }, 'nebbia|vale|bene': { w: 0.4, c: 0.6, da: 'letto', g: 1 } }, stile: { ...stile }, esp: 0, convinti: 0, convinto: 0 },
  bea: { cr: { 'rosa|vale|bene': { w: -0.3, c: 0.5, da: 'letto', g: 1 }, 'nebbia|vale|bene': { w: -0.3, c: 0.5, da: 'letto', g: 1 } }, stile: { ...stile }, esp: 0, convinti: 0, convinto: 0 } }) as any
// al corpo di Ada la nebbia pesa (le ha fatto paura): imparato prima
const st: Record<string, any> = { ada: { bisogni: { paura: 0.8, compagnia: 0.5 } }, bea: { bisogni: { compagnia: 0.5 } } }
const Ca = cervelloDi('ada', st.ada); for (let i = 0; i < 6; i++) { Ca.attende('nebbia'); Ca.esito({ paura: -1 }) }
// ogni conversazione parte dallo stesso cervello di Ada (una copia): si misura dove porta il cervello, non quello che
// 200 conversazioni di fila gli insegnano (che è un altro effetto: parlarne in compagnia rende caro anche l'altro tema)
const base = JSON.stringify(st)
const prova = (conCervello: boolean) => { let neb = 0; for (let i = 0; i < 200; i++) { const M = menti(); const sti = JSON.parse(base); const cv = conversa({ gente, luogo: { id: 'piazza', nome: 'la piazza' }, h: 18, giorno: 2, r, mente: id => M[id], rel: () => ({ aff: 0.2, stima: 0.2 }), nome: id => id, spunti: [], cervello: conCervello ? id => cervelloDi(id + ':' + i, sti[id]) : undefined }); if (cv?.tema.includes('nebbia')) neb++ } return neb }
const senza = prova(false), con = prova(true)
// (le 400 conversazioni qui sopra hanno già insegnato molto ai loro funghi: per misurare l'effetto di UNA conversazione si
// riparte da un'Ada nuova, con la stessa paura imparata)
st.ada = { bisogni: { paura: 0.8, compagnia: 0.5 } }; st.bea = { bisogni: { compagnia: 0.5 } }
const Cb = cervelloDi('ada2', st.ada); for (let i = 0; i < 6; i++) { Cb.attende('nebbia'); Cb.esito({ paura: -1 }) }
const prima = Cb.valuta('nebbia')
{ const M = menti(); for (const k of ['ada', 'bea']) delete M[k].cr['rosa|vale|bene']; const cv1 = conversa({ gente, luogo: { id: 'piazza', nome: 'la piazza' }, h: 18, giorno: 2, r, mente: id => M[id], rel: () => ({ aff: 0.2, stima: 0.2 }), nome: id => id, spunti: [{ tipo: 'fuori', testo: 'nebbia', parole: ['nebbia'] }], cervello: id => cervelloDi(id === 'ada' ? 'ada2' : 'bea2', st[id]) }); console.log('   tema della conversazione di prova:', cv1?.tema) }
const dopo = cervelloDi('ada2', st.ada).valuta('nebbia')
console.log(`3. Ada apre sulla nebbia ${senza}/200 senza cervello, ${con}/200 col cervello; il valore della nebbia per lei prima ${prima.toFixed(3)}, dopo una conversazione ${dopo.toFixed(3)}`)
if (!(con >= senza * 1.2 && con > senza)) { console.log('✗ il parlare non passa dal cervello'); errori++ }
if (dopo === prima) { console.log("✗ l'esito della conversazione non torna al corpo"); errori++ }
// 4. gli strumenti comuni (vuole, scegliPer): senza cervello registrato fanno come prima; con il cervello si spostano
{ let n0 = 0, n1 = 0, nb = 0; const r2 = () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296)
  for (let i = 0; i < 2000; i++) if (vuole('nessuno', 0.3, r2)) n0++
  const zia: any = { bisogni: { fame: 0.9 } }; registra('zia', zia); const Cz = cervelloDi('zia', zia); for (let i = 0; i < 6; i++) { Cz.attende('pane'); Cz.esito({ fame: 1 }) }
  for (let i = 0; i < 2000; i++) if (vuole('zia', 0.3, r2, ['pane'])) n1++
  for (let i = 0; i < 400; i++) if (scegliPer('zia', ['pane', 'sasso'], r2, w => [w]) === 'pane') nb++
  console.log(`4. «lo fa?» con p = 0,3: senza cervello ${(n0 / 20).toFixed(0)}%, con la fame e il pane che la sazia ${(n1 / 20).toFixed(0)}%; sceglie il pane ${nb}/400`)
  if (Math.abs(n0 / 2000 - 0.3) > 0.04 || !(n1 > n0 * 1.2) || !(nb > 240)) { console.log('✗ gli strumenti comuni non passano dal cervello'); errori++ } }
console.log(errori ? `${errori} errori` : 'tutto bene'); process.exit(errori ? 1 : 0)
