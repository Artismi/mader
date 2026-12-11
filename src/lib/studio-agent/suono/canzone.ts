/**
 * La canzone letta da un indirizzo, con strumenti veri (fatti da zero) e la sua forma. Niente generi e niente etichette:
 * l'indirizzo dà quattro assi continui e da quelli vengono tutte le scelte; jazz, rock, hip hop, punk e tutto quello che
 * sta in mezzo e oltre ci sono in potenza, senza che il codice li nomini.
 *
 * Gli assi (uniformi in [0,1], dalla serie dell'indirizzo):
 *  - ACUSTICO: corde pizzicate e pianoforte, piatti e spazzole  ↔  elettrico, distorto, bacchette;
 *  - IMPROVVISAZIONE: assoli, armonia che si muove molto, accordi estesi, swing, basso che cammina;
 *  - LOOP: un giro di poche battute che non cambia, il groove spostato, il piano elettrico  ↔  sezioni che si sviluppano;
 *  - ENERGIA: il tempo, la densità, il contrasto fra le sezioni.
 * Le leggi che legano gli assi ai geni sono un'ipotesi libera e dichiarata (come le scelte di un musicista si tengono
 * insieme), non una tabella di generi. Fonti per le singole pratiche [a memoria]: lo swing che cala col tempo (Friberg e
 * Sundström 2002, Music Perception 19:3); il chorus AABA a 32 battute (Forte 1995); strofa e ritornello (Covach 2005);
 * passaggi fra accordi nel rock (de Clercq e Temperley 2011); il loop e il tempo trascinato (Schloss 2004); la corda
 * pizzicata (Karplus e Strong 1983); il piano elettrico in FM (Chowning 1973).
 *
 * Tutto in Float32Array, campione per campione: gira anche in Node.
 */
import { serie } from './potenza'

export type Genoma = {
  bpm: number; swing: number; backbeat: number; ride: number; walking: number; estensioni: number; distorsione: number
  loop: number; contrasto: number; assoli: number; frase: number; ritmoArmonico: number; sincope: number
}
export type Assi = { acustico: number; improvvisazione: number; loop: number; energia: number }

/** leggere l'indirizzo: gli assi e i geni che ne vengono (con un poco di scarto ciascuno, dalla sua serie) */
export function leggiCanzone(indirizzo: string): { assi: Assi; genoma: Genoma } {
  const ra = serie(indirizzo, 'assi'), rs = serie(indirizzo, 'scarti'), z = () => (rs() - 0.5) * 0.2, c = (x: number) => Math.max(0, Math.min(1, x))
  const A: Assi = { acustico: ra(), improvvisazione: ra(), loop: ra(), energia: ra() }, { acustico: ac, improvvisazione: im, loop: lo, energia: en } = A
  const bpm = Math.round(70 + 130 * c(en + z()) - 25 * lo)
  // lo swing cresce con acustico e improvvisazione e cala col tempo (Friberg e Sundström 2002); nel loop è il tempo trascinato
  const swing = 1 + Math.max(0, 1.3 * c(ac * im + z()) * (1 - Math.max(0, bpm - 140) / 120) + 0.5 * lo * (1 - ac) * c(1 - en))
  const g: Genoma = {
    bpm, swing,
    ride: c(ac * im * 1.3 + z()), walking: c(ac * im * (1 - lo) * 1.5 + z()), backbeat: c(1 - 1.1 * ac * im + z()),
    estensioni: c(0.15 * ac + 0.7 * im + 0.3 * lo * im + z() - 0.15 * en * (1 - ac)), distorsione: c((1 - ac) * (0.3 + 0.9 * en) * (1 - 0.6 * lo) + z()),
    loop: c(lo + z()), contrasto: c((1 - lo) * (0.2 + 0.9 * en) * (1 - 0.5 * im) + z()), assoli: c(im * (1 - lo) + z()),
    frase: [8, 16, 32][Math.min(2, Math.floor(c(0.3 + 0.6 * im - 0.4 * en + z()) * 3))], ritmoArmonico: 0.25 + 1.75 * c(im * (1 - lo) * 0.9 + z()), sincope: c(0.2 + 0.5 * im + 0.5 * lo - 0.3 * en * (1 - ac) + z()),
  }
  return { assi: A, genoma: g }
}

