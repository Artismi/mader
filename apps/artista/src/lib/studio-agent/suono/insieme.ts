// La musica fatta insieme. Non c'è un genere scelto da una tabella, né suoni pronti: ogni abitante che partecipa si
// costruisce il suo strumento da zero (sintesi a modulazione di frequenza, parziali sommate, una corda pizzicata, rumore
// filtrato, grani: mescolati come vuole il suo gusto, con un timbro che viene dal suo nome e dalla sua opera), si scrive il
// suo ritmo (cicli di lunghezze diverse che si sovrappongono e si spostano) e porta la sua melodia: il tema della sua opera
// diventa un motivo, e il motivo si sviluppa (trasportato, rovesciato, al contrario, allungato, spezzato, ornato).
// La scala, l'armonia e il passo li decidono insieme (dalla media dei gusti, con un po' di caso). La forma segue il
// discorso: ogni opera ha la sua sezione, dove guida la voce di chi l'ha fatta e gli altri accompagnano.
// Tutto è calcolato qui, campione per campione: niente campioni registrati; ogni materiale col suo modello fisico.

export type Gusto = Record<string, number>
export type Musicista = { chi: string; gusto: Gusto; tema: string }
export type Sezione = { chi: string; tema: string; energia: number; secondi: number; legame?: string }
export type Nota = { t: number; dur: number; f: number; vel: number; pan: number }

import { modale, soffiato, archi, corda, type Bus } from './canzone'

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
const rngDa = (seed: number) => { let s = seed || 1; return () => { s = Math.imul(s ^ (s >>> 15), 2246822519) ^ Math.imul(s ^ (s >>> 13), 3266489917); s ^= s >>> 16; return (s >>> 0) / 4294967296 } }
const g0 = (g: Gusto, k: string, d = 0.5) => g[k] ?? d

// ── lo strumento di ciascuno ──────────────────────────────────────────────────────────────────────────────────────
export type Strumento = { nome: string; pesi: { fm: number; parziali: number; corda: number; rumore: number; grani: number }; rapporto: number; indice: number; parziali: number[]; attacco: number; rilascio: number; luce: number; stonatura: number; ottava: number; pan: number }
export function strumentoDi(M: Musicista): Strumento {
  const r = rngDa(hash(M.chi + '|' + M.tema)), g = M.gusto
  const pesi = { fm: r() * (0.3 + g0(g, 'complessita')) * 0.7, parziali: r() * (0.5 + g0(g, 'vuoto')), corda: r() * (0.4 + g0(g, 'contrasto')), rumore: r() * g0(g, 'densita') * 0.15, grani: r() * g0(g, 'squilibrio') * 0.3 }
  // le parziali: le lettere del tema, come un'impronta (quanto pesa ogni armonico)
  const parziali = Array.from({ length: 10 }, (_, i) => { const c = M.tema.charCodeAt(i % Math.max(1, M.tema.length)) || 97; return ((c * (i + 3)) % 17) / 17 / (1 + i * (1 - g0(g, 'saturazione')) * 0.6) })
  const nomi = ['vetro', 'legno', 'filo', 'soffio', 'campana', 'pelle', 'sabbia', 'ferro', 'canna', 'nebbia']
  return { nome: nomi[hash(M.chi) % nomi.length] + ' di ' + M.chi, pesi, // i rapporti armonici (che suonano come strumenti) quasi sempre; quelli a campana solo a chi ama la complessità
    rapporto: r() < 0.15 * g0(g, 'complessita') ? [1.414, 2.76, 3.5][Math.floor(r() * 3)] : [0.5, 1, 2, 3, 1, 2][Math.floor(r() * 6)], indice: 0.3 + r() * 2.2 * g0(g, 'complessita'),
    parziali, attacco: 0.003 + Math.pow(r(), 2) * 0.4 * g0(g, 'vuoto'), rilascio: 0.08 + r() * 1.6 * (1 - g0(g, 'densita') * 0.6), luce: 0.2 + g0(g, 'saturazione') * 0.8, stonatura: r() * 0.012, ottava: Math.floor(r() * 3) - 1, pan: (r() - 0.5) * 1.4 }
}

