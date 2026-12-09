// ── capire: sapere cos'è una cosa, e cosa può fare ──
// Ogni nome ha un tipo dal lessico (persona, gruppo, oggetto fatto, comunicazione, pensiero, evento, luogo…; più di uno se
// la parola ha più significati: «chiesa» è un edificio e una comunità). Dalle tesi che uno ha letto si impara CHI FA COSA:
// chi proibisce, chi arresta, chi dipinge, chi diventa cosa. Una frase nuova (una conclusione, una regola) «torna» se il
// suo soggetto è del tipo di quelli che fanno quella cosa nelle letture; se no, non torna: chi la pensa se ne accorge e
// la chiede invece di dirla, e chi ne sa di più spiega perché (a volte perché una parola lì vuol dire un'altra cosa).
// Più uno ha letto, meglio capisce. Puro.
import { categorieNome, tipoDi } from '../reader/concepts'
import type { Tesi } from './ragiona'

const testa = (x?: string | null) => (x ?? '').replace(/[=*]/g, '').trim().replace(/^(il|lo|la|i|gli|le|l'|un|una|uno)\s?/i, '').split(/[\s']/)[0]
/** i tipi di un soggetto o un oggetto come appare in una tesi */
export function tipi(x: string | null | undefined): string[] {
  const t = (x ?? '').replace(/[=*]/g, '').trim(); if (!t) return []
  if (/^(chi|chiunque|ognuno|nessuno|qualcuno|pochi|molti|centinaia|altri|tutti|migliaia|milioni)\b/.test(t)) return ['persona', 'gruppo']
  if (/^(niente|nulla|tutto|qualcosa|ogni cosa|ciò)\b/.test(t)) return ['*']
  if (/^(la mia|il mio)\b/.test(t)) return categorieNome(testa(t.replace(/^(la mia|il mio)\s/, ''))).concat('oggetto fatto')
  if (/^(i|gli|le)\s+[A-ZÀ-Ý]/.test(t)) return ['gruppo', 'persona']
  if (/^[A-ZÀ-ÝČŠŽ]/.test(t)) { const c = categorieNome(t.toLowerCase().split(' ')[0]); return c.length ? c.concat('gruppo') : ['persona', 'gruppo', 'luogo'] }
  const c = categorieNome(testa(t).toLowerCase()); return c.length ? c : []
}
const verbo = (v: string) => v.replace(/^-/, '').split(' ').filter(x => !['potere', 'dovere', 'volere', 'sapere'].includes(x))[0]

/** quello che uno ha capito su chi fa cosa: per ogni verbo, i tipi dei soggetti visti nelle letture */
export type Capito = Record<string, Record<string, number>>
export function capisce(T: Tesi[]): Capito {
  const C: Capito = {}
  for (const t of T) { const ts = tipi(t.s); if (!ts.length || ts.includes('*')) continue; const v = (C[verbo(t.v)] ??= {}); for (const k of ts) v[k] = (v[k] ?? 0) + 1 / ts.length }
  return C
}
export type Giudizio = { torna: boolean | null; perche?: 'tipo' | 'doppio'; parola?: string; tipo?: string }
/** una tesi nuova torna? null se non si sa (il verbo non l'ha mai visto); se no, perché: il soggetto non è del tipo giusto,
 *  o la parola che lega le premesse ha due significati e nelle due premesse ne usa due diversi */
export function torna(C: Capito, t: Tesi & { dopo?: string }, ponte?: string): Giudizio {
  const visti = C[verbo(t.v)], ts = tipi(t.s)
  if (!visti || Object.values(visti).reduce((a, b) => a + b, 0) < 1 || !ts.length || ts.includes('*')) return { torna: null }
  if (ts.some(k => (visti[k] ?? 0) > 0)) return { torna: true }
  // doppio senso: la parola che lega ha più significati, e uno va bene con il soggetto mentre il verbo ne vuole un altro
  // (o compare una volta minuscola e una maiuscola: la chiesa e la Chiesa)
  const pc = ponte ? categorieNome(testa(ponte).toLowerCase()) : [], dopo = t.dopo ?? ''
  const doppio = pc.length > 1 && (pc.some(k => ts.includes(k)) || (/^[a-zàèéìòù]/.test(testa(ponte)) && /^[A-ZÀ-Ý]/.test(testa(dopo))))
  return doppio ? { torna: false, perche: 'doppio', parola: testa(ponte!).toLowerCase() } : { torna: false, perche: 'tipo', tipo: tipoDi(testa(t.s).toLowerCase()) ?? undefined }
}
