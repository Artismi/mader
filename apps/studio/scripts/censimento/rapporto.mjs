// Unisce il censimento statico e quello dal vivo e scrive:
//   apps/studio/capacita.json   — tutto quello che lo Studio sa fare oggi: il contratto delle fasi successive
//   apps/studio/CENSIMENTO.md   — per l'utente: cosa non funziona, i doppioni, i nomi da rivedere, la tabella da segnare
// Uso: node scripts/censimento/rapporto.mjs censimento-statico.json censimento-vivo*.json censimento-libreria.jsonl
// (i difetti guardati a mano stanno in verificati.json, accanto a questo file)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const qui = path.dirname(fileURLToPath(import.meta.url))
const STUDIO = path.resolve(qui, '../..')
// il primo file è lo statico; gli altri sono uno o più giri dal vivo (anche fatti in parallelo)
const [fs1, ...vivi] = process.argv.slice(2)
const S = JSON.parse(fs.readFileSync(fs1, 'utf8'))
// un giro è un .json intero o un .jsonl scritto riga per riga (PARZIALE=…)
const giri = vivi.map(f => f.endsWith('.jsonl')
  ? { quando: fs.statSync(f).mtime.toISOString(), risultati: fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) }
  : JSON.parse(fs.readFileSync(f, 'utf8')))
const L = { quando: giri[0].quando, risultati: giri.flatMap(g => g.risultati) }
// la prima variante di un effetto è quella con cui l'effetto si aggiunge: sceglierla non cambia niente, ed è giusto
for (const r of L.risultati) if (r.controllo === 'variante' && r.esito === 'niente') {
  const [fam, eff] = (r.contesto ?? '').split(' › ')
  const def = S.voci.find(v => v.area === 'Effetti' && v.tipo === 'effetto' && v.nome === eff && v.gruppo === fam)
  const prima = def && S.voci.find(v => v.id.startsWith(`${def.id}:v:`))
  if (prima && prima.nome === r.nome) r.esito = 'uguale a come si aggiunge'
}
// il Laboratorio disegna con WebGPU: nel browser di prova senza scheda video non disegna, quindi «niente» lì non vuol dire rotto
for (const r of L.risultati) if (r.area === 'Laboratorio' && (r.esito === 'niente' || r.esito === 'cambia il pannello')) r.esito = 'da provare su un computer vero'
const V = S.voci, R = L.risultati
const MANO = JSON.parse(fs.readFileSync(path.join(qui, 'verificati.json'), 'utf8'))

// ── esiti dal vivo
const FUNZIONA = /^(cambia|apre|scarica|funziona)/
const SICURO = r => r.esito === 'errore'
const DA_GUARDARE = r => r.esito === 'niente' || r.esito === 'non si può usare' || r.esito === 'non trovato nel pannello'
const ROTTO = r => SICURO(r) || DA_GUARDARE(r)
const posto = r => [r.area, r.contesto].filter(Boolean).join(' › ')
const conta = (arr, f) => arr.reduce((m, x) => (m[f(x)] = (m[f(x)] || 0) + 1, m), {})

