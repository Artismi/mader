// La seduta: una tavola si calcola discutendo. Non è uno spettacolo e non è un elenco di regole: è un calcolo distribuito.
// Al tavolo siede chi l'ha fatta e chi lavora con lui (amici, chi ricerca gli stessi temi). Facilita ogni volta qualcuno
// di diverso, che se la sente: tiene l'ordine del giorno, dà la parola a chi alza la mano, annota.
// Gli occhi: ognuno guarda la tavola scomponendola. C'è l'immagine mentale semantica (gli elementi: la figura, i pezzi
// delle ricerche, i testi, i fondi; dove stanno, quanto pesano, cosa coprono, quanto escono dal foglio) e quella
// illustrata (la tavola resa e divisa in macchie: quante zone, quanto comanda la più forte), più le misure dell'occhio
// della città (equilibrio, vuoto, contrasto, complessità, terzi, simmetria). Tutto diventa un vettore di quantità: la vista.
// Il gusto di ognuno è dove vorrebbe ogni quantità e quanto ci tiene, ricavato dai suoi geni (una formula, non dei casi).
// L'obiezione è la quantità più lontana da dove la vuole; la proposta la cerca lui stesso, provando trasformazioni a caso
// della tavola (spostare, scalare, schiarire, riordinare, togliere, portare un pezzo della sua ricerca, una fascia sotto un
// testo) e tenendo quella che per lui migliora di più. Poi la prova il tavolo: si tiene se nessuno ci perde troppo e se il
// più scontento sta meglio. Si va avanti finché nessuno ha più obiezioni forti o i giri finiscono.
import type { Sheet, Layer } from './sheet'
import { flatten } from './sheet'
import { disegnoUtile } from './sagoma'
import { rasterize, measure } from '../eyes/measure'
import { ratio } from '../eyes/judgement'
import type { Features } from '../core/types'
import { uid } from '../core/rng'

export type Seduto = { id: string; nome: string; geni: Record<string, number>; tema?: string }
export type Pezzo = { id: string; chi: string; tema: string; parte: string; cv: HTMLCanvasElement; perche: string }

const G = (p: Seduto, k: string) => p.geni[k] ?? 0.5
const cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const lum = (r: number, g: number, b: number) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
const TXT = (l: Layer) => !!l.meta?.text || /testo|tipografia|etichette|firma|piastra/.test(l.kind)

// ── gli occhi ─────────────────────────────────────────────────────────────────────────────────────────────────────
/** le quantità che si guardano, coi loro nomi (per dirle) */
export const QUANTITA = { squilibrio: 'lo squilibrio', vuoto: 'il vuoto', contrasto: 'il contrasto', complessita: 'la complessità', terzi: 'i punti forti', simmetria: 'la simmetria',
  macchie: 'quante macchie si vedono', dominio: 'quanto comanda la macchia più forte', gerarchia: 'quanto comanda la figura sugli altri elementi', coperto: 'quanto i testi coprono le figure',
  tagliato: 'quanto le figure escono dal foglio', leggi: 'quanto si leggono i testi', rumore: 'quanto è granulosa' } as const
export type Vista = Record<keyof typeof QUANTITA, number>

