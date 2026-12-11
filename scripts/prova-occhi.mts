// Prova degli occhi composti e del corpo a fungo: npx tsx scripts/prova-occhi.mts
// Scene disegnate a regola (sempre diverse: posizione, taglia, colori, sfondo), non foto: verifica la meccanica.
//  1. riconoscere: 4 esempi per cosa col nome, poi 6 nuovi senza nome;
//  2. valore: la rosa sazia «bellezza», il cavallo fa «paura»; il valore passa a esemplari nuovi;
//  3. moto: un disco che scorre a destra e uno che si avvicina (looming).
import { nuovoOcchio, guarda, type Immagine } from '../src/lib/studio-agent/eyes/occhio-composto'
import { nuovoFungo, proiezione, senti, kenyon, ricorda, riconosci, dopamina } from '../src/lib/studio-agent/mind/fungo'

let s = 12345; const r = () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296)
const W = 160, H = 120
function tela(cielo: number[], terra: number[], orizzonte: number): Immagine & { px: (x: number, y: number, c: number[]) => void } {
  const data = new Uint8ClampedArray(W * H * 4)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = y < orizzonte ? cielo : terra, p = (y * W + x) * 4; const n = (r() - 0.5) * 16; data[p] = c[0] + n; data[p + 1] = c[1] + n; data[p + 2] = c[2] + n; data[p + 3] = 255 }
  return { width: W, height: H, data, px: (x, y, c) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const p = (y * W + x) * 4; data[p] = c[0]; data[p + 1] = c[1]; data[p + 2] = c[2] } }
}
type T = ReturnType<typeof tela>
const ellisse = (t: T, cx: number, cy: number, rx: number, ry: number, c: number[], a = 0) => { for (let y = -ry - rx; y <= ry + rx; y++) for (let x = -rx - ry; x <= rx + ry; x++) { const u = x * Math.cos(a) + y * Math.sin(a), v = -x * Math.sin(a) + y * Math.cos(a); if ((u / rx) ** 2 + (v / ry) ** 2 <= 1) t.px(cx + x, cy + y, c) } }
const rett = (t: T, x0: number, y0: number, w: number, h: number, c: number[]) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) t.px(x0 + x, y0 + y, c) }
const j = (c: number[], k = 30) => c.map(v => Math.max(0, Math.min(255, v + (r() - 0.5) * k)))
const cieli = () => j([150, 190, 235], 40), prati = () => j([90, 140, 70], 40)