// ── concetti che compaiono in più posti (doppioni da unire, conservando tutte le regolazioni)
const CONCETTI = [
  ['Opacità', /opacit|trasparen|\bopacity\b/i], ['Fusione', /fusion|blend|modalit[aà] di/i],
  ['Sfocatura', /sfoca|sfuoca|\bblur\b|tilt.?shift|miniatura/i], ['Nitidezza', /nitid|sharpen|chiarezza|clarity/i],
  ['Grana e rumore', /\bgran[ae]\b|grain|rumore|noise/i], ['Retino (halftone)', /halftone|retin|mezzetinte|dot ?(size|matrix)|puntini/i],
  ['Dither', /dither/i], ['Glitch', /glitch|pixel ?sort/i], ['VHS / videocassetta', /\bvhs\b|videocassett|nastro/i],
  ['CRT / vecchio schermo', /\bcrt\b|cathode|tubo|scanline|terminale/i], ['Bagliore (bloom, glow)', /bloom|bagliore|glow|alone|halation/i],
  ['Vignettatura', /vign/i], ['Posterizza', /posteri/i], ['Duotono e mappa di colori', /duoton|duotone|gradient ?map|mappa (di|dei) colori/i],
  ['Contrasto', /contrast/i], ['Saturazione e vividezza', /saturaz|vivid|vibran/i], ['Luminosità ed esposizione', /luminosit|esposiz|brightness|exposure/i],
  ['Temperatura e tinta', /temperatur|\btinta\b|\btint\b/i], ['Ombra', /ombra|shadow/i], ['Contorno e bordo', /contorno|\bbordo\b|stroke|outline/i],
  ['Spessore', /spessor|thickness|width\b/i], ['Pittura a olio', /olio|oil ?paint/i], ['Risograph', /riso/i],
  ['Mosaico e pixel', /mosaic|pixel(?!.?sort)/i], ['Onde e liquido', /\bonda|wave|wavy|liquid|ripple|increspa/i],
  ['Neon', /neon/i], ['Olografico', /olograf|holograph/i], ['Cromo e metallo', /cromo|chrome|metal/i], ['Rilievo e bisello', /rilievo|bevel|emboss|smuss/i],
  ['Colore pieno o sovrapposto', /color ?overlay|sovrapponi colore|colore pieno/i], ['Prisma e aberrazione', /prism|chroma|aberraz|sfasat/i],
  ['Rotazione', /rotaz|rotat|\bruota/i], ['Seme', /\bseme\b|\bseed\b/i],
]
// solo il nome della voce (e la chiave nel codice): il gruppo tirerebbe dentro famiglie intere
const voceTesto = v => `${v.nome} ${v.extra?.chiave ?? ''}`
const doppi = []
for (const [nome, re] of CONCETTI) {
  const stat = V.filter(v => re.test(voceTesto(v)) && v.tipo !== 'variante')
  const vivo = R.filter(r => re.test(`${r.nome} ${r.contesto?.split(' › ').at(-1) ?? ''}`) && r.area === 'Ispettore')
  const aree = [...new Set([...stat.map(v => v.area), ...vivo.map(r => 'Ispettore')])]
  const postiVivi = [...new Set(vivo.map(r => r.contesto?.split(' › ').slice(1).join(' › ')).filter(Boolean))]
  if (aree.length > 1 || postiVivi.length > 2)
    doppi.push({ nome, aree, stat: stat.map(v => `${v.area}${v.gruppo ? ' › ' + v.gruppo : ''} › ${v.nome}`), vivo: postiVivi })
}

// ── nomi da rivedere: inglese, tecnici o di fantasia, mancanti
const INGLESE = /\b(intensity|threshold|scale|spacing|density|depth|speed|bleed|tracking|curvature|brightness|mask|radius|smoothing|viscosity|complexity|focus|grit|razor|core|tone|lux|offset|glow|liquid|motion|analog|cathode|filter|brush|ink|marker|spray|crayon|charcoal|watercolor|dotted|dashed|chrome|thorn|glitch|calligraphy|generative|neon|clone|heal|dodge|burn|smudge|sharpen|wand|mask-hide|mask-show|vanguard|elite|clay|holographic|thermal|matrix|prism|volumetric|fiber|ascii|pencil|pattern|enabled|mode)\b/i
const nomiStat = V.filter(v => ['Laboratorio', 'Pennelli', 'Ritocco', 'Filtri immagine'].includes(v.area) || INGLESE.test(v.nome)).filter(v => v.tipo !== 'variante')
const nomiUi = S.controlli.filter(c => INGLESE.test(c.etichetta))
const senzaNome = R.filter(r => r.senzaNome)

// ── filtri e cataloghi che non si raggiungono
const nonUsati = V.filter(v => v.area === 'Filtri immagine' && !(v.extra?.usatoIn?.length))

// ── capacita.json
const capacita = {
  nota: 'Tutto quello che lo Studio sa fare al momento del censimento. Ogni fase deve lasciare raggiungibile e funzionante ogni voce: se una cambia posto o nome, scrivilo in «ora» invece di toglierla.',
  quando: L.quando,
  cataloghi: V.map(v => ({ id: v.id, area: v.area, gruppo: v.gruppo, nome: v.nome, tipo: v.tipo, dove: v.dove })),
  verificati_a_mano: MANO,
  dal_vivo: R.map(r => ({ area: r.area, posto: r.contesto ?? '', nome: r.nome, controllo: r.controllo, esito: r.esito, ...(r.annulla ? { annulla: r.annulla, ripeti: r.ripeti } : {}), ...(r.motivo ? { motivo: r.motivo } : {}), ...(r.errore ? { errore: r.errore } : {}), ...(r.senzaNome ? { senza_nome: true } : {}) })),
}
fs.writeFileSync(path.join(STUDIO, 'capacita.json'), JSON.stringify(capacita, null, 1))

// ── CENSIMENTO.md
const md = []
const riga = (...c) => md.push('| ' + c.map(x => String(x ?? '').replace(/\|/g, '/').replace(/\n/g, ' ')).join(' | ') + ' |')
const titolo = t => md.push('', `## ${t}`, '')

