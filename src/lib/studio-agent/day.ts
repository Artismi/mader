/**
 * Una giornata di studio, dall'inizio alla fine. Gira nel browser (servono
 * canvas e WebGL per le mani); legge e salva tramite /api/studio-agent.
 *
 *  1. rilegge quaderno, poetica, storia → umore e temperatura
 *  2. cerca e legge 3–6 testi, aggiorna spazio delle parole, logica, mappa del sapere
 *  3. sceglie un'intenzione (parola + bersagli visivi + registro + strumenti)
 *  4. genera e interviene: gesti guardati uno per uno (codelet + ricottura)
 *  5. titola e scrive
 *  6. dibattito interno → tiene o butta
 *  7. ricorsione: codebook, criteri, voci, strumenti, registri, poetica
 */
import { formato, impostaFormato } from './core/formato'
import { redattore, ripara } from './eyes/redattore'
import { trattaVario, TRATTA } from './mind/varia'
import type { AgentState, Genome, Gesture, Intention, NotebookEntry, Reading, Ricerca, Visit, Work } from './core/types'
import { rng, pick, weighted, uid } from './core/rng'
import * as T from './transport'
import { serializza, ricostruisci } from './hands/cassetto'
import { gusto as gustoVisivo } from './eyes/gusto'
import { aggiornaCollezione, imparaCollezione, indirizzoPer } from './hands/tools3'
import { disegnaCamera } from './hands/camera'
import { disegnaCristallo } from './hands/cristallo'
import { vesti, vesteACaso, fondoCosmico } from './hands/veste'
import { GENERICI } from './mind/pensiero'
import { posDi } from './reader/concepts'
import { cerca, merita, raccontato, decidiForma } from './mind/curatore'
import { dE as dEcol, lab as labCol, tolleranzaDi } from './mind/redazioneReel'
import { normaTesto } from './eyes/redattore'
import { buone, tavoleAdHoc } from './mind/adhoc'
import { TONES } from '@/components/studio/genera/recipes'
import { emptySheet, flatten, newCanvas, type Sheet } from './hands/sheet'
import { ePagina, scontorna } from './hands/sagoma'
import { conMoti, dettoMoti } from './hands/moto'
import { posaRispetto } from './hands/posa'
import { occhio } from './hands/occhio'
import { fiducia, ipotesi, stima, type Giudice, type Tratti } from './mind/giudice'
import { disegnaMuffa } from './hands/muffa'
const lum0 = (h: string) => { const m = h.replace('#', ''); if (m.length < 6) return 0.5; return [0, 2, 4].reduce((a, i, k) => a + [0.2126, 0.7152, 0.0722][k] * parseInt(m.slice(i, i + 2), 16) / 255, 0) }
import type { ToolCtx } from './hands/tools'
import { measure, rasterize, palette } from './eyes/measure'
import { occhioDiRaster } from './eyes/occhio-composto'
import { vuole, manoLiberaPer } from './mind/individuo'
import { sorgente, registraCopibolo, entraOra, type Sorgente } from './mind/agire'
import { loadEnciclopedia } from './reader/enciclopedia'
import { loadDescrizioni } from './reader/descrizione'
import { caricaForme } from './mind/immagine'
import { histogram, learn, patches, seedCodebook } from './eyes/visual-words'
import { addText, embed, freqOf, neighbors, similarity, type Embedding } from './reader/wordspace'
import { salient, sentences, words } from './reader/tokenize'
import { addTags } from './reader/analysis'
import { addBeliefs, contradictions, extract } from './reader/logic'
import { frontier, ground, setDefinition, toLookUp } from './reader/lexicon'
import { MOOD_TEMPERATURE, chooseIntention, moodOf } from './mind/intention'
import { learnTools, look, replay, runStudio } from './mind/studio'
import { computeThemes, openRicerca, ricercaFinished, stepRicerca } from './mind/ricerca'
import { evolve } from './mind/criteria'
import { adaptPeak, interest as interestOf, novelty as noveltyOf } from './mind/taste'
import { reweigh, speak, verbale as verbaleOf } from './mind/voices'
import { grounded, verdict, wireAttacks } from './mind/argue'
import { DEFAULT_SITES, chooseName, newQuestion, rewritePoetics } from './mind/poetics'
import { inscription, reflection, title as makeTitle, workText, type VoiceCtx } from './voice/writer'
import { ensureVetrina, predict, publish } from './mind/vetrina'
import { M as Mpal, segna as segnaPal } from './mind/palestra'
import { applicaEsercizio, autocritica, ensureScuola, esitoSferzata, esercizioScelto, evolviFirma, getScuola, redazione, registraStudio, rottura as rotturaScelta, sferzata } from './mind/scuola'
import { scegliAutore, coautore, scegliRegista, alLavoro, liberta, gestiDi, type Metodo, type AlLavoro } from './mind/mani'
import { manoGeni } from './mind/cervello'
import { occhi, apriOcchio, loSceglie, ama, vistoDa, piaceA, type Visto } from './eyes/occhioDi'
import { immagina, opera, type Intenzione } from './mind/intenzione'
import { messiDaParte, pRicerca, ricercaElemento, metti, daTrattare, puoComporre, componiElementi, visto } from './mind/messi'
import { banco, scegliAttivita, effortDi, mediaEffort, descriviEffort, applicaEffort, analizza, credito, cerchiaDi, deposita, pezziDaStratificare, type Effort, type Attivita, type Votante } from './mind/laboratorio'
import { paroleVive, type Commedia } from './mind/commedia'
import { registra, type Fatti } from './mind/fatti'
import { paroleIdee, type Intelligenza } from './mind/intelligenza'
import { nomeDi, preparaMani, prendiMano, gustoInIntenzione, parolaSua, fraseSua, ripresaDi, restituisci, DESCRIVI, vitaDi, type Turno } from './mind/maniDay'
import { codiceVivo } from './hands/codiceVivo'
import { loadGeneri } from './voice/lingua'
import { schedeDaPalinsesto, type Palinsesto } from './mind/redazione'
import { chiudiEpisodio, getEpisodi, getVisione, pianifica, rendiScheda, ultimaImpaginazione, imparaScalaMuffa } from './mind/episodio'
import { raccoltaACaso } from './hands/raccolta'
import { impaginaMotore, sceltePer, CON_ARTE } from './hands/motore'
import { stampa, stampaPer, riquadroSuCarta } from './hands/stampa'
import { scegliRegistro, esitoRegistro, direzioneDi, strumentiDi } from './mind/direzione'
import { faiBrief } from './mind/brief'
import { scegliBraccio, premiaScelte, riassuntoBandito } from './mind/bandito'
import { decidi, giudicaInsieme, accettaRiparazione, imparaAlTavolo, type Tavolo } from './mind/tavolo'
import { attivaStile, type StileSerie } from './hands/stile'
import { aggiornaRicette } from './mind/ricette'
import { aggiornaCosmici, aggiornaSospese, spinta, prossimaCommissione, commissioneFatta } from './mind/sospese'
import { smonta, evolviCoreografia, partitura, gira as giraCoreografia, descriviCoreografia, type Coreografia, type Accoppiamento } from './hands/coreografo'
import { suonaBeat, scegliStile, premiaStile, type Gusto } from './suono/beat'
import { ascoltaBeat } from './suono/ascolto'
import { testoGrafico } from './hands/testiReel'
import { fraseDi } from './voice/scrittura'
import { lavora, type Lavoro } from './mind/cantiere'
import { formatoDi, rendiPagina } from './mind/pagina'
import { scegliLinguaggio, esitoLinguaggio } from './mind/linguaggi'
import { componi, durata, GENERE_NOME, wav } from './suono/musica'
import { descriviOpera, type SpecOpera } from './suono/opera'
import { FACES, loadLabFonts, type FaceId } from '@/components/studio/genera/fonts'
import { tavolozza, diversifica, aggiornaAtlante, enunciato, ensureAtlante, mettiInScena, registraTesi, scriviEnunciato, type Enunciato, type ModoTesto } from './mind/atlante'
import { costruisci, impagina, progetta, scenaFeatures, toneFor, type Forma } from './mind/scena'
import { progettaTavola, eseguiProgetto, imparaProgetto, type Progetto } from './mind/progetto'
import { progettaReel, ricordaReel, type ModoReel } from './mind/regista'
import { flaws, readability } from './eyes/judgement'
import { conceptsReady, describe, loadConcepts, loadInglese } from './reader/concepts'
import { aggiornaProfilo, battezza, didascaliaIT } from './mind/profilo'
import { scegliProposito, segnaProposito } from './mind/proposito'
import { studia as studiaMaestro, prossimoPasso, storiaPer, vicinanza, type Maestro } from './mind/maestro'
import { esitoVisivo, osservaRetorica, ricorda } from './mind/retorica'


/** le parole che la città sta pensando per chi lavora: le idee del suo gruppo, le radici dei culti (a volte, non sempre) */
const paroleCitta = (st: AgentState, id: string, r: () => number): string[] => { const V = vitaDi(st) as unknown as { commedia?: Commedia; pensa?: Intelligenza } | null; return r() < 0.6 ? [...paroleIdee(V?.pensa, id), ...paroleVive(V?.commedia, id)].sort(() => r() - 0.5).slice(0, 2) : [] }

export interface DayHooks {
  log: (msg: string) => void
  preview?: (c: HTMLCanvasElement) => void
  /** chiamato a ogni tavola salvata, per aggiornare la galleria in diretta */
  onWork?: (w: Work) => void
  /** modalità veloce: meno gesti, ricette più leggere, opere a 800×1000, niente anteprima a ogni gesto */
  fast?: boolean
  /** interrompere dopo la tavola in corso */
  shouldStop?: () => boolean
  /** modalità episodio: invece di 1–3 tavole, un episodio di N tavole che si leggono in sequenza */
  episodio?: number
  /** montare anche il reel animato della sequenza */
  reel?: boolean
  /** per le prove: il curatore racconta il discorso migliore che trova, anche se non è più forte del solito */
  reelForza?: boolean
}

const toReading = (x: T.Raw): Reading => ({ ...x, id: uid(), fetchedAt: new Date().toISOString() })

/** codifica sicura: le stringhe tagliate a metà di un carattere (surrogati soli) non fanno più saltare la giornata */
const enc = (x: string) => { try { return encodeURIComponent(x) } catch { return encodeURIComponent(x.replace(/[\uD800-\uDFFF]/g, '')) } }

async function gather(st: AgentState, r: () => number, thread: string | null, E: Embedding | null, log: DayHooks['log']): Promise<Reading[]> {
  const got: T.Raw[] = []
  const seen = new Set(st.readings.map(x => x.url))
  // 0. lo studio deciso ieri sera nell'autocritica
  const sc = getScuola(st)
  for (const q of (sc?.studiare ?? []).slice(0, 2)) {
    log(`Studio: ${q}.`)
    sc!.letti = [...(sc!.letti ?? []), q].slice(-200)
    got.push(...await T.read(`mode=cerca&n=1&q=${enc(q)}`))
  }
  // 1. cerca la parola del giorno
  if (thread) got.push(...await T.read(`mode=cerca&n=2&q=${enc(thread)}`))
  // 2. segue un link letto nei giorni prima, il più vicino alla parola del giorno
  const sites = st.sites ?? DEFAULT_SITES
  const host = (u: string) => { try { return new URL(u).host } catch { return '' } }
  const poolHosts = new Set(sites.map(host))
  const queue = (st.linkQueue ?? []).filter(t => !/^https?:/.test(t) ? !/[\uD800-\uDFFF]/.test(t) : (st.liberta || poolHosts.has(host(t))) && !!host(t))
  if (queue.length) {
    const dec = (x: string) => { try { return decodeURIComponent(x) } catch { return x } }
    const key = (t: string) => { if (!/^https?:/.test(t)) return t.toLowerCase().split(' ')[0]; try { return dec(new URL(t).pathname).split(/[\/\-_]/).filter(Boolean).pop() ?? '' } catch { return '' } }
    const scored = queue.map(t => ({ t, s: (thread && E ? similarity(E, thread, key(t)) : 0) + (thread && t.toLowerCase().includes(thread) ? 0.5 : 0) + r() * 0.3 }))
    const link = scored.sort((a, b) => b.s - a.s)[0].t
    st.linkQueue = (st.linkQueue ?? []).filter(t => t !== link)
    log(`Seguo un link: ${link}`)
    got.push(...await T.read(/^https?:/.test(link) ? `mode=pagina&url=${enc(link)}` : `mode=voce&t=${enc(link)}`))
  }
  // 3. esplora uno dei siti scelti (o una fonte delle impostazioni)
  if (sites.length && r() < 0.65) {
    const site = pick(r, sites)
    log(`Esploro ${host(site)}${thread ? ` cercando "${thread}"` : ''}.`)
    got.push(...await T.esplora(site, thread ?? '', [...seen].filter(u => u.includes(host(site))).slice(-200)))
  } else {
    const feeds = st.feeds.length ? st.feeds : ['wiki:casuale']
    const f = pick(r, feeds)
    if (f === 'wiki:casuale') got.push(...await T.read('mode=casuale'))
    else if (f === 'wiki:vetrina') got.push(...await T.read('mode=vetrina'))
    else if (f.startsWith('pagina:')) got.push(...await T.read(`mode=pagina&url=${enc(f.slice(7))}`))
    else got.push(...await T.read(`mode=rss&n=2&url=${enc(f)}`))
  }
  // 4. biblioteca dello studio
  const fresh0 = got.filter(x => x && x.text && x.text.length > 120 && !seen.has(x.url))
  if (r() < 0.5 || fresh0.length < 2) {
    const lib = await T.library()
    // il maestro (il manuale della residenza): si studia la sua forma e, una volta su due, se ne legge il passo successivo
    const man = lib.find(x => /^Strumenti disobbedienti/i.test(x.name))
    if (man) { const M = studiaMaestro(st, man.name, man.text); (st as AgentState & { citta?: { libro?: unknown } }).citta && (((st as AgentState & { citta: { libro?: unknown } }).citta).libro = M.racconti) }
    if (man && r() < 0.5) {
      const { start, testo } = prossimoPasso(st, man.text)
      fresh0.push({ url: `biblioteca/${man.name}#${start}`, source: 'biblioteca', title: 'Strumenti disobbedienti', text: testo, kind: 'biblioteca' })
    } else if (lib.length) {
      const b = thread ? (lib.find(x => x.text.toLowerCase().includes(thread)) ?? pick(r, lib)) : pick(r, lib)
      const paras = b.text.split(/\n\s*\n/).filter(p => p.length > 200)
      const hit = thread ? paras.findIndex(p => p.toLowerCase().includes(thread)) : -1
      const start = hit >= 0 ? hit : Math.floor(r() * Math.max(1, paras.length - 4))
      fresh0.push({ url: `biblioteca/${b.name}#${start}`, source: 'biblioteca', title: b.name.replace(/\.(md|txt)$/i, ''), text: paras.slice(start, start + 5).join('\n\n'), kind: 'biblioteca' })
    }
  }
  let fresh = fresh0.slice(0, 6).map(toReading)
  // 5. se il mondo non risponde, rilegge: cerca nelle letture vecchie la parola del giorno
  if (fresh.length < 2 && st.readings.length) {
    const old = st.readings.filter(x => thread && x.text.toLowerCase().includes(thread)).concat(st.readings).slice(0, 40)
    const two = [pick(r, old), pick(r, old)].filter((x, i, a) => a.indexOf(x) === i)
    for (const o of two) { fresh.push({ ...o, id: uid(), kind: 'rilettura', fetchedAt: new Date().toISOString() }); log(`Rileggo: ${o.title}`) }
  }
  fresh = fresh.slice(0, 6)
  // i link letti oggi entrano nella coda
  const links = fresh.flatMap(x => x.links ?? [])
  st.linkQueue = [...new Set([...(st.linkQueue ?? []), ...links])].slice(-400)
  for (const x of fresh) if (x.kind !== 'rilettura') log(`Leggo: ${x.title} (${x.source})`)
  return fresh
}

export async function runDay(input: AgentState, hooks: DayHooks): Promise<{ state: AgentState; works: Work[] }> {
  const st: AgentState = structuredClone(input)
  const log = hooks.log
  st.day++
  // ogni numero della giornata viene da un cervello: di chi sta facendo (la tavola, la ricerca, la regia, una scheda),
  // altrimenti di Copibolo; il caso resta solo come rumore dell'esplorazione (mind/agire.ts)
  const A = sorgente(rng(st.seed + st.day * 7919)); agireOggi = A
  registraCopibolo(st as never)
  const r = A.r
  // il formato: se oggi la sequenza nasce per un reel, le tavole nascono verticali, con le stesse regole di sempre
  // le tavole nascono sempre nel loro formato, con le loro regole: il reel le mostra intere, sulla loro carta
  impostaFormato(false)
  if (formato.verticale) log('Oggi le tavole nascono verticali (9:16): sono per un reel.')

  // 1 · rileggere
  st.mood = moodOf(st.history.slice(-5), r)
  st.temperature = MOOD_TEMPERATURE[st.mood]
  log(`Giorno ${st.day}. Umore: ${st.mood} (temperatura ${st.temperature}).`)
  const visits = st.visits.filter(v => !v.read)
  if (visits.length) log(`Trovo ${visits.length} note lasciate in studio.`)
  ensureVetrina(st, r)
  // i mondi (cristallo, camera): la ricerca lunga della giornata aggiorna la sua collezione di indirizzi belli, per nicchia
  { const t0 = Date.now(); aggiornaCollezione(st, st.day); const C0 = (st as AgentState & { collezione?: { cristallo?: object; camera?: object } }).collezione; log(`Collezione dei mondi: ${Object.keys(C0?.cristallo ?? {}).length} cristalli, ${Object.keys(C0?.camera ?? {}).length} camere (${((Date.now() - t0) / 1000).toFixed(1)} s).`) }
  if (await loadConcepts()) log('Ho il lessico: 50.000 parole italiane con i loro legami.')
  await loadInglese()
  // l'enciclopedia e le descrizioni delle cose (per sapere com'è fatta una cosa e legare quello che si vede alle parole)
  if (await loadEnciclopedia() && await loadDescrizioni()) log('Ho l\'enciclopedia: com\'è fatta ogni cosa, per concetto.')
  // le forme del moscerino (stateyour): per immaginare le cose in volumi e guardarle con i propri occhi
  if (await caricaForme()) log('Posso immaginare le cose: le forme di 90 cose disegnate, e le altre dalle loro parti.')
  const sc = ensureScuola(st, r)
  await loadGeneri()

  // 2 · ricerca in corso (struttura su più giorni) e parola del giorno
  const E0 = st.words.docs > 3 ? embed(st.words, 1200, 24, st.seed) : null
  if (E0 && (!st.themes?.length || st.day % 7 === 0)) st.themes = computeThemes(E0, freqOf(st.words), 10, r)
  // una ricerca aperta su una parola vuota («inoltre», «alcuni»): la lascia e ne apre una vera (con temi rifatti)
  if (st.ricerca && !st.ricerca.closed && (GENERICI.has(st.ricerca.word) || !posDi(st.ricerca.word).has('n') || posDi(st.ricerca.word).has('r'))) {
    log(`Lascio la ricerca su "${st.ricerca.word}": non è una cosa, è una parola di passaggio.`)
    st.ricerca.closed = true; st.ricercheChiuse = [...(st.ricercheChiuse ?? []), st.ricerca].slice(-30) // chiusa e archiviata, non buttata
    st.ricerca = undefined; if (E0) st.themes = computeThemes(E0, freqOf(st.words), 10, r)
  }
  if (!st.ricerca || st.ricerca.closed) {
    st.ricerca = openRicerca(st, r)
    if (st.ricerca) log(`Apro una ricerca su "${st.ricerca.word}" (${st.ricerca.words.join(', ')}), per ${st.ricerca.length} giorni. ${st.ricerca.question}`)
  }
  const step = st.ricerca ? stepRicerca(st.ricerca, st.day) : null
  if (st.ricerca && step) { st.ricerca.phase = step.phase; log(`Ricerca "${st.ricerca.word}", fase: ${step.phase}.`) }
  const openQ = st.questions.filter(q => !q.closed).sort((a, b) => a.visits - b.visits)
  const voids = Object.values(st.lexicon).filter(e => e.state === 'a_vuoto').map(e => e.word)
  const domEp = hooks.episodio ? (getVisione(st)?.domanda ?? '').toLowerCase().split(/[^a-zàèéìòù]+/).find(w => w.length > 3 && ensureAtlante(st).concetti[w]) : undefined
  // la sequenza riparte da dove era finita la precedente: il punto d'arrivo dell'ultimo capitolo (più spesso) o la sua domanda
  const precEp = hooks.episodio ? getEpisodi(st).slice(-1)[0] as (ReturnType<typeof getEpisodi>[number] & { coppia?: string }) | undefined : undefined
  const daPrec = precEp?.coppia && r() < 0.65 ? precEp.coppia.split('|')[1] : undefined
  if (daPrec) log(`Riparto da dove avevo finito: "${daPrec}".`)
  // il curatore lavora a monte: se tra le giornate un discorso si allinea, la sequenza di oggi lo continua (il tema
  // e la domanda vengono da lì); le tavole si fanno per quel discorso, non si rimontano dopo quelle di altri giorni
  let discorso: import('./mind/curatore').Discorso | null = null
  delete (st as AgentState & { discorsoOggi?: unknown }).discorsoOggi
  if (hooks.episodio !== undefined && hooks.reel) try {
    const { cerca, merita } = await import('./mind/curatore')
    const d = cerca(st, await T.listWorks(), new Set(await T.nelCassetto()), []), m = merita(st, d)
    log(`Curatore: ${m.perche}.`)
    if (d && (m.si || hooks.reelForza)) { discorso = d; (st as AgentState & { discorsoOggi?: unknown }).discorsoOggi = d; log(`Curatore: oggi si continua il discorso su «${d.tema}», che attraversa ${d.giorni.length} giornate.`) }
  } catch (e) { log(`Curatore: ${e instanceof Error ? e.message : e}`) }
  const thread = discorso?.tema ?? daPrec ?? domEp ?? step?.word ?? openQ[0]?.word ?? (voids.length ? pick(r, voids) : null)
  if (thread) log(`Seguo un filo: "${thread}".`)
  const readings = await gather(st, r, thread, E0, log).catch(e => { log(`Non riesco a leggere (${e instanceof Error ? e.message : e}): lavoro con quello che ho.`); return [] as Reading[] })
  if (!readings.length) log('Non sono riuscito a leggere niente: lavoro con quello che ho.')
  const concettiNoti = Object.keys(ensureAtlante(st).concetti).slice(-400)
  for (const rd of readings) { registraStudio(st, rd.title, rd.text); try { osservaRetorica(st, rd.text, thread ? [thread, ...concettiNoti] : concettiNoti, rd.title) } catch { /* niente */ } }
  sc.studiare = []
  for (const rd of readings) if (rd.kind !== 'rilettura') addText(st.words, rd.text)
  const nFrasi = ensureAtlante(st).frasi.length
  aggiornaAtlante(st, readings)
  log(`Atlante: ${ensureAtlante(st).frasi.length - nFrasi} frasi nuove da rileggere, ${Object.keys(ensureAtlante(st).concetti).length} concetti.`)
  enDelGiorno = null
  // il cantiere: il lavoro lungo avanza di un passo
  const lavoro = lavora(st, r, log)
  paginaOggi = lavoro && (formatoDi(lavoro) === 'copertina' || lavoro.azione === 'chiude' || r() < 0.5) ? lavoro : null

  // analisi grammaticale con il lessico del server, se c'è
  const sent = readings.flatMap(rd => sentences(rd.text).slice(0, 40).map(s => ({ s, src: rd.title })))
  const vocab = [...new Set(sent.flatMap(x => words(x.s)))]
  addTags(await T.posTags(vocab))
  const fresh = sent.map(x => extract(x.s, x.src)).filter(Boolean) as NonNullable<ReturnType<typeof extract>>[]
  st.beliefs = addBeliefs(st.beliefs, fresh)
  log(`Ho estratto ${fresh.length} affermazioni dalle letture.`)

  // mappa del sapere: cerca le definizioni di ciò che non conosce, e scende di un livello
  const df = freqOf(st.words)
  const salientToday = [...new Set(readings.flatMap(rd => salient(rd.text, df, st.words.docs, 10)))]
  // con il lessico le definizioni sono istantanee: ne cerca di più, e il web solo per ciò che il lessico non sa
  const nLook = conceptsReady() ? 14 : hooks.fast ? 3 : 6
  // non si cercano i resti dell'HTML (rsquo, egrave, ldquo…) né i frammenti incollati: solo parole vere
  const ENT = /^(n?[rl]?[sd]quo|[aeiou](grave|acute|circ|uml)|nbsp|amp|quot|hellip|[mn]dash|laquo|raquo|lsaquo|rsaquo)$/
  const look = [...toLookUp(st, salientToday.filter(w => !ENT.test(w)), nLook), ...frontier(st, conceptsReady() ? 10 : hooks.fast ? 2 : 5)].filter(w => !ENT.test(w))
  let webDefs = 0
  for (const w of look) {
    const d = describe(w)
    if (d) { setDefinition(st, w, d.text, st.day, d.words); continue }
    if (webDefs++ >= 3) continue
    const wd = await T.define(w)
    setDefinition(st, w, wd.definition, st.day)
  }
  ground(st)
  if (look.length) log(`Ho cercato ${look.length} definizioni: ${look.join(', ')}.`)
  for (const q of st.questions) {
    if (q.word === thread) q.visits++
    const e = st.lexicon[q.word]
    if (e && (e.state === 'definita' || e.state === 'ancorata')) q.closed = true
  }
  for (const w of salientToday.filter(w => st.lexicon[w]?.state === 'a_vuoto').slice(0, 2)) {
    if (!st.questions.some(q => q.word === w)) st.questions.push(newQuestion(w, st.day, r))
  }
  st.questions = st.questions.slice(-30)

  // 3 · intenzione
  const E = embed(st.words, 1200, 24, st.seed)
  if (!st.name) { st.name = chooseName(r, salientToday); log(`Mi chiamerò ${st.name}.`) }
  const intention: Intention = chooseIntention(st, r, E, salientToday, readings[0]?.title ?? '', step?.word)
  if (st.ricerca && step) intention.why += `; ricerca "${st.ricerca.word}" (${step.phase}): ${st.ricerca.question}`
  A.copibolo('giornata', intention.word)
  // la bottega della città: se un abitante ha chiesto una tavola, oggi si fa la sua
  const commissione = hooks.episodio || lavoro ? null : prossimaCommissione(st)
  if (commissione) {
    intention.word = commissione.parola
    intention.tools = [...new Set([...commissione.strumenti, ...intention.tools])]
    intention.why += `; per la città: ${commissione.nome}${commissione.con ? ` con ${commissione.con}` : ''} — ${commissione.perche}`
    log(`Bottega della città: ${commissione.nome} chiede una tavola su «${commissione.parola}» (${commissione.strumenti.slice(0, 4).join(', ')}).`)
  }
  // chi la fa: un abitante, con la sua mano (firma, gusto, strumenti, umore del suo corpo). Come lavorare lo sceglie lui:
  // il sapere di Copibolo (atlante, scuola, linguaggi, archivio, officina) si consulta quanto lo si conosce, non comanda
  const Vm = hooks.episodio ? null : preparaMani(st)
  const autoreId = Vm ? scegliAutore(Vm as never, r, { giornoAgente: st.day, preferisci: commissione?.autore }) : null
  const possibili: Metodo[] = ['libero', 'enunciato', 'scena', 'linguaggio', 'ripresa', 'codice', 'esercizio', ...(st.day >= 10 && !commissione ? ['sferzata' as const] : [])]
  const turno = autoreId ? prendiMano(st, autoreId, r, lavoro ? undefined : possibili, coautore(Vm as never, autoreId, r)) : null
  const metodo = turno?.chi.metodo
  if (turno) {
    const sua = commissione || lavoro ? null : parolaSua(st, turno.chi.id, r)
    if (sua) { intention.word = sua; intention.why += `; ${turno.chi.nome} sceglie la parola: ${sua}`; log(`${turno.chi.nome} lascia la parola del giorno e sceglie «${sua}».`) }
    gustoInIntenzione(intention, turno.chi.mano, turno.chi.con ? Vm?.ab[turno.chi.con]?.mano : undefined)
    intention.why += `; la fa ${turno.chi.nome}${turno.chi.conNome ? ` con ${turno.chi.conNome}` : ''}${metodo ? `, ${DESCRIVI[metodo]}` : ''}`
    log(`La tavola la fa ${turno.chi.nome}${turno.chi.conNome ? ` a quattro mani con ${turno.chi.conNome}` : ''}${metodo ? `: lavora ${DESCRIVI[metodo]}` : ''} (umore ${st.mood}, carattere ${turno.chi.mano.firma.face}, tono ${turno.chi.mano.firma.tone}).`)
  }
  // sferzata (rompe apposta la firma) oppure l'esercizio: se lavora un abitante, solo se l'ha scelto lui
  const sf = commissione || hooks.episodio ? null : turno ? (metodo === 'sferzata' ? rotturaScelta(r) : null) : sferzata(st, r)
  if (sf) { Object.assign(intention.targets, sf.intention.targets); intention.tools = sf.intention.tools ?? intention.tools; intention.why += `; sferzata: ${sf.rottura}`; log(`Oggi una sferzata: ${sf.rottura}.`) }
  else if (!turno) { const ex = applicaEsercizio(st, intention); if (ex) log(`Esercizio di oggi: ${ex}.`) }
  else if (metodo === 'esercizio') log(`Esercizio scelto: ${esercizioScelto(st, intention, r)}.`)
  if (lavoro && !sf) { intention.word = lavoro.capitolo.concetto; intention.why += `; cantiere «${lavoro.cantiere.titolo}», capitolo «${lavoro.capitolo.titolo}» (${lavoro.azione})` }
  log(`Intenzione: "${intention.word}", tono ${intention.register}. Perché: ${intention.why}.`)

  // 4–7 · una o più tavole: la prima, poi una serie se ha funzionato, o un ritentativo se l'ha buttata
  for (const sh of st.shaders.filter(x => !x.code)) {
    const res = await T.shader(sh.url)
    if (res.code) { sh.code = res.code; log(`Ho raccolto uno shader: ${sh.url}`) }
  }
  const near = neighbors(E, intention.word, 12).map(n => n.word)
  const ownTexts = st.notebook.slice(-6).flatMap(n => n.verbale).slice(-40)
  const works: Work[] = []
  const allVerb: string[] = [], allDone: string[] = [], allBored: string[] = [], newborn: string[] = []
  let ragione: Work['ragione'] = 'prima'
  let cur: Intention = intention
  const ripresa = turno && metodo === 'ripresa' ? ripresaDi(st, turno.chi.mano, r) : null
  if (ripresa) log(`${turno!.chi.nome} riprende ${ripresa.sua ? 'una sua tavola' : 'una tavola di chi ammira'} del giorno ${ripresa.genome.day}.`)
  let parent: Genome | null = turno ? (metodo === 'ripresa' ? ripresa?.genome ?? pickParent(st, r, step?.phase) : null) : pickParent(st, r, step?.phase)
  if (parent) log(`Riparto da una tavola riuscita del giorno ${parent.day} e la vario.`)
  if (hooks.episodio) {
    try { works.push(...await episodio(st, r, hooks, intention, thread, readings)) } catch (e) { log(`Episodio interrotto: ${e instanceof Error ? e.message : e}`) }
  }
  // la ricerca: a volte chi lavora non fa una tavola, ricerca un elemento solo (e se riesce lo mette da parte)
  let ricercato = false
  if (turno && !hooks.episodio && !lavoro && vuole(turno.chi.id, pRicerca(turno.chi), r, [intention.word])) { // la commissione della città aspetta: resta lì per il prossimo
    try { const w = await A.agisce(turno.chi.id, 'ricerca', intention.word, () => studioDiRicerca(st, r, turno.chi, intention, !!hooks.fast, log), w => w ? (w.kept ? 1 : 0) + w.interest : null); if (w) { restituisci(st, turno, w); works.push(w); hooks.onWork?.(w); ricercato = true } } catch (e) { log(`Ricerca interrotta: ${e instanceof Error ? e.message : e}`) }
  }
  // l'opera: la radice è un'intenzione sua, aperta, e la procedura completa che ne scrive (il copione resta una via tra le altre)
  if (turno && !hooks.episodio && !ricercato && !lavoro && vuole(turno.chi.id, 0.85, r, [intention.word])) {
    try { const w = await A.agisce(turno.chi.id, 'opera', intention.word, () => studioDiOpera(st, r, turno.chi, intention, !!hooks.fast, log, near), w => w ? (w.kept ? 1 : 0) + w.interest : null); if (w) { restituisci(st, turno, w); works.push(w); hooks.onWork?.(w); ricercato = true } } catch (e) { log(`Opera interrotta: ${e instanceof Error ? e.message : e}`) }
  }
  try {
  for (let n = 1; n <= (hooks.episodio || ricercato ? 0 : MAX_TAVOLE); n++) {
    let out: Awaited<ReturnType<typeof tavola>>
    try { out = await A.agisce(turno?.chi.id, 'tavola', cur.word, () => tavola(st, r, cur, n, ragione, readings, near, ownTexts, visits, hooks, parent, step?.phase, sf?.rottura, n === 1 ? metodo : metodo === 'codice' ? 'libero' : metodo), o => (o.work.kept ? 1 : 0) + o.work.interest)
    } catch (e) { log(`Tavola ${n} saltata: ${e instanceof Error ? e.message : e}`); break }
    if (turno) restituisci(st, turno, out.work)
    parent = out.genome
    works.push(out.work)
    allVerb.push(...out.work.debate.verbale.map(l => `[tavola ${n}] ${l}`))
    allDone.push(...out.work.gestures.filter(g => g.kept).map(g => g.tool))
    allBored.push(...out.bored)
    newborn.push(...out.newborn)
    // decide se continuare: dipende da esito, interesse e umore
    const restless = st.mood === 'curioso' || st.mood === 'inquieto' || st.mood === 'giocoso'
    const pSerie = out.work.kept && out.work.interest > 0.5 ? (restless ? 0.6 : 0.3) : 0
    const pRitenta = !out.work.kept ? (st.mood === 'cupo' ? 0.2 : 0.5) : 0
    const roll = r()
    if (n < MAX_TAVOLE && roll < pSerie) {
      ragione = 'serie'
      cur = vary(cur, r, out.work.visual.features)
      log(`Continuo in serie: un'altra tavola su "${cur.word}".`)
    } else if (n < MAX_TAVOLE && roll < pRitenta) {
      ragione = 'ritenta'
      cur = { ...cur, tools: cur.tools.slice().reverse(), why: cur.why + '; ritento dopo averla buttata' }
      log('Ritento: la tavola di prima non teneva.')
    } else break
    if (hooks.shouldStop?.()) break
  }
  } finally { turno?.togli() }

  if (commissione && works.length) commissioneFatta(st, commissione, works.map(w => w.id))
  // quaderno della giornata
  const used = new Set(allDone)
  const neverUsed = ['semina', 'materia', 'luce', 'geometria', 'pattern', 'traccia', 'scrivi', 'grana', 'taglia', 'ripeti', 'disponi', 'togli', 'fondo', 'shader']
    .filter(t => !st.tools[t] && !used.has(t))
  const entry: NotebookEntry = {
    day: st.day, date: new Date().toISOString(),
    intention: `${intention.word} — ${intention.why}${works.length > 1 ? ` (${works.length} tavole)` : ''}`,
    done: allDone, verbale: allVerb,
    wants: [
      ...(neverUsed.length ? [`provare ${pick(r, neverUsed)}`] : []),
      ...st.questions.filter(q => !q.closed).slice(0, 1).map(q => q.text),
      ...newborn.map(c => `cercare ${c}`),
    ],
    bored: [...new Set(allBored)],
    workId: works[0]?.id, workIds: works.map(w => w.id),
  }
  st.notebook = [...st.notebook, entry].slice(-120)
  st.readings = [...st.readings, ...readings.map(x => ({ ...x, text: x.text.slice(0, 4000) }))].slice(-60)
  for (const vv of st.visits) if (!vv.read) vv.read = true
  if (st.day % 7 === 0 || st.poetics.length === 1) {
    st.poetics.push({ day: st.day, date: new Date().toISOString(), text: rewritePoetics(st) })
    log('Ho riscritto la mia poetica.')
  }
  // autocritica serale: debolezza, cosa studiare domani, esercizio; la firma evolve
  const dg = autocritica(st, r)
  if (dg) {
    const near0 = dg.affinita[0]
    log(`Autocritica: il mio punto debole è ${dg.debolezza}, il forte ${dg.forza}. Somiglio di più a: ${near0.maestro}. Domani studio ${sc.studiare.join(', ') || 'niente'}${sc.esercizio ? `, esercizio: ${sc.esercizio.vincoli}` : ''}.`)
    entry.wants.push(`studiare ${sc.studiare.join(', ')}`)
  }
  if (st.day % 5 === 0) evolviFirma(st, r)
  if (st.ricerca && ricercaFinished(st.ricerca, st.day)) {
    st.ricerca.closed = true
    st.ricercheChiuse = [...(st.ricercheChiuse ?? []), st.ricerca].slice(-30)
    entry.wants.push(`chiusa la ricerca su "${st.ricerca.word}" dopo ${st.ricerca.workIds.length} tavole`)
    log(`Chiudo la ricerca su "${st.ricerca.word}". Ho trovato: ${st.ricerca.findings.slice(-2).join(' / ') || 'poco'}.`)
  }
  // com'è andata la giornata torna a chi non ha ancora saputo l'esito (Copibolo, le sue scelte della sera)
  A.chiudi(works.length ? works.reduce((t, w) => t + (w.kept ? 1 : 0) + w.interest, 0) / works.length : 0)
  st.lastRun = new Date().toISOString()
  await T.putState(st)
  return { state: st, works }
}

