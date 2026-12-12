// Prova del brano intero composto dagli abitanti (suono/opera.ts): npx tsx scripts/prova-opera.mts [cartella]
// Soglie fissate prima:
//  1. è un brano intero: dura almeno 90 secondi e ha almeno quattro sezioni, più la chiusa;
//  2. il tema torna: le strofe suonano lo stesso tema (le stesse note), e il periodo chiude sulla tonica;
//  3. si parlano: in ogni strofa suonano almeno due abitanti diversi, e il tema non lo porta sempre lo stesso;
//  4. le tavole cadono sui confini delle sezioni (o delle frasi), in fila, senza buchi, e coprono tutto il brano;
//  5. finisce davvero: negli ultimi due secondi il suono cala, non si interrompe a metà (niente picco nell'ultimo decimo);
//  6. non satura: il picco sta sotto 1 e il livello medio non è un filo.
// Scrive i WAV nella cartella data (se c'è), per ascoltarli.
import { writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { componiOpera, scriviTema, motivoDi, ritmoDi, wavOpera, CARATTERI, type Musicista } from '../src/lib/studio-agent/suono/opera'

const out = process.argv[2]
if (out) mkdirSync(out, { recursive: true })
const g = (o: Record<string, number>) => ({ curiosita: 0.5, novita: 0.5, ostinazione: 0.5, ordine: 0.5, temperamento: 0.5, forza: 0.5, densita: 0.5, vuoto: 0.5, saturazione: 0.5, squilibrio: 0.3, contrasto: 0.5, complessita: 0.5, imitazione: 0.5, studio: 0.5, ...o })
const gruppi: Musicista[][] = [
  [{ chi: 'Ada', gusto: g({ temperamento: 0.8, forza: 0.7 }), tema: 'marea' }, { chi: 'Bruno', gusto: g({ vuoto: 0.8, ordine: 0.7 }), tema: 'silenzio' }, { chi: 'Cleo', gusto: g({ novita: 0.9, complessita: 0.8 }), tema: 'vetro' }, { chi: 'Dario', gusto: g({ ostinazione: 0.8 }), tema: 'radice' }],
  [{ chi: 'Ennio', gusto: g({ vuoto: 0.9, temperamento: 0.2, saturazione: 0.2 }), tema: 'neve' }, { chi: 'Fede', gusto: g({ studio: 0.8, curiosita: 0.7 }), tema: 'lettera' }],
  [{ chi: 'Gaia', gusto: g({ densita: 0.9, temperamento: 0.9, forza: 0.9, squilibrio: 0.7 }), tema: 'fuoco' }, { chi: 'Ivo', gusto: g({ contrasto: 0.9, forza: 0.8 }), tema: 'ferro' }, { chi: 'Lia', gusto: g({ imitazione: 0.8 }), tema: 'specchio' }],
]
let errori = 0
const no = (m: string) => { console.log('✗ ' + m); errori++ }
for (const [k, M] of gruppi.entries()) for (const car of [undefined, CARATTERI[k % CARATTERI.length]]) {
  const t0 = Date.now(), O = componiOpera({ musicisti: M, titolo: ['il mare', 'la neve', 'la fucina'][k], tavole: 5, seme: 1000 + k * 17 + (car ? 1 : 0), carattere: car })
  const ms = Date.now() - t0
  console.log(`\n— ${M.map(m => m.chi).join(', ')}${car ? ` (carattere: ${car})` : ''}: ${O.durata.toFixed(1)} s, composto e suonato in ${(ms / 1000).toFixed(1)} s`)
  for (const d of O.descrizione) console.log('  ' + d)
  console.log('  sezioni: ' + O.sezioni.map(s => `${s.nome} ${s.da.toFixed(0)}–${s.a.toFixed(0)} [${s.chi.join('+')}]`).join(' | '))
  console.log('  tavole: ' + O.tavole.map(x => `${x.da.toFixed(1)}–${x.a.toFixed(1)}`).join(', '))
  // 1
  if (O.durata < 90) no(`troppo corto: ${O.durata.toFixed(1)} s`)
  if (O.sezioni.length < 5 || O.sezioni[O.sezioni.length - 1].nome !== 'chiusa') no('manca la forma o la chiusa')
  // 3
  const strofe = O.sezioni.filter(s => s.nome === 'strofa' || s.nome === 'tema')
  if (strofe.some(s => new Set(s.chi).size < 2) && M.length > 1) no('una strofa la suona uno solo')
  if (strofe.length > 1 && new Set(strofe.map(s => s.chi[0])).size < 2 && M.length > 1) no('il tema lo porta sempre lo stesso')
  // 4
  const inizi = new Set(O.sezioni.map(s => s.da.toFixed(3))), bar = O.beat * 4
  for (const [j, x] of O.tavole.entries()) { if (j && Math.abs(x.da - O.tavole[j - 1].a) > 1e-6) no('tavole con un buco'); if (j && !inizi.has(x.da.toFixed(3)) && Math.abs(x.da / bar / 4 - Math.round(x.da / bar / 4)) > 0.01) no(`tavola ${j + 1} fuori dai confini (${x.da.toFixed(2)})`) }
  if (O.tavole[0].da !== 0 || Math.abs(O.tavole[O.tavole.length - 1].a - O.sezioni[O.sezioni.length - 1].a) > 1e-6) no('le tavole non coprono il brano')
  // 5, 6
  const sr = O.sr, n = O.L.length, rmsDi = (a: number, b: number) => { let s = 0; for (let i = Math.max(0, a); i < Math.min(n, b); i++) s += O.L[i] * O.L[i] + O.R[i] * O.R[i]; return Math.sqrt(s / Math.max(1, 2 * (b - a))) }
  let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(O.L[i]), Math.abs(O.R[i]))
  const tutto = rmsDi(0, n), coda = rmsDi(n - sr * 0.2, n), prima = rmsDi(n - sr * 4, n - sr * 2)
  console.log(`  livello ${tutto.toFixed(3)}, picco ${pk.toFixed(3)}, coda ${coda.toFixed(4)} contro ${prima.toFixed(3)} poco prima`)
  if (pk >= 1 || tutto < 0.05) no('livello sbagliato')
  if (coda > prima * 0.5) no('la fine si interrompe invece di spegnersi')
  if (out) writeFileSync(join(out, `opera-${k + 1}${car ? '-' + car : ''}.wav`), wavOpera(O))
}
// 2: il periodo torna e chiude
{ const M: Musicista = { chi: 'Ada', gusto: {}, tema: 'marea' }, T = scriviTema({ battute: 8, radiceA: b => [0, 3, 4, 0, 0, 5, 4, 0][b], motivo: motivoDi('marea'), ritmo: ritmoDi(M) })
  const primo = T.filter(x => x.b < 2).map(x => `${x.p}:${x.g}`).join(' '), ripreso = T.filter(x => x.b >= 4 && x.b < 6).map(x => `${x.p}:${x.g}`).join(' ')
  const ult = T[T.length - 1]
  console.log(`\nil tema di «marea» (${T.length} note): domanda ${primo} … risposta ${ripreso} … ultima ${ult.g}`)
  if (primo !== ripreso) no('la risposta non riprende la domanda')
  if (((ult.g % 7) + 7) % 7 !== 0) no('il periodo non chiude sulla tonica')
  const aperta = T.filter(x => x.b === 3).slice(-1)[0]
  if (!aperta || ((aperta.g % 7) + 7) % 7 === 0) no('la domanda chiude invece di restare aperta') }
console.log(errori ? `\n${errori} prove fallite` : '\ntutte le prove passate')
process.exit(errori ? 1 : 0)
