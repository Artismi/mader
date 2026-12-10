// La musica fatta insieme. Non c'è un genere scelto da una tabella, né suoni pronti: ogni abitante che partecipa si
// costruisce il suo strumento da zero (sintesi a modulazione di frequenza, parziali sommate, una corda pizzicata, rumore
// filtrato, grani: mescolati come vuole il suo gusto, con un timbro che viene dal suo nome e dalla sua opera), si scrive il
// suo ritmo (cicli di lunghezze diverse che si sovrappongono e si spostano) e porta la sua melodia: il tema della sua opera
// diventa un motivo, e il motivo si sviluppa (trasportato, rovesciato, al contrario, allungato, spezzato, ornato).
// La scala, l'armonia e il passo li decidono insieme (dalla media dei gusti, con un po' di caso). La forma segue il
// discorso: ogni opera ha la sua sezione, dove guida la voce di chi l'ha fatta e gli altri accompagnano.
// Tutto è calcolato qui, campione per campione: niente campioni registrati, niente modelli.

export type Gusto = Record<string, number>
export type Musicista = { chi: string; gusto: Gusto; tema: string }
export type Sezione = { chi: string; tema: string; energia: number; secondi: number; legame?: string }
type Nota = { t: number; dur: number; f: number; vel: number; pan: number }

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
const rngDa = (seed: number) => { let s = seed || 1; return () => { s = Math.imul(s ^ (s >>> 15), 2246822519) ^ Math.imul(s ^ (s >>> 13), 3266489917); s ^= s >>> 16; return (s >>> 0) / 4294967296 } }
const g0 = (g: Gusto, k: string, d = 0.5) => g[k] ?? d

// ── lo strumento di ciascuno ──────────────────────────────────────────────────────────────────────────────────────
export type Strumento = { nome: string; pesi: { fm: number; parziali: number; corda: number; rumore: number; grani: number }; rapporto: number; indice: number; parziali: number[]; attacco: number; rilascio: number; luce: number; stonatura: number; ottava: number; pan: number }
export function strumentoDi(M: Musicista): Strumento {
  const r = rngDa(hash(M.chi + '|' + M.tema)), g = M.gusto
  const pesi = { fm: r() * (0.3 + g0(g, 'complessita')), parziali: r() * (0.3 + g0(g, 'vuoto')), corda: r() * (0.3 + g0(g, 'contrasto')), rumore: r() * (0.15 + g0(g, 'densita') * 0.5), grani: r() * (0.2 + g0(g, 'squilibrio')) }
  // le parziali: le lettere del tema, come un'impronta (quanto pesa ogni armonico)
  const parziali = Array.from({ length: 10 }, (_, i) => { const c = M.tema.charCodeAt(i % Math.max(1, M.tema.length)) || 97; return ((c * (i + 3)) % 17) / 17 / (1 + i * (1 - g0(g, 'saturazione')) * 0.6) })
  const nomi = ['vetro', 'legno', 'filo', 'soffio', 'campana', 'pelle', 'sabbia', 'ferro', 'canna', 'nebbia']
  return { nome: nomi[hash(M.chi) % nomi.length] + ' di ' + M.chi, pesi, rapporto: [0.5, 1, 1.5, 2, 2.01, 3, 3.5, 1.414, 2.76][Math.floor(r() * 9)], indice: 0.5 + r() * 6 * g0(g, 'complessita'),
    parziali, attacco: 0.003 + Math.pow(r(), 2) * 0.4 * g0(g, 'vuoto'), rilascio: 0.08 + r() * 1.6 * (1 - g0(g, 'densita') * 0.6), luce: 0.2 + g0(g, 'saturazione') * 0.8, stonatura: r() * 0.012, ottava: Math.floor(r() * 3) - 1, pan: (r() - 0.5) * 1.4 }
}

