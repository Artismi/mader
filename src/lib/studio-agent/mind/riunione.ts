// La riunione: quando è ora di far uscire qualcosa, chi ha lavorato si mette intorno al tavolo. Ognuno porta l'opera sua
// che preferisce; poi ognuno guarda quelle degli altri e le giudica col suo gusto e con le sue passioni (un'opera vicina
// a quello che ama gli dice di più). Si scelgono le migliori (una per persona), e si cerca un filo: si parte dalla più
// votata e si passa ogni volta a quella che le è più legata (perché un tema è parte dell'altro, ne è un tipo, gli somiglia,
// o perché si toccano in una parola comune). Dove il filo si spezza, si dice che si cambia. Dal filo viene il discorso:
// un titolo, una frase per ogni passaggio. Dal discorso vengono il montaggio, le animazioni e la musica.
import { relationsOf, REL_LABEL } from '../reader/concepts'
import { quantoVale } from './individuo'
export type OperaIn = { id: string; chi: string; nome: string; tema: string; parte: string; via?: string; voto: number; img: string }
export type Persona = { chi: string; nome: string; gusto: Record<string, number>; interessi: Record<string, number> }
export type Passo = { opera: OperaIn; legame: string; frase: string; peso: number }
export type Discorso = { titolo: string; passi: Passo[]; verbale: string[] }

const vicini = (w: string) => new Set(relationsOf(w, 2).map(t => t.b))
function legame(a: string, b: string): { forza: number; dice: string } {
  for (const t of relationsOf(a, 2)) if (t.b === b) return { forza: 1, dice: `«${a}» ${REL_LABEL[t.rel]} «${b}»` }
  for (const t of relationsOf(b, 2)) if (t.b === a) return { forza: 1, dice: `«${b}» ${REL_LABEL[t.rel]} «${a}»` }
  const va = vicini(a), comuni = [...vicini(b)].filter(x => va.has(x))
  if (comuni.length) return { forza: 0.6, dice: `«${a}» e «${b}» si toccano in «${comuni[0]}»` }
  return { forza: 0, dice: `da «${a}» si salta a «${b}»` }
}

export function riunisci(opere: OperaIn[], persone: Persona[], r: () => number, o: { quante?: number } = {}): Discorso {
  const verbale: string[] = [], chi = (id: string) => persone.find(p => p.chi === id)
  // ognuno porta la sua preferita
  const portate = [...new Map(opere.slice().sort((a, b) => b.voto - a.voto).map(x => [x.chi, x])).values()]
  verbale.push(`Al tavolo ${portate.length}: ognuno porta l'opera sua che preferisce.`)
  // il voto di ognuno su quelle degli altri: il suo gusto (l'astratto piace a chi ama il vuoto e la complessità, il segno a mano
  // a chi ama il contrasto) e le sue passioni (un tema vicino a quello che ama)
  const punti = new Map<string, number>()
  for (const op of portate) { let s = op.voto * 0.5
    for (const p of persone) { if (p.chi === op.chi) continue; const g = p.gusto, ast = op.via === 'astratto' || op.via === 'figura'
      const occhio = ast ? (g.vuoto ?? 0.5) * 0.5 + (g.complessita ?? 0.5) * 0.5 : (g.contrasto ?? 0.5) * 0.6 + (g.densita ?? 0.5) * 0.4
      const vic = vicini(op.tema), cuore = Object.entries(p.interessi).reduce((t, [w, v]) => t + (w === op.tema || vic.has(w) ? v : 0), 0)
      // e il suo cervello: quanto il tema dell'opera vale per lui adesso (quello che ha visto, vissuto, imparato)
      s += occhio * 0.6 + Math.min(1, cuore) * 0.8 + Math.tanh(quantoVale(p.chi, op.tema)) * 0.6 + (r() - 0.5) * 0.3 }
    punti.set(op.id, s / Math.max(1, persone.length - 1)) }
  const scelte = portate.sort((a, b) => punti.get(b.id)! - punti.get(a.id)!).slice(0, o.quante ?? Math.min(6, Math.max(3, Math.round(portate.length * 0.6))))
  verbale.push(`Si votano a vicenda: restano ${scelte.map(x => `«${x.tema}» di ${x.nome}`).join(', ')}.`)
  // il filo: dalla più votata, ogni volta alla più legata
  const resto = scelte.slice(1), passi: Passo[] = [{ opera: scelte[0], legame: '', frase: '', peso: punti.get(scelte[0].id)! }]
  while (resto.length) { const cur = passi[passi.length - 1].opera; let bi = 0, bl = { forza: -1, dice: '' }
    resto.forEach((x, i) => { const l = legame(cur.tema, x.tema); if (l.forza + r() * 0.05 > bl.forza) { bl = l; bi = i } })
    const nx = resto.splice(bi, 1)[0]; passi.push({ opera: nx, legame: bl.dice, frase: '', peso: punti.get(nx.id)! }) }
  // le frasi: chi ha fatto cosa, e come si passa dall'una all'altra
  const titolo = (() => { const conta = new Map<string, number>(); for (const p of passi) for (const w of vicini(p.opera.tema)) conta.set(w, (conta.get(w) ?? 0) + 1); const best = [...conta].sort((a, b) => b[1] - a[1])[0]; return best && best[1] > 1 ? best[0] : passi[0].opera.tema })()
  for (const [i, p] of passi.entries()) { const o2 = p.opera, come = o2.via === 'amano' ? 'l\'ha disegnata a mano' : o2.via === 'misto' ? 'l\'ha disegnata a mano, con dentro il suo codice' : o2.via === 'astratto' ? 'l\'ha cercata in astratto' : o2.via === 'figura' ? 'le ha dato una forma col suo codice' : 'ci ha lavorato'
    // (prima: «Poi, di colpo, X porta «Y» (ci ha lavorato)», sempre uguale): ora il tema e chi l'ha fatto, e il legame se c'è
    p.frase = i === 0 ? `«${o2.tema}» — ${o2.nome}` : `${p.legame.startsWith('da ') ? '' : `${p.legame}: `}«${o2.tema}» — ${o2.nome}` }
  verbale.push(`Il filo: ${passi.map(p => p.opera.tema).join(' → ')}. Titolo: «${titolo}».`)
  void chi
  return { titolo, passi, verbale }
}
