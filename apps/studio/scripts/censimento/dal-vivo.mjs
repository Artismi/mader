// Censimento dal vivo: apre lo Studio costruito (out/) e usa ogni controllo raggiungibile, per vedere se funziona.
//   1. `npm run build` e un server su out/ (es. `cd out && python3 -m http.server 3210`)
//   2. `node scripts/censimento/dal-vivo.mjs [url] > censimento-vivo.json`
//      (SOLO=strumenti,basso,ispettore,menu,libreria,comandi e TIPI=Testo,Immagine,… per farne solo una parte)
// Serve Playwright (preinstallato nell'ambiente di sviluppo; altrimenti `npm i -D playwright`).
// Per ogni controllo scrive: dove sta, il nome che vede l'utente, che cosa succede (cambia la tavola, apre
// qualcosa, niente, errore) e, se la tavola cambia, se «Annulla» e «Ripeti» la riportano indietro e avanti.
import { createRequire } from 'node:module'
import { execSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const require = createRequire(import.meta.url)
let pw
try { pw = require('playwright') } catch { pw = createRequire(path.join(execSync('npm root -g').toString().trim(), 'x'))('playwright') }
const URL_ = process.argv[2] || 'http://127.0.0.1:3210/'
const SOLO = process.env.SOLO ? new Set(process.env.SOLO.split(',')) : null   // es. SOLO=strumenti,menu; le sonde mirate (effetti,foto,pennelli,finestra,laboratorio,generatori) solo se nominate
const log = (...a) => process.stderr.write(a.join(' ') + '\n')

// ── un'immagine di prova (PNG 64×64 a strisce) per lo strumento Immagine e il ritocco
const PNG = path.join(os.tmpdir(), 'censimento-prova.png')
{
  const zlib = await import('node:zlib')
  const w = 64, h = 64, raw = Buffer.alloc((w * 3 + 1) * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * (w * 3 + 1) + 1 + x * 3; raw[i] = (x * 4) & 255; raw[i + 1] = (y * 4) & 255; raw[i + 2] = ((x ^ y) * 8) & 255 }
  const crc = b => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0 } c = 0xffffffff; for (const x of b) c = t[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
  const ch = (tipo, dati) => { const l = Buffer.alloc(4); l.writeUInt32BE(dati.length); const td = Buffer.concat([Buffer.from(tipo), dati]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]) }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2
  fs.writeFileSync(PNG, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', ihdr), ch('IDAT', zlib.deflateSync(raw)), ch('IEND', Buffer.alloc(0))]))
}

const RISULTATI = []
// con PARZIALE=file.jsonl ogni risultato si scrive subito (se il giro si interrompe non si perde niente)
const metti = r => { RISULTATI.push(r); if (process.env.PARZIALE) fs.appendFileSync(process.env.PARZIALE, JSON.stringify(r) + '\n'); log(`[${r.area}] ${r.contesto ?? ''} › ${r.nome || '(senza nome)'} → ${r.esito}${r.annulla ? ' · annulla ' + r.annulla : ''}${r.errore ? ' · ' + r.errore : ''}`) }

// controlli che si provano solo «guardando», senza usarli: escono dallo Studio, chiedono un file o cancellano
const NON_USARE = /^(Nuovo|Nuovo progetto|Apri|Apri…|Importa|Carica|Esporta|Esporta…|Pubblica|Salva|Salva come|Salva una copia|Esci|Elimina|Elimina tutto|Svuota|Chiudi|Scarica|Condividi|Ricomincia|Cancella tutto)\b/i

const browser = await pw.chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--enable-unsafe-webgpu', '--enable-features=Vulkan'] })
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true })
await ctx.route('**/*', r => { const u = new URL(r.request().url()); return ['127.0.0.1', 'localhost'].includes(u.hostname) || /^(data|blob):/.test(u.protocol) ? r.continue() : r.abort() })
await ctx.addInitScript(() => localStorage.setItem('cos-studio:benvenuto-visto', '1'))
let p, errori = [], scaricati = 0

async function apri() {
  if (p) await p.close()
  p = await ctx.newPage(); errori = []
  p.on('pageerror', e => errori.push(e.message.slice(0, 160)))
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|favicon/.test(m.text())) errori.push(m.text().slice(0, 160)) })
  p.on('download', () => { scaricati++ })
  p.on('filechooser', fc => fc.setFiles(PNG).catch(() => {}))
  p.on('dialog', d => d.dismiss().catch(() => {}))
  await p.goto(URL_, { waitUntil: 'networkidle' }); await p.waitForTimeout(2500)
}