// ── struttura e armonia ─────────────────────────────────────────────────────────────────────────────────────────────
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
const rngDa = (seed: number) => { let s = seed || 1; return () => { s = Math.imul(s ^ (s >>> 15), 2246822519) ^ Math.imul(s ^ (s >>> 13), 3266489917); s ^= s >>> 16; return (s >>> 0) / 4294967296 } }
const pesca = <T,>(r: () => number, xs: [T, number][]) => { let s = xs.reduce((a, x) => a + x[1], 0) * r(); for (const [x, w] of xs) { s -= w; if (s <= 0) return x } return xs[xs.length - 1][0] }
// gradi: I ii iii IV V vi vii° ♭VII; passaggi per quinte discendenti (funzionali) e passaggi del rock; pesi tondi, liberi
const GRADI = [{ s: 0, m: false }, { s: 2, m: true }, { s: 4, m: true }, { s: 5, m: false }, { s: 7, m: false }, { s: 9, m: true }, { s: 11, m: true }, { s: 10, m: false }]
const FUNZIONALE: [number, number][][] = [[[1, 2], [5, 2], [3, 1]], [[4, 4], [6, 1]], [[5, 3], [1, 1]], [[6, 1], [4, 2], [1, 2]], [[0, 5], [5, 1]], [[1, 4], [3, 1]], [[2, 3], [0, 1]], [[0, 2], [3, 1]]]
const ROCK: [number, number][][] = [[[3, 3], [4, 2], [7, 2], [5, 1]], [[4, 1], [3, 1]], [[3, 1], [5, 1]], [[0, 3], [4, 2], [7, 1]], [[0, 3], [3, 1], [5, 1]], [[3, 2], [4, 1], [0, 1]], [[0, 1]], [[3, 2], [0, 2]]]
export type Accordo = { grado: number; note: number[]; battute: number }
export type Sezione = { nome: string; ruolo: 'I' | 'A' | 'B' | 'C' | 'S' | 'O'; battute: number; accordi: Accordo[]; energia: number }

function accordoDi(g: Genoma, k: number, battute: number, r: () => number): Accordo {
  const G = GRADI[k], e = g.estensioni, terza = G.m ? 3 : 4, settima = k === 4 || k === 7 ? 10 : G.m ? 10 : 11
  let note: number[]
  if (e < 0.17) note = [0, 7, 12]
  else if (e < 0.4) note = [0, terza, 7]
  else if (e < 0.7) note = [0, terza, 7, settima]
  else note = [terza, settima, 14, k === 4 && r() < 0.5 ? 21 : 7 + 12] // senza fondamentale: la tiene il basso
  if (k === 6 && e >= 0.17) note = note.map(x => x % 12 === 7 ? x - 1 : x)
  return { grado: G.s, note, battute }
}
function progressione(g: Genoma, battute: number, r: () => number, parte = 0): Accordo[] {
  const n = Math.max(1, Math.round(battute * g.ritmoArmonico)), out: Accordo[] = []; let k = parte
  for (let i = 0; i < n; i++) { out.push(accordoDi(g, k, battute / n, r)); const m = new Map<number, number>()
    for (const [x, w] of FUNZIONALE[k]) m.set(x, (m.get(x) ?? 0) + w * g.estensioni); for (const [x, w] of ROCK[k]) m.set(x, (m.get(x) ?? 0) + w * (1 - g.estensioni)); k = pesca(r, [...m.entries()]) }
  return out
}
export function struttura(g: Genoma, secondi: number, seme: number): Sezione[] {
  const r = rngDa(seme), totali = secondi * g.bpm / 240, frase = g.frase, sez: Sezione[] = []
  const en = (ru: Sezione['ruolo']) => ({ I: 0.4, A: 0.6 - 0.2 * g.contrasto, B: 0.6 + 0.4 * g.contrasto, C: 0.5, S: 0.8, O: 0.45 })[ru]
  const metti = (nome: string, ruolo: Sezione['ruolo'], battute: number, accordi: Accordo[]) => sez.push({ nome, ruolo, battute, accordi, energia: en(ruolo) })
  const giro = g.loop > 0.6 ? progressione({ ...g, ritmoArmonico: Math.max(0.5, Math.min(1, g.ritmoArmonico)) }, 2 + 2 * Math.floor(r() * 2), r) : null
  const di = (b: number, p: number) => giro ? Array.from({ length: Math.max(1, Math.round(b / giro.reduce((s, a) => s + a.battute, 0))) }, () => giro).flat() : progressione(g, b, r, p)
  if (g.assoli >= 0.35 && !giro) { const q = Math.max(2, frase / 4), A = progressione(g, q, r, 0), B = progressione(g, q, r, 3), chorus: [Accordo[], 'A' | 'B'][] = [[A, 'A'], [A, 'A'], [B, 'B'], [A, 'A']]
    const giri = Math.max(2, Math.round(totali / frase)), assoli = giri >= 3 ? giri - 2 : giri - 1 // con due giri soli: tema e assolo
    for (const [p, ru] of chorus) metti('tema', ru, q, p); for (let k = 0; k < assoli; k++) for (const [p] of chorus) metti('assolo', 'S', q, p); if (giri >= 3) for (const [p, ru] of chorus) metti('tema', ru, q, p) }
  else { const bB = g.contrasto > 0.3 ? frase : frase / 2, A = di(frase, 0), B = di(bB, 3), C = di(frase / 2, 5)
    metti('intro', 'I', Math.max(2, frase / 4), di(Math.max(2, frase / 4), 0)); let usate = frase / 4, giri = 0
    while (usate + frase + bB <= totali || giri < 1) { metti('strofa', 'A', frase, A); metti(giro ? 'hook' : 'ritornello', 'B', bB, B); usate += frase + bB; giri++
      if (giri === 1 && g.assoli > 0.15 && usate + frase / 2 <= totali) { metti('assolo', 'S', frase / 2, A); usate += frase / 2 }
      if (giri === 2 && g.contrasto > 0.5 && usate + frase / 2 <= totali) { metti('ponte', 'C', frase / 2, C); usate += frase / 2 } }
    metti('fine', 'O', 2, B) }
  return sez
}