md.push('# Censimento dello Studio', '',
  `Fatto il ${new Date(L.quando).toLocaleDateString('it-IT')} sulla build di \`apps/studio\`, con \`scripts/censimento/\`.`, '',
  'Sono due censimenti:',
  '- **dai cataloghi del codice**: ogni strumento, effetto, variante, regolazione, generatore, pennello e preset che esiste;',
  '- **dal vivo**: lo Studio aperto davvero, con ogni pulsante, cursore, scelta e voce di menù raggiungibile usato uno per uno, per ogni tipo di elemento.', '',
  'Per ogni controllo provato dal vivo si guarda se la tavola cambia; se cambia, si prova anche Annulla e Ripeti. Si guarda pure se escono errori.', '',
  'Il contratto per le fasi successive è `capacita.json`: niente di quello che c\'è lì si può perdere.')

titolo('In numeri')
riga('Dai cataloghi', 'quante'); riga('---', '---:')
for (const [k, n] of Object.entries(conta(V, v => `${v.area} · ${v.tipo}`)).sort()) riga(k, n)
md.push('')
riga('Dal vivo', 'provati', 'funzionano', 'niente', 'errore', 'spenti', 'non provati', 'non raggiungibili', 'da provare su un computer vero', 'Annulla non torna'); riga('---', '---:', '---:', '---:', '---:', '---:', '---:', '---:', '---:', '---:')
for (const a of [...new Set(R.map(r => r.area))]) {
  const x = R.filter(r => r.area === a)
  riga(a, x.length, x.filter(r => FUNZIONA.test(r.esito)).length, x.filter(r => r.esito === 'niente').length, x.filter(r => r.esito === 'errore' || r.esito === 'non si può usare').length,
    x.filter(r => r.esito === 'spento').length, x.filter(r => /^non provato/.test(r.esito)).length, x.filter(r => r.esito === 'non raggiungibile').length,
    x.filter(r => r.esito === 'da provare su un computer vero').length, x.filter(r => r.annulla && r.annulla !== 'sì').length)
}

titolo('1. Da riparare')
md.push('### 1a. Sicuri: danno un errore', '')
riga('Dove', 'Controllo', 'Errore'); riga('---', '---', '---')
for (const r of R.filter(SICURO)) riga(posto(r), r.nome || '(senza nome)', r.errore)
md.push('', '### 1b. Da guardare a mano', '',
  'Usati dal vivo non hanno cambiato niente: né la tavola, né la vista, né la selezione, né il pannello. Oppure non si sono trovati dove il catalogo li mette, o non si sono potuti cliccare nemmeno riaprendo lo Studio.',
  'Alcuni lavorano solo in certe condizioni (un altro interruttore acceso, un certo tipo di elemento, un valore già al massimo): si guardano uno per uno prima di ripararli.', '')
riga('Dove', 'Controllo', 'Cosa succede'); riga('---', '---', '---')
const GIA_VISTI = new Set(MANO.filter(v => v.tipo !== 'nome doppio').flatMap(v => v.cosa.split(', ')).map(x => x.toLowerCase()))
for (const r of R.filter(r => DA_GUARDARE(r) && !GIA_VISTI.has((r.nome ?? '').toLowerCase()))) riga(posto(r), r.nome || '(senza nome)', r.esito + (r.errore ? `: ${r.errore}` : '') + (r.nota ? ` (${r.nota})` : ''))
md.push('', '### 1c. Annulla non torna indietro del tutto', '')
riga('Dove', 'Controllo', 'Annulla', 'Ripeti'); riga('---', '---', '---', '---')
for (const r of R.filter(r => r.annulla && r.annulla !== 'sì' && !/^(Annulla|Ripeti)$/.test(r.nome))) riga(posto(r), r.nome || '(senza nome)', r.annulla, r.ripeti)

md.push('', '### 1d. Verificati a mano', '',
  'Guardati uno per uno dopo il giro automatico (elenco in `scripts/censimento/verificati.json`).', '')
riga('Dove', 'Cosa', 'Che succede', 'Tipo'); riga('---', '---', '---', '---')
for (const v of MANO.filter(v => v.tipo !== 'ok')) riga(v.dove, v.cosa, v.difetto, v.tipo)
md.push('', 'Sembravano non funzionare nel giro automatico, ma guardati a mano funzionano:', '')
riga('Dove', 'Cosa', 'Nota'); riga('---', '---', '---')
for (const v of MANO.filter(v => v.tipo === 'ok')) riga(v.dove, v.cosa, v.difetto)

titolo('2. Spenti, e se dicono perché')
riga('Dove', 'Controllo', 'Motivo scritto'); riga('---', '---', '---')
md.push('Nei menù il motivo non sta sul pulsante: compare in fondo alla tendina passando sopra la voce, e il giro non l\'ha letto.', '')
for (const r of R.filter(r => r.esito === 'spento')) riga(posto(r), r.nome || '(senza nome)', r.area === 'Menù' ? '(nel menù: passando sopra)' : r.motivo)

