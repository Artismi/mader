// Creative OS Studio senza rete: prepara in public/offline/ tutto quello che l'editor andrebbe a prendere fuori.
//  • caratteri: ogni famiglia Google Fonts nominata nel codice dello Studio (catalogo, stili, ricette, bottega) e
//    ogni famiglia Fontshare del catalogo, con i pesi del catalogo (400 e 700 per le altre) e i loro corsivi, nel sottoinsieme latin (italiano compreso);
//    un indice (offline/caratteri/indice.json) da cui offline/caratteri.js ricostruisce i fogli CSS richiesti;
//  • modelli: Whisper tiny (trascrizione) e i file wasm di onnxruntime che usa.
// Gira dopo sync.mjs; scarica solo quello che manca (la seconda volta non va in rete). Serve la rete alla prima build.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync, cpSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const app = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const pub = join(app, 'public', 'offline')
const CAR = join(pub, 'caratteri'), FILES = join(CAR, 'file')
mkdirSync(FILES, { recursive: true })
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
const SUBSET = new Set(['latin', 'fallback']) // copre l'italiano e le lingue dell'Europa occidentale (latin-ext raddoppierebbe il peso)

const problemi = []
async function prendi(url, tipo = 'text', tentativi = 4) {
  for (let i = 0; i < tentativi; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': UA } })
      if (r.status === 400 || r.status === 404) return null
      if (!r.ok) throw new Error(`${r.status}`)
      return tipo === 'text' ? await r.text() : Buffer.from(await r.arrayBuffer())
    } catch (e) { if (i === tentativi - 1) { console.warn('[offline] non arriva', url, e.message); return null } await new Promise(r => setTimeout(r, 500 * 2 ** i)) }
  }
}
async function aPassi(xs, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < xs.length) { const k = i++; await fn(xs[k], k) } })) }

