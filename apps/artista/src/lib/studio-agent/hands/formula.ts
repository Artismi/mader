// La formula di un soggetto, imparata da immagini che l'abitante cerca da sé.
// Ogni figura vista si scompone in un albero di parti: il corpo e le parti attaccate. Ogni parte ha un INDIRIZZO (dove sta
// nell'albero e dove si attacca: a che punto del corpo, sopra o sotto, davanti o dietro) e una FORMULA (quanto è lunga e
// spessa rispetto al corpo, con che angolo parte, come cambia lo spessore lungo di lei, quanto si curva). Più figure dello
// stesso soggetto danno, per ogni indirizzo, il valore tipico e quanto varia: questa è l'idea che l'abitante si fa del
// soggetto. Disegnare è calcolare la formula con valori propri (la posa, le proporzioni, l'esagerazione), costruire le
// parti una per una col loro volume e decorarle secondo la propria ricerca. Niente pixel copiati.
import { capisciFigura, type Figura } from './figura'
import { sagomaDaDisegno } from './innesto'
import { leggi } from './leggere'
type Pt = [number, number]

export type Misura = { t: number; lato: number; angolo: number; lung: number; w0: number; w1: number; w2: number; curva: number }
export type Vista = { parti: Record<string, Misura>; corpo: { lung: number; w0: number; w1: number; w2: number; curva: number }; fonte: string }
export type Formula = { soggetto: string; viste: number; corpo: Record<keyof Vista['corpo'], [number, number]>; parti: Record<string, { quante: number } & Record<keyof Misura, [number, number]>> }

const media = (a: number[]) => a.reduce((s, v) => s + v, 0) / (a.length || 1)
const sd = (a: number[]) => { const m = media(a); return Math.sqrt(media(a.map(v => (v - m) ** 2))) }
const lung = (A: Pt[]) => A.reduce((s, p, i) => i ? s + Math.hypot(p[0] - A[i - 1][0], p[1] - A[i - 1][1]) : 0, 0)
const ang = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

/** dalla figura capita all'albero con indirizzi (il corpo come asse di riferimento: avanti è dove sta la parte libera più grossa) */
export function vistaDa(G: Figura, fonte: string): Vista | null {
  const C = G.parti.find(p => p.ruolo === 'corpo'); if (!C) return null
  const A = C.t.asse, L = lung(A); if (L < 4) return null
  const a0 = A[0], a1 = A[A.length - 1]; let dir: Pt = [(a1[0] - a0[0]) / (Math.hypot(a1[0] - a0[0], a1[1] - a0[1]) || 1), (a1[1] - a0[1]) / (Math.hypot(a1[0] - a0[0], a1[1] - a0[1]) || 1)]
  const W = C.t.larghezza, wm = media(W) || 1
  const attacchi = G.parti.filter(p => p !== C && p.libero >= 0).map(P => { const B = P.t.asse, att = P.libero > 0 ? B[0] : B[B.length - 1], tip = B[P.libero]
    const t = ((att[0] - a0[0]) * dir[0] + (att[1] - a0[1]) * dir[1]) / L, lato = (att[0] - a0[0]) * -dir[1] + (att[1] - a0[1]) * dir[0]
    const pd = [tip[0] - att[0], tip[1] - att[1]], angolo = ang(Math.atan2(pd[1], pd[0]) - Math.atan2(dir[1], dir[0])), Wp = P.libero > 0 ? P.t.larghezza : P.t.larghezza.slice().reverse()
    const Bo = P.libero > 0 ? B : B.slice().reverse(), corda = Math.hypot(pd[0], pd[1]) || 1, lp = lung(Bo)
    return { P, t, lato, angolo, lung: lp / L, w: [Wp[0], Wp[Wp.length >> 1], Wp[Wp.length - 1]].map(v => v / wm), curva: lp / corda - 1, massa: media(Wp) ** 2 * lp } })
  // avanti: dove si attacca la parte libera più grossa che non poggia (la testa); se sta verso l'inizio, si gira tutto
  const app = attacchi.filter(a => a.P.ruolo === 'appendice').sort((a, b) => b.massa - a.massa)[0]
  const giro = app && app.t < 0.5
  const parti: Record<string, Misura> = {}, conta: Record<string, number> = {}
  for (const a of attacchi) { const t = giro ? 1 - a.t : a.t, lato = giro ? -a.lato : a.lato, angolo = giro ? ang(Math.PI - a.angolo) : a.angolo
    // l'indirizzo: corpo / sopra o sotto / avanti o dietro / che tipo di parte; il numero distingue le parti con lo stesso posto
    const base = `corpo/${lato > 0 ? 'sotto' : 'sopra'}/${t > 0.5 ? 'avanti' : 'dietro'}/${a.P.ruolo === 'appoggio' ? 'appoggio' : 'appendice'}`
    conta[base] = (conta[base] ?? 0) + 1; const ind = conta[base] > 1 ? `${base} ${conta[base]}` : base
    parti[ind] = { t, lato: lato / wm, angolo, lung: a.lung, w0: a.w[0], w1: a.w[1], w2: a.w[2], curva: a.curva } }
  return { parti, corpo: { lung: L / (G.N * 0.5), w0: W[0] / L, w1: W[W.length >> 1] / L, w2: W[W.length - 1] / L, curva: lung(A) / (Math.hypot(a1[0] - a0[0], a1[1] - a0[1]) || 1) - 1 }, fonte }
}