titolo('3. Doppioni: lo stesso parametro o effetto in più posti')
md.push('Unire vuol dire un posto solo con **tutte** le regolazioni di ogni versione, non sceglierne una.', '')
for (const g of doppi) {
  md.push(`### ${g.nome}`, '', `In: ${g.aree.join(' · ')}`, '')
  if (g.stat.length) md.push(...g.stat.slice(0, 40).map(s => `- ${s}`), ...(g.stat.length > 40 ? [`- … e altri ${g.stat.length - 40}`] : []))
  if (g.vivo.length) md.push('', `Nell'ispettore, dal vivo: ${g.vivo.slice(0, 20).join(' · ')}`)
  md.push('')
}

titolo('4. Nomi da rivedere')
md.push('Nomi in inglese, tecnici o di fantasia che non dicono cosa fanno. Il nome vecchio resterà come sinonimo nella ricerca dei comandi.', '')
riga('Dove', 'Nome di oggi'); riga('---', '---')
for (const v of nomiStat) riga(`${v.area}${v.gruppo ? ' › ' + v.gruppo : ''} (${v.dove})`, v.nome)
for (const c of nomiUi) riga(`${c.file}:${c.riga}`, c.etichetta)

titolo('5. Controlli senza nome')
md.push('Chi li vede non sa a cosa servono: serve almeno un nome nel suggerimento.', '')
riga('Dove', 'Tipo', 'Cosa fa'); riga('---', '---', '---')
for (const r of senzaNome) riga(posto(r), r.controllo, r.esito)

titolo('6. Cose che esistono nel codice ma non si raggiungono')
riga('Cosa', 'Dove'); riga('---', '---')
for (const v of nonUsati) riga(v.nome, v.dove)
{ const nr = R.filter(r => r.esito === 'non raggiungibile'); const aree = [...new Set(nr.map(r => r.area))]
  for (const a of aree) { const x = nr.filter(r => r.area === a); riga(`${a}: ${[...new Set(x.map(r => r.nome))].join(', ')}`, x[0].errore ?? '') } }

titolo('7. La tabella da segnare')
md.push('Per ogni riga scrivi una lettera nell\'ultima colonna:',
  '- **T**: tieni com\'è;',
  '- **U**: unisci con gli altri dello stesso gruppo;',
  '- **R**: rinomina;',
  '- **P**: ripara.',
  '', 'Tutto quello che non è in tabella resta com\'è (T).', '')
riga('#', 'Gruppo', 'Voce', 'Proposta', 'Tu'); riga('---:', '---', '---', '---', '---')
let k = 0
for (const g of doppi) riga(++k, 'Doppione', g.nome, `Unisci in un posto solo (${g.aree.join(', ')})`, '')
for (const r of R.filter(r => ROTTO(r))) riga(++k, SICURO(r) ? 'Errore' : 'Da guardare', `${posto(r)} › ${r.nome || '(senza nome)'}`, SICURO(r) ? 'Ripara' : 'Guarda e ripara se serve', '')
for (const r of R.filter(r => r.annulla && r.annulla !== 'sì' && !/^(Annulla|Ripeti)$/.test(r.nome))) riga(++k, 'Annulla', `${posto(r)} › ${r.nome || '(senza nome)'}`, 'Ripara Annulla', '')
for (const v of nonUsati) riga(++k, 'Non raggiungibile', v.nome, 'Collega nel catalogo unico degli effetti', '')
for (const a of [...new Set(R.filter(r => r.esito === 'non raggiungibile').map(r => r.area))]) riga(++k, 'Non raggiungibile', `${a} (${new Set(R.filter(r => r.esito === 'non raggiungibile' && r.area === a).map(r => r.nome)).size} voci)`, 'Porta nel catalogo unico degli effetti, con nomi italiani', '')
for (const v of nomiStat.filter(v => v.tipo !== 'regolazione' || v.area !== 'Laboratorio')) riga(++k, 'Nome', `${v.area} › ${v.nome}`, 'Rinomina in italiano semplice', '')
riga(++k, 'Nome', `Laboratorio: ${V.filter(v => v.area === 'Laboratorio' && v.tipo === 'regolazione').length} regolazioni con etichette in inglese`, 'Rinomina tutte', '')

fs.writeFileSync(path.join(STUDIO, 'CENSIMENTO.md'), md.join('\n') + '\n')
console.error(`capacita.json: ${V.length} voci dai cataloghi, ${R.length} prove dal vivo · CENSIMENTO.md: ${k} righe da segnare`)
