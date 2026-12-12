// Le conversazioni come pensiero ad alta voce. Nessuna battuta è scritta: chi parla dice la proposizione che ha in testa
// (presa dalla sua mente, con la ragione che secondo il suo stile la regge meglio); chi ascolta la pesa con la sua mente
// e reagisce per quello che pensa davvero — è d'accordo e aggiunge una conseguenza sua, non è d'accordo e attacca la
// premessa che non crede, non sa e chiede perché, oppure si fida. Parla chi ha la reazione più forte. Intanto tutti
// imparano: le credenze si spostano secondo quanto si stimano, e chi convince qualcuno rafforza il modo di ragionare che
// ha usato. Le parole escono da una piccola grammatica (mente.ts), il contenuto dalle menti. Puro.

import type { Abitante } from './citta'
import type { Cervello } from './individuo'
import { TRATTI } from './cervello'
import { type Fatto, prove } from './vissuto'
import { type Mente, type Prop, type Ragione, chiave, pesa, impara, frase, spiega, np, aNp, ragioni, profondita, guarda, interpreta, breve, detto as sentitoDire, credeChe, NOMI, nomeDi, udito, capito, colMioNome } from './mente'

export type Turno = { chi: string; a?: string; atto: string; testo: string; pensa?: string; cambia?: string }
export type Conversazione = { g: number; h: number; luogo: string; chi: string[]; tema: string; parole: string[]; turni: Turno[]; esito: string }

const pick = <T>(r: () => number, l: T[]) => l[Math.floor(r() * l.length)]
const cap = (t: string) => (t ? t[0].toUpperCase() + t.slice(1) : t)
const segno = (x: number) => (x >= 0 ? 1 : -1)
type Ab = Abitante
const FRECCE: Record<string, string> = { porta: '→', serve: '⇢', è: '=', con: '~', contro: '≠', vale: '' }
const traccia = (R: Ragione | null, Mx: Mente) => R && R.via.length > 1 ? R.via.map(p => { const n = (Mx.cr[chiave(p)]?.w ?? 1) < 0; return `${p.s.replace(/^tavola:/, '▭ ')}${p.r === 'vale' ? (n ? ' ✗' : ' ✓') : ` ${n ? '¬' : ''}${FRECCE[p.r]} ${p.o}`}` }).join(' · ') + `  (${R.tipo})` : ''

// i segnali del discorso: dipendono dall'atto e dal carattere, non dal contenuto
const SEGNI: Record<string, Record<string, string[]>> = {
  accordo: { _: ['Sì,', 'Esatto,', 'Giusto,', 'Appunto:'], ironico: ['Ecco, una volta tanto:', 'Ti do ragione, segnatelo:'], trascinatore: ['Sì!', 'Proprio così:'], malinconico: ['È vero,', 'Sì…'], prudente: ['Direi di sì,', 'Credo anch\'io,'] },
  contro: { _: ['No,', 'Non direi:', 'Aspetta,', 'Io la vedo al contrario:'], ironico: ['Bella teoria. Peccato che', 'Ma figurati:'], testardo: ['No, e non mi sposti:', 'Per niente:'], contrario: ['Al contrario:', 'Io invece dico che'], prudente: ['Non ne sono sicuro:', 'Mah,'] },
  premessa: { _: ['Il punto è che non è vero che', 'Ma chi l\'ha detto che', 'Partiamo da qui: non credo che'] },
  chiede: { _: ['Perché dici che', 'Cioè, in che senso', 'Spiegami: perché'], ironico: ['E da dove viene che'], credulone: ['Davvero? Perché'] },
  concede: { _: ['Va bene, su questo hai ragione:', 'Mi hai convinto a metà:', 'Ci devo pensare, ma forse sì:'], testardo: ['Te lo concedo, per stavolta:'], malinconico: ['Hai ragione tu, purtroppo:'] },
  insiste: { _: ['Resto della mia idea:', 'Eppure', 'Lo ripeto:'], testardo: ['Non cambio idea:'] },
  fida: { _: ['Non ci avevo pensato. Se lo dici tu,', 'Può darsi:', 'Me lo segno:'], credulone: ['Ah, allora'] },
}
function segnoDi(a: Ab, atto: string, r: () => number) {
  const S = SEGNI[atto], c = a.carattere as unknown as Record<string, number>
  const forti = Object.keys(S).filter(k => k !== '_' && (c[k] ?? 0) > 0.55)
  return pick(r, forti.length && r() < 0.6 ? S[pick(r, forti)] : S._)
}
const incerto = (s: number, r: () => number) => (Math.abs(s) < 0.2 ? pick(r, ['forse ', 'mi sa che ', 'non so, ma ']) : Math.abs(s) < 0.4 ? pick(r, ['secondo me ', 'direi che ', '']) : Math.abs(s) > 0.75 ? pick(r, ['', 'di sicuro ', 'è chiaro che ']) : '')
const propDi = (k: string): Prop => { const [s, rr, o] = k.split('|'); return { s, r: rr as Prop['r'], o } }

