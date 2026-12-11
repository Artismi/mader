// Prove di suono/canzone.ts. Soglie fissate PRIMA di misurare (11 dicembre 2026), da non allargare.
//  C1 stessi bit: lo stesso indirizzo dà la stessa canzone, bit per bit.
//  C2 in potenza c'è tutto: su 300 indirizzi ogni gene in [0,1] scende sotto 0,1 e sale sopra 0,9; il tempo va sotto 80 e
//     sopra 185 bpm; lo swing supera 1,8; ci sono frasi di 8, 16 e 32 battute; il ritmo armonico va sotto 0,4 e sopra 1,6.
//  C3 il sassofono (aggiunta il 11/12, soglie fissate prima): a 147, 220, 330 e 440 Hz la nota tenuta 1 s ha la
//     fondamentale (il primo picco forte, sopra il 20 % del massimo) entro il 2 %; suona (RMS fra 0,3 e 0,9 s > 0,01);
//     non esplode (niente NaN, picco < 5).
import { leggiCanzone, suonaCanzone, fiato } from '../../../src/lib/studio-agent/suono/canzone'
import { picchi } from '../../../src/lib/studio-agent/suono/figura'
let rosse = 0; const esito = (n: string, ok: boolean, m: string) => { console.log(`${ok ? 'VERDE' : 'ROSSA'} ${n}: ${m}`); if (!ok) rosse++ }
{ const a = suonaCanzone('musica/5', 8, 22050), b = suonaCanzone('musica/5', 8, 22050); let ug = a.L.length === b.L.length
  for (let i = 0; ug && i < a.L.length; i++) if (a.L[i] !== b.L[i] || a.R[i] !== b.R[i]) ug = false; esito('C1 stessi bit', ug, ug ? 'identici' : 'diversi') }
{ const gs = Array.from({ length: 300 }, (_, i) => leggiCanzone(`musica/${i}`).genoma), mn = (k: string) => Math.min(...gs.map(g => (g as any)[k])), mx = (k: string) => Math.max(...gs.map(g => (g as any)[k]))
  const unit = ['backbeat', 'ride', 'walking', 'estensioni', 'distorsione', 'loop', 'contrasto', 'assoli', 'sincope'], male = unit.filter(k => !(mn(k) < 0.1 && mx(k) > 0.9))
  const ok = !male.length && mn('bpm') < 80 && mx('bpm') > 185 && mx('swing') > 1.8 && [8, 16, 32].every(f => gs.some(g => g.frase === f)) && mn('ritmoArmonico') < 0.4 && mx('ritmoArmonico') > 1.6
  esito('C2 in potenza', ok, `bpm ${mn('bpm')}–${mx('bpm')}, swing fino a ${mx('swing').toFixed(2)}, ritmo armonico ${mn('ritmoArmonico').toFixed(2)}–${mx('ritmoArmonico').toFixed(2)}${male.length ? ', stretti: ' + male.map(k => `${k} ${mn(k).toFixed(2)}–${mx(k).toFixed(2)}`).join(', ') : ''}`) }
{ const sr = 44100, esiti: string[] = []; let ok = true
  for (const f of [147, 220, 330, 440]) { const B = { L: new Float32Array(sr * 1.3), R: new Float32Array(sr * 1.3), sr }; let s = 0; fiato(B, 0.05, f, 1, 0.7, 0, (() => { let z = 12345; return () => ((z = Math.imul(z, 1103515245) + 12345 >>> 0) / 4294967296) })())
    let pk = 0, nan = false, rms = 0, c = 0; for (let i = 0; i < B.L.length; i++) { const v = B.L[i] + B.R[i]; if (!Number.isFinite(v)) nan = true; pk = Math.max(pk, Math.abs(v)); if (i > 0.3 * sr && i < 0.9 * sr) { rms += v * v; c++ } } rms = Math.sqrt(rms / c)
    const p = picchi(B.L, B.R, sr, 0.6, 32, 8192), mx = Math.max(...p.map(x => x.a)), f0 = Math.min(...p.filter(x => x.a > 0.2 * mx).map(x => x.f)); void s
    const buona = !nan && pk < 5 && rms > 0.01 && Math.abs(f0 - f) / f <= 0.02; ok &&= buona; esiti.push(`${f}→${f0.toFixed(1)} Hz rms ${rms.toFixed(3)}`) }
  esito('C3 sassofono', ok, esiti.join('; ')) }
console.log(rosse ? `${rosse} rosse` : 'tutte verdi'); if (rosse) process.exitCode = 1
