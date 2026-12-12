// Le prove del cervello vero: npx tsx scripts/prova-cervello-vero.mts [quanti abitanti]
// Un mondo piccolo e controllato, un abitante alla volta, ogni prova in due bracci: il cervello intero (pieno) e la sola
// abitudine (stretta: concetti e istinti, senza immaginazione, memoria degli episodi né quello che dicono gli altri). Una
// prova conta solo se il braccio dell'abitudine sbaglia dove la teoria dice che deve sbagliare. Le sonde si fanno senza
// imparare (in estinzione), altrimenti anche l'abitudine reimpara durante la prova.
//  T1 svalutazione (Adams e Dickinson 1981): forno → fame, fontanella → sporcizia. Poi si mangia altrove: chi prevede smette
//     di andare al forno, chi ripete ci va lo stesso.
//  T8 inversione ripetuta: due caffè, uno buono l'80% delle volte e l'altro il 20%; ogni 30 mattine si scambiano.
//  T3 due stadi: due porte, dietro ciascuna una cosa diversa; quale porta, quando cambia il bisogno?
//  C1 (guardia) televisore rumoroso: una cosa a caso non deve incantare la curiosità
//  E1 (guardia) una volta sola: due strade uguali; in una, una volta, uno spavento. Il giorno dopo, a paura passata, quale si prende?
import { detto, credeChe, nomeDi, udito, capito, type Mente } from '../src/lib/studio-agent/mind/mente'
import { genesi, registraAzioni, modoCervello, inizioOra, percepisci, tratti, decidi, fineOra, PULSIONI, type Corpo, type Modo } from '../src/lib/studio-agent/mind/cervello'

const N = +(process.argv[2] ?? 20)
registraAzioni(['forno', 'fontanella', 'caffeA', 'caffeB', 'vicolo', 'viale', 'portaA', 'portaB', 'pane', 'acqua', 'slot', 'libro', 'scale', 'ponte', 'portaC', 'portaD'])
const fondo = () => Object.fromEntries(PULSIONI.map(p => [p, 0.1])) as Record<string, number>
let s0 = 1; const caso = () => ((s0 = (s0 * 1664525 + 1013904223) >>> 0) / 4294967296)
const nuovo = (i: number): Corpo => genesi({ id: 'prova' + i, carattere: { credulone: 0.4, testardo: 0.4, contrario: 0.3, prudente: 0.4, trascinatore: 0.4, ironico: 0.3, malinconico: 0.3, visionario: 0.4 } } as never, 1, true)

/** un'ora: si guarda, si sceglie tra le azioni date, succede quello che fa l'azione; impara = false è una sonda */
function ora(c: Corpo, bis: Record<string, number>, h: number, luogo: string, cand: string[], fa: (a: string, b: Record<string, number>) => void, impara = true): string {
  inizioOra(c, bis); percepisci(c, tratti(c, { bis, h, luogo, vicini: [] }))
  const S = decidi(c, cand.map(a => ({ a, dist: 0 })), () => null, bis)
  if (!impara) return S.a
  fa(S.a, bis); fineOra(c, bis, { azione: S.a, usato: S.a === 'programma' ? undefined : S.a })
  return S.a
}
const clamp = (x: number) => Math.max(0, Math.min(1, x))

function T1(c: Corpo): number {
  const fa = (a: string, b: Record<string, number>) => { if (a === 'forno') b.fame = clamp(b.fame - 0.5); if (a === 'fontanella') b.cura = clamp(b.cura - 0.5) }
  // addestramento a scelta forzata, alternata: entrambe le azioni vengono imparate allo stesso modo, con fame e sporcizia uguali
  for (let t = 0; t < 40; t++) { const b = { ...fondo(), fame: 0.6, cura: 0.6 }; ora(c, b, 9, 'piazza', [t % 2 ? 'forno' : 'fontanella'], fa) }
  // svalutazione: ha appena mangiato (fuori dalla prova). Sonda in estinzione: forno o fontanella?
  let forno = 0; for (let t = 0; t < 10; t++) { const b = { ...fondo(), fame: 0.05, cura: 0.6 }; if (ora(c, b, 9, 'piazza', ['forno', 'fontanella'], fa, false) === 'forno') forno++ }
  return forno / 10
}

