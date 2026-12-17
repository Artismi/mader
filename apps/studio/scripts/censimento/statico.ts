/**
 * Censimento statico dello Studio: legge dai cataloghi del codice tutto quello che l'utente può usare
 * (strumenti, comandi, menù, schede, effetti con varianti e regolazioni, look, generatori, ricette, pennelli,
 * ritocco, Laboratorio, filtri) e cerca nei .tsx tutti i controlli scritti nell'interfaccia.
 * Scrive un JSON su stdout. Si lancia con `node scripts/censimento/fai.mjs` (lo impacchetta esbuild).
 */
import * as fs from 'node:fs'
import * as path from 'node:path'
import { STRUMENTI, GRUPPI_STRUMENTI, COMANDI, VOCI_MENU, SCHEDE_LIBRERIA, FAMIGLIE_EFFETTI } from '@/components/studio/nomi'
import { ADJUST_GROUPS, CURVES, GRADE_ZONES, HSL_BANDS, LOOKS, FX_DEFS, BLENDS } from '@/components/studio/fx/catalog'
import { TEXT_STYLES } from '@/components/studio/fx/text-styles'
import { GRUPPI_GENERATORI } from '@/components/studio/bottega/generatori'
import { REGOLE_ORNATO } from '@/components/studio/bottega/regolazioni'
import { MODELLI, ARTI } from '@/components/studio/bottega/modelli'
import { RECIPES, TONES, FORMATS } from '@/components/studio/genera/recipes'
import { BRUSH_TYPES } from '@/components/studio/libraries/brush-library'
import { useLabStore } from '@/components/studio/hooks/use-lab-store'

declare const __SRC__: string

export interface Voce {
  id: string            // unico: area:chiave
  area: string          // es. 'Effetti', 'Menù', 'Pennelli'
  gruppo?: string       // famiglia / menù / scheda
  nome: string          // come lo vede l'utente
  tipo: string          // strumento, comando, effetto, variante, regolazione, preset, …
  dove: string          // file del catalogo
  serve?: string
  extra?: Record<string, unknown>
}

const V: Voce[] = []
const metti = (v: Voce) => V.push(v)

// ── strumenti, comandi, menù, schede
for (const g of GRUPPI_STRUMENTI) for (const id of g.strumenti) {
  const s = STRUMENTI[id]
  metti({ id: `strumento:${id}`, area: 'Strumenti', gruppo: g.nome, nome: s.nome, tipo: 'strumento', dove: 'nomi.ts', serve: s.serve, extra: { tasto: s.tasto } })
}
for (const [id, s] of Object.entries(STRUMENTI)) if (!GRUPPI_STRUMENTI.some(g => (g.strumenti as string[]).includes(id)))
  metti({ id: `strumento:${id}`, area: 'Strumenti', gruppo: '(fuori dalla barra)', nome: s.nome, tipo: 'strumento', dove: 'nomi.ts', serve: s.serve })
for (const [id, s] of Object.entries(COMANDI))
  metti({ id: `comando:${id}`, area: 'Comandi', nome: s.nome, tipo: 'comando', dove: 'nomi.ts', serve: s.serve, extra: { tasto: (s as { tasto?: string }).tasto } })
for (const [id, s] of Object.entries(VOCI_MENU))
  metti({ id: `menu:${id}`, area: 'Menù', nome: s.nome, tipo: 'voce di menù', dove: 'nomi.ts', serve: s.serve, extra: { tasto: (s as { tasto?: string }).tasto } })
for (const [id, s] of Object.entries(SCHEDE_LIBRERIA))
  metti({ id: `libreria:${id}`, area: 'Libreria', nome: s.nome, tipo: 'scheda', dove: 'nomi.ts', serve: s.serve })

// ── effetti (motore WebGL, fx/catalog.ts)
for (const d of FX_DEFS) {
  const fam = FAMIGLIE_EFFETTI[d.cat]?.nome ?? d.cat
  metti({ id: `fx:${d.id}`, area: 'Effetti', gruppo: fam, nome: d.label, tipo: 'effetto', dove: 'fx/catalog.ts', serve: d.hint,
    extra: { animato: !!d.animated, senzaIntensita: !!d.noAmount, regolazioni: d.params.length, varianti: d.variants.length } })
  for (const p of d.params) metti({ id: `fx:${d.id}:p:${p.key}`, area: 'Effetti', gruppo: `${fam} › ${d.label}`, nome: p.label, tipo: 'regolazione', dove: 'fx/catalog.ts',
    extra: { chiave: p.key, controllo: p.type, ...(p.type === 'range' ? { min: p.min, max: p.max } : {}), ...(p.type === 'select' ? { scelte: p.options } : {}) } })
  for (const va of d.variants) metti({ id: `fx:${d.id}:v:${va.id}`, area: 'Effetti', gruppo: `${fam} › ${d.label}`, nome: va.label, tipo: 'variante', dove: 'fx/catalog.ts', extra: { p: va.p } })
}
for (const g of ADJUST_GROUPS) for (const a of g.items)
  metti({ id: `regola:${a.key}`, area: 'Regolazioni foto', gruppo: g.label, nome: a.label, tipo: 'regolazione', dove: 'fx/catalog.ts', extra: { chiave: a.key, min: a.min, max: a.max } })