export type Spunto = { tipo: 'tavola' | 'fuori' | 'gesto'; testo: string; parole: string[] }
export function conversa(o: {
  gente: Ab[]; luogo: { id: string; nome: string }; h: number; giorno: number; r: () => number
  mente: (id: string) => Mente; rel: (a: string, b: string) => { aff: number; stima: number }; nome: (id: string) => string
  spunti: Spunto[]; detti?: Record<string, number>
  /** il cervello di ognuno (individuo.ts): cosa gli preme, quanto è acceso, e com'è andata */
  cervello?: (id: string) => Cervello | null
  /** i fatti della vita di ognuno (vissuto.ts): di che parlare, e le prove quando si discute */
  fatti?: (id: string) => Fatto[]
}): Conversazione | null {
  const { r } = o, gente = o.gente.filter((x, i, l) => l.findIndex(y => y.id === x.id) === i); if (gente.length < 2) return null
  const M = (a: Ab) => o.mente(a.id), detti = o.detti ?? {}, [A, B] = gente
  // ── il tema: dove le loro menti si toccano. Prima i punti su cui la pensano diversamente (lì si discute), poi quelli
  // che uno ha a cuore e l'altro conosce, poi uno spunto da fuori (una tavola vista, una notizia, il gesto di un altro)
  type Cand = { p: Prop; v: number; apre?: string; tema: string; corregge?: boolean; racconto?: number }
  const cand: Cand[] = []
  for (const [k, x] of Object.entries(M(A).cr)) {
    const p = propDi(k); if (p.s.startsWith('tavola:') && (p.r !== 'vale' || r() < 0.5)) continue
    if (p.r === 'vale') for (const g of gente.slice(1)) interpreta(M(g), p.s, g.id, o.giorno) // gli altri la leggono a modo loro
    const bs = gente.slice(1).map(g => pesa(M(g), p, r).s), b = bs.reduce((m, z) => Math.abs(z) > Math.abs(m) ? z : m, 0)
    const dis = Math.max(...bs.map(z => Math.abs(x.w - z) * (z !== 0 ? 1 : 0.3)))
    // quello che uno ha provato sulla sua pelle da poco ha voglia di essere raccontato
    const vissuto = x.da === 'corpo' && o.giorno - x.g <= 2 && !/^(letto|cucina|catino|tavolata)\|/.test(k) ? 2.2 : 1 // (che il letto toglie il sonno non fa notizia)
    // quello che penso che l'altro sappia già non vale la pena di dirlo; quello che penso che creda al contrario, sì
    // (la mente dell'altro: mente.ts, credeChe). Si parla per cambiare quello che l'altro ha in testa, non per ripetere
    const kB = credeChe(M(A), B.id, p), giaSa = kB !== undefined && segno(kB) === segno(x.w) && Math.abs(kB) > 0.3, sbaglia = kB !== undefined && segno(kB) !== segno(x.w) && Math.abs(kB) > 0.3 && Math.abs(x.w) > 0.3
    cand.push({ p, v: (dis * 2 + Math.abs(x.w) * x.c * 0.6 + (b !== 0 ? 0.3 : 0)) * (p.r === 'vale' ? 1.2 : 0.8) * vissuto / (1 + (detti[p.s] ?? 0) * 0.9) * (0.6 + r() * 0.8) * (giaSa ? 0.3 : sbaglia ? 1.8 : 1), tema: p.s.startsWith('tavola:') ? `l'opera «${breve(p.s.slice(7))}»` : p.s, corregge: sbaglia })
  }
  for (const sp of o.spunti) {
    if (sp.tipo === 'tavola') { for (const g of gente) guarda(M(g), sp.testo, sp.parole, o.giorno, r, g.id); const v = pesa(M(A), { s: 'tavola:' + sp.testo, r: 'vale', o: 'bene' }, r).s; cand.push({ p: { s: 'tavola:' + sp.testo, r: 'vale', o: 'bene' }, v: (0.7 + Math.abs(v)) * (0.6 + r() * 0.8) / (1 + (detti[sp.testo] ?? 0)), apre: pick(r, [`Sono passat${(A as Ab & { fem?: boolean }).fem ? 'a' : 'o'} davanti a «${breve(sp.testo)}».`, `Hai visto «${breve(sp.testo)}»?`, `Ci penso da stamattina, a «${breve(sp.testo)}».`]), tema: `l'opera «${breve(sp.testo)}»` }) }
    else for (const w of sp.parole.slice(0, 2)) cand.push({ p: { s: w, r: 'vale', o: 'bene' }, v: 0.5 * (0.6 + r() * 0.8) / (1 + (detti[w] ?? 0)), apre: sp.tipo === 'fuori' ? `Hai letto? «${sp.testo}».` : `Hai visto ${sp.testo}?`, tema: w })
  }
  // quello che mi è successo e che l'altro non sa: si racconta (la vita, non solo i principi del mestiere)
  const FA = (X: Ab) => o.fatti?.(X.id) ?? []
  for (const f of FA(A).filter(f => f.ore <= 40 && !/^(letto|cucina|catino)$/.test(f.a)).slice(0, 4)) { // (che il letto fa dormire non fa notizia)
    const kB = credeChe(M(A), B.id, f.p); if (kB !== undefined && segno(kB) === segno(f.w)) continue
    cand.push({ p: f.p, v: (0.9 + 2.5 * f.forza) * (0.6 + r() * 0.8) / (1 + (detti[f.p.s] ?? 0) * 0.9), apre: cap(f.testo) + '.', tema: f.p.s, racconto: f.w })
  }
  if (!cand.length) return null
  // il cervello di chi apre: l'attenzione va a quello che per il suo corpo conta adesso (bene o male), non solo a
  // quello su cui le menti divergono
  const cA = o.cervello?.(A.id)
  if (cA) for (const x of cand) x.v *= 1 + 1.5 * Math.min(1, Math.abs(cA.valuta(x.p.s.replace(/^tavola:/, ''))) * 4)
  cand.sort((a, b) => b.v - a.v); const T0 = cand[0], nomeT = T0.p.s.replace(/^tavola:/, '')
  if (T0.corregge && !T0.apre) { const kB = credeChe(M(A), B.id, T0.p)!; T0.apre = `${o.nome(B.id)}, l'altra volta dicevi che ${frase(T0.p, kB, r)}. Io invece la vedo così:` }
  detti[nomeT] = (detti[nomeT] ?? 0) + 1
  // ── il dibattito ──
  const turni: Turno[] = [], parole = new Set<string>([nomeT]), detto = new Set<string>(), posizione: Record<string, number> = {}
  const fidati = new Set<string>(), spiegate = new Set<string>()
  const nuovaRag = (R: Ragione | null | undefined, Mx: Mente) => { if (!R) return ''; const k = R.tipo + R.via.map(chiave).join(); if (spiegate.has(k)) return ''; const t = spiega(R, r, o.nome, Mx); if (t) spiegate.add(k); return t }
  let P = T0.p, wP = 0, R0: Ragione | null = null, chi = A, ultimo: Ab = A, nTurni = 0, cambi = 0, domanda = false
  const iniziali = Object.fromEntries(gente.map(g => [g.id, pesa(M(g), T0.p, r).s]))
  const maxT = 3 + Math.floor(r() * 3) + gente.length + Math.floor(Math.abs(iniziali[A.id] - iniziali[B.id]) * 3)
  const citate = new Set<string>(), dedotte: string[] = []
  const insisteGia = (X: Ab, s: number) => posizione[X.id] !== undefined && segno(posizione[X.id]) === segno(s)
  // dove due casi opposti differiscono: l'ora, il posto o con chi si era. Detto come condizione
  const dipende = (a: Fatto, b: Fatto, aSi: boolean) => { const T = (f: Fatto, p: string) => f.ep.t.map(i => TRATTI[i]).find(x => x?.startsWith(p))
    for (const [pre, dd] of [['h:', 'da quando ci vai'], ['c:', 'da con chi sei'], ['l:', 'da dove']] as [string, string][]) { const x = T(a, pre), y = T(b, pre)
      if (x && y && x !== y) { const nm = (z: string) => ({ 'h:mattina': 'la mattina', 'h:pomeriggio': 'il pomeriggio', 'h:sera': 'la sera', 'h:notte': 'di notte', 'c:solo': 'da soli', 'c:gente': 'in mezzo alla gente', 'c:amico': 'con un amico', 'c:rivale': 'con chi non sopporti' } as Record<string, string>)[z] ?? z.slice(2)
        return `${dd}: ${nm(x)} ${aSi ? 'sì' : 'no'}, ${nm(y)} ${aSi ? 'no' : 'sì'}` } }
    return '' }
  const ripulisci = (t: string) => { t = t.replace(/l'opera «([^»]+)»|«([^»]+)»/g, (m, a, b) => { const k = a ?? b; if (!citate.has(k)) { citate.add(k); return m } return a ? "quell'opera" : m }); return t.replace(/([?.!]) ([a-zàèéìòù])/g, (_m, p, c) => p + ' ' + c.toUpperCase()) }
  const nomina = (X: Ab, t: string) => { for (const [k, c] of Object.entries(NOMI)) if (t.toLowerCase().includes(c[0])) t = colMioNome(t, k, nomeDi(M(X), k, r)); return t }
  const di = (X: Ab, a: Ab | null, atto: string, testo: string, R: Ragione | null) => { turni.push({ chi: X.id, a: a?.id, atto, testo: ripulisci(nomina(X, cap(testo.replace(/\s+/g, ' ').replace(/ ([,.:?])/g, '$1').replace(/([,:])([,.])/g, '$2').trim()))), pensa: traccia(R, M(X)) || undefined }); nTurni++ }
  // ascoltare: tutti tranne chi parla pesano quello che sentono e un po' cambiano
  const ascoltano = (X: Ab, p: Prop, w: number, R: Ragione | null) => {
    // chi c'è sa che X lo pensa, e sa che gli altri presenti l'hanno sentito (ma non se ci credono: metà peso)
    // e il nome della cosa: chi ascolta lo prende da chi parla (o se lo segna), chi parla si rafforza se l'hanno capito
    for (const k of [p.s, p.o]) if (NOMI[k]) { const n = nomeDi(M(X), k, r); let ok = false; for (const Y of gente) if (Y !== X && udito(M(Y), k, n)) ok = true; if (ok) capito(M(X), k, n) }
    sentitoDire(o.mente, X.id, gente.map(g => g.id), p, w, o.giorno)
    for (const Y of gente) { if (Y === X) continue
      // prima di farsi convincere ci pensa con la sua testa: legge la cosa con il suo mestiere
      for (const q of [p, ...(R?.via ?? [])]) if (q.r === 'vale') interpreta(M(Y), q.s, Y.id, o.giorno)
      const re = o.rel(Y.id, X.id), c = Y.carattere, prima = pesa(M(Y), p, r).s
      let reg = 0.6; if (R) for (const q of R.via) reg += pesa(M(Y), q, r).s * 0.4 // se crede alle premesse, la conclusione pesa di più
      // la vigilanza (Mercier e Sperber 2011): conta più la qualità dell'argomento (una catena di ragioni, premesse in cui
      // crede) che chi lo dice; un'affermazione nuda o un «fidati» convincono meno di una ragione
      const qual = R ? (R.da === 'vissuto' ? 1.2 : Math.min(1.5, 0.75 + 0.2 * (R.via.length - 1) - (R.tipo === 'fiducia' ? 0.3 : 0))) : 0.55 // un caso visto con i propri occhi convince più di un principio
      const fid = Math.max(0.03, (0.25 + re.stima * 0.18 + c.credulone * 0.3 - c.testardo * 0.25) * Math.max(0.1, reg) * qual)
      impara(M(Y), p, w, fid * 0.6, X.id, o.giorno); if (R) for (const q of R.via) if (chiave(q) !== chiave(p)) impara(M(Y), q, 1, fid * 0.35, X.id, o.giorno)
      const dopo = pesa(M(Y), p, r).s
      if (prima !== 0 && segno(prima) !== segno(dopo) && Math.abs(dopo) > 0.1) {
        cambi++; M(X).convinti++; M(Y).convinto++; if (R) M(X).stile[R.tipo] = Math.round(Math.min(3, M(X).stile[R.tipo] + 0.15) * 100) / 100
        const t = turni[turni.length - 1]; if (t && !t.cambia) t.cambia = `${o.nome(Y.id)} cambia idea su ${np(p.s)}`
      } else if (R && Math.abs(dopo - prima) > 0.12 && segno(dopo - prima) === segno(w)) M(X).stile[R.tipo] = Math.round(Math.min(3, M(X).stile[R.tipo] + 0.04) * 100) / 100 // l'ha smosso, anche senza convincerlo
      else if (R && Math.abs(prima) > 0.2 && segno(prima) !== segno(w)) M(X).stile[R.tipo] = Math.round(Math.max(0.3, M(X).stile[R.tipo] - 0.04) * 100) / 100
    }
  }
  // le prove dalla propria vita: un caso mio che regge (o smentisce) quello che si dice, non ancora raccontato qui
  const usati = new Set<number>()
  const VIS = (p: Prop, w: number): Ragione => ({ tipo: 'esempio', via: [p], forza: w, da: 'vissuto' })
  const provaDi = (X: Ab, p: Prop, w: number) => { const { pro, contro } = prove(FA(X), p), l = (w >= 0 ? pro : contro).filter(f => !usati.has(f.ep.o)); const f = l[0]; if (f) usati.add(f.ep.o); return f ? { ...f, testo: f.testo[0].toLowerCase() + f.testo.slice(1) } : f }
  const ultimaProva: Record<number, Fatto | undefined> = {}
  // apre A: quello che pensa, con il suo perché
  { const { s, migliore } = pesa(M(A), P, r); wP = T0.racconto !== undefined ? (segno(s) === segno(T0.racconto) && s ? s : T0.racconto * 0.6) : s || 0.3; R0 = T0.racconto !== undefined ? VIS(P, wP) : migliore; posizione[A.id] = wP
    if (T0.racconto !== undefined) impara(M(A), P, T0.racconto, 0.6, 'corpo', o.giorno) // quello che racconto l'ho vissuto: lo so
    if (T0.racconto !== undefined) usati.add(FA(A).find(f => f.p.s === P.s && f.p.o === P.o && segno(f.w) === segno(wP))?.ep.o ?? -1)
    const sp = T0.racconto === undefined && R0 && (R0.via.length > 1 || R0.da) && r() < 0.8 ? nuovaRag(R0, M(A)) : ''
    di(A, B, 'apre', `${T0.apre ? T0.apre + ' ' : ''}${incerto(wP, r)}${frase(P, wP, r)}${sp ? ', ' + sp : ''}.`, R0)
    detto.add(chiave(P) + segno(wP)); ascoltano(A, P, wP, R0)
    // chi ha casi suoi in tutte e due le direzioni ci ragiona sopra: dove stanno di differenza? (l'induzione della condizione)
    if (T0.racconto !== undefined) { const { pro, contro } = prove(FA(A), P), a = (wP >= 0 ? pro : contro).find(f => usati.has(f.ep.o)) ?? (wP >= 0 ? pro : contro)[0], b = (wP >= 0 ? contro : pro)[0], dip = a && b && dipende(a, b, wP >= 0)
      if (dip) { usati.add(b.ep.o); di(A, B, 'deduce', `Però non sempre: ${b.testo[0].toLowerCase() + b.testo.slice(1)}. ${pick(r, ['Allora dipende', 'Credo che dipenda'])} ${dip}.`, null); dedotte.push(dip) } } }
  while (nTurni < maxT) {
    // parla chi ha la reazione più forte a quello che è appena stato detto (o chi deve rispondere a un perché)
    const parlante = ultimo
    const pronti = gente.filter(x => x !== ultimo).map(X => { const s = pesa(M(X), P, r).s; const cX = o.cervello?.(X.id); return { X, s, v: Math.abs(s - wP) + Math.abs(s) * 0.4 + (domanda && X === chi ? 3 : 0) + X.carattere.trascinatore * 0.3 + r() * 0.35 + (cX ? cX.eccitazione() * 0.4 + Math.min(0.6, Math.abs(cX.valuta(nomeT)) * 3) : 0) } }).filter(z => Math.abs(z.s) >= 0.15 || !fidati.has(z.X.id) || (domanda && z.X === chi)).sort((a, b) => b.v - a.v)
    if (!pronti.length) break // nessuno ha più niente da dire
    const scelto = pronti[0], X = scelto.X
    let s = scelto.s
    if (domanda) { // risponde al perché: prima un caso suo (l'ha visto succedere), poi una ragione più profonda o diversa da quella già detta
      const f = provaDi(X, P, wP)
      if (f) { di(X, parlante, 'spiega', `${pick(r, ['Ti dico com\'è andata:', 'Te lo dico per esperienza:', 'Guarda,'])} ${f.testo}. ${pick(r, ['Per questo', 'Quindi', 'Ecco perché'])} ${frase(P, wP, r)}.`, VIS(P, wP)); ascoltano(X, P, wP, VIS(P, wP)); ultimaProva[segno(wP)] = f; R0 = VIS(P, wP); domanda = false; ultimo = X; continue }
      const R = ragioni(M(X), P, profondita(M(X)) + 1).filter(z => (z.via.length > 1 || z.da?.startsWith('mestiere:')) && Math.sign(z.forza) === Math.sign(wP) && !spiegate.has(z.tipo + z.via.map(chiave).join())).sort((a, b) => Math.abs(b.forza) * M(X).stile[b.tipo] - Math.abs(a.forza) * M(X).stile[a.tipo])[0]
      if (R) { spiegate.add(R.tipo + R.via.map(chiave).join()); di(X, parlante, 'spiega', `${cap(spiega(R, r, o.nome, M(X)))}. ${pick(r, ['Per questo', 'Ecco perché', 'Quindi'])} ${frase(P, wP, r)}.`, R); ascoltano(X, P, wP, R); R0 = R }
      else { di(X, parlante, 'ammette', `${pick(r, ['Non lo so spiegare', 'Non ho un perché', 'Lo sento, ma non so dirti perché'])}. ${pick(r, ['Forse mi sbaglio.', 'Ci devo pensare.', 'Però lo penso.'])}`, null); const k = M(X).cr[chiave(P)]; if (k) k.c *= 0.8 }
      domanda = false; ultimo = X; continue
    }
    // chi aveva chiesto perché e non ha avuto risposta non si fida a scatola chiusa (salvo i creduloni): lo dice, e finisce lì
    if (turni[turni.length - 1]?.atto === 'ammette' && X.carattere.credulone < 0.6) { const f = provaDi(X, P, -wP)
      di(X, parlante, 'contro', f ? `${pick(r, ['Allora ti dico la mia:', 'Io invece:'])} ${f.testo}.` : pick(r, ['Allora non mi hai convinto.', 'Se non sai dire perché, non ci credo.', 'Ci penserò, ma così no.']), f ? VIS(P, -wP) : null)
      if (f) ascoltano(X, P, -wP, VIS(P, -wP)); break }
    let { migliore } = pesa(M(X), P, r)
    if (Math.abs(s) < 0.15 && P.r === 'vale' && interpreta(M(X), P.s, X.id, o.giorno)) { const z = pesa(M(X), P, r); if (Math.abs(z.s) >= 0.15) { migliore = z.migliore; s = z.s } }
    if (Math.abs(s) < 0.15) { // non sa: chiede perché, oppure si fida e lo lega a una cosa sua
      const fidato = o.rel(X.id, parlante.id).stima > 0.3 || X.carattere.credulone > 0.6
      if (!fidato && !detto.has('?' + chiave(P))) { di(X, parlante, 'chiede', `${segnoDi(X, 'chiede', r)} ${frase(P, wP, r)}?`, null); detto.add('?' + chiave(P)); domanda = true; chi = parlante; ultimo = X; continue }
      fidati.add(X.id)
      const vicino = new Set(Object.keys(M(X).cr).filter(k => k.startsWith(P.s + '|') || k.endsWith('|' + P.s)).flatMap(k => [k.split('|')[0], k.split('|')[2]]))
      const suo = Object.entries(M(X).cr).filter(([k, x]) => vicino.has(k.split('|')[0]) && k.split('|')[0] !== P.s && k.split('|')[1] === 'vale' && Math.abs(x.w) > 0.4 && !k.startsWith('tavola:'))[0]
      const ws = suo?.[0].split('|')[0], lega = suo ? ` Mi fa pensare ${np(ws!).replace(/^(il |lo |la |l')/, m => ({ 'il ': 'al ', 'lo ': 'allo ', 'la ': 'alla ', "l'": "all'" } as Record<string, string>)[m])}, che per me ${suo[1].w > 0 ? 'conta' : 'non regge'}.` : ''
      if (ws) { impara(M(X), { s: P.s, r: 'con', o: ws }, 0.5, 0.3, 'pensato', o.giorno); parole.add(ws) }
      di(X, parlante, 'si fida', `${segnoDi(X, 'fida', r)} ${frase(P, wP, r)}.${lega}`, null); ascoltano(X, P, wP, null); ultimo = X; continue
    }
    if (segno(s) === segno(wP)) { // d'accordo: aggiunge del suo — un caso suo, una conseguenza o una ragione diversa
      const f = r() < 0.7 ? provaDi(X, P, wP) : undefined
      if (f) { di(X, parlante, 'conferma', `${posizione[X.id] !== undefined ? pick(r, ['E non è la prima volta:', 'E un\'altra volta,']) : pick(r, ['Anche a me:', 'Pure io:', 'Lo so,'])} ${f.testo}.`, VIS(P, wP)); ascoltano(X, P, wP, VIS(P, wP)); ultimaProva[segno(wP)] ??= f; posizione[X.id] = s; ultimo = X; continue }
      const n = Object.entries(M(X).cr).map(([k, x]) => ({ p: propDi(k), x }))
        .filter(({ p, x }) => !p.s.startsWith('tavola:') && (p.s === P.s || p.s === P.o) && !detto.has(chiave(p) + segno(x.w)) && chiave(p) !== chiave(P) && Math.abs(x.w) > 0.3 && p.r !== 'vale')
        .sort((a, b) => Math.abs(b.x.w) * b.x.c - Math.abs(a.x.w) * a.x.c + (r() - 0.5) * 0.3)[0]
      if (n && r() < 0.7) { // il discorso cammina: va su una cosa collegata
        const { migliore: R2 } = pesa(M(X), n.p, r), sp0 = R2 && R2.via.length > 1 ? nuovaRag(R2, M(X)) : '', sp = sp0 ? ', ' + sp0 : ''
        di(X, parlante, 'aggiunge', `${segnoDi(X, 'accordo', r)} ${pick(r, ['e poi', 'anzi', 'e c\'è di più:', 'e non solo:'])} ${incerto(n.x.w, r)}${frase(n.p, n.x.w, r)}${sp}.`, R2)
        detto.add(chiave(n.p) + segno(n.x.w)); for (const w of [n.p.s, n.p.o]) if (w !== 'bene') parole.add(w.replace(/^tavola:/, ''))
        ascoltano(X, n.p, n.x.w, R2); posizione[X.id] = s
        if ((n.p.r === 'porta' || n.p.r === 'serve' || n.p.r === 'contro') && r() < 0.6) { P = { s: n.p.o, r: 'vale', o: 'bene' }; wP = pesa(M(X), P, r).s || 0.3; R0 = null; posizione[X.id] = wP }
      } else {
        if (!(migliore && migliore.via.length > 1) && ['si fida', 'conferma', 'spiega'].includes(turni[turni.length - 1].atto)) break
        const sp = migliore && migliore.via.length > 1 ? nuovaRag(migliore, M(X)) : ''
        di(X, parlante, 'conferma', `${segnoDi(X, 'accordo', r)} ${frase(P, s, r)}${sp ? ', ' + sp : ''}.`, migliore); ascoltano(X, P, s, migliore); posizione[X.id] = s
        if (!sp && nTurni > 2) break
      }
      ultimo = X; continue
    }
    // non d'accordo, e ho un caso mio che dice il contrario: lo porto. Se dall'altra parte c'era un caso, si cerca dove
    // stanno di differenza (l'ora, il posto, la compagnia): l'induzione trova la condizione, «allora dipende»
    { const f = segno(s) !== segno(wP) ? provaDi(X, P, s) : undefined
      if (f && r() < 0.85) { di(X, parlante, insisteGia(X, s) ? 'insiste' : 'contro', `${segnoDi(X, 'contro', r)} ${f.testo}. ${pick(r, ['Per me', 'Quindi', 'Io dico che'])} ${frase(P, s, r)}.`, VIS(P, s))
        ascoltano(X, P, s, VIS(P, s)); posizione[X.id] = s; const altro = ultimaProva[segno(wP)]; ultimaProva[segno(s)] = f; R0 = VIS(P, s); wP = s; ultimo = X
        const dip = altro && dipende(altro, f, s < 0) // altro reggeva la posizione di prima, opposta a s
        if (dip && nTurni < maxT) { const terzo = gente.find(g => g !== X && g !== parlante) ?? parlante
          di(terzo, X, 'deduce', `${pick(r, ['Allora dipende', 'Forse dipende', 'Avete ragione tutti e due: dipende'])} ${dip}.`, null); dedotte.push(dip); break }
        continue } }
    // non d'accordo: se nella ragione dell'altro c'è una premessa che non crede, attacca quella; se no oppone la sua
    const prem = (R0?.via ?? []).map(q => ({ q, s: pesa(M(X), q, r).s })).filter(z => z.s < -0.1 && chiave(z.q) !== chiave(P) && !detto.has('!' + chiave(z.q))).sort((a, b) => a.s - b.s)[0]
    if (prem && r() < 0.65) {
      const { migliore: R2 } = pesa(M(X), { ...prem.q }, r), sp1 = R2 && R2.via.length > 1 ? nuovaRag(R2, M(X)) : '', sp = sp1 ? ': ' + sp1 : '.'
      const sg = segnoDi(X, 'premessa', r), dom = /detto che$/.test(sg)
      di(X, parlante, 'contesta', `${sg} ${frase(prem.q, 1, r)}${dom ? '?' + (sp === '.' ? '' : ' ' + cap(sp.slice(2)) + '.') : sp}`, R2); detto.add('!' + chiave(prem.q))
      ascoltano(X, prem.q, prem.s, R2); posizione[X.id] = s
      const ripensa = pesa(M(parlante), prem.q, r).s // chi aveva parlato ripensa la premessa: se ora non la crede più, concede
      if (ripensa < 0.05 && nTurni < maxT) { const s2 = pesa(M(parlante), P, r).s; di(parlante, X, 'concede', `${segnoDi(parlante, 'concede', r)} ${frase(prem.q, -1, r)}. ${pick(r, ['Allora', 'Però', 'Resta che'])} ${incerto(s2, r)}${frase(P, s2 || wP * 0.5, r)}.`, null); ultimo = parlante; continue }
      R0 = R2; ultimo = X; continue
    }
    const sp0 = migliore && migliore.via.length > 1 ? nuovaRag(migliore, M(X)) : '', sp = sp0 ? ', ' + sp0 : ''
    const insiste = posizione[X.id] !== undefined && segno(posizione[X.id]) === segno(s)
    di(X, parlante, insiste ? 'insiste' : 'contro', `${segnoDi(X, insiste ? 'insiste' : 'contro', r)} ${incerto(s, r)}${frase(P, s, r)}${sp}.`, migliore)
    ascoltano(X, P, s, migliore); posizione[X.id] = s; R0 = migliore; wP = s; ultimo = X
    if (insiste && (!sp || r() < 0.5)) break
  }
  // ── l'esito: com'è finita, letto dalle menti e non deciso prima ──
  for (const g of gente) M(g).esp++
  const finali = gente.map(g => pesa(M(g), T0.p, r).s), tutti = finali.every(x => segno(x) === segno(finali[0]) && Math.abs(x) > 0.1)
  const nuove = [...parole].filter(w => w !== nomeT)
  const esito = dedotte.length ? `hanno capito che dipende ${dedotte[0]}` : cambi ? `${cambi === 1 ? 'qualcuno ha' : cambi + ' volte qualcuno ha'} cambiato idea${tutti ? ': ora la pensano uguale' : ''}`
    : tutti && nuove.length ? `d'accordo, e sono arrivati ${nuove.slice(0, 2).map(aNp).join(' e ')}`
    : tutti ? 'un accordo' : turni.some(t => t.atto === 'ammette') ? 'una domanda rimasta aperta' : 'ognuno è rimasto della sua idea'
  // l'esito torna al cervello di ognuno, legato al tema: stare d'accordo e farsi capire placa il bisogno di compagnia,
  // convincere qualcuno ispira, scontrarsi senza muoversi fa rabbia. Così la prossima volta quel tema varrà di più o di meno
  if (o.cervello) gente.forEach((g, i) => {
    const c = o.cervello!(g.id); if (!c) return
    const conMe = finali.filter((x, j) => j !== i && segno(x) === segno(finali[i])).length / Math.max(1, gente.length - 1)
    const parlato = turni.filter(t => t.chi === g.id).length
    c.attende(nomeT)
    c.esito({ compagnia: 0.2 + 0.5 * conMe, ispirazione: Math.min(0.6, M(g).convinti ? 0.15 * cambi : 0), rabbia: tutti ? 0.1 : parlato > 1 && conMe < 0.5 ? -0.3 : 0 })
  })
  return { g: o.giorno, h: o.h, luogo: o.luogo.id, chi: gente.map(x => x.id), tema: T0.tema, parole: [...parole], turni, esito }
}

/** gli effetti sulle relazioni e sugli argomenti: discutere bene avvicina, scontrarsi senza ascoltarsi allontana */
export function dopo(c: Conversazione, arg: (id: string) => Record<string, number>, rel: (a: string, b: string) => { aff: number; stima: number }) {
  const scontro = c.esito.startsWith('ognuno'), ascolto = c.esito.includes('cambiato') || c.esito.startsWith('d\'accordo')
  for (const a of c.chi) { const A = arg(a); for (const w of c.parole) A[w] = Math.min(3, (A[w] ?? 0) + 0.15)
    for (const b of c.chi) if (a !== b) { const R = rel(a, b); R.aff = Math.max(-1, Math.min(1, R.aff + (scontro ? -0.04 : 0.04)))
      R.stima = Math.max(-1, Math.min(1, R.stima + (ascolto ? 0.03 : 0) + (c.turni.some(t => t.chi === b && t.atto === 'spiega') ? 0.03 : 0) - (c.turni.some(t => t.chi === b && t.atto === 'ammette') ? 0.01 : 0))) } }
}