/** suonare una nota con lo strumento, sommandola nei due canali */
function suona(S: Strumento, n: Nota, L: Float32Array, R: Float32Array, sr: number, r: () => number) {
  const i0 = Math.floor(n.t * sr), len = Math.floor((n.dur + S.rilascio) * sr), f = n.f * Math.pow(2, S.ottava), tot = S.pesi.fm + S.pesi.parziali + S.pesi.corda + S.pesi.rumore + S.pesi.grani || 1
  const pl = Math.cos((S.pan + n.pan + 1) * Math.PI / 4), pr = Math.sin((S.pan + n.pan + 1) * Math.PI / 4)
  // la corda: Karplus-Strong (un ritardo pieno di rumore che si smorza)
  const P = Math.max(2, Math.round(sr / f)), corda = new Float32Array(P).map(() => r() * 2 - 1); for (let q = 1; q < P; q++) corda[q] = corda[q] * 0.5 + corda[q - 1] * 0.5; let ci = 0
  let rum = 0, bp = 0, lp = 0
  for (let j = 0; j < len && i0 + j < L.length; j++) { const t = j / sr
    const env = t < S.attacco ? t / S.attacco : t < n.dur ? 1 - (t - S.attacco) / Math.max(0.001, n.dur) * 0.3 : Math.max(0, 0.7 * (1 - (t - n.dur) / S.rilascio))
    if (env <= 0 && t > n.dur) break
    let v = 0
    if (S.pesi.fm) v += S.pesi.fm * Math.sin(2 * Math.PI * f * t + S.indice * Math.exp(-t * 3 * S.luce) * Math.sin(2 * Math.PI * f * S.rapporto * t))
    if (S.pesi.parziali) { let a = 0; for (let k = 0; k < S.parziali.length; k++) a += S.parziali[k] * Math.sin(2 * Math.PI * f * (k + 1) * (1 + S.stonatura * k) * t); v += S.pesi.parziali * a * 0.4 }
    if (S.pesi.corda) { const x = corda[ci], y = corda[(ci + 1) % P]; corda[ci] = (x + y) * 0.5 * (0.994 + S.luce * 0.005); ci = (ci + 1) % P; v += S.pesi.corda * x }
    if (S.pesi.rumore) { rum = r() * 2 - 1; const q = 0.02 + S.luce * 0.1; bp += q * (rum - bp); lp += q * 0.5 * (bp - lp); v += S.pesi.rumore * (bp - lp) * 1.6 * Math.exp(-t * 6) }
    if (S.pesi.grani) { const fase = (t * 24) % 1, fin = 0.5 - 0.5 * Math.cos(2 * Math.PI * fase), g = Math.sin(2 * Math.PI * f * t * (1 + (Math.floor(t * 24) % 3) * 0.5)); v += S.pesi.grani * g * fin }
    const s = Math.tanh(v / tot) * env * n.vel * 0.22
    L[i0 + j] += s * pl; R[i0 + j] += s * pr }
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
/** comporre e suonare il brano: chi suona, le sezioni (una per opera del discorso) */
export function componi(musicisti: Musicista[], sezioni: Sezione[], seme: number, sr = 44100): Brano {
  const r = rngDa(seme), media = (k: string) => musicisti.reduce((s, m) => s + g0(m.gusto, k), 0) / Math.max(1, musicisti.length), descr: string[] = []
  // la scala: si scelgono insieme quante note e quali (dalle loro opere e dal caso); a volte un quarto di tono
  const nNote = 5 + Math.floor(r() * 3 + media('complessita') * 2), pool = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].sort(() => r() - 0.5), scala = [0, ...pool.filter(x => x !== 0).slice(0, nNote - 1)].sort((a, b) => a - b)
  const quarti = r() < media('squilibrio') * 0.4
  const radice = 110 * Math.pow(2, Math.floor(r() * 12) / 12), bpm = Math.round(56 + r() * 40 + media('densita') * 60 + media('contrasto') * 20), beat = 60 / bpm
  descr.push(`scala di ${scala.length} note scelta insieme (${scala.join('-')})${quarti ? ', con quarti di tono' : ''}; ${bpm} battiti al minuto`)
  const freq = (grado: number, ott = 0) => { const n = scala.length, o = Math.floor(grado / n), d = ((grado % n) + n) % n; return radice * Math.pow(2, ott + o + (scala[d] + (quarti && d % 3 === 1 ? 0.5 : 0)) / 12) }
  const strumenti = new Map(musicisti.map(m => [m.chi, strumentoDi(m)]))
  for (const [chi, S] of strumenti) descr.push(`${chi} suona ${S.nome.split(' di ')[0]} (${Object.entries(S.pesi).sort((a, b) => b[1] - a[1]).slice(0, 2).map(e => e[0]).join(' e ')})`)
  const tot = sezioni.reduce((s, x) => s + x.secondi, 0), L = new Float32Array(Math.ceil((tot + 3) * sr)), R = new Float32Array(L.length)
  // l'armonia: una camminata di gradi (per terze e quarte, più spesso)
  let grado = 0, t0 = 0
  for (const [si, sz] of sezioni.entries()) { const guida = musicisti.find(m => m.chi === sz.chi) ?? musicisti[si % musicisti.length], Sg = strumenti.get(guida.chi)!, fine = t0 + sz.secondi
    // ritmi: ognuno il suo ciclo (lunghezze 5, 7, 8, 9, 11, 12, 16...), colpi dalla densità del suo gusto e dall'energia della sezione
    for (const m of musicisti) { if (m === guida) continue; const S = strumenti.get(m.chi)!, rm = rngDa(hash(m.chi) + si * 101), n = [5, 7, 8, 9, 11, 12, 13, 16][Math.floor(rm() * 8)], k = Math.max(1, Math.round(n * (0.15 + g0(m.gusto, 'densita') * 0.5) * (0.5 + sz.energia))), pat = euclide(k, n, Math.floor(rm() * n)), passo = beat / (rm() < 0.5 ? 2 : rm() < 0.5 ? 3 : 4)
      const ruolo = rm(); let i = 0
      for (let t = t0; t < fine; t += passo, i++) if (pat[i % n]) { const deg = ruolo < 0.35 ? grado - scala.length : grado + [0, 2, 4][Math.floor(rm() * 3)]; suona(S, { t, dur: passo * (ruolo < 0.35 ? 1.5 : 0.8), f: freq(deg, ruolo < 0.35 ? -1 : 0), vel: 0.4 + rm() * 0.4 * sz.energia, pan: (rm() - 0.5) * 0.4 }, L, R, sr, rm) } }
    // la guida: il suo motivo, sviluppato frase dopo frase con i gesti che sceglie
    const mot = motivo(sz.tema || guida.tema), gesti = Object.keys(SVILUPPI), usati: string[] = []; let t = t0 + beat
    while (t < fine - beat) { const gesto = gesti[Math.floor(r() * gesti.length)], fr = SVILUPPI[gesto](mot, r); usati.push(gesto)
      let deg = grado + Math.floor(r() * 3)
      for (const passo of fr) { deg += passo; const d = beat * [0.5, 1, 1, 1.5, 2][Math.floor(r() * 5)] * (gesto === 'allungato' ? 1.5 : 1); if (t + d > fine) break; suona(Sg, { t, dur: d * 0.9, f: freq(deg, 1), vel: 0.6 + r() * 0.35, pan: 0 }, L, R, sr, r); t += d }
      t += beat * (1 + Math.floor(r() * 2)) // il respiro fra le frasi
      grado += [2, 3, 4, -2, -3, 5][Math.floor(r() * 6)] }
    descr.push(`${Math.round(t0)}–${Math.round(fine)}s: guida ${guida.chi} col motivo di «${sz.tema}» (${[...new Set(usati)].slice(0, 4).join(', ')})${sz.legame ? `; si passa con: ${sz.legame}` : ''}`)
    t0 = fine }
  // lo spazio: un riverbero (pettini e passa-tutto), quanto il vuoto che amano
  const riv = 0.15 + media('vuoto') * 0.45
  for (const ch of [L, R]) { const out = new Float32Array(ch.length), lens = [1557, 1617, 1491, 1422].map(x => Math.round(x * sr / 44100) + (ch === R ? 23 : 0))
    for (const d of lens) { const buf = new Float32Array(d); let p = 0, f = 0; for (let i = 0; i < ch.length; i++) { const y = buf[p]; f = y * 0.8 + f * 0.2; buf[p] = ch[i] + f * 0.84; p = (p + 1) % d; out[i] += y * 0.25 } }
    // e un filo di passa-basso sull'insieme (l'aria tra gli strumenti e chi ascolta)
    let lp = 0; const a = 1 - Math.exp(-2 * Math.PI * 7000 / sr)
    for (let i = 0; i < ch.length; i++) { lp += a * (ch[i] + out[i] * riv - lp); ch[i] = Math.tanh(lp) * 0.9 } }
  // la coda: si sfuma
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
