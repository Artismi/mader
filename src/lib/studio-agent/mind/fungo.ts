/**
 * Il corpo a fungo (mushroom body) di un abitante: la memoria che dà valore alle cose, presa dal cervello del moscerino
 * (FlyWire, Dorkenwald e altri 2024: ~2000 cellule di Kenyon per lato, ognuna con ~6–7 ingressi dai neuroni di
 * proiezione; una sola cellula inibitoria grande, APL, tiene attive circa il 5%; i neuroni di uscita MBON in
 * compartimenti, ognuno con i suoi neuroni a dopamina DAN). Regole, non dati: il cablaggio si genera dal seme con quelle
 * statistiche (l'ingresso alle cellule di Kenyon è quasi casuale anche nel moscerino vero).
 *
 * Ingressi (neuroni di proiezione):
 *  · 64 visivi dall'occhio composto (eyes/occhio-composto.ts);
 *  · 128 «glomeruli» di senso: ogni tratto simbolico (il genere, una parte, un colore della descrizione di una parola;
 *    una pulsione; un luogo) eccita 3 glomeruli scelti da una funzione di hash, come un odore eccita pochi glomeruli.
 * Uscita: per ogni pulsione (le stesse di cervello.ts) due compartimenti, «avvicina» ed «evita». I pesi KC→MBON partono
 * a 1; la dopamina li DEPRIME sulle cellule che erano attive (traccia di eleggibilità): il premio di una pulsione
 * indebolisce «evita», la punizione indebolisce «avvicina». La valenza è avvicina − evita.
 * Riconoscere: ogni nome visto (il titolo di un'immagine, la parola detta) lascia la sua impronta sulle cellule di Kenyon;
 * una cosa nuova si riconosce da quanto la sua impronta si sovrappone. Cose simili condividono cellule: l'atteggiamento
 * verso una passa all'altra senza regole scritte.
 * Ogni cellula accesa costa energia (impulsi), come nel cervello vero.
 * Puro: niente DOM, niente rete. Serializzabile (solo array e oggetti semplici).
 */
import { PULSIONI, type Pulsione } from './cervello'

export const N_VIS = 64, N_SEM = 128, N_PN = N_VIS + N_SEM
export interface Fungo {
  seme: number; nKC: number; k: number
  /** per ogni cellula di Kenyon i k neuroni di proiezione che ascolta */
  ingressi: Int32Array
  /** pesi KC→MBON: [cellula][pulsione][0 avvicina, 1 evita] */
  pesi: Float32Array
  /** traccia di eleggibilità delle cellule (quanto di recente erano accese) */
  traccia: Float32Array
  /** impronte dei nomi: nome → (cellula → quante volte) e quante volte è stato visto */
  impronte: Record<string, { c: Record<number, number>; n: number }>
  impulsi: number
}