/** mettere insieme le viste: per ogni indirizzo che compare in almeno metà delle figure, valore tipico e quanto varia */
export function impara(soggetto: string, V: Vista[]): Formula {
  const corpo = {} as Formula['corpo']; for (const k of ['lung', 'w0', 'w1', 'w2', 'curva'] as const) { const xs = V.map(v => v.corpo[k]); corpo[k] = [media(xs), sd(xs)] }
  const tutti = new Set(V.flatMap(v => Object.keys(v.parti))), parti: Formula['parti'] = {}
  for (const ind of tutti) { const vs = V.map(v => v.parti[ind]).filter(Boolean); if (vs.length < Math.max(2, V.length / 2)) continue
    const r = { quante: vs.length } as Formula['parti'][string]; for (const k of ['t', 'lato', 'angolo', 'lung', 'w0', 'w1', 'w2', 'curva'] as const) { const xs = vs.map(v => v[k]); (r as any)[k] = [media(xs), sd(xs)] } parti[ind] = r }
  return { soggetto, viste: V.length, corpo, parti }
}

/** la formula a parole (come l'abitante la racconta) */
export function racconta(F: Formula): string[] {
  const p = (x: number) => Math.round(x * 100) + '%', g = (a: number) => Math.round(a * 180 / Math.PI) + '°'
  const out = [`${F.soggetto}: l'ho capito da ${F.viste} figure. Il corpo è spesso ${p(F.corpo.w1[0] * 2)} della sua lunghezza (±${p(F.corpo.w1[1] * 2)}).`]
  for (const [ind, m] of Object.entries(F.parti)) out.push(`${ind} (in ${m.quante} figure): si attacca al ${p(m.t[0])} del corpo, parte a ${g(m.angolo[0])} (±${g(m.angolo[1])}), lunga ${p(m.lung[0])} del corpo, spessa ${m.w0[0].toFixed(2)}→${m.w2[0].toFixed(2)} dello spessore del corpo${m.curva[0] > 0.12 ? ', curva' : ''}`)
  return out
}

export type Scelte = { /** quanto allontanarsi dal tipico (0 = tipico, 1 = fino alla varietà vista, 2 = oltre) */ esagera: number; /** la posa: quanto cambiare gli angoli */ posa: number; tavolozza: string[]; decoro: 'fasce' | 'spirali' | 'scaglie' | 'tratteggio' | 'punti' | 'nessuno'; segno: number }

