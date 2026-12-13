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
  const ra = serie(indirizzo, 'assi'), rs = serie(indirizzo, 'scarti')
  const A: Assi = { acustico: ra(), improvvisazione: ra(), loop: ra(), energia: ra() }
  return { assi: A, genoma: genomaDa(A, rs) }
}
/** i geni che vengono dagli assi (con un poco di scarto ciascuno, dalla serie `rs`) */
export function genomaDa(A: Assi, rs: () => number): Genoma {
  const z = () => (rs() - 0.5) * 0.2, c = (x: number) => Math.max(0, Math.min(1, x)), { acustico: ac, improvvisazione: im, loop: lo, energia: en } = A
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
  return g
}

// ── struttura e armonia ─────────────────────────────────────────────────────────────────────────────────────────────
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
const rngDa = (seed: number) => { let s = seed || 1; return () => { s = Math.imul(s ^ (s >>> 15), 2246822519) ^ Math.imul(s ^ (s >>> 13), 3266489917); s ^= s >>> 16; return (s >>> 0) / 4294967296 } }
const pesca = <T,>(r: () => number, xs: [T, number][]) => { let s = xs.reduce((a, x) => a + x[1], 0) * r(); for (const [x, w] of xs) { s -= w; if (s <= 0) return x } return xs[xs.length - 1][0] }
const IONIO = [0, 2, 4, 5, 7, 9, 11]
/** il modo: la scala maggiore fatta partire dal suo grado `m` (0 ionio, 1 dorico, 2 frigio, 3 lidio, 4 misolidio, 5 eolio) */
export const modo = (m: number) => IONIO.map(x => (IONIO[(IONIO.indexOf(IONIO[m]) + IONIO.indexOf(x)) % 7] - IONIO[m] + 12) % 12)
export type Accordo = { grado: number; pc: number[]; battute: number }   // grado: semitoni dalla tonica; pc: note come semitoni dalla tonica
export type Sezione = { nome: string; ruolo: 'I' | 'A' | 'B' | 'C' | 'S' | 'O'; battute: number; accordi: Accordo[]; energia: number }
/** l'accordo sul grado d del modo: terze impilate dentro la scala; quante, lo dicono le estensioni */
export function accordoDi(g: Genoma, sc: number[], d: number, battute: number): Accordo {
  const e = g.estensioni, quante = e < 0.17 ? 0 : e < 0.4 ? 3 : e < 0.7 ? 4 : 5
  const pc = quante === 0 ? [sc[d], sc[(d + 4) % 7]] : Array.from({ length: quante }, (_, k) => sc[(d + 2 * k) % 7])
  return { grado: sc[d], pc, battute }
}
// passaggi fra gradi (in gradi della scala): per quinte discendenti (+3), per terze (+5), di passo (±1), plagali (+4)
const FUNZIONALE: [number, number][] = [[3, 5], [5, 1.5], [1, 1], [6, 0.5]], ROCK: [number, number][] = [[3, 2.5], [4, 3], [6, 2], [1, 1]]
export function progressione(g: Genoma, sc: number[], battute: number, r: () => number, parte = 0): Accordo[] {
  const n = Math.max(1, Math.round(battute * g.ritmoArmonico)), out: Accordo[] = []; let d = parte
  for (let i = 0; i < n; i++) { out.push(accordoDi(g, sc, d, battute / n)); const m = new Map<number, number>()
    for (const [x, w] of FUNZIONALE) m.set(x, (m.get(x) ?? 0) + w * g.estensioni); for (const [x, w] of ROCK) m.set(x, (m.get(x) ?? 0) + w * (1 - g.estensioni))
    d = (d + pesca(r, [...m.entries()])) % 7 }
  return out
}
export function struttura(g: Genoma, secondi: number, seme: number, sc = IONIO): Sezione[] {
  const r = rngDa(seme), totali = secondi * g.bpm / 240, frase = g.frase, sez: Sezione[] = []
  const en = (ru: Sezione['ruolo']) => ({ I: 0.4, A: 0.6 - 0.2 * g.contrasto, B: 0.6 + 0.4 * g.contrasto, C: 0.5, S: 0.8, O: 0.45 })[ru]
  const metti = (nome: string, ruolo: Sezione['ruolo'], battute: number, accordi: Accordo[]) => sez.push({ nome, ruolo, battute, accordi, energia: en(ruolo) })
  const giro = g.loop > 0.6 ? progressione({ ...g, ritmoArmonico: Math.max(0.5, Math.min(1, g.ritmoArmonico)) }, sc, 2 + 2 * Math.floor(r() * 2), r) : null
  const di = (b: number, p: number) => giro ? Array.from({ length: Math.max(1, Math.round(b / giro.reduce((s, a) => s + a.battute, 0))) }, () => giro).flat() : progressione(g, sc, b, r, p)
  if (g.assoli >= 0.35 && !giro) { const q = Math.max(2, frase / 4), A = progressione(g, sc, q, r, 0), B = progressione(g, sc, q, r, 3), chorus: [Accordo[], 'A' | 'B'][] = [[A, 'A'], [A, 'A'], [B, 'B'], [A, 'A']]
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
export const bus = (n: number, sr: number): Bus => ({ L: new Float32Array(n), R: new Float32Array(n), sr })
export const mix = (B: Bus, i: number, v: number, pan: number) => { if (i < 0 || i >= B.L.length) return; B.L[i] += v * (1 - pan) * 0.5; B.R[i] += v * (1 + pan) * 0.5 }
const nz = (r: () => number) => r() * 2 - 1
export const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12)
/** filtro a variabili di stato (Chamberlin 1985): restituisce [passa-basso, passa-banda, passa-alto] */
export const svf = (fc: number, q: number, sr: number) => { const f = 2 * Math.sin(Math.PI * Math.min(fc, sr / 6) / sr); let lo = 0, bp = 0; return (x: number) => { const hi = x - lo - q * bp; bp += f * hi; lo += f * bp; return [lo, bp, hi] as const } }

/** cassa: il battente (un clic breve) e la pelle (un modo che cala di tono mentre si spegne) */
export function cassa(B: Bus, t: number, vel: number, morbida: number, r: () => number) { const n = Math.round(0.45 * B.sr), i0 = Math.round(t * B.sr), hp = svf(3000, 1, B.sr); let ph = 0
  const f0 = 52 + 10 * morbida, caduta = 60 * (1 - 0.6 * morbida), dec = 0.18 + 0.15 * morbida
  for (let i = 0; i < n; i++) { const s = i / B.sr, f = f0 + caduta * Math.exp(-s / 0.03); ph += 2 * Math.PI * f / B.sr
    const corpo = Math.sin(ph) * Math.exp(-s / dec), clic = hp(nz(r))[2] * Math.exp(-s / 0.003) * 0.5 * (1 - morbida)
    mix(B, i0 + i, vel * 0.9 * (corpo + clic), 0) } }
/** rullante: la pelle battente con i suoi modi (membrana circolare: i rapporti degli zeri di Bessel 1, 1,59, 2,14, 2,30,
 *  2,65, 2,92; Rossing 2000 [a memoria]), che all'attacco è un po' più tesa e cala subito di tono; la cordiera che sfrigola
 *  finché la pelle di sotto si muove (rumore in banda 2–9 kHz che segue l'energia della pelle, non un inviluppo suo); il
 *  colpo della bacchetta. Più forte = bacchetta più breve sulla pelle = più modi alti e più cordiera. Con le spazzole: niente
 *  colpo netto, i fili che arrivano sparsi (un attacco lento e granuloso) e poca pelle. */
const PELLE = [[1, 1, 0.16], [1.59, 0.7, 0.09], [2.14, 0.5, 0.07], [2.30, 0.45, 0.06], [2.65, 0.35, 0.05], [2.92, 0.3, 0.045], [3.16, 0.22, 0.04], [3.50, 0.18, 0.035]]
export function rullante(B: Bus, t: number, vel: number, spazzola: number, r: () => number) {
  const sr = B.sr, n = Math.round(0.42 * sr), i0 = Math.round(t * sr), f0 = 186 * (1 + 0.015 * (r() - 0.5)), tc = 0.0012 - 0.0006 * vel
  const b1 = svf(2300, 0.9, sr), b2 = svf(4800, 1.1, sr), hp = svf(1200, 1, sr), lpF = svf(7000, 0.7, sr), ph = new Float64Array(PELLE.length), amp = PELLE.map(([k, a]) => { const x = f0 * k * tc; return a * Math.abs(Math.cos(Math.PI * x) / (1 - 4 * x * x + 1e-9)) })
  let ener = 0
  for (let i = 0; i < n; i++) { const s = i / sr, tir = 1 + 0.12 * Math.exp(-s / 0.012); let pelle = 0
    for (let k = 0; k < PELLE.length; k++) { ph[k] += 2 * Math.PI * f0 * PELLE[k][0] * tir / sr; pelle += amp[k] * Math.sin(ph[k]) * Math.exp(-s / PELLE[k][2]) }
    ener = Math.max(Math.abs(pelle), ener * 0.9985)
    const x = nz(r), grana = spazzola ? (r() < 0.25 + 0.5 * Math.min(1, s / 0.02) ? 1 : 0.2) : 1
    const fili = lpF(0.9 * b1(x)[1] + 0.7 * b2(x)[1])[0] * grana * (spazzola ? Math.min(1, s / 0.012) * Math.exp(-s / 0.12) * 0.9 : ener * (0.6 + 0.6 * vel))
    const colpo = spazzola ? 0 : hp(x)[2] * Math.exp(-s / 0.0015) * vel * 0.4
    mix(B, i0 + i, vel * 0.17 * ((1 - 0.85 * spazzola) * 1.6 * pelle * Math.min(1, s / 0.0008) + 1.1 * fili + colpo), 0.1) } }
/** la spazzola che striscia sulla pelle per tutto un battito: il fruscio sale e scende e cambia colore mentre la spazzola
 *  gira (il centro del filtro si sposta), ed è fatto di tanti fili che toccano a caso (granuloso, non un soffio liscio) */
export function strisciata(B: Bus, t: number, dur: number, vel: number, r: () => number) { const sr = B.sr, n = Math.round(dur * sr), i0 = Math.round(t * sr); let lo = 0
  const fA = svf(2400, 1.2, sr), fB = svf(4600, 1.3, sr), lpS = svf(5500, 0.7, sr), lpS2 = svf(5500, 0.7, sr)
  for (let i = 0; i < n; i++) { const u = i / n, x = nz(r) * (r() < 0.35 ? 1 : 0.25); lo += 0.3 * (x - lo); const m = 0.5 + 0.5 * Math.sin(Math.PI * 2 * u)
    mix(B, i0 + i, vel * 0.14 * lpS2(lpS((1 - m) * fA(x)[1] + m * fB(x)[1] + 0.15 * lo)[0])[0] * Math.sin(Math.PI * u) ** 0.7, 0.15) } }

/** i piatti: un piatto è un disco di bronzo con centinaia di modi inarmonici, fitti sopra qualche kHz, che si scambiano
 *  energia (per questo suonano come un fruscio intonato e non come un accordo). Qui: un banco di modi fissi PER PIATTO (lo
 *  stesso piatto ogni colpo, come in una batteria vera), con smorzamento che cresce con la frequenza, più un rumore che ha
 *  lo stesso inviluppo (lo scambio fra i modi); la bacchetta: un tic breve. I campioni di ogni piatto si calcolano una
 *  volta sola e poi si suonano con la forza del colpo (più forte = più acuti). */
type Piatto = { rumore: [number, number]; durata: number; campo: [number, number] }
const PIATTI: Record<string, Piatto> = {
  chiuso: { rumore: [6000, 0.03], durata: 0.09, campo: [2600, 12500] },
  aperto: { rumore: [6000, 0.35], durata: 0.6, campo: [2600, 12500] },
  ride: { rumore: [3600, 1.6], durata: 2.6, campo: [380, 11000] } }
const campioni = new Map<string, Float32Array[]>()
function piatto(nome: string, sr: number): Float32Array[] {
  const k = nome + sr; const c = campioni.get(k); if (c) return c
  const P = PIATTI[nome], r = rngDa(hash(nome)), out: Float32Array[] = []
  const M = nome === 'ride' ? 90 : 60
  const modi = Array.from({ length: M }, () => { const f = P.campo[0] * Math.pow(P.campo[1] / P.campo[0], Math.pow(r(), 1.15)); return [f, 0.4 + r(), P.rumore[1] * Math.pow(3000 / f, 0.5) * (0.6 + 0.8 * r())] as [number, number, number] })
  if (nome === 'ride') for (const f of [2210, 3170, 4420]) modi.push([f, 2.2, 1.1]) // la campana del ride: il «ping»
  for (const forte of [0, 1]) { const n = Math.round(P.durata * sr), x = new Float32Array(n), b1 = svf(P.rumore[0], 0.8, sr), b2 = svf(P.rumore[0] * 1.6, 0.9, sr), hp = svf(4000, 1, sr), lp = svf(nome === 'ride' ? 8000 : 13000, 0.7, sr)
    const osc = modi.map(([f, a, tau]) => { const w = 2 * Math.PI * f / sr, ph = r() * 2 * Math.PI; return { c: Math.cos(w), s: Math.sin(w), x: Math.cos(ph), y: Math.sin(ph), d: Math.pow(10, -3 / (tau * sr)), a: a * (forte ? 1 : 1 / (1 + (f / 5000) ** 2)) } })
    let pk = 1e-9
    for (let i = 0; i < n; i++) { const s = i / sr; let v = 0
      for (const o of osc) { const xx = o.x * o.c - o.y * o.s; o.y = (o.x * o.s + o.y * o.c) * o.d; o.x = xx * o.d; v += o.a * o.y }
      const z = nz(r), wash = (b1(z)[1] + 0.7 * b2(z)[1]) * Math.exp(-s / P.rumore[1]) * (forte ? 1.3 : 0.8)
      const tic = hp(z)[2] * Math.exp(-s / 0.0015) * (forte ? 1 : 0.4)
      x[i] = lp((0.05 * v + wash) * Math.min(1, s / 0.0004) + tic)[0]; pk = Math.max(pk, Math.abs(x[i])) }
    for (let i = 0; i < n; i++) x[i] /= pk
    out.push(x) }
  campioni.set(k, out); return out }
const suonaPiatto = (B: Bus, nome: string, t: number, vel: number, pan: number, g: number, taglio = Infinity) => { const [p, f] = piatto(nome, B.sr), i0 = Math.round(t * B.sr), v = Math.min(1, vel)
  for (let i = 0; i < p.length; i++) { const s = i / B.sr; mix(B, i0 + i, g * vel * (p[i] * (1 - v) + f[i] * v) * (s > taglio ? Math.exp(-(s - taglio) / 0.01) : 1), pan) } }
export function charleston(B: Bus, t: number, vel: number, aperto: boolean, r: () => number) { suonaPiatto(B, aperto ? 'aperto' : 'chiuso', t + 0.0005 * r(), vel, 0.4, 0.32) }
export function ride(B: Bus, t: number, vel: number, r: () => number) { suonaPiatto(B, 'ride', t + 0.0005 * r(), vel, -0.35, 0.047) }

/** corda pizzicata: Karplus–Strong con le estensioni di Jaffe e Smith (1983): la corda parte con la FORMA del pizzico
 *  (un triangolo con il vertice nel punto pizzicato, non rumore), ritardo frazionario per l'accordatura, smorzamento che
 *  dipende dalla frequenza; `brillante` è quanto poco la corda perde negli acuti, `tenuta` quanto dura (T60, s). */
export function corda(B: Bus, t: number, f: number, dur: number, vel: number, pan: number, o: { punto: number; brillante: number; tenuta: number; corpo?: number }, r: () => number, uscita?: (i: number, v: number) => void) {
  const sr = B.sr, b = 0.5 * (1 - o.brillante), P = sr / f - b, M = Math.ceil(P) + 4, buf = new Float32Array(M), n = Math.round((dur + 0.12) * sr), i0 = Math.round(t * sr) // il filtro di perdita ritarda di b campioni
  const N = Math.floor(P), a = o.punto
  for (let k = 0; k < N; k++) { const x = k / N; buf[k] = (x < a ? x / a : (1 - x) / (1 - a)) + 0.03 * nz(r) * (1 - o.brillante) }
  let m = 0; for (let k = 0; k < N; k++) m += buf[k] / N; for (let k = 0; k < N; k++) buf[k] -= m
  const g = Math.pow(10, -3 / (o.tenuta * f)) // perdita per giro: T60 = tenuta
  let w = N, prev = 0; const corpo = o.corpo ? svf(o.corpo, 0.6, sr) : null, fine = (s: number) => s > dur ? Math.exp(-(s - dur) / 0.02) : 1
  for (let i = 0; i < n; i++) { const x = w - P, j = Math.floor(x), fr = x - j, y = buf[((j % M) + M) % M] * (1 - fr) + buf[(((j + 1) % M) + M) % M] * fr
    const s = i / sr, v = g * ((1 - b) * y + b * prev) * (s > dur ? 0.9 : 1); prev = y; buf[w % M] = v; w++
    const out = y * fine(s) + (corpo ? 0.35 * corpo(y)[1] * fine(s) : 0); if (uscita) uscita(i0 + i, vel * out); else mix(B, i0 + i, vel * out, pan) } }

/** pianoforte, a parziali: inarmonicità f_n = n·f₀·√(1+Bn²)/√(1+B) (Fletcher, Blackham e Stratton 1962), con B che sale
 *  verso gli acuti; lo spettro del martelletto (colpo a 1/8 della corda: sin(nπ/8)/n, filtrato tanto meno quanto più forte
 *  si suona); due corde appena scordate per nota, che battono, e il doppio smorzamento (Weinreich 1977): una parte veloce e
 *  una lunga. Oscillatori ricorsivi, così costa poco. */
export function piano(B: Bus, t: number, midi: number, dur: number, vel: number, pan: number) {
  const sr = B.sr, f = hz(midi), Bi = 2e-4 * Math.pow(2, (midi - 60) / 12), fc = 600 + 3400 * vel, T = Math.min(12, 9 * Math.pow(110 / f, 0.6))
  const n = Math.round((Math.min(dur, T * 0.8) + 0.25) * sr), i0 = Math.round(t * sr), H = Math.max(1, Math.min(20, Math.floor(9000 / f)))
  type O = { c: number; s: number; x: number; y: number; d: number; a: number }
  const osc: O[] = []
  for (let h = 1; h <= H; h++) { const fh = f * h * Math.sqrt(1 + Bi * h * h) / Math.sqrt(1 + Bi), A = Math.abs(Math.sin(h * Math.PI / 8)) / h / (1 + (fh / fc) ** 2), Th = T / (1 + fh / 900)
    for (const [k, frac, tau] of [[0, 0.65, Th * 0.25], [1, 0.35, Th]] as [number, number, number][]) { const w = 2 * Math.PI * fh * (1 + (k ? 0.0004 : -0.0004)) / sr
      osc.push({ c: Math.cos(w), s: Math.sin(w), x: 1, y: 0, d: Math.pow(10, -3 / (tau * sr)), a: A * frac }) } }
  let tonfo = 0
  for (let i = 0; i < n; i++) { const s = i / sr, smorzo = s > dur ? Math.exp(-(s - dur) / 0.06) : 1; let v = 0
    for (const o of osc) { const x = o.x * o.c - o.y * o.s; o.y = o.x * o.s + o.y * o.c; o.x = x * o.d; o.y *= o.d; v += o.a * o.y }
    if (s < 0.012) tonfo = Math.sin(Math.PI * s / 0.012) * 0.05 * vel
    mix(B, i0 + i, vel * 0.5 * (v * Math.min(1, s / 0.0015) + tonfo * (i % 7 - 3) / 3) * smorzo, pan) } }

/** piano elettrico a lamelle. La lamella (il «tine») vibra quasi sinusoidale e lunga, con un modo alto che si spegne in
 *  pochi centesimi (il «tink» del martelletto); la barra di tono accoppiata, appena scordata, fa battere il suono piano piano.
 *  Il pickup non è lineare: il flusso cambia col quadrato della distanza dalla lamella, e la lamella non è centrata, quindi
 *  nascono armoniche pari e, quando si suona forte, il ringhio (Pfeifle e Bader 2016, sul Fender Rhodes [a memoria]).
 *  Il suono dura meno sugli acuti; il mobile taglia sopra i 5 kHz; il tremolo stereo è lento. */
export function elettrico(B: Bus, t: number, midi: number, dur: number, vel: number, pan: number) { const sr = B.sr, f = hz(midi), tau = 3.2 * Math.pow(220 / f, 0.55), n = Math.round((Math.min(dur, tau * 2) + 0.35) * sr), i0 = Math.round(t * sr)
  const off = 0.35 + 0.15 * (midi % 3) / 3, g = 0.5 + 1.3 * vel, lp = svf(4500, 0.8, sr), tink = 6.27 + 0.02 * (midi % 5), hp = svf(70, 0.7, sr), n0 = Math.tanh(g * off)
  for (let i = 0; i < n; i++) { const s = i / sr
    const x = Math.sin(2 * Math.PI * f * s) * Math.exp(-s / tau) * (0.85 + 0.15 * Math.cos(2 * Math.PI * 0.6 * s)) + 0.2 * vel * Math.sin(2 * Math.PI * f * tink * s) * Math.exp(-s / 0.015) + 0.06 * Math.sin(2 * Math.PI * f * 3.01 * s) * Math.exp(-s / (tau * 0.3))
    const y = (Math.tanh(g * (x * 0.5 + off)) - n0) / g, e = Math.min(1, s / 0.0015) * (s > dur ? Math.exp(-(s - dur) / 0.09) : 1), tr = 0.3 * Math.sin(2 * Math.PI * 4.2 * (t + s))
    mix(B, i0 + i, vel * 0.9 * hp(lp(y)[0])[2] * e, Math.max(-1, Math.min(1, pan + tr))) } }

/** un oggetto che risuona, battuto: barra (marimba, vibrafono), lamina (kalimba), vetro, campana, pelle accordata. Ogni
 *  modo `r` (rapporto con la fondamentale), `a` (peso), `tau` (secondi a −60 dB, già divisi per come cala negli acuti) è un
 *  oscillatore smorzato; il battente resta a contatto per un tempo tc (più duro o più forte = più breve) e quindi eccita
 *  poco i modi la cui frequenza ha un periodo più corto del contatto (lo spettro di un colpo a coseno rialzato). */
export type Modo = { r: number; a: number; tau: number }
export function modale(B: Bus, t: number, f: number, dur: number, vel: number, pan: number, M: Modo[], o: { tc: number; smorza?: number; tremolo?: number; clic?: number; tubo?: number; g?: number }, r: () => number) {
  const sr = B.sr, i0 = Math.round(t * sr), tc = o.tc * (1.35 - 0.7 * Math.min(1, vel)), taumax = Math.max(...M.map(m => m.tau))
  const n = Math.round(Math.min(6, o.smorza ? dur + o.smorza * 6 : taumax) * sr)
  const osc = M.filter(m => f * m.r < sr * 0.42).map(m => { const fk = f * m.r * (1 + 0.0008 * (r() - 0.5)), x = fk * tc, w = 2 * Math.PI * fk / sr
    return { c: Math.cos(w), s: Math.sin(w), x: 1, y: 0, d: Math.pow(10, -3 / (m.tau * sr)), a: m.a * Math.abs(Math.cos(Math.PI * x) / (1 - 4 * x * x + 1e-9)) } })
  const hp = svf(2500, 1, sr), tubo = o.tubo ? svf(f, 6, sr) : null
  for (let i = 0; i < n; i++) { const s = i / sr; let v = 0
    for (const q of osc) { const xx = q.x * q.c - q.y * q.s; q.y = (q.x * q.s + q.y * q.c) * q.d; q.x = xx * q.d; v += q.a * q.y }
    if (tubo) v += o.tubo! * 0.08 * tubo(v)[1]
    if (o.clic && s < 0.006) v += o.clic * vel * hp(nz(r))[2] * Math.exp(-s / 0.0012)
    const e = (o.smorza && s > dur ? Math.exp(-(s - dur) / o.smorza) : 1) * (o.tremolo ? 1 - o.tremolo * (0.5 + 0.5 * Math.sin(2 * Math.PI * 5.2 * (t + s))) : 1)
    mix(B, i0 + i, vel * (o.g ?? 1) * v * e, pan) } }

/** un fiato che non è il sassofono: flauto (tutte le armoniche, che cadono presto, e molta aria) o canna (clarinetto: le
 *  armoniche dispari prima, le pari deboli, perché il tubo è chiuso da un lato). Come il sassofono, un modello spettrale
 *  comandato dal fiato: forte = più armoniche; l'attacco gonfia in qualche centesimo; il vibrato arriva tardi. */
export function soffiato(B: Bus, t: number, f: number, dur: number, vel: number, pan: number, r: () => number, o: { pari: number; aria: number; buio: number; g?: number }) {
  const sr = B.sr, i0 = Math.round(t * sr), n = Math.round((dur + 0.12) * sr), H = Math.max(1, Math.min(24, Math.floor(9000 / f))), A = 0.03 + 0.05 * (1 - vel)
  const amp = Array.from({ length: H }, (_, k) => ((k + 1) % 2 ? 1 : o.pari) * Math.pow(k + 1, -(o.buio + 1.6 * (1 - vel))))
  const norma = Math.SQRT2 / Math.sqrt(amp.reduce((a, x) => a + x * x, 0)), bp = svf(Math.min(5000, 2200 + f), 0.8, sr), vr = 4.8 + r(), vf = r() * 6
  let ph = 0
  for (let i = 0; i < n; i++) { const s = i / sr, vib = 0.005 * Math.min(1, Math.max(0, (s - 0.22) / 0.35)) * Math.sin(2 * Math.PI * vr * s + vf)
    ph += 2 * Math.PI * f * (1 + vib) / sr; let v = 0; for (let k = 0; k < H; k++) v += amp[k] * Math.sin((k + 1) * ph)
    const e = (s < A ? Math.pow(s / A, 1.5) : 1) * (1 + 0.12 * Math.sin(Math.PI * Math.min(1, s / Math.max(0.05, dur)))) * (s > dur ? Math.exp(-(s - dur) / 0.05) : 1)
    const aria = o.aria * bp(nz(r))[1] * (0.3 + 0.7 * Math.exp(-s / 0.06)) * (0.7 + 0.3 * Math.sin(ph)) * (1.25 - vel)
    mix(B, i0 + i, vel * 0.3 * (o.g ?? 1) * e * (v * norma + aria), pan) } }

/** archi: tre arcate insieme (una piccola sezione), ognuna con la sua stonatura e il suo vibrato; la corda strofinata dà
 *  un dente di sega (le armoniche come 1/n), e la cassa le colora: la risonanza dell'aria (~280 Hz), quella del legno
 *  (~450 Hz) e la «collina del ponticello» (2–3 kHz). L'arco attacca lento e lascia un po' di fruscio. */
export function archi(B: Bus, t: number, f: number, dur: number, vel: number, pan: number, r: () => number, g = 1) {
  const sr = B.sr, i0 = Math.round(t * sr), n = Math.round((dur + 0.3) * sr), H = Math.max(1, Math.min(20, Math.floor(7000 / f))), A = 0.09 + 0.12 * (1 - vel)
  const gauss = (x: number, c: number, w: number) => Math.exp(-(((x - c) / w) ** 2)), corpo = (x: number) => (0.4 + 1.2 * gauss(x, 280, 90) + 1.3 * gauss(x, 460, 160) + 1.1 * gauss(x, 2600, 900)) / (1 + (x / (3000 + 3000 * vel)) ** 2)
  const voci = [0, 1, 2].map(k => ({ st: (k - 1) * 0.0035 + 0.001 * (r() - 0.5), vr: 4.6 + 1.2 * r(), vf: r() * 6, ph: r() * 6, amp: Array.from({ length: H }, (_, h) => corpo(f * (h + 1)) / (h + 1)) }))
  const norma = 1 / Math.sqrt(voci[0].amp.reduce((a, x) => a + x * x, 0) * 3), bp = svf(3000, 1, sr)
  for (let i = 0; i < n; i++) { const s = i / sr; let v = 0
    for (const q of voci) { q.ph += 2 * Math.PI * f * (1 + q.st + 0.004 * Math.min(1, s / 0.4) * Math.sin(2 * Math.PI * q.vr * s + q.vf)) / sr; for (let h = 0; h < H; h++) v += q.amp[h] * Math.sin((h + 1) * q.ph) }
    const e = (s < A ? Math.sin(Math.PI / 2 * s / A) : 1) * (s > dur ? Math.exp(-(s - dur) / 0.18) : 1)
    mix(B, i0 + i, vel * 0.32 * g * e * (v * norma + 0.05 * bp(nz(r))[1]), pan) } }

/** il sassofono. Prima era una guida d'onda con l'ancia (Saxofony dello STK): ogni nota ripartiva da zero con lo stesso
 *  attacco e lo stesso colore, e suonava come una pianola a fiato. Adesso è un modello spettrale (le armoniche e il
 *  residuo d'aria: Serra e Smith 1990, «Spectral Modeling Synthesis») [a memoria], comandato dal FIATO:
 *  - il timbro si apre col fiato: forte = più armoniche alte (la pendenza dello spettro cala), piano = scuro e soffiato;
 *  - un inviluppo di corpo fisso del tubo e della campana (tre zone di risonanza, ~650, ~1600 e ~2900 Hz), uguale per
 *    tutte le note: è questo che fa sentire uno strumento solo e non un oscillatore che cambia altezza;
 *  - l'aria: rumore filtrato attorno a 2–4 kHz, più forte nell'attacco e quando si suona piano, e una parte che pulsa col
 *    periodo della nota (l'ancia che sbatte);
 *  - l'attacco di lingua con un piccolo accento, la nota che arriva dal basso, il vibrato che arriva tardi (nell'altezza,
 *    5 Hz circa, ±18 centesimi) e le note lunghe che crescono e poi calano; un lieve tremolio di ogni armonica;
 *  - il LEGATO: se `opz.da` dice l'altezza della nota di prima, non c'è attacco: il fiato continua e l'altezza scivola.
 *  Livello d'uscita tarato sul modello di prima (stesso volume nel mix). */
export function fiato(B: Bus, t: number, f: number, dur: number, vel: number, pan: number, r: () => number, opz: { da?: number } = {}) {
  const sr = B.sr, rel = 0.05, n = Math.round((dur + rel * 5) * sr), i0 = Math.round(t * sr), legato = !!opz.da && opz.da > 0
  const H = Math.max(3, Math.min(28, Math.floor(9000 / f))), A = new Float32Array(H + 1), tr = new Float32Array(H + 1), trv = new Float32Array(H + 1)
  const vR = 4.7 + 0.8 * r(), vF = r() * 6.28, lento = dur > 0.45, da = legato ? Math.log2(opz.da! / f) * 12 : -0.35 - 0.3 * r()
  const corpo = (x: number) => { const l = Math.log2(x); return 0.18 + Math.exp(-(((l - Math.log2(650)) / 0.55) ** 2)) + 0.55 * Math.exp(-(((l - Math.log2(1600)) / 0.45) ** 2)) + 0.3 * Math.exp(-(((l - Math.log2(2900)) / 0.4) ** 2)) }
  const aria1 = svf(2600, 1.1, sr), aria2 = svf(3800, 1.6, sr), ariaLP = svf(4800, 0.75, sr) // il fiato non va oltre i 5 kHz: la campana li irradia appena
  let ph = 0, deriva = 0, norma = 1, dc = 0, dcx = 0
  for (let i = 0; i < n; i++) { const s = i / sr
    // il fiato: lingua (sale in 25 ms con un accento) o legato (continua), la messa di voce delle note lunghe, il rilascio
    const sale = legato ? 0.82 + 0.18 * Math.min(1, s / 0.03) : Math.min(1, s / 0.025) * (1 + 0.12 * Math.exp(-s / 0.07))
    const voce = lento ? 1 + 0.1 * Math.sin(Math.PI * Math.min(1, s / dur)) - 0.08 * Math.max(0, (s - dur * 0.7) / (dur * 0.3)) : 1
    const p = sale * voce * (s > dur ? Math.exp(-(s - dur) / rel) : 1)
    if (s > dur && p < 1e-4) break
    // l'altezza: arriva dal basso (o dalla nota di prima), il vibrato tardo, un poco di deriva
    if (i % 64 === 0) deriva = 0.98 * deriva + 0.02 * nz(r) * 4
    const vib = lento ? 0.18 * Math.min(1, Math.max(0, (s - 0.3) / 0.4)) * Math.sin(2 * Math.PI * vR * s + vF) : 0
    const st = da * Math.exp(-s / (legato ? 0.022 : 0.035)) + vib + deriva * 0.01, fi = f * Math.pow(2, st / 12)
    ph += 2 * Math.PI * fi / sr; if (ph > 2 * Math.PI) ph -= 2 * Math.PI
    // lo spettro, ogni 64 campioni: il corpo per la pendenza che il fiato apre, e il tremolio delle armoniche
    if (i % 64 === 0) { const b = Math.max(0, Math.min(1, vel * 1.15 * p)), pend = 1.75 - 1.05 * b; let somma = 0
      for (let h = 1; h <= H; h++) { trv[h] = 0.9 * trv[h] + 0.1 * nz(r); tr[h] = 1 + 0.06 * trv[h] * Math.sqrt(h)
        const fh = fi * h; A[h] = corpo(fh) * Math.pow(h, -pend) * (fh > 7000 ? Math.exp(-(fh - 7000) / 1500) : 1); somma += A[h] * A[h] }
      norma = Math.SQRT2 / Math.sqrt(somma) * (0.75 + 0.25 * b) } // il volume lo dà il fiato; la pendenza cambia il colore, non quanto è forte
    // le armoniche per ricorrenza (sin(hx) = 2cos(x)·sin((h−1)x) − sin((h−2)x)): costa poco
    const c2 = 2 * Math.cos(ph); let s1 = Math.sin(ph), s0 = 0, v = A[1] * tr[1] * s1
    for (let h = 2; h <= H; h++) { const sh = c2 * s1 - s0; s0 = s1; s1 = sh; v += A[h] * tr[h] * sh }
    // l'aria: un fiato continuo (più forte piano e nell'attacco) e un soffio che pulsa col periodo della nota
    const w = nz(r), soffio = (0.2 + 0.3 * (1 - vel)) * (1 + (legato ? 0 : 3 * Math.exp(-s / 0.03))), batte = 0.5 + 0.5 * Math.cos(ph)
    const a = ariaLP(soffio * aria1(w)[1] + 0.3 * aria2(w * batte)[1])[0]
    const y = (v * norma + a) * p * (1 + 0.03 * vib / 0.18)
    dcx = y - dc + 0.995 * dcx; dc = y
    mix(B, i0 + i, vel * 0.333 * dcx, pan) }
}
export function sub(B: Bus, t: number, f: number, dur: number, vel: number) { const n = Math.round((dur + 0.05) * B.sr), i0 = Math.round(t * B.sr)
  for (let i = 0; i < n; i++) { const s = i / B.sr, e = Math.min(1, s / 0.005) * (s > dur ? Math.exp(-(s - dur) / 0.03) : 1), x = Math.sin(2 * Math.PI * f * s); mix(B, i0 + i, vel * 0.55 * e * Math.tanh(1.6 * x), 0) } }
/** amplificatore da chitarra: guadagno, una curva asimmetrica (le valvole tagliano di più un lato: armoniche pari), poi il
 *  cono (un passa-alto a 90 Hz, una gobba a 1,8 kHz, un passa-basso a 4,5 kHz che toglie la sabbia) */
export function amplificatore(B: Bus, quanto: number) { const k = 1 + 30 * quanto
  for (const ch of [B.L, B.R]) { const hp = svf(90, 1, B.sr), pk = svf(1800, 1.2, B.sr), lp1 = svf(4500, 1.2, B.sr), lp2 = svf(4500, 1.2, B.sr)
    for (let i = 0; i < ch.length; i++) { const x = ch[i] * k, y = x > 0 ? Math.tanh(x) : Math.tanh(x * 0.7) / 0.7 * 0.9, h = hp(y / Math.tanh(k))[2], m = h + 0.4 * pk(h)[1]; ch[i] = lp2(lp1(m)[0])[0] * 0.6 } } }
/** riverbero morbido (Freeverb, Jezar 2000, pubblico dominio) */
export function riverbero(B: Bus, quanto: number) { const k = B.sr / 44100
  for (const [c, ch] of [B.L, B.R].entries()) { const o = Float32Array.from(ch), wet = new Float32Array(ch.length)
    for (const d0 of [1116, 1188, 1277, 1356, 1422, 1491]) { const d = Math.round((d0 + c * 23) * k), buf = new Float32Array(d); let p = 0, f = 0
      for (let i = 0; i < ch.length; i++) { const y = buf[p]; f = y * 0.6 + f * 0.4; buf[p] = o[i] * 0.015 + f * 0.8; p = (p + 1) % d; wet[i] += y } }
    for (const d0 of [556, 441]) { const d = Math.round((d0 + c * 23) * k), buf = new Float32Array(d); let p = 0
      for (let i = 0; i < ch.length; i++) { const b = buf[p], x = wet[i]; buf[p] = x + b * 0.5; wet[i] = b - x; p = (p + 1) % d } }
    for (let i = 0; i < ch.length; i++) ch[i] = o[i] + wet[i] * quanto } }
/** compressore leggero sul mix (rapporto 2:1, attacco 10 ms, rilascio 150 ms): tiene insieme senza schiacciare */
export function compressore(L: Float32Array, R: Float32Array, sr: number) { let e = 0; const aA = Math.exp(-1 / (0.01 * sr)), aR = Math.exp(-1 / (0.15 * sr)); let mx = 1e-9
  for (let i = 0; i < L.length; i++) mx = Math.max(mx, Math.abs(L[i]), Math.abs(R[i])); const soglia = 0.3 * mx
  for (let i = 0; i < L.length; i++) { const x = Math.max(Math.abs(L[i]), Math.abs(R[i])); e = x > e ? aA * e + (1 - aA) * x : aR * e + (1 - aR) * x
    const gdb = e > soglia ? (soglia + (e - soglia) / 2) / e : 1; L[i] *= gdb; R[i] *= gdb } }

// ── suonare ─────────────────────────────────────────────────────────────────────────────────────────────────────────
export type Brano = { L: Float32Array; R: Float32Array; sr: number; descrizione: string[]; sezioni: { nome: string; da: number; a: number }[]; colpi: { t: number; chi: string }[] }
/** le voci dell'accordo più vicine a quelle di prima (condotta delle parti), fra `basso` e `alto` (MIDI) */
export function voci(pc: number[], tonica: number, prima: number[], basso: number, alto: number): number[] {
  const centro = prima.length ? prima.reduce((a, b) => a + b, 0) / prima.length : (basso + alto) / 2
  return pc.map(p => { let best = 0, bd = 1e9; for (let m = basso; m <= alto; m++) if (((m - tonica - p) % 12 + 12) % 12 === 0) { const d = prima.length ? Math.min(...prima.map(q => Math.abs(q - m))) + 0.3 * Math.abs(m - centro) : Math.abs(m - centro); if (d < bd) { bd = d; best = m } } return best }).sort((a, b) => a - b)
}
export function suonaCanzone(indirizzo: string, secondi: number, sr = 44100): Brano {
  const { assi, genoma: g } = leggiCanzone(indirizzo), seme = hash(indirizzo)
  // il modo: dalla sua serie, più chiaro (ionio, lidio, misolidio) o più scuro (dorico, eolio, frigio)
  const nm = Math.floor(serie(indirizzo, 'modo')() * 6), sc = modo(nm), sez = struttura(g, secondi, seme, sc), r = rngDa(seme ^ 0x5bd1)
  const beat = 60 / g.bpm, bar = beat * 4, tot = sez.reduce((s, x) => s + x.battute, 0) * bar, n = Math.ceil((tot + 2) * sr)
  const bat = bus(n, sr), arm = bus(n, sr), gtr = bus(n, sr), voce = bus(n, sr), colpi: Brano['colpi'] = [], sezioni: Brano['sezioni'] = []
  const tonica = 36 + Math.floor(serie(indirizzo, 'tonica')() * 12) // MIDI, nell'ottava del basso
  const lv = g.swing / (1 + g.swing), quando = (t0: number, p: number) => t0 + beat * (Math.floor(p / 4) + [0, lv / 2, lv, (1 + lv) / 2][p % 4])
  const peso = (s: number) => s % 16 === 0 ? 1 : s % 8 === 0 ? 0.8 : s % 4 === 0 ? 0.6 : s % 2 === 0 ? 0.4 : 0.2
  const chitarra = g.distorsione > 0.3 && g.loop <= 0.6, spazz = g.ride > 0.6 && g.bpm < 170 ? 1 : 0, ep = !chitarra && (g.loop > 0.6 || assi.acustico < 0.4)
  // l'esecuzione: ognuno ha il suo scarto di tempo (ms) e di forza; il basso sta un poco indietro, la voce respira
  const umano = (sd: number) => { const rr = rngDa(seme ^ hash(String(sd))); return () => (rr() + rr() + rr() - 1.5) / 1.5 }
  const jB = umano(1), jA = umano(2), jV = umano(3), jD = umano(4), dietro = 0.008 * (1 - g.distorsione)
  const motivo = (() => { const h = hash(indirizzo + '|motivo'); return [0, 1, 2, 3, 4, 5, 6, 7].map(i => ((h >>> (i * 4)) % 5) - 2) })()
  const ritmoMotivo = (() => { const h = hash(indirizzo + '|ritmo'); return [0, 1, 2, 3, 4, 5].map(i => [1, 1, 0.5, 1.5, 2, 0.5 + lv][(h >>> (i * 3)) % 6]) })()
  let t = 0, prima: number[] = [], ultimaV = tonica + 24 + sc[4], linea = tonica + 24
  for (const S of sez) { const rs = rngDa(hash(S.nome + S.ruolo) ^ seme), E = S.energia, t0s = t
    const nk = Math.round(1 + 3 * E * (1 - 0.7 * g.ride)), cand = Array.from({ length: 15 }, (_, k) => k + 1).filter(k => k !== 4 && k !== 12)
    const kick = [0, ...cand.map(k => [k, (1 - g.sincope) * peso(k) + g.sincope * (1 - peso(k)) * 0.9 + 0.25 * rs()] as [number, number]).sort((a, b) => b[1] - a[1]).slice(0, nk - 1).map(x => x[0])].sort((a, b) => a - b)
    const fantasmi = cand.filter(k => k % 2 === 0 && rs() < g.sincope * 0.25), sedicesimi = g.loop > 0.6 && E > 0.5, drive = g.distorsione * Math.max(0, (g.bpm - 100) / 80)
    let ia = 0, ta = t
    for (let b = 0; b < S.battute; b++) { const tb = t + b * bar
      while (ia < S.accordi.length - 1 && ta + S.accordi[ia].battute * bar <= tb + 1e-6) { ta += S.accordi[ia].battute * bar; ia++ }
      const acc = S.accordi[ia], prox = S.accordi[ia + 1] ?? S.accordi[0], esce = S.ruolo === 'O' ? Math.max(0.15, 1 - b / S.battute) : 1
      const pcAcc = acc.pc.map(p => p % 12), inScala = (m: number) => sc.includes(((m - tonica) % 12 + 12) % 12)
      const vicinoAcc = (m: number) => { let best = m, bd = 99; for (let x = m - 6; x <= m + 6; x++) if (pcAcc.includes(((x - tonica) % 12 + 12) % 12) && Math.abs(x - m) < bd) { bd = Math.abs(x - m); best = x } return best }
      const passoScala = (m: number, dir: number) => { let x = m + dir; while (!inScala(x)) x += dir; return x }
      // batteria
      const dj = () => jD() * 0.004
      if (S.ruolo !== 'I' || b >= S.battute / 2) {
        for (const k of kick) { cassa(bat, quando(tb, k) + dj(), (g.ride > 0.6 ? 0.35 : 0.85) * esce * (0.9 + 0.1 * jD()), g.ride, rs); colpi.push({ t: quando(tb, k), chi: 'cassa' }) }
        for (const k of [4, 12]) { rullante(bat, quando(tb, k) + dj(), (0.2 + 0.7 * g.backbeat) * esce * (0.92 + 0.08 * jD()), spazz, rs); colpi.push({ t: quando(tb, k), chi: 'rullante' }) }
        for (const k of fantasmi) rullante(bat, quando(tb, k) + dj(), 0.13 * esce, spazz, rs)
        if (spazz) for (let q = 0; q < 4; q++) strisciata(bat, tb + q * beat, beat, 0.8 * esce, rs)
        if (g.ride > 0.5) { for (const k of [0, 4, 6, 8, 12, 14]) ride(bat, quando(tb, k) + dj(), (k % 4 ? 0.5 : 0.8) * esce * (0.9 + 0.1 * jD()), rs); for (const k of [4, 12]) charleston(bat, quando(tb, k), 0.45 * esce, false, rs) }
        else for (let k = 0; k < 16; k += sedicesimi ? 1 : 2) charleston(bat, quando(tb, k) + dj(), (k % 4 === 0 ? 0.75 : 0.45) * (0.5 + 0.5 * E) * esce * (0.85 + 0.15 * jD()), drive > 0.6 && k % 8 === 4, rs) }
      // basso: contrabbasso (pizzico morbido, corpo), elettrico, o sub
      const fondo = tonica + acc.grado, opzB = { punto: 0.25, brillante: 0.35 - 0.2 * assi.acustico, tenuta: 1.6, corpo: assi.acustico > 0.5 ? 110 : undefined }
      if (g.walking >= 0.5) { let m = fondo
        for (let q = 0; q < 4; q++) { if (q === 0) m = fondo; else if (q === 3) m = tonica + prox.grado + (rs() < 0.5 ? 1 : -1); else m = rs() < 0.6 ? vicinoAcc(m + (rs() < 0.5 ? 3 : -3)) : passoScala(m, rs() < 0.5 ? 1 : -1)
          while (m > tonica + 17) m -= 12; while (m < tonica - 5) m += 12
          corda(arm, quando(tb, q * 4) + dietro + jB() * 0.006, hz(m), beat * 0.92, 0.75 * esce * (0.9 + 0.1 * jB()), -0.15, opzB, rs) } }
      else { const col = drive > 0.5 ? [0, 2, 4, 6, 8, 10, 12, 14] : kick
        col.forEach((k, j) => { const d = ((col[j + 1] ?? 16) - k) * beat / 4 * 0.9
          if (g.loop > 0.6) sub(arm, quando(tb, k) + dietro, hz(fondo), d, 0.8 * esce); else corda(arm, quando(tb, k) + dietro + jB() * 0.004, hz(fondo), d, 0.7 * esce, 0, { ...opzB, brillante: 0.3 + 0.3 * g.distorsione }, rs) }) }
      // accordi: voci vicine a quelle di prima; il comping fra un battito e l'altro, le pennate, il loop
      const v = g.estensioni < 0.17 ? [fondo + 12, fondo + 19, fondo + 24].map(x => x + (fondo + 12 < 50 ? 12 : 0)) : voci(acc.pc, tonica, prima, 52, 74); prima = v
      const colpiA = g.ride > 0.5 ? [2, 6, 10, 14, 0, 8].filter(() => rs() < 0.3 + 0.2 * g.sincope).slice(0, 3) : chitarra ? (drive > 0.5 && E > 0.55 ? [0, 2, 4, 6, 8, 10, 12, 14] : E > 0.55 ? [0, 4, 8, 12] : [0, 8]) : g.loop > 0.6 ? [0] : [0, 8]
      const dc = g.ride > 0.5 ? beat * 0.6 : colpiA.length > 1 ? bar / colpiA.length * (chitarra && drive > 0.5 ? 0.55 : 0.92) : bar * Math.min(1, acc.battute) * 0.97
      for (const k of colpiA) { const t0 = quando(tb, k) + jA() * 0.008, forza = (k % 8 === 0 ? 0.75 : 0.6) * esce * (0.85 + 0.15 * jA())
        v.forEach((m, j) => { if (chitarra) corda(gtr, t0 + j * 0.008, hz(m), dc, 0.5 * forza, 0.35 - j * 0.12, { punto: 0.13, brillante: 0.7, tenuta: 2.5 }, rs)
          else if (ep) elettrico(arm, t0 + j * 0.002, m, dc, forza * 0.8, 0.2)
          else piano(arm, t0 + j * 0.003, m, dc, forza * 0.85, 0.2 + (j - 1) * 0.08) }) }
      // la voce: il tema dal motivo dell'indirizzo, frasi di domanda e risposta con il respiro; note dell'accordo sui tempi forti
      let fineV = -1, fV = 0 // il fiato tiene il legato fra una nota e l'altra della stessa frase
      const suonaV = (tt: number, m: number, d: number, vv: number) => { const tj = tt + jV() * 0.012
        if (chitarra) corda(voce, tj, hz(m), d, vv * 0.8, 0.05, { punto: 0.12, brillante: 0.85, tenuta: 4 }, rs); else { const leg = tj - fineV < 0.06 && tj > fineV - 0.05 ? fV : undefined; fiato(voce, tj, hz(m), d, vv, 0.05, rs, { da: leg }); fineV = tj + d; fV = hz(m) } }
      const cantaQui = (S.ruolo === 'A' || S.ruolo === 'B') && !(g.loop > 0.6 && S.ruolo === 'A')
      if (cantaQui && b % 4 < 3) { let tt = b % 2 ? beat * 0.5 : 0, k = 0, m = ultimaV // nella quarta battuta di ogni quattro: si respira
        while (tt < bar - beat * 0.5) { m = passoScala(m, Math.sign(motivo[(k + (b % 4) * 2) % 8]) || 1); if (Math.abs(motivo[(k + b) % 8]) === 2) m = passoScala(m, Math.sign(motivo[(k + b) % 8]))
          const d = beat * ritmoMotivo[k % 6], forte = Math.abs(tt / beat - Math.round(tt / beat)) < 1e-6 && Math.round(tt / beat) % 2 === 0
          if (forte) m = vicinoAcc(m); while (m > tonica + 43) m -= 12; while (m < tonica + 22) m += 12
          if (tt + d > bar) break; suonaV(tb + tt, m, d * 0.95, (0.5 + 0.15 * (forte ? 1 : 0)) * esce); tt += d; k++ }
        ultimaV = m }
      if (S.ruolo === 'S') { let dir = rs() < 0.5 ? 1 : -1
        for (let k = 0; k < 16; k += 2) { if ((b % 2 === 1 && k >= 12) || rs() < 0.1) continue // il fiato fra le frasi
          if (rs() < 0.25) dir = -dir
          if (k === 14) linea = tonica + 24 + prox.grado + (linea > tonica + 30 ? 12 : 0) + (dir > 0 ? -1 : 1) // avvicinamento cromatico
          else if (k % 4 === 0) linea = vicinoAcc(passoScala(linea, dir))
          else linea = rs() < 0.2 * assi.improvvisazione ? linea + dir : passoScala(linea, dir) // a volte una nota di passaggio cromatica
          while (linea > tonica + 43) { linea -= 12; dir = -1 } while (linea < tonica + 22) { linea += 12; dir = 1 }
          suonaV(quando(tb, k), linea, beat * 0.52, (k % 4 ? 0.42 : 0.5) * (0.9 + 0.1 * jV())) } }
    }
    t += S.battute * bar; sezioni.push({ nome: S.nome, da: t0s, a: t })
  }
  if (chitarra) amplificatore(gtr, g.distorsione); if (chitarra) amplificatore(voce, g.distorsione * 0.9)
  const L = new Float32Array(n), R = new Float32Array(n); let mx = 1e-9
  for (let i = 0; i < n; i++) { L[i] = bat.L[i] * 0.75 + arm.L[i] * 0.8 + gtr.L[i] * 0.7 + voce.L[i] * 0.9; R[i] = bat.R[i] * 0.75 + arm.R[i] * 0.8 + gtr.R[i] * 0.7 + voce.R[i] * 0.9 }
  riverbero({ L, R, sr }, 0.1 + 0.18 * assi.acustico); compressore(L, R, sr)
  for (let i = 0; i < n; i++) mx = Math.max(mx, Math.abs(L[i]), Math.abs(R[i]))
  const lim = (x: number) => { const a = Math.abs(x); return a <= 0.8 ? x : Math.sign(x) * (0.8 + 0.2 * Math.tanh((a - 0.8) / 0.2)) }
  for (let i = 0; i < n; i++) { L[i] = lim(L[i] / mx) * 0.89; R[i] = lim(R[i] / mx) * 0.89 }
  const f2 = (x: number) => x.toFixed(2), nomiModo = ['ionio', 'dorico', 'frigio', 'lidio', 'misolidio', 'eolio']
  const descrizione = [`«${indirizzo}»: acustico ${f2(assi.acustico)}, improvvisazione ${f2(assi.improvvisazione)}, loop ${f2(assi.loop)}, energia ${f2(assi.energia)}`,
    `${g.bpm} bpm, swing ${f2(g.swing)}, modo ${nomiModo[nm]}, ${g.ride > 0.5 ? 'ride' : 'charleston'}${spazz ? ' e spazzole' : ''}, ${g.walking >= 0.5 ? 'basso che cammina' : g.loop > 0.6 ? 'sub' : 'basso sulla cassa'}, ${chitarra ? 'chitarra' : ep ? 'piano elettrico' : 'pianoforte'}, distorsione ${f2(g.distorsione)}`,
    sezioni.map(s => s.nome).filter((x, i, a) => x !== a[i - 1]).join(' – ')]
  return { L, R, sr, descrizione, sezioni, colpi }
}
