// Sonda dedicata alla Libreria: per ogni scheda, i primi 6 riquadri cliccati uno per uno (la sonda generica di
// dal-vivo.mjs non riconosce i riquadri). Scrive censimento-libreria.jsonl, da passare a rapporto.mjs.
// Uso: server su out/ alla porta 3210, poi  NODE_PATH=$(npm root -g) node scripts/censimento/libreria.cjs
const { chromium } = require('playwright'); const fs = require('fs')
;(async () => {
  const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader','--use-angle=swiftshader'] })
  const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true })
  await ctx.addInitScript(() => localStorage.setItem('cos-studio:benvenuto-visto', '1'))
  const p = await ctx.newPage(); let err = []; p.on('pageerror', e => err.push(e.message))
  await p.goto('http://127.0.0.1:3210/', { waitUntil: 'networkidle' }); await p.waitForTimeout(2500)
  const S = () => p.evaluate(() => { const c=[...document.querySelectorAll('canvas')].find(x=>x._fabric)._fabric; return { n: c.getObjects().length, j: JSON.stringify(c.toJSON()).length + ':' + c.getObjects().map(o=>o.type).join(','), dlg: document.querySelectorAll('[role=dialog]').length, ui: [...document.querySelectorAll('*')].filter(e => e.getBoundingClientRect().x > 1135 && e.childElementCount === 0 && e.offsetParent).map(e => e.textContent).join('|').length + ':' + document.querySelector('[role=tab][aria-selected=true]')?.innerText } })
  const out = []
  const vaiA = async t => {
    const L = p.locator('[role=tab]', { hasText: /^Libreria$/ }).first(); if ((await L.getAttribute('aria-selected')) !== 'true') { await L.click(); await p.waitForTimeout(600) }
    await p.locator('[role=tab]', { hasText: new RegExp('^' + t + '$') }).filter({ visible: true }).last().click(); await p.waitForTimeout(1200)
  }
  const riquadri = () => p.evaluate(() => { const cerca = document.querySelector('input[placeholder^="Cerca"]'); const y0 = cerca ? cerca.getBoundingClientRect().bottom : 300
    return [...document.querySelectorAll('button, [draggable=true]')].filter(e => { const r = e.getBoundingClientRect(); return e.offsetParent && r.x > 1135 && r.y > y0 && r.width >= 50 && r.height >= 40 && !e.closest('[role=tablist]') })
      .map((e, i) => { e.setAttribute('data-riq', i); return { i, nome: (e.getAttribute('aria-label') || e.innerText || e.getAttribute('alt') || e.querySelector('img')?.alt || '').trim().replace(/\s+/g, ' ').slice(0, 50) } }) })
  for (const t of ['Modelli', 'Generatori', 'Effetti speciali', 'Forme', 'Icone', 'Caratteri', 'Texture', 'Ritagli', 'Pack']) {
    await vaiA(t)
    const lista = (await riquadri()).slice(0, 6)
    if (!lista.length) out.push({ area: 'Libreria', contesto: t, nome: '(nessun riquadro)', controllo: 'riquadro', esito: 'niente' })
    for (const r of lista) {
      // per i caratteri e le texture serve un elemento scelto: prima si sceglie, poi si torna alla scheda
      if (/Caratteri|Texture|Effetti speciali/.test(t)) { await p.evaluate(() => { const c=[...document.querySelectorAll('canvas')].find(x=>x._fabric)._fabric; const os=c.getObjects(); const o=os.findLast(o=>/text/.test(o.type))||os.findLast(o=>o.type!=='rect'); if (o) { c.setActiveObject(o); c.fire('selection:created',{selected:[o]}); c.requestRenderAll() } }); await p.waitForTimeout(400) }
      if (t === 'Modelli') { await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(2000) }
      await vaiA(t); await riquadri()
      const a = await S(); err = []
      let esito
      try { await p.locator(`[data-riq="${r.i}"]`).first().click({ timeout: 3000, force: t === 'Modelli' }); await p.waitForTimeout(2500); const d = await S(); esito = d.j !== a.j ? 'cambia la tavola' : d.dlg > a.dlg ? 'apre una finestra' : d.ui !== a.ui ? 'cambia il pannello' : 'niente' }
      catch (e) { esito = 'non si può usare'; err.push(e.message.split('\n')[0]) }
      if (err.length && esito !== 'non si può usare') esito = 'errore'
      const x = { area: 'Libreria', contesto: t, nome: r.nome || '(senza nome)', controllo: 'riquadro', esito, ...(err.length ? { errore: err[0].slice(0, 140) } : {}), ...(!r.nome ? { senzaNome: true } : {}) }
      out.push(x); console.error(`[Libreria] ${t} › ${x.nome} → ${esito}${x.errore ? ' · ' + x.errore : ''}`)
      await p.keyboard.press('Escape').catch(() => {})
    }
    // un testo per le prove dei caratteri
    if (t === 'Forme') { const tb = await p.evaluate(() => [...document.querySelectorAll('button')].find(b => b.getBoundingClientRect().x < 60 && b.innerText.trim() === 'Testo')?.click()); await p.mouse.click(500, 300); await p.keyboard.type('Prova'); await p.keyboard.press('Escape') }
  }
  fs.writeFileSync(process.argv[2] || 'censimento-libreria.jsonl', out.map(o => JSON.stringify(o)).join('\n') + '\n')
  await b.close()
})()
