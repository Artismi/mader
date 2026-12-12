/**
 * Il brano intero, composto da loro. Non pezzi di dieci secondi uno per tavola, che non si parlano, e non musiche già
 * fatte: chi partecipa compone insieme un brano con una forma intera (introduzione, strofa, ritornello, assolo, ponte,
 * ritorno, chiusa), su un'armonia sola e su un tema solo che torna e si trasforma. Il carattere del brano lo decidono i
 * loro gusti messi insieme (il tempo, lo swing, quanto è acustico o elettrico, quanto improvvisa, quanto gira in tondo).
 *
 * Gli strumenti sono quelli del simulatore (suono/canzone: cassa, rullante, charleston, ride, spazzole, contrabbasso, sub,
 * chitarra con l'amplificatore, pianoforte, piano elettrico, sassofono a guida d'onda) più lo strumento che ognuno si è
 * costruito da sé (suono/insieme: FM, parziali, corda, grani). Ognuno suona quelli che sente suoi (dai geni della sua
 * mano), e il brano li usa TUTTI: ogni sezione ha la sua orchestrazione, e uno strumento che non ha ancora suonato entra
 * dove il suo ruolo ha senso. Il tema, detto all'inizio, torna variato (ornato, rovesciato, spezzato, allungato): è
 * questo che fa parlare le sezioni tra loro.
 */
import { modo, voci, progressione, piano, elettrico, corda, fiato, sub, cassa, rullante, strisciata, charleston, ride, amplificatore, riverbero, compressore, bus, hz, type Genoma, type Sezione, type Accordo } from './canzone'
import { strumentoDi, suonaNota } from './insieme'

export type Musico = { chi: string; nome?: string; gusto: Record<string, number>; tema: string }
export const STRUMENTI = ['cassa', 'rullante', 'charleston', 'ride', 'spazzole', 'contrabbasso', 'sub', 'chitarra', 'piano', 'elettrico', 'sax', 'sintetico'] as const
export type Strumento = typeof STRUMENTI[number]
export type Opera = { L: Float32Array; R: Float32Array; sr: number; durata: number; bpm: number; beat: number; descrizione: string[]; sezioni: { nome: string; da: number; a: number; suonano: Strumento[] }[]; colpi: { t: number; chi: string }[]; orchestra: Record<Strumento, string> }

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
const rngDa = (seed: number) => { let s = seed || 1; return () => { s = Math.imul(s ^ (s >>> 15), 2246822519) ^ Math.imul(s ^ (s >>> 13), 3266489917); s ^= s >>> 16; return (s >>> 0) / 4294967296 } }
const c01 = (x: number) => Math.max(0, Math.min(1, x))

// quanto ognuno sente suo ogni strumento (dai geni della mano; dichiarato, non tarato)
const AFF: Record<Strumento, (g: (k: string) => number) => number> = {
  cassa: g => g('temperamento') + g('forza'), rullante: g => g('forza') + g('contrasto') * 0.6, charleston: g => g('densita') + g('ordine') * 0.5,
  ride: g => g('complessita') + g('novita') * 0.6, spazzole: g => g('vuoto') + (1 - g('forza')) * 0.6, contrabbasso: g => (1 - g('saturazione')) + g('vuoto') * 0.6,
  sub: g => g('densita') + g('ostinazione') * 0.6, chitarra: g => g('forza') + g('contrasto') * 0.8, piano: g => g('ordine') + g('vuoto') * 0.6,
  elettrico: g => g('saturazione') + g('curiosita') * 0.6, sax: g => g('novita') + g('temperamento') * 0.6, sintetico: g => g('codice') + g('complessita') * 0.6,
}
// dove ha senso, per ruolo, uno strumento che non ha ancora suonato
const DOVE: Record<Strumento, Sezione['ruolo'][]> = { cassa: ['B', 'S', 'A'], rullante: ['B', 'S', 'A'], charleston: ['A', 'B'], ride: ['S', 'A', 'C'], spazzole: ['I', 'C', 'A'], contrabbasso: ['A', 'C', 'S'], sub: ['B', 'O'], chitarra: ['B', 'S'], piano: ['I', 'C', 'A'], elettrico: ['A', 'S', 'I'], sax: ['A', 'S', 'B'], sintetico: ['I', 'C', 'O'] }
// gli sviluppi del tema: come torna nelle sezioni
const SVILUPPO: Record<string, (m: number[], r: () => number) => number[]> = {
  "com'è": m => m, ornato: (m, r) => m.flatMap(x => r() < 0.35 ? [x, -Math.sign(x || 1)] : [x]), rovesciato: m => m.map(x => -x),
  'al contrario': m => m.slice().reverse(), trasportato: m => [2, ...m], spezzato: m => m.slice(0, Math.max(2, Math.ceil(m.length / 2))), allungato: m => m.flatMap(x => [x, 0]),
}