/** suonare una nota con lo strumento, sommandola nei due canali. Prima lo strumento era una somma di sintesi (modulazione
 *  di frequenza, parziali, una corda di rumore, grani) passata in una tangente iperbolica: suonava da videogioco. Adesso il
 *  nome dice di che cosa è fatto, e la nota la suona un oggetto vero di quel materiale, col suo modello fisico:
 *  legno → barre di palissandro (marimba: modi 1 : 3,99 : 10,65, il tubo sotto rinforza la fondamentale); ferro → barre
 *  d'alluminio (vibrafono, 1 : 4 : 10, lunghe, col tremolo del motore); vetro → coppe e lamine di vetro (1 : 2,76 : 5,40 : 8,93);
 *  campana → campana (la serie di una campana accordata: 0,5, 1, 1,2, 1,5, 2, 2,5, 3, lunghissima); pelle → tamburo accordato
 *  (zeri di Bessel), breve; sabbia → lamelle di una kalimba (1 : 5,6 : 14,8, il ronzio di un granello); filo → corda pizzicata
 *  con la cassa; soffio → flauto; canna → clarinetto; nebbia → archi. Dal gusto di chi l'ha fatto: il battente più duro o
 *  più morbido (luce), quanto dura, dove sta nello spazio, l'ottava. [rapporti dei modi a memoria] */
export function suona(S: Strumento, n: Nota, L: Float32Array, R: Float32Array, sr: number, r: () => number) {
  const B: Bus = { L, R, sr }, f = n.f * Math.pow(2, S.ottava), v = Math.min(1, n.vel / 2.2), pan = Math.max(-1, Math.min(1, S.pan + n.pan)), dur = n.dur
  const tc = 0.0015 + 0.004 * (1 - S.luce), lungo = 0.6 + S.rilascio
  const tau = (base: number, m: number[], pend = 1) => m.map(x => base / Math.pow(x, pend))
  const materia = S.nome.split(' ')[0]
  switch (materia) {
    case 'legno': { const tt = tau(0.5 * Math.pow(262 / f, 0.5) * lungo, [1, 3.99, 10.65], 1.2); modale(B, n.t, f, dur, v, pan, [{ r: 1, a: 1, tau: tt[0] }, { r: 3.99, a: 0.45, tau: tt[1] }, { r: 10.65, a: 0.15, tau: tt[2] }], { tc, clic: 0.15, tubo: 1, g: 1.45 }, r); break }
    case 'ferro': { const tt = tau(2.4 * lungo, [1, 4, 10], 0.7); modale(B, n.t, f, dur, v, pan, [{ r: 1, a: 1, tau: tt[0] }, { r: 4, a: 0.35, tau: tt[1] }, { r: 10, a: 0.1, tau: tt[2] }], { tc: tc * 0.8, smorza: 0.25 + S.rilascio, tremolo: 0.25 * S.luce, g: 0.72 }, r); break }
    case 'vetro': modale(B, n.t, f, dur, v, pan, [1, 2.76, 5.40, 8.93].map((x, k) => ({ r: x, a: [1, 0.5, 0.25, 0.12][k], tau: 1.6 * lungo / Math.pow(x, 0.8) })), { tc: tc * 0.6, clic: 0.1, g: 0.58 }, r); break
    case 'campana': modale(B, n.t, f, dur, v, pan, [[0.5, 0.6], [1, 1], [1.2, 0.55], [1.5, 0.35], [2, 0.45], [2.5, 0.2], [3, 0.15], [4.2, 0.08]].map(([x, a]) => ({ r: x, a, tau: 4 * lungo / Math.pow(x, 0.6) })), { tc: tc * 0.7, g: 0.28 }, r); break
    case 'pelle': modale(B, n.t, f, dur, v, pan, [1, 1.5, 1.98, 2.44, 2.94].map((x, k) => ({ r: x, a: [1, 0.6, 0.4, 0.25, 0.15][k], tau: 0.45 / Math.pow(x, 0.7) })), { tc: tc * 1.5, clic: 0.06, g: 3.5 }, r); break
    case 'sabbia': modale(B, n.t, f, dur, v, pan, [{ r: 1, a: 1, tau: 1.3 * lungo }, { r: 5.6, a: 0.25, tau: 0.12 }, { r: 14.8, a: 0.08, tau: 0.04 }, { r: 1.003, a: 0.08, tau: 0.6 }], { tc: tc * 0.7, clic: 0.25, g: 0.66 }, r); break
    case 'filo': corda(B, n.t, f, dur, v * 0.75, pan, { punto: 0.08 + 0.2 * (1 - S.luce), brillante: 0.4 + 0.5 * S.luce, tenuta: 1.5 + 2 * S.rilascio, corpo: 220 }, r); break
    case 'soffio': soffiato(B, n.t, f, dur, v, pan, r, { pari: 0.7, aria: 0.25, buio: 2.2, g: 0.5 }); break
    case 'canna': soffiato(B, n.t, f, dur, v, pan, r, { pari: 0.12, aria: 0.1, buio: 1.1, g: 0.5 }); break
    default: archi(B, n.t, f, dur, v, pan, r, 0.63) // nebbia
  }
}

