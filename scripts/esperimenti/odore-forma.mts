// Esperimento 1 del passaggio (PASSAGGIO-ENCICLOPEDIA.md): l'odore preso dalle DESCRIZIONI dice qualcosa della forma
// disegnata, più dell'odore dai synset del lessico? Sulle 90 parole disegnate del moscerino (stateyour).
// Uso: STATEYOUR=/percorso/stateyour npx tsx scripts/esperimenti/odore-forma.mts   (ramo claude/focused-einstein-mjdi0e)
// A. diagnosi (come esperimento2 di stateyour, parte B): Spearman tra somiglianza d'odore e IoU dei disegni tipici.
// B. la prova vera, con soglie fissate prima: il moscerino impara dal maestro (insegna) sulle parole viste e dice la
//    forma delle mai viste; odore dai synset contro odore dalle descrizioni (e i due insieme).
//    Successo: bit medi sulle mai viste −10% almeno, senza peggiorare di oltre il 5% le viste.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { loadConcepts } from '../../src/lib/studio-agent/reader/concepts'
import { loadEnciclopedia } from '../../src/lib/studio-agent/reader/enciclopedia'
import { loadDescrizioni } from '../../src/lib/studio-agent/reader/descrizione'
import { sensoDi } from '../../src/lib/studio-agent/mind/guardare'

const SY = process.env.STATEYOUR ?? '/home/user/artismi/stateyour'
const M = await import(join(SY, 'src/forme/moscerino.js'))
const { bersaglio } = await import(join(SY, 'src/forme/sagoma.js'))
globalThis.fetch = (async (u: string) => { try { return new Response(readFileSync(join(process.cwd(), 'public', u))) } catch { return new Response(null, { status: 404 }) } }) as typeof fetch
await loadConcepts(); await loadEnciclopedia(); await loadDescrizioni()
const dati = JSON.parse(readFileSync(join(SY, 'src/forme/dati/parole.json'), 'utf8'))
const LJ = JSON.parse(readFileSync(join(SY, 'src/forme/dati/letture.json'), 'utf8')), LETTURE = LJ.letture
const tutte = Object.keys(dati.parole).filter(p => (dati.parole[p].odori || []).length).sort()
const media = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length
function rangi(a: number[]) { const o = a.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]), r = new Float64Array(a.length); o.forEach(([, i], k) => { r[i] = k }); return r }
function spearman(x: number[], y: number[]) { const a = rangi(x), b = rangi(y), ma = media([...a]), mb = media([...b]); let s = 0, sa = 0, sb = 0; for (let i = 0; i < a.length; i++) { s += (a[i] - ma) * (b[i] - mb); sa += (a[i] - ma) ** 2; sb += (b[i] - mb) ** 2 } return s / Math.sqrt(sa * sb) }
const iou2 = (A: ArrayLike<number>, B: ArrayLike<number>) => { let i = 0, u = 0; for (let k = 0; k < A.length; k++) { i += +(A[k] && B[k]); u += +(A[k] || B[k]) } return u ? i / u : 1 }

// gli odori: synset (come il moscerino), descrizione (tratti di sensoDi, con le parti e gli attributi), descrizione senza generi, i due insieme
const desc: Record<string, Record<string, number>> = {}
for (const p of tutte) desc[p] = sensoDi(p)
const voci = (pesi: Record<string, number>) => Object.entries(pesi).flatMap(([t, w]) => Array(Math.max(1, Math.round(w * 3))).fill(t)) // il peso come ripetizioni: più voci nello stesso glomerulo
const ODORI: Record<string, (p: string) => string[]> = {
  synset: p => dati.parole[p].odori,
  descrizione: p => voci(desc[p]),
  'solo parti': p => voci(Object.fromEntries(Object.entries(desc[p]).filter(([t]) => /^[pa]:/.test(t)))),
  insieme: p => [...dati.parole[p].odori, ...voci(desc[p])],
  // secondo tentativo (dichiarato dopo aver visto il primo): le parti, più l'identità della parola (il suo synset),
  // perché le parti da sole confondono le parole viste che hanno le stesse parti
  'parti + sé': p => [...dati.parole[p].odori.filter((o: string) => o.startsWith('i:')), ...voci(Object.fromEntries(Object.entries(desc[p]).filter(([t]) => /^[pa]:/.test(t) || t === `g:${p}`)))],
}
console.log(`parole con odore: ${tutte.length}; con parti dalla descrizione: ${tutte.filter(p => Object.keys(desc[p]).some(t => t.startsWith('p:'))).length}`)
console.log('esempi:', ['sedia', 'casa', 'albero', 'bicicletta'].filter(p => desc[p]).map(p => `${p} → ${Object.keys(desc[p]).filter(t => /^[pg]:/.test(t)).slice(0, 7).join(' ')}`).join(' | '))

