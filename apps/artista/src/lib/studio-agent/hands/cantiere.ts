// Il cantiere della tavola: la città fa una tavola sola, insieme. La pianta ne ha dato lo scheletro (dove sta la figura,
// dove la parola, quanto vuoto); da qui la tavola si costruisce a turni, con tutta la creatività procedurale che la città
// ha: ognuno al tavolo, quando ha la parola, mette le mani sulla tavola con un gesto vero (uno degli strumenti della città:
// una materia, una trama, una luce, una ripetizione, un filtro, un taglio), o riporta un pezzo che la giornata aveva fatto
// e la pianta aveva lasciato fuori, o porta un lavoro della sua ricerca, o sposta, scala, allinea come un designer.
// Non è una regola a decidere: la mossa si prova davvero, la tavola provata la guardano tutti (ognuno col suo gusto,
// ricavato dai geni), la guarda l'occhio che conosce le tavole storiche, e si controlla che il titolo si legga ancora.
// Si tiene se nessuno ci perde troppo e se chi stava peggio sta meglio (o tutti insieme stanno meglio). Chi propone e non
// convince, al turno dopo prova un'altra strada; chi non ha più obiezioni tace. I testi stanno sempre sopra: si costruisce
// l'immagine, la parola resta leggibile. Il verbale dice chi ha fatto cosa: la tavola è il frutto del lavoro svolto.
import type { Sheet, Layer } from './sheet'
import { flatten } from './sheet'
import type { Tool, ToolCtx } from './tools'
import { guarda, giudica as giudicaSeduto, prova as manoDesigner, gustoDi, QUANTITA, type Seduto, type Pezzo, type Vista } from './seduta'
import { rasterize, measure } from '../eyes/measure'
import type { Features } from '../core/types'
import { ratio } from '../eyes/judgement'
import { righe } from './tipo'
import { superficie, type Superficie } from './pianta'
import { FACES } from '@/components/studio/genera/fonts'
import type { Face } from '@/components/studio/genera/raster'
import { misuraCanvas, giudica as giudicaOcchio, corpus, type Corpus } from '../eyes/occhioVero'

type Rnd = () => number
/** la preposizione articolata: «a» + «il testo» → «al testo», «da» + «l'elemento» → «dall'elemento» */
const prep = (pr: 'a' | 'da' | 'di', t: string) => !/^(il|la|l'|lo|i|gli|le)\b/.test(t) ? `${pr} ${t}` : t.replace(/^(il|la|l'|lo|i|gli|le) ?/, (m, a: string) => `${pr === 'di' ? 'de' : pr}${{ il: 'l ', la: 'lla ', "l'": "ll'", lo: 'llo ', i: 'i ', gli: 'gli ', le: 'lle ' }[a]}`)
const TXT = (l: Layer) => !!l.meta?.text || /testo|tipografia|etichette|firma|piastra|fascia/.test(l.kind)
const cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))

// quali nature di gesto spingono una quantità su o giù (per chi vuole più complessità: materia, segno, ripetizione…)
const SPINGE: Record<string, { su: Tool['nature'][]; giu: Tool['nature'][] }> = {
  complessita: { su: ['materia', 'segno', 'ripetizione', 'struttura'], giu: ['vuoto', 'trasformazione'] },
  vuoto: { su: ['vuoto', 'trasformazione'], giu: ['materia', 'ripetizione', 'struttura', 'segno'] },
  contrasto: { su: ['luce', 'segno', 'trasformazione'], giu: ['materia', 'vuoto'] },
  macchie: { su: ['ripetizione', 'segno', 'materia'], giu: ['vuoto', 'trasformazione'] },
  rumore: { su: ['materia', 'trasformazione'], giu: ['vuoto'] },
  dominio: { su: ['luce', 'struttura'], giu: ['ripetizione', 'segno'] },
  gerarchia: { su: ['luce', 'struttura', 'vuoto'], giu: ['ripetizione'] },
  squilibrio: { su: ['segno', 'trasformazione'], giu: ['struttura', 'ripetizione'] },
  simmetria: { su: ['struttura', 'ripetizione'], giu: ['segno', 'trasformazione'] },
}

export interface Esito { tavola: Sheet; verbale: string[]; tenute: string[]; provate: number; prima: number; dopo: number; occhio: [number, number] }

/** il titolo si legge? il contrasto fra il suo colore e quello che ha sotto (senza i testi), sulla tavola ridotta */
function leggibile(s: Sheet): number {
  const tl = s.layers.find(l => l.meta?.ruolo === 'titolo') ?? s.layers.find(l => !!l.meta?.text)
  if (!tl || /evid/.test(JSON.stringify(tl.meta ?? {}))) return 9
  const sotto = flatten({ ...s, layers: s.layers.filter(l => !TXT(l)) }, 0.2), g = sotto.getContext('2d', { willReadFrequently: true })!
  const k = Math.min(s.W, s.H), w = (tl.canvas.width * tl.scale * k / Math.max(tl.canvas.width, tl.canvas.height)) / s.W, h = (tl.canvas.height * tl.scale * k / Math.max(tl.canvas.width, tl.canvas.height)) / s.H
  const x0 = Math.floor(cl(tl.x - w / 2) * sotto.width), y0 = Math.floor(cl(tl.y - h / 2) * sotto.height), x1 = Math.max(x0 + 1, Math.ceil(cl(tl.x + w / 2) * sotto.width)), y1 = Math.max(y0 + 1, Math.ceil(cl(tl.y + h / 2) * sotto.height))
  const d = g.getImageData(x0, y0, x1 - x0, y1 - y0).data; let rr = 0, gg = 0, bb = 0, n = 0
  for (let i = 0; i < d.length; i += 4) { rr += d[i]; gg += d[i + 1]; bb += d[i + 2]; n++ }
  const hx = (v: number) => Math.round(v / Math.max(1, n)).toString(16).padStart(2, '0')
  const col = tl.meta?.color ?? '#111111'
  return ratio(col, `#${hx(rr)}${hx(gg)}${hx(bb)}`)
}

const conTempo = <T>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<null>(ok => setTimeout(() => ok(null), ms))])

