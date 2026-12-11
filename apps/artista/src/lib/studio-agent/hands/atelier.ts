/**
 * L'atelier: le mani al servizio della ricerca artistica di ognuno (mind/arte.ts). Chi oggi ha lavorato a una parte della
 * sua opera la fa davvero, con il mezzo che ha scelto:
 *  - SHADER: scrive codice. Riparte dagli alberi che ha già scritto per questa opera (la sua libreria), a volte prende lo
 *    shader di un altro abitante e lo incrocia col suo, lo fa evolvere qualche generazione (mutazioni, incroci, semplificazioni)
 *    e tiene il migliore: un albero nuovo, scritto in GLSL, che resta nella sua libreria;
 *  - DISEGNO: prima guarda. Cerca riferimenti della parte (o della cosa intera), li studia senza tenerli, costruisce
 *    l'immagine mentale e la disegna con i cerchi che ruotano, con la complessità che la sua ambizione chiede;
 *  - TESTO e DEDUZIONE: la frase della sua visione, composta sul foglio.
 * A volte passa il risultato in un filtro. Le parti fatte si compongono nella versione dell'opera, che si salva piccola.
 */
import { manoMotoriaDi } from './manoCorpo'
import { newCanvas } from './sheet'
import { evolvi, type Albero } from './metashader'
import { rendi } from './codiceVivo'
import { guarda, immagineDaStudi, studiatiDi, provaADisegnare, caricaRiferimento, type Quaderno } from './riferimenti'
import { capisciConDettagli } from './dettagli'
import { capisciParti, inPosa } from './parti'
import { disegnaAMano } from './amano'
import { caricaCose, immagina } from './disegno'
import { disegnaMentale, immagineMentale, epicicliMentali } from './epicicli'
import { filtra, FILTRI } from './filtri'
import type { Arte, RicercaArte, Parte } from '../mind/arte'
import { spinteDi, concreto } from '../mind/arte'
import { relationsOf, chiRimandaA } from '../reader/concepts'

type Lavoro = Parte & { img?: string; alberi?: Albero[]; voto?: number }
type RicercaM = RicercaArte & { parti: Lavoro[]; alberi?: Albero[]; colori?: string[]; immagine?: string; quaderni?: Record<string, Quaderno> }
const TONO: [string, string, string] = ['#ebe6dc', '#141414', '#e3361b']

const carica = (src: string): Promise<HTMLImageElement | null> => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src })
const piccola = (cv: HTMLCanvasElement, S = 320) => { const t = newCanvas(S, S), g = t.getContext('2d')!; g.fillStyle = TONO[0]; g.fillRect(0, 0, S, S); g.drawImage(cv, 0, 0, S, S); return t.toDataURL('image/webp', 0.72) }

function scritta(testo: string, S: number, colore: string, corsivo: boolean): HTMLCanvasElement {
  const cv = newCanvas(S, S), g = cv.getContext('2d')!, parole = testo.replace(/^[^—]*—\s*/, '').replace(/[«»]/g, '').split(/\s+/)
  const corpo = Math.round(S * 0.075); g.font = `${corsivo ? 'italic ' : ''}${corpo}px Georgia, serif`; g.fillStyle = colore; g.textBaseline = 'top'
  const righe: string[] = []; let riga = ''
  for (const w of parole) { const prova = riga ? riga + ' ' + w : w; if (g.measureText(prova).width > S * 0.8 && riga) { righe.push(riga); riga = w } else riga = prova }
  if (riga) righe.push(riga)
  righe.slice(0, 8).forEach((l, i) => g.fillText(l, S * 0.1, S * 0.12 + i * corpo * 1.3))
  return cv
}

