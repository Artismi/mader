// prova: ogni numero viene dal cervello di chi agisce (anche oltre il 24°), e impara dall'esito. npx tsx scripts/prova-agire.mts
import { sorgente, registraCopibolo, entraOra } from '../src/lib/studio-agent/mind/agire'
import { registra } from '../src/lib/studio-agent/mind/individuo'
let s = 7; const caso = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
const casa: Record<string, unknown> = {}; registraCopibolo(casa as never)
const a = { bisogni: {} as Record<string, number> }; registra('a', a as never)
const media = (xs: number[]) => xs.reduce((t, x) => t + x, 0) / xs.length
let ok = true
const A = sorgente(caso)
// prima: uniforme come il caso
const prima = A.agisce('a', 'prova', 'mela', () => Array.from({ length: 2000 }, A.r))
console.log('prima, media', media(prima).toFixed(3)); if (Math.abs(media(prima) - 0.5) > 0.05) ok = false
// impara: l'esito premia i numeri alti, anche quelli oltre il 24°
for (let i = 0; i < 400; i++) A.agisce('a', 'prova', 'mela', () => Array.from({ length: 60 }, A.r), xs => media(xs.slice(24)))
const dopo = A.agisce('a', 'prova', 'mela', () => Array.from({ length: 60 }, A.r))
console.log('dopo, media numeri 25–60', media(dopo.slice(24)).toFixed(3)); if (media(dopo.slice(24)) < 0.65) ok = false
// fuori: agisce Copibolo, non 'a'
console.log('fuori agisce', A.chi()); if (A.chi() !== 'copibolo') ok = false
const fuori = Array.from({ length: 2000 }, A.r); console.log('Copibolo, media', media(fuori).toFixed(3)); if (Math.abs(media(fuori) - 0.5) > 0.06) ok = false
// entra/esci senza blocco
const esci = entraOra('a', 'prova', 'mela'); const dentro = A.chi(); esci(0.5)
console.log('entraOra:', dentro, '→', A.chi()); if (dentro !== 'a' || A.chi() !== 'copibolo') ok = false
// Copibolo ha un cervello suo, salvato nello stato
console.log('stato di Copibolo:', Object.keys((casa.copibolo ?? {}) as object).join(', '))
console.log(ok ? 'tutto bene' : 'QUALCOSA NON VA')