const forzaDi = new WeakMap<HTMLCanvasElement, number>()
/** quanto un elemento, da solo, si fa vedere (il suo contrasto interno), calcolato una volta */
function forza(cv: HTMLCanvasElement) {
  const v = forzaDi.get(cv); if (v !== undefined) return v
  const S = 24, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(cv, 0, 0, S, S)
  const d = g.getImageData(0, 0, S, S).data; let m = 0, m2 = 0, a = 0
  for (let i = 0; i < d.length; i += 4) { const w = d[i + 3] / 255, x = lum(d[i], d[i + 1], d[i + 2]); m += x * w; m2 += x * x * w; a += w }
  const f = a ? Math.sqrt(Math.max(0, m2 / a - (m / a) ** 2)) * 2 + 0.15 * (a / (S * S)) : 0; forzaDi.set(cv, f); return f
}
const inchiostroDi = new WeakMap<HTMLCanvasElement, [number, number, number, number]>()
/** dove c'è davvero qualcosa nel livello (molti livelli sono grandi quanto il foglio, ma l'inchiostro sta in un angolo) */
function inchiostro(cv: HTMLCanvasElement): [number, number, number, number] {
  const v = inchiostroDi.get(cv); if (v) return v
  const S = 64, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(cv, 0, 0, S, S)
  const d = g.getImageData(0, 0, S, S).data; let x0 = S, x1 = -1, y0 = S, y1 = -1
  for (let i = 0; i < S * S; i++) if (d[i * 4 + 3] > 24) { const x = i % S, y = (i / S) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  const b: [number, number, number, number] = x1 < 0 ? [0.5, 0.5, 0.5, 0.5] : [x0 / S, (x1 + 1) / S, y0 / S, (y1 + 1) / S]; inchiostroDi.set(cv, b); return b
}
const scatola = (s: Sheet, l: Layer) => { const side = Math.min(s.W, s.H) * l.scale, k = side / Math.max(l.canvas.width, l.canvas.height), W = l.canvas.width * k / s.W, H = l.canvas.height * k / s.H, [a, b, c, d] = inchiostro(l.canvas)
  const x0 = l.x - W / 2 + a * W, x1 = l.x - W / 2 + b * W, y0 = l.y - H / 2 + c * H, y1 = l.y - H / 2 + d * H; return { x0, x1, y0, y1, w: x1 - x0, h: y1 - y0 } }
const interseca = (a: ReturnType<typeof scatola>, b: ReturnType<typeof scatola>) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0))

/** guardare la tavola: scomporla (gli elementi e le macchie) e misurarla */
export function guarda(s: Sheet): Vista {
  const k = 0.2, c = flatten(s, k), f: Features = measure(rasterize(c))
  // l'immagine illustrata: le macchie (colori ridotti, zone connesse), quante sono e quanto comanda la più grande
  const g = c.getContext('2d', { willReadFrequently: true })!, W = c.width, H = c.height, d = g.getImageData(0, 0, W, H).data, q = new Int32Array(W * H)
  for (let i = 0; i < W * H; i++) q[i] = ((d[i * 4] >> 6) << 4) | ((d[i * 4 + 1] >> 6) << 2) | (d[i * 4 + 2] >> 6)
  const lab = new Int32Array(W * H).fill(-1), dim: number[] = []
  for (let i = 0; i < W * H; i++) { if (lab[i] >= 0) continue; const id = dim.length, st = [i]; lab[i] = id; let n = 0
    while (st.length) { const j = st.pop()!; n++; const x = j % W, y = (j / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const t = Y * W + X; if (lab[t] < 0 && q[t] === q[i]) { lab[t] = id; st.push(t) } } }
    dim.push(n) }
  const ord = dim.slice().sort((a, b) => b - a), sopra = ord.filter(n => n > W * H * 0.01), fondo = ord[0] ?? 0
  // l'immagine semantica: gli elementi coi loro posti e pesi
  const el = s.layers.filter(l => !TXT(l) && l.kind !== 'fondo' && l.kind !== 'fascia').map(l => { const b = scatola(s, l), dentro = Math.max(0, Math.min(1, b.x1) - Math.max(0, b.x0)) * Math.max(0, Math.min(1, b.y1) - Math.max(0, b.y0))
    return { l, b, peso: dentro * l.alpha * forza(l.canvas) * (l.kind === 'disegno' ? 1.3 : 1), fuori: b.w * b.h ? 1 - dentro / (b.w * b.h) : 0 } }).sort((a, b) => b.peso - a.peso)
  const tot = el.reduce((a, e) => a + e.peso, 0), testi = s.layers.filter(l => l.meta?.text)
  const coperto = testi.length && el.length ? Math.max(...testi.map(t => { const bt = scatola(s, t), a = bt.w * bt.h || 1; return el.slice(0, 2).reduce((m, e) => Math.max(m, interseca(bt, e.b) / a), 0) })) : 0
  // i testi: quanto si leggono sul fondo che hanno davvero sotto (contrasto col colore e quanto quel fondo è agitato)
  const senza = flatten({ ...s, layers: s.layers.filter(l => !l.meta?.text) }, k), g2 = senza.getContext('2d', { willReadFrequently: true })!
  const leggi = testi.length ? Math.min(...testi.map(t => { const b = scatola(s, t), x0 = Math.max(0, Math.floor(b.x0 * W)), y0 = Math.max(0, Math.floor(b.y0 * H)), w = Math.max(1, Math.min(W - x0, Math.ceil(b.w * W))), h = Math.max(1, Math.min(H - y0, Math.ceil(b.h * H)))
    const dd = g2.getImageData(x0, y0, w, h).data; let m = 0, m2 = 0, n = 0; for (let i = 0; i < dd.length; i += 4) { const v = lum(dd[i], dd[i + 1], dd[i + 2]); m += v; m2 += v * v; n++ }
    m /= n; const agit = Math.sqrt(Math.max(0, m2 / n - m * m)), hex = '#' + Math.round(m * 255).toString(16).padStart(2, '0').repeat(3)
    return cl((ratio(t.meta!.color, hex) - 1) / 6) * 0.7 + cl(1 - agit * 4) * 0.3 })) : 1
  return { squilibrio: f.squilibrio, vuoto: f.vuoto, contrasto: f.contrasto, complessita: f.complessita, terzi: f.terzi, simmetria: f.simmetria,
    macchie: cl(sopra.length / 30), dominio: cl((sopra[1] ?? 0) / Math.max(1, W * H - fondo) * 2), gerarchia: tot ? el[0].peso / tot : 0, coperto, tagliato: el.slice(0, 2).reduce((m, e) => Math.max(m, e.fuori), 0), leggi, rumore: cl((f.rumore ?? 0) * 1.5) }
}

