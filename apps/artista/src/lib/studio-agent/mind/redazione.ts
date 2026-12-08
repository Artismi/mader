// La redazione: è la città che decide cosa dire fuori (post e reel), non un pezzo a parte. Alla fine della giornata gli
// abitanti guardano il verbale: l'argomento è quello di cui si è parlato di più oggi; il discorso è un percorso nella città,
// dal territorio dove quell'argomento abita ai territori legati (per strade e ponti), ognuno con la voce di chi c'era e le
// tavole che il suo curatore ha appeso al centro. La sequenza (e quindi il carosello e il reel) prende la forma di questo
// percorso: una tappa per territorio, un passaggio per ogni strada, la decisione dell'assemblea in fondo. Puro: niente DOM.
import type { Territorio } from './territorio'
import { STOP } from '../reader/tokenize'

// una parola che può essere l'argomento di un discorso: un nome, non un verbo coniugato o una parola vuota (per quattro
// giorni l'argomento è stato «abbiamo», che compare in ogni battuta e quindi vinceva sempre)
const nomeVero = (w: string) => w.length > 3 && !STOP.has(w.toLowerCase()) && !/(iamo|iate|ete|ite|ono|ano|avamo|evamo|avano|evano|ando|endo|erò|irò|arò|ebbe|ebbero|rebbe)$/i.test(w)

export type Tappa = { q: number; nome: string; parola: string; curatore?: string; voce?: { chi: string; nome: string; testo: string }; tavole: string[]; via?: string; colori?: string[] }
export type Palinsesto = { giorno: number; argomento: string; perche: string; narratore: { id: string; nome: string }; tappe: Tappa[]; decisione?: string; usato?: boolean
  // la lavorazione: prima il concetto (si conferma nei giorni, si raccolgono le voci), poi la grafica (i curatori preparano
  // allestimenti e suoli delle tappe), poi è pronto e aspetta l'ora; progresso 0..1, come una barra di caricamento
  stato?: 'concetto' | 'grafica' | 'pronto' | 'uscito' | 'lasciato'; progresso?: number; conferme?: number; dimenticato?: number; dal?: number; diario?: { giorno: number; testo: string }[] }
type Battuta = { fase: string; chi: string; testo: string }
type Ab = { id: string; nome: string }

