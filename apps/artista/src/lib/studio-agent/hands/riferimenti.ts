/**
 * I riferimenti: quando serve, chi disegna cerca online immagini della cosa (Openverse, illustrazioni con licenza libera)
 * e le STUDIA, come un artista sfoglia una bacheca: non le tiene e non le ricalca. Da ognuna ricava la struttura: il contorno
 * della sagoma, le linee interne (i solchi del cervello, le piume, le nervature), i colori, le proporzioni. Poi costruisce la
 * sua immagine mentale: parte da quello che ha studiato e lo cambia (cerchi più o meno grandi, fasi spostate, linee scelte e
 * non tutte), con la complessità che vuole. Di ogni immagine studiata resta il nome, l'autore e la licenza.
 */
import { newCanvas } from './sheet'
import { contornoDaImmagine, ricampiona, fourier, type Termine } from './epicicli'
import { vedi, struttura, type ParteVista, type Visto } from './vedere'

type Pt = [number, number]
export type Riferimento = { id: string; titolo: string; url: string; miniatura: string; licenza: string; autore?: string; fonte: string }
export type Studiato = { id: string; cosa: string; contorno: Pt[]; linee: Pt[][]; parti?: ParteVista[]; colori: string[]; aspetto: number; titolo: string; autore?: string; licenza: string; fonte: string; /** l'immagine piccola, per riguardarla quando si disegna (non si tiene, si ricarica) */ miniatura?: string }

const NOTI = new Map<string, Studiato[]>()
/** quello che si è già studiato (si salva nella memoria e si riprende) */
export const riferimentiNoti = () => Object.fromEntries(NOTI)
export const riprendiRiferimenti = (x: Record<string, Studiato[]> | undefined) => { for (const [k, v] of Object.entries(x ?? {})) NOTI.set(k, v) }
export const studiatiDi = (cosa: string) => NOTI.get(cosa) ?? []

