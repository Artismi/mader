// Un abitante lavora da sé. Parte da quello che è (i suoi interessi, il suo gusto: i dati veri della città), cerca online,
// sceglie cosa rappresentare, capisce le parti, e rielabora: nessun elenco di risultati, solo i verbi semplici di chi
// lavora con le mani (girare una parte, toglierla, farla crescere, vestirla con quello che ha trovato altrove) scelti e
// dosati dal suo gusto. La tavolozza e le trame vengono dalle immagini della sua ricerca. Racconta cosa ha fatto e perché.
import { capisciConDettagli, ridisegnaTutto } from './dettagli'
import { capisciParti, posaParti, type Parti } from './parti'
import { ridisegna, rendiRidisegno } from './ridisegna'
import { relationsOf, inglese, categorieNome, chiRimandaA, ingleseCome } from '../reader/concepts'
import { concreto } from '../mind/arte'
type Pt = [number, number]
export type Abitante = { nome: string; interessi: Record<string, number>; gusto: Record<string, number> }
export type Attrezzi = { cerca: (q: string) => Promise<{ url: string; titolo: string }[]>; carica: (url: string) => Promise<HTMLImageElement | null>; traduci: (parola: string) => Promise<string> }

const hex = (c: number[]) => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')
const lum = (c: number[]) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]

/** la tavolozza di un'immagine: i colori delle sue macchie, pesati per quanto sono grandi, ridotti a pochi (k-medie) */
function tavolozzaDi(im: HTMLImageElement, k = 5): string[] {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(im, 0, 0, 64, 64); const d = g.getImageData(0, 0, 64, 64).data
  const px: number[][] = []; for (let i = 0; i < 64 * 64; i++) px.push([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]])
  const sorted = px.slice().sort((a, b) => lum(a) - lum(b)); let cen = Array.from({ length: k }, (_, j) => sorted[Math.floor((j + 0.5) / k * sorted.length)].slice())
  for (let it = 0; it < 8; it++) { const s = cen.map(() => [0, 0, 0, 0]); for (const p of px) { let b = 0, bd = Infinity; cen.forEach((c2, j) => { const dd = (p[0] - c2[0]) ** 2 + (p[1] - c2[1]) ** 2 + (p[2] - c2[2]) ** 2; if (dd < bd) { bd = dd; b = j } }); s[b][0] += p[0]; s[b][1] += p[1]; s[b][2] += p[2]; s[b][3]++ } cen = s.map((q, j) => q[3] ? [q[0] / q[3], q[1] / q[3], q[2] / q[3]] : cen[j]) }
  return cen.sort((a, b) => lum(a) - lum(b)).map(hex)
}
/** la tavolozza spinta dal gusto: il contrasto allarga la distanza fra scuro e chiaro, la saturazione la spinge */
function dosa(tav: string[], gusto: Record<string, number>): string[] {
  const c = tav.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))), sat = 0.6 + (gusto.saturazione ?? 0.5) * 0.9
  return c.map((x, j) => { const t = j / Math.max(1, c.length - 1), spinta = ((gusto.contrasto ?? 0.5) - 0.5) * 120 * (t - 0.5) * 2, l = lum(x); return hex(x.map(v => l + (v - l) * sat + spinta)) })
}

/** è una figura che so capire? intera, staccata dal fondo, con almeno tre parti */
async function figuraDa(im: HTMLImageElement) {
  const { G, D } = capisciConDettagli(im, im.naturalWidth, im.naturalHeight), N = G.N
  let n = 0, tocca = 0; for (let i = 0; i < N * N; i++) if (G.M[i]) { n++; const x = i % N, y = (i / N) | 0; if (x < 2 || y < 2 || x > N - 3 || y > N - 3) tocca++ }
  if (n < N * N * 0.04 || n > N * N * 0.6 || tocca > N * 0.5) return null
  const P = capisciParti(G.M, N); if (P.parti.length < 3) return null
  return { G, D, P }
}

/** parole concrete vicine alle passioni, per la trama (un tessuto, una corteccia, un cielo) */
function candidatiTrama(int: string[], r: () => number): string[] { return int.flatMap(p => relationsOf(p, 2).map(t => t.b)).filter(w => w && concreto(w) && inglese(w)).sort(() => r() - 0.5).slice(0, 4) }