// ── lo stato: tavola (oggetti serializzati), pixel di tutti i canvas, pannelli
const STATO = () => p.evaluate(() => {
  const h = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619); return (x >>> 0).toString(36) }
  const c = [...document.querySelectorAll('canvas')].find(x => x._fabric)?._fabric
  let j = '', n = 0
  if (c) { const o = c.getObjects(); n = o.length; try { j = JSON.stringify(c.toJSON(['name', 'id', 'fx', 'look', 'adjust', 'data', 'selectable', 'visible', 'lockMovementX'])) } catch { j = String(n) } }
  // i pixel a piena risoluzione (le righe sottili della griglia spariscono se si rimpicciolisce)
  let px = 2166136261
  for (const k of document.querySelectorAll('canvas')) {
    const r = k.getBoundingClientRect(); if (r.width < 200 || r.height < 200 || !k.offsetParent) continue
    const t = document.createElement('canvas'); t.width = Math.min(k.width, 1400); t.height = Math.round(t.width * k.height / k.width)
    const g = t.getContext('2d', { willReadFrequently: true }); try { g.drawImage(k, 0, 0, t.width, t.height) } catch { continue }
    const d = new Uint32Array(g.getImageData(0, 0, t.width, t.height).data.buffer)
    for (let i = 0; i < d.length; i += 3) px = Math.imul(px ^ d[i], 16777619)
  }
  px = (px >>> 0).toString(36)
  // i pannelli: finestre aperte, schede e pulsanti scelti, e il testo del pannello di destra
  const scelti = [...document.querySelectorAll('[aria-selected=true],[aria-pressed=true],[aria-checked=true],[aria-expanded=true]')].map(e => e.getAttribute('aria-label') || e.innerText.slice(0, 30)).join('|')
  const destra = [...document.querySelectorAll('h2,h3,h4,p,label,button')].filter(e => e.offsetParent && e.getBoundingClientRect().x > 1130).slice(0, 80).map(e => e.innerText.slice(0, 30)).join('|')
  const ui = [...document.querySelectorAll('[role=dialog],[data-menu-tendina]')].map(e => e.innerText).join('|') + document.querySelectorAll('[role=dialog]').length + scelti + destra
  const sel = c?.getActiveObjects?.() ?? []
  const inter = [...document.querySelectorAll('[role=switch],[aria-pressed]')].map(e => (e.getAttribute('aria-checked') ?? e.getAttribute('aria-pressed'))).join('')
  const vpt = c ? c.viewportTransform.map(v => Math.round(v * 100)).join(',') : ''
  return { j: h(j), n, px, ui: h(ui + inter), vista: h(vpt + (document.querySelector('[data-griglia],[data-righelli]') ? 'g' : '')), dialoghi: document.querySelectorAll('[role=dialog]').length, sel: sel.map(o => o.type).join(',') }
})

// quello che si vede sulla tavola (griglia, righelli e guide sono disegnati sopra i canvas)
const schermo = () => p.screenshot({ clip: { x: 76, y: 84, width: 1058, height: 860 }, animations: 'disabled' }).catch(() => Buffer.alloc(0))

async function chiudiFinestre() {
  for (let i = 0; i < 3; i++) {
    const n = await p.evaluate(() => document.querySelectorAll('[role=dialog]').length)
    if (!n) return
    await p.keyboard.press('Escape'); await p.waitForTimeout(250)
  }
}

// prova un'azione: confronta prima e dopo; se la tavola cambia prova annulla e ripeti
// se l'azione non si riesce a fare (di solito per una finestra rimasta aperta), «ripristina» riapre lo Studio
// e si riprova una volta: solo se fallisce di nuovo si scrive «non si può usare»
let ripristinaOra = null
async function prova(r, azione, { annulla = true, attesa = 350, ripristina = ripristinaOra } = {}) {
  let e0 = errori.length, d0 = scaricati
  let a = await STATO(), sa = await schermo()
  try { await azione() } catch (e) {
    if (!ripristina) { metti({ ...r, esito: 'non si può usare', errore: String(e.message).split('\n')[0].slice(0, 140) }); return null }
    await ripristina(); e0 = errori.length; d0 = scaricati; a = await STATO(); sa = await schermo()
    try { await azione() } catch (e2) { metti({ ...r, esito: 'non si può usare', errore: String(e2.message).split('\n')[0].slice(0, 140) }); return null }
  }
  await p.waitForTimeout(attesa)
  const b = await STATO(), sb = await schermo()
  const err = errori.slice(e0)
  let esito = b.j !== a.j ? 'cambia la tavola' : b.vista !== a.vista ? 'cambia la vista' : b.dialoghi > a.dialoghi ? 'apre una finestra' : scaricati > d0 ? 'scarica un file' : b.sel !== a.sel ? 'cambia la selezione' : b.px !== a.px || !sb.equals(sa) ? 'cambia l’aspetto' : b.ui !== a.ui ? 'cambia il pannello' : 'niente'
  if (err.length) esito = 'errore'
  const out = { ...r, esito, ...(err.length ? { errore: err[0] } : {}) }
  if (annulla && b.j !== a.j && !err.length) {
    await p.keyboard.press('Escape').catch(() => {})
    await p.keyboard.press('Control+z'); await p.waitForTimeout(300)
    const u = await STATO()
    out.annulla = u.j === a.j ? 'sì' : u.j === b.j ? 'no' : 'in parte'
    await p.keyboard.press('Control+y'); await p.waitForTimeout(300)
    const v = await STATO()
    out.ripeti = v.j === b.j ? 'sì' : 'no'
  }
  metti(out)
  return { a, b }
}

// ── la tavola: coordinate sullo schermo
const tavola = () => p.evaluate(() => { const c = [...document.querySelectorAll('canvas')].find(x => x._fabric); const r = c.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height } })
async function trascina(x0, y0, x1, y1, passi = 8) { await p.mouse.move(x0, y0); await p.mouse.down(); await p.mouse.move(x1, y1, { steps: passi }); await p.mouse.up() }
const bottone = nome => p.locator(`button[aria-label="${nome}"], button:has-text("${nome}")`).first()
// gli strumenti stanno nella barra di sinistra: «Testo» e «Immagine» sono anche nomi di menù in alto
const strumento = async nome => {
  const id = await p.evaluate(n => { const b = [...document.querySelectorAll('button')].find(b => b.getBoundingClientRect().x < 60 && b.getBoundingClientRect().y > 90 && (b.innerText.trim() === n || b.getAttribute('aria-label') === n)); if (!b) return null; b.setAttribute('data-cens-strumento', n); return n }, nome)
  if (!id) throw new Error(`strumento «${nome}» non trovato nella barra`)
  await p.locator(`[data-cens-strumento="${nome}"]`).click({ timeout: 3000 })
}