function rng(seed: number) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 } }
function hash(s: string, k: number) { let h = 2166136261 ^ k; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
const NP = PULSIONI.length

/** un corpo a fungo nuovo: il cablaggio dal seme, coi numeri del moscerino */
export function nuovoFungo(seme: number, nKC = 2000, k = 7): Fungo {
  const r = rng(seme), ingressi = new Int32Array(nKC * k)
  for (let i = 0; i < nKC; i++) {
    // metà delle cellule ascolta soprattutto la vista, metà soprattutto il senso (nel moscerino ci sono cellule
    // del calice visivo accanto a quelle olfattive), tutte con qualche ingresso dell'altro tipo
    const vis = i % 2 === 0
    for (let j = 0; j < k; j++) { const dallaVista = vis ? r() < 0.8 : r() < 0.2; ingressi[i * k + j] = dallaVista ? Math.floor(r() * N_VIS) : N_VIS + Math.floor(r() * N_SEM) }
  }
  return { seme, nKC, k, ingressi, pesi: new Float32Array(nKC * NP * 2).fill(1), traccia: new Float32Array(nKC), impronte: {}, impulsi: 0 }
}

/** i tratti simbolici diventano attività dei glomeruli: ogni tratto ne eccita 3 */
export function glomeruli(tratti: Record<string, number> | string[]): Float32Array {
  const g = new Float32Array(N_SEM)
  const xs = Array.isArray(tratti) ? tratti.map(t => [t, 1] as [string, number]) : Object.entries(tratti)
  for (const [t, v] of xs) for (let q = 0; q < 3; q++) g[hash(t, q) % N_SEM] += v
  // normalizzazione divisiva (i neuroni locali del lobo antennale): conta il disegno, non quanta roba
  let m = 0; for (const v of g) m = Math.max(m, v)
  if (m > 0) for (let i = 0; i < N_SEM; i++) g[i] = g[i] / (m + 0.5)
  return g
}

/** l'attività dei neuroni di proiezione: vista (64) + senso (128); uno dei due può mancare */
export function proiezione(vista?: Float32Array | null, senso?: Float32Array | null): Float32Array {
  const pn = new Float32Array(N_PN)
  if (vista) { let m = 0; for (const v of vista) m += v; m /= vista.length || 1; for (let i = 0; i < N_VIS; i++) pn[i] = Math.max(0, (vista[i] ?? 0) - m * 0.8) * 2 }
  if (senso) pn.set(senso.subarray(0, N_SEM), N_VIS)
  return pn
}

/** le cellule di Kenyon accese: somma degli ingressi, poi APL lascia passare solo le più forti (circa il 5%) */
export function kenyon(F: Fungo, pn: Float32Array, frazione = 0.05): Int32Array {
  const a = new Float32Array(F.nKC)
  for (let i = 0; i < F.nKC; i++) { let s = 0; for (let j = 0; j < F.k; j++) s += pn[F.ingressi[i * F.k + j]]; a[i] = s }
  // le cellule della vista e quelle del senso sono due sottoclassi (nel moscerino: γd visive accanto alle olfattive);
  // APL le tiene sparse ciascuna per conto suo, così una parola sola accende le stesse cellule del senso che accende vedendo
  const quante = Math.max(1, Math.round(F.nKC * frazione / 2)), on: number[] = []
  for (const gruppo of [0, 1]) for (const i of migliori(a, gruppo, quante)) if (a[i] > 0) on.push(i)
  F.impulsi += on.length + F.nKC * 0.01 // le accese, più il fondo
  return Int32Array.from(on)
}

/** i `k` indici più alti tra quelli di un gruppo (pari o dispari), con una coda di priorità (min-heap): senza ordinare tutto */
function migliori(a: Float32Array, gruppo: number, k: number): number[] {
  const h: number[] = []
  const su = (i: number) => { while (i > 0) { const p = (i - 1) >> 1; if (a[h[p]] <= a[h[i]]) break; [h[p], h[i]] = [h[i], h[p]]; i = p } }
  const giu = (i: number) => { for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < h.length && a[h[l]] < a[h[m]]) m = l; if (r < h.length && a[h[r]] < a[h[m]]) m = r; if (m === i) break; [h[m], h[i]] = [h[i], h[m]]; i = m } }
  for (let i = gruppo; i < a.length; i += 2) { if (h.length < k) { h.push(i); su(h.length - 1) } else if (a[i] > a[h[0]]) { h[0] = i; giu(0) } }
  return h
}

/** sentire una cosa: quali cellule si accendono, che valore ha per ogni pulsione e in tutto; lascia la traccia */
export function senti(F: Fungo, pn: Float32Array): { kc: Int32Array; valenza: Record<Pulsione, number>; totale: number } {
  const kc = kenyon(F, pn)
  for (let i = 0; i < F.nKC; i++) F.traccia[i] *= 0.5
  for (const i of kc) F.traccia[i] = 1
  const valenza = {} as Record<Pulsione, number>; let totale = 0
  PULSIONI.forEach((p, q) => {
    let av = 0, ev = 0
    for (const i of kc) { av += F.pesi[(i * NP + q) * 2]; ev += F.pesi[(i * NP + q) * 2 + 1] }
    const v = kc.length ? (av - ev) / kc.length : 0
    valenza[p] = v; totale += v
  })
  return { kc, valenza, totale }
}

/**
 * La dopamina: per ogni pulsione, premio (> 0, il bisogno è calato) o punizione (< 0, è salito o ha fatto male).
 * Deprime i pesi delle cellule con traccia: il premio toglie forza a «evita», la punizione ad «avvicina».
 */