const MAX_TAVOLE = 3

/** da quale tavola riuscita ripartire: nella ricerca in corso quando approfondisce o sintetizza, a volte dal repertorio intero */
function pickParent(st: AgentState, r: () => number, phase?: Ricerca['phase']): Genome | null {
  const rep = st.repertorio ?? []
  if (!rep.length && !Object.keys(st.archivio ?? {}).length) return null
  const mine = rep.filter(g => g.ricercaId && g.ricercaId === st.ricerca?.id)
  if ((phase === 'approfondire' || phase === 'sintesi') && mine.length) return weighted(r, mine, g => g.interest, 0.6)
  const p = st.mood === 'annoiato' || st.mood === 'inquieto' ? 0.2 : 0.45
  if (r() >= p) return null
  // dall'archivio degli stili: caselle diverse, la migliore di ciascuna
  const arch = Object.values(st.archivio ?? {})
  if (arch.length) return weighted(r, arch, g => g.quality, st.temperature)
  return weighted(r, rep, g => g.interest, st.temperature)
}

/** variazione in serie: stessi temi, bersagli spostati verso ciò che ha funzionato e un po' oltre */
function vary(it: Intention, r: () => number, f: Record<string, number>): Intention {
  const targets: Record<string, number> = {}
  for (const [k, v] of Object.entries(it.targets)) targets[k] = Math.max(0.02, Math.min(0.98, (f[k] ?? v) + (r() - 0.5) * 0.3))
  return { ...it, targets, why: it.why.split('; serie')[0] + '; serie: varia la tavola precedente' }
}

let enDelGiorno: Enunciato | null = null

/** un episodio: N tavole che si leggono in fila, un ragionamento dall'inizio alla fine */
/** la sequenza la cura un abitante (il regista, con la sua mano); ogni tavola la fa una mano della sua cerchia */
let schedaAperta: Turno | null = null
let esciScheda: ((esito?: number) => void) | null = null // chi fa la scheda la fa col suo cervello
let agireOggi: Sorgente | null = null
/** l'occhio di una persona: dalle immagini che ha scelto (moodboard, aree che cura) e dalle sue cose riuscite; chi non ne
 * ha abbastanza parte da quelle che, tra le opere, sono più vicine ai numeri del suo gusto (le prime impressioni) */
function occhioPer(st: AgentState, id: string, opere: Work[]) {
  const o0 = occhi(st)[id]; if (o0 && o0.amate.length >= 4) return o0
  const R = (vitaDi(st) as unknown as { raccolte?: { raccolte?: { autore: string; curatori?: string[]; tavole: { id: string }[] }[] } } | null)?.raccolte?.raccolte ?? []
  const scelte = R.filter(x => x.autore === id || x.curatori?.includes(id)).flatMap(x => x.tavole.map(t => t.id))
  const o = apriOcchio(st, id, opere as never, scelte)
  if (!o || o.amate.length < 4) {
    const g = (vitaDi(st)?.ab[id] as { mano?: { gusto: Record<string, number> } } | undefined)?.mano?.gusto
    if (g) for (const w of opere.filter(w => w.visual?.words?.length).map(w => ({ w, d: Object.keys(g).reduce((a, k) => a + Math.abs((w.visual.features[k] ?? 0.45) - g[k]), 0) })).sort((a, b) => a.d - b.d).slice(0, 6)) { const v = vistoDa(w.w); if (v) ama(st, id, v) }
  }
  return occhi(st)[id]
}
/** uno studio di ricerca: un elemento solo, una regolazione alla volta; si salva come opera (resta nel sito) e, se
 * regge, va tra i messi da parte, da dove i curatori lo prenderanno per comporre */