export function redigi(C: { vita?: { conversazioni?: { g: number; chi: string[]; parole?: string[]; turni: { chi: string; atto: string; testo: string }[] }[]; giorno?: number }; storicoRedazione?: { argomento: string; tappe?: { voce?: { testo: string } }[] }[]; giorno: number; abitanti: Ab[]; sale?: Record<string, { curatore?: string; suolo?: { colori?: string[] } }>; costruito?: { costruzioni: { tipo: string; a?: string; b?: string; q?: number; stato?: string }[]; nomiVie?: Record<string, string>; allestimenti?: Record<string, { voci: { id: string }[] }> }; decisioni?: { testo?: string; giorno?: number }[] }, T: Territorio, verbale: Battuta[], r: () => number): Palinsesto | null {
  if (!verbale.length || !T.quartieri.length) return null
  const nomeDi = (id: string) => C.abitanti.find(a => a.id === id)?.nome ?? id
  // l'argomento: la parola dei territori che oggi è tornata più volte nel verbale (chi la dice conta: più voci, più peso)
  const conta = new Map<string, { n: number; chi: Set<string>; q: number }>()
  for (const q of T.quartieri) for (const w of q.concetti.filter(nomeVero)) { const rad = w.toLowerCase().slice(0, Math.max(4, w.length - 2)); for (const b of verbale) if (b.testo.toLowerCase().includes(rad)) { const e = conta.get(w) ?? { n: 0, chi: new Set(), q: q.id }; e.n++; e.chi.add(b.chi); conta.set(w, e) } }
  // conta quanti ne parlano, non quante volte (una parola che ripetono tutti ma che nessuno discute vale poco), e una parola
  // appena raccontata riposa: si dice fuori quello che è nuovo, non la stessa cosa ogni giorno
  const giaDetti = (C.storicoRedazione ?? []).slice(-12).map(x => x.argomento)
  const lista = [...conta.entries()].map(([w, e]) => [w, (Math.sqrt(e.n) + e.chi.size * 2) / (1 + 2.5 * giaDetti.filter(x => x === w).length + (giaDetti.slice(-3).includes(w) ? 6 : 0)), e.q] as const).sort((a, b) => b[1] - a[1])
  const [argomento, , q0] = lista[0] ?? [T.quartieri[0].concetti[0] ?? 'città', 0, T.quartieri[0].id]
  // il percorso: dal territorio dell'argomento ai più legati (ponti e strade prima, poi i fili), 3 o 4 tappe senza tornare indietro
  const legame = (a: number, b: number) => { let w = 0; for (const f of T.fili) { const qa = T.punti[f[0]]?.q, qb = T.punti[f[1]]?.q; if ((qa === a && qb === b) || (qa === b && qb === a)) w += f[2] } const ponte = (C.costruito?.costruzioni ?? []).some(c => c.tipo === 'ponte' && ((c.a === String(a) && c.b === String(b)) || (c.a === String(b) && c.b === String(a)))); return w + (ponte ? 5 : 0) }
  const percorso = [q0]
  while (percorso.length < 3 + (r() < 0.5 ? 1 : 0)) { const ult = percorso[percorso.length - 1], cand = T.quartieri.filter(q => !percorso.includes(q.id)).map(q => [q.id, legame(ult, q.id)] as const).sort((a, b) => b[1] - a[1]); if (!cand.length || cand[0][1] <= 0) break; percorso.push(cand[0][0]) }
  const capsula = (q: number) => (C.costruito?.costruzioni ?? []).find(c => c.tipo === 'capsula' && c.q === q && c.stato !== 'rovina') as { id?: string } | undefined
  const usate = new Set<string>(), usati = new Set<string>() // ogni tappa ha una voce sua: non la stessa frase due volte, non la stessa persona
  // le voci già uscite in un discorso precedente non tornano; e le frasi di rito della città (quelle che si ripetono uguali
  // ogni giorno, tipo «Vado subito in biblioteca.») non sono una voce
  const giaVoci = new Set((C.storicoRedazione ?? []).flatMap(x => (x.tappe ?? []).map(t => t.voce?.testo).filter(Boolean) as string[]))
  const freq = new Map<string, number>(); for (const v of verbale) freq.set(v.testo, (freq.get(v.testo) ?? 0) + 1)
  const ritornelli = new Set([...freq.entries()].filter(([, n]) => n > 1).map(([t]) => t))
  const ultimo = Math.max(-1, ...(C.vita?.conversazioni ?? []).map(c => c.g))
  const dette: (Battuta & { atto?: string })[] = (C.vita?.conversazioni ?? []).filter(c => c.g >= ultimo - 1).flatMap(c => c.turni.filter(t => /^(contro|contesta|aggiunge|spiega|concede|insiste|apre)$/.test(t.atto) && t.testo.length > 30 && t.testo.length < 200).map(t => ({ fase: 'conversazione', chi: t.chi, testo: t.testo, atto: t.atto })))
  const tappe: Tappa[] = percorso.map((q, i) => {
    const Q = T.quartieri.find(x => x.id === q)!, sala = C.sale?.[String(q)], cur = sala?.curatore
    // la voce: chi cura quel territorio, se oggi ha detto qualcosa; se no chi ha nominato una sua parola
    const parole = Q.concetti.map(w => w.toLowerCase().slice(0, Math.max(4, w.length - 2)))
    const nuova = (v: Battuta) => v.testo.length > 20 && v.testo.length < 260 && !usate.has(v.testo) && !usati.has(v.chi) && !giaVoci.has(v.testo) && !ritornelli.has(v.testo)
    const tocca = (v: Battuta) => parole.some(p => v.testo.toLowerCase().includes(p)) || v.testo.toLowerCase().includes(argomento.toLowerCase().slice(0, 5))
    // prima le battute delle conversazioni vere (chi ragiona, contesta, aggiunge), poi il verbale
    // una voce vale per quanto ragiona: chi contesta o spiega, chi dice un perché, chi nomina l'argomento; una frase nuda
    // («di sicuro la materia è necessaria») vale poco
    const valore = (v: Battuta & { atto?: string }) => (tocca(v) ? 2 : 0) + (v.testo.toLowerCase().includes(argomento.toLowerCase().slice(0, 5)) ? 2 : 0) + (/^(contro|contesta|spiega|concede)$/.test(v.atto ?? '') ? 2 : 0) + (/(perché|visto che|dato che|come |mentre|guarda|pensa a|e invece)/i.test(v.testo) ? 2 : 0) + Math.min(2, v.testo.length / 70) - (/^di sicuro/i.test(v.testo) ? 2 : 0) + (v.fase === 'conversazione' ? 1.5 : 0) - ((v.testo.match(/«/g) ?? []).length > 2 ? 3 : 0) - (/^(il giorno \d|da quando|chi ha cominciato|per chi pensa|ha ragione)/i.test(v.testo) ? 3 : 0)
    const b = [...dette.filter(nuova), ...verbale.filter(v => (v.chi === cur || tocca(v)) && nuova(v))].map(v => ({ v, s: valore(v) + r() * 0.5 })).sort((x, y) => y.s - x.s)[0]?.v
    if (b) { usate.add(b.testo); usati.add(b.chi) }
    const all = capsula(q)?.id ? C.costruito?.allestimenti?.[capsula(q)!.id!] : undefined
    const tavole = (all?.voci.map(v => v.id) ?? T.punti.filter(p => p.q === q).sort((a, b) => b.peso - a.peso).map(p => p.id)).slice(0, 3)
    // la strada si nomina solo se ha un nome suo (le vie senza nome si chiamano tutte «la via della piazza»: in ogni reel)
    const vie = Object.values(C.costruito?.nomiVie ?? {}).filter(v => !/^la via della piazza/.test(v))
    const via = i < percorso.length - 1 && vie.length && r() < 0.5 ? vie[Math.floor(r() * vie.length)] : undefined
    return { q, nome: Q.nome, parola: Q.concetti.find(w => w === argomento) ?? Q.concetti[0] ?? Q.nome, curatore: cur, voce: b ? { chi: b.chi, nome: nomeDi(b.chi), testo: b.testo } : undefined, tavole, via, colori: sala?.suolo?.colori }
  })
  // il narratore: chi ha parlato di più dell'argomento oggi
  const voci = new Map<string, number>(); for (const b of verbale) if (b.testo.toLowerCase().includes(argomento.toLowerCase().slice(0, 4))) voci.set(b.chi, (voci.get(b.chi) ?? 0) + 1)
  const nar = [...voci.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? tappe[0].curatore ?? C.abitanti[0]?.id
  const dec = (C.decisioni ?? []).filter(d => d.testo).slice(-1)[0]?.testo
  return { giorno: C.giorno, argomento, perche: `ne hanno parlato ${conta.get(argomento)?.chi.size ?? 0} persone oggi, in ${tappe.length} territori`, narratore: { id: nar, nome: nomeDi(nar) }, tappe, decisione: dec }
}

/** un titolo breve che non si spezza a metà parola: le frasi intere che ci stanno; se la prima è troppo lunga, fino a una
 * pausa (due punti, punto e virgola, virgola); se no fino all'ultima parola intera, con i puntini */
export function breve(t: string, n: number): string {
  t = t.replace(/\s+/g, ' ').trim(); if (t.length <= n) return t
  let out = ''; for (const f of t.split(/(?<=[.!?…])\s+/)) { if ((out ? out.length + 1 : 0) + f.length > n) break; out = out ? `${out} ${f}` : f }
  if (out.length >= n * 0.4) return out
  const testa = t.slice(0, n), p = Math.max(testa.lastIndexOf(':'), testa.lastIndexOf(';'), testa.lastIndexOf(','))
  if (p >= n * 0.5) return testa.slice(0, p).trim() + '…'
  return testa.replace(/\s+\S*$/, '').replace(/[\s,;:—–-]+$/, '') + '…'
}
/** il palinsesto diventa la sequenza: copertina, una tappa per territorio, un passaggio per ogni strada, la decisione in fondo */
export function schedeDaPalinsesto(P: Palinsesto): { titolo: string; schede: { ruolo: string; titolo: string; corpo: string; a?: string; b?: string; fonte?: string }[] } {
  const schede: { ruolo: string; titolo: string; corpo: string; a?: string; b?: string; fonte?: string }[] = []
  schede.push({ ruolo: 'copertina', titolo: P.argomento, corpo: `La città oggi parla di ${P.argomento}: un giro per ${P.tappe.map(t => t.nome).join(', ')}. Racconta ${P.narratore.nome}.`, a: P.argomento, fonte: P.narratore.nome })
  P.tappe.forEach((t, i) => {
    schede.push({ ruolo: i === 0 ? 'premessa' : 'passaggio', titolo: t.voce ? breve(t.voce.testo, 90) : `In «${t.nome}» si parla di ${t.parola}.`, corpo: t.voce ? `${t.voce.nome}, in «${t.nome}»: ${t.voce.testo}` : `«${t.nome}», curata ${t.curatore ?? 'da nessuno'}.`, a: t.parola, b: P.tappe[i + 1]?.parola, fonte: t.voce?.nome ?? t.nome })
    if (t.via && i < P.tappe.length - 1) schede.push({ ruolo: 'immagine', titolo: t.via, corpo: `Da «${t.nome}» a «${P.tappe[i + 1].nome}», per ${t.via}.`, a: t.parola, b: P.tappe[i + 1].parola })
  })
  // in fondo la decisione dell'assemblea, se c'è; se no l'ultima voce resta l'ultima parola (niente chiusa di rito)
  if (P.decisione) schede.push({ ruolo: 'conclusione', titolo: breve(P.decisione, 90), corpo: P.decisione, a: P.argomento })
  return { titolo: `${P.argomento} — un giro della città`, schede }
}


/** la lavorazione di ogni giornata della città: il progetto in corso cresce (o si lascia), oppure se ne apre uno nuovo */
export function lavoraRedazione(C: Parameters<typeof redigi>[0] & { palinsesto?: Palinsesto; storicoRedazione?: Palinsesto[]; sale?: Record<string, { curatore?: string; suolo?: { colori?: string[]; v?: number } }> }, T: Territorio, verbale: Battuta[], r: () => number): string[] {
  const detto: string[] = [], P0 = C.palinsesto
  const chiudi = (P: Palinsesto) => { C.storicoRedazione = [...(C.storicoRedazione ?? []), { ...P, tappe: P.tappe.map(t => ({ ...t, tavole: t.tavole.slice(0, 1) })) }].slice(-12) }
  if (!P0 || P0.usato || P0.stato === 'uscito' || P0.stato === 'lasciato') {
    if (P0) chiudi(P0)
    const P = redigi(C, T, verbale, r); if (!P) return detto
    Object.assign(P, { stato: 'concetto', progresso: 0.08, conferme: 0, dimenticato: 0, dal: C.giorno, diario: [{ giorno: C.giorno, testo: `aperto: «${P.argomento}»` }] })
    C.palinsesto = P; detto.push(`In redazione apriamo un discorso nuovo: «${P.argomento}», un giro da «${P.tappe[0].nome}» a «${P.tappe[P.tappe.length - 1].nome}».`)
    return detto
  }
  if (!P0.stato) Object.assign(P0, { stato: 'concetto', progresso: 0.08, conferme: 0, dimenticato: 0, dal: P0.dal ?? C.giorno, diario: P0.diario ?? [{ giorno: C.giorno, testo: `aperto: «${P0.argomento}»` }] })
  const P = P0, rad = P.argomento.toLowerCase().slice(0, Math.max(4, P.argomento.length - 2)), oggi = verbale.filter(v => v.testo.toLowerCase().includes(rad))
  const nota = (t: string) => { (P.diario ??= []).push({ giorno: C.giorno, testo: t }); P.diario = P.diario.slice(-20); detto.push(t) }
  if (P.stato === 'concetto') {
    if (oggi.length) { P.conferme = (P.conferme ?? 0) + 1; P.dimenticato = 0 } else P.dimenticato = (P.dimenticato ?? 0) + 1
    // le voci che mancano: chi oggi ha detto qualcosa su una parola di quella tappa
    for (const t of P.tappe) if (!t.voce) { const Q = T.quartieri.find(x => x.id === t.q); const ps = (Q?.concetti ?? []).map(w => w.toLowerCase().slice(0, 4)); const b = verbale.find(v => v.testo.length > 20 && ps.some(p => v.testo.toLowerCase().includes(p))); if (b) { t.voce = { chi: b.chi, nome: C.abitanti.find(a => a.id === b.chi)?.nome ?? b.chi, testo: b.testo }; nota(`${t.voce.nome} ha dato la voce a «${t.nome}».`) } }
    if ((P.dimenticato ?? 0) >= 3) { P.stato = 'lasciato'; nota(`«${P.argomento}» non lo dice più nessuno da tre giorni: lo lasciamo nel cassetto.`); return detto }
    const voci = P.tappe.filter(t => t.voce).length / P.tappe.length, conf = Math.min(1, (P.conferme ?? 0) / 3)
    P.progresso = +(0.08 + 0.42 * (voci + conf) / 2).toFixed(3)
    if (voci >= 0.99 && conf >= 0.99) { P.stato = 'grafica'; P.progresso = 0.5; nota(`Il concetto di «${P.argomento}» c'è: confermato ${P.conferme} giorni, una voce per ogni territorio. Passiamo alla grafica.`) }
    return detto
  }
  if (P.stato === 'grafica') {
    // la grafica: le tappe sono pronte quando il loro territorio ha un allestimento e un suolo cresciuto; ogni giorno se ne prepara una
    const prontaT = (t: Tappa) => !!C.costruito?.allestimenti && Object.keys(C.costruito.allestimenti).length > 0 && (C.sale?.[String(t.q)]?.suolo?.v === 3)
    const fatte = P.tappe.filter(prontaT).length, giorni = C.giorno - (P.dal ?? C.giorno)
    P.progresso = +Math.min(0.95, 0.5 + 0.45 * Math.max(fatte / P.tappe.length, Math.min(1, giorni / 8))).toFixed(3)
    if (P.progresso >= 0.95) { P.stato = 'pronto'; nota(`«${P.argomento}» è pronto: aspetta solo l'ora per uscire.`) }
    return detto
  }
  return detto
}