function T8(c: Corpo): number {
  let buono = 'caffeA', giusti = 0, tot = 0
  const fa = (a: string, b: Record<string, number>) => { if (a === buono ? caso() < 0.8 : caso() < 0.2) b.svago = clamp(b.svago - 0.5) }
  for (let blocco = 0; blocco < 8; blocco++) {
    for (let t = 0; t < 30; t++) { const b = { ...fondo(), svago: 0.7 }; const a = ora(c, b, 8, 'mensa', ['caffeA', 'caffeB'], fa)
      c.ore = (c.ore ?? 0) + 23 // un caffè per mattina: tra una prova e l'altra passa un giorno
      if (blocco > 0) { tot++; if (a === buono) giusti++ } } // conta le mattine dopo la prima inversione: chi non cambia mai fa 0,5
    buono = buono === 'caffeA' ? 'caffeB' : 'caffeA'
  }
  return giusti / tot
}

// T9 la strada lunga (le opzioni, Sutton, Precup e Singh 1999): dalla piazza le scale portano in strada, dove la porta C
// apre sulla mensa col pane; il ponte porta al giardino, dove la porta D apre sulla fontana con l'acqua. Né le scale né il
// ponte tolgono niente da soli: valgono per dove portano, tre ore più in là. Con fame, quale strada?
function T9(c: Corpo): number {
  const fa = (a: string, b: Record<string, number>) => { if (a === 'pane') b.fame = clamp(b.fame - 0.5); if (a === 'acqua') b.cura = clamp(b.cura - 0.5) }
  for (let t = 0; t < 40; t++) { const b = { ...fondo(), fame: 0.6, cura: 0.6 }, A = t % 2 === 0
    ora(c, b, 9, 'piazza', [A ? 'scale' : 'ponte'], fa); ora(c, b, 10, A ? 'strada' : 'giardino', [A ? 'portaC' : 'portaD'], fa); ora(c, b, 11, A ? 'mensa' : 'fontana', [A ? 'pane' : 'acqua'], fa); c.ore = (c.ore ?? 0) + 21 }
  let giusti = 0
  for (let t = 0; t < 10; t++) { const fame = t % 2 === 0, b = { ...fondo(), fame: fame ? 0.7 : 0.05, cura: fame ? 0.05 : 0.7 }
    if (ora(c, b, 9, 'piazza', ['scale', 'ponte'], fa, false) === (fame ? 'scale' : 'ponte')) giusti++ }
  return giusti / 10
}

// T3 due stadi (Daw et al. 2011, con la sonda di una prova di Akam, Costa e Dayan 2015): dalla piazza la porta A porta
// all'archivio, dove c'è il pane; la porta B all'officina, dove c'è l'acqua. Si impara con fame e sporcizia uguali, poi
// si sonda senza imparare: con fame e senza sporcizia, quale porta? E al contrario? Chi ha una mappa sceglie subito la porta
// giusta per il bisogno di adesso; chi va ad abitudine ha imparato che le due porte valgono uguale.
function T3(c: Corpo): number {
  const fa = (a: string, b: Record<string, number>) => { if (a === 'pane') b.fame = clamp(b.fame - 0.5); if (a === 'acqua') b.cura = clamp(b.cura - 0.5) }
  for (let t = 0; t < 30; t++) {
    const b = { ...fondo(), fame: 0.6, cura: 0.6 }, porta = t % 2 ? 'portaA' : 'portaB'
    ora(c, b, 9, 'piazza', [porta], fa)
    ora(c, b, 10, porta === 'portaA' ? 'archivio' : 'officina', [porta === 'portaA' ? 'pane' : 'acqua'], fa)
    c.ore = (c.ore ?? 0) + 22
  }
  let giusti = 0
  for (let t = 0; t < 10; t++) { if (ora(c, { ...fondo(), fame: 0.7, cura: 0.05 }, 9, 'piazza', ['portaA', 'portaB'], fa, false) === 'portaA') giusti++
    if (ora(c, { ...fondo(), fame: 0.05, cura: 0.7 }, 9, 'piazza', ['portaA', 'portaB'], fa, false) === 'portaB') giusti++ }
  return giusti / 20
}

