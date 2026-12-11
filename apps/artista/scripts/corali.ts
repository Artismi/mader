// Le statistiche dell'orecchio, dalle melodie (soprano) dei 370 corali di J. S. Bach: musica di pubblico dominio; codifica
// Humdrum di Craig Sapp (github.com/craigsapp/bach-370-chorales), dall'edizione Breitkopf & Härtel c. 1875.
// Nel repository va SOLO il risultato: conteggi di intervalli e gradi, e i valori dei tratti frase per frase. Nessuna melodia.
// Uso (da mader/): npx esbuild apps/artista/scripts/corali.ts --bundle --platform=node --format=esm --outfile=/tmp/corali.mjs
//                  node /tmp/corali.mjs <cartella dei chorNNN.krn> src/lib/studio-agent/suono/orecchio_corali.json
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tratti, NOMI_TRATTI, type Conteggi, type Riferimento } from '../../../src/lib/studio-agent/suono/orecchio'

const [dir, out] = process.argv.slice(2)
const PC: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }
type N = { midi?: number; dur: number; fermata: boolean; lega?: boolean; pausa?: boolean }
function nota(tok: string): N | null {
  if (!tok || tok === '.' || tok.startsWith('*') || tok.startsWith('!') || tok.startsWith('=')) return null
  const t = tok.split(' ')[0], m = t.match(/^([\[(]*)(\d+)(\.*)([a-gA-Gr]+)([#\-n]*)/); if (!m) return null
  const dur = (4 / Number(m[2])) * (m[3].length ? 2 - 1 / 2 ** m[3].length : 1), lett = m[4]
  if (lett[0] === 'r') return { pausa: true, dur, fermata: t.includes(';') }
  const base = PC[lett[0].toLowerCase()], ott = lett[0] === lett[0].toLowerCase() ? 4 + (lett.length - 1) : 3 - (lett.length - 1)
  const acc = (m[5].match(/#/g) || []).length - (m[5].match(/-/g) || []).length
  return { midi: 12 * (ott + 1) + base + acc, dur, fermata: t.includes(';'), lega: t.includes(']') || t.includes('_') }
}
type Mel = { tonica: number; minore: boolean; frasi: number[][] }
const melodie: Mel[] = []
for (const f of readdirSync(dir).filter(x => /^chor\d+\.krn$/.test(x)).sort()) {
  const righe = readFileSync(join(dir, f), 'utf8').split('\n'); let col = -1, tonica: number | null = null, minore = false; const note: N[] = []
  for (const r of righe) { const c = r.split('\t')
    if (r.startsWith('**')) col = c.length - 1 // il soprano è l'ultima colonna
    if (col < 0 || r.startsWith('!')) continue
    const x = c[col]; if (x === undefined) continue
    const k = x.match(/^\*([a-gA-G])([#\-]?):$/); if (k) { tonica = PC[k[1].toLowerCase()] + (k[2] === '#' ? 1 : k[2] === '-' ? -1 : 0); minore = k[1] === k[1].toLowerCase(); continue }
    const n = nota(x); if (!n) continue
    if (n.lega && note.length && !n.pausa) { note[note.length - 1].dur += n.dur; note[note.length - 1].fermata ||= n.fermata; continue }
    if (!n.pausa) note.push(n); else if (n.fermata && note.length) note[note.length - 1].fermata = true }
  if (tonica === null || note.length < 8) continue
  const frasi: number[][] = []; let cur: number[] = []
  for (const n of note) { cur.push(n.midi!); if (n.fermata) { if (cur.length >= 4) frasi.push(cur); cur = [] } } if (cur.length >= 4) frasi.push(cur)
  melodie.push({ tonica: ((tonica % 12) + 12) % 12, minore, frasi })
}
const lim = (x: number) => Math.max(-12, Math.min(12, x)), conta = (M: Record<string, Record<string, number>>, k: string, v: number) => { const o = M[k] ??= {}; o[v] = (o[v] ?? 0) + 1 }
function conteggi(mel: Mel[]): Conteggi { const C: Conteggi = { I0: {}, I1: {}, I2: {}, G1: {} }
  for (const me of mel) for (const ms of me.frasi) for (let i = 1; i < ms.length; i++) { const iv = lim(ms[i] - ms[i - 1]), g = ((ms[i] - me.tonica) % 12 + 12) % 12, gp = ((ms[i - 1] - me.tonica) % 12 + 12) % 12
    conta(C.I0, '', iv); if (i >= 2) conta(C.I1, String(lim(ms[i - 1] - ms[i - 2])), iv); if (i >= 3) conta(C.I2, `${lim(ms[i - 1] - ms[i - 2])},${lim(ms[i - 2] - ms[i - 3])}`, iv)
    conta(C.G1, `${me.minore ? 'm' : 'M'},${gp}`, g) }
  return C }
// metà per imparare (pari); dell'altra metà, un quarto dà il riferimento dei tratti e un quarto le frasi della prova:
// i tratti vengono sempre da frasi che il modello non ha visto, e la prova non giudica frasi del riferimento.
const pari = melodie.filter((_, i) => i % 2 === 0), Cm = conteggi(pari)
const R = Object.fromEntries(NOMI_TRATTI.map(k => [k, [] as number[]])) as Riferimento, prova: number[][] = []
melodie.forEach((me, i) => { if (i % 2 === 0) return; for (const fr of me.frasi) { const T = tratti(Cm, fr, me.tonica, me.minore), riga = NOMI_TRATTI.map(k => Number(T[k].toFixed(4)))
  if (i % 4 === 1) NOMI_TRATTI.forEach((k, j) => R[k].push(riga[j])); else prova.push(riga) } })
for (const k of NOMI_TRATTI) R[k].sort((a, b) => a - b)
writeFileSync(out, JSON.stringify({
  fonte: 'J. S. Bach, 370 corali (pubblico dominio); codifica Humdrum di Craig Sapp (github.com/craigsapp/bach-370-chorales). Solo conteggi e valori dei tratti, nessuna melodia.',
  melodie: melodie.length, frasi: melodie.reduce((s, m) => s + m.frasi.length, 0), conteggi: conteggi(melodie), conteggiMeta: Cm, riferimento: R, prova, // prova: i tratti (nell'ordine di NOMI_TRATTI) di frasi non viste, solo per apps/artista/prove/orecchio.prova.ts
}))
console.log(`${melodie.length} corali, ${melodie.reduce((s, m) => s + m.frasi.length, 0)} frasi; riferimento da ${R.sorpresa.length} frasi non viste → ${out}`)
