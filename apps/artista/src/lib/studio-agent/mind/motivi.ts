// Il comando dei motivi: la camera dei pattern, il cristallo e l'universo non si sfogliano a caso. Chi lavora dice che
// motivo vuole, con le parole del mestiere, e si cerca l'indirizzo che lo fa davvero, misurato con la misura del mondo.
//
// LA CAMERA (le tracce di una camera a bolle, il caleidoscopio della loro sezione):
//  - la forma: TRACCE (la lastra: forcelle, spirali, sciami), CARTA da parati (uno dei 17 gruppi del piano), FREGIO (uno
//    dei 7 gruppi della fascia);
//  - il gruppo, scelto per quello che dice: sei specchi (p6m) l'ordine del cristallo e della neve, quattro specchi (p4m)
//    la griglia e l'architettura, quattro giri sfalsati (p4g) l'intreccio, i glissati (pg, pgg) il passo e il tessuto, i
//    rombi (cm, cmm) la piastrella, le sole rotazioni (p6, p4, p3) il vortice, la sola traslazione (p1, p2) la ripetizione
//    senza centro; nei fregi gli specchi (f2mm) la cornice, il glissato (f11g) l'onda, la traslazione (f1) la fila;
//  - l'inclinazione della sezione nello spaziotempo (dall'alto le spirali; di sbieco eliche, onde, cordoni), la finestra
//    (vicina o lontana), il tempo (la fetta: l'inizio dell'evento o tutto);
//  - l'universo: un luogo vero del cosmo di stateyour trovato dall'osservatorio, quando c'è, o uno della collezione.
// IL CRISTALLO (una pallina che corre in un reticolo): la famiglia di sguardo — orbite (linee chiuse ripetute: carte alla
// Lewis Day), sorgente (rosoni), canale in prospettiva (corridoi, punti di fuga), canale in parallelo (fregi, intrecci),
// lastra (tessuti), viaggio (anelli e fiori che derivano), onde (campiture) — e la densità e la simmetria, dalla collezione
// a nicchie che la città aggiorna ogni giorno (ogni nicchia tiene il suo indirizzo migliore).
import type { Features } from '../core/types'
import { leggiIndirizzo, scriviIndirizzo, votaCamera, centriCamera, COSMO } from '../hands/camera'
import { CARTE, FREGI, type Gruppo } from '../hands/camera/pattern'
import { collezione } from '../hands/tools3'
import { indirizziCosmici } from './sospese'

export type FormaCamera = 'tracce' | 'carta' | 'fregio'
export interface ComandoCamera { forma: FormaCamera; gruppo?: Gruppo; incl: number; vicino: number; tempo: number; cosmico: boolean }
export interface Motivo { indirizzo: string; voto: number; perche: string }

const c01 = (x: number) => Math.max(0, Math.min(1, x))
const lerp = (a: number, b: number, t: number) => a + (b - a) * c01(t)
const rng = (s: number) => { let a = s >>> 0 || 1; return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296) }

/** che cosa dice ogni gruppo (per il diario, e per sceglierlo) */
export const SENSO: Partial<Record<Gruppo, string>> = {
  p6m: 'sei specchi: l\'ordine del cristallo e della neve', p6: 'sei giri senza specchi: il vortice', p3m1: 'tre specchi: il triangolo, la tensione', p31m: 'tre specchi sfalsati: il triangolo che gira', p3: 'tre giri: la girandola',
  p4m: 'quattro specchi: la griglia, l\'architettura', p4g: 'quattro giri e specchi sfalsati: l\'intreccio', p4: 'quattro giri: la ruota',
  pmm: 'due specchi: il riquadro', pmg: 'specchio e glissato: il passo regolare', pgg: 'due glissati: il tessuto, il cammino', pg: 'il glissato: il passo che si alterna', pm: 'uno specchio: la simmetria del corpo',
  cmm: 'i rombi con gli specchi: la piastrella', cm: 'i rombi: lo spiga', p2: 'il mezzo giro: la ripetizione senza centro', p1: 'la sola traslazione: la ripetizione pura',
  f1: 'il fregio che trasla: la fila', f11g: 'il fregio glissato: l\'onda, le orme', f1m1: 'il fregio a specchio: la processione', f11m: 'il fregio specchiato sull\'asse: il nastro', f2: 'il fregio a mezzi giri: la catena', f2mg: 'il fregio a mezzi giri e specchi: il meandro', f2mm: 'il fregio a specchi: la cornice',
}