export async function lavora(A: Abitante, T: Attrezzi, r: () => number, S = 520): Promise<{ opera: HTMLCanvasElement; diario: string[]; soggetto?: HTMLImageElement; trama?: HTMLImageElement }> {
  const diario: string[] = [], g = A.gusto, int = Object.entries(A.interessi).sort((a, b) => b[1] - a[1]).map(e => e[0])
  // 1. cosa rappresentare: dalle sue passioni (spesso astratte: il tessuto, la luce, la cucina) cammina nel lessico verso
  //    cose concrete collegate (che tipo di cosa è, di cosa è fatta, cosa ne fa parte, a cosa somiglia), le cerca per nome
  //    e tiene la prima che sa capire come figura. Dove arriva lo decide il caso e la sua curiosità, non un elenco.
  let fig: Awaited<ReturnType<typeof figuraDa>> = null, soggetto: HTMLImageElement | undefined, perche = ''
  const visti = new Set<string>(), strada: { w: string; da: string; rel: string }[] = []
  for (const p of int.slice(0, 4)) { strada.push({ w: p, da: '', rel: '' }); for (const t of relationsOf(p, 3)) { if (t.b && !visti.has(t.b)) { visti.add(t.b); strada.push({ w: t.b, da: p, rel: t.rel }) } } }
  // un secondo passo dalle parole concrete trovate
  for (const x of strada.slice()) if (concreto(x.w)) for (const t of relationsOf(x.w, 1)) if (t.b && !visti.has(t.b)) { visti.add(t.b); strada.push({ w: t.b, da: x.w, rel: t.rel }) }
  const candidati = strada.filter(x => concreto(x.w) && inglese(x.w)).sort(() => r() - 0.5).slice(0, 10)
  diario.push(`dalle mie passioni (${int.slice(0, 4).join(', ')}) arrivo a: ${candidati.map(c => c.w).join(', ') || 'niente di concreto'}`)
  for (const c of candidati) { const en = inglese(c.w)!, ris = [...await T.cerca(en + ' drawing'), ...await T.cerca(en)]; diario.push(`cerco «${c.w}» (${en})${c.da ? `, che viene da ${c.da}` : ''}: ${ris.length} immagini`)
    for (const x of ris.slice(0, 12)) { const im = await T.carica(x.url); if (!im) continue; const f = await figuraDa(im); if (f) { fig = f; soggetto = im; perche = `${c.w}${c.da ? ` (ci sono arrivato da ${c.da})` : ''}: «${x.titolo.replace(/^File:/, '').slice(0, 60)}»`; break } }
    if (fig) break }
  if (!fig || !soggetto) { diario.push('non trovo niente che sappia capire come figura: oggi guardo e basta'); const c = document.createElement('canvas'); c.width = c.height = S; return { opera: c, diario } }
  diario.push(`scelgo di lavorare su ${perche}: la capisco in ${fig.P.parti.length} parti (${fig.P.parti.map(p => p.indirizzo).filter(Boolean).slice(0, 5).join(', ')}…)`)
  // 2. la trama e i colori: da un'altra delle sue passioni
  let trama: HTMLImageElement | undefined, tav: string[] = ['#222222', '#555555', '#999999', '#dddddd', '#f4f0e6']
  for (const parola of [...int.slice(1, 5), ...candidatiTrama(int, r)].sort(() => r() - 0.5)) { const en = inglese(parola) ?? parola, ris = await T.cerca(en + ' pattern'); const x = ris[Math.floor(r() * Math.min(6, ris.length))]; if (!x) continue
    const im = await T.carica(x.url); if (!im) continue; trama = im; tav = dosa(tavolozzaDi(im), g); diario.push(`per i colori e la trama guardo ${parola}: «${x.titolo.replace(/^File:/, '').slice(0, 50)}»`); break }
  // 3. i gesti, dosati dal gusto (quanti: la complessità; quali: diagonali → girare, vuoto → togliere, squilibrio → far crescere o calare, densità → vestire)
  const P: Parti = fig.P, foglie = P.parti.filter(p => p.madre >= 0), angoli: Record<number, number> = {}, scale: Record<number, number> = {}, tolte = new Set<number>(), vestite = new Set<number>()
  const pesi = { gira: 0.2 + (g.diagonali ?? 0.5), togli: (g.vuoto ?? 0.4) * 0.8, cresci: 0.2 + (g.squilibrio ?? 0.4), vesti: 0.3 + (g.densita ?? 0.5) * 1.2 }, quanti = 1 + Math.round((g.complessita ?? 0.5) * 4)
  const scegli = () => { const tot = Object.values(pesi).reduce((s, v) => s + v, 0); let x = r() * tot; for (const [k, v] of Object.entries(pesi)) { x -= v; if (x <= 0) return k } return 'gira' }
  for (let i = 0; i < quanti && foglie.length; i++) { const gesto = scegli(), p = foglie[Math.floor(r() * foglie.length)]
    if (gesto === 'gira') { angoli[p.id] = (angoli[p.id] ?? 0) + (r() - 0.5) * 1.4 * (g.diagonali ?? 0.5) * 2; diario.push(`giro ${p.indirizzo} (mi piacciono le diagonali)`) }
    else if (gesto === 'togli' && foglie.length - tolte.size > 2) { tolte.add(p.id); diario.push(`tolgo ${p.indirizzo}: voglio vuoto attorno`) }
    else if (gesto === 'cresci') { scale[p.id] = r() < 0.5 ? 1.25 + (g.squilibrio ?? 0.4) : 0.7; diario.push(`${scale[p.id] > 1 ? 'faccio crescere' : 'rimpicciolisco'} ${p.indirizzo}: lo squilibrio mi interessa`) }
    else if (trama) { vestite.add(p.id); diario.push(`vesto ${p.indirizzo} con la trama che ho trovato`) } }
  if (trama && !vestite.size && (g.densita ?? 0) > 0.4) { vestite.add(P.radice); diario.push('vesto il corpo con la trama') }
  // 4. costruire: la posa, il ridisegno a macchie e segni nella sua tavolozza, le parti tolte, le parti vestite
  const Q = posaParti(P, angoli, scale), N = P.N
  const M = Uint8Array.from(Q.M, (v, i) => v && !tolte.has(Q.lab[i]) ? 1 : 0)
  const G2 = { ...fig.G, M, muovi: Q.muovi }
  const mano = { tremito: (g.complessita ?? 0.5) * 0.8, rastremo: 0.5 + (g.contrasto ?? 0.5) * 0.4, sintesi: Math.max(0, 0.6 - (g.densita ?? 0.5)), peso: 0.6 + (g.contrasto ?? 0.5) * 0.8 }
  const opera = document.createElement('canvas'); opera.width = opera.height = S; const og = opera.getContext('2d')!
  og.fillStyle = tav[tav.length - 1]; og.fillRect(0, 0, S, S)
  const fig2 = ridisegnaTutto(G2, fig.D, S, tav, mano, r)
  // sui terzi o al centro, come vuole il suo gusto
  const dx = ((g.terzi ?? 0.5) > 0.6 ? (r() < 0.5 ? -1 : 1) * S / 6 : 0)
  og.drawImage(fig2, dx, 0)
  if (trama && vestite.size) { const R = ridisegna(trama, trama.naturalWidth, trama.naturalHeight, { lato: 200, massimo: 300 }), tc = rendiRidisegno(R, S), k = S / N
    // la trama nei colori della tavolozza (per luce), solo dentro le parti vestite
    const lay = document.createElement('canvas'); lay.width = lay.height = S; const lg = lay.getContext('2d')!; lg.drawImage(tc, 0, 0, S, S)
    const d = lg.getImageData(0, 0, S, S), tv = tav.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)))
    for (let Y = 0; Y < S; Y++) for (let X = 0; X < S; X++) { const i = (Y * S + X) * 4, x = Math.floor((X - dx) / k), y = Math.floor(Y / k); const l = x >= 0 && x < N ? Q.lab[y * N + x] : -1
      if (l < 0 || !vestite.has(l) || !M[y * N + x]) { d.data[i + 3] = 0; continue } const t = Math.min(0.999, lum([d.data[i], d.data[i + 1], d.data[i + 2]]) / 255) * (tv.length - 1), a = Math.floor(t), f = t - a
      for (let q = 0; q < 3; q++) d.data[i + q] = tv[a][q] * (1 - f) + tv[Math.min(tv.length - 1, a + 1)][q] * f; d.data[i + 3] = 200 }
    lg.putImageData(d, 0, 0); og.drawImage(lay, 0, 0) }
  return { opera, diario, soggetto, trama }
}
export type { Pt }