// ── il ritmo: cicli euclidei (k colpi distribuiti su n passi), ruotati; ognuno il suo n ─────────────────────────────
const euclide = (k: number, n: number, rot: number) => Array.from({ length: n }, (_, i) => Math.floor(((i + rot) % n) * k / n) !== Math.floor((((i + rot) % n) - 1 + n) % n * k / n) || ((i + rot) % n === 0 && k > 0))

// ── il motivo: dal tema (le lettere diventano passi nella scala), e i modi di svilupparlo ────────────────────────────
const motivo = (tema: string) => Array.from(tema.toLowerCase().replace(/[^a-zà-ù]/g, '')).slice(0, 7).map(c => ((c.charCodeAt(0) * 7) % 9) - 4)
type Gesto = (m: number[], r: () => number) => number[]
const SVILUPPI: Record<string, Gesto> = {
  'com\'è': m => m, trasportato: (m, r) => m.map(x => x + Math.floor(r() * 5) - 2), rovesciato: m => m.map(x => -x), 'al contrario': m => m.slice().reverse(),
  spezzato: (m, r) => m.slice(0, Math.max(2, Math.floor(m.length * (0.4 + r() * 0.3)))), ornato: (m, r) => m.flatMap(x => r() < 0.4 ? [x, x + (r() < 0.5 ? 1 : -1), x] : [x]), allungato: m => m.flatMap(x => [x, x]),
}

export type Brano = { L: Float32Array; R: Float32Array; sr: number; descrizione: string[] }

// quanto due note stridono insieme (Plomp-Levelt, sugli armonici): per scegliere scale che stanno bene in piedi
function asprezza(scala: number[]): number { let d = 0
  for (let i = 0; i < scala.length; i++) for (let j = i + 1; j < scala.length; j++) for (let h = 1; h <= 3; h++) for (let k = 1; k <= 3; k++) {
    const f1 = 220 * h * Math.pow(2, scala[i] / 12), f2 = 220 * k * Math.pow(2, scala[j] / 12), s = 0.24 / (0.021 * Math.min(f1, f2) + 19), x = Math.abs(f2 - f1) * s
    d += (Math.exp(-3.5 * x) - Math.exp(-5.75 * x)) / (h * k) }
  return d / (scala.length * (scala.length - 1) / 2) }

/** comporre e suonare il brano: chi suona, le sezioni (una per opera del discorso). Prima di consegnarlo lo ascoltano:
 *  se è troppo fitto o troppo aspro, lo rifanno più calmo (fino a tre volte). */
export function componi(musicisti: Musicista[], sezioni: Sezione[], seme: number, sr = 44100): Brano {
  let calma = 0, B = scrivi(musicisti, sezioni, seme, sr, calma)
  for (let prova = 0; prova < 3; prova++) { const a = ascolta(B); if (a.colpiAlSecondo <= 7 && a.acuti <= 0.35) { B.descrizione.push(`lo ascoltano: ${a.colpiAlSecondo.toFixed(1)} colpi al secondo, va bene`); break }
    calma += 0.35; B = scrivi(musicisti, sezioni, seme + 17 * (prova + 1), sr, calma); B.descrizione.unshift(`l'hanno ascoltato: troppo ${a.colpiAlSecondo > 7 ? 'fitto' : 'aspro'}, lo rifanno più calmo`) }
  return B
}
/** ascoltare: quanti attacchi al secondo (l'energia che sale di colpo) e quanta parte del suono sta negli acuti */
function ascolta(B: Brano): { colpiAlSecondo: number; acuti: number } {
  const w = 1024, n = Math.floor(B.L.length / w); let prev = 0, colpi = 0, hi = 0, tot = 0
  for (let k = 0; k < n; k++) { let e = 0, d = 0; for (let i = k * w + 1; i < (k + 1) * w; i++) { const v = B.L[i] + B.R[i]; e += v * v; const dv = v - (B.L[i - 1] + B.R[i - 1]); d += dv * dv } if (e > prev * 2.2 && e > 1e-4 * w) colpi++; prev = e; hi += d; tot += e * 4 }
  return { colpiAlSecondo: colpi / (B.L.length / B.sr), acuti: hi / Math.max(1e-9, tot) }
}