/** costruire il disegno dalla formula: ogni parte è un tubo col suo spessore, attaccato al suo indirizzo, col suo volume e il suo decoro */
export function costruisci(F: Formula, sc: Scelte, S: number, r: () => number): HTMLCanvasElement {
  const pick = ([m, s]: [number, number], k = 1) => m + (r() * 2 - 1) * s * sc.esagera * k
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d')!
  const tav = sc.tavolozza, Lc = S * 0.42, cx = S * 0.5, cy = S * 0.45
  // il corpo: un tubo orizzontale (avanti a destra), con la sua curva
  const curvaC = Math.max(0, pick(F.corpo.curva)) * 0.6, wc = [pick(F.corpo.w0), pick(F.corpo.w1), pick(F.corpo.w2)].map(w => Math.max(0.05, w) * Lc)
  const asse = (t: number): Pt => [cx - Lc / 2 + t * Lc, cy - Math.sin(t * Math.PI) * curvaC * Lc]
  const larg = (w: number[], t: number) => t < 0.5 ? w[0] + (w[1] - w[0]) * t * 2 : w[1] + (w[2] - w[1]) * (t - 0.5) * 2
  type Tubo = { pts: Pt[]; w: number[]; dietro: boolean; ind: string }
  const tubi: Tubo[] = [{ pts: Array.from({ length: 24 }, (_, i) => asse(i / 23)), w: Array.from({ length: 24 }, (_, i) => larg(wc, i / 23)), dietro: false, ind: 'corpo' }]
  for (const [ind, m] of Object.entries(F.parti)) { const t = Math.min(1, Math.max(0, pick(m.t, 0.5))), base = asse(t), wcorpo = larg(wc, t)
    const a = pick(m.angolo) + (r() * 2 - 1) * sc.posa, Lp = Math.max(0.05, pick(m.lung)) * Lc, ws = [m.w0, m.w1, m.w2].map(x => Math.max(0.08, pick(x)) * media(wc)), cu = Math.max(0, pick(m.curva)) * (r() < 0.5 ? 1 : -1)
    const pts: Pt[] = [], w: number[] = []; for (let i = 0; i < 18; i++) { const u = i / 17, aa = a + cu * (u - 0.5) * 1.5; const prev = pts[i - 1] ?? [base[0], base[1] + (m.lato[0] > 0 ? 1 : -1) * wcorpo * 0.5]; pts.push(i ? [prev[0] + Math.cos(aa) * Lp / 17, prev[1] + Math.sin(aa) * Lp / 17] : prev); w.push(larg(ws, u)) }
    // le parti doppie (le seconde con lo stesso posto) stanno dietro: più scure
    tubi.push({ pts, w, dietro: / \d$/.test(ind), ind }) }
  // dietro prima, poi il corpo, poi davanti
  const ordine = [...tubi.filter(t => t.dietro), tubi[0], ...tubi.slice(1).filter(t => !t.dietro)]
  const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), css = (c: number[], k = 1) => `rgb(${c.map(v => Math.round(Math.min(255, v * k))).join(',')})`
  const scuro = hex(tav[0]), medio = hex(tav[Math.floor(tav.length / 2)]), chiaro = hex(tav[tav.length - 1])
  for (const T of ordine) { const k = T.dietro ? 0.72 : 1
    // il contorno, poi il pieno con il volume (più chiaro verso la luce, in alto a sinistra), poi il decoro lungo l'asse
    g.fillStyle = css(scuro); for (let i = 0; i < T.pts.length; i++) { g.beginPath(); g.arc(T.pts[i][0], T.pts[i][1], T.w[i] + sc.segno, 0, 7); g.fill() }
    for (let i = 0; i < T.pts.length; i++) { const [x, y] = T.pts[i], R = T.w[i], gr = g.createRadialGradient(x - R * 0.35, y - R * 0.4, R * 0.1, x, y, R); gr.addColorStop(0, css(chiaro, k)); gr.addColorStop(0.6, css(medio, k)); gr.addColorStop(1, css(medio, k * 0.75)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill() }
    g.strokeStyle = css(scuro, k); g.fillStyle = css(scuro, k); g.lineWidth = Math.max(1, sc.segno * 0.7); g.lineCap = 'round'
    for (let i = 1; i < T.pts.length - 1; i++) { const [x, y] = T.pts[i], dx = T.pts[i + 1][0] - T.pts[i - 1][0], dy = T.pts[i + 1][1] - T.pts[i - 1][1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, R = T.w[i] * 0.85
      if (sc.decoro === 'fasce' && i % 3 === 0) { g.beginPath(); g.moveTo(x - nx * R, y - ny * R); g.quadraticCurveTo(x + dx / l * R * 0.3, y + dy / l * R * 0.3, x + nx * R, y + ny * R); g.stroke() }
      else if (sc.decoro === 'spirali' && i % 4 === 0) { g.beginPath(); for (let q = 0; q < 20; q++) { const a = q * 0.6, rr = R * 0.5 * q / 20; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) } g.stroke() }
      else if (sc.decoro === 'scaglie' && i % 2 === 0) for (let s = -1; s <= 1; s++) { g.beginPath(); g.arc(x + nx * R * 0.55 * s, y + ny * R * 0.55 * s, R * 0.28, Math.atan2(dy, dx) - 1.6, Math.atan2(dy, dx) + 1.6); g.stroke() }
      else if (sc.decoro === 'tratteggio') for (let s = 0; s < 2; s++) { const o = (r() * 2 - 1) * R; g.beginPath(); g.moveTo(x + nx * o, y + ny * o); g.lineTo(x + nx * o + dx / l * R * 0.4 - nx * R * 0.2, y + ny * o + dy / l * R * 0.4 - ny * R * 0.2); g.stroke() }
      else if (sc.decoro === 'punti' && i % 2 === 0) for (let s = -1; s <= 1; s += 2) { g.beginPath(); g.arc(x + nx * R * 0.45 * s, y + ny * R * 0.45 * s, Math.max(1, R * 0.12), 0, 7); g.fill() } } }
  return cv
}