const DISEGNI: Record<string, () => Immagine> = {
  cavallo: () => { const t = tela(cieli(), prati(), 50 + r() * 20), k = 0.8 + r() * 0.5, cx = 50 + r() * 60, cy = 70 + r() * 10, c = j([r() < 0.5 ? 90 : 40, 60, 40], 40)
    ellisse(t, cx, cy, 24 * k, 10 * k, c); for (const dx of [-18, -12, 12, 18]) rett(t, cx + dx * k, cy + 6 * k, 3 * k, 18 * k, c)
    ellisse(t, cx + 24 * k, cy - 12 * k, 5 * k, 12 * k, c, -0.6); ellisse(t, cx + 32 * k, cy - 22 * k, 8 * k, 4 * k, c, 0.4); ellisse(t, cx - 26 * k, cy, 2 * k, 10 * k, c, 0.4); return t },
  rosa: () => { const t = tela(j([60, 110, 50], 40), j([50, 90, 40], 40), 0), k = 0.8 + r() * 0.5, cx = 50 + r() * 60, cy = 40 + r() * 40, c = j([200, 30, 50], 50)
    rett(t, cx - 1, cy, 3, 50, [40, 110, 30]); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; ellisse(t, cx + Math.cos(a) * 9 * k, cy + Math.sin(a) * 9 * k, 9 * k, 6 * k, c, a) } ellisse(t, cx, cy, 6 * k, 6 * k, j([150, 10, 30], 30)); return t },
  sedia: () => { const t = tela(j([225, 215, 200], 30), j([150, 110, 80], 40), 85 + r() * 10), k = 0.8 + r() * 0.4, x = 50 + r() * 50, y = 40 + r() * 15, c = j([110, 70, 40], 50)
    rett(t, x, y, 5 * k, 55 * k, c); rett(t, x, y + 30 * k, 35 * k, 5 * k, c); rett(t, x + 30 * k, y + 30 * k, 5 * k, 25 * k, c); rett(t, x, y, 5 * k, 30 * k, c); rett(t, x + 3, y + 3, 4 * k, 25 * k, c); return t },
  uccello: () => { const t = tela(cieli(), cieli(), H), k = 0.6 + r() * 0.5, cx = 30 + r() * 100, cy = 25 + r() * 60, c = j([70, 60, 50], 40)
    ellisse(t, cx, cy, 10 * k, 6 * k, c); ellisse(t, cx + 9 * k, cy - 5 * k, 4 * k, 4 * k, c); ellisse(t, cx - 2, cy - 8 * k, 12 * k, 3 * k, c, -0.5 - r() * 0.5); ellisse(t, cx + 14 * k, cy - 5 * k, 3 * k, 1 * k, [220, 170, 40]); return t },
  albero: () => { const t = tela(cieli(), prati(), 75 + r() * 15), k = 0.8 + r() * 0.5, cx = 40 + r() * 80, base = 95 + r() * 15
    rett(t, cx - 4 * k, base - 45 * k, 8 * k, 45 * k, j([90, 60, 30], 30)); ellisse(t, cx, base - 55 * k, 28 * k, 24 * k, j([40, 110, 40], 50)); return t },
}
const O = nuovoOcchio(500), F = nuovoFungo(7)
const vedi = (img: Immagine) => proiezione(guarda(O, img, { passi: 3 }).sguardi[0].pn)
// 1. riconoscere
const nomi = Object.keys(DISEGNI)
for (let rep = 0; rep < 4; rep++) for (const n of nomi) { const kc = kenyon(F, vedi(DISEGNI[n]())); ricorda(F, n, kc) }
let giusti = 0, tot = 0
for (let rep = 0; rep < 6; rep++) for (const n of nomi) { const ris = riconosci(F, kenyon(F, vedi(DISEGNI[n]())), 1)[0]; tot++; if (ris.nome === n) giusti++ }
console.log(`riconoscere senza nome: ${giusti}/${tot} (a caso sarebbe ${Math.round(tot / nomi.length)})`)
// 2. valore
for (let rep = 0; rep < 6; rep++) {
  senti(F, vedi(DISEGNI.rosa())); dopamina(F, { bellezza: 1 })
  senti(F, vedi(DISEGNI.cavallo())); dopamina(F, { paura: -1 })
}
const val = (n: string) => { let v = 0; for (let i = 0; i < 6; i++) { const x = senti(F, vedi(DISEGNI[n]())).valenza; v += (x.bellezza + x.paura) / 6 } return v }
const vr = val('rosa'), vc = val('cavallo'), va = val('albero')
console.log(`valore (nuovi esemplari): rosa ${vr.toFixed(2)}, cavallo ${vc.toFixed(2)}, albero ${va.toFixed(2)}`)
// 3. moto
const disco = (x: number, rad: number) => { const t = tela([200, 200, 200], [200, 200, 200], H); ellisse(t, x, 60, rad, rad, [30, 30, 30]); return t }
const m = guarda(O, disco(84, 12), { passi: 1, prima: disco(80, 12) }).tratti, l = guarda(O, disco(80, 20), { passi: 1, prima: disco(80, 16) }).tratti, f = guarda(O, disco(80, 12), { passi: 1, prima: disco(80, 12) }).tratti
console.log(`moto: fermo ${f['vista:moto'].toFixed(3)}, scorre ${m['vista:moto'].toFixed(3)} (flusso-x ${m['vista:flusso-x'].toFixed(3)}), si avvicina: espansione ${l['vista:avvicina'].toFixed(3)}`)
console.log(`impulsi spesi dal corpo a fungo: ${Math.round(F.impulsi)}`)
let errori = 0
if (giusti / tot < 0.6) { console.log('✗ riconosce poco'); errori++ }
if (!(vr > va && va > vc)) { console.log('✗ il valore non si è imparato bene'); errori++ }
if (!(m['vista:moto'] > f['vista:moto'] * 3 && m['vista:flusso-x'] > 0 && l['vista:avvicina'] > 0)) { console.log('✗ moto'); errori++ }
// 4. vista e parole insieme (servono lessico, enciclopedia, descrizioni): l'atteggiamento passa alle parole simili
{
  const { readFileSync } = await import('node:fs'); const { join } = await import('node:path')
  globalThis.fetch = (async (u: string) => { try { return new Response(readFileSync(join(process.cwd(), 'public', u))) } catch { return new Response(null, { status: 404 }) } }) as typeof fetch
  const { loadConcepts } = await import('../src/lib/studio-agent/reader/concepts')
  const { loadEnciclopedia } = await import('../src/lib/studio-agent/reader/enciclopedia')
  const { loadDescrizioni } = await import('../src/lib/studio-agent/reader/descrizione')
  const { nuovaVista, guardaCosa, sentiPoi, immagina, diciCosaVedi } = await import('../src/lib/studio-agent/mind/guardare')
  await loadConcepts(); await loadEnciclopedia(); await loadDescrizioni()
  const V = nuovaVista(99)
  for (let rep = 0; rep < 5; rep++) for (const n of nomi) {
    guardaCosa(V, DISEGNI[n](), n)
    if (n === 'rosa') sentiPoi(V, { bellezza: 1 }); if (n === 'cavallo') sentiPoi(V, { paura: -1 })
  }
  const im = (w: string) => { const x = immagina(V, w); return x.valenza.bellezza + x.valenza.paura }
  const parole = ['rosa', 'tulipano', 'cavallo', 'puledro', 'sedia', 'tavolo']
  console.log('immaginare (senza vedere):', parole.map(w => `${w} ${im(w).toFixed(2)}`).join(', '))
  console.log('cosa vede:', ['cavallo', 'rosa', 'albero'].map(n => diciCosaVedi(V, DISEGNI[n]())).join(' | '))
  if (!(im('rosa') > im('sedia') && im('cavallo') < im('sedia') && im('puledro') < im('tavolo'))) { console.log('✗ atteggiamento verso le parole'); errori++ }
}
console.log(errori ? `${errori} errori` : 'tutto bene'); process.exit(errori ? 1 : 0)
