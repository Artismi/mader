// Un reel di prova: la canzone di un indirizzo e la sua figura di Chladni (lastra di vetro, linee nodali delle due note
// più forti sopra i 250 Hz), sabbia che si sposta più in fretta quando la musica spinge.
// Uso (da mader/): npx esbuild apps/artista/scripts/reel.ts --bundle --platform=node --format=esm --outfile=/tmp/reel.mjs
//   node /tmp/reel.mjs <cartella> musica/1653   → <cartella>/audio.wav e frames.raw (160×160 grigio, 30 fps), poi:
//   ffmpeg -f rawvideo -pix_fmt gray -s 160x160 -r 30 -i frames.raw -i audio.wav -vf scale=1080:1080 -shortest reel.mp4
import { suonaCanzone } from '../../../src/lib/studio-agent/suono/canzone'
import { wavDi } from '../../../src/lib/studio-agent/suono/insieme'
import { picchi, MATERIALI, type Lastra } from '../../../src/lib/studio-agent/suono/figura'
import { spostamento } from '../../../src/lib/studio-agent/suono/potenza'
import { writeFileSync, openSync, writeSync, closeSync } from 'node:fs'
const [dir, ind] = process.argv.slice(2), SEC = 30, FPS = 30, N = 160
const B = suonaCanzone(ind, SEC); writeFileSync(`${dir}/audio.wav`, wavDi({ ...B } as any)); console.log(B.descrizione.join('\n'))
const P: Lastra = { materiale: MATERIALI.vetro, lato: 0.3, spessore: 0.002, eccitazione: [0.37, 0.41] }
const cache = new Map<number, Float64Array>(), campo = (f: number) => { const k = Math.round(f); let s = cache.get(k); if (!s) { s = spostamento(P, k, N); let mx = 1e-30; for (const v of s) mx = Math.max(mx, Math.abs(v)); for (let i = 0; i < s.length; i++) s[i] /= mx; cache.set(k, s) } return s }
const sabbia = new Float32Array(N * N).fill(0.3), fd = openSync(`${dir}/frames.raw`, 'w'), img = new Uint8Array(N * N), w = new Float64Array(N * N)
for (let f = 0; f < SEC * FPS; f++) { const t = f / FPS + 0.05
  // sotto i 250 Hz (cassa, basso) la lastra risponde col solo primo modo: niente figura, quindi si guardano le voci sopra
  const ps = picchi(B.L, B.R, B.sr, t, 8).filter(p => p.f > 250).slice(0, 2); w.fill(0)
  for (const p of ps) { const s = campo(p.f); for (let i = 0; i < w.length; i++) w[i] += p.a * s[i] }
  let mx = 1e-30; for (const v of w) mx = Math.max(mx, Math.abs(v))
  let rms = 0; const i0 = Math.floor(t * B.sr); for (let i = i0; i < i0 + 1470 && i < B.L.length; i++) rms += B.L[i] ** 2; rms = Math.sqrt(rms / 1470)
  const k = ps.length ? Math.min(0.6, 0.1 + 4 * rms) : 0.02 // la sabbia corre quando la musica spinge
  for (let i = 0; i < N * N; i++) { const nodo = Math.exp(-((w[i] / mx / 0.06) ** 2)); sabbia[i] += k * (nodo - sabbia[i]); img[i] = Math.round(255 * Math.min(1, sabbia[i])) }
  writeSync(fd, img) }
closeSync(fd); console.log('campi diversi', cache.size)