async function studioDiOpera(st: AgentState, r: () => number, chi: AlLavoro, intention: Intention, fast: boolean, log: (m: string) => void, vicine: string[] = []): Promise<Work | null> {
  const tone = TONES.find(t => t.id === chi.mano.firma.tone) ?? TONES[0]
  occhioPer(st, chi.id, await T.listWorks().catch(() => [] as Work[]))
  const it = immagina(st, r, chi, [intention.word, parolaSua(st, chi.id, r) ?? '', ...paroleCitta(st, chi.id, r), ...messiDaParte(st).elementi.slice(-6).map(e => e.immagine), ...vicine.slice(0, 6)])
  const tctx: ToolCtx = { r, tone, intention, mood: st.mood, say: () => '', shaders: st.shaders, quality: fast ? 0.35 : 0.5, noText: true, colori: it.colori, liberta: liberta(chi) }
  const op = await opera(st, r, chi, tctx, it, log)
  if (!op) return null
  return salvaFoglio(st, r, op.sheet, `${it.idea}`, op.passi, true, { ...intention, word: it.soggetti[0]?.parola ?? intention.word }, log)
}
async function salvaFoglio(st: AgentState, r: () => number, sheet: Sheet, title: string, gestures: { tool: string; params: Record<string, unknown>; kept: boolean; delta: number }[], kept: boolean, intention: Intention, log: (m: string) => void): Promise<Work> {
  const final = flatten(sheet, 1), R = rasterize(final), f = measure(R), ps = patches(R)
  if (!st.codebook.length) { const s0 = seedCodebook(ps, r); st.codebook = s0.cb; st.codebookCounts = s0.counts }
  const nov = noveltyOf(st, f, histogram(st.codebook, ps)), progress = Math.min(1, learn(st.codebook, st.codebookCounts, ps) * 5)
  const work = { id: uid(), day: st.day, createdAt: new Date().toISOString(), title, text: '', intention, mood: st.mood, readings: [], gestures,
    visual: { features: f, words: histogram(st.codebook, ps), palette: palette(R), occhio: occhioDiRaster(R) }, debate: { args: [], accepted: [], verdict: kept ? 'tiene' : 'scarta', verbale: [] },
    interest: interestOf(st, nov, progress), progress, novelty: nov, kept, image: '', tavola: 1, ragione: 'prima' } as unknown as Work
  const saved = await T.saveWork(work, final.toDataURL('image/png'))
  try { await T.riponiFoglio(saved.id, JSON.stringify(serializza(conMoti(sheet, (alLavoro()?.mano.gusto ?? {}) as Record<string, number>)))) } catch (e) { log(`Cassetto: ${e instanceof Error ? e.message : e}`) }
  return saved
}
async function studioDiRicerca(st: AgentState, r: () => number, chi: AlLavoro, intention: Intention, fast: boolean, log: (m: string) => void): Promise<Work | null> {
  const tone = TONES.find(t => t.id === chi.mano.firma.tone) ?? TONES[0]
  const tctx: ToolCtx = { r, tone, intention, mood: st.mood, say: () => '', shaders: st.shaders, quality: fast ? 0.35 : 0.5, noText: true, colori: tavolozza(tone, r).colori, liberta: liberta(chi) }
  const el = daTrattare(st, chi, r)
  let base: { el: NonNullable<typeof el>; sheet: Sheet } | null = null
  if (el) { const j = await T.prendiFoglio(el.workId).catch(() => null); if (j) base = { el, sheet: await ricostruisci(JSON.parse(j)) } }
  occhioPer(st, chi.id, await T.listWorks().catch(() => [] as Work[]))
  const pr = await ricercaElemento(st, r, chi, tctx, intention.word, base, log)
  if (!pr) return null
  const final = flatten(pr.sheet, 1), R = rasterize(final), f = measure(R), ps = patches(R)
  if (!st.codebook.length) { const s0 = seedCodebook(ps, r); st.codebook = s0.cb; st.codebookCounts = s0.counts }
  const nov = noveltyOf(st, f, histogram(st.codebook, ps)), progress = Math.min(1, learn(st.codebook, st.codebookCounts, ps) * 5)
  const id = uid()
  const work: Work = {
    id, day: st.day, createdAt: new Date().toISOString(), title: `ricerca · ${pr.tool}${base ? ` sul ${base.el.tool} di ${base.el.nome}` : ''} · «${pr.immagine}» (${pr.poetica})`, text: '', intention: { ...intention }, mood: st.mood, readings: [],
    gestures: pr.righe.map(x => ({ tool: x.tool, params: x.params, kept: x.kept, delta: x.delta })),
    visual: { features: f, words: histogram(st.codebook, ps), palette: palette(R), occhio: occhioDiRaster(R) },
    debate: { args: [], accepted: [], verdict: pr.tiene ? 'tiene' : 'scarta', verbale: [] }, interest: interestOf(st, nov, progress), progress, novelty: nov, kept: pr.tiene, image: '', tavola: 1, ragione: 'prima',
  } as Work
  const saved = await T.saveWork(work, final.toDataURL('image/png'))
  try { await T.riponiFoglio(saved.id, JSON.stringify(serializza(conMoti(pr.sheet, (alLavoro()?.mano.gusto ?? {}) as Record<string, number>)))) } catch (e) { log(`Cassetto: ${e instanceof Error ? e.message : e}`) }
  learnTools(st, [])
  if (pr.tiene) metti(st, { workId: saved.id, autore: chi.id, nome: chi.nome, tool: pr.tool, p: pr.p, poetica: pr.poetica, immagine: pr.immagine, voto: pr.voto, f: pr.f, giorno: st.day, genitori: pr.genitori, forma: pr.forma, usi: 0, v: pr.v })
  if (pr.tiene && vuole(chi.id, 0.5, r)) ama(st, chi.id, { ...pr.v, id: saved.id })
  log(`Messi da parte: ${messiDaParte(st).elementi.length} elementi di ${new Set(messiDaParte(st).elementi.map(e => e.autore)).size} mani.`)
  return saved
}
async function episodio(st: AgentState, r: () => number, hooks: DayHooks, intention: Intention, thread: string | null, readings: Reading[]): Promise<Work[]> {
  const Vm = preparaMani(st), regId = Vm ? scegliRegista(Vm as never, r) : null
  const tReg = regId ? prendiMano(st, regId, r) : null
  if (tReg) hooks.log(`La sequenza la cura ${tReg.chi.nome} (umore ${st.mood}, carattere ${tReg.chi.mano.firma.face}, tono ${tReg.chi.mano.firma.tone}): sceglie il linguaggio, il tono, l'ordine e chi fa ogni tavola.`)
  try { return await (agireOggi ?? sorgente(r)).agisce(tReg?.chi.id, 'regia', thread ?? intention.word, () => episodioCurato(st, r, hooks, intention, thread, readings, tReg), ws => ws.length ? ws.reduce((t, w) => t + (w.kept ? 1 : 0) + w.interest, 0) / ws.length : null) }
  finally { schedaAperta?.togli(); schedaAperta = null; esciScheda?.(); esciScheda = null; tReg?.togli() }
}
/** il tavolo della serie: il regista, i suoi amici più vicini e chi ha lavorato oggi (abitanti veri, con un corpo) */
function tavoloDiSerie(st: AgentState, r: () => number, tReg: Turno | null): { T: Tavolo; caratteri: Record<string, FaceId> } | null {
  const Va = vitaDi(st); if (!Va?.ab) return null
  const ab = Va.ab as Record<string, { corpo?: Parameters<typeof manoGeni>[0]; argomenti?: Record<string, number>; rel?: Record<string, { aff?: number }>; mano?: { firma?: { face?: string } } }>
  const vero = (x: string | undefined): x is string => !!x && /^c\d+-/.test(x) && !!ab[x]?.corpo
  const ids: string[] = []
  if (vero(tReg?.chi.id)) ids.push(tReg!.chi.id)
  for (const [id, x] of Object.entries(ab[tReg?.chi.id ?? '']?.rel ?? {}).sort((p, q) => (q[1].aff ?? 0) - (p[1].aff ?? 0)).slice(0, 3)) if (vero(id) && (x.aff ?? 0) > 0.2 && !ids.includes(id)) ids.push(id)
  for (const id of ((st as AgentState & { sedutiOggi?: string[] }).sedutiOggi ?? []).slice(-12).reverse()) { if (ids.length >= 6) break; if (vero(id) && !ids.includes(id)) ids.push(id) }
  if (!ids.length) return null
  const P = ids.map(id => ({ id, nome: nomeDi(st, id), geni: manoGeni(ab[id].corpo!) as unknown as Record<string, number>, interessi: ab[id].argomenti ?? {} }))
  const caratteri: Record<string, FaceId> = {}
  for (const id of ids) { const f = ab[id].mano?.firma?.face; if (f && Object.keys(FACES).includes(f)) caratteri[id] = f as FaceId }
  return { T: { P, regista: tReg?.chi.id, nome: id => nomeDi(st, id), verbale: [], r, st }, caratteri }
}
// lo stile della serie vale solo dentro la sequenza: si spegne comunque finisca
async function episodioCurato(st: AgentState, r: () => number, hooks: DayHooks, intention: Intention, thread: string | null, readings: Reading[], tReg: Turno | null): Promise<Work[]> {
  try { return await episodioCuratoDentro(st, r, hooks, intention, thread, readings, tReg) } finally { attivaStile(null) }
}
async function episodioCuratoDentro(st: AgentState, r: () => number, hooks: DayHooks, intention: Intention, thread: string | null, readings: Reading[], tReg: Turno | null): Promise<Work[]> {
  const log = hooks.log
  const N = Math.max(4, Math.min(20, hooks.episodio ?? 12))
  const F = getScuola(st)!.firma
  const cambiati = diversifica(st, r)
  if (cambiati.length) log(`Alcuni segni si somigliavano troppo: ${cambiati.join(', ')} ne hanno uno nuovo.`)
  // il tema della sequenza lo sceglie il regista: quello che Copibolo ha letto, o una cosa sua
  const temaReg = tReg ? parolaSua(st, tReg.chi.id, r) : null
  if (temaReg) log(`${tReg!.chi.nome} sceglie il tema: «${temaReg}».`)
  const plan = pianifica(st, r, N, temaReg ?? thread ?? intention.word, fraseDi, readings)
  // la redazione della città: se gli abitanti hanno deciso cosa dire fuori, la sequenza prende la forma del loro percorso
  // (una tappa per territorio, le strade tra l'uno e l'altro, la decisione dell'assemblea in fondo), con le loro voci
  { const P = (st as AgentState & { citta?: { palinsesto?: Palinsesto } }).citta?.palinsesto
    // esce quando è pronto; se è ora e non è finito, esce lo stesso con quello che c'è (lo dice)
    // esce solo quando è pronto: prima usciva anche a metà, e così ogni post era il giro della città
    if (P && !P.usato && P.tappe.length && P.stato === 'pronto') { P.stato = 'uscito'; P.progresso = 1; const X = schedeDaPalinsesto(P); plan.titolo = X.titolo; (plan as { schede: unknown[] }).schede = X.schede; P.usato = true; log(`La città ha deciso cosa dire: «${P.argomento}» (${P.perche}); racconta ${P.narratore.nome}, ${P.tappe.length} territori.`) } }
  // titolo e corpo di una scheda non dicono due volte la stessa cosa (sulla tavola si leggevano due righe uguali, una sull'altra)
  { const n = (t: string) => t.toLowerCase().replace(/[^a-zàèéìòù0-9]+/g, ' ').trim()
    for (const x of plan.schede as { titolo: string; corpo: string }[]) { const a = n(x.titolo ?? ''), b = n(x.corpo ?? ''); if (a.length > 12 && b.includes(a.slice(0, Math.min(a.length, 60)))) x.corpo = '' } }
  // il proposito: perché questo post esce e cosa chiede a chi lo guarda (dal manuale «Strumenti disobbedienti»). Dà la
  // domanda (seconda tavola e didascalia), il gesto (in testa alla didascalia) e la chiamata (l'ultima tavola)
  const argomento = plan.schede.find(x => x.ruolo === 'copertina')?.a ?? plan.d?.a ?? intention.word
  const prop = scegliProposito(st, r, [...new Set(plan.schede.flatMap(x => [x.a ?? '', x.b ?? '', ...String(x.titolo ?? '').toLowerCase().split(/[^a-zàèéìòù]+/)]).filter(w => w.length > 3))], argomento)
  { const S = plan.schede as { ruolo: string; titolo: string; corpo: string; a?: string }[]
    const i = S.findIndex((x, k) => k > 0 && ['domanda', 'parola', 'silenzio'].includes(x.ruolo))
    const dom = { ruolo: 'domanda', titolo: prop.domanda, corpo: '', a: argomento }
    if (i > 0) S[i] = dom; else if (S.length > 2) S.splice(1, 0, dom)
    plan.domanda = prop.domanda
    log(`Proposito: ${prop.nome} (${prop.perche}). La domanda: «${prop.domanda}»`) }
  // il regista mette in fila a modo suo: chi ama l'ordine tiene il filo, chi no lo scompiglia (la copertina resta in testa,
  // la chiamata in fondo)
  { const c = tReg ? vitaDi(st)?.ab[tReg.chi.id]?.corpo : undefined, S = plan.schede as unknown[]
    // (non più: un argomento rimescolato non si segue; chi non ama l'ordine lo mostra nella forma, non nella sequenza)
    void c; void S }
  const nEp = ((st as AgentState & { episodi?: unknown[] }).episodi?.length ?? 0) + 1
  // il linguaggio: lo sceglie (o lo inventa) per quello che sta dicendo
  const parole = [...new Set(plan.schede.flatMap(x => [x.a, x.b]).filter(Boolean) as string[])]
  const { L, perche: perL } = scegliLinguaggio(st, r, parole)
  // il tono: dal linguaggio, diverso dalle ultime sequenze
  const W = st as AgentState & { toniRecenti?: string[] }
  const tone = weighted(r, TONES, t => ((W.toniRecenti ?? []).slice(-3).includes(t.id) ? 0.15 : 1) * (L.toni.includes(t.id) ? 3 : 0.5) * (tReg && t.id === F.tone ? 5 : 1), 1) // il tono suo, il regista lo propone di più
  W.toniRecenti = [...(W.toniRecenti ?? []), tone.id].slice(-10)
  const { colori, armonia } = tavolozza(tone, r, L.armonie)
  // i suoi numeri, per i grafici: quanto crede alle premesse, quanto ha letto dei concetti
  const A = ensureAtlante(st)
  const dati = parole.slice(0, 10).map(w => ({ label: w, v: (A.concetti[w]?.frasi ?? 0) + (A.concetti[w]?.usi ?? 0) * 2 + 1 }))
  const tctx: ToolCtx = { r, tone, intention, mood: st.mood, say: () => pick(r, plan.schede.map(x => x.titolo).filter(Boolean)) ?? '', shaders: st.shaders, quality: hooks.fast ? 0.35 : 0.5, noText: true, tipoOk: L.tipo.immagine, colori, dati, preferiti: L.strumenti }
  // le follie: qualche salto dentro la sequenza (di più se è curioso, inquieto o giocoso)
  const pF = 0.12 + (st.temperature - 0.8) * 0.2 + (['curioso', 'inquieto', 'giocoso'].includes(st.mood) ? 0.1 : 0)
  let nF = 0
  // al più una follia per sequenza, mai sulla copertina né sulla chiusa: la serie resta una serie
  for (const [k, sc] of plan.schede.entries()) if (nF < 1 && k > 0 && k < plan.schede.length - 1 && sc.a && r() < pF * 0.6) { sc.follia = pick(r, r() < 0.7 ? L.follie : ['scala', 'ossessione', 'scambio', 'assenza', 'istruzione', 'grafico', 'inversione', 'caleido']); nF++ }
  log(`Sequenza ${nEp} in forma «${plan.forma}», linguaggio «${L.nome}», tono ${tone.label} (${armonia}). ${perL}`)
  log(`«${plan.titolo}», ${plan.schede.length} tavole.${plan.d ? ` Il ragionamento: ${plan.d.passi} passaggi, ci credo al ${Math.round(plan.d.conf * 100)}%.` : ` Niente da dedurre oggi: leggo${plan.lettura ? ` «${plan.lettura}»` : ''}.`}${nF ? ` Salti: ${plan.schede.filter(x => x.follia).map(x => x.follia).join(', ')}.` : ''}`)
  // la direzione della sequenza: un registro solo per tutte le sue tavole (una serie coerente), con la sua economia
  const dirS = direzioneDi(L)
  log(`Direzione della sequenza, dal linguaggio: ${dirS.nome} (${dirS.passi[0]}-${dirS.passi[1]} gesti per tavola dopo la scena, ${dirS.figure} figure, vuoto almeno ${Math.round(dirS.vuoto * 100)}%${dirS.trattamento ? ', un trattamento al massimo' : ', nessun trattamento'}).`)
  ;(st as AgentState & { ultimaDirezione?: string }).ultimaDirezione = dirS.id
  // il brief al tavolo: l'impalcatura pone le domande (caratteri, accento, economia, movimento, gabbia, sagoma, passaggio,
  // messaggio, idea), le menti sedute rispondono a giri finché nessuno si oppone. Al tavolo siede il regista, i suoi amici
  // e chi ha lavorato oggi; senza abitanti veri decide il bandito della bottega
  const TS = tavoloDiSerie(st, r, tReg)
  { const fr = (tReg?.chi.mano.firma.face ?? F.face) as FaceId
    const B = faiBrief({ L, tone, colori, display: (Object.keys(FACES).includes(fr) ? fr : F.face) as FaceId, caratteri: TS?.caratteri, titolo: plan.titolo, domanda: plan.domanda, parole, forma: plan.forma, vuoto: dirS.vuoto, trattamento: dirS.trattamento }, r,
      TS ? (dom, cosa, opz, aff) => decidi(TS.T, dom, cosa, opz, aff) : (dom, _c, opz) => scegliBraccio(st, dom, opz, r))
    B.menti = TS?.T.P.map(p => p.id)
    attivaStile(B); (st as AgentState & { ultimoBrief?: StileSerie }).ultimoBrief = B
    if (TS) { log(`Il brief si decide al tavolo: ${TS.T.P.map(p => p.nome).join(', ')}${tReg ? ` (apre ${tReg.chi.nome})` : ''}.`); for (const v of TS.T.verbale.splice(0)) log(`Brief al tavolo: ${v}`) }
    log(`Brief: «${B.messaggio}». Idea: ${B.idea}. ${B.perche.join('; ')}.`) }
  // la redazione siede al tavolo della serie, a monte: decide quanto i mondi delle tavole possono allontanarsi, e lo fa
  // valere mentre si fanno (non lasciando fuori dopo quello che non c'entra)
  const redazioneSerie = (() => { try { const Va = vitaDi(st), menti = (TS?.T.P.map(p => p.id) ?? []).filter(id => Va?.ab?.[id]?.corpo)
    if (!menti.length) return null
    const R = tolleranzaDi(menti.map(id => manoGeni(Va!.ab![id].corpo!) as unknown as Record<string, number>))
    log(`La redazione al tavolo della serie: i mondi delle tavole possono allontanarsi fino a ΔE ${Math.round(R.tolleranza)}.`)
    return R } catch { return null } })()
  // il motore di impaginazione del software: spento, salvo richiesta o se diventa un suo tratto. L'impaginazione e la
  // tipografia della tavola vengono dal libro (il linguaggio: le sue disposizioni, il suo carattere, la sua scala)
  const MO = st as AgentState & { motore?: { p: number } }
  const motoreSeq = ((typeof window !== 'undefined' && (window as unknown as { __motore?: boolean }).__motore) || r() < (MO.motore ??= { p: 0 }).p) ? (() => { const sp = sceltePer(L), stile = sp.stili[Math.floor(r() * sp.stili.length)]
    // le impaginazioni si alternano: mai due uguali di seguito (la serie è una sequenza di pagine, non la stessa ripetuta)
    // quelle che portano l'arte sono la regola; una sola pagina di solo testo (una citazione, un titolo gigante) è la pausa
    // tipografico mette l'arte in una fascia sottile: vale come pausa (una al più), non come regola
    const GRANDI = ['copertina', 'galleria', 'arte', 'diviso', 'manifesto', 'rivista', 'collage', 'cover', 'manuale']
    let conA = [...new Set(sp.lay.filter(x => CON_ARTE.has(x) && x !== 'tipografico'))]; if (conA.length < 2) conA = [...new Set([...conA, ...GRANDI.filter(x => !conA.includes(x)).sort(() => r() - 0.5).slice(0, 2 - conA.length)])]
    conA = conA.sort(() => r() - 0.5); const senza = [...new Set(sp.lay.filter(x => !CON_ARTE.has(x) || x === 'tipografico'))]
    const lay: string[] = [], pausa = senza.length && r() < 0.6 ? 2 + Math.floor(r() * 3) : -1
    for (let k = 0; k < 10; k++) { if (k === pausa) { lay.push(senza[Math.floor(r() * senza.length)]); continue }
      const c = (conA.length ? conA : ['copertina', 'galleria']).filter(x => x !== lay[lay.length - 1]); lay.push(c.find(x => !lay.includes(x)) ?? c[Math.floor(r() * c.length)] ?? 'copertina') }
    return { stile, lay, k: 0, stampa: stampaPer(stile, r) } })() : null
  if (motoreSeq) log(`Sequenza impaginata dal motore: stile ${motoreSeq.stile}, stampa ${motoreSeq.stampa}, impaginazioni ${motoreSeq.lay.join(', ')}.`)
  const Vs = vitaDi(st)
  // quello che vale per la tavola di adesso: il regista propone, chi la fa decide se seguirlo
  const detteSerie: string[] = []
  let Lcur = L, dirCur = dirS, tctxCur = tctx, coloriCur = colori
  const studio = async (s0: Sheet) => {
    const it: Intention = { ...intention, targets: {}, tools: [...strumentiDi(Lcur), 'materia', 'luce', 'shader', 'grana', 'filtro', 'traccia', 'taglia'] }
    if (schedaAperta) gustoInIntenzione(it, schedaAperta.chi.mano)
    // il copione del regista è un consiglio: chi fa la tavola lo segue o fa quanti gesti vuole lui
    const chi = schedaAperta?.chi ?? null, lib = liberta(chi), rompe = !!chi && vuole(chi.id, lib, r)
    const passi = passiForza ?? (rompe ? gestiDi(chi, r) : dirCur.passi[0] + Math.floor(r() * (dirCur.passi[1] - dirCur.passi[0] + 1)))
    if (passiForza == null && rompe && (passi < dirCur.passi[0] || passi > dirCur.passi[1])) log(`${chi!.nome} non segue il copione del regista: ${passi} gesti invece di ${dirCur.passi[0]}-${dirCur.passi[1]}.`)
    // la mano libera: chi fa la scheda decide ogni numero di ogni strumento col suo cervello (mind/mano-libera.ts)
    const res = await runStudio(st, r, s0, it, { ...tctxCur, liberta: lib, manoLibera: chi ? (t: string) => manoLiberaPer(chi.id, t, it.word ?? '', r) : undefined }, passi, undefined, dirCur)
    learnTools(st, res.effects)
    gestiCur.push(...res.gestures)
    return res.sheet
  }
  // il laboratorio: il banco comune, chi vota (con la sua cerchia di gusto), l'Effort di chi anima, cosa resta fuori
  const Bn = banco(st), effortAnima: Effort[] = [], fuori = new Set<string>(), lab: Record<string, number> = {}
  const votanti: Votante[] = Vs ? Object.entries(Vs.ab).filter(([, v]) => (v as { mano?: unknown; corpo?: unknown }).mano && (v as { corpo?: unknown }).corpo)
    .map(([id, v]) => ({ id, nome: nomeDi(st, id), mano: (v as { mano: { gusto: Record<string, number> } }).mano, curiosita: manoGeni(v.corpo!).curiosita })) : []
  const opereOcchi = await T.listWorks().catch(() => [] as Work[])
  if (votanti.length) log(`Laboratorio: ${votanti.length} al banco, cerchie di gusto ${[...new Set(votanti.map(cerchiaDi))].join(', ')}; sul banco ${Bn.pezzi.length} pezzi.`)
  const works: Work[] = []
  const epId = uid()
  // la musica si compone prima: così il reel può montare le tavole a tempo mentre le disegna
  const partitura0 = componi({ linguaggio: L.id, forma: plan.forma, scuro: tone.dark, conf: plan.d?.conf ?? 0.3, mood: st.mood, schede: plan.schede.map(x => ({ rel: x.rel, concetto: x.a, follia: x.follia, parole: `${x.titolo} ${x.corpo ?? ''}`.split(/\s+/).filter(Boolean).length })), seme: Math.floor(r() * 1e9) })
  const riuscite: number[] = []
  // per il reel le tavole restano smontate: si tengono i fogli con i loro livelli
  const fogli: Sheet[] = [], infoReel: { rel?: string; interesse: number }[] = [], idFogli: string[] = []
  let passiForza: number | null = null, gestiCur: Gesture[] = []
  // la memoria della sequenza: i pezzi già messi dentro, le frasi già dette, come sono venute le tavole (per non rifarle)
  const usatiSeq = new Set<string>(), detti: string[] = [], featSeq: { f: Record<string, number>; nome: string }[] = []
  // la regia nuova (PROGETTO-INTERVENTI): la pianta della tavola, scelta dall'occhio vero. Accesa; si spegne da st.regia2 o
  // window.__regia2 = { pianta: false } (e tutto torna come prima: sfoltire, occhio, testi per ultimi)
  const R2: Record<string, boolean> = { pianta: true, cantiere: true, ...((st as AgentState & { regia2?: Record<string, boolean> }).regia2 ?? {}), ...((typeof window !== 'undefined' && (window as unknown as { __regia2?: Record<string, boolean> }).__regia2) || {}) }
  const schemiSeq: import('./hands/pianta').Schema[] = []
  let motivoSerie: HTMLCanvasElement | undefined
  const attacco = (t: string) => t.toLowerCase().replace(/[«»"'’.,:;!?]/g, ' ').split(/\s+/).filter(Boolean).slice(0, 4).join(' ')
  for (let i = 0; i < plan.schede.length; i++) {
    passiForza = null; gestiCur = []
    if (hooks.shouldStop?.()) break
    if (schedaAperta) { schedaAperta.togli(); schedaAperta = null } // una tavola saltata a metà: la mano si posa
    esciScheda?.(); esciScheda = null
    const sc = plan.schede[i]
    let sheet: Sheet | undefined
    // chi fa questa tavola: una mano della cerchia del regista (amici, chi stima). Sceglie lei se stare nel tono, nel
    // carattere e nel linguaggio che il regista ha proposto, o se fare a modo suo (chi imita e chi vuole bene al regista lo
    // segue di più; chi insiste e chi ha un tono suo forte, meno)
    Lcur = L; dirCur = dirS; tctxCur = tctx; coloriCur = colori; let faceCur = F.face, proprio = false, parolaMia: string | null = null, fuoriTav = false
    if (tReg && Vs) {
      let aId = scegliAutore(Vs as never, r, { giornoAgente: st.day, cerchia: tReg.chi.id })
      // chi lavora da giorni a una ricerca con le mani ha qualcosa da mostrare: la tavola tocca più spesso a lui (una
      // tavola a testa per sequenza), e la costruisce attorno al suo disegno
      { const VA = Vs as unknown as { ab: Record<string, unknown>; arte?: { ricerche?: { chi: string; stato?: string; parti?: { img?: string }[] }[] } }
        const conDisegni = [...new Set((VA.arte?.ricerche ?? []).filter(R => R.stato === 'viva' && R.parti?.some(p => p.img)).map(R => R.chi))].filter(id => VA.ab[id] && !usatiSeq.has(`tavola:${id}`))
        if (conDisegni.length && (!aId || !conDisegni.includes(aId)) && r() < 0.65) { aId = conDisegni[Math.floor(r() * conDisegni.length)]; log(`La tavola tocca a ${nomeDi(st, aId)}: ci lavora da giorni, con le mani.`) }
        if (aId) usatiSeq.add(`tavola:${aId}`) }
      schedaAperta = aId ? prendiMano(st, aId, r) : null
      ;(esciScheda as ((e?: number) => void) | null)?.(); esciScheda = aId ? entraOra(aId, 'scheda', '') : null
      const sa = schedaAperta as Turno | null
      if (sa) {
        const c = Vs.ab[sa.chi.id]?.corpo, g = c ? manoGeni(c) : null, aff = Vs.ab[sa.chi.id]?.rel?.[tReg.chi.id]?.aff ?? 0
        const segue = vuole(sa.chi.id, 0.2 + (g?.imitazione ?? 0.5) * 0.4 + Math.max(0, aff) * 0.4 - (g?.ostinazione ?? 0.5) * 0.3, r)
        if (segue) log(`La tavola la fa ${sa.chi.nome}, nel tono del regista.`)
        else {
          // a modo suo, ma dentro la cornice della serie: il linguaggio (il suo book: toni, armonie, caratteri, impaginazione)
          // resta quello deciso al tavolo. Il suo tono, se il linguaggio lo prevede; se no, il tono del linguaggio più
          // vicino al suo. Il carattere resta quello del brief. Uscire dal linguaggio è una rottura rara e dichiarata
          const tSuo = TONES.find(t => t.id === sa.chi.mano.firma.tone) ?? tone
          const ammessi = TONES.filter(t => Lcur.toni.includes(t.id))
          const t2 = ammessi.includes(tSuo) ? tSuo : ammessi.length ? ammessi.slice().sort((a, b) => dEcol(labCol(a.bg), labCol(tSuo.bg)) - dEcol(labCol(b.bg), labCol(tSuo.bg)))[0] : tone
          if (r() < 0.08 * (0.5 + (sa.chi.mano.sa.linguaggi ?? 0))) { Lcur = scegliLinguaggio(st, r, [sc.a ?? intention.word].filter(Boolean) as string[]).L; dirCur = direzioneDi(Lcur); log(`${sa.chi.nome} rompe la cornice: esce dal linguaggio della serie, «${Lcur.nome}».`) }
          // il suo tono, se sta nel mondo della serie; se ne esce troppo, la redazione lo tiene nel tono del regista
          const lontano = redazioneSerie ? dEcol(labCol(t2.bg), labCol(tone.bg)) : 0, t3 = redazioneSerie && lontano > redazioneSerie.tolleranza ? tone : t2
          if (t3 !== t2) log(`La redazione: il tono di ${sa.chi.nome} (${t2.id}) è lontano dal mondo della serie (ΔE ${Math.round(lontano)}): la fa a modo suo, nel tono della serie.`)
          coloriCur = tavolozza(t3, r, Lcur.armonie).colori
          tctxCur = { ...tctx, tone: t3, colori: coloriCur, tipoOk: Lcur.tipo.immagine, preferiti: Lcur.strumenti }
          faceCur = F.face
          // a modo suo vuol dire anche l'immagine: progetta lui soggetto e metodo, a volte partendo da una parola sua
          proprio = true; parolaMia = parolaSua(st, sa.chi.id, r)
          log(`La tavola la fa ${sa.chi.nome}, a modo suo dentro il linguaggio «${Lcur.nome}»: tono ${t3.label}${t3 !== tSuo ? ` (il suo sarebbe ${tSuo.label})` : ''}, carattere della serie ${faceCur}; progetta da sé il soggetto${parolaMia ? `, pensando a «${parolaMia}»` : ''}.`)
        }
      }
    }
    const saL = schedaAperta as Turno | null
    let att: Attivita | null = null, perAtt = '', genitori: string[] = [], scL = sc
    let itCur: { it: Intenzione; strumenti: string[] } | null = null // l'intenzione e la procedura dell'opera, per il registro dei fatti
    if (saL) {
      const a = scegliAttivita(Bn, saL.chi, r, { i, N: plan.schede.length, ruolo: sc.ruolo, prima: !works.length, giorno: st.day, messi: puoComporre(st, usatiSeq) ? messiDaParte(st).elementi.filter(e => !usatiSeq.has(e.workId)).length : 0 }); att = a.att; perAtt = a.perche
      // la tavola composta dalla grammatica è la strada di tutti i giorni: il collage di elementi messi da parte e la
      // correzione del pezzo di un altro restano, ma rari (portano sulla tavola molte cose diverse, impastate)
      if ((att === 'componi' || att === 'correggi') && r() > 0.2) { perAtt = `${perAtt}; ma oggi si fa la tavola composta`; att = 'forgia' }
      lab[att] = (lab[att] ?? 0) + 1
      if (att === 'forgia') { passiForza = 1 + Math.floor(r() * 2); scL = { ...sc, corpo: '' } }
      else if (att === 'interroga') { const m = parolaSua(st, saL.chi.id, r), fr = fraseSua(st, saL.chi.id, r); if (m && sc.a && m !== sc.a) scL = { ...sc, titolo: `E se ${sc.a} fosse ${m}?`, corpo: fr ?? sc.corpo }; else if (fr) scL = { ...sc, corpo: fr } }
      else if (att === 'anima') effortAnima.push(effortDi(saL.chi))
      else if (att === 'correggi') passiForza = 2 + Math.floor(r() * 3)
      else if (att === 'componi') passiForza = 2 + Math.floor(r() * 2) // la composizione è fatta: una finitura che la lega (materia, luce, grana)
      // una frase che la sequenza ha già detto (anche solo lo stesso attacco) non si ripete: chi fa la tavola ne mette una sua
      if (scL.titolo && detti.includes(attacco(scL.titolo))) {
        const fr = fraseSua(st, saL.chi.id, r), m = parolaMia ?? parolaSua(st, saL.chi.id, r)
        const nuovo = fr && !detti.includes(attacco(fr)) ? fr : m && sc.a && m !== sc.a ? `E se ${sc.a} fosse ${m}?` : ''
        log(`${saL.chi.nome}: «${scL.titolo.slice(0, 50)}…» l'ha già detto la sequenza${nuovo ? `; scrive invece «${nuovo.slice(0, 60)}»` : '; lascia la tavola senza titolo'}.`)
        scL = { ...scL, titolo: nuovo, corpo: nuovo === fr ? '' : scL.corpo }
      }
      log(`Al banco ${saL.chi.nome}: ${att} — ${perAtt}${att === 'anima' ? ` (Effort ${descriviEffort(effortDi(saL.chi))})` : ''}${scL !== sc && att === 'interroga' ? `: «${scL.titolo}»` : ''}.`)
    }
    // correggere: si riprende un pezzo di un altro (l'ultimo della sequenza), si guarda e si rimette mano
    if (att === 'correggi' && saL) {
      const base = [...Bn.pezzi].reverse().find(p => p.autore !== saL.chi.id && p.giorno === st.day)
      const j = base ? await T.prendiFoglio(base.workId).catch(() => null) : null
      if (base && j && !usatiSeq.has(base.workId)) { try { const b0 = await ricostruisci(JSON.parse(j)); sheet = await rendiScheda(st, r, scL, i + 1, plan.schede.length, nEp, tctxCur, faceCur, { studio, colori: coloriCur, L: Lcur, chi: saL.chi, log, base: b0 }); genitori = [base.workId]; usatiSeq.add(base.workId); log(`${saL.chi.nome} corregge il pezzo di ${base.nome} (${base.tipo}): ne tiene le immagini, ci rimette le mani con ${gestiCur.length} gesti e ci scrive la sua tavola.`) } catch (e) { log(`Correzione saltata: ${e instanceof Error ? e.message : e}`) } }
      else att = 'forgia'
    }
    // comporre: dai messi da parte, elementi di mani diverse, in una struttura; poi i testi della scheda e una finitura
    if (att === 'componi' && saL) {
      try {
        const cp = await componiElementi(st, r, saL.chi, tctxCur, usatiSeq, async id => { const j = await T.prendiFoglio(id).catch(() => null); return j ? ricostruisci(JSON.parse(j)) : null }, log)
        if (cp) {
          sheet = await rendiScheda(st, r, scL, i + 1, plan.schede.length, nEp, tctxCur, faceCur, { studio, colori: coloriCur, L: Lcur, chi: saL.chi, log, base: cp.base })
          for (const e of cp.usati) { genitori.push(e.workId); usatiSeq.add(e.workId) }
          gestiCur.unshift({ tool: `componi:${cp.struttura}`, params: { perche: cp.perche }, kept: true, delta: 0 })
        } else att = 'forgia'
      } catch (e) { log(`Composizione saltata: ${e instanceof Error ? e.message : e}`); att = 'forgia' }
    }
    // la radice dell'immagine: un'intenzione di chi fa la tavola e la sua procedura; la tavola ci mette sopra le parole
    if (!sheet && saL && r() < 0.85) {
      try {
        occhioPer(st, saL.chi.id, opereOcchi)
        const it = immagina(st, r, saL.chi, [sc.a ?? '', sc.b ?? '', parolaSua(st, saL.chi.id, r) ?? '', ...paroleCitta(st, saL.chi.id, r), ...(sc.catena ?? []), ...parole.slice(0, 8)])
        // i colori dell'immagine sono quelli della cornice (la tavolozza del linguaggio e del tono della tavola); quelli delle
        // immagini che ama entrano solo come rottura
        if (!(r() < 0.1)) it.colori = coloriCur.slice(); else { fuoriTav = true; log(`${saL.chi.nome} porta i colori delle immagini che ama, fuori dalla tavolozza.`) }
        const op = await opera(st, r, saL.chi, { ...tctxCur, colori: it.colori }, it, log)
        if (op) { sheet = await rendiScheda(st, r, scL, i + 1, plan.schede.length, nEp, tctxCur, faceCur, { colori: it.colori, L: Lcur, chi: saL.chi, log, base: op.sheet }); itCur = { it, strumenti: [...new Set(op.passi.map(p => p.tool.split(':')[0]))] }; gestiCur.push({ tool: 'intenzione', params: { perche: it.idea }, kept: true, delta: 0 }, ...op.passi) }
      } catch (e) { log(`Opera saltata: ${e instanceof Error ? e.message : e}`) }
    }
    if (!sheet) {
      const chiS = (schedaAperta as Turno | null)?.chi ?? tReg?.chi ?? null
      const fa = (prop: boolean) => rendiScheda(st, r, scL, i + 1, plan.schede.length, nEp, tctxCur, faceCur, { studio: sc.ruolo === 'parola' && r() < 0.5 ? undefined : studio, colori: coloriCur, L: Lcur, chi: chiS, log, proprio: prop, parola: parolaMia })
      try { sheet = await fa(proprio) } catch (e) { log(`Tavola ${i + 1} saltata: ${e instanceof Error ? e.message : e}`); continue }
      // il discernimento: chi l'ha fatta la guarda. Se non è come la vuole lui, o somiglia troppo a una tavola già fatta
      // nella sequenza, la rifà (a modo suo) e tiene quella che gli piace di più. Chi cerca il nuovo è più severo
      const cS = saL ? Vs?.ab[saL.chi.id]?.corpo : undefined
      if (saL && cS) {
        const gN = manoGeni(cS), gu = saL.chi.mano.gusto as Record<string, number>
        const giudica = (x: Sheet) => {
          const f = measure(rasterize(flatten(x, 1))) as unknown as Record<string, number>
          const ks = Object.keys(gu).filter(k => typeof f[k] === 'number')
          // lo guarda con il suo occhio (le immagini che ama), se ce l'ha; se no con le misure del gusto
          const oS = occhioPer(st, saL.chi.id, opereOcchi), vv = oS?.amate.length ? visto(st, x, intention).v : null
          const piace = vv ? piaceA(oS, vv) : 1 - ks.reduce((a, k) => a + Math.abs(f[k] - gu[k]), 0) / Math.max(1, ks.length)
          const buona = vv ? loSceglie(oS, vv, 0.45 + 0.3 * gN.ostinazione).si : piace >= 0.62 + 0.2 * gN.ostinazione
          const dista = (a: Record<string, number>, b: Record<string, number>) => { const k2 = Object.keys(a).filter(k => typeof b[k] === 'number' && typeof a[k] === 'number'); return k2.reduce((t, k) => t + Math.abs(a[k] - b[k]), 0) / Math.max(1, k2.length) }
          const vic = featSeq.map(y => ({ d: dista(f, y.f), nome: y.nome })).sort((a, b) => a.d - b.d)[0]
          return { piace, buona, d: vic?.d ?? 1, come: vic?.nome ?? '', voto: piace + Math.min(0.3, vic?.d ?? 0.3) * (1 + 2 * gN.novita) }
        }
        const g1 = giudica(sheet), soglia = 0.05 + 0.1 * gN.novita
        if (g1.d < soglia || !g1.buona) {
          log(`${saL.chi.nome} la guarda: la trova riuscita al ${Math.round(g1.piace * 100)}%${g1.d < soglia ? `, somiglia troppo a quella di ${g1.come} (distanza ${g1.d.toFixed(3)})` : ''}. La rifà a modo suo.`)
          try {
            const pm = parolaMia; parolaMia = parolaMia ?? parolaSua(st, saL.chi.id, r)
            const s2 = await fa(true), g2 = giudica(s2)
            parolaMia = pm
            if (g2.voto > g1.voto) { sheet = s2; log(`Tiene la seconda (riuscita al ${Math.round(g2.piace * 100)}%, distanza ${g2.d.toFixed(3)}).`) }
            else log(`Tiene la prima: la seconda è meno riuscita (${Math.round(g2.piace * 100)}%).`)
          } catch { /* resta la prima */ }
        } else log(`${saL.chi.nome} la guarda e la tiene: riuscita al ${Math.round(g1.piace * 100)}%, distanza dalle altre ${g1.d === 1 ? '—' : g1.d.toFixed(3)}.`)
      }
      // il redattore: se la tavola ha difetti che un designer non lascerebbe passare (non si legge, esce dai margini, i testi
      // si pestano, troppi caratteri o livelli) si rifà, al più due volte, e si tiene la migliore per redazione
      { const R = (x: Sheet) => { const rd = redattore(x, measure(rasterize(flatten(x, 0.5)))); return TS ? giudicaInsieme(TS.T, rd) : rd }
        let R1 = R(sheet)
        for (let k = 0; k < 2 && (R1.duri.length || R1.qualita < 0.45); k++) {
          log(`Il redattore la ferma (qualità ${R1.qualita.toFixed(2)}): ${[...R1.duri, ...R1.difetti].slice(0, 3).join('; ')}. Si rifà.`)
          try { const s2 = await fa(proprio), R2 = R(s2)
            if (R2.qualita > R1.qualita) { sheet = s2; R1 = R2; log(`Il redattore tiene la nuova (qualità ${R2.qualita.toFixed(2)}).`) } else log(`Il redattore tiene la precedente (la nuova: ${R2.qualita.toFixed(2)}).`) } catch { break } }
        if (!R1.duri.length) log(`Il redattore la passa: qualità ${R1.qualita.toFixed(2)}${R1.difetti.length ? ` (${R1.difetti.slice(0, 2).join('; ')})` : ''}.`) }
    }
    // stratificare: dentro la tavola i pezzi degli altri, sotto i testi, con la trasparenza e il modo di fondersi del suo gusto
    if (att === 'stratifica' && saL) {
      const TXT0 = (l: Sheet['layers'][number]) => !!l.meta?.text || /testo|tipografia|etichette|firma|piastra/.test(l.kind)
      const presi: string[] = [], dove: string[] = []
      for (const p of pezziDaStratificare(Bn, saL.chi, r, 1 + Math.floor(r() * 3), usatiSeq)) {
        // la tavola regge tante figure quante dice il linguaggio: quando ci sono, i pezzi degli altri non entrano più
        if (sheet.layers.filter(l => !TXT0(l) && l.kind !== 'fondo' && !ePagina(sheet!, l)).length >= dirS.figure) { if (!presi.length) log(`${saL.chi.nome} non stratifica: la tavola ha già le ${dirS.figure} figure che il linguaggio regge.`); break }
        const j = await T.prendiFoglio(p.workId).catch(() => null); if (!j) continue
        try {
          // le figure dell'altro (non i suoi trattamenti a tutta pagina), scontornate: entrano come inchiostri, non come fogli
          const s2 = await ricostruisci(JSON.parse(j)), cand = s2.layers.filter(l => !TXT0(l) && l.kind !== 'fondo' && !ePagina(s2, l)).slice(-2)
          const pelle = s2.layers.filter(l => ePagina(s2, l) && l.kind !== 'fondo').slice(-1)
          if (!cand.length && !pelle.length) continue
          const g = saL.chi.mano.gusto, k = sheet.layers.findIndex(TXT0), at = k < 0 ? sheet.layers.length : k
          const inchiostro = (tone.dark ? 'screen' : 'multiply') as Sheet['layers'][number]['blend']
          const nuovi: Sheet['layers'] = []
          for (const l of cand) { const cv = scontorna(l.canvas, s2.bg, 0) ?? l.canvas
            const nl = { ...l, canvas: cv, genera: undefined, id: uid(), alpha: Math.min(1, l.alpha) * (0.55 + 0.45 * (g.densita ?? 0.5)), blend: (g.contrasto ?? 0.5) > 0.7 && r() < 0.4 ? 'source-over' as const : inchiostro }
            // dove: guardando quello che c'è (accanto, in parte sopra, allineato, nel vuoto), non spostato a caso
            const P2 = posaRispetto({ ...sheet, layers: [...sheet.layers, ...nuovi] }, nl, g as Record<string, number>, r); nl.x = P2.x; nl.y = P2.y; dove.push(`${l.kind} ${P2.detto}`)
            nuovi.push(nl) }
          // la sua grana, la sua luce: su tutta la tavola, allineata, morbida (lega quello che c'è invece di coprirlo)
          if (pelle.length && r() < 0.3 + 0.5 * Math.max(g.rumore ?? 0.4, g.superfici ?? 0.4)) for (const l of pelle) nuovi.push({ ...l, id: uid(), x: 0.5, y: 0.5, rot: 0, alpha: Math.min(0.7, l.alpha) * 0.6, blend: /grana|materia/.test(l.kind) ? 'overlay' : /retino|dither/.test(l.kind) ? 'multiply' : 'soft-light' })
          if (!nuovi.length) continue
          sheet.layers.splice(at, 0, ...nuovi)
          genitori.push(p.workId); usatiSeq.add(p.workId); usatiSeq.add(`a:${p.autore}`); presi.push(`${p.tipo} di ${p.nome}`)
        } catch { /* pezzo illeggibile */ }
      }
      if (presi.length) { gestiCur.push({ tool: 'stratifica', params: { pezzi: presi.join('; ') }, kept: true, delta: 0 }); log(`${saL.chi.nome} stratifica: ${presi.join(', ')}${dove.length ? ` (${dove.join('; ')})` : ''}.`) }
    }
    // intonare: i generatori hanno i loro colori; le immagini che escono dal mondo di colore della serie ci vengono portate
    // dentro tenendone la luce (hands/intona). Non quando chi la fa ha scelto di portare i colori suoi (la rottura)
    if (sheet && !fuoriTav) try {
      const { intona } = await import('./hands/intona'), tC = (tctxCur as { tone?: { bg: string; ink: string } }).tone ?? tone
      const I = intona(sheet, coloriCur, { tolleranza: redazioneSerie?.tolleranza, carta: tC.bg, inchiostro: tC.ink })
      if (I.note.length) { sheet = I.s; log(`Intonata nella tavolozza della serie: ${I.note.join('; ')}.`) }
    } catch { /* resta com'è */ }
    // il disegno dell'atelier: se chi fa la tavola ha lavorato con le mani a un soggetto (la sua ricerca, rifatta giorno
    // dopo giorno), la tavola si costruisce attorno a quel disegno: grande, quasi al centro, sopra il resto e sotto i testi;
    // il resto della tavola (campi, pezzi degli altri) gli fa da fondo. Lo mette il disegno migliore, non sempre lo stesso
    if (saL) {
      type RicA = { chi: string; tema: string; stato?: string; ultimo: number; parti?: { nome: string; img?: string; voto?: number; idee?: { mezzo?: string }[] }[] }
      const VaA = Vs as unknown as { arte?: { ricerche?: RicA[] } } | null
      const mie = (VaA?.arte?.ricerche ?? []).filter(R => R.chi === saL.chi.id && R.parti?.some(p => p.img && !usatiSeq.has(`atelier:${R.chi}:${R.tema}:${p.nome}`))).sort((a, b) => b.ultimo - a.ultimo)
      if (!mie.length) log(`(atelier: ${saL.chi.nome} non ha disegni suoi da mettere; ricerche nella città: ${(VaA?.arte?.ricerche ?? []).length})`)
      // solo disegni veri: non le scritte né le deduzioni, e non le sagome piatte (un ottagono pieno, un quadrato di un
      // colore solo): scontornati dalla loro carta, devono avere dentro segni e toni (hands/sagoma: disegnoUtile)
      const { disegnoUtile } = await import('./hands/sagoma')
      const candA = mie.flatMap(R => (R.parti ?? []).filter(q => q.img && !['testo', 'deduzione'].includes(q.idee?.[q.idee.length - 1]?.mezzo ?? '') && !usatiSeq.has(`atelier:${R.chi}:${R.tema}:${q.nome}`)).map(q => ({ R, q })))
        .sort((a, b) => (b.q.voto ?? 0) - (a.q.voto ?? 0)).slice(0, 4)
      let scartatiA = 0
      for (const { R: RA, q: pA } of candA) {
        const im = await new Promise<HTMLImageElement | null>(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = pA.img! })
        if (!im) continue
        const c0 = document.createElement('canvas'); c0.width = im.width; c0.height = im.height; c0.getContext('2d')!.drawImage(im, 0, 0)
        const c = disegnoUtile(c0, tone.bg); if (!c) { scartatiA++; continue }
        const TXT1 = (l: Sheet['layers'][number]) => !!l.meta?.text || /testo|tipografia|etichette|firma|piastra/.test(l.kind)
        const k = sheet.layers.findIndex(TXT1), at = k < 0 ? sheet.layers.length : k
        // dove: fuori dalla zona che la regia della pagina ha lasciato ai testi; più piccolo se c'è già una composizione
        const ZL = ((sheet as Sheet & { testiRicetta?: { stile?: { zona?: { x0: number; y0: number; x1: number; y1?: number } } } }).testiRicetta?.stile?.zona)
        const ZT = sheet.layers.map(l => (l as { genera?: { p?: { imp?: { zonaTesto?: { x0: number; y0: number; x1: number; y1: number } } } } }).genera?.p?.imp?.zonaTesto).find(Boolean)
          ?? (ZL ? { x0: ZL.x0, y0: ZL.y0, x1: ZL.x1, y1: ZL.y1 ?? Math.min(0.96, ZL.y0 + 0.3) } : undefined)
        let fx = 0.5 + (r() - 0.5) * 0.12, fy = 0.46 + (r() - 0.5) * 0.08
        if (ZT) { const cx = (ZT.x0 + ZT.x1) / 2, cy = (ZT.y0 + ZT.y1) / 2, larga = ZT.x1 - ZT.x0 > 0.7
          if (larga) fy = cy > 0.5 ? Math.max(0.3, ZT.y0 / 2) : Math.min(0.7, (1 + ZT.y1) / 2); else fx = cx < 0.5 ? (1 + ZT.x1) / 2 : ZT.x0 / 2 }
        const sc = ZT ? 0.4 + r() * 0.14 : 0.5 + r() * 0.16
        sheet.layers.splice(at, 0, { id: uid(), kind: 'disegno', canvas: c, x: fx, y: fy, scale: sc, rot: (r() - 0.5) * 0.06, alpha: 1, blend: tone.dark ? 'screen' : 'multiply' })
        usatiSeq.add(`atelier:${RA.chi}:${RA.tema}:${pA.nome}`)
        gestiCur.push({ tool: 'disegno', params: { soggetto: pA.nome, ricerca: RA.tema }, kept: true, delta: 0 })
        log(`${saL.chi.nome} costruisce la tavola attorno al suo disegno: ${pA.nome}, dalla ricerca su «${RA.tema}»${ZT ? ', fuori dalla zona dei testi' : ''}.`)
        break
      }
      if (scartatiA) log(`(atelier: ${scartatiA} disegni di ${saL.chi.nome} lasciati fuori: sagome piatte, senza segni dentro)`)
    }
    // da qui in poi si lavora l'immagine: i testi della scheda escono dalla tavola e tornano per ultimi (più sotto), così
    // la seduta e lo sfoltire non rimpiccioliscono le figure per far posto a testi che poi si rimettono comunque
    let riservaT: { x0: number; y0: number; x1: number; y1: number }[] = []
    let sedutiCur: { id: string; nome: string }[] = []
    let sedutiPieni: import('./hands/seduta').Seduto[] = [], pezziCur: import('./hands/seduta').Pezzo[] = []
    { const RT0 = (sheet as Sheet & { testiRicetta?: import('./mind/episodio').RicettaTesti }).testiRicetta
      if (RT0 && !motoreSeq) { const loro = new Set(RT0.ids), base = new Set(RT0.base)
        // il posto dei testi resta riservato: dove stavano (le loro scatole, non le pagine intere) o la zona del linguaggio
        { const { scatola } = await import('./hands/posa'), Z = (RT0.stile as { zona?: { x0: number; y0: number; x1: number; y1?: number } }).zona
          riservaT = sheet.layers.filter(l => loro.has(l.id) && !/piastra|fascia/.test(l.kind)).map(l => scatola(sheet!, l)).filter(b => (b.x1 - b.x0) * (b.y1 - b.y0) < 0.45)
          if (!riservaT.length && Z) riservaT = [{ x0: Z.x0, y0: Z.y0, x1: Z.x1, y1: Z.y1 ?? Math.min(0.96, Z.y0 + 0.3) }] }
        sheet = Object.assign({ ...sheet, layers: sheet.layers.filter(l => !(loro.has(l.id) || (!base.has(l.id) && /piastra|fascia/.test(l.kind)))) }, { testiRicetta: RT0 }) } }
    // la seduta: la tavola si calcola discutendo. Siedono chi l'ha fatta, i suoi amici e chi ricerca gli stessi temi; ognuno
    // porta i suoi lavori dell'atelier e dice perché li ha fatti così; poi, coi metri della città pesati dal proprio gusto,
    // si nominano i difetti, si propongono mosse, si provano davvero e si tengono solo se nessuno le rifiuta (hands/seduta)
    if (saL) try {
      type RicS = { chi: string; tema: string; desiderio?: string; stato?: string; parti?: { nome: string; img?: string; voto?: number; idee?: { mezzo?: string }[] }[] }
      const VS = Vs as unknown as { ab: Record<string, { corpo?: Parameters<typeof manoGeni>[0]; rel?: Record<string, { aff?: number }> }>; arte?: { ricerche?: RicS[] } }
      const RS = (VS.arte?.ricerche ?? []).filter(R => R.stato === 'viva'), mio = RS.find(R => R.chi === saL.chi.id)
      const ids = [saL.chi.id, ...Object.entries(VS.ab[saL.chi.id]?.rel ?? {}).filter(([id, x]) => (x.aff ?? 0) > 0.2 && /^c\d+-/.test(id) && VS.ab[id]?.corpo).sort((a, b) => (b[1].aff ?? 0) - (a[1].aff ?? 0)).slice(0, 2).map(([id]) => id),
        ...RS.filter(R => R.chi !== saL.chi.id && (R.tema === mio?.tema || R.tema === (sc.a ?? intention.word)) && VS.ab[R.chi]?.corpo).slice(0, 2).map(R => R.chi)]
      const seduti = [...new Set(ids)].map(id => ({ id, nome: nomeDi(st, id), geni: (VS.ab[id]?.corpo ? manoGeni(VS.ab[id].corpo!) : {}) as Record<string, number>, tema: RS.find(R => R.chi === id)?.tema }))
      const carica = (src: string) => new Promise<HTMLCanvasElement | null>(ok => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d')!.drawImage(i, 0, 0); ok(c) }; i.onerror = () => ok(null); i.src = src })
      sedutiCur = seduti.map(p => ({ id: p.id, nome: p.nome }))
      sedutiPieni = seduti
      const pezzi: import('./hands/seduta').Pezzo[] = []
      for (const p of seduti) { const R = RS.find(x => x.chi === p.id), q = R?.parti?.filter(x => x.img && !['testo', 'deduzione'].includes(x.idee?.[x.idee.length - 1]?.mezzo ?? '')).sort((a, b) => (b.voto ?? 0) - (a.voto ?? 0))[0]; if (!R || !q?.img) continue
        const cv = await carica(q.img); if (cv) pezzi.push({ id: `${R.chi}:${R.tema}:${q.nome}`, chi: R.chi, tema: R.tema, parte: q.nome, cv, perche: `porto ${q.nome} della mia ricerca su «${R.tema}», fatto ${q.idee?.[q.idee.length - 1]?.mezzo === 'shader' ? 'con uno shader' : q.idee?.[q.idee.length - 1]?.mezzo === 'disegno' ? 'a mano' : 'a parole'}${R.desiderio ? `, perché ${R.desiderio.replace(/^./, x => x.toLowerCase())}` : ''}.` }) }
      pezziCur = pezzi
      if (seduti.length >= 2) {
        const { seduta } = await import('./hands/seduta'), { gusto: gustoC } = await import('./eyes/gusto')
        const SF = st as AgentState & { facilitatori?: string[] }
        const S2 = seduta({ tavola: sheet, seduti, pezzi, r, gusto: f => gustoC(st, f), facilitatori: SF.facilitatori, carta: tone.bg })
        sheet = S2.tavola; SF.facilitatori = [...(SF.facilitatori ?? []), S2.facilitatore].slice(-6)
        const SO = st as AgentState & { sedutiOggi?: string[] }; SO.sedutiOggi = [...new Set([...(SO.sedutiOggi ?? []).slice(-40), ...seduti.map(p => p.id)])]
        for (const v of S2.verbale) log(`Seduta (${i + 1}): ${v}`)
        gestiCur.push({ tool: 'seduta', params: { seduti: seduti.map(p => p.nome).join(', '), prima: +S2.prima.toFixed(2), dopo: +S2.dopo.toFixed(2) }, kept: true, delta: S2.dopo - S2.prima })
      }
    } catch (e) { log(`Seduta (${i + 1}): ${e instanceof Error ? e.message : e}`) }
    // anche quello che è entrato in seduta (i pezzi degli altri, coi loro colori) passa dai colori della serie
    if (sheet && !fuoriTav) try {
      const { intona } = await import('./hands/intona'), tC = (tctxCur as { tone?: { bg: string; ink: string } }).tone ?? tone
      const I = intona(sheet, coloriCur, { tolleranza: redazioneSerie?.tolleranza, carta: tC.bg, inchiostro: tC.ink })
      if (I.note.length) { sheet = I.s; log(`Intonata dopo la seduta: ${I.note.join('; ')}.`) }
    } catch { /* resta com'è */ }
    // la pianta: chi fa la tavola ne disegna l'intero con i materiali che ci sono, prova più piante (schemi del suo linguaggio,
    // le sue ossessioni, qualche rottura) e l'occhio vero sceglie quella più vicina alle tavole di riferimento (hands/pianta)
    let pianificata = false
    const scenaPrimaPianta = sheet
    if (R2.pianta && !motoreSeq) try {
      const RTp = (sheet as Sheet & { testiRicetta?: import('./mind/episodio').RicettaTesti }).testiRicetta
      const P2 = await import('./hands/pianta'), tP = ((tctxCur as { tone?: typeof tone }).tone ?? tone)
      const OS = st as AgentState & { ossessioni?: Record<string, import('./hands/pianta').Ossessione> }
      OS.ossessioni ??= {}
      const oss = saL ? OS.ossessioni[saL.chi.id] ??= P2.ossessioneDi(saL.chi.id, saL.chi.mano.gusto as Record<string, number>) : undefined
      // la redazione dei testi: le parole della tavola si studiano. Tutta la città, in sottosquadre (lettori in biblioteca,
      // cercatori fuori, scrittori al tavolo), porta materiale vero sul tema della tavola, e tutti votano il testo (mind/redazioneTesti)
      let testiRed: { titolo: string; corpo?: string; fonte?: string } | null = null
      const T0 = RTp ? RTp.testi : { titolo: scL.titolo, corpo: scL.corpo }
      if (R2.redazione !== false && (T0.titolo || scL.titolo)) try {
        const RD = await import('./mind/redazioneTesti'), BB = await import('./mind/biblioteca')
        const VB = Vs as unknown as { biblioteca?: import('./mind/biblioteca').Biblioteca; ab?: Record<string, { corpo?: Parameters<typeof manoGeni>[0] }>; giorno?: number } | null
        if (VB) {
          const Bb = VB.biblioteca ??= BB.nuovaBiblioteca(), ab = VB.ab ?? {}
          const chiR = Object.keys(ab).filter(id => ab[id]?.corpo).map(id => ({ id, nome: nomeDi(st, id), geni: manoGeni(ab[id].corpo!) as unknown as Record<string, number> }))
          const nomiAb = new Set(chiR.flatMap(x => x.nome.toLowerCase().split(/\s+/)))
          const RS = st as AgentState & { vociUsate?: string[]; formeTesti?: string[] }, usate = new Set(RS.vociUsate ?? [])
          const ER = await RD.redazione({ B: Bb, chi: chiR, tema: RD.temaDi({ titolo: T0.titolo || scL.titolo, corpo: T0.corpo ?? scL.corpo, a: sc.a, b: sc.b, parola: intention.word }, nomiAb), usate, r, giorno: VB.giorno ?? 0, nome: id => nomeDi(st, id), recenti: (RS.formeTesti ?? []).slice(-4) })
          if (ER && ER.materiale >= 0) { testiRed = ER.testi; if (ER.forma) RS.formeTesti = [...(RS.formeTesti ?? []), ER.forma].slice(-12); if (ER.voce) { RS.vociUsate = [...(RS.vociUsate ?? []), ER.voce].slice(-120) } }
          for (const x of ER?.verbale ?? []) log(`Redazione (${i + 1}): ${x}`)
          if (!ER || ER.materiale < 0) log(`Redazione (${i + 1}): la tavola tiene il testo della cronaca.`)
        }
      } catch (e) { log(`Redazione (${i + 1}): ${e instanceof Error ? e.message : e}`) }
      const testiP = testiRed ? { ...T0, titolo: testiRed.titolo, corpo: testiRed.corpo, fonte: testiRed.fonte } : T0
      const stileP = RTp ? RTp.stile : { face: faceCur, lettura: faceCur, colori: coloriCur, bg: tP.bg, maiuscolo: Lcur.tipo.maiuscolo, scala: Lcur.tipo.scala }
      const loro = new Set(RTp?.ids ?? [])
      const base: Sheet = { ...sheet, layers: sheet.layers.filter(l => !loro.has(l.id)) }
      const voci = sedutiCur.filter(p => p.id !== saL?.chi.id).map(p => { const ab = (Vs as unknown as { ab: Record<string, { corpo?: Parameters<typeof manoGeni>[0] }> } | null)?.ab[p.id]; const g = ab?.corpo ? manoGeni(ab.corpo) as unknown as Record<string, number> : {}; return { nome: p.nome, o: (OS.ossessioni![p.id] ??= P2.ossessioneDi(p.id, g)) } })
      if (voci.length) log(`Al tavolo della pianta (${i + 1}): ${voci.map(v => `${v.nome} spinge per «${v.o.schema}»`).join(', ')}.`)
      const E = await P2.componiPianta({ voci: voci.map(v => v.o), sheet: base, testi: testiP, stile: stileP, lay: Lcur.lay, linguaggio: Lcur.id, tono: tP, colori: coloriCur, r, recenti: schemiSeq, ossessione: oss, figure: dirCur.figure, maiuscolo: Lcur.tipo.maiuscolo, posto: { i, N: plan.schede.length }, motivo: motivoSerie, griglia: R2.griglia === true, titolista: !testiRed })
      if (E) {
        sheet = Object.assign(E.sheet, RTp ? { testiRicetta: { ...RTp, ids: E.testi } } : {}); pianificata = true; schemiSeq.push(E.schema); motivoSerie ??= E.protagonista
        gestiCur.push({ tool: `pianta:${E.schema}`, params: { voto: +E.voto.toFixed(3), provate: E.provate.map(p => `${p.schema} ${p.voto}`).join(', ') }, kept: true, delta: 0 })
        log(`${saL?.chi.nome ?? 'Chi la fa'} disegna la pianta della tavola (${i + 1}): prova ${E.provate.length} piante (${E.provate.map(p => `${p.schema} ${Math.round(p.voto * 100)}`).join(', ')}); tiene «${E.schema}»${oss?.schema === E.schema ? ', la sua ossessione' : ''}: ${E.perche}. Materiali: ${E.materiali}`)
      } else log(`La pianta (${i + 1}): nessun materiale da comporre, resta la tavola com'è.`)
    } catch (e) { log(`La pianta (${i + 1}): ${e instanceof Error ? e.message : e}`) }
    // il cantiere: sullo scheletro della pianta la città costruisce insieme, coi suoi gesti veri (gli strumenti), coi pezzi
    // che la giornata aveva fatto e la pianta aveva lasciato fuori, con le ricerche di chi siede; ogni gesto si prova e lo
    // guardano tutti, l'occhio e la leggibilità del titolo (hands/cantiere)
    if (pianificata && R2.cantiere !== false && sheet) try {
      const { cantiere } = await import('./hands/cantiere'), { TOOLS } = await import('./hands/tools'), { gusto: gustoC } = await import('./eyes/gusto')
      const usati = new Set(sheet.layers.map(l => l.canvas))
      const scarti = (scenaPrimaPianta?.layers ?? []).filter(l => !usati.has(l.canvas) && !(!!l.meta?.text || /testo|tipografia|etichette|firma|piastra|fascia/.test(l.kind)))
      // al cantiere siede tutta la città: oltre al tavolo della seduta, ogni abitante con un corpo (mani diverse, gusti diversi)
      const VA = (Vs as unknown as { ab: Record<string, { corpo?: Parameters<typeof manoGeni>[0] }> }).ab ?? {}
      const altri = Object.keys(VA).filter(id => /^c\d+-/.test(id) && VA[id]?.corpo && !sedutiPieni.some(p => p.id === id)).sort(() => r() - 0.5).slice(0, 240)
        .map(id => ({ id, nome: nomeDi(st, id), geni: manoGeni(VA[id].corpo!) as unknown as Record<string, number> }))
      const seduti0 = sedutiPieni.length ? [...sedutiPieni, ...altri] : saL ? [{ id: saL.chi.id, nome: saL.chi.nome, geni: manoGeni((Vs as unknown as { ab: Record<string, { corpo?: Parameters<typeof manoGeni>[0] }> }).ab[saL.chi.id]?.corpo ?? ({} as Parameters<typeof manoGeni>[0])) as unknown as Record<string, number> }, ...altri] : altri
      const seduti = seduti0
      if (seduti.length) {
        const tC = (tctxCur as { tone?: typeof tone }).tone ?? tone
        const K = await cantiere({ tavola: sheet, scarti, pezzi: pezziCur, seduti, autore: saL?.chi.id, tools: TOOLS, ctx: { ...tctxCur, r, noText: true }, preferiti: Lcur.strumenti, r, gusto: f => gustoC(st, f), carta: tC.bg, giri: 9, tenere: 5, colori: coloriCur, facce: ['gotico', 'bodoni', 'grotesk', 'condensato', 'corsivo', 'grenze', 'kalnia', 'schibsted', 'newsreader', 'espanso', faceCur] })
        sheet = Object.assign(K.tavola, { testiRicetta: (sheet as Sheet & { testiRicetta?: unknown }).testiRicetta })
        for (const v of K.verbale) log(`Cantiere (${i + 1}): ${v}`)
        gestiCur.push({ tool: 'cantiere', params: { tenute: K.tenute.join(' · '), provate: K.provate, occhio: `${Math.round(K.occhio[0] * 100)}→${Math.round(K.occhio[1] * 100)}` }, kept: true, delta: K.dopo - K.prima })
      }
    } catch (e) { log(`Cantiere (${i + 1}): ${e instanceof Error ? e.message : e}`) }
    // sfoltire: ogni passo ha messo le sue cose; prima di impaginare la tavola torna una sola immagine (hands/sfoltisci):
    // un fondo, una trama, una pelle, le figure che il linguaggio regge, nessuna sopra i testi, i testi sopra a tutto
    // le figure ritagliate in un riquadro (un generatore col suo fondo, un'immagine col suo foglio) si staccano dal
    // riquadro: sulla tavola entra il segno, non il rettangolo. Restano i ritagli voluti (foto, cornici, collage)
    if (!pianificata) try { const { scontorna } = await import('./hands/sagoma'), staccate: string[] = []
      sheet = { ...sheet, layers: sheet.layers.map(l => {
        if (!!l.meta?.text || /testo|tipografia|etichette|firma|piastra|fascia|foto|ritaglio|cornice|collage/.test(l.kind) || l.kind === 'fondo' || ePagina(sheet!, l)) return l
        const c = l.canvas, w = Math.min(64, c.width), h = Math.min(64, c.height), t = newCanvas(w, h), g = t.getContext('2d', { willReadFrequently: true })!; g.drawImage(c, 0, 0, w, h)
        const d = g.getImageData(0, 0, w, h).data; let n = 0, p = 0
        for (let x = 0; x < w; x++) for (const y of [0, h - 1]) { n++; if (d[(y * w + x) * 4 + 3] > 200) p++ }
        for (let y = 0; y < h; y++) for (const x of [0, w - 1]) { n++; if (d[(y * w + x) * 4 + 3] > 200) p++ }
        if (p < n * 0.7) return l
        const cv = scontorna(c, tone.bg); if (!cv || cv.width * cv.height > c.width * c.height * 0.97) return l
        staccate.push(l.kind); return { ...l, canvas: cv, scale: l.scale * Math.max(cv.width, cv.height) / Math.max(c.width, c.height) }
      }) }
      if (staccate.length) log(`Staccate dal riquadro (${i + 1}): ${staccate.join(', ')}.`) } catch { /* restano come sono */ }
    if (!pianificata) try { const { sfoltisci } = await import('./hands/sfoltisci'), SF = sfoltisci(sheet, { figure: dirS.figure, riserva: riservaT })
      if (SF.note.length) { sheet = SF.s; log(`${saL?.chi.nome ?? 'Chi la fa'} sfoltisce la tavola (${i + 1}): ${[...new Set(SF.note)].join('; ')}.`) } } catch { /* resta com'è */ }
    // il mestiere: a volte la tavola la impagina il motore del software (stile e impaginazione dal linguaggio), con dentro la sua arte
    let impaginata = false
    if (motoreSeq) {
      try {
        const TXT = (l: Sheet['layers'][number]) => !!l.meta?.text || /testo|tipografia|etichette|firma|piastra/.test(l.kind)
        let arte = flatten({ ...sheet, layers: sheet.layers.filter(l => !TXT(l)) }, 1)
        const lay = motoreSeq.lay[(i + motoreSeq.k) % motoreSeq.lay.length]
        const arteSheet = { ...sheet, layers: sheet.layers.filter(l => !TXT(l)) }
        let arteTempi = hooks.reel ? await import('./hands/genesi').then(G => G.mappaTempi(arteSheet)).catch(() => undefined) : undefined
        // la stampa dello stile (bicromia, sovrastampa, retino, carta) coi colori della tavola; poi al modello si dà la
        // composizione (il motivo come l'ha disposto il generatore di disposizioni), non la carta vuota intorno
        arte = stampa(arte, motoreSeq.stampa, { bg: tone.bg, ink: tone.ink, accent: tone.acc }, i + 1)
        { const rq = riquadroSuCarta(arte, tone.bg)
          if (rq) { const ta = document.createElement('canvas'); ta.width = rq.w; ta.height = rq.h; ta.getContext('2d')!.drawImage(arte, rq.x, rq.y, rq.w, rq.h, 0, 0, rq.w, rq.h)
            if (arteTempi) { const kx = arteTempi.width / arte.width, ky = arteTempi.height / arte.height, tt = document.createElement('canvas'); tt.width = Math.max(1, Math.round(rq.w * kx)); tt.height = Math.max(1, Math.round(rq.h * ky)); tt.getContext('2d')!.drawImage(arteTempi, rq.x * kx, rq.y * ky, rq.w * kx, rq.h * ky, 0, 0, tt.width, tt.height); arteTempi = tt }
            arte = ta } }
        const imp = await impaginaMotore({ W: sheet.W, H: sheet.H, stile: motoreSeq.stile, impaginazione: lay, arte, arteTempi, colori: { bg: tone.bg, ink: tone.ink, accent: tone.acc }, densita: dirS.figure <= 1 ? 'essenziale' : dirS.figure >= 4 ? 'massimo' : 'ricco',
          contenuto: (() => { const fonte = sc.fonte ? sc.fonte.split('/').pop()!.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 42) : ''; return { title: sc.titolo || plan.titolo, body: sc.corpo, quote: sc.corpo, eyebrow: `${i + 1}/${plan.schede.length}`, ...(fonte ? { meta: [fonte], author: fonte } : {}) } })() })
        if (imp.sheet.layers.length >= 2) { sheet = imp.sheet; impaginata = true; log(`Impaginata dal motore (${i + 1}): stile ${imp.stile}, impaginazione ${imp.impaginazione}.`) }
      } catch (e) { log(`Motore: ${e instanceof Error ? e.message : e}`) }
    }
    // i testi per ultimi: tutte le immagini sono entrate (opera, pezzi degli altri, disegno dell'atelier, seduta), l'occhio
    // ha sistemato le figure; ora i testi della scheda si rimettono una volta sola, con la stessa idea tipografica e lo
    // stesso stile del libro (il linguaggio, i caratteri del brief, la gabbia), guardando la tavola com'è davvero
    const RT = (sheet as Sheet & { testiRicetta?: import('./mind/episodio').RicettaTesti }).testiRicetta
    if (!impaginata && !pianificata) { const oc = occhio(sheet, { soloFigure: !!RT }); sheet = oc.sheet; if (oc.note.length) log(`Occhio (${i + 1}): ${[...new Set(oc.note)].join('; ')}.`) }
    if (!impaginata && !pianificata && RT) try {
      const base = new Set(RT.base), loro = new Set(RT.ids)
      const nudo = { ...sheet, layers: sheet.layers.filter(l => !(loro.has(l.id) || (!base.has(l.id) && /piastra|fascia/.test(l.kind)))) }
      const { impaginaTesti } = await import('./hands/tipo')
      // dove vanno: nel posto che lo sfoltire ha tenuto libero, se è ancora libero; se no nella fascia (in alto, in basso,
      // a sinistra, a destra) che le figure lasciano più vuota. La zona diventa una riserva: i testi ci entrano, non vanno sulle figure
      const { scatola } = await import('./hands/posa')
      // l'inchiostro delle figure (non le loro scatole, non le trame a tutta pagina) su una mappa piccola: lì dove c'è segno
      type Zb = { x0: number; y0: number; x1: number; y1: number }
      const ar = (b: Zb) => Math.max(0, b.x1 - b.x0) * Math.max(0, b.y1 - b.y0)
      const NM = 48, mappa = newCanvas(NM, NM), gm = mappa.getContext('2d')!
      for (const l of nudo.layers) {
        if (!!l.meta?.text || /testo|tipografia|etichette|firma|piastra|fascia/.test(l.kind) || l.kind === 'fondo' || ePagina(nudo, l) || l.alpha <= 0.05) continue
        const b = scatola(nudo, l); if (ar(b) > 0.6) continue
        gm.globalAlpha = Math.min(1, l.alpha); gm.drawImage(l.canvas, b.x0 * NM, b.y0 * NM, (b.x1 - b.x0) * NM, (b.y1 - b.y0) * NM)
      }
      const px = gm.getImageData(0, 0, NM, NM).data
      const coperta = (z: Zb) => { let n = 0, c = 0
        for (let y = Math.max(0, Math.floor(z.y0 * NM)); y < Math.min(NM, Math.ceil(z.y1 * NM)); y++) for (let x = Math.max(0, Math.floor(z.x0 * NM)); x < Math.min(NM, Math.ceil(z.x1 * NM)); x++) { n++; if (px[(y * NM + x) * 4 + 3] > 50) c++ }
        return n ? c / n : 1 }
      const fasce: Zb[] = []
      if (riservaT.length) fasce.push(riservaT.reduce((u, b) => ({ x0: Math.min(u.x0, b.x0), y0: Math.min(u.y0, b.y0), x1: Math.max(u.x1, b.x1), y1: Math.max(u.y1, b.y1) })))
      for (const h of [0.4, 0.32, 0.25]) fasce.push({ x0: 0.06, y0: 0.05, x1: 0.94, y1: 0.05 + h }, { x0: 0.06, y0: 0.95 - h, x1: 0.94, y1: 0.95 })
      for (const w of [0.44, 0.36]) fasce.push({ x0: 0.05, y0: 0.06, x1: 0.05 + w, y1: 0.94 }, { x0: 0.95 - w, y0: 0.06, x1: 0.95, y1: 0.94 })
      const voto = (z: Zb, k: number) => -coperta(z) * 4 + ar(z) * 0.6 + (k === 0 && riservaT.length ? 0.15 : 0) + r() * 0.04
      const zl = fasce.map((z, k) => ({ z, v: voto(z, k), c: coperta(z) })).sort((a, b) => b.v - a.v)[0]
      const Z0 = RT.stile.zona, c0 = Z0 ? coperta({ x0: Z0.x0, y0: Z0.y0, x1: Z0.x1, y1: Z0.y1 ?? Math.min(0.96, Z0.y0 + 0.3) }) : 1
      const larga = zl ? ar(zl.z) >= 0.3 : false
      const stF = zl && (zl.c < 0.12 || zl.c < c0 - 0.08) ? { ...RT.stile, zona: zl.z, riservata: true, scala: (RT.stile.scala ?? 1) * (larga ? 1.25 : 1.1) } : RT.stile
      if (stF === RT.stile) log(`I testi (${i + 1}) restano nella zona del linguaggio (coperta ${Math.round(c0 * 100)}%, la fascia più vuota ${Math.round((zl?.c ?? 1) * 100)}%).`)
      else log(`I testi (${i + 1}) vanno nel vuoto che le figure lasciano: ${zl.z.y0 <= 0.06 && zl.z.x1 - zl.z.x0 > 0.8 ? 'in alto' : zl.z.y1 >= 0.94 && zl.z.x1 - zl.z.x0 > 0.8 ? 'in basso' : zl.z.x0 <= 0.06 ? 'a sinistra' : 'a destra'} (coperto ${Math.round(zl.c * 100)}%).`)
      const prima = new Set(nudo.layers.map(l => l.id)), ri = await impaginaTesti(nudo, r, RT.testi, stF, RT.vietate)
      sheet = Object.assign(ri.sheet, { testiRicetta: { ...RT, ids: ri.sheet.layers.filter(l => !prima.has(l.id)).map(l => l.id) } })
      log(`I testi per ultimi (${i + 1}): rimessi sulla tavola intera, ${ri.modo}, nello stile del linguaggio.`)
    } catch (e) { log(`Testi per ultimi: ${e instanceof Error ? e.message : e}`) }
    // il redattore, su ogni tavola della serie qualunque strada abbia fatto: quello che si sistema si sistema (livelli in
    // più, margini, testi che si pestano, piastra sotto ciò che non si legge); quello che resta duro la tiene fuori
    // al tavolo della serie: l'impalcatura misura e nomina, ognuno pesa col suo gusto; si ripara se la maggioranza
    // blocca qualcosa, e la riparazione si tiene se la mediana sale e nessuno di ostinato ci perde
    // il redattore sa che cosa è già stato detto: nelle tavole di oggi prima di questa e nei reel recenti
    const dette = [...detteSerie, ...((st as AgentState & { reelRecenti?: { frasi: string[] } }).reelRecenti?.frasi ?? []).slice(-80)]
    const giudica = (x: Sheet) => TS ? giudicaInsieme(TS.T, redattore(x, undefined, { dette })) : { ...redattore(x, undefined, { dette }), individuali: {} as Record<string, number>, verbale: [] as string[] }
    let redS = giudica(sheet)
    for (const v of redS.verbale.slice(0, 3)) log(`Il redattore al tavolo (${i + 1}): ${v}.`)
    if (redS.duri.length) { const rp = ripara(sheet, redS); if (rp.fatto.length) { const r2 = giudica(rp.sheet), ok = TS ? accettaRiparazione(TS.T, redS, r2) : { si: r2.qualita >= redS.qualita, perche: '' }
      log(`Il redattore propone (${i + 1}): ${rp.fatto.slice(0, 3).join('; ')}; qualità ${redS.qualita.toFixed(2)} → ${r2.qualita.toFixed(2)}${ok.perche ? `, ${ok.perche}` : ''}: ${ok.si ? 'si tiene' : 'si lascia com\'era'}.`)
      if (ok.si) { sheet = rp.sheet; redS = r2 } } }
    log(`Il redattore (${i + 1}): qualità ${redS.qualita.toFixed(2)}${redS.duri.length ? `; non passa: ${redS.duri.slice(0, 2).join('; ')}` : ''}${redS.difetti.length ? `; ${redS.difetti.slice(0, 2).join('; ')}` : ''}.`)
    const final = flatten(sheet, 1)
    { const PV = typeof window !== 'undefined' ? (window as unknown as { __prove?: { nome: string; u: string }[] }).__prove : undefined; if (Array.isArray(PV)) PV.push({ nome: `${st.day}-${i + 1}`, u: final.toDataURL('image/jpeg', 0.88) }) }
    const R = rasterize(final)
    const f = measure(R)
    featSeq.push({ f: f as unknown as Record<string, number>, nome: (schedaAperta as Turno | null)?.chi.nome ?? 'Copibolo' }); if (scL.titolo) detti.push(attacco(scL.titolo))
    const ps = patches(R)
    if (!st.codebook.length) { const s0 = seedCodebook(ps, r); st.codebook = s0.cb; st.codebookCounts = s0.counts }
    const nov = noveltyOf(st, f, histogram(st.codebook, ps))
    const progress = Math.min(1, learn(st.codebook, st.codebookCounts, ps) * 5)
    const id = uid()
    const work: Work = {
      id, day: st.day, createdAt: new Date().toISOString(), title: `${i + 1}/${plan.schede.length} · ${scL.titolo || sc.titolo}`, text: scL.corpo, intention: { ...intention, word: sc.a ?? intention.word }, mood: st.mood,
      readings: sc.fonte ? [{ title: sc.fonte, url: '', source: sc.fonte }] : [], gestures: [{ tool: `episodio:${sc.ruolo}`, params: {}, kept: true, delta: 0 }, ...(att ? [{ tool: `laboratorio:${att}`, params: { perche: perAtt, ...(genitori.length ? { genitori: genitori.join(',') } : {}) }, kept: true, delta: 0 }] : []), ...gestiCur],
      visual: { features: f, words: histogram(st.codebook, ps), palette: palette(R), occhio: occhioDiRaster(R) },
      debate: { args: [], accepted: [], verdict: 'tiene', verbale: [] }, interest: interestOf(st, nov, progress), qualita: redS.qualita, redazione: { duri: redS.duri, difetti: redS.difetti }, progress, novelty: nov, kept: true, image: '',
      tavola: i + 1, ragione: i ? 'serie' : 'prima', episodio: { id: epId, n: nEp, i: i + 1, N: plan.schede.length, ruolo: sc.ruolo, titolo: plan.titolo },
      ...((sheet as Sheet & { progetto?: object }).progetto ? { progetto: (sheet as Sheet & { progetto?: object }).progetto } : {}),
    }
    st.recentVisual = [...st.recentVisual, { id, features: f, words: work.visual.words }].slice(-40)
    const saved = await T.saveWork(work, final.toDataURL('image/png'))
    for (const l of sheet.layers) if (l.meta?.text) { const n = normaTesto(l.meta.text); if (n.length >= 3) detteSerie.push(n) }
    if (redS.duri.length) fuori.add(saved.id) // non esce: se ne restano meno di tre, rientra la migliore
    { const sa = schedaAperta as Turno | null; if (sa) { restituisci(st, sa, saved); sa.togli(); schedaAperta = null } else if (tReg) restituisci(st, tReg, saved) }
    ;(esciScheda as ((e?: number) => void) | null)?.((work.kept ? 1 : 0) + work.interest); esciScheda = null
    // nel cassetto, con i suoi livelli: potrà tornare in un discorso tra più giornate
    // la tavola nasce animata: ogni pezzo col suo moto (fermo solo per scelta), e un anello che si ripete per il post
    const mossa = conMoti(sheet, (saL?.chi.mano.gusto ?? alLavoro()?.mano.gusto ?? {}) as Record<string, number>)
    log(`Come si muove: ${dettoMoti(mossa)}.`)
    try { await T.riponiFoglio(saved.id, JSON.stringify(serializza(mossa))) } catch (e) { log(`Cassetto: ${e instanceof Error ? e.message : e}`) }
    try { if (typeof VideoEncoder !== 'undefined') { const { anelloTavola } = await import('./hands/animata'); const v = await anelloTavola(mossa); if (v) await T.salvaReel(`tavola:${saved.id}`, v) } } catch (e) { log(`Anello: ${e instanceof Error ? e.message : e}`) }
    // la tavola diventa una tavola viva del suo autore: nei giorni dopo ci può tornare sopra, animarla, collegarla
    if (saL && /^c\d+-/.test(saL.chi.id)) try {
      const VA = Vs as unknown as { arte?: import('./mind/arte').Arte } | null
      if (VA?.arte) { const TV = await import('./mind/tavoleVive'), concetto = sc.a ?? intention.word, TT = TV.tavoleDi(VA.arte)
        const { T: tv } = TV.nuova(TT, saL.chi.id, concetto, [concetto, intention.word, ...(plan.titolo ?? '').toLowerCase().split(/[^a-zàèéìòù]+/).filter(w => w.length > 4)], (st as AgentState & { citta?: { giorno?: number } }).citta?.giorno ?? st.day)
        TV.versione(tv, { g: tv.nata, foglio: saved.id, anima: [], voto: Math.max(0, Math.min(1, saved.qualita ?? saved.interest)), nota: 'nata nella sequenza', chi: saL.chi.id, elementi: sheet.layers.filter(l => !l.meta?.text).map(l => ({ kind: l.kind })) }) }
    } catch { /* la tavola resta solo nella sequenza */ }
    // la misura delle muffe impara da come è venuta la tavola (interesse e gusto per la materia insieme)
    const qS = (saved as Work & { qualita?: number }).qualita ?? 0.5
    imparaScalaMuffa(st, sheet, 0.5 * qS + 0.5 * gustoVisivo(st, f))
    imparaCollezione(st, sheet, 0.5 * qS + 0.5 * gustoVisivo(st, f))
    // chi analizza misura il pezzo contro la memoria di chi l'ha fatto; poi la collettività vota, per cerchie di gusto
    if (saL) {
      const vistoQui: Visto = { words: saved.visual.words, palette: saved.visual.palette ?? [], f, id: saved.id }
      const an = analizza(Bn, saL.chi, f), cr = credito(votanti.filter(v => v.id !== saL.chi.id).map(v => ({ v, k: r() })).sort((x, y) => x.k - y.k).slice(0, 12).map(x => x.v), saL.chi.id, f, v => { const o = occhioPer(st, v.id, opereOcchi), g = loSceglie(o, vistoQui, 0.75 - 0.1 * v.curiosita); if (g.si && r() < 0.35) ama(st, v.id, vistoQui); return g.si }) // vota chi passa dal banco, una dozzina, ognuno con il suo occhio; quello che sceglie a volte gli resta negli occhi
      const esce = cr.esce && an.esito !== 'banale'
      if (esce) ama(st, saL.chi.id, vistoQui)
      if (!esce) fuori.add(saved.id)
      // il fatto, per la città: cosa voleva, con cosa l'ha fatto, chi l'ha scelta, se è uscita. È da qui che parleranno
      { const V = vitaDi(st) as unknown as { fatti?: Fatti; giorno?: number } | null; if (V) registra(V.fatti ??= { n: 0, l: [] }, { g: V.giorno ?? st.day, v: 'opera', chi: saL.chi.id, parole: itCur ? itCur.it.soggetti.map(s => s.parola) : [sc.a, sc.b].filter(Boolean) as string[], a: itCur ? { luce: itCur.it.q.luce, materia: itCur.it.q.materia, peso: itCur.it.q.peso, ritmo: itCur.it.q.ritmo, scala: itCur.it.q.scala, strumenti: itCur.strumenti.join(', '), idea: itCur.it.idea.split(',')[0] } : {}, esito: esce ? 'esce' : 'resta', voti: cr.chi, visti: Math.min(12, votanti.length - 1) }) }
      log(`Analisi (${i + 1}): ${an.esito === 'primo' ? 'primo pezzo suo sul banco' : `distanza da sé ${an.d.toFixed(2)}, banda ${an.banda[0].toFixed(2)}-${an.banda[1].toFixed(2)} → ${an.esito}`}. Credito: ${cr.chi.length ? `${cr.chi.slice(0, 4).join(', ')}${cr.chi.length > 4 ? '…' : ''} (cerchie ${cr.cerchie.join(', ')})` : 'nessuno'} → ${esce ? 'esce' : 'resta in laboratorio'}.`)
      deposita(Bn, { workId: saved.id, tipo: att === 'forgia' ? ((saL.chi.mano.gusto.simmetria ?? 0) > 0.6 ? 'simbolo' : 'elemento') : att === 'interroga' ? 'domanda' : att === 'correggi' ? 'correzione' : att === 'stratifica' ? 'strati' : 'tavola', autore: saL.chi.id, nome: saL.chi.nome, genitori, giorno: st.day, perche: perAtt, f, credito: cr.cerchie })
    }
    works.push(saved); riuscite.push(i)
    if (sc.b && ultimaImpaginazione()) esitoVisivo(st, sc.rel ?? 'accanto', ultimaImpaginazione()!, saved.interest)
    if (hooks.reel) { fogli.push(sheet); infoReel.push({ rel: sc.rel, interesse: saved.interest }); idFogli.push(saved.id) }
    esitoRegistro(st, dirS.id, saved.interest)
    hooks.onWork?.(saved)
    hooks.preview?.(flatten(sheet, 0.5))
    log(`${i + 1}/${plan.schede.length} ${sc.ruolo}${sc.titolo ? `: ${sc.titolo}` : ''}`)
  }
  if (!works.length) return works
  // esce quello che ha credito da almeno due cerchie e non è banale; se è troppo poco, la collettività sceglie le più interessanti
  const escono = works.filter(w => !fuori.has(w.id))
  if (escono.length < 3) for (const w of works.filter(w => fuori.has(w.id)).sort((a, b) => (b.qualita ?? b.interest) - (a.qualita ?? a.interest))) { if (escono.length >= 3) break; escono.push(w); fuori.delete(w.id) }
  escono.sort((a, b) => works.indexOf(a) - works.indexOf(b))
  log(`Laboratorio: ${Object.entries(lab).map(([k, n]) => `${n} ${k}`).join(', ')}. Escono ${escono.length} pezzi su ${works.length}${fuori.size ? `; ${fuori.size} restano sul banco` : ''}.`)
  if (fuori.size) for (let k = idFogli.length - 1; k >= 0; k--) if (fuori.has(idFogli[k])) { fogli.splice(k, 1); infoReel.splice(k, 1); idFogli.splice(k, 1) }
  const effortLab = mediaEffort(effortAnima)
  if (effortLab) log(`Il reel lo muove chi ha animato: ${descriviEffort(effortLab)}.`)
  // la musica: un brano composto per questa sequenza, un pezzo per tavola
  // le sezioni delle tavole saltate si tolgono; l'ultima rimasta chiude il brano
  const partitura = { ...partitura0, sezioni: riuscite.map((i, k) => ({ ...partitura0.sezioni[i], ultimo: k === riuscite.length - 1 })) }
  let video: Blob | null = null
  let audioReel: Blob | null = null
  // il reel sono le tavole che escono oggi, come le ha fatte il motore delle tavole: la curatela, la redazione, il
  // redattore e il brano si sono decisi a monte, mentre si facevano; qui si animano e basta (più sotto, col brano)
  const reelOggi = !!(hooks.reel && fogli.length)
  // la musica dell'episodio la compongono loro: chi ha fatto le tavole che escono (se non c'è nessuno con un corpo, chi
  // era al banco) scrive e suona insieme un brano intero; ogni tavola ne porta un tratto, e il brano si ascolta tutto di fila
  const autoriEp = [...new Map(escono.map(w => [(w as Work & { autore?: { id: string } }).autore?.id, w] as const).filter(([id]) => !!id && !!Vs?.ab?.[id!]?.corpo)).entries()]
  const temaEp = (w: Work) => (w.title ?? '').toLowerCase().split(/[^a-zàèéìòù]+/).filter(x => x.length > 3).sort((a, b) => b.length - a.length)[0] ?? intention.word
  const musicistiEp = (autoriEp.length ? autoriEp.map(([id, w]) => ({ id: id!, w })) : votanti.slice(0, 4).map(v => ({ id: v.id, w: escono[0] })))
    .slice(0, 6).map(({ id, w }) => ({ chi: nomeDi(st, id), gusto: (Vs?.ab?.[id]?.corpo ? manoGeni(Vs.ab[id].corpo!) : {}) as unknown as Record<string, number>, tema: temaEp(w) }))
  const operaEp: SpecOpera | undefined = musicistiEp.length ? { musicisti: musicistiEp, titolo: plan.titolo, tavole: escono.length, seme: Math.floor(r() * 1e9) } : undefined
  const descrOpera = operaEp ? descriviOpera(operaEp) : []
  const descrMusica = operaEp ? `brano intero di ${musicistiEp.map(m => m.chi).join(', ')}: ${descrOpera.find(x => /battiti al minuto/.test(x)) ?? ''}` : `${GENERE_NOME[partitura.genere]}, ${partitura.bpm} bpm, ${partitura.risolve ? 'chiude risolta' : 'resta sospesa'}`
  if (operaEp) for (const x of descrOpera) log(`Il brano dell'episodio: ${x}.`)
  else log(`Musica: ${descrMusica}. Le tavole durano da ${Math.min(...partitura.sezioni.map((_, k) => durata(partitura, k))).toFixed(1)} a ${Math.max(...partitura.sezioni.map((_, k) => durata(partitura, k))).toFixed(1)} secondi, quanto serve per leggerle.${partitura.grooveCodice ? ` Il groove me lo scrivo: ${partitura.grooveCodice}.` : ''}`)
  const nomiMusica = musicistiEp.map(m => m.chi), elenco = nomiMusica.length > 1 ? `${nomiMusica.slice(0, -1).join(', ')} e ${nomiMusica[nomiMusica.length - 1]}` : nomiMusica[0]
  const musicaCap0 = operaEp ? `un brano intero che ${nomiMusica.length > 1 ? `hanno scritto e suonato insieme ${elenco}` : `ha scritto e suonato ${elenco}`}` : undefined
  const musicaCap = musicaCap0
  // ogni tanto, quando la tavola più forte ha livelli vivi, il reel è lei sola che vive (la tavola viva); si chiede con
  // window.__reelModo = 'viva', si spegne da regia2.viva = false
  const WV = typeof window !== 'undefined' ? (window as unknown as { __reelModo?: string }) : {}
  // la tavola che vive di più: quella con più livelli ancora generati (shader, trame, figure che possono ricrescere); a parità la più forte
  const viviDi = (k: number) => fogli[k]?.layers.filter(l => l.genera).length ?? 0
  const forteV = infoReel.length ? infoReel.map((x, k) => k).sort((a, b) => viviDi(b) - viviDi(a) || infoReel[b].interesse - infoReel[a].interesse)[0] : -1
  if (reelOggi && forteV >= 0) log(`Tavola viva: livelli vivi per tavola ${fogli.map((_, k) => viviDi(k)).join(', ')}.`)
  const vivaOggi = reelOggi && forteV >= 0 && R2.viva !== false && (WV.__reelModo === 'viva' || (viviDi(forteV) >= 2 && r() < 0.3))
  if (vivaOggi) { try { const rr = await reelViva(st, r, fogli[forteV], plan.d?.a ?? intention.word, log); if (rr) { video = rr.video; audioReel = rr.audio } } catch (e) { log(`Tavola viva: ${e instanceof Error ? e.message : e}`) } }
  if (reelOggi && !video) { try { const rr = await reelTavole(st, r, fogli, plan.d?.a ?? intention.word, log, operaEp); if (rr) { video = rr.video; audioReel = rr.audio; { const DO = st as AgentState & { discorsoOggi?: import('./mind/curatore').Discorso }; if (DO.discorsoOggi) { raccontato(st, DO.discorsoOggi); delete DO.discorsoOggi } } } } catch (e) { log(`Reel non riuscito: ${e instanceof Error ? e.message : e}`) } }
  const prec = getEpisodi(st).slice(-1)[0] as ({ conclusione?: string; domanda?: string } | undefined)
  // la didascalia: ne scrive alcune (con e senza una storia del maestro che tocca le stesse parole) e tiene quella la cui
  // voce è più vicina a quella del manuale — frasi corte, cose concrete, domande vere, «noi», poche parole astratte
  const Mm = (st as AgentState & { maestro?: Maestro }).maestro, usateM = ((st as AgentState & { storieUsate?: string[] }).storieUsate ??= [])
  const storia = storiaPer(st, parole, r, usateM)
  const varianti = Array.from({ length: Mm ? 6 : 1 }, (_, k) => didascaliaIT(st, { proposito: prop, racconto: k % 2 === 0 ? storia?.t : undefined, prima: prec ? { conclusione: prec.conclusione, domanda: prec.domanda } : undefined, n: getEpisodi(st).length + 1, titolo: plan.titolo, schede: plan.schede.slice(0, works.length), d: plan.d, domanda: plan.domanda, lettura: plan.lettura, forma: plan.forma, L, partitura, musica: musicaCap }))
  // la didascalia la sceglie il regista tra le varianti: chi ama il vuoto la più asciutta, chi ama la densità la più piena
  const caption0 = tReg && varianti.length > 1 ? varianti.slice().sort((a, b) => a.length - b.length)[Math.min(varianti.length - 1, Math.floor((1 - (tReg.chi.mano.gusto.vuoto ?? 0.5)) * varianti.length))]
    : Mm ? varianti.map(c => ({ c, v: vicinanza(Mm.profilo, c) })).sort((a, b) => b.v - a.v)[0].c : varianti[0]
  // in fondo, le mani: chi ha fatto le tavole e chi ha curato la sequenza (Copibolo è tutti, ma ognuno ha il suo nome)
  const mani = [...new Set(escono.map(w => (w as Work & { autore?: { nome: string } }).autore?.nome).filter(Boolean) as string[])]
  const caption = mani.length ? `${caption0}\n\nMani: ${mani.join(', ')}${tReg ? `. Cura: ${tReg.chi.nome}` : ''}.` : caption0
  if (mani.length) log(`Le mani di questa sequenza: ${mani.join(', ')}${tReg ? `; la cura ${tReg.chi.nome}` : ''}.`)
  if (storia && caption.includes(storia.t.slice(0, 40))) { usateM.push(storia.t); if (usateM.length > 60) usateM.splice(0, usateM.length - 60); log(`In didascalia una storia dal manuale (${storia.cap}).`) }
  esitoLinguaggio(st, L.id, works.reduce((a, w) => a + w.interest, 0) / Math.max(1, works.length))
  const ep = chiudiEpisodio(st, r, { musica: { partitura, descr: descrMusica, opera: operaEp }, lettura: plan.lettura, coppia: plan.d ? `${plan.d.a}|${plan.d.b}` : undefined, titolo: plan.titolo, day: st.day, schede: escono.map(w => w.id), conclusione: plan.d?.testo ?? plan.titolo, domanda: plan.domanda, caption }, plan.d)
  segnaProposito(st, prop, ep.id, st.day)
  if (video) await T.salvaReel(ep.id, video).catch(() => {})
  if (audioReel) await T.salvaReel(`${ep.id}:audio`, audioReel).catch(() => {})
  // che forma dare a quello che è nato: la sceglie lui
  { const fp = decidiForma(st, ep, escono, !!video); log(`Forma: ${({ reel: 'un reel', carosello: 'un carosello', storia: 'una storia', niente: 'niente' })[fp.forma]} — ${fp.perche}.`) }
  ricorda(st, caption)
  {
    const recenti = (await T.listWorks()).filter(w => w.day >= st.day - 20)
    const P = aggiornaProfilo(st, recenti)
    // alla terza sequenza ha abbastanza parole sue: si sceglie un nome vero
    if (!P.why && getEpisodi(st).length >= 3) { const b = battezza(st, recenti); log(b.perche) }
  }
  const post = publish(st, r, escono[0], [plan.d?.a, plan.d?.b].filter(Boolean) as string[], caption, [])
  post.carosello = escono.map(w => w.id)
  post.title = plan.titolo
  post.caption = caption
  log(`Pubblicata la sequenza ${ep.n}: ${post.views} visualizzazioni, ${post.likes} like${post.virale ? ' — virale' : ''}`)
  // il bandito impara subito dal redattore: la qualità media delle tavole uscite premia le scelte del brief
  { const B = (st as AgentState & { ultimoBrief?: StileSerie }).ultimoBrief, qs = escono.map(w => w.qualita ?? w.interest ?? 0.5)
    if (B?.scelte && qs.length) { const q = qs.reduce((a, b) => a + b, 0) / qs.length; premiaScelte(st, B.scelte, q); imparaAlTavolo(st, B.menti, B.scelte, q); const R = riassuntoBandito(st); if (R) log(`Quello che finora funziona: ${R}.`) } }
  return works
}
let paginaOggi: Lavoro | null = null

async function tavola(
  st: AgentState, r: () => number, intention: Intention, n: number, ragione: Work['ragione'],
  readings: Reading[], near: string[], ownTexts: string[], visits: Visit[], hooks: DayHooks,
  parent: Genome | null, phase?: Ricerca['phase'], rottura?: string, metodo?: Metodo,
): Promise<{ work: Work; bored: string[]; newborn: string[]; genome: Genome | null }> {
  const log = hooks.log
  const fast = !!hooks.fast
  const F = getScuola(st)!.firma
  // la regia: prima decide che cosa mostrare (le sferzate no: lì si va a briglia sciolta)
  // che cosa dice questa tavola: un enunciato dall'atlante (le letture reinterpretate)
  const pag = n === 1 && !rottura ? paginaOggi : null
  if (n === 1) paginaOggi = null
  const en = rottura || pag || (metodo && metodo !== 'enunciato') ? null : enunciato(st, r, intention.word, ragione === 'serie' ? enDelGiorno : null)
  if (en) { enDelGiorno = en; intention.word = en.a; intention.why += `; enunciato: «${en.frase}» (${en.perche})`; log(`Enunciato: «${en.frase}». Da «${en.citazione}» (${en.fonte}). ${en.perche}.`) }
  const scena = rottura || en || pag || (metodo && metodo !== 'scena' && metodo !== 'libero' && metodo !== 'linguaggio') ? null : progetta(st, r, intention, near, ragione === 'serie' ? (parent as Genome & { forma?: Forma } | null)?.forma : undefined)
  const tone = scena ? toneFor(scena, r, TONES, F.tone) : weighted(r, TONES, t => (t.id === F.tone ? (alLavoro() ? 4 : 1.6) : 1) * ((st.mood === 'cupo' || st.mood === 'inquieto') === t.dark ? 2 : 1), st.temperature)
  const vctx: VoiceCtx = { r, register: intention.register, word: intention.word, near, readings: readings.length ? readings : st.readings.slice(-4), ownTexts, day: st.day, beliefs: st.beliefs.slice(-400) }
  // le parole sulla tavola: chi la fa decide se scrivere una cosa sua (quello che pensa, quello che gli è successo) o
  // prendere la voce di Copibolo, cioè le letture (chi studia di più la prende di più)
  const al = alLavoro(), pSua = al ? 0.65 - (al.mano.sa.atlante ?? 0) * 0.4 : 0
  const tctx: ToolCtx = { r, tone, intention, mood: st.mood, say: () => (al && r() < pSua ? fraseSua(st, al.id, r) : null) ?? inscription(vctx), shaders: st.shaders, quality: fast ? 0.35 : 0.5, noText: !!(scena || en || pag) }
  const base = { curioso: 22, annoiato: 26, inquieto: 30, giocoso: 24, cupo: 16, calmo: 18 }[st.mood]
  // la direzione: che tavola è, e la sua economia (le sferzate e le pagine del cantiere no)
  const Lt = rottura || pag || (metodo && !['linguaggio', 'enunciato', 'scena'].includes(metodo)) ? null : scegliLinguaggio(st, r, [intention.word]).L
  const dir = Lt ? direzioneDi(Lt) : undefined
  if (Lt) intention.tools = [...new Set([...intention.tools, ...strumentiDi(Lt)])]
  { const sp = spinta(st); if (sp) intention.tools = [...new Set([...sp, ...intention.tools])] } // la città ha deciso: oggi comincia quel mestiere
  // quanti gesti: li decide chi lavora (il copione del linguaggio è un consiglio: chi è libero lo infrange)
  const L = liberta(al), suoi = gestiDi(al, r)
  tctx.liberta = L
  const dalCopione = dir ? dir.passi[0] + Math.floor(r() * (dir.passi[1] - dir.passi[0] + 1)) : Math.round(base * (fast ? 0.6 : 1) * (scena ? 0.45 : en ? 0.8 : 1))
  const infrangeCopione = !!al && (!dir || vuole(al.id, L, r))
  const steps0 = al ? (infrangeCopione ? Math.round(suoi * (fast ? 0.6 : 1) * (scena ? 0.6 : en ? 0.8 : 1)) || 1 : dalCopione) : dalCopione
  let steps = steps0
  if (al && dir && infrangeCopione && (steps < dir.passi[0] || steps > dir.passi[1])) log(`${al.nome} infrange il copione del linguaggio: ${steps} gesti invece di ${dir.passi[0]}-${dir.passi[1]}.`)
  if (dir) log(`Direzione, dal linguaggio: ${dir.nome} (fino a ${steps} gesti dopo la scena, ${dir.figure} figure, vuoto almeno ${Math.round(dir.vuoto * 100)}%${dir.trattamento ? ', un trattamento al massimo' : ', nessun trattamento'}).`)
  log(`— Tavola ${n} (${ragione}), tono ${tone.label}.`)
  let start = emptySheet(formato.W, formato.H, tone.bg)
  let pre: { gestures: Gesture[]; genome: { tool: string; params: Record<string, unknown> }[] } = { gestures: [], genome: [] }
  let costr: Awaited<ReturnType<typeof costruisci>> | null = null
  let messa: Awaited<ReturnType<typeof mettiInScena>> | null = null
  // il progetto (mind/progetto.ts): chi lavora decide soggetto, metodo, inquadratura, colori e trattamenti nei dettagli
  let prog: Progetto | null = null
  if (scena) {
    try { prog = progettaTavola(st, r, scena, tctx, start, alLavoro(), metodo) } catch (e) { log(`Il progetto non è riuscito: ${e instanceof Error ? e.message : e}`) }
  }
  if (pag) {
    log(`Pagina del cantiere (${formatoDi(pag)}): «${pag.capitolo.titolo}».`)
    start = await rendiPagina(st, r, pag, start, tctx, F.face)
    pre = { gestures: [{ tool: `pagina:${formatoDi(pag)}`, params: { capitolo: pag.capitolo.titolo }, kept: true, delta: 0 }], genome: [] }
  } else if (en) {
    messa = await mettiInScena(st, r, en, start, tctx)
    start = messa.sheet
    pre = { gestures: messa.passi, genome: [] }
    if (!fast) hooks.preview?.(flatten(start, 0.5))
  } else if (scena) {
    log(`Scena: ${scena.perche}. «${scena.didascalia}».`)
    intention.why += `; scena: ${scena.perche}`
    Object.assign(intention.targets, scenaFeatures(scena))
    if (prog) {
      try {
        const ep = await eseguiProgetto(st, r, prog, start, tctx, log)
        costr = ep
        // lo scatto dichiara quello che non è vero (i colori dell'abitante): nella didascalia
        if (ep.dichiara.length) scena.didascalia = `${scena.didascalia} (${ep.dichiara.join('; ')})`
        // la rifinitura: pochi gesti, solo con gli strumenti di finitura che conosce
        const sa = alLavoro()?.mano.tools ?? st.tools
        // (col metodo del linguaggio, anche gli strumenti del linguaggio che conosce: il soggetto è suo, la maniera del linguaggio)
        const finitura = [...new Set(['grana', 'luce', 'retino', 'duotono', 'dither', 'sfasa', 'ombra', 'togli', ...(metodo === 'linguaggio' && Lt ? strumentiDi(Lt) : [])])].filter(t => (sa[t]?.uses ?? 0) > 0)
        // e qualcosa che non ha mai provato: la bottega è grande (filtri, texture, materie, generatori)
        for (const [t] of TRATTA) if ((sa[t]?.uses ?? 0) === 0 && r() < 0.25) finitura.push(t)
        // la via maestra: dopo il progetto, solo la finitura; chi è libero ci rimette le mani con tutto quello che vuole
        if (vuole(al?.id, L, r)) { tctx.preferiti = [...new Set([...(tctx.preferiti ?? []), ...finitura])]; tctx.solo = undefined; if (al) log(`${al.nome} non si ferma alla finitura: ci lavora sopra con quello che gli pare.`) }
        else tctx.solo = finitura.length ? finitura : ['togli']
      } catch (e) { log(`Il progetto non ha funzionato: ${e instanceof Error ? e.message : e}`); prog = null }
    }
    if (!costr) costr = await costruisci(st, r, scena, start, tctx, F.face)
    start = costr.sheet
    pre = { gestures: costr.passi, genome: [] }
    if (!fast) hooks.preview?.(flatten(start, 0.5))
  } else if (parent) {
    const amount = phase === 'sintesi' ? 0.25 : ragione === 'serie' ? 0.4 : 0.6
    const rp = await replay(st, r, start, parent.gestures, tctx, amount)
    start = rp.sheet; pre = rp
    log(`Rifatti ${rp.gestures.length} gesti dal genoma (variazione ${Math.round(amount * 100)}%).`)
  }
  // la bottega intera: sopra la costruzione, uno o due trattamenti tra filtri, effetti, texture e generatori (i meno usati pesano di più)
  if (!pag && !en && scena) { // (la messa in scena dell'atlante ha già i suoi)
    try { start = await trattaVario(r, start, tctx, 1 + Math.floor(r() * 2), (id, perche) => { pre = { ...pre, gestures: [...pre.gestures, { tool: `bottega:${id}`, params: {}, kept: true, delta: 0 }] }; log(`Dalla bottega: ${id} — ${perche}.`) }) } catch { /* pazienza */ }
  }
  // il codice: chi ha scelto di scriverlo fa crescere uno shader suo (dai suoi alberi, mutati e incrociati) come fondo
  if (metodo === 'codice' && !pag) {
    try {
      const p = codiceVivo.propose(start, tctx), s2 = await codiceVivo.apply(start, { ...p, alpha: 1, blend: 'source-over' }, tctx)
      if (s2 !== start) { start = s2; pre = { ...pre, gestures: [...pre.gestures, { tool: 'codice', params: { generazioni: p.generazioni as number }, kept: true, delta: 0 }] }; log(`Scrive codice: uno shader cresciuto in ${p.generazioni} generazioni dai suoi alberi.`) }
    } catch (e) { log(`Il codice non ha girato: ${e instanceof Error ? e.message : e}`) }
  }
  if (prog && tctx.solo) steps = Math.min(steps, 2 + ((alLavoro()?.mano.gusto.complessita ?? 0.5) > 0.6 ? 1 : 0))
  const res0 = pag ? { sheet: start, gestures: [] as Gesture[], last: look(st, start, intention), effects: [], genome: [] } : await runStudio(st, r, start, intention, { ...tctx, manoLibera: alLavoro() ? (t: string) => manoLiberaPer(alLavoro()!.id, t, intention.word ?? '', r) : undefined }, parent && !scena && !en && !dir ? Math.ceil(steps * 0.5) : steps, (s, g) => {
    log(`${g.kept ? '✓' : '✗'} ${g.tool} (${g.delta >= 0 ? '+' : ''}${g.delta})`)
    if (!fast) hooks.preview?.(flatten(s, 0.5))
  }, dir)
  const res = { ...res0, gestures: [...pre.gestures, ...res0.gestures], genome: [...pre.genome, ...res0.genome] }
  // il testo per ultimo: dentro la composizione, dove c'è spazio, leggibile su ciò che c'è sotto
  let ttl0 = pag ? `${pag.cantiere.titolo} — ${pag.capitolo.titolo}` : ''
  if (en && messa) {
    const modo = weighted(r, ['riga', 'colonna', 'etichette', 'grande'] as ModoTesto[], m => (m === 'grande' && intention.register === 'slogan' ? 3 : m === 'etichette' && (en.rel === 'contro' || en.rel === 'causa') ? 2 : 1), 0.8)
    res.sheet = await scriviEnunciato(res.sheet, r, en, messa, F.face, tone, modo)
    ttl0 = en.frase.charAt(0).toUpperCase() + en.frase.slice(1)
  } else if (scena && costr && intention.register !== 'silenzio') {
    ttl0 = makeTitle(vctx, true)
    res.sheet = await impagina(res.sheet, scena, costr, ttl0, F.face, tone, F.margine)
  }
  // la redazione: togliere, ordinare, rendere leggibile, firmare (non nelle sferzate)
  if (!rottura && !pag) {
    const red = await redazione(st, r, res.sheet, s => look(st, s, intention), { firma: true, nome: alLavoro() ? `${alLavoro()!.nome} · ${st.name}` : st.name, impaginato: !!(scena || en) })
    res.sheet = red.sheet
    res.gestures = [...res.gestures, ...red.passi]
    const tenuti = red.passi.filter(p => p.kept).map(p => p.tool.replace('redazione:', ''))
    if (tenuti.length) log(`Redazione: ${tenuti.join(', ')}.`)
  }
  // l'occhio del designer: sistema quello che c'è (testi che toccano, protagonista sperduto, figure che si coprono, margini)
  if (!rottura) { const oc = occhio(res.sheet); res.sheet = oc.sheet; if (oc.note.length) log(`Occhio: ${[...new Set(oc.note)].join('; ')}.`) }
  if (fast) hooks.preview?.(flatten(res.sheet, 0.5))

  // guardare la tavola finita
  const final = flatten(res.sheet, fast ? 1 : 2)
  const R = rasterize(final)
  const f = measure(R)
  const ps = patches(R)
  if (!st.codebook.length) { const s = seedCodebook(ps, r); st.codebook = s.cb; st.codebookCounts = s.counts }
  const nov = noveltyOf(st, f, histogram(st.codebook, ps))
  const progress = Math.min(1, learn(st.codebook, st.codebookCounts, ps) * 5)
  const intr = interestOf(st, nov, progress)
  if (dir) esitoRegistro(st, dir.id, intr)
  const vis = { features: f, words: histogram(st.codebook, ps), palette: palette(R), occhio: occhioDiRaster(R) }
  vctx.features = f
  const ttl = ttl0 || makeTitle(vctx)
  log(`Titolo: ${ttl || '(nessuno)'}`)

  // cosa vedrebbe chiunque, e cosa ne penserebbe il pubblico
  const read = readability(res.sheet)
  const fl = flaws(f, read, res.last.parts.intenzione ?? 0.5, res.sheet.layers.map(l => l.kind))
  // il redattore: l'impalcatura misura, chi ha fatto la tavola (se è un abitante con un corpo) la giudica col suo gusto
  const red = (() => { const rd = redattore(res.sheet, f), a = alLavoro(), ab = a ? vitaDi(st)?.ab?.[a.id] : undefined
    if (!a || !ab?.corpo) return rd
    return giudicaInsieme({ P: [{ id: a.id, nome: a.nome, geni: manoGeni(ab.corpo) as unknown as Record<string, number>, interessi: {} }], nome: () => a.nome, verbale: [], r, st }, rd) })()
  log(`Redazione: qualità ${red.qualita.toFixed(2)}${red.duri.length ? `; non passa: ${red.duri.slice(0, 2).join('; ')}` : ''}${red.difetti.length ? `; ${red.difetti.slice(0, 2).join('; ')}` : ''}.`)
  const tagWords = [intention.word, ...(st.ricerca?.words ?? []).slice(0, 2), ...near.slice(0, 2)]
  const audience = predict(st, f, tagWords, nov, fl)

  // dibattito
  const args = speak({
    st, f, novelty: nov, intention, title: ttl, toolsUsed: res.gestures.filter(g => g.kept).map(g => g.tool),
    readingsTitles: readings.map(x => x.title), contradictions: contradictions(st.beliefs), visits: n === 1 ? visits : [], interest: intr, audience, flaws: fl,
  })
  wireAttacks(args)
  const acc = grounded(args)
  const v = verdict(args, acc)
  const verb = verbaleOf(args, acc)
  // tiene se il fronte pro regge di più e la tavola gli ha insegnato almeno qualcosa
  // la tiene se il dibattito regge e il redattore la passa (non più per "interesse", che non distingue la bella dalla generica)
  const kept = v.keep && !red.duri.length && red.qualita >= 0.35
  if (prog) imparaProgetto(alLavoro()?.mano, prog, intr, kept)
  log(`Dibattito: ${acc.size} argomenti reggono su ${args.length}. Pro ${v.pro.toFixed(2)}, contro ${v.contro.toFixed(2)} → ${kept ? 'la tengo' : 'la butto'}.`)
  const held = args.filter(a => acc.has(a.id)).sort((a, b) => b.weight - a.weight).map(a => a.claim)
  const fell = args.filter(a => !acc.has(a.id)).sort((a, b) => b.weight - a.weight).map(a => a.claim)
  const text = (pag ? `${pag.paragrafo.testo}\n\n` : '') + workText(vctx, intention.why, res.gestures, held, fell)

  // ricorsione
  const crit = evolve(st, r, f, intr)
  reweigh(st, args, acc, kept, intr)
  learnTools(st, res.effects)
  adaptPeak(st, nov, progress)
  st.registers[intention.register] = Math.max(0.2, Math.min(3, (st.registers[intention.register] ?? 1) + (kept ? 0.1 : -0.06)))
  const id = uid()
  st.recentVisual = [...st.recentVisual, { id, features: f, words: vis.words }].slice(-40)
  st.history = [...st.history, { day: st.day, interest: intr, novelty: nov, progress, kept }].slice(-300)
  addText(st.words, text)
  st.beliefs = addBeliefs(st.beliefs, sentences(text).filter(s => !/^(Ha retto|È caduto|Oggi:|Ho |Da )/.test(s) && !/%/.test(s)).map(s => extract(s, 'io')).filter(Boolean) as NonNullable<ReturnType<typeof extract>>[])

  const gestures: Gesture[] = res.gestures
  const work: Work = {
    id, day: st.day, createdAt: new Date().toISOString(), title: ttl, text, intention, mood: st.mood,
    readings: readings.map(x => ({ title: x.title, url: x.url, source: x.source })),
    gestures, visual: vis,
    debate: { args, accepted: [...acc], verdict: kept ? 'tiene' : 'butta', verbale: verb },
    interest: intr, qualita: red.qualita, redazione: { duri: red.duri, difetti: red.difetti }, progress, novelty: nov, kept, image: '', tavola: n, ragione, parti: res.last.parts,
    ...(prog ? { progetto: { modo: prog.modo, soggetto: prog.soggetto.id, piano: prog.piano, strumento: prog.soggetto.tool, dichiara: prog.dichiara } } : {}),
  }
  const saved = await T.saveWork(work, final.toDataURL('image/png'))
  hooks.onWork?.(saved)
  if (kept) {
    const refl = reflection(vctx, intention.why, held, fell, fl.map(x => x.flaw), st.ricerca?.question)
    const post = publish(st, r, saved, tagWords, refl, fl)
    log(`Pubblicata: ${post.views} visualizzazioni, ${post.likes} like${post.virale ? ' — è andata virale' : ''}.`)
    if (rottura) esitoSferzata(st, saved.id, rottura, intr, post.virale)
  } else if (rottura) {
    esitoSferzata(st, saved.id, rottura, intr, false)
  }
  if (en) registraTesi(st, en, intr, kept)
  log(`Tavola ${n}: interesse ${(intr * 100).toFixed(0)}, novità ${(nov * 100).toFixed(0)}, progresso ${(progress * 100).toFixed(0)}.`)
  const genes = res.genome.length > 16 ? [...res.genome.slice(0, 6), ...res.genome.slice(-10)] : res.genome
  const genome: Genome & { forma?: Forma } = { id: uid(), workId: id, day: st.day, interest: intr, tone: tone.id, ricercaId: st.ricerca?.id, gestures: genes, forma: scena?.forma }
  if (kept && intr > 0.5 && res.genome.length) {
    st.repertorio = [...(st.repertorio ?? []), genome]
      .sort((a, b) => (b.interest - (st.day - b.day) * 0.004) - (a.interest - (st.day - a.day) * 0.004))
      .slice(0, 60)
  }
  getScuola(st)!.registro = [...getScuola(st)!.registro, { day: st.day, features: f, kept, novelty: nov, interest: intr, flaws: fl.map(x => x.flaw), targets: Object.keys(intention.targets).length, tone: tone.id, face: F.face as FaceId, qualita: red.qualita }].slice(-40)
  // archivio degli stili: una tavola per casella, vince la migliore (qualità = interesse senza rumore né difetti)
  if (kept && res.genome.length) {
    const dom = (['punti', 'linee', 'superfici'] as const).reduce((a, k) => (f[k] > f[a] ? k : a), 'superfici' as 'punti' | 'linee' | 'superfici')
    const cell = `${Math.min(3, Math.floor(f.densita * 4))}·${dom}·${f.luminosita > 0.5 ? 'chiara' : 'scura'}`
    const quality = intr * (1 - (f.rumore ?? 0)) * (1 - Math.min(0.6, fl.reduce((a, x) => a + x.severity, 0) * 0.3))
    st.archivio ??= {}
    const prev = st.archivio[cell]
    if (!prev || quality > prev.quality) {
      st.archivio[cell] = { ...genome, quality, cell }
      log(`Archivio degli stili: nuova migliore nella casella ${cell} (${(quality * 100).toFixed(0)}).`)
    }
  }
  if (st.ricerca && !st.ricerca.closed) {
    st.ricerca.workIds.push(id)
    if (kept && held[0]) st.ricerca.findings = [...st.ricerca.findings, held[0]].slice(-12)
  }
  return {
    work: saved,
    genome: res.genome.length ? genome : null,
    bored: [...args.filter(a => acc.has(a.id) && a.voice === 'memoria').map(a => a.claim), ...crit.died.map(c => `il criterio ${c}`)],
    newborn: crit.newborn,
  }
}

export async function loadOrCreate(): Promise<AgentState> {
  const st = await T.getState()
  if (st) {
    aggiornaSospese(st); aggiornaRicette(st); aggiornaCosmici(st)
    // campi aggiunti dopo la prima versione
    st.history ??= []
    st.sites ??= DEFAULT_SITES.slice()
    return st
  }
  const { initialState } = await import('./mind/poetics')
  const fresh = initialState()
  await T.putState(fresh)
  return fresh
}



// ── il reel: un beat suo, la scena smontata, una coreografia che si evolve ──
type ConMovimento = AgentState & { beat?: Gusto; movimento?: { memoria: Coreografia[]; rel: Record<string, Partial<Record<Accoppiamento, number>>>; diario: string[] } }
/** le tavole di un reel stanno tutte nello stesso formato (quello della maggioranza): una tavola 4:5 in mezzo a tavole
 *  verticali non si mette su una fascia di carta, resta fuori */
function stessoFormato(fs: Sheet[]): Sheet[] {
  const asp = (f: Sheet) => Math.round(f.H / f.W * 10) / 10, conta = new Map<number, number>(); for (const f of fs) conta.set(asp(f), (conta.get(asp(f)) ?? 0) + 1)
  const top = [...conta.entries()].sort((a, b) => b[1] - a[1])[0]?.[0], tenute = fs.filter(f => asp(f) === top)
  return tenute.length >= 3 ? tenute : fs
}
/** il reel: le tavole come sono, che si fanno (hands/genesi), su un brano che dura quanto loro. Nient'altro */
async function reelTavole(st0: AgentState, r: () => number, fogli: Sheet[], parola: string, log: (m: string) => void, opera?: SpecOpera): Promise<{ video: Blob; audio: Blob } | null> {
  if (typeof VideoEncoder === 'undefined' || !fogli.length) return null
  const st = st0 as ConMovimento
  const { giraGenesi, durataTavola } = await import('./hands/genesi')
  // le frasi che passano nel reel: il redattore delle prossime tavole sa che sono già dette
  { const RR = st0 as AgentState & { reelRecenti?: { motivi: string[][]; frasi: string[] } }, rec = (RR.reelRecenti ??= { motivi: [], frasi: [] })
    rec.frasi = [...rec.frasi, ...fogli.flatMap(f => f.layers.filter(l => l.meta?.text).map(l => normaTesto(l.meta!.text)).filter(n => n.length >= 3))].slice(-120) }
  await loadLabFonts()
  const servono = fogli.reduce((a, f) => a + durataTavola(f), 0)
  // il brano dell'episodio: l'hanno scritto e suonato gli autori delle tavole, deciso con la serie; dura quanto le tavole
  if (opera) try {
    const { componiOpera, wavOpera } = await import('./suono/opera')
    const op = componiOpera({ ...opera, tavole: fogli.length, secondi: Math.round(Math.max(10, Math.min(40, servono))) })
    const video = await giraGenesi({ fogli, durata: op.durata, confini: op.tavole.map(x => x.da), beat: op.beat, cassa: op.cassa })
    if (video instanceof Blob) { (st0 as AgentState & { ultimoReelModo?: string }).ultimoReelModo = 'genesi'
      log(`Reel: le ${fogli.length} tavole di oggi come sono, che si fanno strato per strato, sul brano dei loro autori.`)
      return { video, audio: new Blob([new Uint8Array(wavOpera(op))], { type: 'audio/wav' }) } }
  } catch (e) { log(`Brano dell'episodio: ${e instanceof Error ? e.message : e}; suono un beat.`) }
  const gusto = st.beat ?? (st.beat = { stili: [], pattern: [] })
  let migliore: { audio: AudioBuffer; brano: Awaited<ReturnType<typeof suonaBeat>>['brano']; voto: number; stile: ReturnType<typeof scegliStile> } | null = null
  for (let k = 0; k < 3; k++) {
    const stile = scegliStile(gusto, r, st.day)
    const b = await suonaBeat(stile, { seme: Math.floor(r() * 1e9), parola, secondi: Math.max(8, Math.min(40, servono + 1)), memoria: gusto.pattern })
    const o = ascoltaBeat(b.audio, b.brano.cassa, b.brano.rullante)
    premiaStile(gusto, stile.id, Math.max(0, Math.min(1, (o.voto + 1) / 3)))
    if (!migliore || o.voto > migliore.voto) migliore = { ...b, voto: o.voto, stile }
  }
  const { audio, brano, stile } = migliore!
  gusto.pattern = [...gusto.pattern, brano.pattern].slice(-24)
  ;(st as ConMovimento & { ultimoReelStile?: string }).ultimoReelStile = stile.id
  const video = await giraGenesi({ fogli, durata: brano.durata, beat: brano.beat, cassa: brano.cassa }).catch(e => { log(`Genesi: ${e instanceof Error ? e.message : e}`); return null })
  if (!(video instanceof Blob)) return null
  ;(st0 as AgentState & { ultimoReelModo?: string }).ultimoReelModo = 'genesi'
  log(`Reel: le ${fogli.length} tavole di oggi come sono, che si fanno strato per strato (${Math.round(Math.min(brano.durata, servono))} s).`)
  return { video, audio: wav(audio) }
}

/** la tavola viva: una tavola sola, la più forte del giorno, che si costruisce e poi resta viva per tutto il brano (i
 *  livelli generati, shader, trame e figure, continuano a crescere e a respirare). È una modalità accanto al reel di più
 *  tavole: con la genesi una tavola sola dura al più 5,6 s (durataTavola), qui il brano è suo e lungo quanto serve a viverla */
async function reelViva(st0: AgentState, r: () => number, s: Sheet, parola: string, log: (m: string) => void): Promise<{ video: Blob; audio: Blob } | null> {
  if (typeof VideoEncoder === 'undefined') return null
  const st = st0 as ConMovimento
  await loadLabFonts()
  const vivi = s.layers.filter(l => l.genera).length, parole = s.layers.filter(l => l.meta?.text).reduce((a, l) => a + l.meta!.text.split(/\s+/).length, 0)
  // quanto dura: il tempo di costruirla, di leggerla con calma e di vederla vivere (più a lungo se ha più livelli vivi)
  const secondi = Math.round(Math.max(14, Math.min(28, 8 + parole * 0.35 + vivi * 1.5)))
  const gusto = st.beat ?? (st.beat = { stili: [], pattern: [] })
  let migliore: { audio: AudioBuffer; brano: Awaited<ReturnType<typeof suonaBeat>>['brano']; voto: number; stile: ReturnType<typeof scegliStile> } | null = null
  for (let k = 0; k < 3; k++) {
    const stile = scegliStile(gusto, r, st.day)
    const b = await suonaBeat(stile, { seme: Math.floor(r() * 1e9), parola, secondi, memoria: gusto.pattern })
    const o = ascoltaBeat(b.audio, b.brano.cassa, b.brano.rullante)
    premiaStile(gusto, stile.id, Math.max(0, Math.min(1, (o.voto + 1) / 3)))
    if (!migliore || o.voto > migliore.voto) migliore = { ...b, voto: o.voto, stile }
  }
  const { audio, brano, stile } = migliore!
  gusto.pattern = [...gusto.pattern, brano.pattern].slice(-24)
  ;(st as ConMovimento & { ultimoReelStile?: string }).ultimoReelStile = stile.id
  const { giraTavole } = await import('./hands/animata')
  // si costruisce nel primo terzo, i testi si scrivono, poi vive: la luce passa, la camera respira appena
  const anim = { vita: 1, costruzione: 0.55, ordine: 'strati' as const, luce: 0.35 + r() * 0.3, camera: 0.2 + r() * 0.25, parole: 'scrive' as const, passaggio: 'dissolvenza' as const }
  const video = await giraTavole({ fogli: [s], anim: [anim], brano }).catch(e => { log(`Tavola viva: ${e instanceof Error ? e.message : e}`); return null })
  if (!(video instanceof Blob)) return null
  ;(st0 as AgentState & { ultimoReelModo?: string }).ultimoReelModo = 'viva'
  log(`Reel: la tavola viva (${Math.round(brano.durata)} s, ${vivi} livelli vivi): si costruisce, si legge e resta viva.`)
  return { video, audio: wav(audio) }
}

async function faiReel(st0: AgentState, r: () => number, fogli: Sheet[], info: { rel?: string; interesse: number }[], t: { autori?: (string | undefined)[]; domanda?: string; conclusione?: string; face: FaceId; parola: string; esclusi?: string[]; effort?: Effort }, log: (m: string) => void): Promise<{ video: Blob; audio: Blob } | null> {
  const st = st0 as ConMovimento
  // le tavole che hanno poco da far vedere (solo testo su un fondo) restano fuori dal reel, se ne restano almeno due
  {
    const TESTI = new Set(['testo', 'tipografia', 'etichette', 'firma', 'piastra'])
    const corpo = (s: Sheet) => s.layers.filter(l => !TESTI.has(l.kind) && l.scale < 0.99).length
    const tieni = fogli.map((f, i) => ({ i, c: corpo(f) })).filter(x => x.c >= 2).map(x => x.i)
    // e quelle povere a vedersi (poco contrasto, pochi bordi) cedono il posto alle più ricche, se ce ne sono abbastanza
    const ricco = (s: Sheet) => { const c = flatten(s, 0.04), d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data, w = c.width; let m = 0, m2 = 0, bordi = 0, n = 0; for (let i = 0; i < d.length; i += 4) { const l = (d[i] + d[i + 1] + d[i + 2]) / 765; m += l; m2 += l * l; n++; if ((i / 4) % w && Math.abs(l - (d[i - 4] + d[i - 3] + d[i - 2]) / 765) > 0.12) bordi++ } return Math.sqrt(Math.max(0, m2 / n - (m / n) ** 2)) + (bordi / n) * 0.8 + 0.06 * Math.min(3, s.layers.filter(l => /retino|punti|grana|pattern|duotono|sfasa|ornato|caleido/.test(l.kind) || (l.blend !== 'source-over' && !TESTI.has(l.kind))).length) }
    const rv = tieni.map(i => ricco(fogli[i])), top = Math.max(...rv, 1e-6)
    const ricche = tieni.filter((_, k) => rv[k] >= top * 0.45)
    if (ricche.length >= 3) tieni.splice(0, tieni.length, ...ricche)
    if (tieni.length >= 2 && tieni.length < fogli.length) { log(`Reel: lascio fuori ${fogli.length - tieni.length} tavole che sono solo parole.`); fogli = tieni.map(i => fogli[i]); info = tieni.map(i => info[i]) }
  }
  // poche tavole fanno un reel che gira a vuoto: ne riprende dal cassetto, di altri giorni, quelle che hanno a che fare con la parola e più materia
  // le tavole del cassetto già passate in un reel recente non tornano (gli ultimi 40 usi)
  const GR = st0 as AgentState & { giaNeiReel?: string[] }
  const usa = (id: string) => { GR.giaNeiReel = [...(GR.giaNeiReel ?? []).filter(x => x !== id), id].slice(-40) }
  // la memoria dei reel recenti: i motivi (generatori e forme) e le frasi già passate negli ultimi reel non tornano subito
  const RR = st0 as AgentState & { reelRecenti?: { motivi: string[][]; frasi: string[] } }
  const rec = (RR.reelRecenti ??= { motivi: [], frasi: [] })
  const motiviDi = (f: Sheet) => [...new Set(f.layers.filter(l => !l.meta?.text && !/fondo|colore|grana|campo|ombra/.test(l.kind)).map(l => l.genera?.tool ?? l.kind))]
  const recenti = new Set(rec.motivi.slice(-3).flat())
  const giaVisti = (f: Sheet) => { const m = motiviDi(f); return m.length ? m.filter(x => recenti.has(x)).length / m.length : 0 }
  if (fogli.length < 4 && !formato.verticale) {
    try {
      const tutte = await T.listWorks(), nel = new Set(await T.nelCassetto()), via = new Set([...(t.esclusi ?? []), ...((st0 as AgentState & { giaNeiReel?: string[] }).giaNeiReel ?? [])])
      const radice = t.parola.toLowerCase().slice(0, 5)
      const cand = tutte.filter(w => nel.has(w.id) && !via.has(w.id)).map(w => ({ w, v: 0.6 * w.interest + 0.4 * (w.visual?.features ? gustoVisivo(st0, w.visual.features) : 0.5) + (radice && `${w.title ?? ''} ${w.intention?.word ?? ''}`.toLowerCase().includes(radice) ? 0.5 : 0) })).sort((a, b) => b.v - a.v)
      let presi = 0
      for (const { w } of cand) { if (fogli.length >= 4) break; const j = await T.prendiFoglio(w.id); if (!j) continue; usa(w.id); fogli = [...fogli, await ricostruisci(JSON.parse(j))]; info = [...info, { interesse: w.interest }]; presi++ }
      if (presi) log(`Reel: le tavole di oggi sono poche, ne riprendo ${presi} dal cassetto.`)
    } catch (e) { log(`Cassetto: ${e instanceof Error ? e.message : e}`) }
  }
  // una tavola astratta in mezzo, spesso (quanto spesso è un suo tratto, che si evolve): una pausa senza parole.
  // O una tavola di un altro giorno, dal cassetto, senza le sue parole (la più ricca di materia); o la muffa protagonista che cresce da sola
  {
    const MM = (st0 as ConMovimento).movimento
    const SP = st0 as AgentState & { astratta?: { p: number } }
    const pA = (SP.astratta ??= { p: 0.65 }).p
    ;(st0 as AgentState & { ultimoReelAstratta?: boolean }).ultimoReelAstratta = false
    if (fogli.length >= 2 && !formato.verticale && r() < pA) {
      const TXT = /testo|tipografia|etichette|firma|piastra/
      const mezzo = Math.floor(fogli.length / 2), vicina = fogli[mezzo - 1] ?? fogli[0]
      let astratta: Sheet | null = null, come = ''
      const qa = r()
      // spesso un suo mondo composto (fondale, principale, controcanto, intarsio, dettaglio) che cresce strato su strato
      if (qa < 0.55) { try { const cands = [0, 1, 2, 3].map(() => fogliMondi(st0, r, vicina, 1)[0]).filter(Boolean); astratta = cands.sort((a, b) => giaVisti(a) - giaVisti(b))[0] ?? null; come = 'un mio mondo composto, a strati' } catch { astratta = null } }
      if (!astratta && qa < 0.8) {
        try {
          const tutte = await T.listWorks(), nel = new Set(await T.nelCassetto()), via = new Set([...(t.esclusi ?? []), ...((st0 as AgentState & { giaNeiReel?: string[] }).giaNeiReel ?? [])])
          const c = tutte.filter(w => nel.has(w.id) && !via.has(w.id)).map(w => ({ w, v: w.visual?.features ? gustoVisivo(st0, w.visual.features) : 0 })).sort((a, b) => b.v - a.v).slice(0, 6)
          const sc = c[Math.floor(r() * c.length)]
          const j = sc ? await T.prendiFoglio(sc.w.id) : null; if (sc) usa(sc.w.id)
          if (j) { const f = await ricostruisci(JSON.parse(j)); const ls = f.layers.filter(l => !TXT.test(l.kind)); if (ls.length >= 2) { astratta = { ...f, layers: ls }; come = 'una tavola di un altro giorno, senza parole' } }
        } catch { /* niente */ }
      }
      if (!astratta) {
        // la muffa protagonista: grande, sul fondo della tavola vicina, con la sua materia sotto
        const bg = vicina.bg, lb = (() => { const m = bg.replace('#', ''); if (m.length < 6) return 0.5; return [0, 2, 4].reduce((a, i, k) => a + [0.2126, 0.7152, 0.0722][k] * parseInt(m.slice(i, i + 2), 16) / 255, 0) })()
        const tit = vicina.layers.find(l => l.meta?.ruolo === 'titolo')
        const colore = tit?.meta?.color && Math.abs(lum0(tit.meta.color) - lb) > 0.35 ? tit.meta.color : lb > 0.5 ? '#1c1a17' : '#efe9dc'
        const seme = Math.floor(r() * 1e9), cv = disegnaMuffa(seme, colore, 900)
        const G = (st0 as AgentState & { scalaMuffa?: { m: number } }).scalaMuffa
        const scala = Math.max(1.0, Math.min(1.45, (G?.m ?? 0.45) * 2.4 + (r() - 0.5) * 0.3))
        let f = emptySheet(vicina.W, vicina.H, bg)
        const materia = vicina.layers.find(l => /retino|pattern|grana|punti|sfasa/.test(l.kind) && l.scale >= 0.99)
        if (materia) f = { ...f, layers: [materia] }
        f = { ...f, layers: [...f.layers, { id: 'astratta', kind: 'motivo', canvas: cv, x: 0.5 + (r() - 0.5) * 0.1, y: 0.47 + (r() - 0.5) * 0.1, scale: scala, rot: r() * 6.283, alpha: 1, blend: 'source-over', genera: { tool: 'muffa', p: { seme, colore, S: 900, scala } } }] }
        astratta = f; come = 'la muffa da sola'
      }
      ;(st0 as AgentState & { ultimoReelAstratta?: boolean }).ultimoReelAstratta = !!astratta
      if (astratta) { fogli = [...fogli.slice(0, mezzo), astratta, ...fogli.slice(mezzo)]; info = [...info.slice(0, mezzo), { interesse: 0.5 }, ...info.slice(mezzo)]; log(`Reel: in mezzo una tavola astratta (${come}).`) }
      // e a volte un secondo mondo in chiusura: il reel non finisce sulle parole
      const RM = (st0 as AgentState & { reelMondi?: { p: number } }).reelMondi?.p ?? 0.3
      if (fogli.length >= 3 && r() < RM) { try { const m = [0, 1, 2, 3].map(() => fogliMondi(st0, r, fogli[fogli.length - 1], 1)[0]).filter(Boolean).sort((a, b) => giaVisti(a) - giaVisti(b))[0]; fogli = [...fogli, m]; info = [...info, { interesse: 0.5 }]; log('Reel: chiudo su un mio mondo.') } catch { /* niente */ } }

      void MM
    }
  }
  // niente doppioni nello stesso reel: la stessa tavola (con o senza parole) entra una volta sola,
  // e una frase già detta non torna su un'altra tavola (nemmeno a pezzi: FRANCOBOLLO, poi FRANCO, poi BOLLO)
  {
    const TXT = (l: Sheet['layers'][number]) => !!l.meta?.text
    const firma = (f: Sheet) => new Set(f.layers.filter(l => !TXT(l)).map(l => `${l.kind}:${Math.round(l.x * 12)}:${Math.round(l.y * 12)}:${Math.round(l.scale * 6)}:${l.canvas?.width ?? 0}`))
    const viste: Set<string>[] = [], tenute: number[] = []
    fogli.forEach((f, i) => {
      const fi = firma(f)
      const doppia = fi.size > 0 && viste.some(v => { let c = 0; fi.forEach(x => { if (v.has(x)) c++ }); return c / Math.min(fi.size, v.size || 1) >= 0.6 })
      if (!doppia || fogli.length - (i - tenute.length) <= 2) { viste.push(fi); tenute.push(i) }
    })
    if (tenute.length < fogli.length) log(`Reel: tolgo ${fogli.length - tenute.length} tavole che erano già nel reel.`)
    fogli = tenute.map(i => fogli[i]); info = tenute.map(i => info[i])
    const norm = (x: string) => x.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim()
    const dette: string[] = [], giaDette = rec.frasi.slice(-80)
    let tolte = 0, vuote = 0
    // il riquadro di un livello sulla tavola (in frazioni): serve a togliere con la scritta anche la sua piastra
    const scatola = (f: Sheet, l: Sheet['layers'][number]) => { const lato = Math.min(f.W, f.H) * l.scale, k = lato / Math.max(l.canvas.width, l.canvas.height), w = l.canvas.width * k / f.W, h = l.canvas.height * k / f.H
      return { x0: l.x - w / 2, x1: l.x + w / 2, y0: l.y - h / 2, y1: l.y + h / 2 } }
    fogli = fogli.map(f => {
      const via: ReturnType<typeof scatola>[] = []
      let layers = f.layers.filter(l => {
        if (!TXT(l)) return true
        const n = norm(l.meta!.text)
        if (n.length < 3) return true
        if (dette.some(d => d.includes(n) || n.includes(d)) || giaDette.some(d => d === n || (n.length > 12 && (d.includes(n) || n.includes(d))))) { tolte++; via.push(scatola(f, l)); return false }
        dette.push(n); return true
      })
      // un blocco pieno di un colore solo, senza una scritta sopra, è una piastra vuota: nel reel non entra
      const testiQui = layers.filter(TXT).map(l => scatola(f, l))
      const pieno = (l: Sheet['layers'][number]) => { try { const c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(l.canvas, 0, 0, 8, 8); const d = g.getImageData(0, 0, 8, 8).data
        let mn = [255, 255, 255], mx = [0, 0, 0]; for (let p = 0; p < 64; p++) { if (d[p * 4 + 3] < 230) return false; for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], d[p * 4 + k]); mx[k] = Math.max(mx[k], d[p * 4 + k]) } }
        return mx.every((v, k) => v - mn[k] < 14) } catch { return false } }
      const prima = layers.length
      // la campitura voluta dall'assemblea (il rettangolo di colore che dialoga con la figura) non è una piastra vuota
      layers = layers.filter(l => { if (TXT(l) || l.scale >= 0.99 || l.genera || l.kind === 'campitura') return true
        if (!pieno(l)) return true
        const b = scatola(f, l); return testiQui.some(v => { const cx = (v.x0 + v.x1) / 2, cy = (v.y0 + v.y1) / 2; return cx > b.x0 && cx < b.x1 && cy > b.y0 && cy < b.y1 }) })
      if (layers.length < prima) vuote += prima - layers.length
      // la piastra senza più la sua scritta è un rettangolo vuoto: via anche lei
      if (via.length) layers = layers.filter(l => { if (l.kind !== 'piastra') return true
        const b = scatola(f, l), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2
        return !via.some(v => cx > v.x0 - 0.03 && cx < v.x1 + 0.03 && cy > v.y0 - 0.03 && cy < v.y1 + 0.03) })
      return layers.length === f.layers.length ? f : { ...f, layers }
    })
    if (vuote) log(`Reel: tolgo ${vuote} piastre vuote (blocchi pieni senza scritta).`)
    if (tolte) log(`Reel: ${tolte} scritte già dette in un'altra tavola o in un reel recente, le tolgo.`)
    rec.frasi = [...rec.frasi, ...dette].slice(-120)
    rec.motivi = [...rec.motivi, [...new Set(fogli.flatMap(motiviDi))]].slice(-6)
    const ripetuti = fogli.flatMap(motiviDi).filter(m => recenti.has(m))
    if (ripetuti.length) log(`Reel: motivi già visti nei reel recenti: ${[...new Set(ripetuti)].join(', ')}.`)
  }
  const gusto = st.beat ?? (st.beat = { stili: [], pattern: [] })
  const M = st.movimento ?? (st.movimento = { memoria: [], rel: {}, diario: [] })
  // l'orecchio sceglie: tre beat candidati (stili diversi), vince quello che suona meglio; tutti gli stili prendono il loro voto
  // il tempo di lettura di ogni tavola (parole dei suoi testi), e del reel intero: la musica dura quanto serve
  const parole = (s: Sheet) => s.layers.filter(l => l.meta?.text && l.meta.size * (720 / s.W) >= 24).reduce((a, l) => a + (l.meta!.text.split(/\s+/).filter(Boolean).length), 0)
  const legge = (n: number) => (n ? 1 + n * 0.28 : 0) // il ritmo dei sottotitoli
  // la partitura parte dall'ultima che ha funzionato (a volte da capo): la costruzione a strati si evolve con lui
  const ultimaP = M.memoria.length && r() < 0.3 ? M.memoria[M.memoria.length - 1].partitura : undefined
  await loadLabFonts() // i caratteri delle tavole (fraktur, mono…) devono esserci prima di scrivere
  let scena = smonta(fogli, r, ultimaP)
  void parole
  const lettura = scena.parole.map(legge)
  const forte0 = info.reduce((m, x, i) => (x.interesse > info[m].interesse ? i : m), 0)
  // il brano dura quanto le tavole: ognuna si costruisce e si legge una volta, e torna al massimo una volta, più breve
  const servono = lettura.slice(0, 6).reduce((a, b) => a + Math.max(b + 1.2, 3.2) * 1.45, 0)
  let migliore: { audio: AudioBuffer; brano: Awaited<ReturnType<typeof suonaBeat>>['brano']; voto: number; stile: ReturnType<typeof scegliStile>; orecchio: ReturnType<typeof ascoltaBeat> } | null = null
  for (let k = 0; k < 3; k++) {
    const stile = scegliStile(gusto, r, st.day)
    const b = await suonaBeat(stile, { seme: Math.floor(r() * 1e9), parola: t.parola, secondi: Math.max(8, Math.min(40, servono)), memoria: gusto.pattern })
    const o = ascoltaBeat(b.audio, b.brano.cassa, b.brano.rullante)
    premiaStile(gusto, stile.id, Math.max(0, Math.min(1, (o.voto + 1) / 3)))
    if (!migliore || o.voto > migliore.voto) migliore = { ...b, voto: o.voto, stile, orecchio: o }
  }
  let { audio, brano } = migliore!
  const { stile, orecchio } = migliore!
  ;(st as ConMovimento & { ultimoReelStile?: string }).ultimoReelStile = stile.id
  gusto.pattern = [...gusto.pattern, brano.pattern].slice(-24)
  // la regia del reel (mind/regista): chi cura guarda di che cosa sono fatte le tavole e decide il modo — tavole animate
  // intere, coreografo che le smonta, montaggio a inquadrature, regia di carte su un campo a passi — e lo comanda nei dettagli
  const chiR = alLavoro()
  const corpoR = chiR ? vitaDi(st0)?.ab[chiR.id]?.corpo : undefined
  const geniR = corpoR ? manoGeni(corpoR) : null
  const W_ = typeof window !== 'undefined' ? (window as unknown as { __tavole?: boolean; __reelModo?: ModoReel }) : {}
  const nuvolaR = (geniR?.curiosita ?? 0.5) > 0.4 && r() < 0.5 ? raccoltaACaso(r) : undefined
  // l'assemblea: chi cura e chi ha fatto le tavole decidono insieme come fare il reel e con che musica, combinando
  // liberamente tutte le mani (hands/assemblea). Se vince un modo intero, lo gira quel modo; se vince il reel a strati,
  // ogni tavola la anima chi l'ha fatta, e gli altri ci mettono sopra la loro mano
  let modoAssemblea: ModoReel | undefined
  // la co-progettazione: quando tocca uscire, il reel si fa con le tavole vive della città (pronte, o le migliori),
  // scelte perché raccontano una storia insieme; tra due tavole che hanno qualcosa in comune si passa con quell'elemento,
  // animato da solo; ogni tavola porta le animazioni che chi l'ha fatta ci ha messo dentro
  // la redazione: un reel ha uno stile; quello che non c'entra resta fuori, e senza tre tavole che stanno insieme non esce
  {
    const { redigiReel } = await import('./mind/redazioneReel')
    // quanto devono somigliarsi le tavole e quante tenerne lo dicono le menti che hanno deciso la serie: chi ama la
    // novità e la complessità tollera mondi più lontani, chi ama l'ordine li vuole vicini; chi ama il vuoto ne tiene meno
    const RT = (() => { const Va = vitaDi(st0), menti = ((st0 as AgentState & { ultimoBrief?: StileSerie }).ultimoBrief?.menti ?? []).filter(id => Va?.ab?.[id]?.corpo)
      if (!menti.length) return {}
      const g = menti.map(id => manoGeni(Va!.ab![id].corpo!) as unknown as Record<string, number>), med = (xs: number[]) => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)]
      const tolleranza = med(g.map(x => 20 + 14 * (x.novita ?? 0.5) + 8 * (x.complessita ?? 0.5) - 8 * (x.ordine ?? 0.5) + 4))
      const quante = Math.max(3, Math.min(6, Math.round(med(g.map(x => 3 + 3 * (1 - (x.vuoto ?? 0.5)))))))
      log(`Redazione del reel al tavolo (${menti.map(id => nomeDi(st0, id)).join(', ')}): tollerano mondi lontani fino a ΔE ${Math.round(tolleranza)}, al più ${quante} tavole.`)
      return { tolleranza, quante } })()
    const red = redigiReel(fogli, info.map(x => x.interesse), RT)
    // nei giorni verticali le tavole sono nate per questo reel, nello stesso giorno: la redazione le mette in fila, non le ferma
    if (!red && formato.verticale) log('Redazione del reel: mondi diversi, ma sono le tavole nate oggi per il reel: escono tutte.')
    else if (!red) { log('Redazione del reel: le tavole di oggi non stanno insieme (troppi mondi diversi): il reel non esce, meglio niente che un mescolone.'); return null }
    if (red && red.tieni.length < fogli.length) { fogli = red.tieni.map(i => fogli[i]); info = red.tieni.map(i => info[i]); if (t.autori) t = { ...t, autori: red.tieni.map(i => t.autori![i]) } }
    if (red) log(`Redazione del reel: ${red.perche}.`)
  }
  const daTavole: ({ anima: import('./mind/tavoleVive').AnimaStrato[]; chi: string; id?: string } | null)[] = []
  try {
    const VA = vitaDi(st0) as unknown as { arte?: import('./mind/arte').Arte } | null
    if (VA?.arte) { const TV = await import('./mind/tavoleVive'), { ricostruisci } = await import('./hands/cassetto'), TT = TV.tavoleDi(VA.arte)
      // solo tavole che la città ritiene riuscite: pronte per consenso, o con un buon voto della seduta
      const pool = TV.proponibili(TT).filter(x => /^c\d+-/.test(x.chi) && (x.stato === 'pronta' || TV.migliore(x)!.voto >= 0.5)).sort((a, b) => (b.stato === 'pronta' ? 1 : 0) - (a.stato === 'pronta' ? 1 : 0) || TV.migliore(b)!.voto - TV.migliore(a)!.voto)
      if (pool.length >= 3) {
        // la storia la propongono e la discutono insieme: chi ha tavole in gioco propone la sua (parte da una sua tavola e va
        // avanti col suo gusto), poi tutti valutano tutte le proposte coi loro metri e si arriva al consenso
        const { consensua } = await import('./hands/assemblea'), VB = vitaDi(st0) as unknown as { ab?: Record<string, { corpo?: Parameters<typeof manoGeni>[0]; argomenti?: Record<string, number> }> } | null
        const persona = (id: string) => ({ id, nome: nomeDi(st0, id), geni: (VB?.ab?.[id]?.corpo ? manoGeni(VB.ab[id].corpo!) : {}) as Record<string, number>, interessi: VB?.ab?.[id]?.argomenti ?? {} })
        const proponenti = [...new Set(pool.map(x => x.chi))].filter(id => VB?.ab?.[id]?.corpo).slice(0, 7), P = proponenti.map(persona)
        const Gp = (p: { geni: Record<string, number> }, k: string) => p.geni[k] ?? 0.5
        const storiaDi = (p: ReturnType<typeof persona>) => { const mia = pool.filter(x => x.chi === p.id).sort((a, b) => TV.migliore(b)!.voto - TV.migliore(a)!.voto)[0] ?? pool[0], c = [mia]
          while (c.length < 5) { const ult = c[c.length - 1], nx = pool.filter(x => !c.includes(x)).map(x => ({ x, v: TV.affinita(ult, x) * (0.6 + Gp(p, 'vuoto') * 0.6) + (x.chi !== ult.chi ? 0.1 * Gp(p, 'novita') : 0) + TV.migliore(x)!.voto * 0.3 * Gp(p, 'forza') + (ult.legami.includes(x.id) ? 0.25 : 0) })).sort((a, b) => b.v - a.v)[0]; if (!nx || nx.v < 0.08) break; c.push(nx.x) }
          return c }
        const proposte = new Map<string, typeof pool>(); for (const p of P) { const c = storiaDi(p); if (c.length >= 3) proposte.set(c.map(x => x.id).join('>'), c) }
        const chiavi = [...proposte.keys()]
        let catena: typeof pool = []
        if (chiavi.length) {
          const nomiS = Object.fromEntries(chiavi.map(k => [k, `la storia ${proposte.get(k)!.map(x => `«${x.concetto}»`).join(' → ')}`])) as Record<string, string>
          const tiene = (c: typeof pool) => c.slice(1).reduce((s, x, i) => s + TV.affinita(c[i], x), 0) / Math.max(1, c.length - 1)
          const voci = (c: typeof pool) => new Set(c.map(x => x.chi)).size / c.length, riuscite = (c: typeof pool) => c.reduce((s, x) => s + TV.migliore(x)!.voto, 0) / c.length
          const vuole = (p: ReturnType<typeof persona>, k: string) => { const c = proposte.get(k)!; return tiene(c) * (0.5 + Gp(p, 'vuoto') * 0.5) + voci(c) * (0.2 + Gp(p, 'novita') * 0.4) + riuscite(c) * (0.3 + Gp(p, 'forza') * 0.4) + (c.some(x => x.chi === p.id) ? 0.12 : 0) }
          const verb: string[] = []; const V = consensua(P, chiavi, vuole, r, nomiS, (id: string) => nomeDi(st0, id), 'la storia del reel', verb)
          for (const v of verb) log(`Co-progettazione del reel: ${v}`); catena = proposte.get(V.vince)!
        }
        if (catena.length >= 3) {
          const fogliT: Sheet[] = [], infoT: { interesse: number }[] = [], autoriT: string[] = []
          for (let k = 0; k < catena.length; k++) { const tv = catena[k], v = TV.migliore(tv)!, j = await T.prendiFoglio(v.foglio).catch(() => null); if (!j) continue
            const sh = await ricostruisci(JSON.parse(j)).catch(() => null); if (!sh) continue
            // il passaggio dalla tavola di prima si discute anche lui: il ponte sull'elemento in comune, la sabbia della musica
            // in mezzo, o una dissolvenza; decidono i due autori e chi ha proposto
            const prima = k ? catena[k - 1] : null, ic = prima ? TV.inComune(prima, tv) : null, fp = fogliT[fogliT.length - 1]
            if (prima && fp) { const opz = [...(ic ? ['ponte'] : []), 'sabbia', 'dissolvenza'], nomiP: Record<string, string> = { ponte: `un ponte con l'elemento in comune (${ic?.perche ?? ''})`, sabbia: 'la sabbia della musica in mezzo', dissolvenza: 'una dissolvenza' }
              const chi2 = [...new Set([prima.chi, tv.chi])].filter(id => VB?.ab?.[id]?.corpo).map(persona); const verb: string[] = []
              const sc = chi2.length ? consensua(chi2, opz, (p, o) => o === 'ponte' ? 0.5 + Gp(p, 'simmetria') * 0.4 : o === 'sabbia' ? 0.3 + Gp(p, 'curiosita') * 0.5 : 0.25 + Gp(p, 'vuoto') * 0.4, r, nomiP, (id: string) => nomeDi(st0, id), `il passaggio da «${prima.concetto}» a «${tv.concetto}»`, verb).vince : 'dissolvenza'
              for (const x of verb) log(`Co-progettazione del reel: ${x}`)
              const el = sc === 'ponte' && ic ? fp.layers.filter(l => l.kind === ic.a.kind && !l.meta?.text).sort((a, b) => b.scale - a.scale)[0] : undefined
              if (el) { fogliT.push({ W: fp.W, H: fp.H, bg: fp.bg, layers: [{ ...el, x: 0.5, y: 0.5, scale: Math.min(0.9, el.scale * 1.2), alpha: 1 }] }); infoT.push({ interesse: 0.4 }); autoriT.push(tv.chi); daTavole.push({ anima: [{ mano: 'inchiostro', chi: tv.chi, fondi: 'source-over', alfa: 1 }], chi: tv.chi }) }
              else if (sc === 'sabbia') { fogliT.push({ W: fp.W, H: fp.H, bg: fp.bg, layers: [] }); infoT.push({ interesse: 0.35 }); autoriT.push(tv.chi); daTavole.push({ anima: [{ mano: 'campo', chi: tv.chi, fondi: 'source-over', alfa: 1 }, { mano: 'figura', chi: prima!.chi, fondi: 'multiply', alfa: 0.9 }], chi: tv.chi }) } }
            fogliT.push(sh); infoT.push({ interesse: v.voto }); autoriT.push(tv.chi); daTavole.push({ anima: v.anima, chi: tv.chi, id: tv.id }) }
          if (fogliT.length >= 3) { fogli = fogliT; info = infoT; t = { ...t, autori: autoriT }
            log(`Co-progettazione del reel: la storia di oggi è ${catena.map(x => `«${x.concetto}» (${nomeDi(st0, x.chi)})`).join(' → ')}.`) } else daTavole.length = 0
        }
      }
    }
  } catch (e) { daTavole.length = 0; log(`Co-progettazione: ${e instanceof Error ? e.message : e}`) }
  try {
    const { assemblea, musicaDi, giraAssemblea } = await import('./hands/assemblea')
    const Va = vitaDi(st0) as unknown as { ab?: Record<string, { corpo?: Parameters<typeof manoGeni>[0]; argomenti?: Record<string, number>; rel?: Record<string, { aff?: number }> }>; popolo?: { id: string }[] } | null
    // al tavolo siede chi ha fatto le opere (abitanti veri, con un corpo): niente ruoli che decidono senza aver fatto niente
    // (curatore, tipografo, redazione, le voci «chi pensa a…»); se si è in pochi vengono gli amici di chi ha fatto, che
    // portano le loro competenze. (Il vecchio criterio: chi cura più gli autori, e gli amici di chi cura.)
    const vero = (x: string | undefined): x is string => !!x && /^c\d+-/.test(x) && !!Va?.ab?.[x]?.corpo
    const ids = [...new Set([...(t.autori ?? []), ...((st0 as AgentState & { sedutiOggi?: string[] }).sedutiOggi ?? []).slice(-12)].filter(vero))].slice(0, 8)
    for (const a of [...ids]) if (Va?.ab?.[a]?.rel) for (const [id, x] of Object.entries(Va.ab[a].rel!).sort((p, q) => (q[1].aff ?? 0) - (p[1].aff ?? 0)).slice(0, 2)) { if (ids.length >= 6) break; if (vero(id) && !ids.includes(id) && (x.aff ?? 0) > 0.2) ids.push(id) }
    // e chi lavora agli stessi temi nella sua ricerca: porta la sua competenza al tavolo
    { const RA = (Va as unknown as { arte?: { ricerche?: { chi: string; tema: string; stato?: string }[] } })?.arte?.ricerche ?? [], temiT = new Set([t.parola, ...fogli.map(f => f.layers.map(l => String(l.meta?.text ?? '')).join(' '))].join(' ').toLowerCase().split(/[^a-zàèéìòù]+/).filter(w => w.length > 3))
      for (const R of RA.filter(R => R.stato === 'viva' && temiT.has(R.tema)).sort(() => r() - 0.5)) { if (ids.length >= 8) break; if (vero(R.chi) && !ids.includes(R.chi)) ids.push(R.chi) } }
    if (!ids.length && vero(chiR?.id)) ids.push(chiR!.id)
    if (ids.length) {
      const partecipanti = ids.map(id => ({ id, nome: nomeDi(st0, id), geni: Va!.ab![id].corpo ? manoGeni(Va!.ab![id].corpo!) as Record<string, number> : {}, interessi: Va!.ab![id].argomenti ?? {} }))
      const temaDi = (s: Sheet) => { const ws = s.layers.map(l => String(l.meta?.text ?? '')).join(' ').toLowerCase().split(/[^a-zàèéìòù]+/).filter(w => w.length > 4); return ws.sort((a, b) => b.length - a.length)[0] ?? t.parola }
      const temi = fogli.map(temaDi)
      const D = assemblea({ partecipanti, fogli, autori: t.autori ?? [], temi, voti: info.map(x => x.interesse), titolo: t.parola, r, possibili: W_.__reelModo ? [W_.__reelModo as never] : undefined })
      for (const v of D.verbale) log(`Assemblea del reel: ${v}`)
      // le animazioni che stanno nelle tavole vive valgono: la tavola si anima come l'ha pensata chi l'ha fatta
      if (daTavole.length === fogli.length && D.modo === 'strati') for (let k = 0; k < D.ordine.length; k++) { const x = daTavole[D.ordine[k]]; if (x?.anima.length) D.sezioni[k] = { chi: x.chi, strati: x.anima.map(a => ({ ...a, mano: a.mano as never, fondi: a.fondi as GlobalCompositeOperation })) } }
      if (D.modo === 'strati') {
        const secondi = D.ordine.map(i => 4 + Math.min(3, (info[i]?.interesse ?? 0.5) * 4))
        // si ascolta prima di usarla: se quasi non si sente (tutta sotto le frequenze che l'orecchio coglie, o troppo debole),
        // si rifà con la proposta che veniva dopo nel consenso
        const { ascolta, MUSICHE: TUTTE } = await import('./hands/assemblea')
        // la musica la compongono loro: un brano intero, e le tavole cadono sui confini delle sue sezioni
        // un reel dura quanto serve a vedere le tavole (2–6 s l'una, al più 35 s): non un brano da tre minuti con tavole ferme
        const secondiReel = Math.round(Math.max(15, Math.min(35, D.sezioni.length * 5.5 + 4)))
        let suono = musicaDi(D, partecipanti, temi, { seme: Math.floor(r() * 1e9), secondi: secondiReel })
        for (const alt of TUTTE.filter(m => m !== D.musica)) { const a = ascolta(suono); if (a.centro > 140 && a.forza > 0.02) break
          log(`Assemblea del reel: ascoltano il brano (${D.musica}): quasi non si sente (baricentro ${Math.round(a.centro)} Hz, forza ${a.forza.toFixed(3)}); lo riscrivono, ${alt}.`); D.musica = alt; suono = musicaDi(D, partecipanti, temi, { seme: Math.floor(r() * 1e9), secondi: secondiReel }) }
        for (const x of suono.descrizione) log(`Il brano dell'assemblea: ${x}.`)
        log(`Reel a strati: ${D.sezioni.length} tavole, ${new Set(D.sezioni.flatMap(s => s.strati.map(x => x.chi))).size} mani; ${Math.round(suono.durata)} secondi di musica loro.`)
        // la genesi: il reel è la tavola che si fa (ogni strato nasce come è stato disegnato), non un motore che ci gira sopra
        const { giraGenesi } = await import('./hands/genesi')
        const ordG = stessoFormato(D.ordine.map(i => fogli[i])), confG = suono.opera?.tavole?.length === ordG.length ? suono.opera.tavole.map(x => x.da) : undefined
        const video = W_.__reelModo ? await giraAssemblea({ fogli, D, suono, temi, secondi, carattere: t.face }).catch(e => { log(`Reel a strati: ${e instanceof Error ? e.message : e}`); return null })
          : await giraGenesi({ fogli: ordG, durata: suono.durata, confini: confG, beat: suono.opera?.beat, cassa: suono.opera?.cassa }).catch(e => { log(`Genesi: ${e instanceof Error ? e.message : e}`); return null })
        if (!W_.__reelModo) log(`Reel: la genesi delle ${ordG.length} tavole, ogni strato nasce lungo il suo tratto; nessun filtro sopra.`)
        { const rg = D.verbale.find(x => x.startsWith('Regia:')); if (rg) log(rg) }
        if (video instanceof Blob) { try { const VA = vitaDi(st0) as unknown as { arte?: import('./mind/arte').Arte } | null; if (VA?.arte) for (const x of daTavole) { const tv = x?.id ? VA.arte.tavole?.l.find(z => z.id === x.id) : undefined; if (tv) { tv.stato = 'uscita'; tv.uscita = st0.day } } } catch { /* */ }
          return { video, audio: suono.wav } }
      } else {
        modoAssemblea = D.modo as ModoReel
        // anche negli altri modi la musica la compongono loro: il brano intero prende il posto del beat
        const op = musicaDi(D, partecipanti, temi, { seme: Math.floor(r() * 1e9), secondi: Math.round(Math.max(15, Math.min(35, D.sezioni.length * 5.5 + 4))) }).opera!
        const ab = new AudioBuffer({ numberOfChannels: 2, length: op.L.length, sampleRate: op.sr }); ab.getChannelData(0).set(op.L); ab.getChannelData(1).set(op.R)
        const cambio = op.sezioni.map(x => x.da).sort((a, b) => Math.abs(a - op.durata / 2) - Math.abs(b - op.durata / 2))[0] ?? op.durata / 2
        audio = ab; brano = { ...brano, descr: `brano composto da ${partecipanti.map(p => p.nome).join(', ')}`, bpm: op.bpm, beat: op.beat, battute: op.battute, durata: op.durata, cassa: op.cassa, rullante: op.rullante, hat: op.hat, battere: op.battere, cambio, energia: op.energia }
        for (const x of op.descrizione) log(`Il brano dell'assemblea: ${x}.`)
      }
    }
  } catch (e) { log(`Assemblea del reel: ${e instanceof Error ? e.message : e}`) }
  // la genesi anche qui: le tavole si fanno a tempo del brano; i vecchi modi (coreografo, montaggio, regia…) solo se chiesti
  if (!W_.__reelModo && !W_.__tavole) {
    try {
      const { giraGenesi } = await import('./hands/genesi')
      const video = await giraGenesi({ fogli: stessoFormato(fogli), durata: brano.durata, beat: brano.beat, cassa: brano.cassa })
      if (video instanceof Blob) { log(`Reel: la genesi delle ${fogli.length} tavole, ogni strato nasce lungo il suo tratto; nessun filtro sopra.`); (st0 as AgentState & { ultimoReelModo?: string }).ultimoReelModo = 'genesi'; return { video, audio: wav(audio) } }
    } catch (e) { log(`Genesi: ${e instanceof Error ? e.message : e}`) }
  }
  const pianoR = progettaReel(st0, r, fogli, { rels: info.map(x => x.rel), geni: geniR, chi: chiR?.nome, nuvola: nuvolaR, forza: W_.__tavole ? 'tavole' : W_.__reelModo ?? modoAssemblea })
  for (const p of pianoR.perche) log(`Regia del reel: ${p}.`)
  ricordaReel(st0, pianoR.modo)
  ;(st0 as AgentState & { ultimoReelModo?: string }).ultimoReelModo = pianoR.modo
  if (pianoR.modo === 'tavole' && pianoR.anim) {
    const { giraTavole } = await import('./hands/animata')
    log(`Reel: tavole animate, intere (${fogli.length} tavole; ${pianoR.anim.map(a => `${a.ordine}${a.costruzione ? '' : ' ferma'}/${a.passaggio}`).join(', ')}).`)
    const video = await giraTavole({ fogli, anim: pianoR.anim, brano }).catch(e => { log(`Reel di tavole: ${e instanceof Error ? e.message : e}`); return null })
    if (video instanceof Blob) return { video, audio: wav(audio) }
    pianoR.modo = 'coreografo'
  }
  if (pianoR.modo === 'montaggio' && pianoR.genoma) {
    const { evolviMontaggio, rendiReel } = await import('./hands/montaggio')
    const MG = st0 as AgentState & { montaggi?: import('./hands/montaggio').Genoma[] }
    const tav = fogli.map((f, i) => ({ img: flatten(f, 1080 / f.W), titolo: '', testo: '', parola: t.parola, interesse: info[i]?.interesse ?? 0.5 }))
    const seme = Math.floor(r() * 1e9)
    const ev = evolviMontaggio(brano, tav, {}, seme, MG.montaggi ?? [], pianoR.genoma)
    const conta: Record<string, number> = {}; for (const x of ev.s) conta[x.inq] = (conta[x.inq] ?? 0) + 1
    log(`Reel: montaggio a inquadrature (${ev.s.length} riprese: ${Object.entries(conta).map(([k, n]) => `${k} ${n}`).join(', ')}; cassa ${ev.g.cassa}, rullante ${ev.g.rullante}, charleston ${ev.g.hat}).`)
    const video = await rendiReel({ brano, tavole: tav, riprese: ev.s, genoma: ev.g, nome: 'copibolo', carattere: t.face, seme }).catch(e => { log(`Montaggio: ${e instanceof Error ? e.message : e}`); return null })
    if (video) { MG.montaggi = [...(MG.montaggi ?? []), ev.g].slice(-12); return { video, audio: wav(audio) } }
    pianoR.modo = 'coreografo'
  }
  if (pianoR.modo === 'regia') {
    const { nuovaRegia } = await import('./hands/regia')
    const n = fogli.length, bar = brano.beat * 4, battute = Math.max(n, Math.round(brano.durata / bar))
    const quote = fogli.map((_, i) => Math.floor(battute / n) + (i < battute % n ? 1 : 0))
    const reg = await nuovaRegia({ linguaggio: '', nome: 'copibolo', N: n, seme: Math.floor(r() * 1e9), bpm: brano.bpm, carattere: t.face, campo: pianoR.campo })
    if (reg) {
      log(`Reel: regia di carte su un campo di ${pianoR.campo} (${quote.join('+')} battute).`)
      let t0 = 0
      try {
        for (let i = 0; i < n; i++) {
          const t1 = i === n - 1 ? brano.durata : t0 + quote[i] * bar, dentro = (x: number) => x >= t0 - 1e-6 && x < t1 - 1e-6
          const evI = { beat: brano.beat, battute: quote[i], cassa: brano.cassa.filter(dentro).map(x => x - t0), rullante: brano.rullante.filter(dentro).map(x => x - t0), basso: [], accordi: [], stab: [], crash: [], durata: t1 - t0, energia: brano.energia((t0 + t1) / 2) }
          const frase = fogli[i].layers.filter(l => l.meta?.text).map(l => String(l.meta!.text)).sort((a, b) => b.length - a.length)[0]
          await reg.tavola(fogli[i], evI, { frase: frase && frase.split(/\s+/).length >= 3 ? frase : undefined, rel: info[i]?.rel, ultima: i === n - 1 })
          t0 = t1
        }
        const video = await reg.fine()
        if (video) return { video, audio: wav(audio) }
      } catch (e) { log(`Regia: ${e instanceof Error ? e.message : e}`) }
    }
    pianoR.modo = 'coreografo'
  }
  // il coreografo: la partitura è quella del piano (se il piano era un altro modo e non si è potuto girare, la sua)
  const partR = pianoR.partitura
  if (partR) scena = smonta(fogli, r, partR, true)
  const forte = forte0
  // la domanda si legge sulla prima ripresa, la conclusione sulla penultima: le loro tavole devono restare abbastanza
  const lett2 = lettura.slice()
  const knR = (k: string) => Mpal(st0, k)
  let ev = evolviCoreografia(scena, brano, forte, info.map(x => x.rel), Math.floor(r() * 1e9), M.memoria, M.rel, lett2, knR)
  // più tentativi: altre due versioni (altra partitura, altra costruzione); di ognuna dieci provini, giudicati dal suo occhio:
  // la materia di ogni fotogramma, quanto cambia da un momento all'altro, quante volte torna la stessa tavola. Si gira la migliore.
  {
    const tempi = Array.from({ length: 10 }, (_, i) => (i + 0.5) * brano.durata / 10)
    const giudica = async (sc: typeof scena, e: typeof ev) => {
      let pv: HTMLCanvasElement[] = []
      await giraCoreografia({ scena: sc, brano, coreografia: e.coreografia, riprese: e.riprese, provini: tempi, suiProvini: x => { pv = x } })
      if (!pv.length) return { v: -9, materia: 0, varia: 0, tratti: null as Tratti | null }
      const fs = pv.map(c => measure(rasterize(c, 64)))
      const materia = fs.reduce((a, f) => a + gustoVisivo(st0, f), 0) / fs.length
      const dati = pv.map(c => { const q = document.createElement('canvas'); q.width = 18; q.height = 32; const g0 = q.getContext('2d')!; g0.drawImage(c, 0, 0, 18, 32); return g0.getImageData(0, 0, 18, 32).data })
      let varia = 0; for (let i = 1; i < dati.length; i++) { let d = 0; for (let j = 0; j < dati[i].length; j += 4) d += Math.abs(dati[i][j] - dati[i - 1][j]) + Math.abs(dati[i][j + 1] - dati[i - 1][j + 1]) + Math.abs(dati[i][j + 2] - dati[i - 1][j + 2]); varia += Math.min(1, d / (18 * 32 * 3 * 60)) }
      varia /= dati.length - 1
      const volte = new Map<number, number>(); for (const p of e.riprese) volte.set(p.tav, (volte.get(p.tav) ?? 0) + 1)
      const ripete = [...volte.values()].reduce((a, n) => a + Math.max(0, n - 1), 0) / Math.max(1, e.riprese.length)
      // piena ma leggera: il troppo fitto (complessità alta, niente vuoto) pesa quanto il vuoto
      const fitto = fs.reduce((a, f) => a + Math.max(0, (f.complessita ?? 0) - 0.5) * 2 + Math.max(0, 0.08 - (f.vuoto ?? 0)) * 4, 0) / fs.length
      // i tratti per il giudice: cosa si vede e come si muove, soprattutto all'inizio (il gancio)
      const d01 = (() => { let d = 0; for (let j = 0; j < dati[0].length; j += 4) d += Math.abs(dati[1][j] - dati[0][j]) + Math.abs(dati[1][j + 1] - dati[0][j + 1]) + Math.abs(dati[1][j + 2] - dati[0][j + 2]); return d / (dati[0].length / 4) / 255 })()
      const parole = (sc.parole ?? []).reduce((a: number, w: unknown) => a + (typeof w === 'number' ? w : 0), 0)
      const tratti: Tratti = { materia, cambiamento: varia, ripete, tavole: volte.size / 6, durata: brano.durata / 30, aggancio: d01, apertura: gustoVisivo(st0, fs[0]), testo: Math.min(2, parole / Math.max(1, brano.durata) / 1.5), bpm: ((brano as { bpm?: number }).bpm ?? 120) / 120 }
      // non vince chi ha più materia e movimento: vince chi sta nella misura (abbastanza da guardare, non un affollamento)
      return { v: 1 - 1.5 * Math.abs(materia - 0.4) - 1.2 * Math.abs(varia - 0.25) - 0.5 * ripete + 0.05 * volte.size - fitto, materia, varia, tratti }
    }
    const versioni = [{ scena, ev, ...(await giudica(scena, ev)) }]
    for (let k = 1; k < 3; k++) {
      const sc = partR ? smonta(fogli, r, partR, true) : smonta(fogli, r)
      const e = evolviCoreografia(sc, brano, forte, info.map(x => x.rel), Math.floor(r() * 1e9), M.memoria, M.rel, sc.parole.map(legge), knR)
      versioni.push({ scena: sc, ev: e, ...(await giudica(sc, e)) })
    }
    // l'occhio di Copibolo dà il voto; il giudice (se sa qualcosa, e non in un reel su cinque) aggiunge la sua voce, pesata per quanto sa
    const G = (st0 as AgentState & { giudice?: Giudice }).giudice, c = fiducia(G), libero = r() < 0.2
    const vv = versioni.map(x => x.v), mv = vv.reduce((a, b) => a + b, 0) / vv.length, sv = Math.sqrt(vv.reduce((a, b) => a + (b - mv) ** 2, 0) / vv.length) || 1
    let voti = versioni.map(x => (x.v - mv) / sv)
    if (G && c > 0 && !libero) {
      const th = ipotesi(G, r), pr = versioni.map(x => (x.tratti ? stima(th, x.tratti) : 0)), mp = pr.reduce((a, b) => a + b, 0) / pr.length, sp = Math.sqrt(pr.reduce((a, b) => a + (b - mp) ** 2, 0) / pr.length) || 1
      voti = voti.map((v, i) => (1 - c) * v + c * ((pr[i] - mp) / sp))
    }
    const occhio0 = vv.indexOf(Math.max(...vv)), scelta = voti.indexOf(Math.max(...voti))
    log(G ? `Giudice: ${G.n.toFixed(0)} reel misurati, fiducia ${(c * 100).toFixed(0)}%${libero ? ', questa volta sto fuori (esplorazione)' : scelta !== occhio0 ? ', ha spostato la scelta' : ', d\'accordo con l\'occhio'}.` : 'Giudice: non ha ancora dati, sceglie l\'occhio.')
    const meglio = versioni[scelta]
    segnaPal(st0, 'reel', Math.max(...vv)) // la palestra: quanto bene è riuscito il montaggio con queste manopole
    ;(st0 as AgentState & { ultimoReelTratti?: Tratti; ultimoReelDurata?: number }).ultimoReelTratti = meglio.tratti ?? undefined
    ;(st0 as AgentState & { ultimoReelDurata?: number }).ultimoReelDurata = brano.durata
    scena = meglio.scena; ev = meglio.ev
    log(`Reel: tre versioni provate, giro quella più nella misura (materia ${meglio.materia.toFixed(2)}, cambiamento ${meglio.varia.toFixed(2)}).`)
  }
  // le lettere-forma sono già state disposte smontando le tavole: la partitura le registra com'erano
  if (t.effort) { applicaEffort(ev.coreografia, t.effort); log(`Coreografia: i gesti presi dall'Effort del laboratorio (${descriviEffort(t.effort)}).`) }
  ev.coreografia.partitura = { ...partitura(ev.coreografia.partitura), ...(scena.strati ?? {}), rullante: partitura(ev.coreografia.partitura).rullante, fineFrase: partitura(ev.coreografia.partitura).fineFrase, cambio: partitura(ev.coreografia.partitura).cambio }
  // i testi del reel: la domanda all'inizio, la conclusione verso la fine, impaginati dai suoi generatori, senza aloni
  const testi: { t0: number; t1: number; cv: HTMLCanvasElement }[] = []
  const palette = (s: Sheet) => { const c = flatten(s, 0.05), g = c.getContext('2d')!, d = g.getImageData(0, 0, c.width, c.height).data, out: string[] = []; for (let i = 0; i < d.length; i += 4 * 37) out.push('#' + [d[i], d[i + 1], d[i + 2]].map(v => v.toString(16).padStart(2, '0')).join('')); return out }
  const bar = brano.beat * 4
  const conImg = async (tav: number, s: string, t0: number, t1: number) => { const f = flatten(fogli[tav], 0.5); const p = palette(fogli[tav]); const { cv } = await testoGrafico(f, s, { face: t.face, lettura: 'corsivo', colori: p.slice(0, 5), bg: fogli[tav].bg }, r, ['blocco', 'colonna', 'divaricato', 'verticale']); testi.push({ t0, t1, cv }) }
  // niente testi sovrapposti: le parole del reel sono quelle delle tavole, al loro posto, nel loro carattere (la domanda va nella didascalia)
  void conImg
  let copertinaMs = 0
  let legg = { media: 0, peggiore: 0, salvati: 0, campioni: 0 }
  // la raccolta: in parte dei reel i passaggi tra tavole avvengono attraverso una nuvola di punti (da Gather)
  const semeR = Math.floor(brano.bpm * 1000 + ev.riprese.length * 7 + Date.now() % 997)
  const rR = (() => { let x = semeR >>> 0; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296) })()
  const opR = (typeof window !== 'undefined' && (window as unknown as { __nuvola?: boolean }).__nuvola) || rR() < 0.45 ? raccoltaACaso(rR) : null
  if (opR) log(`Reel: le figure che contano passano tra le tavole in nuvola di punti (${opR.viaggio}, ${opR.resa}${opR.scia ? ', scia' : ''}${opR.segni ? `, ${opR.segni} mirini` : ''}).`)
  const video = await giraCoreografia({ scena, brano, coreografia: ev.coreografia, riprese: ev.riprese, testi, nuvola: opR, copertina: ms => { copertinaMs = ms }, leggibilita: x => { legg = x } })
  log(`Reel: leggibilità dei testi — pixel senza contrasto sotto le parole ${(legg.media * 100).toFixed(1)}% in media, ${(legg.peggiore * 100).toFixed(1)}% nel fotogramma peggiore; scritti in contrappunto ${legg.salvati} volte su ${legg.campioni}.`)
  if (!video) { log('Il reel non si può fare in questo browser (manca la codifica video).'); return null }
  // memoria del movimento: la coreografia scelta, e gli accoppiamenti che hanno funzionato si rafforzano
  M.memoria = [...M.memoria, ev.coreografia].slice(-20)
  for (const [rel, a] of Object.entries(ev.coreografia.accoppia)) { const x = M.rel[rel] ?? (M.rel[rel] = {}); x[a] = (x[a] ?? 0) * 0.9 + Math.max(0, ev.voto) * 0.1 }
  void stile
  const descr = descriviCoreografia(ev.coreografia)
  M.diario = [...M.diario, descr].slice(-30)
  log(`Reel: musica: ${brano.descr} (orecchio: punch cassa ${orecchio.punchCassa.toFixed(1)} dB, rullante ${orecchio.punchRullante.toFixed(1)} dB, baricentro ${Math.round(orecchio.baricentro)} Hz); ${descr}. Copertina a ${(copertinaMs / 1000).toFixed(1)} s. ${(video.size / 1e6).toFixed(1)} MB.`)
  ;(st as ConMovimento & { copertine?: Record<string, number> }).copertine = { ...((st as ConMovimento & { copertine?: Record<string, number> }).copertine ?? {}), ultima: copertinaMs }
  return { video, audio: wav(audio) }
}