/** il gruppo, dalla mano (il suo gusto) e da quello che il soggetto chiede */
export function gruppoPer(forma: FormaCamera, g: Partial<Features>, seme: number): Gruppo | undefined {
  if (forma === 'tracce') return undefined
  const sim = g.simmetria ?? 0.4, dia = g.diagonali ?? 0.3, cur = g.curve ?? 0.4, com = g.complessita ?? 0.5, rip = g.ripetizione ?? 0.5
  const pesi: [Gruppo, number][] = forma === 'carta'
    ? [['p6m', sim * com * 2], ['p4m', sim * (1 - dia) * 1.6], ['p4g', dia * sim * 1.6], ['p3m1', sim * dia], ['p31m', sim * cur], ['p6', cur * (1 - sim) * 1.4], ['p4', cur * (1 - sim)], ['p3', cur * 0.6],
      ['pgg', dia * (1 - sim) * 1.4], ['pg', dia * (1 - sim)], ['pmg', rip * 0.8], ['pmm', (1 - dia) * 0.8], ['cmm', dia * sim], ['cm', dia * 0.7], ['pm', sim * 0.6], ['p2', (1 - sim) * 0.5], ['p1', (1 - sim) * (1 - com) * 0.6]]
    : [['f2mm', sim * 1.5], ['f1m1', sim], ['f11m', sim * (1 - dia)], ['f2mg', com * cur * 1.4], ['f11g', cur * 1.2], ['f2', dia], ['f1', (1 - sim) * 0.7]]
  // il seme sceglie tra i pesi (una volta), così due tavole della stessa mano non hanno sempre lo stesso gruppo
  const r = rng(seme), tot = pesi.reduce((a, [, w]) => a + Math.max(0.01, w), 0)
  let u = r() * tot
  for (const [k, w] of pesi) { u -= Math.max(0.01, w); if (u <= 0) return k }
  return pesi[0][0]
}

/** l'indirizzo della camera che fa il motivo comandato: dai luoghi buoni (collezione, osservatorio), con la forma, il
 *  gruppo, la sezione, la finestra e il tempo comandati; si tiene quello che la misura della camera dice migliore */
export function motivoCamera(cmd: ComandoCamera, seme: number, prove = 10): Motivo {
  const r = rng(seme)
  const col = Object.values(collezione().camera ?? {}).sort((a, b) => b.voto - a.voto)
  const cosmici = indirizziCosmici()
  // i luoghi: gli universi dei migliori della collezione (che hanno già una finestra dove succede qualcosa) e, se lo vuole,
  // i luoghi veri del cosmo di stateyour
  const basi: { numero: number; centro: [number, number]; lato: number; da: string }[] = []
  if (cmd.cosmico) for (const c of cosmici.slice(-8)) for (const ct of centriCamera(COSMO + c.n, 2, seme)) basi.push({ numero: COSMO + c.n, centro: ct, lato: 300, da: `un luogo del cosmo di stateyour (${c.perche})` })
  for (const p of col.slice(0, 16)) { const a = leggiIndirizzo(p.indirizzo); basi.push({ numero: a.numero, centro: a.finestra.centro, lato: a.finestra.lato, da: 'un universo della collezione' }) }
  if (!basi.length) for (let i = 0; i < 4; i++) { const n = 1 + Math.floor(r() * 9_999_999); for (const ct of centriCamera(n, 1, seme + i)) basi.push({ numero: n, centro: ct, lato: 300, da: 'un universo nuovo' }) }
  let meglio: Motivo | null = null
  for (let k = 0; k < prove && basi.length; k++) {
    const b = basi[Math.floor(r() * basi.length)]
    const lato = cmd.forma === 'tracce' ? lerp(520, 140, cmd.vicino) : lerp(340, 70, cmd.vicino)
    const incl = cmd.incl < 0.15 ? 0 : lerp(15, 78, cmd.incl)
    const gruppo: Gruppo = cmd.forma === 'tracce' ? 'una' : cmd.gruppo ?? (cmd.forma === 'carta' ? CARTE[Math.floor(r() * CARTE.length)] : FREGI[Math.floor(r() * FREGI.length)])
    const a = {
      numero: b.numero,
      finestra: { centro: [b.centro[0] + (r() - 0.5) * 40, b.centro[1] + (r() - 0.5) * 40] as [number, number], lato: lato * (0.9 + 0.2 * r()) },
      vista: { inclinazione: incl, rotazione: Math.round(r() * 360), scalaTempo: lerp(2, 9, cmd.incl) },
      fetta: [lerp(0.35, 1, cmd.tempo), cmd.tempo > 0.7 ? 1 : lerp(0.2, 0.9, cmd.tempo)] as [number, number],
      ripeti: { gruppo, angolo: cmd.forma === 'fregio' ? Math.round(r() * 4) * 90 : Math.round(r() * 360) },
    }
    const indirizzo = scriviIndirizzo(a)
    let v = 0; try { v = votaCamera(indirizzo) } catch { v = 0 }
    if (!meglio || v > meglio.voto) meglio = { indirizzo, voto: v, perche: `${cmd.forma === 'tracce' ? `le tracce ${incl ? `in una sezione inclinata di ${Math.round(incl)}°` : 'viste dall\'alto'}` : SENSO[gruppo] ?? gruppo}, da ${b.da}` }
  }
  // se nessuna prova regge (la misura a zero), il migliore della collezione così com'è
  if ((!meglio || meglio.voto <= 0) && col.length) return { indirizzo: col[0].indirizzo, voto: col[0].voto, perche: 'il migliore della collezione (il motivo comandato non reggeva)' }
  return meglio ?? { indirizzo: String(seme), voto: 0, perche: 'un indirizzo libero' }
}

