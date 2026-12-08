/**
 * Il fotografo del cosmo: fotografa i pianeti veri del simulatore di stateyour con la stessa catena del suo viewer
 * (superficie, clima, erosione, mare: superficie.worker.js) e la stessa resa dei colori (immagineSuperficie: i colori
 * dei materiali, il mare, il ghiaccio, l'ombra dei rilievi). Le foto restano in un rullino per la giornata: lo strumento
 * ne prende un dettaglio (mare, coste, rocce, ghiacci) e lo mette come livello nella tavola, oppure il pianeta intero
 * come disco illuminato dalla sua stella. Niente è inventato: ogni immagine è un luogo di un universo possibile.
 */
import { fullLayer, newCanvas, withLayer, type Sheet } from './sheet'
import type { Tool } from './tools'
import { Mg } from '../mind/palestra'

export type Foto = { n: number; nome: string; mappa: HTMLCanvasElement; disco: HTMLCanvasElement; sistema?: HTMLCanvasElement; mare: boolean; T: number }
const rullino: Foto[] = []
export const fotoDelGiorno = () => rullino

const BASE = '/stateyour/camera/'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const importa = (f: string): Promise<any> => import(/* webpackIgnore: true */ /* turbopackIgnore: true */ BASE + f)

/** fotografa il pianeta all'indirizzo n (se è solido): la mappa intera e il disco visto dallo spazio */
export async function fotografa(n: number, attesa = 45000): Promise<Foto | null> {
  try {
    const C = await importa('cosmo.js'), G = await importa('geologia.js')
    const a = C.indirizzoDi(n), v = { cosmo: a.cosmo, galassia: a.galassia, stella: a.stella, pianeta: a.pianeta }
    const P = C.sistema(v.cosmo, v.galassia, v.stella).pianeti[v.pianeta]
    if (!P || P.tipo === 'gassoso' || !P.interno) return null
    const w = new Worker(BASE + 'superficie.worker.js', { type: 'module' })
    const r = await new Promise<{ se?: { W: number; H: number }; cl?: unknown; mare?: { esiste?: boolean }; errore?: string } | null>(ok => {
      const t = setTimeout(() => ok(null), attesa)
      w.onmessage = e => { clearTimeout(t); ok(e.data) }; w.onerror = () => { clearTimeout(t); ok(null) }
      w.postMessage({ k: JSON.stringify(v), v })
    })
    w.terminate()
    if (!r?.se || r.errore) return null
    const px: Uint8ClampedArray = G.immagineSuperficie(r.se, P.clima.T, r.cl), { W, H } = r.se
    const mappa = newCanvas(W, H); mappa.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(px), W, H), 0, 0)
    // il disco: proiezione ortografica, la luce dalla direzione della stella (come discoPianeta del viewer)
    const N = 512, disco = newCanvas(N, N), g = disco.getContext('2d')!, im = g.createImageData(N, N), luce = Math.atan2(-(P.pos?.[1] ?? 0), -(P.pos?.[0] ?? 1)), lx = Math.cos(luce), ly = Math.sin(luce)
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = (x + 0.5) / N * 2 - 1, q = (y + 0.5) / N * 2 - 1, r2 = u * u + q * q; if (r2 > 1) continue
      const zz = Math.sqrt(1 - r2), lat = Math.asin(-q), lon = Math.atan2(u, zz)
      const i = Math.floor(((lon + Math.PI) / (2 * Math.PI)) * W) % W, j = Math.min(H - 1, Math.floor(((Math.PI / 2 - lat) / Math.PI) * H)), s = (j * W + i) * 4
      const amb = Mg('fotocosmo.luce'), ill = Math.max(0.08, amb + (1 - amb) * (u * lx + q * ly + 0.3 * zz)), o = (y * N + x) * 4
      im.data[o] = px[s] * ill; im.data[o + 1] = px[s + 1] * ill; im.data[o + 2] = px[s + 2] * ill; im.data[o + 3] = 255
    }
    g.putImageData(im, 0, 0)
    // la scala del sistema: lo stesso viewer (mappa.js) allontanato dal pianeta finché si vedono la stella e le orbite
    let sistema: HTMLCanvasElement | undefined
    try {
      const Mp = await importa('mappa.js'), L = 640, cam = Mp.camSuRegione(a, L, L)
      for (let k = 0; k < 6 && cam.livello > 2; k++) Mp.zoomMappa(cam, L / 2, L / 2, 0.4, L, L)
      Mp.zoomMappa(cam, L / 2, L / 2, 0.5, L, L)
      sistema = newCanvas(L, L); Mp.disegnaMappa(sistema.getContext('2d')!, L, L, cam, { nudo: true })
    } catch { sistema = undefined }
    const foto: Foto = { n, nome: C.descriviIndirizzo ? String(C.descriviIndirizzo(a)).slice(0, 80) : `mondo ${n}`, mappa, disco, sistema, mare: !!r.mare?.esiste, T: P.clima?.T ?? 0 }
    rullino.push(foto); if (rullino.length > 6) rullino.shift()
    return foto
  } catch { return null }
}