// ── il gusto: dove vuole ogni quantità e quanto ci tiene, dai geni ──────────────────────────────────────────────────
export function gustoDi(p: Seduto): { vuole: Vista; peso: Vista } {
  const v = (k: string) => G(p, k)
  return {
    vuole: { squilibrio: 0.15 + 0.35 * (1 - v('simmetria')) * v('novita'), vuoto: 0.2 + 0.55 * v('vuoto'), contrasto: 0.3 + 0.55 * v('contrasto'), complessita: 0.15 + 0.6 * v('complessita'), terzi: 0.3 + 0.5 * (1 - v('simmetria')), simmetria: 0.2 + 0.6 * v('simmetria'),
      macchie: 0.1 + 0.5 * v('complessita') * (1 - v('vuoto')), dominio: 0.3 + 0.5 * v('forza'), gerarchia: 0.35 + 0.5 * v('forza'), coperto: 0.25 * v('novita'), tagliato: 0.3 * v('novita') * v('ostinazione'), leggi: 0.55 + 0.45 * v('testi'), rumore: 0.03 + 0.25 * v('complessita') * v('novita') },
    peso: { squilibrio: 0.6 + v('simmetria'), vuoto: 0.4 + v('vuoto'), contrasto: 0.4 + v('contrasto'), complessita: 0.4 + v('complessita'), terzi: 0.3 + (1 - v('simmetria')) * 0.6, simmetria: 0.2 + v('simmetria') * 0.6,
      macchie: 0.3 + v('vuoto') * 0.6, dominio: 0.3 + v('forza') * 0.6, gerarchia: 0.5 + v('forza'), coperto: 0.4 + v('testi'), tagliato: 0.3 + (1 - v('novita')), leggi: 0.6 + v('testi') * 1.2, rumore: 1.2 + (1 - v('complessita')) * 1.5 },
  }
}
/** il voto di uno: quanto la vista è vicina al suo gusto (e al gusto della città); e la quantità che gli pesa di più */
export function giudica(p: Seduto, v: Vista, citta: number) {
  const { vuole, peso } = gustoDi(p), scarti = (Object.keys(QUANTITA) as (keyof Vista)[]).map(k => ({ k, d: peso[k] * (v[k] - vuole[k]) ** 2 }))
  const voto = cl(Math.exp(-scarti.reduce((s, x) => s + x.d, 0) * 1.6) + (citta - 0.5) * 0.2)
  return { voto, peggio: scarti.sort((a, b) => b.d - a.d)[0], vuole }
}