CURVES.forEach((c, i) => metti({ id: `curva:${i}`, area: 'Regolazioni foto', gruppo: 'Curve', nome: c, tipo: 'preset', dove: 'fx/catalog.ts' }))
GRADE_ZONES.forEach((z: { id?: string; label?: string } | unknown, i) => metti({ id: `zona:${i}`, area: 'Regolazioni foto', gruppo: 'Viraggio per zone', nome: (z as { label?: string }).label ?? String(i), tipo: 'regolazione', dove: 'fx/catalog.ts' }))
HSL_BANDS.forEach((b: { label?: string } | unknown, i) => metti({ id: `hsl:${i}`, area: 'Regolazioni foto', gruppo: 'Colore per colore', nome: (b as { label?: string }).label ?? String(i), tipo: 'regolazione', dove: 'fx/catalog.ts' }))
for (const l of LOOKS) metti({ id: `look:${l.id}`, area: 'Look foto', gruppo: l.family, nome: l.label, tipo: 'preset', dove: 'fx/catalog.ts', extra: { regolazioni: Object.keys(l.adjust) } })
BLENDS.forEach((b, i) => metti({ id: `fusione-fx:${i}`, area: 'Effetti', gruppo: 'Fusione degli effetti', nome: b, tipo: 'scelta', dove: 'fx/catalog.ts' }))
for (const t of TEXT_STYLES as { id: string; label?: string; name?: string }[])
  metti({ id: `stile-testo:${t.id}`, area: 'Stili di testo', nome: t.label ?? t.name ?? t.id, tipo: 'preset', dove: 'fx/text-styles.ts' })

// ── generatori, modelli, ricette
for (const g of GRUPPI_GENERATORI) for (const v of g.voci)
  metti({ id: `gen:${v.id}`, area: 'Generatori', gruppo: g.nome + (g.altri ? ' (altri)' : ''), nome: v.nome, tipo: 'generatore', dove: 'bottega/generatori.ts', serve: v.serve })
for (const gr of REGOLE_ORNATO) for (const r of gr.regole)
  metti({ id: `ornato:${r.chiave ?? r.nome}`, area: 'Generatori', gruppo: `Regolazioni ornamenti › ${gr.gruppo}`, nome: r.nome, tipo: 'regolazione', dove: 'bottega/regolazioni.ts' })
for (const m of MODELLI as { id: string; nome?: string; label?: string }[])
  metti({ id: `modello:${m.id}`, area: 'Modelli', nome: m.nome ?? m.label ?? m.id, tipo: 'modello', dove: 'bottega/modelli.ts' })
for (const [id, a] of Object.entries(ARTI)) metti({ id: `arte:${id}`, area: 'Modelli', gruppo: 'Arte dentro le tavole', nome: a.label, tipo: 'preset', dove: 'bottega/modelli.ts' })
for (const rc of RECIPES as { id: string; label?: string; name?: string; cat: string; params: { key: string; label?: string }[] }[]) {
  metti({ id: `ricetta:${rc.id}`, area: 'Effetti speciali', gruppo: rc.cat, nome: rc.label ?? rc.name ?? rc.id, tipo: 'generatore', dove: 'genera/recipes.ts', extra: { regolazioni: rc.params.length } })
  for (const p of rc.params) metti({ id: `ricetta:${rc.id}:p:${p.key}`, area: 'Effetti speciali', gruppo: `${rc.cat} › ${rc.label ?? rc.id}`, nome: p.label ?? p.key, tipo: 'regolazione', dove: 'genera/recipes.ts' })
}
for (const t of TONES) metti({ id: `tono:${t.id}`, area: 'Effetti speciali', gruppo: 'Toni', nome: t.label, tipo: 'preset', dove: 'genera/recipes.ts' })
for (const f of FORMATS as { id: string; label?: string }[]) metti({ id: `formato-ricetta:${f.id}`, area: 'Effetti speciali', gruppo: 'Formati', nome: f.label ?? f.id, tipo: 'scelta', dove: 'genera/recipes.ts' })

// ── pennelli, ritocco, Laboratorio
for (const [k, id] of Object.entries(BRUSH_TYPES)) metti({ id: `pennello:${id}`, area: 'Pennelli', nome: id, tipo: 'pennello', dove: 'libraries/brush-library.ts', extra: { costante: k } })
for (const t of ['clone', 'heal', 'dodge', 'burn', 'smudge', 'blur', 'sharpen', 'mask-hide', 'mask-show', 'wand'])
  metti({ id: `ritocco:${t}`, area: 'Ritocco', nome: t, tipo: 'strumento', dove: 'image/retouch.ts' })
