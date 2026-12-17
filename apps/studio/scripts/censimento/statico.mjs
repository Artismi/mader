// Impacchetta statico.ts con esbuild (fabric e il resto del browser sono finti) e lo esegue.
// Uso: node scripts/censimento/statico.mjs > censimento-statico.json
import { build } from 'esbuild'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const qui = path.dirname(fileURLToPath(import.meta.url))
const SRC = path.resolve(qui, '../../../../src')
const out = path.join(qui, '.statico.cjs')

// moduli del browser che i cataloghi importano ma non usano per descriversi
const finto = {
  name: 'finto',
  setup(b) {
    b.onResolve({ filter: /^(fabric|perfect-freehand|three|three\/.*|@react-three\/.*)$/ }, a => ({ path: a.path, namespace: 'finto' }))
    b.onLoad({ filter: /.*/, namespace: 'finto' }, () => ({
      contents: `class B { constructor() {} }
        const P = new Proxy(B, { get: (t, k) => (k === 'prototype' ? t.prototype : k === Symbol.hasInstance ? () => false : P), apply: () => P, construct: () => new B() });
        const nomi = ['default','filters','PencilBrush','BaseBrush','SprayBrush','CircleBrush','PatternBrush','Canvas','StaticCanvas','Path','Image','FabricImage','Rect','Circle','Ellipse','Triangle','Group','ActiveSelection','FabricObject','Object','Point','util','Shadow','Gradient','Pattern','Textbox','IText','Text','Polygon','Polyline','Line','classRegistry','config','Control','controlsUtils','loadSVGFromString','getStroke','Color','Matrix','Intersection'];
        for (const n of nomi) Object.defineProperty(exports, n, { get: () => P, enumerable: true });`,
      loader: 'js',
    }))
  },
}

await build({
  entryPoints: [path.join(qui, 'statico.ts')],
  bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'error',
  alias: { '@': SRC }, plugins: [finto], nodePaths: [path.resolve(qui, '../../node_modules')],
  define: { __SRC__: JSON.stringify(SRC) },
  external: ['node:*'],
})
process.stdout.write(execFileSync(process.execPath, [out], { maxBuffer: 1 << 28 }))