// ── gli strumenti ───────────────────────────────────────────────────────────────────────────────────────────────────
export type Bus = { L: Float32Array; R: Float32Array; sr: number }
const bus = (n: number, sr: number): Bus => ({ L: new Float32Array(n), R: new Float32Array(n), sr })
const mix = (B: Bus, i: number, v: number, pan: number) => { if (i < 0 || i >= B.L.length) return; B.L[i] += v * (1 - pan) * 0.5; B.R[i] += v * (1 + pan) * 0.5 }
const nz = (r: () => number) => r() * 2 - 1
function cassa(B: Bus, t: number, vel: number) { const n = Math.round(0.35 * B.sr), i0 = Math.round(t * B.sr); let ph = 0
  for (let i = 0; i < n; i++) { const s = i / B.sr, f = 48 + 110 * Math.exp(-s / 0.035); ph += 2 * Math.PI * f / B.sr; mix(B, i0 + i, vel * Math.sin(ph) * Math.exp(-s / 0.22), 0) } }
function rullante(B: Bus, t: number, vel: number, spazzola: number, r: () => number) { const n = Math.round(0.3 * B.sr), i0 = Math.round(t * B.sr); let lp = 0, ph = 0
  for (let i = 0; i < n; i++) { const s = i / B.sr, x = nz(r); lp += 0.35 * (x - lp); ph += 2 * Math.PI * 185 / B.sr
    const tono = (1 - spazzola) * Math.sin(ph) * Math.exp(-s / 0.045), fr = (x - lp) * Math.exp(-s / (0.08 + spazzola * 0.14)) * (1 - spazzola * 0.55)
    mix(B, i0 + i, vel * 0.5 * (tono + fr), 0.1) } }