const lab = useLabStore.getState() as unknown as Record<string, unknown>
for (const [k, v] of Object.entries(lab)) if (typeof v !== 'function')
  metti({ id: `lab:${k}`, area: 'Laboratorio', gruppo: k.replace(/([A-Z].*)$/, ''), nome: k, tipo: /Enabled$/.test(k) ? 'interruttore' : 'regolazione', dove: 'hooks/use-lab-store.ts', extra: { valore: v } })

// ── filtri di Fabric (extensions/filters): esistono e da dove si usano
const STUDIO = path.join(__SRC__, 'components/studio')
const leggi = (f: string) => fs.readFileSync(f, 'utf8')
const tutti = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
  const p = path.join(dir, e.name)
  return e.isDirectory() ? tutti(p) : /\.(tsx?|ts)$/.test(e.name) ? [p] : []
})
const FILE = tutti(STUDIO)
const rel = (f: string) => path.relative(STUDIO, f)
const filtriDir = path.join(STUDIO, 'extensions/filters')
for (const f of fs.readdirSync(filtriDir)) {
  for (const m of leggi(path.join(filtriDir, f)).matchAll(/export class (\w+)/g)) {
    const usi = FILE.filter(x => !x.startsWith(filtriDir) && !x.endsWith('extensions/filters.ts') && new RegExp(`new ${m[1]}\\b`).test(leggi(x))).map(rel)
    metti({ id: `filtro:${m[1]}`, area: 'Filtri immagine', gruppo: f.replace('.ts', ''), nome: m[1], tipo: 'filtro', dove: `extensions/filters/${f}`, extra: { usatoIn: usi } })
  }
}
for (const f of fs.readdirSync(path.join(STUDIO, 'lab/nodes'))) if (f !== 'shared-tsl.ts')
  metti({ id: `nodo:${f.replace('-node.ts', '')}`, area: 'Laboratorio', gruppo: 'Nodi WebGPU', nome: f.replace('-node.ts', ''), tipo: 'nodo', dove: `lab/nodes/${f}` })

// ── liste scritte dentro creative-studio.tsx (non esportate): i pennelli della barra e gli effetti della finestra «Effetti»
const CS = leggi(path.join(STUDIO, 'creative-studio.tsx'))
{
  const inizio = CS.indexOf('function PencilBar'), blocco = CS.slice(inizio, CS.indexOf('\n}', inizio))
  for (const m of blocco.matchAll(/\{ id: BRUSH_TYPES\.(\w+), label: '([^']+)'/g)) {
    const v = V.find(x => x.id === `pennello:${(BRUSH_TYPES as Record<string, string>)[m[1]]}`)
    if (v) { v.nome = m[2]; v.extra = { ...v.extra, id: (BRUSH_TYPES as Record<string, string>)[m[1]] } }
  }
  const a = CS.indexOf('const UNIFIED_FX_LIST = ['), b = CS.indexOf('\ntype FXItem', a)
  for (const m of CS.slice(a, b).matchAll(/cat: '(\w+)', key: '(\w+)', label: '([^']+)'[^\n]*\n\s*sliders: \[([^\n]*)\]/g)) {
    metti({ id: `fxfinestra:${m[2]}`, area: 'Effetti della finestra', gruppo: m[1], nome: m[3], tipo: 'effetto', dove: 'creative-studio.tsx (UNIFIED_FX_LIST)' })
    for (const sl of m[4].matchAll(/label: '([^']+)', prop: '(\w+)'/g))
      metti({ id: `fxfinestra:${m[2]}:p:${sl[2]}`, area: 'Effetti della finestra', gruppo: `${m[1]} › ${m[3]}`, nome: sl[1], tipo: 'regolazione', dove: 'creative-studio.tsx (UNIFIED_FX_LIST)' })
  }
}

// ── controlli scritti nell'interfaccia: etichette di cursori, campi, scelte, interruttori
interface Controllo { file: string; riga: number; etichetta: string; comp: string }
const CONTROLLI: Controllo[] = []
const RE = /<(\w+)\b[^>]*?\blabel=(?:"([^"]+)"|'([^']+)'|\{\s*['"`]([^'"`]+)['"`]\s*\})/g
for (const f of FILE.filter(x => x.endsWith('.tsx'))) {
  const testo = leggi(f)
  for (const m of testo.matchAll(RE)) {
    const riga = testo.slice(0, m.index).split('\n').length
    CONTROLLI.push({ file: rel(f), riga, etichetta: (m[2] ?? m[3] ?? m[4]).trim(), comp: m[1] })
  }
}

process.stdout.write(JSON.stringify({ voci: V, controlli: CONTROLLI }, null, 1))