async function disegna(tipo) {
  const t = await tavola(), cx = t.x + t.w / 2, cy = t.y + t.h / 2
  if (tipo === 'Testo') { await strumento('Testo'); await p.mouse.click(cx - 100, cy - 150); await p.keyboard.type('Prova'); await p.keyboard.press('Escape') }
  else if (tipo === 'Immagine') { await strumento('Immagine'); await p.mouse.click(cx + 40, cy - 120); await p.waitForTimeout(1200) }
  else if (tipo === 'Penna') { await strumento('Penna'); await p.mouse.click(cx - 80, cy); await p.mouse.click(cx, cy - 60); await p.mouse.click(cx + 80, cy); await p.keyboard.press('Enter') }
  else if (tipo === 'Pennello') { await strumento('Pennello'); await trascina(cx - 120, cy + 90, cx + 120, cy + 130, 20) }
  else { await strumento(tipo); await trascina(cx - 60, cy - 40, cx + 60, cy + 50) }
  await p.waitForTimeout(500)
  await strumento('Seleziona').catch(() => {})
}

// seleziona l'ultimo oggetto di quel tipo, come farebbe l'utente cliccandoci
async function seleziona(filtro) {
  return p.evaluate(f => {
    const c = [...document.querySelectorAll('canvas')].find(x => x._fabric)._fabric
    const o = [...c.getObjects()].reverse().find(o => !String(o.name || '').startsWith('artboard') && new RegExp(f).test(o.type))
    if (!o) return false
    c.setActiveObject(o); c.fire('selection:created', { selected: [o] }); c.requestRenderAll(); return o.type
  }, filtro)
}

// ── i controlli visibili in una zona, con il nome che vede l'utente
async function controlli(zona) {
  return p.evaluate(z => {
    const nome = e => {
      const s = (e.getAttribute('aria-label') || e.labels?.[0]?.innerText || (e.tagName === 'BUTTON' ? e.innerText : '') || e.title || e.getAttribute('placeholder') || '').trim().replace(/\s+/g, ' ')
      return s.slice(0, 60)
    }
    const contesto = e => {
      for (let a = e.parentElement, i = 0; a && i < 6; a = a.parentElement, i++) {
        const t = [...a.children].find(k => k !== e && !k.contains(e) && /^(SPAN|P|H\d|LABEL|DIV)$/.test(k.tagName) && k.innerText && k.innerText.length < 40 && !k.querySelector('button,input,select'))
        if (t) return t.innerText.trim().replace(/\s+/g, ' ')
      }
      return ''
    }
    const fuori = []
    let i = 0
    for (const e of document.querySelectorAll('button,input,select,textarea,[role=switch],[role=tab],[role=radio],[role=slider]')) {
      const r = e.getBoundingClientRect()
      if (!e.offsetParent && e.type !== 'range' && e.type !== 'color') continue
      if (r.width === 0 && r.height === 0) continue
      if (r.x < z.x0 || r.x > z.x1 || r.y < z.y0 || r.y > z.y1) continue
      if (e.closest('[data-cens-salta]')) continue
      const id = `c${Date.now().toString(36)}${i++}`
      e.setAttribute('data-cens', id)
      fuori.push({ id, tag: e.tagName.toLowerCase(), tipo: e.type || e.getAttribute('role') || '', nome: nome(e), contesto: contesto(e), disattivo: e.disabled || e.getAttribute('aria-disabled') === 'true', motivo: e.disabled ? (e.title || e.getAttribute('aria-description') || '') : '' })
    }
    return fuori
  }, zona)
}

// usa un controllo secondo il suo tipo
async function usa(c) {
  const sel = `[data-cens="${c.id}"]`
  const l = p.locator(sel)
  await l.scrollIntoViewIfNeeded({ timeout: 1500 }).catch(() => {})
  if (c.tipo === 'range') {
    await l.evaluate(e => { const v = +e.value, mn = +e.min || 0, mx = +e.max || 100; const nv = v - mn > (mx - mn) / 2 ? mn + (mx - mn) * 0.15 : mn + (mx - mn) * 0.85; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, String(nv)); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })) })
  } else if (c.tipo === 'number' || c.tipo === 'text' || c.tag === 'textarea') {
    const v = await l.inputValue()
    await l.fill(c.tipo === 'number' ? String((Number(v) || 0) + 17) : (v + ' prova')); await l.press('Enter')
  } else if (c.tipo === 'color') {
    await l.evaluate(e => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, e.value === '#2a6fdb' ? '#d94a2a' : '#2a6fdb'); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })) })
  } else if (c.tag === 'select') {
    await l.evaluate(e => { e.selectedIndex = (e.selectedIndex + 1) % e.options.length; e.dispatchEvent(new Event('change', { bubbles: true })) })
  } else if (c.tipo === 'checkbox') { await l.click({ timeout: 2000 })
  } else if (c.tipo === 'file') { throw new Error('chiede un file')
  } else { await l.click({ timeout: 2000 }) }
}