// ---------- A. diagnosi
const m0 = M.nasci('moscerino')
const T = Object.fromEntries(tutte.map(p => [p, bersaglio(dati.parole[p])]))
console.log("\nA. l'odore predice la forma? (Spearman, tutte le coppie)")
for (const [q, f] of Object.entries(ODORI)) {
  const o = Object.fromEntries(tutte.map(p => [p, M.odore(m0, f(p))])), k = Object.fromEntries(tutte.map(p => [p, new Set(M.kenyon(m0, o[p]))]))
  const xs: number[] = [], ks: number[] = [], ys: number[] = []
  for (let i = 0; i < tutte.length; i++) for (let j = i + 1; j < tutte.length; j++) {
    const a = tutte[i], b = tutte[j]; let c = 0; for (let g = 0; g < o[a].length; g++) c += o[a][g] * o[b][g]
    let n = 0; for (const x of k[b]) if (k[a].has(x)) n++
    xs.push(c); ks.push(n); ys.push(iou2(T[a], T[b]))
  }
  console.log(`   ${q.padEnd(12)} glomeruli ρ=${spearman(xs, ys).toFixed(3)}  cellule di Kenyon ρ=${spearman(ks, ys).toFixed(3)}`)
}

// ---------- B. la prova: insegna sulle viste, di() sulle mai viste
if (process.argv.includes('--veloce')) process.exit(0)
const { viste: VISTE, nuove: NUOVE } = M.divisione(tutte)
console.log(`\nB. il moscerino impara dal maestro sulle ${VISTE.length} viste e dice le ${NUOVE.length} mai viste (giudice in 3D)`)
const ris: Record<string, { v: number; n: number }> = {}
const solo = process.argv.find(a => a.startsWith('--solo='))?.slice(7).split(',')
for (const [q, f] of Object.entries(ODORI)) {
  if (solo && !solo.includes(q)) continue
  const d2 = { ...dati, parole: Object.fromEntries(tutte.map(p => [p, { ...dati.parole[p], odori: f(p) }])) }
  const m = M.nasci('moscerino', null, { giudice: 'solido' })
  const V = M.prepara(m, d2, VISTE), N = M.prepara(m, d2, NUOVE)
  M.insegna(m, V, V.map((w: { parola: string }) => LETTURE[w.parola]))
  const bv = media(V.map((w: unknown) => M.di(m, w).bit)), bn = media(N.map((w: unknown) => M.di(m, w).bit))
  ris[q] = { v: bv, n: bn }
  console.log(`   ${q.padEnd(12)} viste ${bv.toFixed(0).padStart(5)} bit   mai viste ${bn.toFixed(0).padStart(5)} bit`)
}
const base = ris.synset
let ok = false
for (const q of Object.keys(ris).filter(q => q !== 'synset')) {
  const dn = (ris[q].n - base.n) / base.n, dv = (ris[q].v - base.v) / base.v
  const s = dn <= -0.10 && dv <= 0.05; ok ||= s
  console.log(`   ${q.padEnd(12)} mai viste ${(dn * 100).toFixed(1)}%, viste ${(dv * 100).toFixed(1)}% → ${s ? 'SUPERA la soglia' : 'non supera la soglia'}`)
}
console.log(ok ? '\nesito: l\'odore dalle descrizioni porta forma' : '\nesito: soglia non superata')