/** la sagoma di una cosa: piena (per farci crescere dentro uno shader) e col suo bordo; dai riferimenti, se ce ne sono */
async function sagomaDi(cosa: string, tema: string, r: () => number, ingl: (w: string) => string, S: number): Promise<{ pieno: HTMLCanvasElement; bordo: HTMLCanvasElement; da: string } | null> {
  let studi = studiatiDi(cosa); if (studi.length < 2) studi = await guarda(cosa, ingl(cosa), 3).catch(() => studi)
  let parti = studi.length ? immagineDaStudi(studi, 40, r, 0.3).slice(0, 1) : [], da = studi.length ? `studiata da ${studi.length} riferimenti` : ''
  if (!parti.length) { const C = await caricaCose(), c = C[cosa] ?? C[tema]; if (c) { parti = epicicliMentali(immagineMentale(c, r, 0.3), 30).filter(x => x.chiuso); da = 'immaginata' } }
  if (!parti.length) return null
  return { pieno: disegnaMentale(parti, S, '#000', { pieno: '#000' }), bordo: disegnaMentale(parti, S, '#141414', { spessore: 0.004 }), da }
}

/** lo shader: cresce, si incrocia, e diventa la materia della cosa (dentro la sua sagoma) o resta astratto */
async function faiShader(R: RicercaM, p: Lavoro, A: Arte, r: () => number, nome: (id: string) => string, ingl: (w: string) => string, S: number, amb: number, colori: [string, string, string], forza?: 'astratto'): Promise<{ cv: HTMLCanvasElement; detto: string } | null> {
    // la libreria: i suoi alberi per questa parte, poi quelli dell'opera; a volte lo shader di un altro abitante
    const altri = (A.ricerche as RicercaM[]).filter(x => x.chi !== R.chi && x.alberi?.length)
    const preso = altri.length && r() < 0.3 ? altri[Math.floor(r() * altri.length)] : undefined
    const semi = [...(p.alberi ?? []), ...(R.alberi ?? []).slice(-2), ...(preso ? preso.alberi!.slice(-1) : [])].slice(-5)
    const e = evolvi(r, colori, { semi, pop: 8, generazioni: 2 + Math.round(amb * 3) })
    let cv = rendi(e.codice, S, S, r() * 20, r() * 10); if (!cv) return null
    // lo shader è la materia della cosa: cresce dentro la sua sagoma (dai riferimenti studiati, o dall'idea che ne ha)
    // figura o astratto: decide il gusto (cresce con quello che ha giudicato riuscito)
    const gu = ((A.gusto ??= {})[R.chi] ??= {}) as Record<string, number>, figura = forza !== 'astratto' && r() < (gu.figura ?? 1) / ((gu.figura ?? 1) + (gu.astratto ?? 1))
    ;(p as Lavoro & { via?: string }).via = figura ? 'figura' : 'astratto'
    const sag = figura ? await sagomaDi(R.generiche ? R.tema : p.nome, R.tema, r, ingl, S) : null
    if (sag) { const m = newCanvas(S, S), g = m.getContext('2d')!; g.drawImage(cv, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(sag.pieno, 0, 0); g.globalCompositeOperation = 'source-over'; g.drawImage(sag.bordo, 0, 0); cv = m }
    p.alberi = [...(p.alberi ?? []), e.albero].slice(-3); R.alberi = [...(R.alberi ?? []), e.albero].slice(-4)
    return { cv, detto: `${art(p.nome)} con uno shader ${semi.length ? 'riscritto' : 'nuovo'} (${e.nodi} nodi, ${e.generazioni} generazioni${preso ? `, incrociato con quello di ${nome(preso.chi)}` : ''})${sag ? `, dentro la sagoma ${sag.da}` : ', astratto'}` }
}

/** fare una parte: ritorna l'immagine e cosa si è fatto, in parole */
async function fai(R: RicercaM, p: Lavoro, A: Arte, r: () => number, nome: (id: string) => string, ingl: (w: string) => string): Promise<{ cv: HTMLCanvasElement; detto: string } | null> {
  const idea = p.idee[p.idee.length - 1]; if (!idea) return null
  const S = 384, amb = spinteDi(A, R.chi).ambizione, colori = (R.colori?.length ? [TONO[0], R.colori[0], R.colori[1] ?? TONO[2]] : TONO) as [string, string, string]
  if (idea.mezzo === 'shader') return faiShader(R, p, A, r, nome, ingl, S, amb, colori)
  if (idea.mezzo === 'disegno') {
    // prima si guarda: la parte, o la cosa intera se la parte è un aspetto (forma, movimento, senso)
    let cosa = R.generiche ? R.tema : p.nome
    // un concetto (lo spazio, il lavoro, la storia) si porta con una cosa che lo incarna: la si cerca nel lessico tra quelle
    // legate al concetto (le sue parti, le sue specie, chi lo rimanda) e la si disegna a mano; se non c'è, si cerca in astratto
    if (!concreto(cosa)) {
      const vicine = [...new Set([...relationsOf(cosa, 2).map(t => t.b), ...chiRimandaA(cosa).map(t => t.a)])].filter(w => /^[a-zàèéìòù]{4,}$/.test(w) && concreto(w))
      const scelta = vicine.length ? vicine[Math.floor(r() * vicine.length)] : null
      if (!scelta) return faiShader(R, p, A, r, nome, ingl, S, amb, colori, 'astratto')
      ;(p as Lavoro & { incarna?: string }).incarna = scelta; cosa = scelta
    }
    let studi = studiatiDi(cosa)
    // (i riferimenti studiati prima non avevano l'immagine da riguardare: se nessuno ce l'ha, se ne guardano di nuovi)
    if (studi.length < 2 || !studi.some(s => s.miniatura)) studi = await guarda(cosa, ingl(cosa), studi.length + 2).catch(() => studi)
    // come disegnare: a mano (a tratti, da quello che ha capito), a mano con dentro un suo shader, o coi cerchi che ruotano.
    // Lo sceglie il gusto, che cresce con quello che ha giudicato riuscito (nessuna strada è chiusa)
    const gu = ((A.gusto ??= {})[R.chi] ??= {}) as Record<string, number>, pesi = { amano: gu.amano ?? 2, misto: gu.misto ?? 1, cerchi: 0 } // (i cerchi restano nel codice ma non si scelgono più: disfano la forma)
    let via = 'cerchi'; { let x = r() * (pesi.amano + pesi.misto + pesi.cerchi); for (const [k, v] of Object.entries(pesi)) { x -= v; if (x <= 0) { via = k; break } } }
    // si riguardano i riferimenti uno per uno, finché uno si lascia capire come una cosa intera (staccata dai bordi, con parti)
    if (via !== 'cerchi') for (const st of studi.filter(s => s.miniatura).slice(0, 4)) {
      const cvR = await caricaRiferimento(st.miniatura!)
      if (cvR) { const C = capisciConDettagli(cvR, cvR.width, cvR.height), N = C.G.N, P = capisciParti(C.G.M, N)
        let pieno = 0, tocca = 0; for (let i = 0; i < N * N; i++) if (C.G.M[i]) { pieno++; const x = i % N, y = (i / N) | 0; if (x < 2 || y < 2 || x > N - 3 || y > N - 3) tocca++ }
        if (tocca > N * 0.6) continue
        if (P.parti.length >= 3 && pieno > N * N * 0.04 && pieno < N * N * 0.6) {
          const Sp = spinteDi(A, R.chi), tono = new Float32Array(N * N); for (let i = 0; i < N * N; i++) tono[i] = (C.img.data[i * 4] * 0.3 + C.img.data[i * 4 + 1] * 0.59 + C.img.data[i * 4 + 2] * 0.11) / 255
          // la mano viene dalle spinte: la curiosità cerca e inventa, l'ambizione insiste nel tratteggio e nel peso
          const mano = { tremito: 0.2 + Sp.curiosita * 0.8, sintesi: Math.max(0, 0.8 - amb * 0.7), peso: 0.8 + amb * 0.8, fitto: 0.3 + amb * 0.7, ricerca: 1 + Math.round(Sp.curiosita * 2), invenzione: Sp.curiosita * 0.5, inchiostro: colori[1], carta: colori[0], velature: R.colori?.length && r() < 0.4 ? R.colori : undefined, motoria: manoMotoriaDi(R.chi) }
          // la posa la decide lui: la curiosità gira le parti libere attorno ai giunti, l'ambizione ne fa crescere qualcuna
          const ang: Record<number, number> = {}, sc: Record<number, number> = {}
          for (const q of P.parti) if (q.madre >= 0) { if (r() < Sp.curiosita) ang[q.id] = (r() - 0.5) * 1.2 * Sp.curiosita; if (r() < amb * 0.4) sc[q.id] = 1 + (r() - 0.3) * amb * 0.6 }
          const X = Object.keys(ang).length || Object.keys(sc).length ? inPosa(P, tono, C.D.segni, ang, sc) : { P, tono, segni: C.D.segni }
          let cv = disegnaAMano(X.P, X.tono, X.segni, mano, S, r), detto = `${art(p.nome)} disegnato a mano, a tratti, da quello che ha capito di ${st.titolo.slice(0, 50)} (${P.parti.length} parti${Object.keys(ang).length ? `, ${Object.keys(ang).length} girate a modo suo` : ''})`
          if (via === 'misto') { const e = evolvi(r, colori, { semi: (R.alberi ?? []).slice(-2), pop: 6, generazioni: 2 }), sh = rendi(e.codice, S, S, r() * 20, r() * 10)
            if (sh) { const m = newCanvas(S, S), g = m.getContext('2d')!, k = S / N; for (let i = 0; i < N * N; i++) if (C.G.M[i]) { g.fillStyle = '#000'; g.fillRect((i % N) * k, ((i / N) | 0) * k, k + 0.5, k + 0.5) } g.globalCompositeOperation = 'source-in'; g.drawImage(sh, 0, 0)
              const o2 = newCanvas(S, S), g2 = o2.getContext('2d')!; g2.drawImage(cv, 0, 0); g2.globalAlpha = 0.55; g2.globalCompositeOperation = 'multiply'; g2.drawImage(m, 0, 0); cv = o2; R.alberi = [...(R.alberi ?? []), e.albero].slice(-4); detto += `, con dentro un suo shader (${e.nodi} nodi)` } }
          ;(p as Lavoro & { via?: string }).via = via
          const fonti = studi.slice(0, 2).map(s => `${s.autore?.split(/[,(;]/)[0].trim() || s.fonte}, ${s.licenza.toUpperCase()}`)
          return { cv, detto: detto + (fonti.length ? ` (guardando ${fonti.join('; ')})` : '') } } } }
    // non è riuscito a disegnarla a mano (nessun riferimento leggibile): allora la cerca in astratto, dentro la sua sagoma se c'è
    { const sh = await faiShader(R, p, A, r, nome, ingl, S, amb, colori); if (sh) return sh }
    ;(p as Lavoro & { via?: string }).via = 'cerchi'
    // il quaderno: si impara a disegnare la cosa prova dopo prova, confrontando con quello che si è visto
    const Q = ((R.quaderni ??= {})[cosa] ??= { cosa, prove: 0, abilita: 0.05, tentativi: [] }), Sp = spinteDi(A, R.chi)
    const pr = studi.length ? provaADisegnare(Q, studi, r, { ambizione: amb, curiosita: Sp.curiosita, stile: Math.min(1, Sp.curiosita * 0.6 + (1 - amb) * 0.4), g: R.ultimo }) : null
    let parti = pr?.parti ?? [], N = pr ? (pr.cerchi - 1) / 2 : Math.round(6 + amb * 50)
    if (!parti.length) { const C = await caricaCose(), c = C[cosa] ?? C[R.tema]; if (c) parti = epicicliMentali(immagineMentale(c, r, 0.4), N) }
    if (!parti.length) return null
    if (studi[0]?.colori.length && !R.colori) R.colori = studi[0].colori
    const cv = disegnaMentale(parti, S, colori[1], { pieno: r() < 0.5 ? colori[2] + '55' : undefined, macchina: r() < 0.25 })
    if (pr) Q.tentativi[Q.tentativi.length - 1].img = piccola(cv, 128)
    const fonti = studi.slice(0, 2).map(s => `${s.autore?.split(/[,(;]/)[0].trim() || s.fonte}, ${s.licenza.toUpperCase()}`)
    return { cv, detto: `${art(p.nome)} disegnato con ${2 * N + 1} cerchi${pr ? ` (${Q.prove}ª prova, somiglia per il ${Math.round(pr.fedelta * 100)}% a quello che ha visto)` : ''}${fonti.length ? `, dopo aver guardato ${studi.length} riferimenti (${fonti.join('; ')})` : ', dagli scarabocchi'}` }
  }
  const t = idea.testo.includes('—') ? idea.testo : `${idea.testo} — ${R.visione[R.visione.length - 1] ?? R.tema}`
  return { cv: scritta(t, S, colori[1], idea.mezzo === 'deduzione'), detto: `${art(p.nome)} ${idea.mezzo === 'testo' ? 'scritto' : 'dedotto'} sul foglio` }
}
/** quanto c'è in un'immagine, con gli occhi di chi l'ha fatta: inchiostro, bordi, varietà (il gusto pesa le tre) */
function giudica(cv: HTMLCanvasElement, cu: number, am: number): number {
  const S = 96, t = newCanvas(S, S), g = t.getContext('2d', { willReadFrequently: true })!; g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); g.drawImage(cv, 0, 0, S, S)
  const d = g.getImageData(0, 0, S, S).data, L = (i: number) => (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 765
  let ink = 0, bordi = 0; const h = new Array(8).fill(0)
  for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) { const i = y * S + x, l = L(i); ink += 1 - l; bordi += Math.abs(l - L(i + 1)) + Math.abs(l - L(i + S)); h[Math.min(7, Math.floor(l * 8))]++ }
  const n = (S - 2) ** 2, ent = -h.reduce((a, c) => c ? a + (c / n) * Math.log2(c / n) : a, 0) / 3
  const pieno = ink / n, equilibrio = 1 - Math.abs(pieno - 0.35) * 2
  return +(equilibrio * (1 - am * 0.3) + Math.min(1, bordi / n * 6) * (0.3 + am * 0.4) + ent * (0.2 + cu * 0.4)).toFixed(3)
}
const art = (w: string) => (/^[aeiouàèéìòù]/i.test(w) ? "l'" : /^(s[^aeiou]|z|gn|ps)/i.test(w) ? 'lo ' : /a$|ione$|tà$/.test(w) ? 'la ' : 'il ') + w