/** filtro a variabili di stato (Chamberlin 1985): passa-banda per piatti e formanti */
const svf = (fc: number, q: number, sr: number) => { const f = 2 * Math.sin(Math.PI * Math.min(fc, sr / 6) / sr); let lo = 0, bp = 0; return (x: number) => { const hi = x - lo - q * bp; bp += f * hi; lo += f * bp; return bp } }
/** charleston: rumore in una banda alta (7–12 kHz), non rumore grezzo */
function charleston(B: Bus, t: number, vel: number, aperto: boolean, r: () => number) { const n = Math.round((aperto ? 0.35 : 0.08) * B.sr), i0 = Math.round(t * B.sr), b1 = svf(8500, 0.9, B.sr), b2 = svf(11000, 1.1, B.sr)
  for (let i = 0; i < n; i++) { const x = nz(r), s = i / B.sr; mix(B, i0 + i, vel * 0.1 * (b1(x) + 0.6 * b2(x)) * Math.exp(-s / (aperto ? 0.14 : 0.025)), 0.4) } }
/** ride: il colpo della bacchetta e il fruscio del bronzo in tre bande larghe (niente sinusoidi pure, che suonano campana) */
function ride(B: Bus, t: number, vel: number, r: () => number) { const n = Math.round(1.2 * B.sr), i0 = Math.round(t * B.sr), b1 = svf(3400, 1.2, B.sr), b2 = svf(5600, 1.0, B.sr), b3 = svf(8200, 1.0, B.sr)
  for (let i = 0; i < n; i++) { const s = i / B.sr, x = nz(r), v = (0.5 * b1(x) + 0.7 * b2(x) + 0.5 * b3(x)) * (0.25 * Math.exp(-s / 0.55) + Math.exp(-s / 0.012))
    mix(B, i0 + i, vel * 0.07 * v, -0.35) } }
/** corda pizzicata (Karplus e Strong 1983), con l'eccitazione tanto più morbida quanto la corda è scura */
function corda(B: Bus, t: number, f: number, dur: number, vel: number, pan: number, scuro: number, r: () => number) {
  const N = Math.max(2, Math.round(B.sr / f)), buf = new Float32Array(N), n = Math.round((dur + 0.1) * B.sr), i0 = Math.round(t * B.sr); let lp = 0
  for (let k = 0; k < N; k++) { lp += (0.6 - 0.45 * scuro) * (nz(r) - lp); buf[k] = lp } let p = 0, m = 0; for (const x of buf) m += x / N; for (let k = 0; k < N; k++) buf[k] -= m
  for (let i = 0; i < n; i++) { const a = buf[p], b = buf[(p + 1) % N]; buf[p] = (a * (1 - scuro) + b * scuro) * 0.997; p = (p + 1) % N
    const s = i / B.sr; mix(B, i0 + i, vel * 1.6 * a * (s > dur ? Math.exp(-(s - dur) / 0.025) : 1), pan) } }
/** pianoforte: parziali quasi armoniche che calano come 1/h^1.5, gli acuti si spengono prima; più forte = più brillante */
function piano(B: Bus, t: number, f: number, dur: number, vel: number, pan: number) { const n = Math.round((dur + 0.3) * B.sr), i0 = Math.round(t * B.sr), H = Math.max(1, Math.min(6, Math.floor(5000 / f)))
  for (let i = 0; i < n; i++) { const s = i / B.sr; let v = 0; for (let h = 1; h <= H; h++) v += Math.sin(2 * Math.PI * f * h * (1 + 0.0001 * h * h) * s) / Math.pow(h, 1.5 + (1 - vel)) * Math.exp(-s * h * 0.8)
    mix(B, i0 + i, vel * 0.3 * v * Math.min(1, s / 0.003) * Math.exp(-s / 1.2) * (s > dur ? Math.exp(-(s - dur) / 0.08) : 1), pan) } }
function elettrico(B: Bus, t: number, f: number, dur: number, vel: number, pan: number) { const n = Math.round((dur + 0.3) * B.sr), i0 = Math.round(t * B.sr)
  for (let i = 0; i < n; i++) { const s = i / B.sr, I = 0.9 * vel * Math.exp(-s / 0.2); mix(B, i0 + i, vel * 0.35 * Math.sin(2 * Math.PI * f * s + I * Math.sin(2 * Math.PI * f * s)) * Math.min(1, s / 0.003) * Math.exp(-s / 1.8) * (s > dur ? Math.exp(-(s - dur) / 0.1) : 1), pan) } }