/** cercare da sé: più domande per lo stesso soggetto, si scaricano le immagini e si giudica quali sono leggibili */
export async function cercaEImpara(soggetto: string, cerca: (q: string) => Promise<{ url: string; titolo: string }[]>, carica: (url: string) => Promise<HTMLImageElement | null>, o: { quante?: number; log?: (s: string) => void } = {}): Promise<{ F: Formula; viste: Vista[]; usate: { img: HTMLImageElement; titolo: string; G: Figura }[] }> {
  const log = o.log ?? (() => {}), quante = o.quante ?? 6, viste: Vista[] = [], usate: { img: HTMLImageElement; titolo: string; G: Figura }[] = [], visti = new Set<string>()
  for (const q of [`${soggetto} silhouette`, `${soggetto} side view drawing`, `${soggetto} illustration`, `${soggetto} drawing`, soggetto]) {
    if (viste.length >= quante) break
    const ris = await cerca(q); log(`cerco «${q}»: ${ris.length} immagini`)
    for (const r of ris) { if (viste.length >= quante) break; if (visti.has(r.url)) continue; visti.add(r.url)
      const im = await carica(r.url); if (!im) continue
      // la sagoma: su carta, quello che il fondo non raggiunge; altrimenti la lettura a macchie
      const N = 256, c = document.createElement('canvas'); c.width = c.height = 32; const cg = c.getContext('2d', { willReadFrequently: true })!; cg.drawImage(im, 0, 0, 32, 32); const bd = cg.getImageData(0, 0, 32, 32).data
      let bs = 0, bn = 0; for (let i = 0; i < 32; i++) for (const j of [i, 31 * 32 + i, i * 32, i * 32 + 31]) { bs += (bd[j * 4] + bd[j * 4 + 1] + bd[j * 4 + 2]) / 3; bn++ }
      let M: Uint8Array
      if (bs / bn > 215) M = sagomaDaDisegno(im, im.naturalWidth, im.naturalHeight, N).M
      else { const L = leggi(im, im.naturalWidth, im.naturalHeight), Nl = L.N, R = L.ritaglio; if (!R) { log(`  «${r.titolo}»: non trovo una cosa sola`); continue } M = new Uint8Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) M[y * N + x] = R[Math.floor(y * Nl / N) * Nl + Math.floor(x * Nl / N)] }
      let n = 0, tocca = 0; for (let i = 0; i < N * N; i++) if (M[i]) { n++; const x = i % N, y = (i / N) | 0; if (x < 2 || y < 2 || x > N - 3 || y > N - 3) tocca++ }
      if (n < N * N * 0.03 || n > N * N * 0.6 || tocca > N * 0.4) { log(`  «${r.titolo}»: non è una figura intera e staccata`); continue }
      const G = capisciFigura(M, N), app = G.parti.filter(p => p.ruolo === 'appoggio').length
      if (G.parti.length < 3 || G.parti.length > 16 || app < 1) { log(`  «${r.titolo}»: non ci leggo il corpo e le parti (${G.parti.length} parti, ${app} appoggi)`); continue }
      const v = vistaDa(G, r.titolo); if (!v) continue
      viste.push(v); usate.push({ img: im, titolo: r.titolo, G }); log(`  «${r.titolo}»: la tengo (${Object.keys(v.parti).length} parti con indirizzo)`) } }
  return { F: impara(soggetto, viste), viste, usate }
}