export function componiOpera(M: Musico[], o: { titolo: string; secondi: number; seme: number; sr?: number }): Opera {
  const sr = o.sr ?? 44100, r = rngDa(o.seme ^ hash(o.titolo)), descr: string[] = []
  const media = (k: string) => M.reduce((s, m) => s + (m.gusto[k] ?? 0.5), 0) / Math.max(1, M.length)
  // ── il carattere del brano, dai gusti messi insieme ──
  const A = { acustico: c01(1 - 0.5 * media('saturazione') - 0.4 * media('forza') + 0.3 * media('vuoto') + (r() - 0.5) * 0.2), improvvisazione: c01(0.6 * media('novita') + 0.4 * media('curiosita') + (r() - 0.5) * 0.2),
    loop: c01(0.5 * media('ostinazione') + 0.3 * media('ordine') - 0.2 * media('novita') + (r() - 0.5) * 0.2), energia: c01(0.5 * media('temperamento') + 0.4 * media('forza') + 0.2 * media('densita') - 0.1 + (r() - 0.5) * 0.2) }
  const z = () => (r() - 0.5) * 0.15, { acustico: ac, improvvisazione: im, loop: lo, energia: en } = A
  const bpm = Math.round(72 + 110 * c01(en + z()) - 20 * lo)
  const swing = 1 + Math.max(0, 1.2 * c01(ac * im + z()) * (1 - Math.max(0, bpm - 140) / 120))
  const g: Genoma = { bpm, swing, ride: c01(ac * im * 1.3 + z()), walking: c01(ac * im * (1 - lo) * 1.5 + z()), backbeat: c01(1 - 1.1 * ac * im + z()),
    estensioni: c01(0.15 * ac + 0.7 * im + z()), distorsione: c01((1 - ac) * (0.3 + 0.9 * en) + z()), loop: Math.min(0.55, c01(lo + z())), // il giro fisso non regge un brano intero
    contrasto: Math.max(0.55, c01((1 - lo) * (0.2 + 0.9 * en) + z())), assoli: Math.min(0.3, c01(im * (1 - lo) + z())), frase: 8, ritmoArmonico: 0.5 + c01(im * 0.9 + z()), sincope: c01(0.2 + 0.5 * im + z()) }
  const nm = [0, 1, 4, 5, 3, 2][Math.min(5, Math.floor(c01(media('squilibrio') * 0.6 + (1 - media('saturazione')) * 0.3 + r() * 0.3) * 6))], sc = modo(nm)
  const sez = formaLibera(M, g, sc, Math.max(o.secondi, 56), r)
  // ── chi suona che cosa ──
  const orchestra = {} as Record<Strumento, string>, carico: Record<string, number> = {}
  const coppie = STRUMENTI.flatMap(s => M.map(m => ({ s, m, v: AFF[s](k => m.gusto[k] ?? 0.5) + r() * 0.25 }))).sort((a, b) => b.v - a.v)
  const max = Math.ceil(STRUMENTI.length / Math.max(1, M.length))
  for (const { s, m } of coppie) if (!orchestra[s] && (carico[m.chi] ?? 0) < max) { orchestra[s] = m.chi; carico[m.chi] = (carico[m.chi] ?? 0) + 1 }
  for (const s of STRUMENTI) orchestra[s] ??= M[0]?.chi ?? 'qualcuno'
  const nome = (id: string) => M.find(m => m.chi === id)?.nome ?? id
  const perChi: Record<string, Strumento[]> = {}; for (const s of STRUMENTI) (perChi[orchestra[s]] ??= []).push(s)
  descr.push(`${bpm} bpm, ${['ionio', 'dorico', 'frigio', 'lidio', 'misolidio', 'eolio'][nm]}; ${Object.entries(perChi).map(([c, ss]) => `${nome(c)}: ${ss.join(', ')}`).join('; ')}`)
  // ── l'orchestrazione: in ogni sezione ognuno decide se e con che cosa entra (la sua energia, il suo vuoto, la sezione);
  //    poi chi non ha ancora suonato entra dove il suo ruolo ha senso: alla fine del brano li si è sentiti tutti ──
  const PESO: Record<Strumento, number> = { cassa: 0.75, rullante: 0.65, charleston: 0.5, ride: 0.45, spazzole: 0.3, contrabbasso: 0.45, sub: 0.6, chitarra: 0.55, piano: 0.35, elettrico: 0.45, sax: 0.5, sintetico: 0.35 }
  const piano_: Strumento[][] = sez.map(S => { const su: Strumento[] = []
    for (const s of STRUMENTI) { const m = M.find(x => x.chi === orchestra[s]); const G = (k: string) => m?.gusto[k] ?? 0.5
      // entra tanto più quanto la sezione è accesa per gli strumenti forti, quanto è quieta per quelli morbidi
      const p = 0.15 + 0.7 * (1 - Math.abs(S.energia - PESO[s])) - 0.3 * G('vuoto') + 0.2 * G('densita') + (S.ruolo === 'I' || S.ruolo === 'O' ? -0.15 : 0)
      if (r() < p) su.push(s) }
    if (su.includes('contrabbasso') && su.includes('sub') && r() < 0.6) su.splice(su.indexOf(r() < 0.5 ? 'sub' : 'contrabbasso'), 1)
    if (!su.length) su.push(r() < 0.5 ? 'piano' : 'sintetico')
    return su })
  for (const s of STRUMENTI) if (!piano_.some(p => p.includes(s))) { const i = sez.findIndex(S => DOVE[s].includes(S.ruolo)); (piano_[i >= 0 ? i : sez.length - 1]).push(s) }
  // ── il tema comune: dal titolo; ogni sezione lo riprende a modo suo ──
  const motivo = Array.from(o.titolo.toLowerCase().replace(/[^a-zà-ù]/g, '') || 'tema').slice(0, 8).map(ch => ((ch.charCodeAt(0) * 7) % 5) - 2)
  const rit = Array.from({ length: 6 }, (_, i) => [1, 1, 0.5, 1.5, 2, 0.5][(hash(o.titolo) >>> (i * 3)) % 6])
  const sviluppoDi: Record<Sezione['ruolo'], string[]> = { I: ['spezzato'], A: ["com'è", 'ornato', 'trasportato'], B: ['rovesciato', 'al contrario'], S: ['ornato'], C: ['spezzato', 'allungato'], O: ['allungato'] }
  // ── suonare ──
  const beat = 60 / bpm, bar = beat * 4, tot = sez.reduce((s, x) => s + x.battute, 0) * bar, n = Math.ceil((tot + 3) * sr)
  const bat = bus(n, sr), arm = bus(n, sr), gtr = bus(n, sr), vce = bus(n, sr), syn = bus(n, sr), colpi: Opera['colpi'] = [], sezioni: Opera['sezioni'] = []
  const tonica = 36 + (hash(o.titolo + '|t') % 12), lv = swing / (1 + swing), quando = (t0: number, p: number) => t0 + beat * (Math.floor(p / 4) + [0, lv / 2, lv, (1 + lv) / 2][p % 4])
  const sintDi = new Map(M.map(m => [m.chi, strumentoDi({ chi: m.chi, gusto: m.gusto, tema: m.tema })]))
  const synth = sintDi.get(orchestra.sintetico) ?? strumentoDi({ chi: 'x', gusto: {}, tema: o.titolo })
  const visti2: Record<string, number> = {}
  let t = 0, prima: number[] = [], ultimaV = tonica + 24 + sc[4]
  for (const [si, S] of sez.entries()) { const su = new Set(piano_[si]), rs = rngDa(hash(S.nome + si) ^ o.seme), E = S.energia, t0s = t, esceTutto = S.ruolo === 'O'
    const ripresa = (visti2[S.ruolo] = (visti2[S.ruolo] ?? 0) + 1) - 1, svil = sviluppoDi[S.ruolo][ripresa % sviluppoDi[S.ruolo].length], mot = SVILUPPO[svil](motivo, rs)
    const inScala = (m: number) => sc.includes(((m - tonica) % 12 + 12) % 12), passo = (m: number, d: number) => { let x = m + d; while (!inScala(x)) x += d; return x }
    // le parti di questa sezione: k colpi distribuiti su 16 (Toussaint 2005), ruotati, quanti li decide chi suona
    const parti = new Map<Strumento, number[]>()
    const parte = (x: Strumento) => { let q = parti.get(x); if (q) return q; const m = M.find(y => y.chi === orchestra[x]), G = (k: string) => m?.gusto[k] ?? 0.5
      const base: Record<Strumento, number> = { cassa: 2 + 4 * E, rullante: 1.5 + 2 * G('temperamento') * E, charleston: 4 + 10 * G('densita') * E, ride: 3 + 6 * E, spazzole: 4, contrabbasso: 3, sub: 1.5 + 2 * E, chitarra: 2 + 8 * E * G('forza'), piano: 1.5 + 4 * G('densita') * E, elettrico: 2 + 4 * G('curiosita'), sax: 4, sintetico: 1 }
      const k = Math.max(1, Math.min(16, Math.round(base[x] + (rs() - 0.5) * 2))), rot = x === 'cassa' ? 0 : x === 'rullante' && G('ordine') > 0.45 ? -1 : Math.floor(rs() * 16)
      q = rot === -1 ? [4, 12].slice(0, Math.max(1, Math.min(2, k))) : euclide(k, rot); parti.set(x, q); return q }
    let ia = 0, ta = t, k0 = 0
    for (let b = 0; b < S.battute; b++) { const tb = t + b * bar
      while (ia < S.accordi.length - 1 && ta + S.accordi[ia].battute * bar <= tb + 1e-6) { ta += S.accordi[ia].battute * bar; ia++ }
      const acc = S.accordi[ia], prox = S.accordi[ia + 1] ?? S.accordi[0], esce = esceTutto ? Math.max(0.15, 1 - b / S.battute) : S.ruolo === 'I' ? Math.min(1, 0.4 + b / S.battute) : 1
      const pcAcc = acc.pc.map(p => p % 12), vicinoAcc = (m: number) => { let best = m, bd = 99; for (let x = m - 6; x <= m + 6; x++) if (pcAcc.includes(((x - tonica) % 12 + 12) % 12) && Math.abs(x - m) < bd) { bd = Math.abs(x - m); best = x } return best }
      const fondo = tonica + acc.grado
      // batteria: ogni parte è sua (cicli euclidei dal gusto di chi suona e dall'energia della sezione)
      if (su.has('cassa')) for (const k of parte('cassa')) { cassa(bat, quando(tb, k), 0.8 * esce, g.ride, rs); colpi.push({ t: quando(tb, k), chi: 'cassa' }) }
      if (su.has('rullante')) for (const k of parte('rullante')) { rullante(bat, quando(tb, k), (0.35 + 0.55 * g.backbeat) * esce, su.has('spazzole') ? 1 : 0, rs); colpi.push({ t: quando(tb, k), chi: 'rullante' }) }
      if (su.has('spazzole')) for (let q = 0; q < 4; q++) strisciata(bat, tb + q * beat, beat, 0.8 * esce, rs)
      if (su.has('ride')) for (const k of parte('ride')) ride(bat, quando(tb, k), (k % 4 ? 0.5 : 0.8) * esce, rs)
      if (su.has('charleston')) for (const k of parte('charleston')) charleston(bat, quando(tb, k), (k % 4 === 0 ? 0.7 : 0.45) * (0.5 + 0.5 * E) * esce, k === 14 && E > 0.7, rs)
      // basso
      if (su.has('contrabbasso')) { const opz = { punto: 0.25, brillante: 0.25, tenuta: 1.6, corpo: 110 }
        if (g.walking > 0.4) { let m = fondo; for (let q = 0; q < 4; q++) { m = q === 0 ? fondo : q === 3 ? tonica + prox.grado + (rs() < 0.5 ? 1 : -1) : rs() < 0.6 ? vicinoAcc(m + (rs() < 0.5 ? 3 : -3)) : passo(m, rs() < 0.5 ? 1 : -1); while (m > tonica + 17) m -= 12; while (m < tonica - 5) m += 12; corda(arm, quando(tb, q * 4) + 0.006, hz(m), beat * 0.92, 0.75 * esce, -0.15, opz, rs) } }
        else for (const k of [0, 6, 8]) corda(arm, quando(tb, k) + 0.006, hz(fondo), beat * (k === 6 ? 0.45 : 1.4), 0.75 * esce, -0.1, opz, rs) }
      if (su.has('sub')) for (const k of parte('sub')) sub(arm, quando(tb, k), hz(fondo), beat * 1.8, 0.7 * esce)
      // armonia: voci vicine a quelle di prima
      const v = voci(acc.pc, tonica, prima, 52, 74); prima = v
      if (su.has('piano')) for (const k of parte('piano')) v.forEach((m, j) => piano(arm, quando(tb, k) + j * 0.003, m, beat * (E > 0.55 ? 1.4 : 3.6), 0.6 * esce, 0.15 + (j - 1) * 0.08))
      if (su.has('elettrico')) for (const k of parte('elettrico')) v.forEach((m, j) => elettrico(arm, quando(tb, k) + j * 0.002, m, beat * 0.9, 0.55 * esce, 0.25))
      if (su.has('chitarra') && !(su.has('sax') === false && S.ruolo === 'S')) for (const k of parte('chitarra')) v.forEach((m, j) => corda(gtr, quando(tb, k) + j * 0.008, hz(m), beat * (E > 0.6 ? 0.45 : 0.9), 0.4 * esce, 0.35 - j * 0.12, { punto: 0.13, brillante: 0.7, tenuta: 2.5 }, rs))
      if (su.has('sintetico') && (S.ruolo === 'I' || S.ruolo === 'C' || S.ruolo === 'O')) v.slice(0, 3).forEach((m, j) => suonaNota(synth, { t: tb + j * 0.02, dur: bar * 0.95, f: hz(m), vel: 0.45 * esce, pan: (j - 1) * 0.4 }, syn.L, syn.R, sr, rs))
      // la voce: il tema (sviluppato per questa sezione), frasi col respiro; nell'assolo, una linea libera sull'accordo
      const chiCanta: Strumento | null = S.ruolo === 'S' ? (piano_[si].filter(x => ['chitarra', 'sax', 'elettrico', 'sintetico'].includes(x)).pop() ?? 'sax') : su.has('sax') ? 'sax' : su.has('sintetico') && S.ruolo === 'A' ? 'sintetico' : su.has('chitarra') && S.ruolo === 'B' ? 'chitarra' : null
      const canta = (tt: number, m: number, d: number, vv: number) => {
        if (chiCanta === 'sax') fiato(vce, tt, hz(m), d, vv, 0.05, rs)
        else if (chiCanta === 'chitarra') corda(gtr, tt, hz(m), d, vv * 0.8, 0.05, { punto: 0.12, brillante: 0.85, tenuta: 4 }, rs)
        else if (chiCanta === 'elettrico') elettrico(vce, tt, m, d, vv, 0.05)
        else if (chiCanta === 'sintetico') suonaNota(synth, { t: tt, dur: d, f: hz(m), vel: vv, pan: 0 }, syn.L, syn.R, sr, rs) }
      if (chiCanta && S.ruolo !== 'S' && b % 4 < 3) { let tt = b % 2 ? beat * 0.5 : 0, m = ultimaV
        while (tt < bar - beat * 0.5) { const st = mot[k0 % mot.length]; m = st ? passo(m, Math.sign(st)) : m; if (Math.abs(st) === 2) m = passo(m, Math.sign(st))
          const d = beat * rit[k0 % rit.length], forte = Math.abs(tt / beat - Math.round(tt / beat)) < 1e-6 && Math.round(tt / beat) % 2 === 0
          if (forte) m = vicinoAcc(m); while (m > tonica + 43) m -= 12; while (m < tonica + 22) m += 12
          if (tt + d > bar) break; canta(tb + tt, m, d * 0.95, (0.5 + 0.15 * (forte ? 1 : 0)) * esce); tt += d; k0++ }
        ultimaV = m }
      if (chiCanta && S.ruolo === 'S') { let dir = rs() < 0.5 ? 1 : -1, m = ultimaV
        for (let k = 0; k < 16; k += 2) { if ((b % 2 === 1 && k >= 12) || rs() < 0.1) continue; if (rs() < 0.25) dir = -dir
          m = k % 4 === 0 ? vicinoAcc(passo(m, dir)) : passo(m, dir); while (m > tonica + 43) { m -= 12; dir = -1 } while (m < tonica + 22) { m += 12; dir = 1 }
          canta(quando(tb, k), m, beat * 0.52, k % 4 ? 0.42 : 0.5) } ultimaV = m }
    }
    t += S.battute * bar; sezioni.push({ nome: S.nome, da: t0s, a: t, suonano: [...su] })
    descr.push(`${Math.round(t0s)}–${Math.round(t)}s ${S.nome}: ${[...su].map(s => `${s} (${nome(orchestra[s])})`).join(', ')}${chiCanta0(S, piano_[si]) ? `; il tema ${svil}` : ''}`)
  }
  if (g.distorsione > 0.2) amplificatore(gtr, Math.min(0.8, g.distorsione))
  const L = new Float32Array(n), R = new Float32Array(n); let mx = 1e-9
  for (let i = 0; i < n; i++) { L[i] = bat.L[i] * 0.75 + arm.L[i] * 0.8 + gtr.L[i] * 0.7 + vce.L[i] * 0.9 + syn.L[i] * 0.6; R[i] = bat.R[i] * 0.75 + arm.R[i] * 0.8 + gtr.R[i] * 0.7 + vce.R[i] * 0.9 + syn.R[i] * 0.6 }
  riverbero({ L, R, sr }, 0.1 + 0.2 * media('vuoto')); compressore(L, R, sr)
  for (let i = 0; i < n; i++) mx = Math.max(mx, Math.abs(L[i]), Math.abs(R[i]))
  const lim = (x: number) => { const a = Math.abs(x); return a <= 0.8 ? x : Math.sign(x) * (0.8 + 0.2 * Math.tanh((a - 0.8) / 0.2)) }
  const fz = Math.floor(1.5 * sr); for (let i = 0; i < n; i++) { const f = i > n - fz ? (n - i) / fz : 1; L[i] = lim(L[i] / mx) * 0.89 * f; R[i] = lim(R[i] / mx) * 0.89 * f }
  descr.splice(1, 0, `forma: ${sezioni.map(s => s.nome).join(' – ')}; tutti gli strumenti: ${STRUMENTI.every(s => sezioni.some(x => x.suonano.includes(s))) ? 'sì' : 'no'}`)
  return { L, R, sr, durata: n / sr, bpm, beat, descrizione: descr, sezioni, colpi, orchestra }
}
const euclide = (k: number, rot: number) => { const out: number[] = []; for (let i = 0; i < 16; i++) { const j = (i + rot) % 16; if (Math.floor(j * k / 16) !== Math.floor((j - 1 + 16) % 16 * k / 16) || (j === 0 && k > 0)) out.push(i) } return out }