// prova tutti i controlli di una zona; i controlli nuovi che compaiono si provano al giro dopo
async function provaZona(area, contestoBase, zona, { giri = 4, prima, max = Infinity } = {}) {
  const visti = new Set()
  let fatti = 0
  for (let g = 0; g < giri; g++) {
    const cs = await controlli(zona)
    let nuovi = 0
    for (const c of cs) {
      const chiave = `${c.contesto}|${c.nome}|${c.tipo}`
      if (visti.has(chiave)) continue
      visti.add(chiave); nuovi++
      if (fatti++ >= max) return
      const r = { area, contesto: [contestoBase, c.contesto].filter(Boolean).join(' › '), nome: c.nome, controllo: c.tag === 'button' ? 'pulsante' : c.tipo || c.tag }
      if (!c.nome) r.senzaNome = true
      if (c.disattivo) { metti({ ...r, esito: 'spento', motivo: c.motivo || '(nessun motivo scritto)' }); continue }
      if (NON_USARE.test(c.nome)) { metti({ ...r, esito: 'non provato (esce, chiede un file o cancella)' }); continue }
      if (prima) await prima()
      const ok = await p.locator(`[data-cens="${c.id}"]`).count()
      if (!ok) { visti.delete(chiave); continue }   // sparito: ci si riprova al giro dopo
      await prova(r, () => usa(c))
      await chiudiFinestre()
    }
    if (!nuovi) break
  }
}

// il pannello di destra, scorrimento compreso: i controlli sotto il bordo si portano in vista prima di usarli
const ISPETTORE = { x0: 1135, x1: 1440, y0: 140, y1: 20000 }

// ═════════════ 1. strumenti della barra
if (!SOLO || SOLO.has('strumenti')) {
  await apri()
  for (const s of ['Rettangolo', 'Cerchio', 'Poligono', 'Stella', 'Linea', 'Penna', 'Pennello', 'Testo', 'Immagine']) {
    const a = await STATO()
    await prova({ area: 'Strumenti', nome: s, controllo: 'strumento' }, () => disegna(s))
    const b = await STATO(); if (b.n <= a.n) RISULTATI.at(-1).nota = 'non ha aggiunto niente alla tavola'
  }
  // quelli che lavorano su qualcosa che c'è già
  const t = await tavola(), cx = t.x + t.w / 2, cy = t.y + t.h / 2
  await prova({ area: 'Strumenti', nome: 'Lazo', controllo: 'strumento' }, async () => { await strumento('Lazo'); await p.mouse.move(cx - 200, cy - 200); await p.mouse.down(); for (const [x, y] of [[cx + 200, cy - 200], [cx + 200, cy + 200], [cx - 200, cy + 200], [cx - 200, cy - 200]]) await p.mouse.move(x, y, { steps: 6 }); await p.mouse.up() }, { annulla: false })
  await prova({ area: 'Strumenti', nome: 'Gomma', controllo: 'strumento' }, async () => { await strumento('Gomma'); await trascina(cx - 150, cy + 110, cx + 150, cy + 110, 20) })
  // le forbici tagliano linee e tracciati (non i rettangoli): si prova sul tracciato della penna, sul suo bordo
  const punto = await p.evaluate(() => { const c = [...document.querySelectorAll('canvas')].find(x => x._fabric)._fabric; const o = c.getObjects().find(o => o.type === 'path'); if (!o) return null; const pt = o.path?.[1]; const m = o.calcTransformMatrix(); const q = { x: (pt?.[pt.length - 2] ?? 0) - o.pathOffset.x, y: (pt?.[pt.length - 1] ?? 0) - o.pathOffset.y }; const v = c.viewportTransform; const x = m[0] * q.x + m[2] * q.y + m[4], y = m[1] * q.x + m[3] * q.y + m[5]; const r = c.upperCanvasEl.getBoundingClientRect(); return { x: r.x + v[0] * x + v[4], y: r.y + v[3] * y + v[5] } })
  await prova({ area: 'Strumenti', nome: 'Forbici', controllo: 'strumento', nota: 'provate su un tracciato della penna' }, async () => { await strumento('Forbici'); if (punto) await p.mouse.click(punto.x, punto.y) })
  // i tasti
  for (const [tasto, nome] of [['v', 'Seleziona'], ['a', 'Lazo'], ['r', 'Rettangolo'], ['c', 'Cerchio'], ['l', 'Linea'], ['f', 'Penna'], ['p', 'Pennello'], ['e', 'Gomma'], ['x', 'Forbici'], ['t', 'Testo'], ['i', 'Immagine'], ['g', 'Griglia']]) {
    await p.mouse.click(t.x + 20, t.y + t.h - 20).catch(() => {}); await p.keyboard.press('Escape')
    const prima = await p.evaluate(() => [...document.querySelectorAll('button[aria-pressed=true],[role=switch][aria-checked=true]')].map(b => b.getAttribute('aria-label') || b.innerText).join('|'))
    await p.keyboard.press(tasto); await p.waitForTimeout(250)
    const dopo = await p.evaluate(() => [...document.querySelectorAll('button[aria-pressed=true],[role=switch][aria-checked=true]')].map(b => b.getAttribute('aria-label') || b.innerText).join('|'))
    metti({ area: 'Tasti', nome: `${tasto.toUpperCase()} → ${nome}`, controllo: 'tasto', esito: dopo.includes(nome) ? 'funziona' : prima === dopo ? 'niente' : 'cambia altro', ...(dopo.includes(nome) ? {} : { nota: `acceso dopo: ${dopo.slice(0, 80)}` }) })
    await chiudiFinestre()
  }
}

// ═════════════ 2. barra in basso
if (!SOLO || SOLO.has('basso')) {
  await apri(); await disegna('Rettangolo')
  await provaZona('Barra in basso', '', { x0: 60, x1: 1135, y0: 950, y1: 1000 }, { giri: 6 })
}