/** comporre la versione: le parti fatte, ognuna nel suo posto */
function componi(R: RicercaM, immagini: Map<string, HTMLCanvasElement>, r: () => number): HTMLCanvasElement {
  const S = 512, cv = newCanvas(S, S), g = cv.getContext('2d')!
  g.fillStyle = TONO[0]; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'multiply'
  const fatte = R.parti.filter(p => immagini.has(p.nome)), n = fatte.length, col = Math.ceil(Math.sqrt(n)), lato = S / col
  fatte.forEach((p, i) => { const x = (i % col) * lato, y = Math.floor(i / col) * lato, j = (r() - 0.5) * lato * 0.15; g.drawImage(immagini.get(p.nome)!, x + j, y - j, lato * 1.05, lato * 1.05) })
  return cv
}

/** il lavoro di oggi: chi ha lavorato (nella mente) a una parte la fa con le mani; al massimo `quanti` in un giro */
export async function lavoraRicerche(A: Arte, o: { g: number; r: () => number; nome: (id: string) => string; ingl?: (w: string) => string; tempo?: number; /** solo queste persone (la giornata libera: chi sceglie di studiare) */ chi?: string[]; fatto?: (x: { chi: string; tema: string; parte: string; mezzo: string; testo: string }) => void }): Promise<string[]> {
  const { r, g } = o, out: string[] = [], ingl = o.ingl ?? ((w: string) => w), t0 = Date.now()
  const oggi = (A.ricerche as RicercaM[]).filter(R => R.stato === 'viva' && (o.chi ? o.chi.includes(R.chi) : R.ultimo >= g - 1) && R.parti.some(p => p.idee.length))
    // a turno: prima chi da più tempo non ci mette le mani (poi, a parità, chi ha più ambizione); così ci lavorano tutti
    .sort((a, b) => ((a as RicercaM & { mani?: number }).mani ?? -1) - ((b as RicercaM & { mani?: number }).mani ?? -1) || spinteDi(A, b.chi).ambizione - spinteDi(A, a.chi).ambizione)
  for (const R of oggi) {
    if (Date.now() - t0 > (o.tempo ?? 120000)) { out.push(`L'atelier chiude per oggi: ${oggi.length - oggi.indexOf(R)} continuano domani.`); break }
    const p = R.parti.slice().sort((a, b) => (b.idee[b.idee.length - 1]?.g ?? -1) - (a.idee[a.idee.length - 1]?.g ?? -1))[0] as Lavoro
    try {
      const fatto = await fai(R, p, A, r, o.nome, ingl); if (!fatto) continue
      let cv = fatto.cv, filtro = ''
      if (r() < 0.3 && FILTRI.length) { const f = FILTRI[Math.floor(r() * FILTRI.length)]; try { const x = filtra(cv, f); if (x) { cv = x; filtro = f } } catch { /* il filtro non va: resta com'era */ } }
      // il giudizio: la tiene se la trova migliore di quella di prima (o se è la prima), altrimenti la butta e ci riprova
      const S = spinteDi(A, R.chi), voto = giudica(cv, S.curiosita, S.ambizione), mezzo = p.idee[p.idee.length - 1].mezzo, gu = (A.gusto ??= {})[R.chi] ??= {}
      if (p.img && (p.voto ?? 0) > voto * 1.05) { gu[mezzo] = Math.max(0.1, (gu[mezzo] ?? 1) - 0.1); out.push(`${o.nome(R.chi)} rifà ${art(p.nome)} per ${R.tema}, ma la versione di prima gli piaceva di più: la butta.`); continue }
      gu[mezzo] = Math.min(3, (gu[mezzo] ?? 1) + 0.15); p.voto = voto
      { const via = (p as Lavoro & { via?: string }).via, G = gu as Record<string, number>; if (via) G[via] = Math.min(3, (G[via] ?? 1) + 0.15) }
      p.img = piccola(cv, 384); (R as RicercaM & { mani?: number }).mani = g
      // la versione: tutte le parti che hanno un'immagine
      const imm = new Map<string, HTMLCanvasElement>()
      for (const q of R.parti as Lavoro[]) if (q.img) { const i = await carica(q.img); if (i) { const c = newCanvas(192, 192); c.getContext('2d')!.drawImage(i, 0, 0); imm.set(q.nome, c) } }
      R.immagine = piccola(componi(R, imm, r), 320)
      o.fatto?.({ chi: R.chi, tema: R.tema, parte: p.nome, mezzo, testo: fatto.detto })
      out.push(`${o.nome(R.chi)} lavora ${R.tema.match(/^[aeiouàèéìòù]/i) ? "all'" : 'a '}${R.tema}: ${fatto.detto}${filtro ? `, poi passato col filtro ${filtro}` : ''}.`)
    } catch (e) { out.push(`${o.nome(R.chi)} prova a lavorare a ${R.tema}, ma non gli riesce (${e instanceof Error ? e.message.slice(0, 60) : 'errore'}).`) }
  }
  return out
}