/** la forma, libera: a ogni passo uno di loro propone che cosa viene dopo (riprendere il tema, contrastarlo, aprire un
 *  assolo, un ponte, un'apertura, una sospensione) e quanto dura, secondo il suo gusto; il tema deve esserci all'inizio e
 *  tornare (è quello che tiene insieme il brano), e qualcuno lo chiude. Ogni materiale ha la sua armonia, che torna con lui. */
function formaLibera(M: Musico[], g: Genoma, sc: number[], secondi: number, r: () => number): Sezione[] {
  const bar = 240 / g.bpm, voglio = secondi / bar, mat = new Map<string, Accordo[]>(), sez: Sezione[] = []
  const armonia = (x: string, b: number) => { let a = mat.get(x); if (!a) { a = progressione(g, sc, Math.min(8, b), r, ({ A: 0, B: 3, C: 5, S: 0, I: 0, O: 0 } as Record<string, number>)[x] ?? Math.floor(r() * 7)); mat.set(x, a) }
    const per = a.reduce((s, y) => s + y.battute, 0), out: Accordo[] = []; let u = 0; while (u < b - 1e-6) for (const y of a) { if (u >= b - 1e-6) break; const d = Math.min(y.battute, b - u); out.push({ ...y, battute: d }); u += d } void per; return out }
  const chi = () => M.length ? M[Math.floor(r() * M.length)] : { chi: '', gusto: {}, tema: '' } as Musico
  const NOMI: Record<Sezione['ruolo'], string[]> = { I: ['apertura', 'soglia', 'introduzione'], A: ['tema', 'ripresa', 'ritorno'], B: ['contrasto', 'ritornello', 'risposta'], S: ['assolo', 'divagazione', 'improvvisata'], C: ['ponte', 'sospensione', 'passaggio'], O: ['chiusa'] }
  const metti = (ru: Sezione['ruolo'], b: number, e: number, mx = ru === 'S' ? 'A' : ru) => { const n = sez.filter(x => x.ruolo === ru).length; sez.push({ nome: NOMI[ru][Math.min(n, NOMI[ru].length - 1)], ruolo: ru, battute: b, accordi: armonia(mx, b), energia: Math.max(0.15, Math.min(0.95, e)) }) }
  const lung = (m: Musico) => [2, 4, 8, 8, 12, 16][Math.min(5, Math.floor(((m.gusto.densita ?? 0.5) * 0.5 + (m.gusto.ostinazione ?? 0.5) * 0.3 + r() * 0.5) * 6))]
  const p0 = chi(); if (r() < 0.3 + 0.5 * (p0.gusto.vuoto ?? 0.5)) metti('I', [2, 4][Math.floor(r() * 2)], 0.3 + 0.2 * r())
  metti('A', Math.max(4, lung(p0)), 0.45 + 0.3 * (p0.gusto.temperamento ?? 0.5))
  let usate = sez.reduce((s, x) => s + x.battute, 0)
  while (usate < voglio * 0.85 && sez.length < 12) { const p = chi(), G = (k: string) => p.gusto[k] ?? 0.5, ultimo = sez[sez.length - 1].ruolo
    const w: [Sezione['ruolo'], number][] = [['A', 0.3 + G('ostinazione') * 0.6 + G('ordine') * 0.3 - (ultimo === 'A' ? 0.5 : 0)], ['B', 0.3 + G('contrasto') * 0.7 - (ultimo === 'B' ? 0.4 : 0)], ['S', 0.1 + G('novita') * 0.7 + G('curiosita') * 0.3 - (ultimo === 'S' ? 0.5 : 0)], ['C', 0.1 + G('vuoto') * 0.5 + G('complessita') * 0.3 - (ultimo === 'C' ? 0.5 : 0)]]
    let x = r() * w.reduce((s, y) => s + Math.max(0.02, y[1]), 0), ru: Sezione['ruolo'] = 'A'; for (const [k, v] of w) if ((x -= Math.max(0.02, v)) <= 0) { ru = k; break }
    const e = ru === 'C' ? 0.25 + 0.3 * r() : ru === 'S' ? 0.6 + 0.3 * G('temperamento') : 0.4 + 0.5 * G('temperamento') * r() + 0.2 * (usate / voglio)
    metti(ru, lung(p), e); usate += sez[sez.length - 1].battute }
  // il tema torna almeno una volta prima della fine
  if (sez.filter(s => s.ruolo === 'A').length < 2) metti('A', 8, 0.65)
  const pc = chi(); metti('O', (pc.gusto.vuoto ?? 0.5) > 0.5 ? 4 : 2, 0.45, r() < 0.6 ? 'A' : 'B')
  return sez
}
const chiCanta0 = (S: Sezione, p: Strumento[]) => S.ruolo !== 'S' && (p.includes('sax') || p.includes('sintetico') || p.includes('chitarra'))