// ── le dimensioni del lavoro: ognuno sente necessarie cose diverse (dai suoi geni) e guarda cosa manca alla tavola ──
export type Dimensione = 'allineamento' | 'impaginazione' | 'contenuto' | 'testo' | 'carattere' | 'texture' | 'palette' | 'elemento' | 'campitura'
const DIM: Dimensione[] = ['allineamento', 'impaginazione', 'contenuto', 'testo', 'carattere', 'texture', 'palette']
const DETTO: Record<Dimensione, string> = { allineamento: 'gli allineamenti', impaginazione: "l'impaginazione", contenuto: 'il contenuto', testo: 'il testo', carattere: 'il carattere', texture: 'la materia', palette: 'la tavolozza', elemento: 'l\'elemento', campitura: 'una campitura di colore' }
function necessita(p: Seduto, v: Vista): Record<Dimensione, number> {
  const G = (k: string) => p.geni[k] ?? 0.5, x = (k: string) => (v as Record<string, number>)[k] ?? 0.5
  const affine: Record<string, number> = { allineamento: G('simmetria') * 0.8 + (1 - G('novita')) * 0.4, impaginazione: G('forza') * 0.7 + G('vuoto') * 0.4, contenuto: G('complessita') * 0.6 + G('novita') * 0.5,
    testo: G('testi'), carattere: G('testi') * 0.6 + G('novita') * 0.5, texture: G('complessita') * 0.7 + (1 - G('vuoto')) * 0.3, palette: G('contrasto') * 0.8 + G('novita') * 0.3 }
  const manca: Record<string, number> = { allineamento: Math.abs(x('terzi') - 0.5) + x('squilibrio') * 0.5, impaginazione: x('coperto') + Math.abs(x('vuoto') - 0.45), contenuto: Math.max(0, 0.5 - x('macchie')) + Math.max(0, 0.45 - x('dominio')),
    testo: Math.max(0, 0.8 - x('leggi')) + x('coperto') * 0.5, carattere: 0.25, texture: Math.max(0, 0.35 - x('rumore')) * 2 + Math.max(0, 0.4 - x('complessita')), palette: Math.abs(x('contrasto') - 0.6) }
  return { ...Object.fromEntries(DIM.map(d => [d, (0.3 + affine[d]) * (0.35 + manca[d])])), elemento: (0.3 + G('complessita') * 0.5 + G('forza') * 0.4) * (0.35 + Math.max(0, 0.5 - x('macchie'))), campitura: (0.3 + G('contrasto') * 0.6 + G('novita') * 0.4) * (0.5 + Math.max(0, 0.6 - x('contrasto'))) } as Record<Dimensione, number>
}
const scat = (s: Sheet, l: Layer) => { const M = Math.min(s.W, s.H), k = l.scale * M / Math.max(l.canvas.width, l.canvas.height); return { w: l.canvas.width * k / s.W, h: l.canvas.height * k / s.H } }
/** rifà un testo con un altro carattere, corpo, colore o maiuscolo, tenendo fermo l'angolo in alto a sinistra */
function rifaiTesto(s: Sheet, l: Layer, o: { face?: Face; size?: number; color?: string; upper?: boolean; maxW?: number }): Layer | null {
  const F0 = l.meta?.font as unknown as Face | undefined
  if (!l.meta?.text || !F0 || typeof F0 !== 'object') return null
  const F = o.face ?? F0, size = o.size ?? l.meta.size, color = o.color ?? l.meta.color, b = scat(s, l)
  const txt = o.upper === undefined ? l.meta.text : o.upper ? l.meta.text.toUpperCase() : l.meta.text
  const R = righe(txt, F, size, (o.maxW ?? Math.max(b.w * 1.05, 0.5)) * s.W, color, { lead: 0.92 })
  const M = Math.min(s.W, s.H), x0 = l.x - b.w / 2, y0 = l.y - b.h / 2, w = R.cv.width / s.W, h = R.cv.height / s.H
  return { ...l, id: l.id + '~', canvas: R.cv, scale: Math.max(R.cv.width, R.cv.height) / M, x: x0 + w / 2, y: y0 + h / 2, meta: { ...l.meta, text: txt, font: F as never, size, color } }
}
const sost = (s: Sheet, vecchio: Layer, nuovo: Layer): Sheet => ({ ...s, layers: s.layers.map(l => l === vecchio ? nuovo : l) })