function scrivi(musicisti: Musicista[], sezioni: Sezione[], seme: number, sr: number, calma: number): Brano {
  const r = rngDa(seme), media = (k: string) => musicisti.reduce((s, m) => s + g0(m.gusto, k), 0) / Math.max(1, musicisti.length), descr: string[] = []
  // la scala: molte candidate a caso, ordinate per quanto stanno bene insieme; la scelgono fra le più consonanti, tanto più
  // in là quanto amano lo squilibrio (le scale aspre restano possibili, non sono la regola)
  // la scala: si impilano quinte (è così che nascono le scale che stanno in piedi: pentatoniche, modi), quante e da dove lo
  // decide il caso; poi chi ama lo squilibrio può spostare una nota di un semitono (e nascono le scale più strane)
  const nNote = 5 + Math.floor(r() * 3), parte = Math.floor(r() * 7)
  let scala = [...new Set(Array.from({ length: nNote }, (_, i) => ((i - parte) * 7 % 12 + 12) % 12))].sort((a, b) => a - b)
  { const perno = scala[Math.floor(r() * scala.length)]; scala = scala.map(x => (x - perno + 12) % 12).sort((a, b) => a - b) }
  if (r() < media('squilibrio') * 0.6 * (1 - calma)) { const i = 1 + Math.floor(r() * (scala.length - 1)); scala[i] = (scala[i] + (r() < 0.5 ? 1 : 11)) % 12; scala = [...new Set(scala)].sort((a, b) => a - b) }
  void asprezza
  const radice = 98 * Math.pow(2, Math.floor(r() * 12) / 12), bpm = Math.round((64 + r() * 30 + media('densita') * 30) * (1 - calma * 0.25)), beat = 60 / bpm, battuta = beat * 4
  descr.push(`scala di ${scala.length} note, nata da quinte impilate (${scala.join('-')}); ${bpm} battiti al minuto, in quattro`)
  const freq = (grado: number, ott = 0) => { const n = scala.length, o = Math.floor(grado / n), d = ((grado % n) + n) % n; return radice * Math.pow(2, ott + o + scala[d] / 12) }
  const strumenti = new Map(musicisti.map(m => [m.chi, strumentoDi(m)]))
  for (const [chi, S] of strumenti) descr.push(`${chi} suona ${S.nome.split(' di ')[0]} (${Object.entries(S.pesi).sort((a, b) => b[1] - a[1]).slice(0, 2).map(e => e[0]).join(' e ')})`)
  const tot = sezioni.reduce((s, x) => s + x.secondi, 0), L = new Float32Array(Math.ceil((tot + 3) * sr)), R = new Float32Array(L.length)
  // le parti: chi guida la sezione canta; due accompagnano (il basso sulla radice dell'accordo, un altro sugli accordi
  // a battiti regolari); chi ha già guidato può dare il ritmo, con un ciclo che sta nella griglia comune
  let grado = 0, t0 = 0, giro = [0, 3, 4, 0].map(x => x + Math.floor(r() * 2))
  for (const [si, sz] of sezioni.entries()) { const guida = musicisti.find(m => m.chi === sz.chi) ?? musicisti[si % musicisti.length], Sg = strumenti.get(guida.chi)!, fine = t0 + sz.secondi
    const altri = musicisti.filter(m => m !== guida), basso = altri[si % Math.max(1, altri.length)], accordi = altri[(si + 1) % Math.max(1, altri.length)], ritmo = si > 0 && media('densita') > 0.35 + calma ? altri[(si + 2) % Math.max(1, altri.length)] : undefined
    // l'armonia: un accordo per battuta, su un giro che cambia un poco a ogni sezione
    if (r() < 0.5) giro = giro.map(x => x + (r() < 0.3 ? [1, -1, 2][Math.floor(r() * 3)] : 0))
    const accordoA = (t: number) => grado + giro[Math.floor((t - t0) / battuta) % giro.length]
    if (basso) { const S = strumenti.get(basso.chi)!, rb = rngDa(hash(basso.chi) + si)
      for (let t = t0; t < fine - 0.1; t += battuta / (rb() < 0.5 ? 1 : 2)) suona(S, { t, dur: battuta * 0.45, f: freq(accordoA(t), -1), vel: 0.55, pan: 0 }, L, R, sr, rb) }
    if (accordi && accordi !== basso) { const S = strumenti.get(accordi.chi)!, ra = rngDa(hash(accordi.chi) + si * 7), arpeggio = ra() < 0.5
      for (let t = t0; t < fine - 0.1; t += arpeggio ? beat : battuta) for (const [k, d] of (arpeggio ? [[0, [0, 2, 4, 2][Math.floor((t - t0) / beat) % 4]]] : [[0, 0], [1, 2], [2, 4]]) as [number, number][]) suona(S, { t: t + k * 0.012, dur: arpeggio ? beat * 0.8 : battuta * 0.9, f: freq(accordoA(t) + d), vel: 0.28, pan: (k - 1) * 0.3 }, L, R, sr, ra) }
    if (ritmo && ritmo !== basso && ritmo !== accordi) { const S = strumenti.get(ritmo.chi)!, rr = rngDa(hash(ritmo.chi) + si * 13), n = [8, 16, 12][Math.floor(rr() * 3)], k = Math.max(2, Math.round(n * (0.2 + g0(ritmo.gusto, 'densita') * 0.3) * (1 - calma))), pat = euclide(k, n, Math.floor(rr() * 3)), passo = battuta / n
      let i = 0; for (let t = t0; t < fine; t += passo, i++) if (pat[i % n]) suona(S, { t, dur: passo * 0.6, f: freq(accordoA(t) + 4, 1), vel: 0.22 + (i % n === 0 ? 0.15 : 0), pan: 0.5 }, L, R, sr, rr) }
    // la guida: il motivo della sua opera, per gradi vicini (i salti sono rari), in frasi con un respiro fra l'una e l'altra
    const mot = motivo(sz.tema || guida.tema).map(x => Math.max(-2, Math.min(2, Math.round(x / 2)))), gesti = Object.keys(SVILUPPI), usati: string[] = []; let t = t0 + beat * 2
    while (t < fine - battuta) { const gesto = gesti[Math.floor(r() * gesti.length)], fr = SVILUPPI[gesto](mot, r); usati.push(gesto)
      let deg = accordoA(t) + [0, 2, 4][Math.floor(r() * 3)]
      for (const [j, passo] of fr.entries()) { deg += passo; const d = beat * (j === fr.length - 1 ? 2 : [1, 1, 2, 0.5][Math.floor(r() * 4)]) * (1 + calma * 0.5); if (t + d > fine) break; suona(Sg, { t, dur: d * 0.92, f: freq(deg, 1), vel: 0.55 + r() * 0.25, pan: 0 }, L, R, sr, r); t += d }
      t += battuta * (0.5 + r() * (0.5 + calma)) }
    descr.push(`${Math.round(t0)}–${Math.round(fine)}s: canta ${guida.chi} col motivo di «${sz.tema}» (${[...new Set(usati)].slice(0, 3).join(', ')}); ${basso ? `basso ${basso.chi}` : ''}${accordi && accordi !== basso ? `, accordi ${accordi.chi}` : ''}${ritmo && ritmo !== basso && ritmo !== accordi ? `, ritmo ${ritmo.chi}` : ''}`)
    grado += [3, 4, -3, 2][Math.floor(r() * 4)]; t0 = fine }
  // lo spazio: un riverbero (pettini e passa-tutto), quanto il vuoto che amano
  const riv = 0.15 + media('vuoto') * 0.45
  for (const ch of [L, R]) { const out = new Float32Array(ch.length), lens = [1557, 1617, 1491, 1422].map(x => Math.round(x * sr / 44100) + (ch === R ? 23 : 0))
    for (const d of lens) { const buf = new Float32Array(d); let p = 0, f = 0; for (let i = 0; i < ch.length; i++) { const y = buf[p]; f = y * 0.8 + f * 0.2; buf[p] = ch[i] + f * 0.84; p = (p + 1) % d; out[i] += y * 0.25 } }
    let lp = 0; const a = 1 - Math.exp(-2 * Math.PI * 6500 / sr)
    for (let i = 0; i < ch.length; i++) { lp += a * (ch[i] + out[i] * riv - lp); ch[i] = Math.tanh(lp) * 0.9 } }
  const fz = Math.floor(2 * sr); for (let i = 0; i < fz; i++) { const k = 1 - i / fz, j = L.length - fz + i; L[j] *= k; R[j] *= k }
  return { L, R, sr, descrizione: descr }
}

/** il brano in un file WAV (16 bit, stereo) */
export function wavDi(B: Brano): Uint8Array {
  const n = B.L.length, buf = new ArrayBuffer(44 + n * 4), v = new DataView(buf), w = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)) }
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, B.sr, true); v.setUint32(28, B.sr * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 4, true)
  let mx = 1e-6; for (let i = 0; i < n; i++) mx = Math.max(mx, Math.abs(B.L[i]), Math.abs(B.R[i])); const k = 0.95 / mx
  for (let i = 0; i < n; i++) { v.setInt16(44 + i * 4, Math.round(B.L[i] * k * 32767), true); v.setInt16(46 + i * 4, Math.round(B.R[i] * k * 32767), true) }
  return new Uint8Array(buf)
}