export type FamigliaCristallo = 'orbite' | 'sorgente' | 'corridoio' | 'canale' | 'lastra' | 'viaggio' | 'onde'
export const SENSO_CRISTALLO: Record<FamigliaCristallo, string> = {
  orbite: 'linee chiuse ripetute dal reticolo: una carta alla Lewis Day', sorgente: 'le sorelle per simmetria da un sito speciale: un rosone',
  corridoio: 'il canale in prospettiva: le file che fuggono in un punto', canale: 'il canale in parallelo: fregi e intrecci regolari',
  lastra: 'una fetta spessa del cristallo: un tessuto', viaggio: 'la pallina nel magnete: anelli e fiori che derivano', onde: 'le onde del reticolo: campiture',
}
const famigliaDi = (f: string): FamigliaCristallo => f.startsWith('orbite') ? (f.includes('sorgente') ? 'sorgente' : 'orbite') : f.startsWith('canale') ? (f.includes('prospettiva') ? 'corridoio' : 'canale') : f.startsWith('lastra') ? 'lastra' : f.startsWith('viaggio') ? 'viaggio' : 'onde'

/** l'indirizzo del cristallo per la famiglia e il carattere comandati: dalla collezione a nicchie (famiglia | pieno | simmetria) */
export function motivoCristallo(fam: FamigliaCristallo, pieno: number, simmetria: number, seme: number): Motivo {
  const col = Object.values(collezione().cristallo ?? {})
  const banda = (x: number) => Math.max(0, Math.min(2, Math.floor(x * 3)))
  const voti = col.map(p => {
    const [f, d0, d1] = p.nicchia.split('|'), mia = famigliaDi(f ?? '')
    const dist = (mia === fam ? 0 : 3) + Math.abs(Number(d0) - banda(pieno)) + Math.abs(Number(d1) - banda(simmetria))
    return { p, mia, v: p.voto / (1 + dist) / Math.sqrt(1 + p.usi * 0.3) }
  }).sort((a, b) => b.v - a.v)
  if (!voti.length) return { indirizzo: String(1e6 + (seme % 9e7)), voto: 0, perche: 'la collezione è vuota: un indirizzo nuovo' }
  const r = rng(seme), x = voti[Math.min(voti.length - 1, Math.floor(r() * Math.min(3, voti.length)))]
  return { indirizzo: x.p.indirizzo, voto: x.p.voto, perche: `${SENSO_CRISTALLO[x.mia]}${x.mia !== fam ? ` (cercavo ${fam}: la collezione non ce l'ha ancora)` : ''}` }
}