/** le tavole di un reel dei mondi: su un fondo della giornata, un mondo a tutto schermo e a volte un secondo che lo attraversa */
function fogliMondi(st: AgentState, r: () => number, base: Sheet | undefined, n: number): Sheet[] {
  const W0 = base?.W ?? formato.W, H0 = base?.H ?? formato.H, bg = base?.bg ?? '#141414'
  const lb = lum0(bg.length >= 7 ? bg : '#141414')
  const tinte = [...new Set((base?.layers ?? []).map(l => l.meta?.color).filter((c): c is string => !!c && Math.abs(lum0(c) - lb) > 0.35)), lb > 0.5 ? '#1b1a18' : '#efe9dc']
  const out: Sheet[] = []
  for (let i = 0; i < n; i++) {
    let f = emptySheet(W0, H0, bg)
    // spesso il cielo: un fondo cosmico (profondo, una nebulosa accennata, polvere di stelle), e la luce delle linee che si accende sopra
    const cielo = r() < 0.6, vesteF = vesteACaso(r, tinte, cielo || lb < 0.5)
    if (cielo) f = { ...f, bg: '#05050a', layers: [{ id: `cielo${i}`, kind: 'fondo', canvas: fondoCosmico(W0, H0, r, vesteF.colori), x: 0.5, y: 0.5, scale: Math.max(W0, H0) / Math.min(W0, H0), rot: 0, alpha: 1, blend: 'source-over' }] }
    // la composizione: non un pattern piatto, ma ruoli diversi a scale diverse
    // fondale (grande, sfocato, lontano) → principale → controcanto (stesso mondo, appena ruotato: moiré)
    // → intarsio (un altro mondo dentro una forma morbida) → dettaglio fine. Ne usa 3-5, mai sempre gli stessi.
    const scuroF = cielo || lb < 0.5
    const ruoli = ['principale'] as string[]
    if (r() < 0.7) ruoli.unshift('fondale')
    if (r() < 0.45) ruoli.push('controcanto')
    if (r() < 0.55) ruoli.push('intarsio')
    if (r() < 0.5 || ruoli.length < 3) ruoli.push('dettaglio')
    const mondo = (tipo: string, colore: string, veste: ReturnType<typeof vesteACaso>, indirizzo?: string) => {
      const ind = indirizzo ?? indirizzoPer(tipo as 'camera' | 'cristallo', r, String(st.day))
      const crudo = tipo === 'camera' ? disegnaCamera(ind, { S: 900, colore, fondo: null }) : disegnaCristallo(ind, { S: 900, colore, fondo: null })
      return { ind, cv: vesti(crudo, veste) }
    }
    const scegli = () => { const q = r(); return q < 0.45 ? 'camera' : q < 0.88 ? 'cristallo' : 'muffa' }
    const luce = () => cielo ? vesteF.colori[Math.floor(r() * vesteF.colori.length)] : tinte[Math.floor(r() * tinte.length)]
    let principale: { tipo: string; ind: string; colore: string } | undefined
    // lo schema: dove sta il protagonista, dove la controparte, dove resta il vuoto (mai tutto in mezzo, mai tutto pieno)
    const schema = (['centrale', 'terzi', 'terzi', 'orizzonte', 'diagonale'] as const)[Math.floor(r() * 5)]
    const lato = r() < 0.5 ? -1 : 1
    const P = schema === 'centrale' ? { x: 0.5, y: 0.5, s: 1.15 } : schema === 'terzi' ? { x: 0.5 + lato * 0.17, y: 0.5, s: 1.0 } : schema === 'orizzonte' ? { x: 0.5, y: 0.66, s: 1.05 } : { x: 0.5 + lato * 0.14, y: 0.6, s: 0.95 }
    // la controparte (intarsio) dall'altra parte, più piccola; il dettaglio nell'angolo più vuoto
    const C = schema === 'orizzonte' ? { x: 0.5 + lato * 0.22, y: 0.24 } : { x: 0.5 - lato * 0.26, y: schema === 'diagonale' ? 0.26 : 0.3 }
    const D = { x: 0.5 - lato * 0.3, y: schema === 'orizzonte' ? 0.2 : 0.8 }
    // al massimo tre presenze oltre al fondale: le altre tolgono respiro
    while (ruoli.filter(x => x !== 'fondale').length > 3) ruoli.splice(ruoli.lastIndexOf('dettaglio') >= 0 ? ruoli.lastIndexOf('dettaglio') : ruoli.length - 1, 1)
    ruoli.forEach((ruolo, k) => {
      const id = `mm${i}${k}`
      if (ruolo === 'controcanto' && principale && principale.tipo !== 'muffa') {
        const v = vesteACaso(r, tinte, scuroF), { cv } = mondo(principale.tipo, luce(), v, principale.ind)
        f = { ...f, layers: [...f.layers, { id, kind: principale.tipo, canvas: cv, x: P.x + (r() - 0.5) * 0.03, y: P.y, scale: P.s * (1.02 + r() * 0.06), rot: (r() < 0.5 ? 1 : -1) * (0.03 + r() * 0.07), alpha: 0.55, blend: scuroF ? 'screen' : 'multiply' }] }
        return
      }
      let tipo = ruolo === 'principale' ? scegli() : scegli()
      if (ruolo === 'dettaglio' && tipo === 'muffa') tipo = 'cristallo'
      const colore = luce()
      if (tipo === 'muffa') {
        const seme = Math.floor(r() * 1e9), cv = disegnaMuffa(seme, colore, 900)
        f = { ...f, layers: [...f.layers, { id, kind: 'motivo', canvas: cv, x: ruolo === 'principale' ? P.x : C.x, y: ruolo === 'principale' ? P.y : C.y, scale: ruolo === 'principale' ? P.s : 0.45 + r() * 0.15, rot: r() * 6.283, alpha: ruolo === 'fondale' ? 0.35 : 1, blend: 'source-over', genera: { tool: 'muffa', p: { seme, colore, S: 900 } } }] }
        if (ruolo === 'principale') principale = { tipo, ind: '', colore }
        return
      }
      const veste = ruolo === 'principale' ? vesteF : vesteACaso(r, tinte, scuroF)
      let { ind, cv } = mondo(tipo, colore, veste)
      if (ruolo === 'principale') principale = { tipo, ind, colore }
      if (ruolo === 'fondale') {
        // lontano: grande, sfocato, tenue
        const b = newCanvas(cv.width, cv.height), g = b.getContext('2d')!; g.filter = `blur(${Math.round(cv.width * 0.006)}px)`; g.drawImage(cv, 0, 0); cv = b
        f = { ...f, layers: [...f.layers, { id, kind: tipo, canvas: cv, x: 0.5, y: 0.5, scale: 2 + r() * 0.8, rot: r() * 6.283, alpha: 0.3 + r() * 0.15, blend: scuroF ? 'screen' : 'multiply' }] }
      } else if (ruolo === 'intarsio') {
        // un altro mondo che vive dentro una forma morbida (un'ellisse sfumata o la sagoma di una muffa)
        const m = newCanvas(cv.width, cv.height), g = m.getContext('2d')!
        if (r() < 0.5) { const gr = g.createRadialGradient(cv.width / 2, cv.height / 2, 0, cv.width / 2, cv.height / 2, cv.width * (0.3 + r() * 0.15)); gr.addColorStop(0, '#000'); gr.addColorStop(0.65, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, cv.width, cv.height) }
        else { g.filter = `blur(${Math.round(cv.width * 0.02)}px)`; g.drawImage(disegnaMuffa(Math.floor(r() * 1e9), '#000', cv.width), 0, 0); g.filter = 'none' }
        g.globalCompositeOperation = 'source-in'; g.drawImage(cv, 0, 0); cv = m
        f = { ...f, layers: [...f.layers, { id, kind: tipo, canvas: cv, x: C.x, y: C.y, scale: 0.45 + r() * 0.15, rot: r() * 6.283, alpha: 1, blend: 'source-over' }] }
      } else if (ruolo === 'dettaglio') {
        f = { ...f, layers: [...f.layers, { id, kind: tipo, canvas: cv, x: D.x, y: D.y, scale: 0.22 + r() * 0.1, rot: r() * 6.283, alpha: 0.9, blend: scuroF ? 'screen' : 'multiply', genera: { tool: tipo, p: { indirizzo: ind, colore, S: 900, veste } } }] }
      } else {
        f = { ...f, layers: [...f.layers, { id, kind: tipo, canvas: cv, x: P.x, y: P.y, scale: P.s, rot: 0, alpha: 1, blend: 'source-over', genera: { tool: tipo, p: { indirizzo: ind, colore, S: 900, veste } } }] }
      }
    })
    out.push(f)
  }
  return out
}