/**
 * La finestra della mappa che ha più di quello che si cerca, tra candidati presi in fila su una griglia (non scelti a mano):
 * il mare (dove il blu domina), il ghiaccio (chiaro e poco saturo), la costa (mare e terra in parti simili, con molto bordo),
 * i rilievi (terra con più variazione di luce). Lo zoom dice quanto è larga la finestra (1: poco più di metà mappa in altezza).
 */
export function finestraPer(f: Foto, cerca: string, zoom: number) {
  const W = f.mappa.width, H = f.mappa.height, g = f.mappa.getContext('2d')!
  const lato = Math.max(24, Math.round(Math.min(W, H) * Math.min(0.95, 0.55 / Math.max(0.3, zoom))))
  let meglio = { x: 0, y: Math.round(H * 0.2), v: -Infinity }
  const passo = Math.max(8, Math.round(lato / 2))
  for (let y = Math.round(H * 0.12); y + lato <= H * 0.88; y += passo) for (let x = 0; x + lato <= W; x += passo) {
    const d = g.getImageData(x, y, lato, lato).data
    let mare = 0, gh = 0, n = 0, m = 0, m2 = 0, bordo = 0, prec = -1
    for (let i = 0; i < d.length; i += 16) {
      const r = d[i], gg = d[i + 1], b = d[i + 2], l = (0.3 * r + 0.59 * gg + 0.11 * b) / 255, sat = (Math.max(r, gg, b) - Math.min(r, gg, b)) / 255
      const eMare = b > r + 15 && b >= gg ? 1 : 0
      mare += eMare; gh += l > 0.78 && sat < 0.15 ? 1 : 0; m += l; m2 += l * l; n++
      if (prec >= 0 && prec !== eMare) bordo++
      prec = eMare
    }
    const fm = mare / n, va = m2 / n - (m / n) ** 2
    const v = cerca === 'mare' ? fm + va * 2 : cerca === 'ghiaccio' ? gh / n + va : cerca === 'costa' ? (1 - Math.abs(fm - 0.5) * 2) + bordo / n * 4 : (1 - fm) * va * 10
    if (v > meglio.v) meglio = { x, y, v }
  }
  return { x: meglio.x, y: meglio.y, lato }
}

