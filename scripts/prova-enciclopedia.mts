// Prova dell'enciclopedia: npx tsx scripts/prova-enciclopedia.mts
// Carica lessico ed enciclopedia dai file in public/lessico e stampa cosa sa di alcune parole.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { loadConcepts } from '../src/lib/studio-agent/reader/concepts'
import { loadEnciclopedia, numeroVoci, definizione, genere, parti, partiEreditate, attributi, luoghi, funzioni, rimandi, catenaGeneri, voce } from '../src/lib/studio-agent/reader/enciclopedia'

globalThis.fetch = (async (u: string) => new Response(readFileSync(join(process.cwd(), 'public', u)))) as typeof fetch
const ok = await loadConcepts() && await loadEnciclopedia()
if (!ok) { console.error('dati mancanti'); process.exit(1) }
console.log('voci:', numeroVoci())
let errori = 0
const atteso: Record<string, { genere: RegExp; parti?: RegExp }> = {
  cavallo: { genere: /mammifero/ }, cane: { genere: /mammifero/ }, uccello: { genere: /dinosauro|vertebrato|animale|classe/, parti: /becco|ala|piuma|piumaggio/ },
  rosa: { genere: /genere|pianta|arbusto|rosacea/ }, mano: { genere: /organo/, parti: /dito/ }, sedia: { genere: /mobile/, parti: /schienale|piano|gamba/ },
  vaso: { genere: /contenitore/ }, albero: { genere: /pianta/ },
}
for (const [w, att] of Object.entries(atteso)) {
  const g = genere(w), ps = partiEreditate(w)
  console.log(`\n== ${w} → ${voce(w)?.titolo}\n  def: ${definizione(w)}\n  genere: ${g?.tipo ? g.tipo + ' di ' : ''}${g?.lemma} ${g?.modificatori.join(' ')} (synset ${g?.synset})\n  catena: ${catenaGeneri(w).join(' → ')}`)
  console.log('  parti:', ps.slice(0, 10).map(p => `${p.quantita ?? (p.plurale ? 'più' : '')} ${p.parte}${p.attributi.length ? ' [' + p.attributi.join(' ') + ']' : ''}${p.da ? ' ⟵' + p.da : ''}`).join('; '))
  console.log('  attributi:', attributi(w).map(a => a.tipo === 'misura' ? `${a.valore}=${a.numero}${a.fino ? '–' + a.fino : ''}${a.unita}` : `${a.tipo}:${a.valore}${a.di ? '(' + a.di + ')' : ''}`).join(', '))
  console.log('  luoghi:', luoghi(w).join(' | '), '\n  funzioni:', funzioni(w).join(' | '))
  console.log('  rimandi:', rimandi(w).slice(0, 10).map(r => r.parola + '→' + r.voce).join(', '))
  if (!g || !att.genere.test((g.tipo ?? '') + ' ' + g.lemma)) { console.log('  ✗ genere inatteso'); errori++ }
  if (att.parti && !ps.some(p => att.parti!.test(p.parte))) { console.log('  ✗ parti attese mancanti'); errori++ }
}
const cv = parti('mano').find(p => p.parte === 'dito')
if (cv?.quantita !== 5) { console.log('✗ la mano dovrebbe avere 5 dita'); errori++ }
console.log(errori ? `\n${errori} errori` : '\ntutto bene')
process.exit(errori ? 1 : 0)
