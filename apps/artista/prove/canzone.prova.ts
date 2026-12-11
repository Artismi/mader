// Prove di suono/canzone.ts. Soglie fissate PRIMA di misurare (11 dicembre 2026), da non allargare.
//  C1 stessi bit: lo stesso indirizzo dà la stessa canzone, bit per bit.
//  C2 in potenza c'è tutto: su 300 indirizzi ogni gene in [0,1] scende sotto 0,1 e sale sopra 0,9; il tempo va sotto 80 e
//     sopra 185 bpm; lo swing supera 1,8; ci sono frasi di 8, 16 e 32 battute; il ritmo armonico va sotto 0,4 e sopra 1,6.
import { leggiCanzone, suonaCanzone } from '../../../src/lib/studio-agent/suono/canzone'
let rosse = 0; const esito = (n: string, ok: boolean, m: string) => { console.log(`${ok ? 'VERDE' : 'ROSSA'} ${n}: ${m}`); if (!ok) rosse++ }
{ const a = suonaCanzone('musica/5', 8, 22050), b = suonaCanzone('musica/5', 8, 22050); let ug = a.L.length === b.L.length
  for (let i = 0; ug && i < a.L.length; i++) if (a.L[i] !== b.L[i] || a.R[i] !== b.R[i]) ug = false; esito('C1 stessi bit', ug, ug ? 'identici' : 'diversi') }
{ const gs = Array.from({ length: 300 }, (_, i) => leggiCanzone(`musica/${i}`).genoma), mn = (k: string) => Math.min(...gs.map(g => (g as any)[k])), mx = (k: string) => Math.max(...gs.map(g => (g as any)[k]))
  const unit = ['backbeat', 'ride', 'walking', 'estensioni', 'distorsione', 'loop', 'contrasto', 'assoli', 'sincope'], male = unit.filter(k => !(mn(k) < 0.1 && mx(k) > 0.9))
  const ok = !male.length && mn('bpm') < 80 && mx('bpm') > 185 && mx('swing') > 1.8 && [8, 16, 32].every(f => gs.some(g => g.frase === f)) && mn('ritmoArmonico') < 0.4 && mx('ritmoArmonico') > 1.6
  esito('C2 in potenza', ok, `bpm ${mn('bpm')}–${mx('bpm')}, swing fino a ${mx('swing').toFixed(2)}, ritmo armonico ${mn('ritmoArmonico').toFixed(2)}–${mx('ritmoArmonico').toFixed(2)}${male.length ? ', stretti: ' + male.map(k => `${k} ${mn(k).toFixed(2)}–${mx(k).toFixed(2)}`).join(', ') : ''}`) }
console.log(rosse ? `${rosse} rosse` : 'tutte verdi'); if (rosse) process.exitCode = 1