/** una mossa su una dimensione; `su` è il pezzo toccato dalla proposta di prima (se si rilancia, si lavora su quello) */
function mossa(d: Dimensione, s: Sheet, r: Rnd, colori: string[], facce: string[], su?: string): { s: Sheet; detto: string; tocca: string[] } | null {
  const L = s.layers, titolo = L.find(l => l.meta?.ruolo === 'titolo'), testi = L.filter(l => !!l.meta?.text), fig = L.filter(l => !TXT(l) && l.kind !== 'fondo' && scat(s, l).w < 0.95)
  const princ = fig.slice().sort((a, b) => scat(s, b).w * scat(s, b).h - scat(s, a).w * scat(s, a).h)[0], dove = su ? L.find(l => l.id === su || l.id + '~' === su || l.id === su + '~') : undefined
  const pick = <T>(a: T[]) => a[Math.floor(r() * a.length)]
  switch (d) {
    case 'allineamento': {
      const ops: (() => { s: Sheet; detto: string; tocca: string[] } | null)[] = [
        () => { if (!titolo || !princ) return null; const bt = scat(s, titolo), bp = scat(s, princ), x0 = cl(princ.x - bp.w / 2, 0.04, 0.96 - bt.w); return { s: { ...s, layers: L.map(l => l === titolo ? { ...l, x: x0 + bt.w / 2 } : l) }, detto: 'allinea il titolo al filo sinistro della figura', tocca: [titolo.id] } },
        () => { if (!titolo || testi.length < 2) return null; const bt = scat(s, titolo), x0 = titolo.x - bt.w / 2; return { s: { ...s, layers: L.map(l => l.meta?.text && l !== titolo && l.meta.ruolo === 'corpo' ? { ...l, x: x0 + scat(s, l).w / 2 } : l) }, detto: 'mette il corpo a filo col titolo', tocca: testi.map(l => l.id) } },
        () => { const f = (dove && !TXT(dove) ? dove : princ); if (!f) return null; const c = [1 / 3, 0.5, 2 / 3].sort((a, b) => Math.abs(a - f.x) - Math.abs(b - f.x))[r() < 0.6 ? 0 : 1]; return { s: { ...s, layers: L.map(l => l === f ? { ...l, x: c } : l) }, detto: `porta ${f.kind === 'disegno' ? 'il disegno' : 'la figura'} sull'asse ${c === 0.5 ? 'centrale' : 'di un terzo'}`, tocca: [f.id] } },
        () => { if (!titolo) return null; const bt = scat(s, titolo), lato = titolo.x < 0.5 ? 0.07 : 0.93 - bt.w; return { s: { ...s, layers: L.map(l => l.meta?.text ? { ...l, x: (l === titolo ? lato : titolo.x < 0.5 ? 0.07 : 0.93 - scat(s, l).w) + scat(s, l).w / 2 } : l) }, detto: 'mette tutti i testi sullo stesso margine', tocca: testi.map(l => l.id) } },
      ]
      return pick(ops)() }
    case 'impaginazione': {
      const ops: (() => { s: Sheet; detto: string; tocca: string[] } | null)[] = [
        () => { if (!titolo) return null; const bt = scat(s, titolo), sopra = titolo.y < 0.5, dy = sopra ? (0.93 - bt.h / 2) - titolo.y : (0.07 + bt.h / 2) - titolo.y
          return { s: { ...s, layers: L.map(l => l.meta?.text && l.meta.ruolo !== 'numero' && l.meta.ruolo !== 'fonte' ? { ...l, y: cl(l.y + dy, 0.04, 0.96) } : l) }, detto: `porta il blocco del testo ${sopra ? 'in basso' : 'in alto'}, la figura respira`, tocca: testi.map(l => l.id) } },
        () => { const f = (dove && !TXT(dove) ? dove : princ); if (!f) return null; const k = r() < 0.55 ? 1.35 : 1 / 1.35; return { s: { ...s, layers: L.map(l => l === f ? { ...l, scale: cl(l.scale * k, 0.1, 2.2) } : l) }, detto: `${k > 1 ? 'ingrandisce' : 'riduce'} la figura di un gradino: la scala si sente`, tocca: [f.id] } },
        () => { if (!princ) return null; return { s: { ...s, layers: L.map(l => l === princ ? { ...l, x: 1 - l.x } : l) }, detto: 'specchia il peso: la figura passa dall\'altra parte', tocca: [princ.id] } },
      ]
      return pick(ops)() }
    case 'testo': {
      if (!titolo) return null
      const ops: (() => { s: Sheet; detto: string; tocca: string[] } | null)[] = [
        () => { const n = rifaiTesto(s, titolo, { size: titolo.meta!.size * (r() < 0.55 ? 1.25 : 0.8), maxW: 0.88 }); return n ? { s: sost(s, titolo, n), detto: 'cambia il corpo del titolo: deve comandare (o lasciare spazio)', tocca: [n.id] } : null },
        () => { const up = titolo.meta!.text !== titolo.meta!.text.toUpperCase(); const n = rifaiTesto(s, titolo, { upper: up, maxW: 0.88 }); return n ? { s: sost(s, titolo, n), detto: up ? 'mette il titolo in maiuscolo' : 'riporta il titolo in minuscolo, come una voce', tocca: [n.id] } : null },
        () => { const c = testi.find(l => l.meta?.ruolo === 'corpo'); if (!c) return null; const bt = scat(s, titolo), bc = scat(s, c), y = titolo.y < 0.5 ? titolo.y + bt.h / 2 + 0.02 + bc.h / 2 : titolo.y - bt.h / 2 - 0.02 - bc.h / 2; return { s: { ...s, layers: L.map(l => l === c ? { ...l, y: cl(y, 0.05, 0.95), x: titolo.x - bt.w / 2 + bc.w / 2 } : l) }, detto: 'tiene il corpo vicino al titolo: si legge come una cosa sola', tocca: [c.id] } },
      ]
      return pick(ops)() }
    case 'carattere': {
      const bersaglio = dove?.meta?.text ? dove : r() < 0.75 ? titolo : testi.find(l => l.meta?.ruolo === 'corpo'); if (!bersaglio) return null
      const nomi = facce.filter(f => (FACES as Record<string, Face>)[f] && (FACES as Record<string, Face>)[f] !== (bersaglio.meta?.font as unknown)); if (!nomi.length) return null
      const nome = pick(nomi), n = rifaiTesto(s, bersaglio, { face: (FACES as Record<string, Face>)[nome], maxW: bersaglio === titolo ? 0.88 : 0.5 })
      return n ? { s: sost(s, bersaglio, n), detto: `rifà ${bersaglio === titolo ? 'il titolo' : 'il corpo'} in ${nome}`, tocca: [n.id] } : null }
    case 'texture': {
      const gia = L.filter(l => /superficie|carta|grana|velatura/.test(l.kind))
      if (dove && /superficie|carta|grana/.test(dove.kind) || (gia.length && r() < 0.4)) { const t = dove && /superficie|carta|grana/.test(dove.kind) ? dove : pick(gia); const k = r() < 0.5 ? 1.5 : 0.6
        return { s: { ...s, layers: L.map(l => l === t ? { ...l, alpha: cl(l.alpha * k, 0.05, 0.9), blend: r() < 0.3 ? (l.blend === 'multiply' ? 'overlay' : 'multiply') : l.blend } : l) }, detto: `${k > 1 ? 'spinge' : 'abbassa'} la materia che c'è (${t.kind.replace('superficie:', '')})`, tocca: [t.id] } }
      const tipi: Superficie[] = ['retino', 'righe', 'statico', 'sfumato', 'puntini'], tipo = pick(tipi)
      const cs = colori.filter(c => c !== s.bg).sort((a, b) => ratio(b, s.bg) - ratio(a, s.bg)), cv = superficie(tipo, Math.round(s.W / 2), Math.round(s.H / 2), cs[0] ?? '#111111', cs[1] ?? cs[0] ?? '#111111', r)
      const scura = ratio(s.bg, '#000000') < 5, at = Math.max(1, L.findIndex(l => !TXT(l) && l.kind !== 'fondo' && !/superficie|carta|velatura/.test(l.kind)))
      const nuovo: Layer = { id: `sup${Math.floor(r() * 1e9)}`, kind: `superficie:${tipo}`, canvas: cv, x: 0.5, y: 0.5, scale: Math.max(s.W, s.H) / Math.min(s.W, s.H), rot: 0, nudo: true, alpha: tipo === 'sfumato' ? 0.55 : 0.3, blend: tipo === 'sfumato' ? 'source-over' : scura ? 'screen' : 'multiply' }
      const N = L.slice(); N.splice(at < 0 ? 1 : at, 0, nuovo); return { s: { ...s, layers: N }, detto: `ci stende ${tipo === 'retino' ? 'un retino che cresce' : tipo === 'righe' ? 'una fascia di righe' : tipo === 'statico' ? 'una grana da schermo' : tipo === 'sfumato' ? 'una sfumatura' : 'una fascia di punti'} sotto le figure`, tocca: [nuovo.id] } }
    case 'palette': {
      const ops: (() => { s: Sheet; detto: string; tocca: string[] } | null)[] = [
        () => { if (!titolo) return null; const c = colori.filter(c => c !== titolo.meta!.color && ratio(c, s.bg) > 3); if (!c.length) return null; const n = rifaiTesto(s, titolo, { color: pick(c), maxW: 0.88 }); return n ? { s: sost(s, titolo, n), detto: 'dà al titolo il colore d\'accento della serie', tocca: [n.id] } : null },
        () => { const c = pick(colori.filter(c => c !== s.bg)); if (!c) return null; const v = document.createElement('canvas'); v.width = 8; v.height = 8; const g = v.getContext('2d')!; g.fillStyle = c; g.fillRect(0, 0, 8, 8)
          const at = Math.max(1, L.findIndex(l => !TXT(l) && l.kind !== 'fondo' && !/superficie|carta|velatura/.test(l.kind))), nuovo: Layer = { id: `tin${Math.floor(r() * 1e9)}`, kind: 'velatura', canvas: v, x: 0.5, y: 0.5, scale: Math.max(s.W, s.H) / Math.min(s.W, s.H), rot: 0, nudo: true, alpha: 0.25 + r() * 0.2, blend: 'color' }
          const N = L.slice(); N.splice(at, 0, nuovo); return { s: { ...s, layers: N }, detto: `vela il fondo verso ${c}: la tavolozza si stringe`, tocca: [nuovo.id] } },
        () => { const f = (dove && !TXT(dove) ? dove : princ); if (!f) return null; const b = f.blend === 'multiply' ? 'luminosity' : r() < 0.5 ? 'multiply' : 'hard-light'; return { s: { ...s, layers: L.map(l => l === f ? { ...l, blend: b as Layer['blend'] } : l) }, detto: `fa entrare la figura nel colore della carta (${b})`, tocca: [f.id] } },
      ]
      return pick(ops)() }
    case 'campitura': {
      // un pezzo di colore pieno che dialoga con la figura: il rettangolo, la banda in diagonale, il triangolo che sfuma
      const sat = (c: string) => { const n = parseInt(c.slice(1, 7), 16), R = (n >> 16) / 255, G2 = (n >> 8 & 255) / 255, B = (n & 255) / 255, mx = Math.max(R, G2, B), mn = Math.min(R, G2, B); return mx ? (mx - mn) / mx * (0.4 + mx) : 0 }
      const lumC = (c: string) => { const n = parseInt(c.slice(1, 7), 16); return (0.2126 * (n >> 16) + 0.7152 * (n >> 8 & 255) + 0.0722 * (n & 255)) / 255 }, lb = /^#[0-9a-f]{6}/i.test(s.bg ?? '') ? lumC(s.bg!) : 0.9
      const cand = colori.filter(c => /^#[0-9a-f]{6}/i.test(c) && c !== s.bg && Math.abs(lumC(c) - lb) >= 0.2).sort((a, b) => sat(b) - sat(a)); if (!cand.length) return null
      const c = pick(cand.slice(0, 2)), forma = pick(['rettangolo', 'rettangolo', 'banda', 'triangolo'] as const), M = Math.min(s.W, s.H)
      const w = forma === 'banda' ? 1.5 : 0.28 + r() * 0.34, h = forma === 'banda' ? 0.07 + r() * 0.08 : 0.24 + r() * 0.32
      const cv = document.createElement('canvas'); cv.width = Math.max(8, Math.round(w * s.W)); cv.height = Math.max(8, Math.round(h * s.H)); const g = cv.getContext('2d')!
      if (forma === 'rettangolo') { g.fillStyle = c; g.fillRect(0, 0, cv.width, cv.height) }
      else if (forma === 'banda') { const pad = cv.height * 0.25; g.filter = `blur(${Math.round(cv.height * 0.12)}px)`; g.fillStyle = c; g.fillRect(0, pad, cv.width, cv.height - pad * 2) }
      else { const gr = g.createLinearGradient(0, cv.height, 0, 0); gr.addColorStop(0, c); gr.addColorStop(1, c + '00'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, cv.height); g.lineTo(cv.width / 2, 0); g.lineTo(cv.width, cv.height); g.closePath(); g.fill() }
      const lato = r() < 0.5, x = forma === 'banda' ? 0.5 : lato ? 1 - w / 2 - 0.04 : w / 2 + 0.04, y = forma === 'banda' ? 0.3 + r() * 0.45 : 0.15 + r() * 0.6
      const nuovo: Layer = { id: `camp${Math.floor(r() * 1e9)}`, kind: 'campitura', canvas: cv, x, y, scale: Math.max(cv.width, cv.height) / M, rot: forma === 'banda' ? (r() < 0.5 ? -1 : 1) * (0.35 + r() * 0.4) : 0, alpha: 0.85 + r() * 0.15, blend: r() < 0.7 ? 'source-over' : 'multiply', nudo: true }
      const dietro = r() < 0.55, k = dietro ? Math.max(1, L.findIndex(l => !TXT(l) && l.kind !== 'fondo' && !/superficie|carta|velatura|grana|registro/.test(l.kind))) : Math.max(0, L.findIndex(TXT))
      const N = L.slice(); N.splice(k < 0 ? N.length : k, 0, nuovo)
      return { s: { ...s, layers: N }, detto: `ci mette ${forma === 'rettangolo' ? 'un rettangolo pieno' : forma === 'banda' ? 'una banda di colore in diagonale' : 'un triangolo che sfuma'} (${c}) ${dietro ? 'dietro la figura' : 'sopra la figura'}`, tocca: [nuovo.id] } }
    case 'elemento': {
      const e = L.find(l => l.id === su || l.id === (su ?? '').replace(/~+$/, '')) ?? princ; if (!e || TXT(e)) return null
      const nome = e.kind === 'disegno' ? 'il disegno' : `l'elemento «${(e.genera?.tool ?? e.kind).replace(/^[a-z]+:/, '')}»`, b0 = scat(s, e)
      const ops: (() => { s: Sheet; detto: string; tocca: string[] } | null)[] = [
        () => { const k = r() < 0.55 ? 1.4 : 0.7; return { s: { ...s, layers: L.map(l => l === e ? { ...l, scale: cl(l.scale * k, 0.06, 2.4) } : l) }, detto: `${k > 1 ? 'fa crescere' : 'stringe'} ${nome}`, tocca: [e.id] } },
        () => { const q = pick([[1 / 3, 1 / 3], [2 / 3, 1 / 3], [1 / 3, 2 / 3], [2 / 3, 2 / 3], [0.5, 0.42]] as [number, number][]); return { s: { ...s, layers: L.map(l => l === e ? { ...l, x: q[0], y: q[1] } : l) }, detto: `sposta ${nome} su un punto forte`, tocca: [e.id] } },
        () => { const lato = pick([0, 1]), bx = lato ? 1 - b0.w * 0.35 : b0.w * 0.35; return { s: { ...s, layers: L.map(l => l === e ? { ...l, x: bx, voluto: true } : l) }, detto: `taglia ${nome} sul bordo: esce dal foglio`, tocca: [e.id] } },
        () => { const a = (r() - 0.5) * 0.5; return { s: { ...s, layers: L.map(l => l === e ? { ...l, rot: (l.rot ?? 0) + a } : l) }, detto: `ruota ${nome} di ${Math.round(Math.abs(a) * 57)}°`, tocca: [e.id] } },
        () => { const bl = pick(['multiply', 'screen', 'hard-light', 'difference', 'source-over', 'overlay'] as Layer['blend'][]); if (bl === e.blend) return null; return { s: { ...s, layers: L.map(l => l === e ? { ...l, blend: bl } : l) }, detto: `fonde ${nome} in ${bl}`, tocca: [e.id] } },
        () => { const c = document.createElement('canvas'); c.width = e.canvas.width; c.height = e.canvas.height; const g = c.getContext('2d')!; g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(e.canvas, 0, 0); return { s: { ...s, layers: L.map(l => l === e ? { ...l, canvas: c } : l) }, detto: `specchia ${nome}`, tocca: [e.id] } },
        () => { if (L.some(l => l.id.startsWith(`${e.id}-eco`))) return null; const n = 1 + Math.floor(r() * 3), eco: Layer[] = []; const testi = L.filter(TXT).map(t => ({ t, b: scat(s, t) }))
          for (let k = 0; k < n; k++) { const sc = e.scale * (0.18 + r() * 0.22); let x = 0.5, y = 0.5, ok = false
            for (let t = 0; t < 12 && !ok; t++) { x = cl(e.x + (r() - 0.5) * 0.75, 0.08, 0.92); y = cl(e.y + (r() - 0.5) * 0.75, 0.08, 0.92); const bw = b0.w * sc / e.scale / 2 + 0.03, bh = b0.h * sc / e.scale / 2 + 0.03
              ok = testi.every(({ t, b }) => Math.abs(x - t.x) > b.w / 2 + bw || Math.abs(y - t.y) > b.h / 2 + bh) }
            if (ok) eco.push({ ...e, id: `${e.id}-eco${k}${Math.floor(r() * 1e6)}`, scale: sc, x, y, alpha: e.alpha * 0.9, rot: (r() - 0.5) * 0.6 }) }
          if (!eco.length) return null
          const N = L.slice(); N.splice(L.indexOf(e) + 1, 0, ...eco); return { s: { ...s, layers: N }, detto: `fa nascere ${prep('da', nome)} ${eco.length === 1 ? 'un\'eco piccola' : `${eco.length} echi piccoli`}`, tocca: [e.id, ...eco.map(x => x.id)] } },
        () => { const k = r() < 0.5 ? 1.25 : 0.7; return { s: { ...s, layers: L.map(l => l === e ? { ...l, alpha: cl(l.alpha * k, 0.15, 1) } : l) }, detto: k > 1 ? `dà più voce ${prep('a', nome)}` : `fa arretrare ${nome}`, tocca: [e.id] } },
      ]
      return pick(ops)() }
  }
  return null
}

export async function cantiere(o: {
  tavola: Sheet; scarti: Layer[]; pezzi: Pezzo[]; seduti: Seduto[]; autore?: string
  tools: Tool[]; ctx: ToolCtx; preferiti?: string[]; r: Rnd; gusto: (f: Features) => number
  giri?: number; tenere?: number; carta?: string; colori?: string[]; facce?: string[]
}): Promise<Esito> {
  const { r } = o, verbale: string[] = [], tenute: string[] = []
  const P = o.seduti.filter((p, i, l) => l.findIndex(q => q.id === p.id) === i)
  const C: Corpus | null = await corpus().catch(() => null)
  const testi = o.tavola.layers.filter(TXT)
  const conTesti = (img: Sheet): Sheet => ({ ...img, layers: [...img.layers.filter(l => !TXT(l)), ...testi] })
  const soloImg = (s: Sheet): Sheet => ({ ...s, layers: s.layers.filter(l => !TXT(l)) })
  // per gli occhi del tavolo la materia a tutta pagina (superfici, carta, velature, fondi riportati) è fondo, non figura:
  // un retino sotto il titolo non è un testo che copre una figura
  const comeFondo = (s: Sheet): Sheet => { const max = Math.max(s.W, s.H) / Math.min(s.W, s.H)
    return { ...s, layers: s.layers.map(l => !TXT(l) && (/superficie|carta|velatura|grana|registro|materia/.test(l.kind) || l.scale >= 0.98 * max - 0.02) ? { ...l, kind: 'fondo' } : l) } }
  const valuta = (s: Sheet) => {
    const v = guarda(comeFondo(s)), c = o.gusto(measure(rasterize(flatten(s, 0.2))))
    const occ = C ? giudicaOcchio(misuraCanvas(flatten(s, 0.25)), C).voto : 0.5
    // due testi che si coprono non si leggono, qualunque sia il contrasto
    const T = s.layers.filter(TXT).map(l => ({ l, b: scat(s, l) })), urta = T.some((A, i) => T.some((B, j) => j > i && Math.abs(A.l.x - B.l.x) < (A.b.w + B.b.w) / 2 * 0.92 && Math.abs(A.l.y - B.l.y) < (A.b.h + B.b.h) / 2 * 0.85))
    return { v, g: P.map(p => giudicaSeduto(p, v, c)), occ, legge: urta ? Math.min(leggibile(s), 1) : leggibile(s) }
  }
  let cur = conTesti(soloImg(o.tavola)), stato = valuta(cur)
  type Stato = ReturnType<typeof valuta>
  const minimo = (g: { voto: number }[]) => Math.min(...g.map(x => x.voto)), somma = (g: { voto: number }[]) => g.reduce((s, x) => s + x.voto, 0)
  const prima = minimo(stato.g), occ0 = stato.occ, legge0 = stato.legge
  const carta = o.carta ?? cur.bg ?? '#efe9dd'
  // fra gli scarti non tornano le parole (una scritta riportata sotto è un fantasma, non un elemento)
  const scarti = o.scarti.filter(l => !TXT(l) && !/tipograf|parol|frase|scritt|lettera|testo/.test(`${l.genera?.tool ?? ''} ${l.kind}`) && !(l.kind === 'disegno' && Math.max(l.canvas.width / l.canvas.height, l.canvas.height / l.canvas.width) > 3.5) && l.alpha > 0.08).slice()
  const usati = new Map<string, number>(), strade = new Map<string, number>(), dimUsate = new Map<string, number>()
  let provate = 0
  const idx = (p: Seduto) => P.indexOf(p)
  const quantita = (p: Seduto, st: Stato) => { const gu = gustoDi(p), mv = (Object.keys(SPINGE) as (keyof Vista)[]).filter(q => q in st.v)
    const k = mv.map(q => ({ q, d: gu.peso[q] * (st.v[q] - gu.vuole[q]) ** 2 })).sort((a, b) => b.d - a.d)[0]?.q ?? (st.g[idx(p)].peggio.k as keyof Vista)
    return { k, vuole: gu.vuole[k], su: st.v[k] < gu.vuole[k], dice: `${QUANTITA[k]} è a ${Math.round(st.v[k] * 100)}, la vorrei a ${Math.round(gu.vuole[k] * 100)}` } }

  // ── le proposte: sulla tavola del gruppo, in una dimensione (se si elabora la proposta di un altro, sul pezzo che ha toccato) ──
  const proponi = async (p: Seduto, dim: Dimensione, base: Sheet, st: Stato, su?: string): Promise<{ s: Sheet; detto: string; tocca?: string[] }[]> => {
    const C2: { s: Sheet; detto: string; tocca?: string[] }[] = []
    const gestoMateria = dim === 'texture' && r() < 0.5
    if (dim !== 'contenuto' && !gestoMateria) { for (let q = 0; q < 5 && C2.length < 2; q++) { const m = mossa(dim, base, r, o.colori ?? [], o.facce ?? [], su); provate++; if (m) C2.push(m) } return C2 }
    const { k, su: alza } = quantita(p, st), img = soloImg(base)
    const pesiStrada: Record<string, number> = { gesto: 3, ritorno: scarti.length ? 2.2 : 0, ricerca: o.pezzi.some(z => z.chi === p.id) ? 1.4 : o.pezzi.length ? 0.5 : 0, mano: 1.2 }
    for (const [x, n] of strade) if (x.startsWith(p.id + ':')) pesiStrada[x.slice(p.id.length + 1)] *= Math.pow(0.35, n)
    const tot = Object.values(pesiStrada).reduce((a, b) => a + b, 0); let t = r() * tot, strada = 'gesto'
    for (const [x, w] of Object.entries(pesiStrada)) { t -= w; if (t <= 0) { strada = x; break } }
    if (gestoMateria) strada = 'gesto'
    strade.set(`${p.id}:${strada}`, (strade.get(`${p.id}:${strada}`) ?? 0) + 1)
    if (strada === 'gesto') {
      const nature: Tool['nature'][] = gestoMateria ? ['materia', 'luce', 'struttura'] : (SPINGE[k] ?? { su: [], giu: [] })[alza ? 'su' : 'giu']
      const pool = o.tools.filter(tl => { try { return tl.available(img, o.ctx) } catch { return false } })
      const peso = (tl: Tool) => (nature.includes(tl.nature) ? 3 : 0.6) * ((o.preferiti ?? []).includes(tl.id) ? 2.5 : 1) * Math.pow(0.3, usati.get(tl.id) ?? 0)
      for (let q = 0; q < 2 && pool.length; q++) {
        const tw = pool.reduce((a, x) => a + peso(x), 0); let u = r() * tw, tl = pool[0]
        for (const x of pool) { u -= peso(x); if (u <= 0) { tl = x; break } }
        pool.splice(pool.indexOf(tl), 1)
        try { const pr = tl.propose(img, o.ctx), s2 = await conTempo(tl.apply(img, pr, o.ctx), 9000); provate++
          const prima = new Set(img.layers.map(l => l.id))
          if (s2) C2.push({ s: conTesti(s2), detto: `ci mette ${tl.label.toLowerCase()}`, tocca: s2.layers.filter(l => !prima.has(l.id)).map(l => l.id) }); usati.set(tl.id, (usati.get(tl.id) ?? 0) + 1) } catch { /* il gesto non riesce */ }
      }
    } else if (strada === 'ritorno') {
      const l = scarti.splice(Math.floor(r() * scarti.length), 1)[0]
      if (l) { const max = Math.max(img.W, img.H) / Math.min(img.W, img.H), intera = l.scale >= 0.98 * max - 0.02
        const nuovo: Layer = { ...l, id: `rit:${l.id}`, alpha: intera ? Math.min(l.alpha, 0.35 + r() * 0.3) : l.alpha, scale: intera ? l.scale : Math.min(l.scale, 0.75) }
        const L = img.layers.slice(); L.splice(intera ? Math.min(1, L.length) : L.length, 0, nuovo); provate++
        C2.push({ s: conTesti({ ...img, layers: L }), detto: `riporta ${intera ? 'sotto tutto' : 'sulla tavola'} il ${l.genera?.tool ?? l.kind} che la giornata aveva fatto e la pianta aveva lasciato fuori`, tocca: [nuovo.id] }) }
    } else {
      for (let q = 0; q < 6 && C2.length < 2; q++) { const m = manoDesigner(img, p, strada === 'ricerca' ? o.pezzi.filter(z => z.chi === p.id || r() < 0.3) : [], r, carta); provate++
        if (m && (strada !== 'ricerca' || /ricerca/.test(m.detto))) C2.push({ s: conTesti(m.s), detto: m.detto }) }
    }
    return C2
  }

  // ── il giudizio di un gruppo (o della plenaria): ognuno dice la sua, non solo un voto ──
  const giudizio = (chi: Seduto[], st0: Stato, N: Stato, proponente?: Seduto) => {
    const perde = chi.filter(q => N.g[idx(q)].voto < st0.g[idx(q)].voto - 0.06)
    const gm = (st: Stato) => chi.map(q => st.g[idx(q)])
    const meglio = minimo(gm(N)) > minimo(gm(st0)) + 0.003 || (minimo(gm(N)) >= minimo(gm(st0)) - 0.01 && somma(gm(N)) > somma(gm(st0)) + 0.01) || (N.occ > st0.occ + 0.02 && minimo(gm(N)) >= minimo(gm(st0)) - 0.02)
    const occhioNo = N.occ < st0.occ - 0.025, illeggibile = N.legge < Math.min(2.6, legge0 - 0.2)
    const voci = chi.filter(q => q !== proponente).map(q => { const d = N.g[idx(q)].voto - st0.g[idx(q)].voto, pg = QUANTITA[N.g[idx(q)].peggio.k as keyof typeof QUANTITA]
      return d > 0.02 ? `${q.nome}: «ci sto, mi torna»` : d < -0.06 ? `${q.nome}: «no, così ${pg} mi va peggio»` : d < -0.015 ? `${q.nome}: «si può, ma attenti a ${pg}»` : `${q.nome}: «per me è uguale»` })
    if (illeggibile) voci.push('«così il titolo non si legge più»'); else if (occhioNo) voci.push("«ci allontana dalle tavole vere»")
    // in orizzontale: si tiene se nessuno ci perde e chi propone ci guadagna davvero (la sua necessità conta), o se migliora l'insieme
    const suo = proponente ? N.g[idx(proponente)].voto - st0.g[idx(proponente)].voto : 0, nessunoContro = !perde.length && !occhioNo && !illeggibile
    return { ok: nessunoContro && (meglio || suo > 0.01), nessunoContro, voci }
  }

  // ── la differenza fra due stati della tavola (per restituire il lavoro di un gruppo sulla tavola comune) ──
  type Diff = { agg: { l: Layer; dopo?: string }[]; cam: Map<string, Layer>; tolti: Set<string> }
  const diff = (a: Sheet, b: Sheet): Diff => {
    const A = new Map(a.layers.map(l => [l.id, l])), d: Diff = { agg: [], cam: new Map(), tolti: new Set() }, visti = new Set<string>()
    b.layers.forEach((l, i) => { const base = A.has(l.id) ? l.id : l.id.endsWith('~') && A.has(l.id.replace(/~+$/, '')) ? l.id.replace(/~+$/, '') : null
      if (base) { visti.add(base); if (A.get(base) !== l) d.cam.set(base, l) } else d.agg.push({ l, dopo: b.layers[i - 1]?.id }) })
    for (const id of A.keys()) if (!visti.has(id)) d.tolti.add(id)
    return d }
  const applica = (s: Sheet, d: Diff): Sheet => {
    let L = s.layers.filter(l => !d.tolti.has(l.id)).map(l => d.cam.get(l.id) ?? l)
    for (const { l, dopo } of d.agg) { if (L.some(x => x.id === l.id)) continue; const k = dopo ? L.findIndex(x => x.id === dopo || x.id === dopo.replace(/~+$/, '')) : -1
      const primoTesto = L.findIndex(TXT), at = TXT(l) ? L.length : k >= 0 ? k + 1 : primoTesto < 0 ? L.length : primoTesto; L.splice(Math.min(at, TXT(l) ? L.length : primoTesto < 0 ? L.length : primoTesto), 0, l) }
    L = [...L.filter(l => !TXT(l)), ...L.filter(TXT)]
    return { ...s, layers: L } }

  void giudizio; void dimUsate
  if (!P.length) return { tavola: cur, verbale, tenute, provate, prima, dopo: prima, occhio: [occ0, occ0] }
  // ── l'assemblea d'apertura: tutta la città. Si guarda la tavola e si nominano i cantieri: il testo, ognuno degli
  // elementi grafici, la materia, l'impaginazione, l'immaginazione (chi pensa a quello che ancora non c'è) ──
  const L0 = cur.layers, Mx = Math.max(cur.W, cur.H) / Math.min(cur.W, cur.H)
  const elementi = L0.filter(l => !TXT(l) && l.kind !== 'fondo' && !/superficie|carta|velatura|grana|registro/.test(l.kind) && l.scale < 0.98 * Mx - 0.02 && l.alpha > 0.1)
    .map(l => ({ l, area: scat(cur, l).w * scat(cur, l).h })).sort((a, b) => b.area - a.area)
  // gli elementi ripetuti (una griglia, una costellazione) sono un elemento solo: si lavora sulla sua matrice
  const visti = new Set<HTMLCanvasElement>(), el = elementi.filter(x => { if (visti.has(x.l.canvas)) return false; visti.add(x.l.canvas); return true }).slice(0, 3)
  const nomeEl = (l: Layer) => l.kind === 'disegno' ? 'il disegno' : `«${(l.genera?.tool ?? l.kind).replace(/^[a-z]+:/, '')}»`
  type Cantiere = { nome: string; dims: Dimensione[]; su?: string; affine: (p: Seduto) => number }
  const G = (p: Seduto, k: string) => p.geni[k] ?? 0.5
  const CANTIERI: Cantiere[] = [
    { nome: 'il testo', dims: ['testo', 'carattere', 'palette'], affine: p => G(p, 'testi') * 1.3 + G(p, 'ostinazione') * 0.2 },
    ...el.map((x, k) => ({ nome: k === 0 ? (x.l.kind === 'disegno' ? 'il disegno' : `la figura ${nomeEl(x.l)}`) : `l'elemento ${nomeEl(x.l)}`, dims: ['elemento' as Dimensione], su: x.l.id, affine: (p: Seduto) => G(p, 'forza') * (k === 0 ? 0.9 : 0.6) + G(p, 'complessita') * 0.5 })),
    { nome: 'la materia e il colore', dims: ['texture', 'palette'], affine: p => G(p, 'complessita') * 0.7 + G(p, 'contrasto') * 0.5 },
    { nome: "l'impaginazione", dims: ['impaginazione', 'allineamento'], affine: p => G(p, 'forza') * 0.5 + G(p, 'simmetria') * 0.6 + G(p, 'vuoto') * 0.3 },
    { nome: "l'immaginazione", dims: ['contenuto', 'contenuto', 'campitura'], affine: p => G(p, 'novita') * 0.9 + G(p, 'curiosita') * 0.6 },
  ]
  const membri = new Map<string, Seduto[]>(CANTIERI.map(c => [c.nome, []]))
  for (const p of P) { const c = CANTIERI.map(c => ({ c, v: c.affine(p) + r() * 0.35 })).sort((a, b) => b.v - a.v)[0].c; membri.get(c.nome)!.push(p) }
  const attivi = CANTIERI.filter(c => membri.get(c.nome)!.length)
  verbale.push(`Assemblea di tutta la città: ${P.length} abitanti intorno alla stessa tavola. La pianta c'è. Si nominano i cantieri e ognuno va dove sente di servire: ${attivi.map(c => `${c.nome} (${membri.get(c.nome)!.length})`).join(', ')}.`)
  // qualche voce d'apertura: chi sente più forte una necessità la dice
  for (const c of attivi.slice(0, 5)) { const m = membri.get(c.nome)!.slice().sort((a, b) => c.affine(b) - c.affine(a))[0]; verbale.push(`${m.nome} (${c.nome}): «${quantita(m, stato).dice}: è da qui che si comincia».`) }
  // il voto di un gruppo di persone su una tavola rispetto a un'altra: favorevoli, contrari, astenuti
  // ── il parere di ognuno: non solo il difetto che tutti vedono. Ognuno ha una bandiera (la quantità che difende più
  // degli altri, scelta dal suo gusto), un rapporto suo col cambiamento (chi ama il nuovo vota le svolte, chi è ostinato
  // diffida di quello che cambia molto) e un occhio più o meno attento alle tavole vere ──
  const QK = Object.keys(SPINGE) as (keyof Vista)[]
  const hs = (t: string) => { let h = 2166136261; for (let k = 0; k < t.length; k++) h = Math.imul(h ^ t.charCodeAt(k), 16777619); return ((h >>> 0) % 10007) / 10007 }
  const bandiera = new Map(P.map(p => { const gu = gustoDi(p); return [p.id, QK.filter(q => q in stato.v).map(q => ({ q, v: gu.peso[q] * (0.5 + hs(p.id + q)) })).sort((a, b) => b.v - a.v)[0].q] }))
  const parere = (q: Seduto, a: Stato, b: Stato) => {
    const gu = gustoDi(q), k = bandiera.get(q.id)!, av = a.v as Record<string, number>, bv = b.v as Record<string, number>
    const band = ((av[k] - gu.vuole[k]) ** 2 - (bv[k] - gu.vuole[k]) ** 2) * (1 + (q.geni.ostinazione ?? 0.5) * 2)
    const cambio = QK.reduce((t, x) => t + Math.abs((bv[x] ?? 0) - (av[x] ?? 0)), 0), nov = ((q.geni.novita ?? 0.5) - 0.5) * 0.12 * Math.min(1, cambio * 3)
    const occhio = (b.occ - a.occ) * (0.3 + hs(q.id + 'occ') * 0.9), gusto = (b.g[idx(q)].voto - a.g[idx(q)].voto) * 0.6
    const umore = (hs(q.id + b.occ.toFixed(4) + b.legge.toFixed(3)) - 0.5) * 0.014
    const d = gusto + band + nov + occhio + umore
    const R: [number, string, string][] = [[band, `${QUANTITA[k]} va dove la voglio`, `mi toglie ${QUANTITA[k]}`], [nov, 'finalmente qualcosa si muove', 'cambia troppo, si perde la tavola'],
      [occhio, 'somiglia di più alle tavole vere', 'si allontana dalle tavole vere'], [gusto, `${QUANTITA[(quantita(q, a).k)]} va meglio`, `${QUANTITA[b.g[idx(q)].peggio.k as keyof typeof QUANTITA]} peggiora`]]
    const top = R.filter(x => Math.sign(x[0]) === Math.sign(d) || d === 0).sort((x, y) => Math.abs(y[0]) - Math.abs(x[0]))[0] ?? R[3]
    const perche = d >= 0 ? top[1] : top[2]
    return { d, perche } }
  const conta = (chi: Seduto[], a: Stato, b: Stato) => { let si = 0, no = 0, ast = 0; for (const q of chi) { const { d } = parere(q, a, b); if (d > 0.006) si++; else if (d < -0.006) no++; else ast++ } return { si, no, ast } }
  const voci = (chi: Seduto[], a: Stato, b: Stato, n = 2) => { const D = chi.map(q => ({ q, ...parere(q, a, b) })).sort((x, y) => y.d - x.d)
    const pro = D.filter(x => x.d > 0.006).slice(0, n).map(x => `${x.q.nome}: «sì, ${x.perche}»`), contro = D.filter(x => x.d < -0.006).slice(-n).reverse().map(x => `${x.q.nome}: «no, ${x.perche}»`)
    return [...pro, ...contro].join(' ') }
  // il dominio di un cantiere: ognuno lavora sul suo. Il testo tocca solo i testi; un elemento solo sé stesso e i suoi echi;
  // nessuno fuori dal testo aggiunge parole alla tavola
  const PAROLA = (l: Layer) => TXT(l) || /tipograf|parol|frase|scritt|lettera/.test(`${l.genera?.tool ?? ''} ${l.kind}`)
  const nelDominio = (Cn: { nome: string; su?: string }, a: Sheet, b: Sheet) => {
    const d = diff(a, b), toccati = [...d.cam.values(), ...d.agg.map(x => x.l)], tolti = a.layers.filter(l => d.tolti.has(l.id))
    if (Cn.nome === 'il testo') return [...toccati, ...tolti].every(TXT)
    if (d.agg.some(x => PAROLA(x.l)) || tolti.some(TXT)) return false
    if (Cn.nome !== "l'impaginazione" && [...d.cam.values()].some(TXT)) return false
    if (Cn.su) { const su = Cn.su.replace(/~+$/, ''); return [...toccati, ...tolti].every(l => l.id.replace(/~+$/, '') === su || l.id.startsWith(`${su}-eco`)) }
    return true }
  const passa = (c: { si: number; no: number; ast: number }) => c.si >= Math.max(1, c.no * 1.5) && c.no <= (c.si + c.no + c.ast) * 0.35

  const richieste = new Map<string, Dimensione[]>()
  for (let giro = 0; giro < 2; giro++) {
    const base = cur, stBase = stato, esiti: { c: Cantiere; chi: Seduto[]; s: Sheet; st: Stato; fatte: string[]; deduce: string; chiede?: { c: string; dim: Dimensione } }[] = []
    for (const C of attivi) {
      const chi = membri.get(C.nome)!, rich = richieste.get(C.nome) ?? []
      let gs = base, gst = stBase
      verbale.push(`Cantiere ${C.nome} (${chi.length})${rich.length ? `, gli altri gli chiedono ${rich.map(d => DETTO[d]).join(' e ')}` : ''}:`)
      // disegnano in tre (quelli che ci tengono di più, a turno fra i giri); votano tutti quelli del cantiere
      const disegnano = chi.slice().sort((a, b) => C.affine(b) - C.affine(a)).filter((_, k) => k % 2 === giro % 2 || chi.length < 6).slice(0, 3)
      const bozzetti: { chi: Seduto; s: Sheet; st: Stato; passi: string[]; tocca: string[] }[] = []
      for (const p of disegnano) {
        let bs = gs, bst = gst; const passi: string[] = [], tocca: string[] = C.su ? [C.su] : []
        const n = (C.nome === "l'immaginazione" ? 3 : 2) + Math.floor(r() * 2)
        for (let q = 0; q < n; q++) {
          const dims = rich.length && r() < 0.35 ? rich : C.dims, nec = necessita(p, bst.v)
          const tw = dims.reduce((a, d) => a + nec[d], 0); let u = r() * tw, dim = dims[0]; for (const d of dims) { u -= nec[d]; if (u <= 0) { dim = d; break } }
          const C2 = (await proponi(p, dim, bs, bst, C.su ?? tocca[tocca.length - 1])).filter(c => !passi.includes(c.detto) && nelDominio(C, bs, c.s)); if (!C2.length) continue
          let mig: { c: typeof C2[number]; st: Stato; v: number } | null = null
          for (const c of C2) { const st = valuta(c.s), cc = conta(chi, bst, st), v = (cc.si - cc.no) / chi.length * 0.6 + st.occ * 0.9 + parere(p, bst, st).d * 1.5 + st.g[idx(p)].voto * 0.3; if (!mig || v > mig.v) mig = { c, st, v } }
          const v0 = bst.occ * 0.9 + bst.g[idx(p)].voto * 0.3
          if (mig && mig.st.legge >= Math.min(2.6, legge0 - 0.2) && mig.v >= v0 - 0.012) { bs = mig.c.s; bst = mig.st; passi.push(mig.c.detto); tocca.push(...(mig.c.tocca ?? [])) }
        }
        if (passi.length) bozzetti.push({ chi: p, s: bs, st: bst, passi, tocca })
      }
      if (!bozzetti.length) { verbale.push(`  Nessun bozzetto regge.`); esiti.push({ c: C, chi, s: gs, st: gst, fatte: [], deduce: 'niente di quello che abbiamo provato reggeva' }); continue }
      // i bozzetti si appendono al muro: tutto il cantiere vota, si contano le mani
      const conti = bozzetti.map(b => ({ b, c: conta(chi, gst, b.st) })).sort((x, y) => (y.c.si - y.c.no) - (x.c.si - x.c.no) || y.b.st.occ - x.b.st.occ)
      for (const { b, c } of conti) verbale.push(`  Bozzetto di ${b.chi.nome}: ${b.passi.join(', poi ')}. Mani: ${c.si} sì, ${c.no} no, ${c.ast} astenuti. ${voci(chi, gst, b.st, 1)}`)
      let W = conti[0].b
      // il rilancio: uno di quelli che hanno votato il bozzetto (non chi l'ha disegnato) lo prende e lo spinge
      const fan = chi.filter(q => q !== W.chi && W.st.g[idx(q)].voto > gst.g[idx(q)].voto + 0.01).sort((a, b) => C.affine(b) - C.affine(a))[0]
      if (fan) { const dim = C.dims[Math.floor(r() * C.dims.length)], C2 = (await proponi(fan, dim, W.s, W.st, C.su ?? W.tocca[W.tocca.length - 1])).filter(c => !W.passi.includes(c.detto) && nelDominio(C, W.s, c.s))
        for (const c of C2) { const st = valuta(c.s), a = conta(chi, gst, st), b0 = conta(chi, gst, W.st)
          if (st.legge >= Math.min(2.6, legge0 - 0.2) && a.si - a.no > b0.si - b0.no && st.occ >= W.st.occ - 0.01) { verbale.push(`  ${fan.nome}: «riprendo il bozzetto di ${W.chi.nome} e lo spingo: ${c.detto}». Mani: ${a.si} sì, ${a.no} no.`); W = { ...W, s: c.s, st, passi: [...W.passi, `${c.detto} (rilancio di ${fan.nome})`] }; break } } }
      const fin = conta(chi, gst, W.st), osa = W.st.occ > gst.occ + 0.01 && fin.no <= chi.length * 0.4
      if (passa(fin) || osa) { gs = W.s; gst = W.st; verbale.push(`  Il cantiere adotta il bozzetto di ${W.chi.nome}${!passa(fin) ? ': divide, ma porta la tavola verso quelle vere' : ''}. ${voci(chi, stBase, W.st)}`) }
      else verbale.push(`  Il cantiere non adotta niente: ${voci(chi, stBase, W.st)}`)
      const fatte = gs === base ? [] : W.passi.map(x => `${W.chi.nome} ${x}`)
      // la deduzione: cosa ha capito, e cosa chiede agli altri cantieri
      const fuori = CANTIERI.filter(x => x !== C && attivi.includes(x)), bis = fuori.map(x => ({ x, n: chi.reduce((a, q) => a + Math.max(...x.dims.map(d => necessita(q, gst.v)[d])), 0) })).sort((a, b) => b.n - a.n)[0]
      const deduce = fatte.length ? `abbiamo lavorato così: ${W.passi.join('; poi ')}. ${gst.occ > stBase.occ + 0.005 ? "L'occhio la avvicina alle tavole vere" : gst.occ < stBase.occ - 0.005 ? "L'occhio la allontana un poco, ma è necessario" : "L'occhio la vede uguale, ma la tavola parla meglio"}` : 'abbiamo provato, ma non ci siamo trovati d\'accordo'
      esiti.push({ c: C, chi, s: gs, st: gst, fatte, deduce, chiede: bis ? { c: bis.x.nome, dim: bis.x.dims[0] } : undefined })
    }
    // ── la plenaria: ogni cantiere restituisce, la città intera vota il suo lavoro sulla tavola comune ──
    verbale.push(`Plenaria ${giro === 0 ? 'di metà lavoro' : 'finale'}: i cantieri restituiscono a tutti, ci si allinea.`)
    richieste.clear()
    for (const E of esiti.sort((a, b) => (b.st.occ - stBase.occ) - (a.st.occ - stBase.occ))) {
      const portav = E.chi.slice().sort((a, b) => E.c.affine(b) - E.c.affine(a))[0]
      verbale.push(`  ${E.c.nome}, per bocca di ${portav.nome}: «${E.deduce}${E.chiede ? `; ${prep('a', E.chiede.c)} chiediamo ${DETTO[E.chiede.dim]}` : ''}».`)
      if (E.chiede) richieste.set(E.chiede.c, [...(richieste.get(E.chiede.c) ?? []), E.chiede.dim])
      if (!E.fatte.length) continue
      const prova = applica(cur, diff(base, E.s)), N = valuta(prova), cc = conta(P, stato, N)
      const legge = N.legge >= Math.min(2.6, legge0 - 0.2), occhioNo = N.occ < stato.occ - 0.025
      if (legge && !occhioNo && (passa(cc) || (N.occ > stato.occ + 0.01 && cc.no <= P.length * 0.35))) { cur = prova; stato = N; tenute.push(...E.fatte); verbale.push(`  La città: ${cc.si} sì, ${cc.no} no, ${cc.ast} astenuti. ${voci(P, stBase, N, 1)} → il lavoro ${prep('di', E.c.nome)} entra nella tavola.`) }
      else verbale.push(`  La città: ${cc.si} sì, ${cc.no} no, ${cc.ast} astenuti${!legge ? '; e il titolo non si legge più' : occhioNo ? "; e l'occhio la allontana dalle tavole vere" : ''}. ${voci(P, stBase, N, 1)} → ${E.c.nome} ci rilavora.`)
    }
  }
  // ── la tavola non resta povera: servono almeno due elementi che pesano (una figura, una campitura, un pezzo della città
  // grande abbastanza da contare). Se mancano, l'assemblea lo dice e chiede all'immaginazione di portarne uno, per davvero ──
  // pesa quello che si vede: abbastanza grande, abbastanza coprente, e staccato dal fondo (scuro su scuro non conta)
  const vista = new WeakMap<HTMLCanvasElement, { cop: number; lum: number }>()
  const lumHex = (h?: string) => { const m = /^#?([0-9a-f]{6})/i.exec(h ?? ''); if (!m) return 0.9; const n = parseInt(m[1], 16); return (0.2126 * (n >> 16) + 0.7152 * (n >> 8 & 255) + 0.0722 * (n & 255)) / 255 }
  const leggiStrato = (cv: HTMLCanvasElement) => { let v = vista.get(cv); if (v) return v
    const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(cv, 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data
    let a = 0, L2 = 0; for (let k = 0; k < 256; k++) { const al = d[k * 4 + 3] / 255; a += al; L2 += al * (0.2126 * d[k * 4] + 0.7152 * d[k * 4 + 1] + 0.0722 * d[k * 4 + 2]) / 255 }
    v = { cop: a / 256, lum: a ? L2 / a : 0 }; vista.set(cv, v); return v }
  const forti = (s: Sheet) => { const Mx2 = Math.max(s.W, s.H) / Math.min(s.W, s.H), lb = lumHex(s.bg)
    return s.layers.filter(l => { if (TXT(l) || l.kind === 'fondo' || /superficie|carta|velatura|grana|registro|materia/.test(l.kind) || l.id.includes('-eco') || l.alpha < 0.45 || l.scale >= 0.98 * Mx2 - 0.02) return false
      const b = scat(s, l), v = leggiStrato(l.canvas); return b.w * b.h * v.cop >= 0.035 && Math.abs(v.lum - lb) * l.alpha >= 0.14 }).length }
  const IMM = CANTIERI.find(c => c.nome === "l'immaginazione")!, chiImm = (membri.get(IMM.nome) ?? []).length ? membri.get(IMM.nome)! : P
  for (let giro = 0; giro < 4 && forti(cur) < 2; giro++) {
    const n0 = forti(cur)
    verbale.push(`${giro === 0 ? 'Prima di chiudere, qualcuno lo dice' : 'Ancora'}: «la tavola è povera, ${n0 === 0 ? 'non c\'è niente che pesi' : 'c\'è un solo elemento che pesa'}». Si chiede all'immaginazione un elemento forte.`)
    const cand: { p: Seduto; c: { s: Sheet; detto: string }; st: Stato; v: number }[] = []
    for (const p of chiImm.slice().sort((a, b) => IMM.affine(b) - IMM.affine(a)).filter((_, k) => k % 4 === giro % 4).slice(0, 3)) {
      for (const dim of ['contenuto', 'contenuto', 'campitura'] as Dimensione[]) {
        for (let c of (await proponi(p, dim, cur, stato)).filter(c => nelDominio(IMM, cur, c.s))) {
          // quello che entra deve contare: un pezzo troppo piccolo o troppo trasparente cresce finché si vede
          const D = diff(cur, c.s), nuovi = new Set(D.agg.map(x => x.l.id))
          c = { ...c, s: { ...c.s, layers: c.s.layers.map(l => { if (!nuovi.has(l.id) || TXT(l)) return l; const b = scat(c.s, l), a = b.w * b.h; return a < 0.07 && a > 0.0005 ? { ...l, scale: cl(l.scale * Math.sqrt(0.12 / a), 0.06, 2.4), alpha: Math.max(l.alpha, 0.7) } : { ...l, alpha: Math.max(l.alpha, 0.6) } }) } }
          if (forti(c.s) <= n0) continue
          const st = valuta(c.s); if (st.legge < Math.min(2.6, legge0 - 0.2)) continue
          const cc = conta(P, stato, st); cand.push({ p, c, st, v: (cc.si - cc.no) / P.length + (st.occ - stato.occ) * 4 })
        }
      }
    }
    const W2 = cand.sort((a, b) => b.v - a.v)[0]
    if (!W2) { verbale.push('  Niente di quello che arriva regge accanto al titolo.'); continue }
    const cc = conta(P, stato, W2.st)
    // la città vota: se dice di no si cerca ancora; solo dopo due rifiuti l'immaginazione insiste, e lo dice
    if (cc.no > cc.si && giro < 2) { verbale.push(`  ${W2.p.nome} porta: ${W2.c.detto}. La città: ${cc.si} sì, ${cc.no} no → si cerca altro.`); continue }
    if (cc.no > cc.si) verbale.push(`  L'immaginazione insiste: «la città dice di no, ma senza un secondo elemento la tavola non regge».`)
    if (W2.st.occ < stato.occ - 0.035) { verbale.push(`  ${W2.p.nome} porta: ${W2.c.detto}; ma l'occhio la allontana troppo dalle tavole vere.`); continue }
    const vv = voci(P, stato, W2.st, 1); cur = W2.c.s; stato = W2.st; tenute.push(`${W2.p.nome} ${W2.c.detto}`)
    verbale.push(`  ${W2.p.nome} porta: ${W2.c.detto}. La città: ${cc.si} sì, ${cc.no} no, ${cc.ast} astenuti. ${vv} → entra: ora gli elementi che pesano sono ${forti(cur)}.`)
  }
  const dopo = minimo(stato.g)
  verbale.push(`L'assemblea chiude: ${tenute.length} gesti nella tavola comune su ${provate} provati (il più scontento dal ${Math.round(prima * 100)}% al ${Math.round(dopo * 100)}%, l'occhio da ${Math.round(occ0 * 100)} a ${Math.round(stato.occ * 100)}).`)
  return { tavola: cur, verbale, tenute, provate, prima, dopo, occhio: [occ0, stato.occ] }
}