// ─── quali famiglie ─────────────────────────────────────────────────────────
function testi(dir, out = []) {
  for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) testi(p, out); else if (/\.(ts|tsx)$/.test(f)) out.push(readFileSync(p, 'utf8')) }
  return out
}
const sorgente = testi(join(app, 'src')).join('\n')
const citate = new Set([...sorgente.matchAll(/['"`]([A-Z][A-Za-z0-9 ]{1,40})['"`]/g)].map(m => m[1].trim()))
// famiglie scritte nelle URL di Google (Playfair+Display:wght@…)
for (const m of sorgente.matchAll(/family=([A-Za-z0-9+]+)/g)) citate.add(m[1].replace(/\+/g, ' '))

let indicePrima = existsSync(join(CAR, 'indice.json')) ? JSON.parse(readFileSync(join(CAR, 'indice.json'), 'utf8')) : { famiglie: {} }
let meta = null
async function metadati() {
  if (meta) return meta
  const t = await prendi('https://fonts.google.com/metadata/fonts')
  if (!t) return null
  meta = JSON.parse(t.replace(/^\)\]\}'\n?/, '')).familyMetadataList
  return meta
}

const catalogo = readFileSync(join(app, 'src/components/studio/libraries/font-catalog.ts'), 'utf8')
const pesiCatalogo = new Map([...catalogo.matchAll(/family: "([^"]+)", cat: '[^']+', source: 'google', weights: \[([^\]]+)\]/g)].map(m => [m[1], m[2].split(',').map(s => parseInt(s))]))
const fontshare = [...catalogo.matchAll(/family: "([^"]+)", cat: '[^']+', source: 'fontshare', weights: \[([^\]]+)\]/g)].map(m => ({ family: m[1], weights: m[2].split(',').map(s => s.trim()) }))

/** le facce @font-face di un foglio CSS, solo latin e latin-ext e solo woff2 */
function facce(css, sorgente) {
  const out = []
  const re = /(?:\/\*\s*([^*]+?)\s*\*\/\s*)?@font-face\s*\{([^}]+)\}/g
  /** il blocco copre la A latina? (i caratteri CJK hanno sottoinsiemi numerati: si tiene solo quello con l'alfabeto) */
  const conLatino = (corpo) => { const r = (corpo.match(/unicode-range:\s*([^;]+);/) || [])[1]; if (!r) return true
    return r.split(',').some(x => { const [a, b] = x.trim().replace(/^U\+/i, '').split('-').map(h => parseInt(h.replace(/^U\+/i, ''), 16)); return a <= 0x41 && (b ?? a) >= 0x41 }) }
  for (const m of css.matchAll(re)) {
    const subset = m[1], corpo = m[2]
    if (sorgente === 'google' && (!subset || /^\[\d+\]$/.test(subset) ? !conLatino(corpo) : !SUBSET.has(subset))) continue
    const url = (corpo.match(/url\(['"]?([^'")]+\.woff2)['"]?\)/) || [])[1]
    if (!url) continue
    out.push({
      family: (corpo.match(/font-family:\s*['"]?([^;'"]+)['"]?;/) || [])[1],
      style: (corpo.match(/font-style:\s*([^;]+);/) || [, 'normal'])[1].trim(),
      weight: (corpo.match(/font-weight:\s*([^;]+);/) || [, '400'])[1].trim(),
      stretch: (corpo.match(/font-stretch:\s*([^;]+);/) || [])[1]?.trim(),
      unicodeRange: (corpo.match(/unicode-range:\s*([^;]+);/) || [])[1]?.trim(),
      url: url.startsWith('//') ? 'https:' + url : url,
    })
  }
  return out
}

async function scaricaFacce(xs) {
  await aPassi(xs, 12, async f => {
    const nome = createHash('sha1').update(f.url).digest('hex').slice(0, 16) + '.woff2'
    const dove = join(FILES, nome)
    if (!existsSync(dove)) { const b = await prendi(f.url, 'bin'); if (!b) { f.src = null; return } writeFileSync(dove, b) }
    f.src = `/offline/caratteri/file/${nome}`
    delete f.url
  })
  return xs.filter(f => f.src)
}

async function caratteri(giro = 1) {
  // a ogni giro i problemi dei caratteri si ricontano da capo (quelli del giro prima si riprovano)
  for (let i = problemi.length - 1; i >= 0; i--) if (problemi[i].startsWith('carattere')) problemi.splice(i, 1)
  const famiglie = { ...indicePrima.famiglie }
  const M = await metadati()
  // senza l'elenco di Google (sito irraggiungibile) si prova ogni nome del catalogo e degli indirizzi: un nome che non è
  // una famiglia risponde 400 e si scarta
  if (!M) console.warn('[offline] elenco di Google Fonts non raggiungibile: provo i nomi del catalogo uno per uno')
  // con l'elenco: le famiglie citate che ci sono, più quelle del catalogo che l'elenco non ha più (Google le ha
  // rinominate, es. «Big Shoulders Display» → «Big Shoulders», ma il vecchio nome si scarica ancora): si provano a nome
  const conElenco = M ? M.filter(f => citate.has(f.family)) : []
  const google = M ? [...conElenco,
      ...[...pesiCatalogo.keys()].filter(fam => !conElenco.some(f => f.family === fam)).map(family => ({ family, fonts: null }))]
    :[...new Set([...pesiCatalogo.keys(), ...[...sorgente.matchAll(/family=([A-Za-z0-9+]+)/g)].map(m => m[1].replace(/\+/g, ' ')),
        ...[...citate].filter(c => /^[A-Z][a-z]+( [A-Z0-9][A-Za-z0-9]*)*$/.test(c) && c.length < 30)])].map(family => ({ family, fonts: null }))
  const mancanti = google.filter(f => !famiglie[f.family])
  console.log(`[offline] caratteri Google nominati: ${google.length} (da scaricare: ${mancanti.length}); Fontshare: ${fontshare.length}`)
  await aPassi(mancanti, 6, async f => {
    // i pesi: quelli del catalogo (che il selettore offre), altrimenti 400 e 700; il corsivo dove c'è
    const voluti = pesiCatalogo.get(f.family) ?? [400, 700]
    const fam = encodeURIComponent(f.family).replace(/%20/g, '+')
    if (!f.fonts) {
      // senza metadati: tutti i pesi voluti con il corsivo, poi solo diritti, poi il peso predefinito
      let css = null
      for (const q of [`:ital,wght@${[0, 1].flatMap(i => voluti.map(w => `${i},${w}`)).join(';')}`, `:wght@${voluti.join(';')}`, ''])
        if ((css = await prendi(`https://fonts.googleapis.com/css2?family=${fam}${q}&display=swap`, 'text', 2))) break
      if (!css) return
      const xs = await scaricaFacce(facce(css, 'google'))
      if (xs.length) famiglie[f.family] = { fonte: 'google', facce: xs }
      return
    }
    const varianti = new Set(Object.keys(f.fonts)) // '400', '700i', …
    let pesi = voluti.flatMap(w => [[0, w], [1, w]]).filter(([i, w]) => varianti.has(`${w}${i ? 'i' : ''}`))
    if (!pesi.some(([i]) => i === 0)) pesi = [...varianti].filter(v => !v.endsWith('i')).slice(0, 2).map(v => [0, parseInt(v)])
    if (!pesi.length) pesi = [...varianti].slice(0, 1).map(v => [v.endsWith('i') ? 1 : 0, parseInt(v)])
    pesi.sort((a, b) => a[0] - b[0] || a[1] - b[1])
    const asse = pesi.map(([i, w]) => `${i},${w}`).join(';')
    const css = await prendi(`https://fonts.googleapis.com/css2?family=${encodeURIComponent(f.family).replace(/%20/g, '+')}:ital,wght@${asse}&display=swap`)
    if (!css) return
    const xs = await scaricaFacce(facce(css, 'google'))
    if (xs.length) famiglie[f.family] = { fonte: 'google', facce: xs }
  })
  await aPassi(fontshare.filter(f => !famiglie[f.family]), 4, async f => {
    const slug = f.family.toLowerCase().replace(/\s+/g, '-')
    const css = await prendi(`https://api.fontshare.com/v2/css?f[]=${slug}@${f.weights.join(',')}&display=swap`)
    if (!css) { problemi.push(`carattere Fontshare: ${f.family}`); return }
    const xs = await scaricaFacce(facce(css, 'fontshare'))
    if (xs.length) famiglie[f.family] = { fonte: 'fontshare', slug, facce: xs }
  })
  writeFileSync(join(CAR, 'indice.json'), JSON.stringify({ creato: new Date().toISOString(), famiglie }))
  const n = Object.values(famiglie).reduce((s, f) => s + f.facce.length, 0)
  for (const fam of pesiCatalogo.keys()) if (!famiglie[fam]) problemi.push(`carattere Google del catalogo: ${fam}`)
  // un intoppo di rete fa perdere qualche carattere: si riprovano solo quelli che mancano, fino a tre giri
  if (problemi.some(p => p.startsWith('carattere')) && giro < 3) {
    console.warn(`[offline] mancano ${problemi.filter(p => p.startsWith('carattere')).length} caratteri: riprovo (giro ${giro + 1})`)
    indicePrima = { famiglie }
    await new Promise(r => setTimeout(r, 4000 * giro))
    return caratteri(giro + 1)
  }
  console.log(`[offline] caratteri pronti: ${Object.keys(famiglie).length} famiglie, ${n} facce`)
}

// ─── modelli ────────────────────────────────────────────────────────────────
async function whisper() {
  const base = 'https://huggingface.co/onnx-community/whisper-tiny/resolve/main/'
  const dir = join(app, 'public', 'models', 'onnx-community', 'whisper-tiny')
  const files = ['config.json', 'generation_config.json', 'preprocessor_config.json', 'tokenizer.json', 'tokenizer_config.json',
    // transformers.js 3 nel browser (wasm) usa i modelli quantizzati a 8 bit
    'onnx/encoder_model_quantized.onnx', 'onnx/decoder_model_merged_quantized.onnx']
  await aPassi(files, 3, async f => {
    const dove = join(dir, f)
    if (existsSync(dove)) return
    const b = await prendi(base + f, 'bin'); if (!b) { problemi.push(`whisper: ${f}`); return }
    mkdirSync(dirname(dove), { recursive: true }); writeFileSync(dove, b)
  })
  // il runtime ONNX che transformers.js carica (i suoi file, della sua versione)
  const da = join(app, 'node_modules', '@huggingface', 'transformers', 'dist')
  const a = join(app, 'public', 'vendor', 'ort-transformers')
  mkdirSync(a, { recursive: true })
  for (const f of readdirSync(da)) if (/^ort-wasm.*\.(wasm|mjs)$/.test(f) && !existsSync(join(a, f))) cpSync(join(da, f), join(a, f))
  if (!problemi.some(p => p.startsWith('whisper'))) console.log('[offline] whisper e runtime pronti')
}

await caratteri()
await whisper()
if (problemi.length) {
  console.warn(`[offline] MANCANO ${problemi.length} file: senza rete queste parti non funzioneranno.\n  ` + problemi.slice(0, 30).join('\n  '))
  // nella costruzione degli installer un pacchetto incompleto non deve uscire
  if (process.env.STUDIO_OFFLINE_RIGOROSO) process.exit(1)
}