// ── disegnare la propria ricerca: più figure viste dello stesso soggetto → figure proprie → una scena, a mano ──
import { monta, componiScena, disegnaScena, type Vista } from './costruisci'
import type { ManoDisegno } from './amano'
/** la mano di un abitante dal suo gusto: lo strumento, il peso, la ricerca della linea (la stessa persona ha sempre la sua mano) */
export function manoDi(g: Record<string, number>, tav: string[]): ManoDisegno {
  const segno = (g.contrasto ?? 0.5) > 0.62 && (g.saturazione ?? 0.5) > 0.5 ? 'pennello' : (g.densita ?? 0.5) > 0.5 && (g.complessita ?? 0.5) < 0.5 ? 'carbone' : 'penna'
  return { segno, tremito: 0.2 + (g.squilibrio ?? 0.4) * 0.9, sintesi: Math.max(0, 0.8 - (g.complessita ?? 0.5)), peso: 0.7 + (g.contrasto ?? 0.5) * 1.1, fitto: 0.2 + (g.densita ?? 0.5) * 0.9, ricerca: 1 + Math.round((g.complessita ?? 0.5) * 2), invenzione: (g.diagonali ?? 0.4) * 0.6, inchiostro: tav[0], carta: tav[tav.length - 1], velature: (g.saturazione ?? 0.5) > 0.5 ? tav.slice(1, -1) : undefined }
}
export async function disegnaRicerca(A: Abitante, T: Attrezzi, r: () => number, S = 640): Promise<{ opera: HTMLCanvasElement; diario: string[]; visti: HTMLImageElement[] }> {
  const diario: string[] = [], g = A.gusto, int = Object.entries(A.interessi).sort((a, b) => b[1] - a[1]).map(e => e[0])
  const visti2 = new Set<string>(), strada: { w: string; da: string }[] = []
  for (const p of int.slice(0, 4)) { strada.push({ w: p, da: '' }); for (const t of relationsOf(p, 3)) if (t.b && !visti2.has(t.b)) { visti2.add(t.b); strada.push({ w: t.b, da: p }) } }
  for (const x of strada.slice()) if (concreto(x.w)) for (const t of relationsOf(x.w, 1)) if (t.b && !visti2.has(t.b)) { visti2.add(t.b); strada.push({ w: t.b, da: x.w }) }
  // e all'indietro: le cose che appartengono alle sue passioni o ne sono tipi e parti (la cucina ha pentole, il cosmo ha stelle)
  for (const x of strada.slice(0, 40)) for (const t of chiRimandaA(x.w, 40)) if (t.b && !visti2.has(t.b)) { visti2.add(t.b); strada.push({ w: t.b, da: x.w }) }
  // si disegna una cosa che ha un corpo: un animale, un oggetto, una pianta, un corpo, un cibo (non un luogo, una sostanza, un'idea)
  const FIG = new Set(['animale', 'oggetto', 'corpo', 'pianta', 'cibo'])
  const candidati = strada.filter(x => categorieNome(x.w).some(c => FIG.has(c)) && ingleseCome(x.w, FIG)).sort(() => r() - 0.5).slice(0, 12)
  diario.push(`dalle mie passioni (${int.slice(0, 4).join(', ')}) penso a: ${candidati.map(c => c.w).join(', ')}`)
  // per ogni soggetto possibile, cerca più figure: ne servono almeno tre per farsene un'idea propria
  const soggetti: { w: string; viste: Vista[]; imgs: HTMLImageElement[] }[] = []
  for (const c of candidati) { if (soggetti.length >= 2) break; const en = ingleseCome(c.w, FIG)!
    // si tengono solo le immagini che parlano davvero di quella cosa (il nome nel titolo), non quelle che dicono «drawing»
    const parola = en.toLowerCase().split(/\s+/).pop()!, tutte = [...await T.cerca(en + ' drawing'), ...await T.cerca(en)]
    const ris = tutte.filter((x, i) => x.titolo.toLowerCase().includes(parola) && tutte.findIndex(y => y.url === x.url) === i), viste: Vista[] = [], imgs: HTMLImageElement[] = []
    for (const x of ris.slice(0, 24)) { if (viste.length >= 4) break; const im = await T.carica(x.url); if (!im) continue; const f = await figuraDa(im); if (!f || f.P.parti.length < 3) continue
      const N = f.G.N, tono = new Float32Array(N * N); const cimg = document.createElement('canvas'); cimg.width = cimg.height = N; const cg = cimg.getContext('2d')!; cg.fillStyle = '#fff'; cg.fillRect(0, 0, N, N); const k = N / Math.max(im.naturalWidth, im.naturalHeight); cg.drawImage(im, (N - im.naturalWidth * k) / 2, (N - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k)
      const d = cg.getImageData(0, 0, N, N).data; for (let i = 0; i < N * N; i++) tono[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255
      viste.push({ P: f.P, tono, segni: f.D.segni, nome: `«${x.titolo.replace(/^File:/, '').slice(0, 40)}»` }); imgs.push(im) }
    diario.push(`cerco «${c.w}» (${en})${c.da ? `, ci arrivo da ${c.da}` : ''}: ${ris.length} immagini, ne capisco ${viste.length}`)
    if (viste.length >= 3) soggetti.push({ w: c.w, viste, imgs }) }
  if (!soggetti.length) { diario.push('non ho visto abbastanza per farmene un\'idea: oggi guardo e basta'); const c = document.createElement('canvas'); c.width = c.height = S; return { opera: c, diario, visti: [] } }
  // le figure proprie: per ogni soggetto, due o tre montate mescolando le figure viste (quanto mescola: la sua curiosità di gusto)
  const mie: Vista[] = []
  // si mescolano solo figure che si somigliano (stesso numero di parti, circa, e stessa proporzione): un cavaliere non presta il braccio a un elmo
  const forma = (x: Vista) => { const N = x.P.N, G = 32, F = new Uint8Array(G * G); let x0 = N, x1 = 0, y0 = N, y1 = 0; for (let i = 0; i < N * N; i++) if (x.P.M[i]) { const a = i % N, c = (i / N) | 0; x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, c); y1 = Math.max(y1, c) }
    for (let i = 0; i < N * N; i++) if (x.P.M[i]) { const u = Math.floor(((i % N) - x0) / Math.max(1, x1 - x0 + 1) * G), v = Math.floor((((i / N) | 0) - y0) / Math.max(1, y1 - y0 + 1) * G); F[v * G + u] = 1 } return F }
  // si mescolano solo figure le cui sagome, messe nella stessa scatola, combaciano (anche allo specchio)
  const iou = (A: Uint8Array, B: Uint8Array, sp: boolean) => { let a = 0, o = 0; for (let v = 0; v < 32; v++) for (let u = 0; u < 32; u++) { const x = A[v * 32 + u], y = B[v * 32 + (sp ? 31 - u : u)]; if (x && y) a++; if (x || y) o++ } return o ? a / o : 0 }
  const simili = (v: Vista[], b: number) => { const fb = forma(v[b]); return v.map((x, i) => ({ x, i })).filter(({ x, i }) => i === b || Math.max(iou(fb, forma(x), false), iou(fb, forma(x), true)) > 0.62) }
  for (const s of soggetti) for (let i = 0; i < 2; i++) { const base0 = Math.floor(r() * s.viste.length), gruppo = simili(s.viste, base0), vv = gruppo.map(x => x.x), base = gruppo.findIndex(x => x.i === base0), m = monta(vv, base, r, { mescola: 0.4 + (g.complessita ?? 0.5) * 0.5, proporzioni: 0.2 + (g.squilibrio ?? 0.4) * 0.6 })
    mie.push(m.V); diario.push(`faccio ${s.w} a modo mio, partendo da ${vv[base].nome}${m.dice.length ? `; ${m.dice.slice(0, 3).join('; ')}` : ''}`) }
  // la tavolozza: dalle immagini viste, dosata dal gusto
  const tav = dosa(tavolozzaDi(soggetti[0].imgs[0]), g).sort((a, b) => { const l = (h: string) => [1, 3, 5].reduce((s, i, j) => s + parseInt(h.slice(i, i + 2), 16) * [0.3, 0.59, 0.11][j], 0); return l(a) - l(b) })
  const mano = manoDi(g, [tav[0], ...tav.slice(1, -1), '#f4ede0'])
  const Sc = componiScena(mie, mano, { vuoto: g.vuoto ?? 0.4, squilibrio: g.squilibrio ?? 0.4, terzi: g.terzi ?? 0.5, densita: g.densita ?? 0.5 }, r)
  diario.push(`compongo: ${Sc.figure.length} figure, la terra al ${Math.round(Sc.orizzonte * 100)}% del foglio; disegno a ${mano.segno}`)
  return { opera: disegnaScena(Sc, S, r), diario, visti: soggetti.flatMap(s => s.imgs) }
}