export async function cercaRiferimenti(q: string, n = 3): Promise<Riferimento[]> {
  try { const r = await fetch(`/api/studio-agent/read?mode=immagini&q=${encodeURIComponent(q)}&n=${n}`); return r.ok ? await r.json() : [] } catch { return [] }
}
/** riguardare un riferimento (l'immagine passa dal server, si legge e non si tiene) */
export const caricaRiferimento = (u: string) => carica(u)
async function carica(u: string): Promise<HTMLCanvasElement | null> {
  try {
    const r = await fetch(`/api/studio-agent/immagine?u=${encodeURIComponent(u)}`); if (!r.ok) return null
    const bmp = await createImageBitmap(await r.blob()), S = 256, k = S / Math.max(bmp.width, bmp.height)
    const cv = newCanvas(S, S), g = cv.getContext('2d', { willReadFrequently: true })!
    g.drawImage(bmp, (S - bmp.width * k) / 2, (S - bmp.height * k) / 2, bmp.width * k, bmp.height * k); return cv
  } catch { return null }
}
/** le linee interne: i tratti più scuri del riempimento, dentro la sagoma; ognuno seguito lungo il suo bordo */
function lineeInterne(cv: HTMLCanvasElement, max = 14): Pt[][] {
  const S = cv.width, d = cv.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, S, S).data
  const lum = (i: number) => (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255
  const opachi: number[] = []; for (let i = 0; i < S * S; i++) if (d[i * 4 + 3] > 128) opachi.push(lum(i))
  if (opachi.length < 50) return []
  opachi.sort((a, b) => a - b); const fondo = opachi[Math.floor(opachi.length * 0.6)], soglia = fondo - 0.18
  const scuro = new Uint8Array(S * S); for (let i = 0; i < S * S; i++) scuro[i] = +(d[i * 4 + 3] > 128 && lum(i) < soglia)
  const eti = new Int32Array(S * S).fill(-1), comp: { i: number; n: number }[] = []
  for (let i = 0; i < S * S; i++) if (scuro[i] && eti[i] < 0) { let n = 0; const st = [i]; eti[i] = i; while (st.length) { const j = st.pop()!; n++; const x = j % S, y = (j / S) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = ny * S + nx; if (nx >= 0 && ny >= 0 && nx < S && ny < S && scuro[k] && eti[k] < 0) { eti[k] = i; st.push(k) } } } comp.push({ i, n }) }
  const grandi = comp.filter(c => c.n > S * 0.15).sort((a, b) => b.n - a.n).slice(0, max)
  return grandi.map(c => { const m = newCanvas(S, S), mg = m.getContext('2d')!, id = mg.createImageData(S, S)
    for (let i = 0; i < S * S; i++) if (eti[i] === c.i) { id.data[i * 4 + 3] = 255 }
    mg.putImageData(id, 0, 0); return contornoDaImmagine(m, 0.5, S) }).filter(p => p.length > 8)
}
/** i colori: pochi, i più presenti nella sagoma (k-medie su un campione) */
function colori(cv: HTMLCanvasElement, k = 4): string[] {
  const S = cv.width, d = cv.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, S, S).data, px: number[][] = []
  for (let i = 0; i < S * S; i += 7) if (d[i * 4 + 3] > 128) px.push([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]])
  if (px.length < k) return []
  let c = Array.from({ length: k }, (_, i) => px[Math.floor((i + 0.5) * px.length / k)])
  for (let it = 0; it < 8; it++) { const s = c.map(() => [0, 0, 0, 0]); for (const p of px) { let b = 0, bd = Infinity; c.forEach((q, j) => { const dd = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; if (dd < bd) { bd = dd; b = j } }); s[b][0] += p[0]; s[b][1] += p[1]; s[b][2] += p[2]; s[b][3]++ } c = s.map((x, j) => x[3] ? [x[0] / x[3], x[1] / x[3], x[2] / x[3]] : c[j]) }
  return c.map(q => '#' + q.map(v => Math.round(v).toString(16).padStart(2, '0')).join(''))
}
/** studiare un'immagine: la struttura, non la copia */
export async function studia(R: Riferimento, cosa: string): Promise<Studiato | null> {
  const cv = await carica(R.miniatura); if (!cv) return null
  // guardare: il soggetto e le sue parti (anche su un quadro o una foto); se è una scena e non una cosa, non serve
  const V = vedi(cv, cv.width, cv.height)
  const contorno = V?.soggetto ?? contornoDaImmagine(cv, 0.5, 200); if (contorno.length < 20) return null
  const xs = contorno.map(p => p[0]), ys = contorno.map(p => p[1])
  // il giudizio su un riferimento: non è un riquadro (un'icona chiusa in una cornice), non è un puntino, non è un filo
  const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys), area = Math.abs(contorno.reduce((a, q, i) => { const n = contorno[(i + 1) % contorno.length]; return a + q[0] * n[1] - n[0] * q[1] }, 0) / 2)
  const cx = xs.reduce((a, b) => a + b, 0) / xs.length, cy = ys.reduce((a, b) => a + b, 0) / ys.length, rag = contorno.map(p => Math.hypot(p[0] - cx, p[1] - cy)), rm = rag.reduce((a, b) => a + b, 0) / rag.length
  if (Math.sqrt(rag.reduce((a, b) => a + (b - rm) ** 2, 0) / rag.length) / rm < 0.04) return null // un cerchio perfetto: un bollo, non la cosa
  if (w * h < 0.04 || area < 0.03 || area / (w * h) > 0.86 || Math.max(w / h, h / w) > 4) return null
  return { id: R.id, miniatura: R.miniatura, cosa, contorno, parti: V?.parti, linee: V?.linee.length ? V.linee : lineeInterne(cv), colori: colori(cv), aspetto: (Math.max(...xs) - Math.min(...xs)) / Math.max(0.01, Math.max(...ys) - Math.min(...ys)), titolo: R.titolo, autore: R.autore, licenza: R.licenza, fonte: R.fonte }
}
/** cercare e studiare quando serve: se di una cosa si sa già abbastanza non si cerca di nuovo */
export async function guarda(cosa: string, q: string, quanti = 3): Promise<Studiato[]> {
  const gia = studiatiDi(cosa); if (gia.length >= quanti) return gia
  const nuovi: Studiato[] = []
  for (const R of (await cercaRiferimenti(`${q} drawing`, quanti + 5).then(x => x.length ? x : cercaRiferimenti(q, quanti + 5))).filter(R => !gia.some(s => s.id === R.id))) { if (gia.length + nuovi.length >= quanti) break; const s = await studia(R, cosa); if (s) nuovi.push(s) }
  NOTI.set(cosa, [...gia, ...nuovi]); return NOTI.get(cosa)!
}

/** l'immagine mentale da quello che si è studiato: una base scelta, i suoi cerchi cambiati dalla creatività, le linee scelte */
export function immagineDaStudi(St: Studiato[], N: number, r: () => number, creativita = 0.4): { T: Termine[]; chiuso: boolean }[] {
  if (!St.length) return []
  const g = () => Math.sqrt(-2 * Math.log(Math.max(1e-9, r()))) * Math.cos(2 * Math.PI * r())
  // se le cose viste hanno parti, l'immagine mentale è la loro struttura assemblata (le parti che tornano, al loro posto)
  const conParti = St.filter(x => (x.parti?.length ?? 0) > 1)
  if (conParti.length >= 2) { const P = struttura(conParti.map(x => ({ soggetto: x.contorno, parti: x.parti!, linee: x.linee }) as unknown as Visto))
    if (P.length > 1) return P.map(p => ({ chiuso: true, T: fourier(ricampiona(p.pts, 200), Math.max(4, Math.round(N * (0.4 + p.peso * 0.6)))) })) }
  const base = St[Math.floor(r() * St.length)]
  const cambia = (T: Termine[]) => T.map(t => t.k === 0 ? t : (() => { const rr = t.r * Math.max(0.3, 1 + g() * 0.18 * creativita * Math.min(2, Math.abs(t.k) / 3)), f = t.fase + g() * 0.25 * creativita; return { ...t, r: rr, fase: f, re: rr * Math.cos(f), im: rr * Math.sin(f) } })())
  const out = [{ chiuso: true, T: cambia(fourier(ricampiona(base.contorno, 256), N)) }]
  // le linee interne: non tutte, con meno cerchi; a volte quelle di un altro riferimento (si mescola quello che si è visto)
  const altre = St.filter(s => s !== base && Math.abs(s.aspetto - base.aspetto) < 0.35)
  const linee = [...base.linee, ...(altre.length && r() < creativita ? altre[0].linee.slice(0, 3) : [])].filter(() => r() < 0.55 + 0.4 * (1 - creativita))
  for (const l of linee) out.push({ chiuso: true, T: cambia(fourier(ricampiona(l, 128), Math.max(3, Math.round(N * 0.4)))) })
  return out
}

