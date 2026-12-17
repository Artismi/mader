// Creative OS Studio: copia dal codice di Creative OS (../../src) tutto quello che serve
// al software di grafica, seguendo gli import a partire dai punti d'ingresso.
// Quello che appartiene alla città (menti, cervelli, giornate) non si copia: al suo posto
// vanno i moduli neutri di senza-citta/, così gli strumenti lavorano per chi li usa.
// Uso: node scripts/sync.mjs (gira da solo prima di dev e build)
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const app = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const repo = resolve(app, '..', '..')
const src = join(repo, 'src')
const stubs = join(app, 'senza-citta')

// i punti d'ingresso: l'editor, la bottega (strumenti, generatori, modelli) e la sidebar
const ENTRATE = [
  'components/studio/creative-studio.tsx',
  'components/studio/canvas-error-boundary.tsx',
  'components/studio/bottega/BottegaPanel.tsx',
  'components/studio/bottega/ModelliPanel.tsx',
  'components/layout/SidebarContext.tsx',
]

// moduli sostituiti (relativi a src/, senza estensione) → file in senza-citta/
const sostituti = new Map()
;(function scan(d) {
  for (const f of readdirSync(d)) {
    const p = join(d, f)
    if (statSync(p).isDirectory()) scan(p)
    else if (/\.tsx?$/.test(f)) sostituti.set(relative(stubs, p).split(sep).join('/').replace(/\.tsx?$/, ''), p)
  }
})(stubs)

const EXT = ['', '.ts', '.tsx', '.js', '.mjs', '/index.ts', '/index.tsx']
function risolvi(da, spec) {
  let base
  if (spec.startsWith('@/')) base = join(src, spec.slice(2))
  // un modulo senza città sta al posto del suo originale: i suoi import relativi partono da lì
  else if (spec.startsWith('.')) base = resolve(da.startsWith(stubs + sep) ? join(src, relative(stubs, dirname(da))) : dirname(da), spec)
  else return null
  const rel = relative(src, base).split(sep).join('/')
  if (sostituti.has(rel)) return { stub: rel }
  if (sostituti.has(rel.replace(/\/index$/, ''))) return { stub: rel.replace(/\/index$/, '') }
  for (const e of EXT) { const c = base + e; if (existsSync(c) && statSync(c).isFile()) return { file: c } }
  return null
}

const visti = new Set(), usatiStub = new Set(), pacchetti = new Set(), mancanti = []
const pila = ENTRATE.map(e => join(src, e))
const RE = /(?:import|export)\s(?:[^'"]*?\sfrom\s*)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|new URL\(\s*['"]([^'"]+)['"]\s*,\s*import\.meta\.url/g
while (pila.length) {
  const f = pila.pop()
  if (visti.has(f)) continue
  if (!existsSync(f)) { mancanti.push(relative(repo, f)); continue }
  visti.add(f)
  const t = readFileSync(f, 'utf8')
  for (const m of t.matchAll(RE)) {
    const s = m[1] || m[2] || m[3]
    const r = risolvi(f, s)
    if (r?.stub) {
      if (!usatiStub.has(r.stub)) { usatiStub.add(r.stub); pila.push(sostituti.get(r.stub)) }
    } else if (r?.file) pila.push(r.file)
    else if (!s.startsWith('.') && !s.startsWith('@/')) pacchetti.add(s.startsWith('@') ? s.split('/').slice(0, 2).join('/') : s.split('/')[0])
    else mancanti.push(`${relative(repo, f)} → ${s}`)
  }
}

// cartelle generate: si rifanno da capo a ogni sync
const DST = join(app, 'src')
for (const d of ['components', 'lib']) rmSync(join(DST, d), { recursive: true, force: true })
let n = 0
for (const f of visti) {
  const dentroStub = f.startsWith(stubs + sep)
  const rel = dentroStub ? relative(stubs, f) : relative(src, f)
  const to = join(DST, rel)
  mkdirSync(dirname(to), { recursive: true })
  cpSync(f, to)
  n++
}
// i JSON e i worker importati con new URL restano accanto ai loro moduli
writeFileSync(join(DST, 'lib', '.sincronizzato'), `Copiato da ../../src con scripts/sync.mjs: non modificare qui.\n`)
mkdirSync(join(DST, 'components'), { recursive: true })
writeFileSync(join(DST, 'components', '.sincronizzato'), `Copiato da ../../src con scripts/sync.mjs: non modificare qui.\n`)

// le risorse servite al browser (texture, elementi, caratteri, scontorno)
const pub = join(app, 'public')
const risorsa = (from, to) => { if (existsSync(from)) cpSync(from, join(pub, to), { recursive: true, force: false, errorOnExist: false }) }
for (const d of ['assets', 'fonts']) risorsa(join(repo, 'public', d), d)
// il simulatore di stateyour (cosmo, atomi, rocce) e le forme del disegno: stanno nell'app dell'artista
for (const d of ['stateyour', 'forme']) risorsa(join(repo, 'apps', 'artista', 'public', d), d)
// i caratteri delle ricette del laboratorio (genera/fonts.ts li cerca in /fonts)
risorsa(join(repo, 'apps', 'artista', 'public', 'fonts'), 'fonts')
// il lessico che gli strumenti usano per le parole (generi, concetti, inglese)
for (const f of ['lessico.json', 'inglese.json', 'generi.json', 'LICENZA-Wikipedia.txt']) risorsa(join(repo, 'public', 'lessico', f), `lessico/${f}`)
// il sapere di Copibolo (scripts/sapere-copibolo.mjs): sempre l'ultimo, anche se ce n'è già uno
if (existsSync(join(repo, 'public', 'copibolo'))) cpSync(join(repo, 'public', 'copibolo'), join(pub, 'copibolo'), { recursive: true, force: true })
// i pack della libreria (scheda «Pack»): si copiano se ci sono, altrimenti un elenco vuoto (niente 404)
risorsa(join(repo, 'public', 'library'), 'library')
if (!existsSync(join(pub, 'library', 'manifest.json'))) {
  mkdirSync(join(pub, 'library'), { recursive: true })
  writeFileSync(join(pub, 'library', 'manifest.json'), JSON.stringify({ cats: [], packs: [], items: [] }))
}
const vendor = (from, to) => {
  const a = join(app, 'node_modules', from), b = join(pub, to)
  if (!existsSync(a)) return
  mkdirSync(dirname(b), { recursive: true })
  if (!existsSync(b) || statSync(b).size !== statSync(a).size) cpSync(a, b)
}
for (const f of ['ort-wasm-simd-threaded.wasm', 'ort-wasm-simd-threaded.mjs']) vendor(`onnxruntime-web/dist/${f}`, `vendor/ort/${f}`)
vendor('@rmbg/model-u2netp/u2netp.onnx', 'models/u2netp.onnx')

console.log(`[sync] ${n} file (${usatiStub.size} senza città: ${[...usatiStub].sort().join(', ')})`)
const pj = JSON.parse(readFileSync(join(app, 'package.json'), 'utf8'))
const dich = new Set([...Object.keys(pj.dependencies ?? {}), ...Object.keys(pj.devDependencies ?? {})])
const BUILTIN = new Set(['react', 'react-dom', 'next', 'node:fs', 'fs', 'path', 'crypto'])
const senza = [...pacchetti].filter(p => !dich.has(p) && !BUILTIN.has(p) && !p.startsWith('node:'))
if (senza.length) console.warn('[sync] pacchetti usati ma non in package.json:', senza.join(' '))
if (mancanti.length) console.warn('[sync] import non risolti:\n  ' + mancanti.join('\n  '))