export function dopamina(F: Fungo, segnale: Partial<Record<Pulsione, number>>, velocita = 0.3) {
  PULSIONI.forEach((p, q) => {
    const d = segnale[p]; if (!d) return
    const lato = d > 0 ? 1 : 0, forza = Math.min(1, Math.abs(d)) * velocita
    for (let i = 0; i < F.nKC; i++) {
      const t = F.traccia[i]; if (t < 0.05) continue
      const w = (i * NP + q) * 2 + lato
      F.pesi[w] = Math.max(0, F.pesi[w] - forza * t)
      // e un lento ritorno dell'altro lato (l'estinzione: il moscerino disimpara)
      const o = (i * NP + q) * 2 + 1 - lato; F.pesi[o] = Math.min(1, F.pesi[o] + forza * t * 0.2)
    }
  })
}

/** un nome lascia la sua impronta sulle cellule accese (l'immagine col suo titolo, la parola detta mentre si guarda) */
export function ricorda(F: Fungo, nome: string, kc: Int32Array) {
  const m = F.impronte[nome] ?? (F.impronte[nome] = { c: {}, n: 0 })
  m.n++; for (const i of kc) m.c[i] = (m.c[i] ?? 0) + 1
}
/** che cos'è: i nomi la cui impronta si sovrappone di più alle cellule accese ora */
export function riconosci(F: Fungo, kc: Int32Array, quanti = 3): { nome: string; somiglianza: number }[] {
  const out: { nome: string; somiglianza: number }[] = []
  for (const [nome, m] of Object.entries(F.impronte)) {
    let s = 0; for (const i of kc) s += (m.c[i] ?? 0) / m.n
    out.push({ nome, somiglianza: kc.length ? s / kc.length : 0 })
  }
  return out.sort((a, b) => b.somiglianza - a.somiglianza).slice(0, quanti)
}

/** quanto si sovrappongono due insiemi di cellule (0–1): la generalizzazione tra cose simili */
export function sovrapposizione(a: Int32Array, b: Int32Array): number {
  const s = new Set(a); let c = 0; for (const i of b) if (s.has(i)) c++
  return a.length && b.length ? c / Math.min(a.length, b.length) : 0
}

/** per salvarlo: array semplici */
export function salvaFungo(F: Fungo) { return { ...F, ingressi: Array.from(F.ingressi), pesi: Array.from(F.pesi, x => Math.round(x * 1000) / 1000), traccia: [] } }
export function caricaFungo(o: ReturnType<typeof salvaFungo>): Fungo { return { ...o, ingressi: Int32Array.from(o.ingressi), pesi: Float32Array.from(o.pesi), traccia: new Float32Array(o.nKC) } }

// ── da tenere nello stato della città: il cablaggio si rifà dal seme, si salva solo quello che l'esperienza ha cambiato ──
/** [indice del peso, valore] per i pesi non più a 1; per ogni nome: cellule, conteggi, volte */
/**
 * Forma compatta (v2): per ogni cellula e pulsione conta solo avvicina − evita (è quello che fa il valore): un byte con
 * segno (×100), in base64; i nomi con le loro cellule più usate. La forma vecchia (w: coppie indice/peso) si legge ancora.
 */