// ── le trasformazioni possibili (le mani che provano) ───────────────────────────────────────────────────────────────
export function prova(s: Sheet, p: Seduto, pezzi: Pezzo[], r: () => number, carta: string): { s: Sheet; detto: string } | null {
  const L = s.layers.map(l => ({ ...l })), el = L.filter(l => !TXT(l) && l.kind !== 'fondo' && !(l.genera?.p as { imp?: unknown } | undefined)?.imp && l.scale < 0.98 * Math.max(s.W, s.H) / Math.min(s.W, s.H) - 0.02), testi = L.filter(l => l.meta?.text)
  const scegli = <T>(a: T[]) => a[Math.floor(r() * a.length)], n = (x: number) => (r() - 0.5) * 2 * x
  const op = Math.floor(r() * 9), e = el.length ? scegli(el) : undefined, nome = (l: Layer) => l.kind === 'disegno' ? 'il disegno' : l.kind === 'fascia' ? 'la fascia' : `il pezzo «${l.kind}»`
  // le mosse sono da designer, non salti a caso: un punto forte, un gradino della scala, un allineamento. I testi non si
  // toccano qui: si mettono per ultimi, sulla tavola intera (day.ts)
  if (op === 0 && e) { const P = ([[1 / 3, 1 / 3], [2 / 3, 1 / 3], [0.5, 0.5], [1 / 3, 2 / 3], [2 / 3, 2 / 3], [0.5, 1 / 3], [0.5, 2 / 3]] as [number, number][]).filter(([x, y]) => Math.hypot(x - e.x, y - e.y) > 0.04).sort((a, b) => Math.hypot(a[0] - e.x, a[1] - e.y) - Math.hypot(b[0] - e.x, b[1] - e.y))
    const q = P[Math.floor(r() * Math.min(2, P.length))]; if (!q) return null; e.x = q[0]; e.y = q[1]; return { s: { ...s, layers: L }, detto: `porto ${nome(e)} su un punto forte` } }
  if (op === 1 && e) { const f = r() < 0.5 ? 1.5 : 1 / 1.5; e.scale = cl(e.scale * f, 0.08, 1.4); return { s: { ...s, layers: L }, detto: `${f > 1 ? 'ingrandisco' : 'riduco'} ${nome(e)} di un gradino della scala` } }
  if (op === 2 && e) { const f = Math.exp(n(0.5)); e.alpha = cl(e.alpha * f, 0.1, 1); return { s: { ...s, layers: L }, detto: `${f > 1 ? 'rinforzo' : 'schiarisco'} ${nome(e)}` } }
  if (op === 3 && e && el.length > 2) return { s: { ...s, layers: L.filter(l => l !== e) }, detto: `tolgo ${nome(e)}` }
  if (op === 4 && e && L.length > 2) { const i = L.indexOf(e), j = cl(i + (r() < 0.5 ? -1 : 1), 0, L.length - 1); if (j === i || TXT(L[j]) || L[j].kind === 'fondo') return null; [L[i], L[j]] = [L[j], L[i]]; return { s: { ...s, layers: L }, detto: `porto ${nome(e)} ${j > i ? 'sopra' : 'sotto'}` } }
  if (op === 5 && e && el.length >= 2) { const f = scegli(el.filter(x => x !== e)); if (!f) return null; const vert = r() < 0.5; if (vert) e.x = f.x; else e.y = f.y; return { s: { ...s, layers: L }, detto: `allineo ${nome(e)} ${vert ? 'sull\'asse' : 'sulla riga'} di ${nome(f)}` } }
  if (op === 6 && testi.length) { const t = scegli(testi), b = scatola(s, t), c = document.createElement('canvas'); c.width = Math.max(2, Math.round(b.w * s.W * 1.12)); c.height = Math.max(2, Math.round(b.h * s.H * 1.5))
    const g = c.getContext('2d')!; g.fillStyle = carta; g.fillRect(0, 0, c.width, c.height)
    L.splice(L.indexOf(t), 0, { id: uid(), kind: 'fascia', canvas: c, x: t.x, y: t.y, scale: Math.max(c.width, c.height) / Math.min(s.W, s.H), rot: t.rot, alpha: 0.6 + r() * 0.35, blend: 'source-over' })
    return { s: { ...s, layers: L }, detto: 'metto una fascia di carta sotto il testo' } }
  if (op === 8) { const f = L.filter(l => !TXT(l)).sort((a, b) => b.scale - a.scale)[0]; if (!f) return null
    const c = document.createElement('canvas'); c.width = f.canvas.width; c.height = f.canvas.height; const g = c.getContext('2d')!
    if (r() < 0.2) { g.fillStyle = carta; g.fillRect(0, 0, c.width, c.height); f.canvas = c; f.genera = undefined; return { s: { ...s, layers: L }, detto: 'spoglio il fondo: carta nuda' } }
    // niente sfocature: il fondo va dietro schiarendosi (la sua tela, e il suo disegno, restano com'erano)
    void g; f.alpha = Math.max(0.25, f.alpha * 0.55); return { s: { ...s, layers: L }, detto: 'schiarisco il fondo, che stia dietro' } }
  if (op === 7 && r() < 0.25) { const liberi = pezzi.filter(x => !L.some(l => l.id === 'pz:' + x.id)), x = liberi.find(z => z.chi === p.id && r() < 0.7) ?? (liberi.length ? scegli(liberi) : undefined); if (!x) return null
    const cvX = disegnoUtile(x.cv, carta); if (!cvX) return null
    const at = L.findIndex(TXT); const scura = /^#?([0-9a-f]{6})$/i.test(carta.replace('#', '')) ? (() => { const v = parseInt(carta.replace('#', ''), 16); return ((v >> 16) & 255) + ((v >> 8) & 255) + (v & 255) < 300 })() : false
    // il disegno entra scontornato (senza la sua carta) e come inchiostro: si fonde con quello che c'è sotto
    L.splice(at < 0 ? L.length : at, 0, { id: 'pz:' + x.id, kind: 'disegno', canvas: cvX, x: 0.2 + r() * 0.6, y: 0.25 + r() * 0.5, scale: 0.2 + r() * 0.3, rot: n(0.08), alpha: 0.7 + r() * 0.3, blend: scura ? 'screen' : 'multiply' })
    return { s: { ...s, layers: L }, detto: `porto ${x.parte} della ${x.chi === p.id ? 'mia' : 'sua'} ricerca su «${x.tema}», che ci sta` } }
  return null
}