// ── imparare a disegnare una cosa: il quaderno ──
// La mano all'inizio trema: pochi cerchi, raggi e fasi che sbandano, nessun dettaglio interno. Ogni prova si confronta con
// quello che si è studiato (quanto la forma disegnata sta vicina a quella vista); con la pratica l'abilità cresce, la mano
// si ferma, i cerchi diventano di più e arrivano le linee interne. Quando la mano è sicura, chi ha uno stile se ne allontana
// apposta: esagera le forme grandi (la deformazione voluta), che è un'altra cosa dal tremolio.
export type Quaderno = { cosa: string; prove: number; abilita: number; modello?: string; tentativi: { g: number; img?: string; fedelta: number; cerchi: number }[] }
export function provaADisegnare(Q: Quaderno, St: Studiato[], r: () => number, o: { ambizione: number; curiosita: number; stile: number; g: number }): { parti: { T: Termine[]; chiuso: boolean }[]; fedelta: number; cerchi: number } | null {
  if (!St.length) return null
  const g = () => Math.sqrt(-2 * Math.log(Math.max(1e-9, r()))) * Math.cos(2 * Math.PI * r())
  // si esercita su un modello: lo tiene, e lo cambia solo ogni tanto (la curiosità) o quando non migliora più
  const fermo = Q.tentativi.length >= 4 && Q.tentativi.slice(-4).every((t, i, a) => i === 0 || t.fedelta <= a[0].fedelta + 0.02)
  if (!Q.modello || !St.some(x => x.id === Q.modello) || r() < o.curiosita * 0.08 || (fermo && r() < 0.5)) Q.modello = St[Math.floor(r() * St.length)].id
  const ab = Q.abilita, base = St.find(x => x.id === Q.modello)!, trema = 1 - ab
  const N = Math.max(3, Math.round(3 + ab * 60 * (0.5 + o.ambizione)))
  const vero = fourier(ricampiona(base.contorno, 256), N)
  // lo stile: solo quando la mano è sicura, e solo sulle forme grandi (k piccoli)
  const stile = ab > 0.55 ? o.stile * (ab - 0.55) * 2 : 0
  const mano = (T: Termine[]) => T.map(t => { if (t.k === 0) return t
    const rr = t.r * Math.max(0.2, 1 + g() * 0.6 * trema * (Math.abs(t.k) === 1 ? 0.25 : 1) + (Math.abs(t.k) === 2 ? stile * 0.5 : 0)), f = t.fase + g() * 1.1 * trema * Math.min(1.5, Math.abs(t.k) / 2)
    return { ...t, r: rr, fase: f, re: rr * Math.cos(f), im: rr * Math.sin(f) } })
  const fatto = mano(vero), parti = [{ chiuso: true, T: fatto }]
  if (ab > 0.4) for (const l of base.linee.filter(() => r() < ab)) parti.push({ chiuso: true, T: mano(fourier(ricampiona(l, 128), Math.max(3, Math.round(N * 0.4)))) })
  // la fedeltà: quanto il tracciato sta vicino a quello visto (stesso parametro, perché viene dagli stessi cerchi)
  const a = tracciato(fatto), b = tracciato(fourier(ricampiona(base.contorno, 256), 80))
  const xs = b.map(p => p[0]), ys = b.map(p => p[1]), dim = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) || 1
  const d = a.reduce((s, p, i) => s + Math.hypot(p[0] - b[i][0], p[1] - b[i][1]), 0) / a.length / dim
  const fedelta = +Math.max(0, 1 - d * 3.5).toFixed(3)
  // imparare: si impara più in fretta da curiosi, e di più quando la prova è andata meglio della precedente
  const prima = Q.tentativi[Q.tentativi.length - 1]?.fedelta ?? 0
  Q.abilita = Math.min(1, ab + (0.05 + 0.06 * o.curiosita) * (1 - ab) * (fedelta >= prima ? 1.4 : 0.7)); Q.prove++
  Q.tentativi.push({ g: o.g, fedelta, cerchi: 2 * N + 1 }); Q.tentativi = Q.tentativi.slice(-8)
  return { parti, fedelta, cerchi: 2 * N + 1 }
}
const tracciato = (T: Termine[]) => Array.from({ length: 200 }, (_, i) => { let x = 0, y = 0; for (const c of T) { const a = c.fase + 2 * Math.PI * c.k * (i / 200); x += c.r * Math.cos(a); y += c.r * Math.sin(a) } return [x, y] as Pt })