// ═════════════ 3. ispettore, barra contestuale e scorciatoie, per ogni tipo di elemento
const TIPI = [['Rettangolo', 'rect|path|polygon'], ['Cerchio', 'circle|ellipse'], ['Stella', 'polygon|path'], ['Linea', 'line|path|group'], ['Testo', 'text'], ['Immagine', 'image'], ['Pennello', 'path'], ['Penna', 'path']]
if (!SOLO || SOLO.has('ispettore')) {
  for (const [tipo, filtro] of TIPI.filter(([t]) => !process.env.TIPI || process.env.TIPI.split(',').includes(t))) {
    await apri(); await disegna(tipo)
    const ok = await seleziona(filtro)
    if (!ok) { metti({ area: 'Ispettore', contesto: tipo, nome: '(selezione)', esito: 'non si può usare', errore: 'elemento non creato' }); continue }
    await p.waitForTimeout(400)
    let schedaOra = null
    const riseleziona = async () => {
      if (!(await p.evaluate(() => !![...document.querySelectorAll('canvas')].find(x => x._fabric)._fabric.getActiveObject()))) await seleziona(filtro)
      if (schedaOra) { const t = p.locator('[role=tab][aria-selected=false]', { hasText: schedaOra }); if (await t.count()) { await t.last().click({ timeout: 1500 }).catch(() => {}); await p.waitForTimeout(250) } }
    }
    // le schede dell'ispettore, una per una
    const schede = await p.evaluate(() => [...document.querySelectorAll('[role=tab]')].filter(t => t.getBoundingClientRect().x > 1135 && t.getBoundingClientRect().y > 280).map(t => t.innerText.trim() || t.getAttribute('aria-label')))
    // posizione e misura (fisse in alto) una volta sola; poi ogni scheda da sotto la sua barra di schede
    const sotto = await p.evaluate(() => Math.max(0, ...[...document.querySelectorAll('[role=tab]')].filter(t => t.getBoundingClientRect().x > 1135 && t.getBoundingClientRect().y > 280).map(t => t.getBoundingClientRect().bottom)))
    await provaZona('Ispettore', `${tipo} › Posizione e misura`, { ...ISPETTORE, y1: sotto - 45 }, { giri: 1, prima: riseleziona })
    for (const s of schede) {
      await riseleziona()
      schedaOra = s
      await p.locator('[role=tab]', { hasText: s }).last().click({ timeout: 2000 }).catch(() => {})
      await p.waitForTimeout(500)
      await provaZona('Ispettore', `${tipo} › ${s}`, { ...ISPETTORE, y0: sotto + 2 }, { giri: 8, prima: riseleziona })
    }
    schedaOra = null
    if (!schede.length) metti({ area: 'Ispettore', contesto: tipo, nome: '(schede)', esito: 'non si può usare', errore: 'nessuna scheda visibile con l’elemento selezionato' })
    // la barra sulla selezione, da capo: alcuni suoi pulsanti aprono altri pannelli al posto dell'ispettore
    await apri(); await disegna(tipo); await seleziona(filtro); await p.waitForTimeout(400)
    await provaZona('Barra sulla selezione', tipo, { x0: 300, x1: 1100, y0: 780, y1: 880 }, { giri: 12, prima: riseleziona })
  }
}

// ═════════════ 4. menù
if (!SOLO || SOLO.has('menu')) {
  ripristinaOra = async () => { await apri(); await disegna('Rettangolo'); await disegna('Testo'); await seleziona('rect|path') }
  await ripristinaOra()
  const menu = await p.evaluate(() => [...document.querySelectorAll('[role=menubar] [role=menuitem]')].map(m => m.innerText.trim()))
  for (const m of menu) {
    // prima della prova: finestre chiuse, menù chiusi, rettangolo selezionato (Esc deseleziona, quindi va fatto prima)
    const prepara = async () => {
      await chiudiFinestre(); await p.keyboard.press('Escape')
      const coperto = await p.evaluate(() => !document.elementFromPoint(20, 12)?.closest('[role=menubar]'))
      if (coperto) await ripristinaOra()
      await seleziona('rect|path'); await p.waitForTimeout(150)
    }
    const apriSolo = async () => { await p.getByRole('menubar').getByRole('menuitem', { name: m, exact: true }).click({ timeout: 5000 }); await p.waitForTimeout(250) }
    const aprimenu = async () => { await prepara(); await apriSolo() }
    await aprimenu()
    const voci = await p.evaluate(() => [...document.querySelectorAll('[data-menu-tendina] [role=menuitem]')].map((e, i) => ({ i, nome: e.innerText.split('\n')[0].trim(), spento: e.getAttribute('aria-disabled') === 'true' || e.disabled, motivo: e.getAttribute('title') || e.getAttribute('aria-description') || '', sotto: e.getAttribute('aria-haspopup') === 'menu' || e.getAttribute('aria-haspopup') === 'true' })))
    await p.keyboard.press('Escape')
    for (const v of voci) {
      const r = { area: 'Menù', contesto: m, nome: v.nome, controllo: v.sotto ? 'sottomenù' : 'voce' }
      if (v.spento) { metti({ ...r, esito: 'spento', motivo: v.motivo || '(nessun motivo scritto)' }); continue }
      if (NON_USARE.test(v.nome)) { metti({ ...r, esito: 'non provato (esce, chiede un file o cancella)' }); continue }
      await seleziona('rect|path')
      if (v.sotto) {
        await aprimenu()
        await p.locator('[data-menu-tendina] [role=menuitem]').nth(v.i).hover(); await p.waitForTimeout(300)
        const sv = await p.evaluate(() => { const t = [...document.querySelectorAll('[data-menu-tendina]')]; const u = t.at(-1); return t.length > 1 ? [...u.querySelectorAll('[role=menuitem]')].map((e, i) => ({ i, nome: e.innerText.split('\n')[0].trim(), spento: e.getAttribute('aria-disabled') === 'true' || e.disabled })) : [] })
        metti({ ...r, esito: sv.length ? `apre ${sv.length} voci` : 'niente' })
        for (const s of sv) {
          const rs = { area: 'Menù', contesto: `${m} › ${v.nome}`, nome: s.nome, controllo: 'voce' }
          if (s.spento) { metti({ ...rs, esito: 'spento' }); continue }
          if (NON_USARE.test(s.nome)) { metti({ ...rs, esito: 'non provato (esce, chiede un file o cancella)' }); continue }
          await prepara()
          await prova(rs, async () => { await apriSolo(); await p.locator('[data-menu-tendina] [role=menuitem]').nth(v.i).hover(); await p.waitForTimeout(250); await p.locator('[data-menu-tendina]').last().locator('[role=menuitem]').nth(s.i).click({ timeout: 2000 }) })
          await chiudiFinestre(); await p.keyboard.press('Escape')
        }
        continue
      }
      await prepara()
      await prova(r, async () => { await apriSolo(); await p.locator('[data-menu-tendina] [role=menuitem]').nth(v.i).click({ timeout: 2000 }) })
      await chiudiFinestre(); await p.keyboard.press('Escape')
    }
  }
}