/** il cuore del sassofono: `rit(s)` è la lunghezza del tubo in campioni all'istante s, `soffio(s)` la pressione */
export function tubo(sr: number, n: number, rit: (s: number) => number, soffio: (s: number) => number, r: () => number, out: (i: number, v: number) => void) {
  const pos = 0.4, M = Math.ceil(sr / 30) + 8, d0 = new Float32Array(M), d1 = new Float32Array(M); let w = 0, lz = 0, dc = 0, dcx = 0, lp = 0 // pos: dove sta l'ancia sul cono; 0,4 tiene la nota sul registro fondamentale (scansione: 1 salto d'ottava su 76 note fra 110 e 880 Hz; a 0,2 erano 24)
  const leggi = (d: Float32Array, x0: number) => { const x = w - x0, a = Math.floor(x), fr = x - a, i1 = ((a % M) + M) % M; return d[i1] * (1 - fr) + d[(i1 + 1) % M] * fr }
  for (let i = 0; i < n; i++) { const s = i / sr, R = rit(s), pr = soffio(s) * (1 + 0.12 * nz(r))
    const o0 = leggi(d0, (1 - pos) * R), o1 = leggi(d1, pos * R), tmp = -0.95 * 0.5 * (o0 + lz); lz = o0
    const uscita = tmp - o1, diff = pr - uscita, rifl = Math.max(-1, Math.min(1, 0.7 + 0.3 * diff))
    d1[w % M] = tmp; d0[w % M] = pr - diff * rifl - tmp; w++
    dcx = uscita - dc + 0.995 * dcx; dc = uscita; lp += 0.35 * (dcx - lp); out(i, lp) }
}
/** sassofono a guida d'onda: l'ancia (una tabella di riflessione che dipende dalla differenza di pressione) su un tubo
 *  conico reso con due linee di ritardo (Smith 1986; Cook, STK «Saxofony», 1995) [a memoria]. Il fiato entra con il suo
 *  rumore e un vibrato che arriva tardi; la nota scivola su dal basso all'attacco, come fanno i sassofonisti.
 *  Soffio fra 0,62 e 0,87 (sotto circa 0,6 l'ancia non parla); il guadagno d'uscita (0,5) è un livello di mix, libero. */
export function fiato(B: Bus, t: number, f: number, dur: number, vel: number, pan: number, r: () => number) {
  const sr = B.sr, n = Math.round((dur + 0.12) * sr), i0 = Math.round(t * sr)
  tubo(sr, n, s => sr / (f * Math.pow(2, -0.6 / 12 * Math.exp(-s / 0.045))) - 0.5, // −0,5: i ritardi propri di questo anello, misurati (con −3 dello STK era crescente del 1–2,5 %)
    s => (0.62 + 0.25 * vel) * Math.min(1, s / 0.03) * (s > dur ? Math.exp(-(s - dur) / 0.02) : 1) * (1 + 0.035 * Math.sin(2 * Math.PI * 5.2 * s) * Math.min(1, Math.max(0, (s - 0.25) / 0.3))),
    r, (i, v) => mix(B, i0 + i, vel * 0.5 * v, pan))
}
function sub(B: Bus, t: number, f: number, dur: number, vel: number) { const n = Math.round((dur + 0.05) * B.sr), i0 = Math.round(t * B.sr)
  for (let i = 0; i < n; i++) { const s = i / B.sr, e = Math.min(1, s / 0.005) * (s > dur ? Math.exp(-(s - dur) / 0.02) : 1); mix(B, i0 + i, vel * 0.5 * e * (Math.sin(2 * Math.PI * f * s) + 0.2 * Math.sin(4 * Math.PI * f * s)), 0) } }
/** riverbero morbido (Freeverb, Jezar 2000, pubblico dominio): pettini smorzati in parallelo e due passa-tutto, mescolato
 *  piano; al posto delle quattro riflessioni vicine, che filtravano a pettine e suonavano metalliche */
function riverbero(B: Bus, quanto: number) { const k = B.sr / 44100
  for (const [c, ch] of [B.L, B.R].entries()) { const o = Float32Array.from(ch), wet = new Float32Array(ch.length)
    for (const d0 of [1116, 1188, 1277, 1356, 1422, 1491]) { const d = Math.round((d0 + c * 23) * k), buf = new Float32Array(d); let p = 0, f = 0
      for (let i = 0; i < ch.length; i++) { const y = buf[p]; f = y * 0.6 + f * 0.4; buf[p] = o[i] * 0.015 + f * 0.8; p = (p + 1) % d; wet[i] += y } }
    for (const d0 of [556, 441]) { const d = Math.round((d0 + c * 23) * k), buf = new Float32Array(d); let p = 0
      for (let i = 0; i < ch.length; i++) { const b = buf[p], x = wet[i]; buf[p] = x + b * 0.5; wet[i] = b - x; p = (p + 1) % d } }
    for (let i = 0; i < ch.length; i++) ch[i] = o[i] + wet[i] * quanto } }