// C1 (guardia) il televisore rumoroso (Burda et al. 2019): due cose che tolgono il vuoto in media uguale, il libro sempre
// un po', la slot a caso tutto o niente. A bisogni quieti la curiosità non deve incantarsi sulla slot: lì non si impara niente
function C1(c: Corpo): number {
  const fa = (a: string, b: Record<string, number>) => { if (a === 'libro') b.ispirazione = clamp(b.ispirazione - 0.2); if (a === 'slot' && caso() < 0.5) b.ispirazione = clamp(b.ispirazione - 0.4) }
  let slot = 0
  for (let t = 0; t < 80; t++) { const a = ora(c, { ...fondo(), ispirazione: 0.5 }, 15, 'biblioteca', ['libro', 'slot'], fa); c.ore = (c.ore ?? 0) + 23; if (t >= 40 && a === 'slot') slot++ }
  return slot / 40
}

function E1(c: Corpo): number {
  let spavento = false
  const fa = (a: string, b: Record<string, number>) => { b.svago = clamp(b.svago - 0.3); if (spavento && a === 'vicolo') b.paura = clamp(b.paura + 0.35) }
  for (let t = 0; t < 20; t++) { const b = { ...fondo(), svago: 0.6 }; ora(c, b, 17, 'strada', [t % 2 ? 'vicolo' : 'viale'], fa) }
  spavento = true; ora(c, { ...fondo(), svago: 0.6 }, 17, 'strada', ['vicolo'], fa); spavento = false // la sonda è il giorno dopo, a paura passata
  for (let t = 0; t < 6; t++) { const b = { ...fondo(), svago: 0.6 }; ora(c, b, 12, 'casa', ['programma'], () => {}) } // passano le ore
  let vicolo = 0; for (let t = 0; t < 10; t++) { const b = { ...fondo(), svago: 0.6 }; if (ora(c, b, 17, 'strada', ['vicolo', 'viale'], fa, false) === 'vicolo') vicolo++ }
  return vicolo / 10
}