export type FungoCompatto = { s: number; d?: string; q?: string; z?: string; w?: [number, number][]; im: Record<string, [number[], number[], number]> }
const b64 = (u: Uint8Array) => { let t = ''; for (let i = 0; i < u.length; i += 0x8000) t += String.fromCharCode(...u.subarray(i, i + 0x8000)); return typeof btoa === 'function' ? btoa(t) : Buffer.from(t, 'binary').toString('base64') }
const deb64 = (x: string) => { const t = typeof atob === 'function' ? atob(x) : Buffer.from(x, 'base64').toString('binary'); const u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u }
export function compatta(F: Fungo, maxNomi = 30, maxCellule = 40): FungoCompatto {
  const n = F.nKC * NP, d = new Int8Array(n); let cambiati = 0
  // sotto 0,03 la differenza non sposta il valore: si tiene zero (il riposo la porterebbe lì comunque)
  for (let i = 0; i < n; i++) { const v = Math.round((F.pesi[2 * i] - F.pesi[2 * i + 1]) * 100); d[i] = Math.abs(v) < 3 ? 0 : Math.max(-100, Math.min(100, v)); if (d[i]) cambiati++ }
  const im: FungoCompatto['im'] = {}
  for (const [nome, m] of Object.entries(F.impronte).sort((a, b) => b[1].n - a[1].n).slice(0, maxNomi)) {
    const top = Object.entries(m.c).sort((a, b) => b[1] - a[1]).slice(0, maxCellule)
    im[nome] = [top.map(x => +x[0]), top.map(x => Math.round(x[1] * 10) / 10), m.n]
  }
  if (!cambiati) return { s: F.seme, im }
  // pochi cambiati: forma sparsa (salto dall'indice prima, valore), in base36; tanti: tutto l'array in base64
  if (cambiati < n / 8) { const t: string[] = []; let prima = 0; for (let i = 0; i < n; i++) if (d[i]) { t.push((i - prima).toString(36) + ':' + d[i].toString(36)); prima = i } return { s: F.seme, z: t.join(','), im } }
  // tanti: 4 bit per valore (−7…7, passo 1/7), due valori per byte, con un arrotondamento a rumore fisso (dither) così che
  // il riposo notturno, che sposta di poco, non resti bloccato sui gradini
  const q = new Uint8Array(Math.ceil(n / 2))
  for (let i = 0; i < n; i++) { const dith = ((Math.imul(i + 1, 2654435761) >>> 0) / 4294967296) - 0.5, v = Math.max(-7, Math.min(7, Math.round(d[i] / 100 * 7 + dith))) + 8; q[i >> 1] |= (i & 1 ? v << 4 : v) }
  return { s: F.seme, q: b64(q), im }
}
export function scompatta(c: FungoCompatto): Fungo {
  const F = nuovoFungo(c.s)
  if (c.d) { const d = new Int8Array(deb64(c.d).buffer); for (let i = 0; i < d.length && 2 * i + 1 < F.pesi.length; i++) { const x = d[i] / 100; if (x > 0) F.pesi[2 * i + 1] = 1 - x; else if (x < 0) F.pesi[2 * i] = 1 + x } }
  else if (c.q) { const q = deb64(c.q); for (let i = 0; i < F.nKC * NP; i++) { const v = ((i & 1 ? q[i >> 1] >> 4 : q[i >> 1]) & 15) - 8, x = v / 7; if (x > 0) F.pesi[2 * i + 1] = 1 - x; else if (x < 0) F.pesi[2 * i] = 1 + x } }
  else if (c.z) { let i = 0; for (const t of c.z.split(',')) { const [a, b] = t.split(':'); i += parseInt(a, 36); const x = parseInt(b, 36) / 100; if (x > 0) F.pesi[2 * i + 1] = 1 - x; else if (x < 0) F.pesi[2 * i] = 1 + x } }
  else for (const [i, v] of c.w ?? []) F.pesi[i] = v
  for (const [nome, [kc, n, volte]] of Object.entries(c.im)) { const m: Record<number, number> = {}; kc.forEach((k, j) => { m[k] = n[j] }); F.impronte[nome] = { c: m, n: volte } }
  return F
}
const vivi = new Map<string, { F: Fungo; c: FungoCompatto }>()
/** il corpo a fungo di un abitante, vivo in memoria finché il suo stato compatto è lo stesso oggetto */
export function fungoDi(id: string, store: { fungo?: FungoCompatto }): Fungo {
  const h = vivi.get(id)
  if (h && store.fungo === h.c) return h.F
  let s = 2166136261; for (let i = 0; i < id.length; i++) { s ^= id.charCodeAt(i); s = Math.imul(s, 16777619) }
  const F = store.fungo ? scompatta(store.fungo) : nuovoFungo(s >>> 0)
  const c = store.fungo ?? (store.fungo = compatta(F)); vivi.set(id, { F, c })
  return F
}
/** dopo l'esperienza: rimette nello stato la forma compatta */
export function riponi(id: string, store: { fungo?: FungoCompatto }, F: Fungo) { store.fungo = compatta(F); vivi.set(id, { F, c: store.fungo }) }

/**
 * Il riposo (di notte): i pesi KC→MBON tornano piano verso 1. Nel corpo a fungo vero la memoria breve si spegne e
 * le sinapsi si rimettono (omeostasi); senza questo, dopo molte esperienze i pesi arrivano a zero e il fungo non impara più
 * niente (visto nella prova di individuo.ts). Le impronte dei nomi restano: sono memoria, non valore.
 */
export function riposa(F: Fungo, quanto = 0.03) { for (let i = 0; i < F.pesi.length; i++) F.pesi[i] += (1 - F.pesi[i]) * quanto }
