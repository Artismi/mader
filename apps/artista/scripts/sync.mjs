// Copia dal codice di Creative OS i pezzi che servono all'app autonoma.
// Uso: node scripts/sync.mjs (dalla cartella apps/artista). Non tocca transport.ts locale.
import { cpSync, mkdirSync, rmSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const app = join(here, '..')
const root = join(app, '..', '..', 'src')
const copy = (from, to, filter) => { mkdirSync(dirname(join(app, to)), { recursive: true }); cpSync(join(root, from), join(app, to), { recursive: true, filter }) }

const agentDst = join(app, 'src/lib/studio-agent')
for (const d of ['core', 'eyes', 'hands', 'mind', 'reader', 'voice', 'suono']) { rmSync(join(agentDst, d), { recursive: true, force: true }); copy(`lib/studio-agent/${d}`, `src/lib/studio-agent/${d}`) }
copy('lib/studio-agent/day.ts', 'src/lib/studio-agent/day.ts')
copy('lib/studio-agent/server/web.ts', 'src/lib/studio-agent/server/web.ts')
copy('components/studio-agent/StudioAgent.tsx', 'src/components/studio-agent/StudioAgent.tsx')
copy('components/studio/genera', 'src/components/studio/genera')
for (const f of ['catalog.ts', 'gl.ts', 'render.ts', 'shaders.ts', 'engine.ts', 'text-styles.ts']) copy(`components/studio/fx/${f}`, `src/components/studio/fx/${f}`)
// il motore di impaginazione del software (stili, impaginazioni, ornamenti) e i caratteri che usa
copy('components/studio/compose', 'src/components/studio/compose')
for (const f of ['font-loader.ts', 'font-catalog.ts', 'font-local.ts', 'texture-library.ts']) copy(`components/studio/libraries/${f}`, `src/components/studio/libraries/${f}`)
copy('lib/design/compose-spec.ts', 'src/lib/design/compose-spec.ts')
if (!existsSync(join(app, 'src/lib/studio-agent/transport.ts'))) console.warn('manca src/lib/studio-agent/transport.ts (versione browser)')
console.log('sincronizzato')
// i filtri WebGL del software (scritti per Fabric): girano col nostro esecutore, Fabric lo sostituisce una base minima
{
  const { readFileSync, writeFileSync, mkdirSync } = await import('node:fs')
  const dove = new URL('../src/components/studio/extensions/filters/', import.meta.url)
  mkdirSync(dove, { recursive: true })
  for (const f of ['shared-utils.ts', 'optical-filters.ts', 'motion-filters.ts', 'style-filters.ts', 'texture-filters.ts']) {
    const t = readFileSync(new URL(`../../../src/components/studio/extensions/filters/${f}`, import.meta.url), 'utf8').replace("import * as fabric from 'fabric'", "import * as fabric from './fabric-base'")
    writeFileSync(new URL(f, dove), t)
  }
  writeFileSync(new URL('fabric-base.ts', dove), "/* eslint-disable */\n/* base minima al posto di Fabric: i filtri qui servono solo come shader */\n// eslint-disable-next-line @typescript-eslint/no-explicit-any\nexport const filters = { BaseFilter: class<T = any> { declare _t?: T; [k: string]: any; applyTo(..._a: any[]): any {} } }\nexport const classRegistry = { setClass: (..._a: unknown[]) => {} }\n")
}