ripristinaOra = null

// ═════════════ 5. Libreria: ogni scheda, i primi elementi
if (!SOLO || SOLO.has('libreria')) {
  await apri(); await disegna('Rettangolo'); await seleziona('rect')
  await p.locator('[role=tab]', { hasText: 'Libreria' }).first().click(); await p.waitForTimeout(800)
  const schede = await p.evaluate(() => [...document.querySelectorAll('[role=tab]')].filter(b => { const r = b.getBoundingClientRect(); return r.x > 1135 && r.y > 110 && b.offsetParent }).map(b => b.innerText.trim()).filter(Boolean))
  for (const s of schede) {
    await p.locator('[role=tab]', { hasText: new RegExp(`^${s}$`) }).filter({ visible: true }).first().click({ timeout: 2000 }).catch(() => {})
    await p.waitForTimeout(1500)
    const fine = await p.evaluate(() => Math.max(0, ...[...document.querySelectorAll('[role=tab]')].filter(b => b.getBoundingClientRect().x > 1135 && b.offsetParent).map(b => b.getBoundingClientRect().bottom)))
    await provaZona('Libreria', s, { x0: 1135, x1: 1440, y0: fine + 4, y1: 20000 }, { giri: 10, max: 8, prima: async () => {
      if (!(await p.locator('[role=tab][aria-selected=true]', { hasText: /^Libreria$/ }).count())) { await p.locator('[role=tab]', { hasText: /^Libreria$/ }).first().click().catch(() => {}); await p.waitForTimeout(500) }
      const t = p.locator('[role=tab][aria-selected=false]', { hasText: new RegExp(`^${s}$`) }); if (await t.count()) { await t.first().click().catch(() => {}); await p.waitForTimeout(800) }
      // la prova della casella «Cerca» ci lascia del testo: si svuota, se no i riquadri spariscono
      const cerca = p.locator('input[placeholder^="Cerca"]').filter({ visible: true }); if (await cerca.count() && await cerca.first().inputValue()) { await cerca.first().fill(''); await p.waitForTimeout(500) }
    } })
  }
}

// ═════════════ 6. cerca un comando
if (!SOLO || SOLO.has('comandi')) {
  await apri()
  await p.keyboard.press('Control+k'); await p.waitForTimeout(400)
  const n = await p.evaluate(() => document.querySelectorAll('[role=dialog] [role=option], [role=dialog] li, [role=dialog] button').length)
  metti({ area: 'Cerca un comando', nome: 'Ctrl+K', controllo: 'tasto', esito: n ? `apre con ${n} voci` : 'niente' })
}

// ═════════════ 7. sonde mirate sui cataloghi (servono i nomi: STATICO=censimento-statico.json)
const CAT = process.env.STATICO ? JSON.parse(fs.readFileSync(process.env.STATICO, 'utf8')).voci : []
const vociDi = (area, tipo) => CAT.filter(v => v.area === area && (!tipo || v.tipo === tipo))
const clicNome = async (nome, dove = 'button') => { const l = p.locator(`${dove}[aria-label="${nome.replace(/"/g, '\\"')}"], ${dove}[title="${nome.replace(/"/g, '\\"')}"]`).filter({ visible: true }).first(); await l.scrollIntoViewIfNeeded({ timeout: 1500 }).catch(() => {}); await l.click({ timeout: 2500 }) }
const scheda = async nome => { const re = nome === 'Effetti' ? /^(Effetti|Foto)$/ : new RegExp(`^${nome}$`); await p.locator('[role=tab]', { hasText: re }).filter({ visible: true }).last().click({ timeout: 2500 }); await p.waitForTimeout(400) }
const sottoScheda = async nome => { await p.locator('button[aria-pressed]', { hasText: new RegExp(`^${nome}$`, 'i') }).filter({ visible: true }).first().click({ timeout: 2500 }); await p.waitForTimeout(400) }

