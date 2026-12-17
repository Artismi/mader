// Dopo la build: l'elenco dei file che il service worker tiene da subito (sw.js), così la versione web
// funziona senza rete dalla seconda apertura. Le texture e Whisper (grandi) si tengono quando si usano.
import { readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, relative, resolve, dirname, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
const out = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'out')
const xs = []
const giro = d => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) giro(p); else xs.push('/' + relative(out, p).split(sep).join('/')) } }
for (const d of ['_next', 'offline/caratteri', 'fonts', 'vendor/ort', 'stateyour', 'forme', 'lessico', 'copibolo']) { try { giro(join(out, d)) } catch { /* manca */ } }
xs.push('/models/u2netp.onnx')
mkdirSync(join(out, 'offline'), { recursive: true })
writeFileSync(join(out, 'offline', 'precache.json'), JSON.stringify(xs.filter(x => !x.endsWith('.map'))))
console.log(`[precache] ${xs.length} file`)
