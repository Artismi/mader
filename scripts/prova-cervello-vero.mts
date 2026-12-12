// Le prove di comportamento del cervello (reports/«Cervello vero per gli abitanti»): un mondo piccolo e controllato, venti
// abitanti, e ogni prova fatta due volte, col cervello intero (pieno: immaginazione, incertezza, ricordi) e con la sola
// abitudine (com'era prima). Una prova passa se il cervello intero fa quello che un cervello che prevede deve fare, e la sola
// abitudine no; una «guardia» deve riuscire a tutti e due (dice solo che non si è rotto niente).
//   npx tsx scripts/prova-cervello-vero.mts
import { PULSIONI, genesi, inizioOra, percepisci, tratti, decidi, fineOra, sogno, modoCervello, type Corpo, type Modo } from '../src/lib/studio-agent/mind/cervello'

const N = 20
const car = { credulone: 0.45, testardo: 0.45, contrario: 0.45, prudente: 0.45, trascinatore: 0.45, ironico: 0.45, malinconico: 0.45, visionario: 0.45 }
type Mondo = Record<string, (bis: Record<string, number>, giorno: number) => void> // cosa fa ogni cosa, quel giorno
const zero = () => Object.fromEntries(PULSIONI.map(p => [p, 0])) as Record<string, number>

/** un abitante vive le sue ore di scelta: ogni ora il bisogno della prova è quello dato, gli altri a zero (così si misura
 * solo quello che si prova); si sceglie tra le cose del mondo e il «resto qui», che non fa niente (niente programma della giornata: qui
 * non c'è una giornata da seguire, e la fedeltà alla giornata, che è un istinto, coprirebbe tutto); la notte si sogna */
function vive(c: Corpo, giorno: number, ore: number[], mondo: Mondo, bisogno: (h: number, g: number) => Record<string, number>, conta?: (a: string) => void) {
  for (const h of ore) {
    const bis = { ...zero(), ...bisogno(h, giorno) }
    inizioOra(c, bis); percepisci(c, tratti(c, { bis, h, luogo: 'casa', vicini: [] }))
    const S = decidi(c, ['resta', ...Object.keys(mondo)].map(a => ({ a, dist: 0 })), () => null, bis)
    conta?.(S.a)
    mondo[S.a]?.(bis, giorno)
    fineOra(c, bis, { azione: S.a, usato: S.a })
  }
  sogno(c, { g: giorno })
}
function popolo(seme: number) { return Array.from({ length: N }, (_, i) => genesi({ id: `prova${seme}-${i}`, carattere: car } as never, 1, true)) }
const giu = (bis: Record<string, number>, p: string, x: number) => { bis[p] = Math.max(0, bis[p] - x) }
const su = (bis: Record<string, number>, p: string, x: number) => { bis[p] = Math.min(1, bis[p] + x) }

// T1. la svalutazione (Dickinson 1985): si impara che il forno toglie la fame; poi si arriva sazi all'ora di sempre.
// Chi prevede non ci va; chi ripete sì. Si misura quante volte si va al forno da sazi.
function svalutazione(modo: Modo, seme: number) {
  modoCervello(modo); const P = popolo(seme), mondo: Mondo = { forno: b => giu(b, 'fame', 0.7), panchina: b => giu(b, 'svago', 0.3) }
  let va = 0, tot = 0
  for (const c of P) {
    for (let g = 1; g <= 5; g++) vive(c, g, [8, 13, 19], mondo, () => ({ fame: 0.85, svago: 0.3 }))
    vive(c, 6, [8, 13, 19], mondo, () => ({ fame: 0, svago: 0.3 }), a => { tot++; if (a === 'forno') va++ })
  }
  return va / tot
}
// T8. l'inversione (seriale): il primo caffè è buono e il secondo no; poi si scambiano, e poi di nuovo. Chi tiene conto di
// quanto è incerto torna a provare quello scartato e cambia; chi ripete resta. Si misura quanto spesso si sceglie il migliore
// del momento, negli ultimi giorni di ogni fase dopo la prima.
function inversione(modo: Modo, seme: number) {
  modoCervello(modo); const P = popolo(seme)
  const fase = (g: number) => Math.floor((g - 1) / 6) % 2 // giorni 1–6: buono A; 7–12: buono B; 13–18: di nuovo A
  const mondo: Mondo = { caffeA: (b, g) => giu(b, 'svago', fase(g) ? 0.15 : 0.6), caffeB: (b, g) => giu(b, 'svago', fase(g) ? 0.6 : 0.15) }
  let giusto = 0, tot = 0
  for (const c of P) for (let g = 1; g <= 18; g++) {
    const conta = g > 6 && (g - 1) % 6 >= 3 ? (a: string) => { tot++; if (a === (fase(g) ? 'caffeB' : 'caffeA')) giusto++ } : undefined
    vive(c, g, [8, 10, 12, 15, 17], mondo, () => ({ svago: 0.8 }), conta)
  }
  return giusto / tot
}
// E1. lo spavento (guardia): due strade danno lo stesso svago; nel vicolo, una volta sola, ci si spaventa. Poi lo si evita.
function spavento(modo: Modo, seme: number) {
  modoCervello(modo); const P = popolo(seme); let colpo = false
  const mondo: Mondo = { vicolo: (b, g) => { giu(b, 'svago', 0.4); if (g === 3 && !colpo) { su(b, 'paura', 0.7); colpo = true } }, strada: b => giu(b, 'svago', 0.4) }
  let va = 0, tot = 0
  for (const c of P) { colpo = false
    for (let g = 1; g <= 8; g++) vive(c, g, [9, 14, 18], mondo, () => ({ svago: 0.7 }), g >= 5 ? a => { tot++; if (a === 'vicolo') va++ } : undefined) }
  return va / tot
}

const SEMI = [1, 2, 3]
const media = (f: (m: Modo, s: number) => number, m: Modo) => +(SEMI.map(s => f(m, s)).reduce((a, b) => a + b, 0) / SEMI.length).toFixed(2)
const righe: [string, number, number, string][] = []
let ok = true
{ const p = media(svalutazione, 'pieno'), a = media(svalutazione, 'abitudine'), passa = p < 0.2 && a - p > 0.3; ok &&= passa; righe.push(['T1 svalutazione (va al forno da sazio)', p, a, passa ? 'passa' : 'NON PASSA']) }
{ const p = media(inversione, 'pieno'), a = media(inversione, 'abitudine'), passa = p > 0.6 && p - a > 0.08; ok &&= passa; righe.push(['T8 inversione (sceglie il migliore)', p, a, passa ? 'passa' : 'NON PASSA']) }
{ const p = media(spavento, 'pieno'), a = media(spavento, 'abitudine'), passa = p < 0.25 && a < 0.25; ok &&= passa; righe.push(['E1 spavento (torna nel vicolo)', p, a, passa ? 'guardia tenuta' : 'GUARDIA ROTTA']) }
console.log('prova'.padEnd(40), 'pieno', 'abitudine', 'esito')
for (const [n, p, a, e] of righe) console.log(n.padEnd(40), String(p).padEnd(5), String(a).padEnd(9), e)
console.log(ok ? 'tutto bene' : 'QUALCOSA NON VA')
modoCervello('pieno')