/** la seduta su una tavola: restituisce la tavola calcolata insieme e il verbale (chi ha detto cosa, e cosa è cambiato) */
export function seduta(o: { tavola: Sheet; seduti: Seduto[]; pezzi: Pezzo[]; r: () => number; gusto: (f: Features) => number; facilitatori?: string[]; giri?: number; tentativi?: number; carta?: string }): { tavola: Sheet; verbale: string[]; facilitatore: string; prima: number; dopo: number } {
  const { r } = o, P = o.seduti.filter((p, i, l) => l.findIndex(q => q.id === p.id) === i), verbale: string[] = []
  if (!P.length) return { tavola: o.tavola, verbale, facilitatore: '', prima: 0, dopo: 0 }
  // chi facilita: chi se la sente (curiosità, poca impazienza), non chi l'ha fatto le ultime volte
  const voglia = (p: Seduto) => G(p, 'curiosita') * 0.5 + (1 - G(p, 'temperamento')) * 0.3 + r() * 0.4
  const fac = P.filter(p => !(o.facilitatori ?? []).includes(p.id)).sort((a, b) => voglia(b) - voglia(a))[0] ?? P[0]
  verbale.push(`Facilita ${fac.nome}: tiene l'ordine, dà la parola, annota. Ordine del giorno: ognuno dice il suo, poi la tavola finché nessuno ha più obiezioni.`)
  for (const p of P) { const x = o.pezzi.find(z => z.chi === p.id); if (x) verbale.push(`${p.nome}: ${x.perche}`) }
  const citta = (s: Sheet) => o.gusto(measure(rasterize(flatten(s, 0.2))))
  const tutti = (s: Sheet) => { const v = guarda(s), c = citta(s); return { v, g: P.map(p => giudica(p, v, c)) } }
  let cur = o.tavola, stato = tutti(cur)
  const minimo = (g: { voto: number }[]) => Math.min(...g.map(x => x.voto)), somma = (g: { voto: number }[]) => g.reduce((s, x) => s + x.voto, 0), prima = minimo(stato.g)
  const carta = o.carta ?? cur.bg ?? '#efe9dd', zitti = new Set<string>()
  for (let giro = 0; giro < (o.giri ?? 7); giro++) {
    // le mani alzate: chi ha una quantità lontana da dove la vuole, in ordine di quanto gli pesa
    const mani = P.map((p, i) => ({ p, g: stato.g[i] })).filter(x => !zitti.has(x.p.id) && x.g.peggio.d > 0.012).sort((a, b) => b.g.peggio.d - a.g.peggio.d)
    if (!mani.length) { verbale.push(`${fac.nome}: nessuno ha più obiezioni.`); break }
    const { p, g } = mani[0], k = g.peggio.k, i = P.indexOf(p)
    // la sua proposta: prova trasformazioni e tiene quella che per lui va meglio
    let best: { s: Sheet; detto: string; voto: number } | null = null
    for (let t = 0; t < (o.tentativi ?? 10); t++) { const m = prova(cur, p, o.pezzi, r, carta); if (!m) continue
      const v = guarda(m.s), vt = giudica(p, v, citta(m.s)).voto; if (!best || vt > best.voto) best = { ...m, voto: vt } }
    const dice = `${QUANTITA[k]} è a ${Math.round(stato.v[k] * 100)}, la vorrei a ${Math.round(g.vuole[k] * 100)}`
    if (!best || best.voto <= g.voto + 0.005) { verbale.push(`${p.nome} (${fac.nome} gli dà la parola): ${dice}; non trova una mossa che aiuti, lascia stare.`); zitti.add(p.id); continue }
    const nuovo = tutti(best.s), perde = P.filter((q, j) => nuovo.g[j].voto < stato.g[j].voto - 0.06)
    const meglio = minimo(nuovo.g) > minimo(stato.g) + 0.003 || (minimo(nuovo.g) >= minimo(stato.g) - 0.003 && somma(nuovo.g) > somma(stato.g) + 0.01)
    if (!perde.length && meglio) { cur = best.s; stato = nuovo; verbale.push(`${p.nome} (${fac.nome} gli dà la parola): ${dice}; ${best.detto}. Si prova: nessuno ci perde, si tiene.`) }
    else { verbale.push(`${p.nome}: ${dice}; ${best.detto}. Si prova: ${perde.length ? `${perde.map(q => q.nome).join(' e ')} non ci ${perde.length > 1 ? 'stanno' : 'sta'} (per ${perde.length > 1 ? 'loro' : 'lui o lei'} peggiora ${QUANTITA[nuovo.g[P.indexOf(perde[0])].peggio.k]})` : 'non migliora per il tavolo'}, si lascia com'era.`); if (r() < 0.5) zitti.add(p.id) }
    void i
  }
  const dopo = minimo(stato.g)
  verbale.push(`${fac.nome} chiude: la tavola che tutti accettano (il più scontento era al ${Math.round(prima * 100)}%, ora al ${Math.round(dopo * 100)}%).`)
  return { tavola: cur, verbale, facilitatore: fac.id, prima, dopo }
}