// 7a. effetti del catalogo (fx/catalog.ts): ognuno sull'elemento giusto, con varianti e regolazioni
if (SOLO?.has('effetti')) {
  const FAM = { '3D': '3D', Generativo: 'Fondi generati', Stile: 'Ombre e bordi', Testo: 'Effetti per testo', Luce: 'Luce', Ottica: 'Sfocature', Stampa: 'Stampa', Colore: 'Colore', Foto: 'Foto', Distorsione: 'Deforma', Schermo: 'Vecchi schermi' }
  const SOLO_EFF = process.env.EFFETTI ? new Set(process.env.EFFETTI.split(',')) : null   // es. EFFETTI=Rilievo,Contorno: rifà solo questi
  const effetti = vociDi('Effetti', 'effetto').filter(e => !SOLO_EFF || SOLO_EFF.has(e.nome))
  let n = 0
  for (const e of effetti) {
    if (n++ % 6 === 0) { await apri(); await disegna('Immagine'); await disegna('Testo') }
    const fam = e.gruppo, tipo = fam === 'Effetti per testo' ? 'text' : 'image'
    const base = { area: 'Effetti', contesto: fam }
    // arrivare all'effetto: selezione, scheda, «Aggiungi effetto», famiglia, poi il clic sull'esempio
    const vai = async () => {
      await chiudiFinestre(); await seleziona(tipo); await p.waitForTimeout(300)
      await scheda('Effetti'); await sottoScheda('Effetti')
      const aggiungi = p.locator('button', { hasText: /^Aggiungi effetto$/ }).filter({ visible: true })
      if (await aggiungi.count()) await aggiungi.first().click().catch(() => {})
      await p.locator('button[aria-pressed]', { hasText: new RegExp(`^${fam}$`) }).filter({ visible: true }).first().click({ timeout: 2500 })
      await p.waitForTimeout(300)
      await clicNome(e.nome)
    }
    const ok = await prova({ ...base, nome: e.nome, controllo: 'effetto' }, vai, { attesa: 900, ripristina: async () => { await apri(); await disegna('Immagine'); await disegna('Testo') } })
    if (!ok) continue
    // varianti e regolazioni dell'effetto appena messo (la sua scheda si apre da sola)
    const id = e.id.slice(3)
    for (const va of CAT.filter(v => v.id.startsWith(`fx:${id}:v:`)))
      await prova({ area: 'Effetti', contesto: `${fam} › ${e.nome} › varianti`, nome: va.nome, controllo: 'variante' }, () => clicNome(va.nome), { attesa: 700, annulla: false })
    const cs = await controlli({ ...ISPETTORE, y0: 330 })
    // «Intensità» c'è solo negli effetti senza noAmount; le scelte e gli interruttori sono pulsanti sotto il nome della regolazione
    const regole = CAT.filter(v => v.id.startsWith(`fx:${id}:p:`)).map(v => v.nome).concat(e.extra?.senzaIntensita ? [] : ['Intensità'])
    for (const nome of regole) {
      const c = cs.find(c => c.nome === nome && c.tag === 'input') ?? cs.find(c => c.nome === nome) ?? cs.find(c => c.contesto?.split(' › ').at(-1) === nome)
      const r = { area: 'Effetti', contesto: `${fam} › ${e.nome} › regolazioni`, nome, controllo: c?.tipo ?? '?' }
      if (!c) { metti({ ...r, esito: 'non trovato nel pannello' }); continue }
      await prova(r, () => usa(c), { attesa: 700, annulla: false })
    }
    await prova({ area: 'Effetti', contesto: `${fam} › ${e.nome}`, nome: 'Rimuovi', controllo: 'pulsante' }, () => clicNome('Rimuovi'), { annulla: false })
  }
}

// 7b. foto: look (Filtri) e regolazioni (Regola) su un'immagine
if (SOLO?.has('foto')) {
  await apri(); await disegna('Immagine'); await seleziona('image')
  await scheda('Effetti'); await sottoScheda('Filtri')
  for (const l of vociDi('Look foto')) await prova({ area: 'Look foto', contesto: l.gruppo, nome: l.nome, controllo: 'look' }, () => clicNome(l.nome), { attesa: 700, annulla: false })
  await clicNome('Originale').catch(() => {})
  await sottoScheda('Regola')
  // le sezioni si aprono una alla volta: si aprono tutte e si provano tutti i cursori
  const sezioni = await p.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.getBoundingClientRect().x > 1135 && b.classList.contains('justify-between') && b.offsetParent).map(b => b.innerText.split('\n')[0].trim()))
  for (const s of sezioni) {
    await p.locator('button.justify-between', { hasText: s }).filter({ visible: true }).first().click().catch(() => {}); await p.waitForTimeout(300)
    await provaZona('Regolazioni foto', s, { ...ISPETTORE, y0: 330 }, { giri: 2, prima: async () => { await seleziona('image') } })
  }
}

// 7c. pennelli: un tratto per ognuno
if (SOLO?.has('pennelli')) {
  await apri()
  for (const b of vociDi('Pennelli')) {
    await strumento('Pennello'); await p.waitForTimeout(300)
    const t = await tavola(), cx = t.x + t.w / 2, cy = t.y + t.h / 2
    const r = { area: 'Pennelli', nome: b.nome, controllo: 'pennello' }
    try { await scheda('Pennello').catch(() => {}); await clicNome(b.nome) } catch (er) { metti({ ...r, esito: 'non si può usare', errore: 'pulsante del pennello non trovato' }); continue }
    const a = await STATO()
    await prova(r, () => trascina(cx - 200, cy + (Math.random() * 200 - 100), cx + 200, cy + (Math.random() * 200 - 100), 25), { attesa: 900 })
    const bb = await STATO(); if (bb.n <= a.n) RISULTATI.at(-1).nota = 'nessun tratto aggiunto alla tavola'
  }
}