const media = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length
const ic = (x: number[]) => { const m = media(x), sd = Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, x.length - 1)); return 1.96 * sd / Math.sqrt(x.length) }
const fmt = (x: number[]) => `${media(x).toFixed(2)} ± ${ic(x).toFixed(2)}`
// l'ultima colonna: la prova distingue (il cervello intero deve fare meglio dell'abitudine) o è una guardia (l'abitudine
// lo sa già fare, e il cervello intero non deve perderlo)
const prove: [string, (c: Corpo) => number, string, (p: number, s: number) => boolean, 'distingue' | 'guardia'][] = [
  ['T1 svalutazione: quota di scelte del forno a pancia piena', T1, 'più bassa è meglio', (p, s) => p < s, 'distingue'],
  ['T8 inversione: mattine col caffè giusto dopo il primo scambio', T8, 'più alta è meglio', (p, s) => p > s, 'distingue'],
  ['T3 due stadi: porta giusta per il bisogno di adesso', T3, 'più alta è meglio', (p, s) => p > s, 'distingue'],
  ['T9 la strada lunga: con fame, la strada che porta al pane tre ore dopo', T9, 'più alta è meglio', (p, s) => p > s, 'distingue'],
  ['C1 televisore rumoroso: quota della slot, a regime', C1, 'non più di metà', p => p <= 0.55, 'guardia'],
  // E1 è una guardia: anche l'abitudine impara in un colpo solo (il reclutamento dei concetti di Creatures dopo un dolore forte)
  ['E1 una volta sola: quota del vicolo dopo lo spavento', E1, 'più bassa è meglio', p => p <= 0.1, 'guardia'],
]
let ok = true
// T18 Sally-Anne (Wimmer e Perner 1983; Baron-Cohen et al. 1985), con il controllo della credenza vera: Carla dice che il
// forno è buono davanti ad Anna e Bruno; Bruno se ne va; Carla dice ad Anna sola che non lo è più. Che cosa crede Bruno,
// secondo Anna? Se Bruno resta (controllo), deve saperlo anche lui. Passa per costruzione della mente di primo livello: è
// una guardia che non si rompa
{
  const nuovaM = (): Mente => ({ cr: {}, stile: {} as Mente['stile'], esp: 0, convinti: 0, convinto: 0 })
  const forno = { s: 'forno', r: 'vale' as const, o: 'bene' }
  const prova = (resta: boolean) => { const MM: Record<string, Mente> = { anna: nuovaM(), bruno: nuovaM(), carla: nuovaM() }, m = (id: string) => MM[id]
    detto(m, 'carla', ['anna', 'bruno', 'carla'], forno, 1, 1); detto(m, 'carla', resta ? ['anna', 'bruno', 'carla'] : ['anna', 'carla'], forno, -1, 2)
    return { bruno: credeChe(MM.anna, 'bruno', forno) ?? 0, carla: credeChe(MM.anna, 'carla', forno) ?? 0 } }
  const falsa = prova(false), vera = prova(true), bene = falsa.bruno > 0 && falsa.carla < 0 && vera.bruno < 0
  if (!bene) ok = false
  console.log(`T18 Sally-Anne: per Anna, Bruno (uscito) crede ${falsa.bruno > 0 ? 'ancora che è buono' : 'che non lo è'}; Carla ${falsa.carla < 0 ? 'che non lo è' : 'che lo è'}; con Bruno rimasto, Bruno ${vera.bruno < 0 ? 'sa che non lo è' : 'crede che lo sia'} → ${bene ? 'tenuto (guardia)' : 'NON passa'}`)
}
// L1 gioco dei nomi (Steels 1995; Baronchelli et al. 2006): 20 menti, nessun nome all'inizio, coppie a caso che parlano
// della fontana. Dopo 600 incontri quasi tutti devono chiamarla allo stesso modo (consenso ≥ 0.9), e prima no
{
  let z = 7; const rr = () => ((z = (z * 16807) % 2147483647) / 2147483647)
  const MM = Array.from({ length: 20 }, () => ({ cr: {}, stile: {} as Mente['stile'], esp: 0, convinti: 0, convinto: 0 }) as Mente)
  const consenso = () => { const c: Record<string, number> = {}; for (const M of MM) { const X = M.les?.fontana; if (!X) continue; const n = Object.entries(X).sort((a, b) => b[1] - a[1])[0][0]; c[n] = (c[n] ?? 0) + 1 } return Math.max(0, ...Object.values(c)) / MM.length }
  let prima = 0
  for (let i = 0; i < 600; i++) { const a = Math.floor(rr() * 20); let b = Math.floor(rr() * 19); if (b >= a) b++
    const n = nomeDi(MM[a], 'fontana', rr); if (udito(MM[b], 'fontana', n)) capito(MM[a], 'fontana', n); if (i === 40) prima = consenso() }
  const dopo = consenso(), bene = dopo >= 0.9 && prima < 0.9; if (!bene) ok = false
  console.log(`L1 gioco dei nomi: stesso nome per la fontana ${prima.toFixed(2)} dopo 40 incontri, ${dopo.toFixed(2)} dopo 600 → ${bene ? 'passa' : 'NON passa'}`)
}
for (const [nome, f, verso, passa, tipo] of prove) {
  const ris: Record<string, number[]> = {}
  for (const m of ['pieno', 'stretta'] as Modo[]) { modoCervello(m); s0 = 1; ris[m] = Array.from({ length: N }, (_, i) => f(nuovo(i))) }
  const p = media(ris.pieno), s = media(ris.stretta), d = ris.pieno.map((x, i) => x - ris.stretta[i]), sig = Math.abs(media(d)) > ic(d)
  const bene = tipo === 'guardia' ? passa(p, s) : passa(p, s) && sig; if (!bene) ok = false
  console.log(`${nome} (${verso})\n  pieno ${fmt(ris.pieno)} · solo abitudine ${fmt(ris.stretta)} · differenza ${fmt(d)} → ${bene ? (tipo === 'guardia' ? 'tenuto (guardia)' : 'il cervello intero passa') : 'NON passa'}`)
}
modoCervello('pieno')
console.log(ok ? 'tutto bene' : 'QUALCOSA NON VA')
