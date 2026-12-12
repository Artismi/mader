// Le cose nascono animate. Chi fa la tavola dà a ogni pezzo il suo modo di muoversi, secondo che cosa è e secondo la sua
// mano: la figura respira o ondeggia, i pezzi piccoli derivano, le forme a ruota girano, la pelle (grana, shader, retino)
// scivola piano, le parole stanno ferme o pulsano appena. Tenere ferma una cosa è una scelta, e si dice perché; ma una tavola
// tutta ferma non esiste più: se ha scelto di fermare tutto, almeno la cosa che conta respira.
// Il temperamento e la forza fanno i moti ampi e veloci, il vuoto e l'ordine li fanno lenti e piccoli.
import { ANELLO, type Layer, type Moto, type Sheet } from './sheet'

const TXT = (l: Layer) => !!l.meta?.text || /testo|tipografia|etichette|firma|piastra/.test(l.kind)
const RUOTA = /caleido|cosmo|ornato|epicicli|cristallo|atomi|universo|mandala|rosone/
const PELLE = /grana|shader|retino|duotono|sfasa|pattern|materia|luce|dither|campo|codice|acqua|flusso/
const PERIODI = [2, 4, 8, 16].filter(p => ANELLO % p === 0)

export function assegnaMoti(s: Sheet, gusto: Record<string, number>, r: () => number, o: { tutti?: boolean } = {}): Sheet {
  const g = (k: string) => gusto[k] ?? 0.5
  const vivo = 0.35 + 0.4 * g('temperamento') + 0.25 * g('forza') - 0.2 * g('ordine') // quanto si muove la sua mano
  const lento = (x: number) => PERIODI[Math.min(PERIODI.length - 1, Math.max(0, Math.round((1 - x) * (PERIODI.length - 1) + (r() - 0.5))))]
  const piena = (l: Layer) => l.scale >= 0.98 * Math.max(s.W, s.H) / Math.min(s.W, s.H) - 0.02
  const layers = s.layers.map((l, i): Layer => {
    if (l.moto && !o.tutti) return l
    const k = l.kind, a = Math.max(0.15, vivo), fase = (i * 2.399) % (2 * Math.PI)
    let m: Moto
    if (k === 'fondo') m = { tipo: 'fermo', amp: 0, periodo: ANELLO, fase, perche: 'il fondo regge tutto' }
    else if (TXT(l)) m = r() < 0.25 + 0.3 * g('temperamento') ? { tipo: 'pulsa', amp: 0.08 * a, periodo: lento(a), fase, perche: 'la parola respira appena' } : { tipo: 'fermo', amp: 0, periodo: ANELLO, fase, perche: 'la parola si deve leggere' }
    else if (piena(l) && PELLE.test(k)) m = r() < 0.15 + 0.3 * g('ordine') ? { tipo: 'fermo', amp: 0, periodo: ANELLO, fase, perche: 'la pelle ferma fa da carta' } : { tipo: 'scorre', amp: 0.006 + 0.014 * a, periodo: lento(a * 0.6), fase, perche: 'la materia scivola sotto le cose' }
    else if (piena(l)) m = { tipo: 'respiro', amp: 0.004 + 0.01 * a, periodo: 16, fase, perche: 'il campo respira lento' }
    else if (RUOTA.test(k) && r() < 0.6) m = { tipo: 'gira', amp: r() < 0.5 ? 1 : -1, periodo: 16, fase, perche: 'è una ruota: gira' }
    else {
      // la figura: più grande, più calma; il tipo dal gusto (curve → ondeggia, diagonali → deriva, densità → respiro)
      const grande = l.scale > 0.45, w: [Moto['tipo'], number][] = [['respiro', 0.4 + g('densita') + (grande ? 0.5 : 0)], ['ondeggia', 0.3 + g('curve') + g('diagonali') * 0.5], ['deriva', 0.3 + g('diagonali') + (grande ? -0.3 : 0.4)], ['pulsa', 0.15 + g('contrasto') * 0.5], ['fermo', 0.1 + g('ordine') * 0.5 + g('vuoto') * 0.3]]
      let x = r() * w.reduce((t, z) => t + Math.max(0, z[1]), 0), tipo: Moto['tipo'] = 'respiro'; for (const [t, v] of w) if ((x -= Math.max(0, v)) <= 0) { tipo = t; break }
      const sc = grande ? 0.5 : 1
      m = tipo === 'respiro' ? { tipo, amp: (0.01 + 0.04 * a) * sc, periodo: lento(a), fase, perche: 'respira' }
        : tipo === 'ondeggia' ? { tipo, amp: (0.02 + 0.08 * a) * sc, periodo: lento(a), fase, perche: 'ondeggia sul suo centro' }
        : tipo === 'deriva' ? { tipo, amp: (0.006 + 0.02 * a) * sc, periodo: lento(a * 0.7), fase, perche: 'deriva piano' }
        : tipo === 'pulsa' ? { tipo, amp: 0.15 + 0.3 * a, periodo: lento(a), fase, perche: 'pulsa' }
        : { tipo: 'fermo', amp: 0, periodo: ANELLO, fase, perche: 'la tengo ferma: tutto il resto le si muove intorno' }
    }
    return { ...l, moto: m }
  })
  // nessuna tavola tutta ferma: se tutto è fermo, la cosa che conta respira
  if (!layers.some(l => l.moto && l.moto.tipo !== 'fermo')) { let b = -1, ba = 0; layers.forEach((l, i) => { if (!TXT(l) && l.kind !== 'fondo' && l.scale > ba) { ba = l.scale; b = i } })
    if (b >= 0) layers[b] = { ...layers[b], moto: { tipo: 'respiro', amp: 0.015, periodo: 8, fase: 0, perche: 'tutto fermo, ma lei respira' } } }
  return { ...s, layers }
}

/** come si muove la tavola, in parole (per il registro dei gesti) */
export function dettoMoti(s: Sheet): string {
  const c: Record<string, number> = {}; for (const l of s.layers) if (l.moto) c[l.moto.tipo] = (c[l.moto.tipo] ?? 0) + 1
  return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${n} ${t}`).join(', ')
}

/** i moti con un caso che dipende solo dal foglio (la stessa tavola si muove sempre allo stesso modo) */
export function conMoti(s: Sheet, gusto: Record<string, number> = {}): Sheet {
  let z = (s.layers.length * 7919 + s.layers.reduce((a, l) => a + l.kind.length * 31 + Math.round(l.x * 997), 13)) % 2147483646 + 1
  return assegnaMoti(s, gusto, () => ((z = (z * 16807) % 2147483647) / 2147483647))
}