// ── suonare ─────────────────────────────────────────────────────────────────────────────────────────────────────────
export type Brano = { L: Float32Array; R: Float32Array; sr: number; descrizione: string[]; sezioni: { nome: string; da: number; a: number }[]; colpi: { t: number; chi: string }[] }
export function suonaCanzone(indirizzo: string, secondi: number, sr = 44100): Brano {
  const { assi, genoma: g } = leggiCanzone(indirizzo), seme = hash(indirizzo), sez = struttura(g, secondi, seme), r = rngDa(seme ^ 0x5bd1)
  const beat = 60 / g.bpm, bar = beat * 4, tot = sez.reduce((s, x) => s + x.battute, 0) * bar, n = Math.ceil((tot + 1.5) * sr)
  const bat = bus(n, sr), arm = bus(n, sr), voce = bus(n, sr), colpi: Brano['colpi'] = [], sezioni: Brano['sezioni'] = []
  const tonica = 110 * Math.pow(2, Math.floor(serie(indirizzo, 'tonica')() * 12) / 12), fq = (semi: number, ott: number) => tonica * Math.pow(2, ott + semi / 12)
  const lv = g.swing / (1 + g.swing), quando = (t0: number, p: number) => t0 + beat * (Math.floor(p / 4) + [0, lv / 2, lv, (1 + lv) / 2][p % 4])
  const peso = (s: number) => s % 16 === 0 ? 1 : s % 8 === 0 ? 0.8 : s % 4 === 0 ? 0.6 : s % 2 === 0 ? 0.4 : 0.2
  const chitarra = g.distorsione > 0.3 && g.loop <= 0.6, spazz = g.ride > 0.6 && g.bpm < 150 ? 1 : 0
  const motivo = (() => { const h = hash(indirizzo + '|motivo'); return [0, 1, 2, 3, 4, 5].map(i => ((h >>> (i * 5)) % 5) - 2) })()
  let t = 0, nota = 7
  for (const S of sez) { const rs = rngDa(hash(S.nome + S.ruolo) ^ seme), E = S.energia, t0s = t
    const nk = Math.round(1 + 3 * E * (1 - 0.7 * g.ride)), cand = Array.from({ length: 15 }, (_, k) => k + 1).filter(k => k !== 4 && k !== 12)
    const kick = [0, ...cand.map(k => [k, (1 - g.sincope) * peso(k) + g.sincope * (1 - peso(k)) * 0.9 + 0.25 * rs()] as [number, number]).sort((a, b) => b[1] - a[1]).slice(0, nk - 1).map(x => x[0])].sort((a, b) => a - b)
    const fantasmi = cand.filter(k => k % 2 === 0 && rs() < g.sincope * 0.25), sedicesimi = g.loop > 0.6 && E > 0.5, drive = g.distorsione * Math.max(0, (g.bpm - 100) / 80)
    let ia = 0, ta = t
    for (let b = 0; b < S.battute; b++) { const tb = t + b * bar
      while (ia < S.accordi.length - 1 && ta + S.accordi[ia].battute * bar <= tb + 1e-6) { ta += S.accordi[ia].battute * bar; ia++ }
      const acc = S.accordi[ia], prox = S.accordi[ia + 1] ?? S.accordi[0], esce = S.ruolo === 'O' ? Math.max(0.15, 1 - b / S.battute) : 1, rad = acc.grado
      // batteria
      if (S.ruolo !== 'I' || b >= S.battute / 2) {
        for (const k of kick) { cassa(bat, quando(tb, k), (g.ride > 0.6 ? 0.3 : 0.9) * esce); colpi.push({ t: quando(tb, k), chi: 'cassa' }) }
        for (const k of [4, 12]) { rullante(bat, quando(tb, k), (0.2 + 0.7 * g.backbeat) * esce, spazz, rs); colpi.push({ t: quando(tb, k), chi: 'rullante' }) }
        for (const k of fantasmi) rullante(bat, quando(tb, k), 0.15 * esce, spazz, rs)
        if (g.ride > 0.5) { for (const k of [0, 4, 6, 8, 12, 14]) ride(bat, quando(tb, k), (k % 4 ? 0.55 : 0.85) * esce, rs); for (const k of [4, 12]) charleston(bat, quando(tb, k), 0.5 * esce, false, rs) }
        else for (let k = 0; k < 16; k += sedicesimi ? 1 : 2) charleston(bat, quando(tb, k), (k % 4 === 0 ? 0.8 : 0.5) * (0.5 + 0.5 * E) * esce, drive > 0.6 && k % 8 === 4, rs) }
      // basso
      if (g.walking >= 0.5) {
        for (let q = 0; q < 4; q++) { const semi = q === 0 ? rad : q === 3 ? prox.grado + (rs() < 0.5 ? 1 : -1) : rad + [acc.note[1] ?? 4, 7, acc.note[1] ?? 4, 5, 2][Math.floor(rs() * 5)] % 12
          corda(arm, quando(tb, q * 4), fq(((semi % 12) + 12) % 12, -2), beat * 0.95, 0.9 * esce, -0.15, 0.55, rs) } }
      else { const col = drive > 0.5 ? [0, 2, 4, 6, 8, 10, 12, 14] : kick
        col.forEach((k, j) => { const d = ((col[j + 1] ?? 16) - k) * beat / 4 * 0.9, f = fq(rad, -2)
          if (g.loop > 0.6) sub(arm, quando(tb, k), f, d, 0.85 * esce); else corda(arm, quando(tb, k), f, d, 0.7 * esce, 0, 0.7 - 0.35 * g.distorsione, rs) }) }
      // accordi
      const voci = acc.note.map(x => fq(rad + x, 0))
      const quando_ = g.ride > 0.5 ? [2, 6, 10, 14, 0, 8].filter(() => rs() < 0.3 + 0.2 * g.sincope).slice(0, 3) : chitarra ? (drive > 0.5 && E > 0.55 ? [0, 2, 4, 6, 8, 10, 12, 14] : E > 0.55 ? [0, 4, 8, 12] : [0, 8]) : g.loop > 0.6 ? [0] : [0, 8]
      const dc = g.ride > 0.5 ? beat * 0.55 : quando_.length > 1 ? bar / quando_.length * 0.92 : bar * Math.min(1, acc.battute) * 0.97
      for (const k of quando_) for (const [j, f] of voci.entries()) { const st = quando(tb, k) + j * (chitarra ? 0.007 : 0.001)
        if (chitarra) corda(arm, st, f, dc, 0.32 * esce, 0.35 - j * 0.15, 0.3, rs); else if (g.loop > 0.6 || (1 - assi.acustico) > 0.6) elettrico(arm, st, f, dc, 0.25 * esce, 0.25); else piano(arm, st, f, dc, 0.22 * esce, 0.25) }
      // la voce: il tema dal motivo dell'indirizzo; gli assoli a ottavi, note dell'accordo in battere e avvicinamento cromatico
      const suonaV = (tt: number, f: number, d: number, v: number) => { if (chitarra) corda(voce, tt, f, d, v, 0.05, 0.18, rs); else fiato(voce, tt, f, d, v, 0.05, rs) }
      // la scala dell'accordo: la scala della tonalità, con le note dell'accordo al posto di quelle a un semitono (niente urti)
      const pcAcc = acc.note.map(x => (rad + x) % 12), scalaAcc = [0, 2, 4, 5, 7, 9, 11].map(x => pcAcc.find(p => Math.abs(p - x) === 1 && !pcAcc.includes(x)) ?? x).sort((a, b) => a - b)
      const tono = (x: number) => scalaAcc[((x % 7) + 7) % 7] + 12 * Math.floor(x / 7)
      const aggancia = (semi: number) => { let m = semi, dm = 99; for (const p of pcAcc) for (const o of [-12, 0, 12]) { const c = Math.floor(semi / 12) * 12 + p + o, d = Math.abs(c - semi); if (d < dm) { dm = d; m = c } } return m }
      if ((S.ruolo === 'A' || S.ruolo === 'B') && !(g.loop > 0.6 && S.ruolo === 'A') && b % 2 === 0) { let tt = 0, x = (S.ruolo === 'B' ? 9 : 7)
        for (const [j, m] of motivo.entries()) { x += m; const d = beat * (j === motivo.length - 1 ? 2.5 : (g.sincope > 0.5 && j % 3 === 1) ? 0.5 + lv : 1)
          if (tt + d > bar * 2) break; const sm = tono(x), forte = Math.abs((tt / beat) - Math.round(tt / beat)) < 1e-6; suonaV(tb + tt, fq(forte ? aggancia(sm) : sm, 1), d * 0.95, 0.5 * esce); tt += d } }
      if (S.ruolo === 'S') { const toni = acc.note.map(x => rad + x)
        for (let k = 0; k < 16; k += 2) { if (rs() < 0.12) continue
          let semi: number
          nota += [-2, -1, -1, 1, 1, 2][Math.floor(rs() * 6)]; if (nota < 0) nota += 3; if (nota > 11) nota -= 3
          if (k === 14) semi = prox.grado + 12 + (rs() < 0.5 ? 1 : -1) // avvicinamento cromatico al prossimo accordo
          else if (k % 4 === 0) semi = aggancia(tono(nota))
          else semi = tono(nota)
          void toni; suonaV(quando(tb, k), fq(semi, 1), beat * 0.5, (k % 4 ? 0.4 : 0.48)) } }
    }
    t += S.battute * bar; sezioni.push({ nome: S.nome, da: t0s, a: t })
  }
  // distorsione su accordi e voce quando c'è, poi il cono; una stanza piccola sopra tutto
  if (g.distorsione > 0.3) { const k = 1 + 25 * g.distorsione; for (const B of [arm, voce]) for (const ch of [B.L, B.R]) { let lp = 0; const a = 1 - Math.exp(-2 * Math.PI * (8000 - 4500 * g.distorsione) / sr)
    for (let i = 0; i < ch.length; i++) { lp += a * (Math.tanh(ch[i] * k) / Math.tanh(k) * 0.5 - lp); ch[i] = lp } } }
  const L = new Float32Array(n), R = new Float32Array(n); let mx = 1e-9
  for (let i = 0; i < n; i++) { L[i] = bat.L[i] * 0.7 + arm.L[i] * 0.8 + voce.L[i]; R[i] = bat.R[i] * 0.7 + arm.R[i] * 0.8 + voce.R[i] }
  riverbero({ L, R, sr }, 0.12 + 0.18 * assi.acustico)
  for (let i = 0; i < n; i++) mx = Math.max(mx, Math.abs(L[i]), Math.abs(R[i]))
  // solo un limitatore morbido sopra 0,8 del picco (prima: tanh su tutto, che sporcava e induriva)
  const lim = (x: number) => { const a = Math.abs(x); return a <= 0.8 ? x : Math.sign(x) * (0.8 + 0.2 * Math.tanh((a - 0.8) / 0.2)) }
  for (let i = 0; i < n; i++) { L[i] = lim(L[i] / mx) * 0.89; R[i] = lim(R[i] / mx) * 0.89 }
  const f2 = (x: number) => x.toFixed(2)
  const descrizione = [`«${indirizzo}»: acustico ${f2(assi.acustico)}, improvvisazione ${f2(assi.improvvisazione)}, loop ${f2(assi.loop)}, energia ${f2(assi.energia)}`,
    `${g.bpm} bpm, swing ${f2(g.swing)}, ${g.ride > 0.5 ? 'ride' : 'charleston'}${spazz ? ' e spazzole' : ''}, ${g.walking >= 0.5 ? 'basso che cammina' : g.loop > 0.6 ? 'sub' : 'basso sulla cassa'}, ${chitarra ? 'chitarra' : g.loop > 0.6 ? 'piano elettrico' : 'pianoforte'}, distorsione ${f2(g.distorsione)}`,
    sezioni.map(s => s.nome).filter((x, i, a) => x !== a[i - 1]).join(' – ')]
  return { L, R, sr, descrizione, sezioni, colpi }
}
