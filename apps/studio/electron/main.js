// Creative OS Studio — app desktop.
// Serve l'esportazione statica di Next (cartella out/) con un protocollo proprio (studio://), così
// i percorsi assoluti (/_next, /assets, /fonts…) funzionano senza server e senza rete.
const { app, BrowserWindow, Menu, net, protocol, shell, dialog } = require('electron')
const path = require('path')
const fs = require('fs')
const { pathToFileURL } = require('url')

const SCHEMA = 'studio'
const RADICE = path.join(__dirname, '..', 'out')
// senza rete: i fogli dei caratteri (Google Fonts, Fontshare) si costruiscono con i file locali
const CaratteriOffline = require(path.join(RADICE, 'caratteri-offline.js'))
let indiceCaratteri = null
const caratteri = () => indiceCaratteri ?? (indiceCaratteri = (() => {
  try { return JSON.parse(fs.readFileSync(path.join(RADICE, 'offline', 'caratteri', 'indice.json'), 'utf8')) } catch { return { famiglie: {} } }
})())

// lo Studio non va in rete da solo: niente aggiornamenti dei componenti di Chromium né controlli in background
app.commandLine.appendSwitch('disable-component-update')
app.commandLine.appendSwitch('disable-background-networking')

protocol.registerSchemesAsPrivileged([
  { scheme: SCHEMA, privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
])

/** il file di out/ per un indirizzo studio://app/... (cartelle → index.html, mai fuori da out/) */
function fileDi(url) {
  let p = decodeURIComponent(new URL(url).pathname)
  let f = path.normalize(path.join(RADICE, p))
  if (!f.startsWith(RADICE)) return null
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html')
  if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f += '.html'
  return fs.existsSync(f) ? f : null
}

let finestra = null

function apri() {
  finestra = new BrowserWindow({
    width: 1440, height: 900, minWidth: 1024, minHeight: 640,
    backgroundColor: '#0d0d0d',
    title: 'Creative OS Studio',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false },
  })
  finestra.loadURL(`${SCHEMA}://app/`)
  // i collegamenti esterni si aprono nel browser, non dentro lo Studio
  finestra.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url)
    return { action: 'deny' }
  })
  finestra.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith(`${SCHEMA}://`)) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url) }
  })
  // i download (PNG, SVG, PDF, video, progetti) chiedono dove salvare
  finestra.webContents.session.on('will-download', (_e, item) => {
    const dove = dialog.showSaveDialogSync(finestra, { defaultPath: path.join(app.getPath('downloads'), item.getFilename()) })
    if (dove) item.setSavePath(dove); else item.cancel()
  })
  finestra.on('closed', () => { finestra = null })
}

function menu() {
  const mac = process.platform === 'darwin'
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(mac ? [{ role: 'appMenu' }] : []),
    { label: 'File', submenu: [mac ? { role: 'close', label: 'Chiudi finestra' } : { role: 'quit', label: 'Esci' }] },
    { label: 'Modifica', submenu: [{ role: 'undo', label: 'Annulla' }, { role: 'redo', label: 'Ripeti' }, { type: 'separator' }, { role: 'cut', label: 'Taglia' }, { role: 'copy', label: 'Copia' }, { role: 'paste', label: 'Incolla' }, { role: 'selectAll', label: 'Seleziona tutto' }] },
    { label: 'Vista', submenu: [{ role: 'reload', label: 'Ricarica' }, { role: 'togglefullscreen', label: 'Schermo intero' }, { type: 'separator' }, { role: 'toggleDevTools', label: 'Strumenti per sviluppatori' }] },
    { label: 'Aiuto', submenu: [{ label: 'Creative OS Studio ' + app.getVersion(), enabled: false }] },
  ]))
}

if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => { if (finestra) { if (finestra.isMinimized()) finestra.restore(); finestra.focus() } })
  app.whenReady().then(() => {
    protocol.handle(SCHEMA, req => {
      const f = fileDi(req.url)
      if (!f) return new Response('non trovato', { status: 404 })
      return net.fetch(pathToFileURL(f).toString())
    })
    // tutto quello che andrebbe fuori: i caratteri dai file dell'app, il resto alla rete se c'è (e se non c'è, fallisce
    // subito invece di far aspettare)
    protocol.handle('https', req => {
      if (CaratteriOffline.eCaratteri(req.url)) return new Response(CaratteriOffline.css(req.url, caratteri()), { headers: { 'content-type': 'text/css; charset=utf-8' } })
      return net.fetch(req, { bypassCustomProtocolHandlers: true })
    })
    menu()
    apri()
    app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) apri() })
  })
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
}