// 7d. la finestra «Effetti» delle barre (Forma, Testo): i 22 effetti fatti con i filtri
if (SOLO?.has('finestra')) {
  for (const [tipo, filtro, sch] of [['Rettangolo', 'rect', 'Forma'], ['Testo', 'text', 'Testo']]) {
    await apri(); await disegna(tipo); await seleziona(filtro)
    await scheda(sch)
    // il pulsante «Effetti» dentro la barra della scheda (non il menù in alto, non la scheda Effetti)
    const finestra = () => p.locator('.fixed.inset-0.z-\\[500\\]').count()
    const apriF = async () => {
      if (await finestra()) return
      await scheda(sch)
      await p.evaluate(() => [...document.querySelectorAll('button')].find(b => b.getBoundingClientRect().x > 1135 && b.getBoundingClientRect().y > 360 && /^(FX|effetti)$/i.test(b.innerText.trim()))?.click())
      await p.waitForTimeout(400)
      if (!(await finestra())) throw new Error('la finestra non si apre: il pulsante porta alla scheda Effetti')
    }
    try { await apriF() } catch (er) {
      for (const e of vociDi('Effetti della finestra', 'effetto')) metti({ area: 'Effetti della finestra', contesto: `${tipo} › ${e.gruppo}`, nome: e.nome, controllo: 'effetto', esito: 'non raggiungibile', errore: er.message })
      continue
    }
    for (const e of vociDi('Effetti della finestra', 'effetto')) {
      await apriF().catch(() => {})
      const r = { area: 'Effetti della finestra', contesto: `${tipo} › ${e.gruppo}`, nome: e.nome, controllo: 'effetto' }
      await prova(r, () => p.locator('.fixed.inset-0 button', { hasText: new RegExp(`^\\s*${e.nome}`) }).first().click({ timeout: 2500 }), { attesa: 900, annulla: false })
      for (const sl of CAT.filter(v => v.id.startsWith(`${e.id}:p:`))) {
        const c = (await controlli({ x0: 0, x1: 1440, y0: 0, y1: 1000 })).find(c => c.tag === 'input' && c.tipo === 'range' && c.contesto === sl.nome)
        if (!c) { metti({ area: 'Effetti della finestra', contesto: `${tipo} › ${e.nome}`, nome: sl.nome, controllo: 'range', esito: 'non trovato nel pannello' }); continue }
        await prova({ area: 'Effetti della finestra', contesto: `${tipo} › ${e.nome}`, nome: sl.nome, controllo: 'range' }, () => usa(c), { attesa: 600, annulla: false })
      }
    }
  }
}

// 7e. Laboratorio: si apre dalla scheda «Laboratorio» (riquadro da cliccare), poi sei sottoschede
if (SOLO?.has('laboratorio')) {
  const SOTTO = ['BASE', 'COLORE', 'DIST.', 'PATTERN', 'SIM.', 'GENESIS']
  const entra = async sotto => {
    await seleziona('image'); await scheda('Laboratorio')
    const card = p.getByText(/PROFESSIONAL LAB/i).filter({ visible: true }); if (await card.count()) { await card.first().click(); await p.waitForTimeout(800) }
    if (sotto) { await p.locator('button', { hasText: new RegExp(`^${sotto.replace('.', '\\.')}$`, 'i') }).filter({ visible: true }).first().click({ timeout: 2500 }); await p.waitForTimeout(500) }
  }
  for (const sotto of SOTTO) {
    await apri(); await disegna('Immagine')
    try { await entra(sotto) } catch (er) { metti({ area: 'Laboratorio', contesto: sotto, nome: '(sottoscheda)', esito: 'non si può usare', errore: String(er.message).split('\n')[0].slice(0, 120) }); continue }
    await provaZona('Laboratorio', sotto, { ...ISPETTORE, y0: 560 }, { giri: 4, prima: () => entra(sotto) })
  }
}

// 7f. generatori: ognuno messo sulla tavola
if (SOLO?.has('generatori')) {
  let n = 0
  for (const g of vociDi('Generatori', 'generatore')) {
    if (n++ % 10 === 0) await apri()
    const r = { area: 'Generatori', contesto: g.gruppo, nome: g.nome, controllo: 'generatore' }
    try {
      await chiudiFinestre(); await p.keyboard.press('Escape')
      await p.getByRole('menubar').getByRole('menuitem', { name: 'Genera', exact: true }).click(); await p.waitForTimeout(200)
      await p.locator('[data-menu-tendina] [role=menuitem]', { hasText: /^Generatori/ }).first().click(); await p.waitForTimeout(800)
      const indietro = p.locator('button', { hasText: /Tutti i generatori|Indietro/ }).filter({ visible: true }); if (await indietro.count()) { await indietro.first().click(); await p.waitForTimeout(300) }
      if (/altri/.test(g.gruppo)) { const al = p.locator('button', { hasText: /Altri generatori/ }).filter({ visible: true }); if (await al.count()) { await al.first().click(); await p.waitForTimeout(300) } }
      const ok = await p.evaluate(nome => { const b = [...document.querySelectorAll('section .grid > button, button')].find(b => b.querySelector('span.font-semibold')?.innerText === nome); if (!b) return false; b.scrollIntoView(); b.click(); return true }, g.nome)
      if (!ok) { metti({ ...r, esito: 'non trovato nel pannello' }); continue }
      await p.getByRole('button', { name: /Metti sulla tavola/ }).waitFor({ timeout: 5000 })
      await p.waitForFunction(() => { const b = [...document.querySelectorAll('button')].find(b => /Metti sulla tavola/.test(b.innerText)); return b && !b.disabled }, null, { timeout: 90000 })
    } catch (er) { metti({ ...r, esito: 'non si può usare', errore: String(er.message).split('\n')[0].slice(0, 120) }); continue }
    const a = await STATO()
    await prova(r, () => p.getByRole('button', { name: /Metti sulla tavola/ }).click(), { attesa: 1500 })
    const b = await STATO(); if (b.n <= a.n) RISULTATI.at(-1).nota = 'niente sulla tavola'
  }
}

await browser.close()
process.stdout.write(JSON.stringify({ quando: new Date().toISOString(), url: URL_, risultati: RISULTATI }, null, 1))
