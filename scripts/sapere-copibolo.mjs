// Il sapere di Copibolo per chi usa il software: dalla memoria dell'Artista Osservatore (archivio.json.gz del ramo
// `memoria` di artista-osservatore) tiene solo quello che serve a fare tavole, non la città:
//  • come vanno gli strumenti (effetto medio sull'immagine e resa, uso), il quaderno delle prove (le regolazioni che
//    hanno migliorato o peggiorato la tavola: le ultime per strumento) e le sue schede;
//  • l'occhio: il gusto (pesi sui tratti dell'immagine), i criteri del giudizio, le voci, il vocabolario visivo,
//    il picco di Wundt (quanta novità gli piace), le manopole tarate in palestra;
//  • le scelte di design che ha imparato (il bandito: caratteri, accenti, scala, colonne, sagome…) e l'ultimo brief;
//  • le tavole migliori (l'archivio degli stili: una per casella) e il repertorio, come catene di gesti da rifare.
//  • la collezione: gli indirizzi più belli del Cristallo e della camera dei pattern (i generatori di pattern).
// Uso: node scripts/sapere-copibolo.mjs <archivio.json.gz | archivio.json> [uscita]
// (l'archivio: git -C ../artista-osservatore show origin/memoria:archivio.json.gz > archivio.json.gz)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const radice = join(dirname(fileURLToPath(import.meta.url)), '..')
const [, , dove, uscita = join(radice, 'public/copibolo/sapere.json')] = process.argv
if (!dove) { console.error('uso: node scripts/sapere-copibolo.mjs <archivio.json.gz>'); process.exit(1) }
const grezzo = readFileSync(dove)
const { state: st } = JSON.parse((dove.endsWith('.gz') ? gunzipSync(grezzo) : grezzo).toString('utf8'))

/** numeri a 3 cifre: il sapere non perde niente di utile e pesa un terzo */
const tondo = v => typeof v === 'number' ? Math.round(v * 1000) / 1000 : Array.isArray(v) ? v.map(tondo) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, tondo(x)])) : v

const VOCI_PER_STRUMENTO = 120
const quaderno = {
  schede: st.quaderno?.schede ?? {},
  voci: Object.fromEntries(Object.entries(st.quaderno?.voci ?? {}).map(([t, vs]) => [t, vs.slice(-VOCI_PER_STRUMENTO).map(v => ({ x: v.x, w: v.w, vis: v.vis, cambio: v.cambio, delta: v.delta, tenuto: v.tenuto, ms: v.ms, quando: 0 }))])),
}
// il bandito: solo le scelte sue (le chiavi «persona|domanda» sono degli abitanti della città)
const bandito = Object.fromEntries(Object.entries(st.bandito ?? {}).filter(([k]) => !k.includes('|')))
const genoma = g => ({ id: g.id, tone: g.tone, interest: g.interest, quality: g.quality, cell: g.cell, gestures: g.gestures })
const sapere = {
  tipo: 'creative-os-sapere-copibolo', versione: 1, creato: new Date().toISOString(),
  nome: st.name || 'Copibolo', giorni: st.day,
  stato: {
    tools: st.tools, voices: st.voices, criteria: (st.criteria ?? []).map(c => ({ ...c, scores: (c.scores ?? []).slice(-20), outcomes: (c.outcomes ?? []).slice(-20) })),
    codebook: st.codebook, codebookCounts: st.codebookCounts, wundtPeak: st.wundtPeak, temperature: st.temperature, mood: st.mood,
    registers: st.registers, gusto: st.gusto, palestra: st.palestra ? { m: st.palestra.m, prove: {}, usi: {}, storia: [], turno: st.palestra.turno ?? 0 } : undefined, quaderno,
    shaders: (st.shaders ?? []).slice(-16),
  },
  bandito,
  brief: st.ultimoBrief,
  firma: st.scuola?.firma ? { face: st.scuola.firma.face, tone: st.scuola.firma.tone, margine: st.scuola.firma.margine, griglia: st.scuola.firma.griglia, regole: st.scuola.firma.regole } : undefined,
  migliori: Object.values(st.archivio ?? {}).filter(g => g.gestures?.length).sort((a, b) => (b.quality ?? 0) - (a.quality ?? 0)).map(genoma),
  repertorio: (st.repertorio ?? []).filter(g => g.gestures?.length).slice(0, 24).map(genoma),
  // la collezione dei mondi: gli indirizzi più belli del Cristallo e della camera dei pattern, col voto del suo occhio
  collezione: Object.fromEntries(['cristallo', 'camera'].map(k => [k, Object.values(st.collezione?.[k] ?? {})
    .sort((a, b) => b.voto - a.voto).slice(0, 80).map(x => ({ indirizzo: x.indirizzo, voto: Math.round(x.voto * 1000) / 1000, nicchia: x.nicchia }))])),
}
mkdirSync(dirname(uscita), { recursive: true })
const testo = JSON.stringify(tondo(sapere))
writeFileSync(uscita, testo)
console.log(`[copibolo] sapere di ${sapere.nome} (giorno ${sapere.giorni}): ${Object.keys(sapere.stato.tools ?? {}).length} strumenti, ${Object.values(quaderno.voci).reduce((a, v) => a + v.length, 0)} prove nel quaderno, ${sapere.migliori.length} tavole migliori, ${sapere.repertorio.length} del repertorio → ${uscita} (${(testo.length / 1024).toFixed(0)} KB)`)