/** lo strumento: un dettaglio di un pianeta vero (il mare se c'è, le coste, i rilievi) o il pianeta intero */
export const fotoCosmo: Tool = {
  id: 'fotocosmo', label: 'Fotografia del cosmo', nature: 'materia',
  pushes: { superfici: 0.3, complessita: 0.15, rumore: 0.1 },
  available: () => rullino.length > 0,
  propose: (_s, c) => {
    const f = rullino[Math.floor(c.r() * rullino.length)], x0 = c.r(), pI = Mg('fotocosmo.intero'), pS = Mg('fotocosmo.sistema'), intero = x0 < pI, sistema = !!f.sistema && x0 >= pI && x0 < pI + pS
    // il dettaglio: una finestra dove c'è più varietà (si prova qualche posto e si tiene quello col contrasto maggiore)
    const W = f.mappa.width, H = f.mappa.height, g = f.mappa.getContext('2d')!, lato = Math.round(Math.min(W, H) * Math.min(0.9, Mg('fotocosmo.lato') + c.r() * Mg('fotocosmo.ampiezza')))
    let meglio = [0, 0], vmax = -1
    for (let k = 0, nk = Math.round(Mg('fotocosmo.cerca')); k < nk; k++) {
      const x = Math.floor(c.r() * (W - lato)), y = Math.floor(H * 0.15 + c.r() * (H * 0.7 - lato)), d = g.getImageData(x, Math.max(0, y), lato, lato).data
      let m = 0, m2 = 0, n = 0; for (let i = 0; i < d.length; i += 16) { const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; m += l; m2 += l * l; n++ }
      const v = m2 / n - (m / n) ** 2; if (v > vmax) { vmax = v; meglio = [x, Math.max(0, y)] }
    }
    return { foto: f.n, intero, sistema, x: meglio[0], y: meglio[1], lato, alpha: 0.7 + c.r() * 0.3 }
  },
  apply: async (s: Sheet, p0) => {
    // il progetto comanda: { vista: 'disco', d, cx, cy } (il pianeta dove e quanto grande, anche tagliato dal bordo) oppure
    // { vista: 'dettaglio', cerca: 'mare' | 'costa' | 'ghiaccio' | 'rilievi', zoom } (la finestra che ha più di quello)
    let p = p0
    if (p0.vista) {
      const vuoleMare = p0.cerca === 'mare' || p0.cerca === 'costa'
      const f0 = rullino.find(x => x.n === p0.foto) ?? (vuoleMare ? rullino.find(x => x.mare) : undefined) ?? rullino[rullino.length - 1]
      if (!f0) return s
      if (p0.vista === 'disco') {
        const cv = newCanvas(s.W, s.H), g = cv.getContext('2d')!, M = Math.min(s.W, s.H), d = M * Number(p0.d ?? 0.62)
        g.drawImage(f0.disco, Number(p0.cx ?? 0.5) * s.W - d / 2, Number(p0.cy ?? 0.5) * s.H - d / 2, d, d)
        return withLayer(s, { ...fullLayer(s, `cosmo${f0.n}`, 'cosmo', cv, 'source-over', Number(p0.alpha ?? 1)), genera: { tool: 'fotocosmo', p: p0 } })
      }
      const fin = finestraPer(f0, String(p0.cerca ?? 'rilievi'), Number(p0.zoom ?? 1))
      p = { foto: f0.n, intero: false, sistema: false, x: fin.x, y: fin.y, lato: fin.lato, alpha: p0.alpha ?? 1 }
    }
    const f = rullino.find(x => x.n === p.foto); if (!f) return s
    const cv = newCanvas(s.W, s.H), g = cv.getContext('2d')!
    if (p.sistema && f.sistema) g.drawImage(f.sistema, 0, 0, s.W, s.H) // la scala del sistema: la stella, le orbite, i pianeti
    else if (p.intero) { const d = Math.min(s.W, s.H) * 0.62; g.drawImage(f.disco, (s.W - d) / 2, (s.H - d) / 2, d, d) }
    else { g.imageSmoothingQuality = 'high'; const L = p.lato as number; g.drawImage(f.mappa, p.x as number, p.y as number, L, L, 0, 0, s.W, s.H) }
    return withLayer(s, fullLayer(s, `cosmo${f.n}`, 'cosmo', cv, 'source-over', p.alpha as number))
  },
}
