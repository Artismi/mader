// La vita degli abitanti: le modalità di Porto Vecchio (popolo.js), con oggetti, eventi, relazioni e strumenti della città.
// La catena è la stessa per tutti: bisogni + interessi → progetti (di notte, la mente) → piani (passi su più giorni)
// → azioni (blocchi della giornata, fatti con gli oggetti). Gli oggetti dichiarano dove stanno, in che orari si usano,
// cosa costano, cosa tolgono all'arrivo e per ogni ora, quale interesse soddisfano e quale traccia lasciano.
// Dalla vita emergono le cose: ogni uso lascia una traccia nello spazio; la stessa traccia ripetuta si consolida
// (un sentiero battuto diventa una via, un orto curato un giardino, una panchina frequentata un luogo con un nome);
// chi si trova insieme allo stesso oggetto e condivide un interesse fa un'opera a più mani.
// Puro: niente DOM, niente rete. Tutto dal seme e dalla storia.

import { fattiDi } from './vissuto'
import { vestitoDi, type Citta, type Abitante, type Battuta, type Cella } from './citta'
import { radice, type Territorio } from './territorio'
import { raccoltePerIlSito } from './raccolte'
import { conversa, dopo, type Conversazione, type Spunto } from './conversa'
import { nasce, rifletti as ripensa, guarda, type Mente } from './mente'
import { commedia, leggi, type Commedia } from './commedia'
import { registra, type Fatti } from './fatti'
import { art } from '../voice/lingua'
import { ragionaLettura, discuti } from './ragiona'
import { type Arte, riordina as riordinaRicerche, spinteDi, nutri, ferita, nasce as nasceRicerca, ricercaDi, giornoDiRicerca, parlaDiRicerca } from './arte'
import { analogia as analogiaDaiCasi, analogie as analogieDaiCasi, tuttiICasi } from './lezioni'
import { tutte as tutteLeVoci, nocciolo, apriStudio, studioDi, studiaInBiblioteca, maturaStudi, espertoDi, capitoloDi, primaFrase, voce as voceDi, consulta as consultaBiblioteca, tesiDi, casiLegati, fondoPronto, lettiOggi, nuovoGiorno, lacuneDi, segnala, fattoDi, cronaca as scriviCronaca, chiEra, nuovaBiblioteca, bibliotecaPerIlSito, type Biblioteca } from './biblioteca'
import { nuovaIntelligenza, nasceIdea, ascolta, giornoIntelligenza, trattiDi, type Intelligenza } from './intelligenza'
import { STOP } from '../reader/tokenize'
import { nomeDelFiglio, soprannomi, rinomina, type Nomi } from './nomi'
import { guardaMostra, consulta, insegna, dimentica, manoPerIlSito, type Mano, type Mostra } from './mani'
import { formeCaricate, sognaUnaCosa } from './immagine'
import { fungoDi, riposa, riponi } from './fungo'
import { occhioComune, credenzeDalCorpo, trattiDaPn } from './guardare'
import { cervelloDi, registra as registraCervello, impulsiDi, vuole, scegliPer, manoLiberaPer } from './individuo'
import { pensa } from './pensiero-unico'
import { dormi } from './sonno'
import { PULSIONI, STADI, registraAzioni, genesi, nasceDa, carattereDaGeni, fenotipoDi, tratti, percepisci, decidi, cultura, inizioOra, fineOra, cresce, inietta, contagio, sogno, ariaOra, versa, corpoPerIlSito, type Pulsione, type Corpo, type Candidato, type Scelta } from './cervello'
import { entraOra } from './agire'

// i bisogni sono le pulsioni del corpo (cervello.ts): quanto crescono lo dice il genoma di ciascuno, non una tabella
export type Bisogno = Pulsione
const BISOGNI: Bisogno[] = [...PULSIONI]

export const INTERESSI = {
  carta: 'la carta e i ritagli', stampa: 'la stampa e il retino', colore: 'il colore', luce: 'la luce e il vetro', crescita: 'le cose che crescono',
  terra: 'la terra e le rocce', cosmo: 'il cielo e i mondi', parola: 'le parole', misura: 'misurare e costruire', tessuto: 'i tessuti e i vestiti',
  memoria: 'le cose vecchie', chiacchiere: 'le chiacchiere', cucina: 'la cucina', cammino: 'camminare', rito: 'le feste e i riti',
} as const
export type Interesse = keyof typeof INTERESSI

export type Traccia = 'sentiero' | 'parola' | 'stampa' | 'macchia' | 'ologramma' | 'pianta' | 'capo' | 'scritta' | 'restauro' | 'misura' | 'cosmo' | 'scavo' | 'festa' | 'incontro' | 'opera'
type Ogg = { label: string; dove: string[]; h?: [number, number]; once?: Partial<Record<Bisogno, number>>; perH?: Partial<Record<Bisogno, number>>; costo?: number; int?: Interesse; traccia?: Traccia; fa: string; giorni?: number[]; sost?: Partial<Record<string, number>> }
// gli oggetti intelligenti della città (la noia: cresce di ~0,035 l'ora da svegli (dormendo no: vedi l'ora in viviGiornata), e un'ora di svago vero la
// toglie più di quanto cresca: prima lo svago pareggiava appena la crescita e la noia stava a 0,96 in ogni modo di decidere). Basta aggiungere una riga perché tutti trovino da soli il nuovo comportamento.
export const OGG: Record<string, Ogg> = {
  letto:     { label: 'il letto', dove: ['casa'], perH: { sonno: -0.17, rabbia: -0.03, paura: -0.02 }, fa: 'dorme' },
  cucina:    { label: 'la cucina di casa', dove: ['casa'], once: { fame: -0.7 }, int: 'cucina', fa: 'cucina a casa' },
  catino:    { label: 'il catino', dove: ['casa'], once: { cura: -0.9 }, fa: 'si lava' },
  tavolata:  { label: 'la tavolata della mensa', dove: ['mensa'], h: [12, 23], once: { fame: -0.75, compagnia: -0.2 }, costo: 1, traccia: 'incontro', fa: 'mangia alla mensa' },
  bancone:   { label: 'il bancone della mensa', dove: ['mensa'], h: [17, 25], perH: { compagnia: -0.08, svago: -0.14, rabbia: -0.03 }, sost: { vino: 0.35 }, int: 'chiacchiere', traccia: 'incontro', fa: 'beve qualcosa al bancone' },
  panchina:  { label: 'una panchina', dove: ['piazza', 'fontana', 'confine'], h: [7, 23], perH: { svago: -0.12, compagnia: -0.07 }, int: 'chiacchiere', traccia: 'incontro', fa: 'fa due chiacchiere' },
  fontana:   { label: 'la fontana', dove: ['fontana'], h: [6, 22], once: { cura: -0.3 }, perH: { paura: -0.04 }, fa: 'si rinfresca alla fontana' },
  leggio:    { label: 'gli scaffali della biblioteca', dove: ['biblioteca'], h: [8, 20], perH: { ispirazione: -0.12, svago: -0.08 }, int: 'parola', traccia: 'parola', fa: 'legge in biblioteca' },
  torchio:   { label: 'il torchio', dove: ['bottega'], h: [8, 20], perH: { ispirazione: -0.06, svago: -0.1, bellezza: -0.05 }, costo: 1, int: 'stampa', traccia: 'stampa', fa: 'stampa al torchio' },
  cavalletto:{ label: 'il cavalletto', dove: ['sala', 'confine', 'piazza'], h: [7, 20], perH: { ispirazione: -0.08, rabbia: -0.04, bellezza: -0.08, svago: -0.08 }, costo: 0.5, int: 'colore', traccia: 'macchia', fa: 'dipinge' },
  forbici:   { label: 'il tavolo dei ritagli', dove: ['bottega', 'sala'], h: [8, 21], perH: { ispirazione: -0.07, svago: -0.1, bellezza: -0.06 }, costo: 0.3, int: 'carta', traccia: 'opera', fa: 'ritaglia e incolla' },
  vetri:     { label: 'il banco dei vetri', dove: ['officina'], h: [9, 20], perH: { ispirazione: -0.08, bellezza: -0.06 }, costo: 0.5, int: 'luce', traccia: 'ologramma', fa: 'lavora i vetri' },
  telescopio:{ label: 'il telescopio', dove: ['osservatorio'], h: [19, 27], perH: { ispirazione: -0.14, paura: -0.03, bellezza: -0.03, svago: -0.08 }, int: 'cosmo', traccia: 'cosmo', fa: 'guarda il cielo' },
  simulatore:{ label: 'il simulatore degli universi', dove: ['osservatorio'], h: [8, 19], perH: { ispirazione: -0.1 }, int: 'cosmo', traccia: 'cosmo', fa: 'misura i mondi col simulatore' },
  orto:      { label: "un pezzo d'orto", dove: ['giardino', 'confine'], h: [6, 20], perH: { svago: -0.12, rabbia: -0.05, bellezza: -0.04 }, int: 'crescita', traccia: 'pianta', fa: "cura l'orto" },
  telaio:    { label: 'il telaio del guardaroba', dove: ['guardaroba'], h: [8, 20], perH: { svago: -0.12, bellezza: -0.04 }, costo: 1, int: 'tessuto', traccia: 'capo', fa: 'tesse' },
  muro:      { label: 'un muro lungo la strada', dove: ['strada'], h: [6, 27], once: { rabbia: -0.3, bellezza: -0.1 }, costo: 0.3, int: 'parola', traccia: 'scritta', fa: 'lascia un verso su un muro' },
  scaffali:  { label: "gli scaffali dell'archivio", dove: ['archivio'], h: [8, 19], perH: { ispirazione: -0.05, paura: -0.03, bellezza: -0.03 }, int: 'memoria', traccia: 'restauro', fa: 'restaura le cose vecchie' },
  banco:     { label: "il banco dell'officina", dove: ['officina'], h: [8, 21], perH: { ispirazione: -0.06, bellezza: -0.04 }, costo: 0.5, int: 'misura', traccia: 'misura', fa: 'costruisce in officina' },
  scavo:     { label: 'il punto di scavo', dove: ['confine', 'giardino'], h: [7, 18], perH: { rabbia: -0.06, svago: -0.1 }, int: 'terra', traccia: 'scavo', fa: 'scava e raccoglie pietre' },
  sentiero:  { label: 'il sentiero', dove: ['strada', 'confine'], h: [6, 22], perH: { ispirazione: -0.07, svago: -0.12, rabbia: -0.03 }, int: 'cammino', traccia: 'sentiero', fa: 'cammina' },
  mercato:   { label: 'il mercato dei materiali', dove: ['piazza'], h: [8, 13], once: { materiali: -0.6, compagnia: -0.1 }, int: 'chiacchiere', fa: 'scambia materiali al mercato', giorni: [1, 4] },
  palco:     { label: "il palco dell'assemblea", dove: ['assemblea'], h: [19, 25], perH: { compagnia: -0.1, svago: -0.25 }, int: 'rito', traccia: 'festa', fa: 'sta sotto il palco' },
  // i farmaci della città: quello che fanno lo dicono i canali del genoma di ciascuno (tolleranza e astinenza comprese)
  caffe:     { label: 'il caffè della mensa', dove: ['mensa'], h: [6, 12], once: { compagnia: -0.04 }, sost: { caffe: 0.6 }, costo: 0.2, int: 'chiacchiere', fa: 'prende un caffè' },
  erbe:      { label: "le erbe dell'orto comune", dove: ['giardino'], h: [16, 23], sost: { tisana: 0.6 }, int: 'crescita', fa: 'si fa una tisana di erbe' },
}
// ogni oggetto è un'azione che il cervello può imparare (un oggetto nuovo: un neurone di decisione nuovo)
registraAzioni(Object.keys(OGG))

export type Luogo = { id: string; tipo: string; nome: string; x: number; y: number; q?: number; nato?: number; chi?: string }
export type Ricordo = { g: number; testo: string; peso: number; tag: string; chi?: string; dove?: string }
export type Passo = { k: 'go' | 'meet'; luogo: string; h: number; ogg?: string; chi?: string; label: string; fatto?: boolean; oggi?: number }
export type Progetto = { id: string; tipo: string; label: string; passi: Passo[]; dal: number; con?: string; stato: 'in corso' | 'riuscito' | 'fallito' | 'scaduto'; int?: Interesse }
export type Blocco = { h0: number; h1: number; luogo: string; ogg?: string; perche: string; con?: string; progetto?: boolean; cervello?: boolean; motivo?: string }
export type Rel = { aff: number; stima: number; ore: number; ultimo: number; litigi: number }
export type VitaAb = {
  bisogni: Record<Bisogno, number>; interessi: Partial<Record<Interesse, number>>; voglia: Partial<Record<Interesse, number>>
  rel: Record<string, Rel>; diario: Ricordo[]; progetti: Progetto[]; evita: Record<string, number>; pensiero?: string
  oggi?: { h: number; luogo: string; x: number; y: number; fa: string; con?: string[] }[]
  saperi: Record<string, number> // cosa sa, e quanto (cresce usandolo)
  argomenti: Record<string, number> // gli argomenti che gli stanno a cuore: dalle letture, dalla piazza, da chi incontra
  letti?: string[] // i motivi di cui ha letto e che non ha ancora provato a fare
  costruiti?: string[] // i motivi che ha in mano (costruiti in officina)
  fatte: Partial<Record<string, number>> // quante volte ha usato ogni oggetto: la ripetizione fa il mestiere
  mente?: Mente // le credenze e il modo di ragionare (mente.ts): cresce con quello che vede, sente e pensa
  corpo?: Corpo // il genoma, la chimica, il cervello che impara (cervello.ts)
  nomi?: Nomi // il nome di nascita, i soprannomi che gli danno, i nomi che si è preso
  mano?: Mano // il suo modo di fare tavole: firma, gusto, strumenti, metodi, quanto sa (mani.ts)
}
export type TracciaSpazio = { id: string; tipo: Traccia; luogo: string; x: number; y: number; chi: string[]; dal: number; ultimo: number; volte: number; int?: Interesse; colore?: string; parola?: string; nome?: string }
export type Vita = { arte?: Arte; biblioteca?: Biblioteca; fatti?: Fatti; commedia?: Commedia; pensa?: Intelligenza; raccolte?: import('./raccolte').Raccolte; mostra?: Mostra[]; conversazioni?: Conversazione[]; popolo?: Abitante[]; gesti?: Gesto[]; atti?: { chi: string; ogg: string; luogo: string; q?: number; h: number }[]; fuori?: { t: string; s: string; g: number; detto?: number }[]; luoghi: Luogo[]; ab: Record<string, VitaAb>; tracce: TracciaSpazio[]; vie: Record<string, number>; giorno: number; cronaca: { g: number; testo: string }[]; aria?: Record<string, number[]>; nati?: number; cervello?: number }

const su = (x: string) => x.replace(/^il /, 'sul ').replace(/^lo /, 'sullo ').replace(/^la /, 'sulla ').replace(/^l'/, "sull'").replace(/^i /, 'sui ').replace(/^gli /, 'sugli ').replace(/^le /, 'sulle ')
const IN: Record<string, string> = { 'la piazza': 'in piazza', 'la biblioteca': 'in biblioteca', 'la bottega': 'in bottega', "l'officina": 'in officina', "l'archivio": 'in archivio', "l'assemblea": "all'assemblea", 'il guardaroba': 'in guardaroba' }
const a_ = (x: string) => IN[x] ?? x.replace(/^il /, 'al ').replace(/^lo /, 'allo ').replace(/^la /, 'alla ').replace(/^l'/, "all'").replace(/^i /, 'ai ').replace(/^gli /, 'agli ').replace(/^le /, 'alle ')
const di_ = (x: string) => x.replace(/^il /, 'del ').replace(/^lo /, 'dello ').replace(/^la /, 'della ').replace(/^l'/, "dell'").replace(/^i /, 'dei ').replace(/^gli /, 'degli ').replace(/^le /, 'delle ').replace(/^chi /, 'di chi ')
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x))
const pick = <T,>(r: () => number, l: T[]) => l[Math.floor(r() * l.length)]
const PALETTE = ['#e3361b', '#e8c547', '#3b6fd8', '#2f9e6b', '#d86fb0', '#e8e2d6', '#f08a2c', '#6b4fd8', '#1b1b1b', '#9fd3c7']


// ── la voce: la retorica di Porto Vecchio (serietà davanti all'assurdo, affetto, ironia), ma più alta e poetica.
// Qui nessuno fa il criminale e non ci sono i Grigi; fuori però il mondo è più duro di Porto Vecchio, e se ne parla.
type Tono = 'ironico' | 'malinconico' | 'visionario' | 'trascinatore'
const tonoDi = (a: Abitante, r: () => number): Tono => { const c = a.carattere, l: [Tono, number][] = [['ironico', c.ironico], ['malinconico', c.malinconico], ['visionario', c.visionario], ['trascinatore', c.trascinatore]]; l.sort((x, y) => y[1] - x[1]); return r() < 0.75 ? l[0][0] : l[1][0] }
const VOCE: Record<string, Partial<Record<Tono, ((x: Record<string, string>) => string)[]>>> = {
  litigio: {
    ironico: [x => `Con ${x.b} ci siamo detti cose vere col tono sbagliato. Domani ne rideremo, almeno uno dei due.`, x => `${cap(x.b)} ha torto con molto stile. Glielo riconosco, poi glielo ridico.`],
    malinconico: [x => `Oggi ${x.dove} con ${x.b} non ci siamo trovati. Succede anche alle cose che si vogliono bene.`],
    visionario: [x => `Con ${x.b} abbiamo litigato su come dev'essere il mondo. Almeno ci crediamo tutti e due.`],
    trascinatore: [x => `${cap(x.b)} ed io abbiamo alzato la voce ${x.dove}. Meglio una voce alta che una stanza muta.`] },
  opera: {
    ironico: [x => `Io e ${x.b}, ${x.dove}: ${x.noi} finché la materia ha smesso di obiettare. Resta lì.`],
    malinconico: [x => `Io e ${x.b}, ${x.dove}, in silenzio quasi tutto il tempo: ${x.noi}. Quello che è venuto resta lì, ed è di nessuno dei due.`],
    visionario: [x => `${cap(x.dove)}, con ${x.b}: ${x.noi}. Due mani pensano, due sbagliano bene. Resta lì.`],
    trascinatore: [x => `Ho trascinato ${x.b} ${x.dove}: ${x.noi}. Venite a vedere, prima che cambiamo idea.`] },
  preso: {
    ironico: [x => `${cap(x.b)} mi ha lasciato in tasca «${x.w}». Non so cosa farne, quindi ci penserò per giorni.`],
    malinconico: [x => `${cap(x.b)} ha detto «${x.w}» e la parola mi è rimasta addosso, come un odore.`],
    visionario: [x => `«${x.w}»: ${x.b} me l'ha detta di passaggio, io ci vedo dentro una città intera.`],
    trascinatore: [x => `${cap(x.b)} ha tirato fuori «${x.w}». Domani in piazza la mettiamo al centro.`] },
  contro: {
    ironico: [x => `${cap(x.b)} insiste con «${x.w}». Gli voglio bene, ma la penso al rovescio, e con grande serietà.`],
    malinconico: [x => `${cap(x.b)} parla di «${x.w}» come di una cosa già capita. A me pare ancora aperta, come una ferita.`],
    visionario: [x => `«${x.w}», dice ${x.b}. Io dico: proviamo dall'altra parte, che è lì che non è mai andato nessuno.`],
    trascinatore: [x => `${cap(x.b)} e «${x.w}»: non sono d'accordo, e domani in piazza lo dico davanti a tutti.`] },
  fuori: {
    ironico: [x => `Oggi in biblioteca ho letto «${x.t}» (${x.s}). Pare che fuori abbiano inventato un modo nuovo per non ascoltarsi. Noi siamo rimasti indietro, per fortuna.`, x => `Fuori, dice «${x.t}», tutto va più veloce. Anche il torchio va veloce, se non lo guardi.`],
    malinconico: [x => `Ho letto «${x.t}» (${x.s}). Le notizie di fuori arrivano come la nebbia: prima non le vedi, poi ci sei dentro.`, x => `«${x.t}». Fuori stringono, e qui la sera è così quieta che fa quasi male.`],
    visionario: [x => `«${x.t}» (${x.s}): se fuori costruiscono muri, qui facciamo finestre. È poco, ma è un mestiere.`, x => `Leggo «${x.t}» e penso che una città come la nostra serve proprio adesso: un posto dove si pensa piano, mentre fuori si decide in fretta.`],
    trascinatore: [x => `Avete letto «${x.t}»? (${x.s}). Non è roba da lasciare sugli scaffali: domani in piazza ne parliamo, tutti.`] },
  piazzetta: { ironico: [x => `Ci troviamo sempre ${x.dove}: ormai la chiamano ${x.nome}. Nessuno l'ha deciso, è successo camminando.`] },
  giardino: { malinconico: [x => `${cap(x.dove)} le piante hanno smesso di chiedere permesso: è un giardino.`], ironico: [x => `${cap(x.dove)}: ho piantato due cose per sbaglio, ora è un giardino. La natura non ha senso della misura.`] },
  muroTutti: { visionario: [x => `Sul muro, ${x.dove}, scriviamo in tanti, uno sopra l'altro: una conversazione che non finisce.`] },
  serie: { ironico: [x => `Tre giorni ${x.dove} sulla stessa cosa. Alla fine era lei che guardava me. ${cap(x.label)}: fatto.`], malinconico: [x => `Ho finito ${x.label}. Tre giorni ${x.dove}, e adesso mi manca già.`], visionario: [x => `${cap(x.label)}: tre giorni ${x.dove}. Ogni volta la stessa cosa, ogni volta un'altra.`] },
  insieme: { ironico: [x => `Fatta, ${x.dove}: ${x.label}. Abbiamo litigato solo sui colori, cioè su tutto.`, x => `${cap(x.label)}, ${x.dove}: finita. Nessuno dei due sa chi ha avuto l'idea, e va bene così.`, x => `${cap(x.dove)} abbiamo finito. ${cap(x.b)} dice che è sua, io dico che è mia: quindi è riuscita.`], trascinatore: [x => `${cap(x.label)}: fatta, ${x.dove}. Venite tutti, prima che la cambiamo ancora.`], malinconico: [x => `${cap(x.label)}: finita, ${x.dove}. Sembra fatta da una terza persona che non conosciamo.`, x => `${cap(x.dove)}, con ${x.b}, abbiamo finito. Mi resta la luce di quel pomeriggio, più dell'opera.`], visionario: [x => `${cap(x.label)}, ${x.dove}: nessuno dei due da solo l'avrebbe fatta così.`, x => `${cap(x.dove)} con ${x.b} abbiamo aperto una porta. Dove dà, lo scopriremo.`] },
  conoscere: { ironico: [x => `Ho conosciuto ${x.b}. Abbiamo in comune più di quanto pensassimo e meno di quanto speriamo: un buon inizio.`], malinconico: [x => `Ho conosciuto ${x.b}. Abbiamo parlato poco e bene.`], trascinatore: [x => `${cap(x.b)}: da oggi è dei nostri, anche se non lo sa ancora.`] },
  pace: { ironico: [x => `Con ${x.b} abbiamo fatto pace davanti a un piatto caldo. La ragione l'abbiamo lasciata in cucina.`], malinconico: [x => `Con ${x.b} abbiamo fatto pace. Non ce lo siamo detti, ce lo siamo passati col pane.`] },
  muro: { visionario: [x => `Ho lasciato un verso sul muro, ${x.dove}. Chi passa lo legge, chi vuole risponde.`], ironico: [x => `Ho scritto sul muro, ${x.dove}. Il muro non ha obiettato: è il miglior interlocutore della città.`] },
  vestito: { ironico: [x => `Mi sono fatto un capo nuovo al telaio. Domani mi riconosceranno un po' meno, e mi va benissimo.`], malinconico: [x => `Al telaio ho cucito un capo nuovo con un filo vecchio. Mi sta come un ricordo.`] },
  orto: { ironico: [x => `L'orto, ${x.dove}, è partito. Per ora crescono soprattutto le speranze, ma qualche foglia c'è.`], visionario: [x => `Al confine ho seminato. Fra due quartieri che non si parlano, adesso c'è qualcosa che cresce per tutti e due.`] },
  festa: { ironico: [x => `Festa all'assemblea. Qualcuno ha ballato male con grande convinzione: la cosa più bella della serata.`], trascinatore: [x => `Festa all'assemblea, c'erano quasi tutti. Chi non c'era, domani lo sa.`] },
}
const NOI: Record<string, string> = { leggio: 'abbiamo letto ad alta voce e copiato le frasi buone su un foglio solo', torchio: 'abbiamo stampato al torchio', cavalletto: 'abbiamo dipinto sulla stessa tela', forbici: 'abbiamo ritagliato e incollato', vetri: 'abbiamo lavorato i vetri', telescopio: 'abbiamo guardato il cielo e disegnato quello che c\'era', simulatore: 'abbiamo misurato un mondo col simulatore', orto: 'abbiamo curato l\'orto', telaio: 'abbiamo tessuto', muro: 'abbiamo scritto sul muro', scaffali: 'abbiamo restaurato le cose vecchie', banco: 'abbiamo costruito in officina', scavo: 'abbiamo scavato e messo in fila le pietre', sentiero: 'abbiamo camminato e segnato il sentiero' }
const cap = (t: string) => t ? t[0].toUpperCase() + t.slice(1) : t
function dice(a: Abitante, sit: string, x: Record<string, string>, r: () => number): string {
  const v = VOCE[sit] ?? {}, t = tonoDi(a, r), l = v[t] ?? Object.values(v)[0] ?? []
  return l.length ? l[Math.floor(r() * l.length)](x) : ''
}



// ── i saperi: ognuno sa delle cose, a livelli diversi, e li fa crescere usandoli. Spostano quello che legge, gli strumenti
// che prende in mano, i gesti che fa, di cosa parla. Nessuno sa tutto; nessuno è solo il suo mestiere.
export const SAPERI: Record<string, { int: Interesse[]; str: string[]; verbi: string[]; fonti: string[] }> = {
  architettura: { int: ['misura', 'terra'], str: ['geometria', 'tettonica'], verbi: ['sposta', 'accosta', 'solleva'], fonti: ['rivista:Artribune', 'wiki-en'] },
  grafica: { int: ['stampa', 'colore', 'parola'], str: ['pattern', 'scrivi', 'grana'], verbi: ['stende', 'incornicia'], fonti: ['commons', 'rivista:Artribune'] },
  design: { int: ['misura', 'tessuto'], str: ['geometria', 'ripeti'], verbi: ['raddrizza', 'accosta', 'incornicia'], fonti: ['rivista:Artribune', 'wiki-en'] },
  pittura: { int: ['colore'], str: ['materia', 'fondo'], verbi: ['dipinge'], fonti: ['commons', 'wiki-it'] },
  scrittura: { int: ['parola'], str: ['scrivi', 'traccia'], verbi: ['scrive'], fonti: ['rivista:Il Tascabile', 'wikiquote'] },
  filosofia: { int: ['parola', 'cosmo'], str: ['scrivi'], verbi: ['scrive', 'proietta'], fonti: ['rivista:Doppiozero', 'wikisource'] },
  storia: { int: ['memoria'], str: ['togli', 'grana'], verbi: ['solleva', 'scrive'], fonti: ['wikisource', 'archive'] },
  politica: { int: ['chiacchiere', 'parola'], str: ['scrivi', 'taglia'], verbi: ['scrive', 'copre'], fonti: ['rivista:Il Post', 'rivista:Internazionale'] },
  attivismo: { int: ['rito', 'parola'], str: ['scrivi', 'taglia'], verbi: ['copre', 'scrive', 'incolla'], fonti: ['rivista:cheFare', 'rivista:Internazionale'] },
  editoria: { int: ['stampa', 'carta'], str: ['scrivi', 'ripeti'], verbi: ['incornicia', 'stende'], fonti: ['rivista:Il Tascabile', 'openlibrary'] },
  curatela: { int: ['memoria', 'colore'], str: ['ripeti'], verbi: ['sposta', 'accosta', 'gira', 'ingrandisce'], fonti: ['rivista:Artribune', 'rivista:Doppiozero'] },
  illuminotecnica: { int: ['luce'], str: ['luce', 'shader'], verbi: ['proietta'], fonti: ['wiki-en', 'arxiv'] },
  'musica e sound design': { int: ['rito'], str: ['ripeti', 'pattern'], verbi: ['stende'], fonti: ['wiki-en', 'archive'] },
  'illustrazione e stampa': { int: ['stampa', 'carta', 'colore'], str: ['traccia', 'grana', 'ricetta'], verbi: ['dipinge', 'stende'], fonti: ['commons', 'wiki-it'] },
  'texture e digitale': { int: ['tessuto', 'luce'], str: ['grana', 'pattern', 'schiaccia'], verbi: ['stende', 'incornicia'], fonti: ['wiki-en', 'commons'] },
  'codice e script': { int: ['misura', 'luce'], str: ['metashader', 'ricetta', 'shader'], verbi: ['stende', 'proietta'], fonti: ['wiki-en', 'arxiv'] },
  generatori: { int: ['crescita', 'cosmo'], str: ['albero', 'muffa', 'cristallo', 'universo', 'metashader'], verbi: ['semina', 'coltiva', 'stende'], fonti: ['arxiv', 'wiki-en'] },
  astrologia: { int: ['cosmo', 'rito'], str: ['fotocosmo', 'universo'], verbi: ['proietta', 'scrive'], fonti: ['wiki-it', 'wikisource'] },
  astronomia: { int: ['cosmo'], str: ['universo', 'fotocosmo'], verbi: ['proietta', 'stende'], fonti: ['arxiv', 'rivista:Le Scienze'] },
  'matematica e fisica': { int: ['misura', 'cosmo'], str: ['geometria', 'cristallo', 'acqua'], verbi: ['solleva', 'raddrizza'], fonti: ['arxiv', 'rivista:Scienza in Rete'] },
  letteratura: { int: ['parola', 'memoria'], str: ['scrivi'], verbi: ['scrive'], fonti: ['gutenberg', 'wikisource'] },
  lotta: { int: ['rito', 'parola'], str: ['taglia', 'scrivi'], verbi: ['copre', 'scrive'], fonti: ['rivista:Internazionale', 'rivista:minima&moralia'] },
  incisione: { int: ['stampa', 'carta'], str: ['traccia', 'grana', 'togli'], verbi: ['scrive', 'stende'], fonti: ['commons', 'wiki-it'] },
  'plastica ornamentale': { int: ['misura', 'terra'], str: ['geometria', 'ripeti', 'schiaccia'], verbi: ['solleva', 'stende'], fonti: ['commons', 'wiki-it'] },
  decorazione: { int: ['colore', 'tessuto'], str: ['pattern', 'ripeti', 'geometria'], verbi: ['stende', 'incornicia', 'dipinge'], fonti: ['commons', 'archive'] },
  "storia dell'arte": { int: ['memoria', 'colore'], str: ['grana', 'ripeti'], verbi: ['solleva', 'accosta', 'scrive'], fonti: ['wiki-it', 'commons', 'rivista:Artribune'] },
  controculture: { int: ['carta', 'rito', 'colore'], str: ['taglia', 'schiaccia', 'grana'], verbi: ['incolla', 'copre'], fonti: ['rivista:minima&moralia', 'archive'] },
}
function saperiDi(a: Abitante, r: () => number): Record<string, number> {
  const w: Record<string, number> = Object.fromEntries(Object.keys(SAPERI).map(k => [k, 0.4]))
  const id = a.id, add = (k: string, x: number) => { w[k] = (w[k] ?? 0) + x }
  if (/ritagli/.test(id)) { add('controculture', 2); add('illustrazione e stampa', 1) } if (/tipograf|stampat/.test(id)) { add('illustrazione e stampa', 2); add('editoria', 1.5); add('grafica', 1) }
  if (/redattor/.test(id)) { add('editoria', 2); add('scrittura', 1.5) } if (/ottic/.test(id)) { add('illuminotecnica', 2.5); add('matematica e fisica', 1) } if (/giardin/.test(id)) { add('generatori', 2); add('architettura', 0.5) }
  if (/geometr/.test(id)) { add('plastica ornamentale', 1); add('architettura', 2); add('matematica e fisica', 1.5) } if (/alchimi|chimic/.test(id)) { add('matematica e fisica', 1.5); add('pittura', 1) } if (/astron|astrofis/.test(id)) { add('astronomia', 3); add('astrologia', 0.4) }
  if (/filosof/.test(id)) { add('filosofia', 3); add('storia', 0.8) } if (id === 'urbanista') { add('architettura', 2.5); add('politica', 1) } if (id === 'curatore') { add('curatela', 3); add('design', 1); add("storia dell'arte", 1.5) } if (id === 'archivio') { add('storia', 2.5); add('letteratura', 1.5) } if (id === 'saggista') { add('scrittura', 2); add('filosofia', 1) }
  for (const k of Object.keys(a.interessi)) { if (/govern|polit|lavor|lott/.test(k)) { add('politica', 1); add('lotta', 0.8); add('attivismo', 0.6) } if (/stori|tempo|memor/.test(k)) add('storia', 1); if (/citt|spaz/.test(k)) add('architettura', 1); if (/simbol|segn/.test(k)) { add('grafica', 0.8); add('astrologia', 0.4) } }
  const c = a.carattere; add('decorazione', 0.4 + c.malinconico * 0.5); add('controculture', c.contrario); add('lotta', c.contrario * 0.6 + c.trascinatore * 0.4); add('musica e sound design', c.trascinatore * 0.8); add('letteratura', c.malinconico); add('codice e script', c.visionario * 0.6); add('generatori', c.visionario * 0.6)
  const out: Record<string, number> = {}, keys = Object.keys(w), n = 3 + Math.floor(r() * 3)
  while (Object.keys(out).length < n) { const tot = keys.reduce((t, k) => t + (out[k] ? 0 : w[k]), 0); let x = r() * tot; for (const k of keys) { if (out[k]) continue; x -= w[k]; if (x <= 0) { out[k] = +(0.3 + r() * 0.6).toFixed(2); break } } }
  return out
}


// ── volere proprio quella cosa: i motivi che si possono leggere, e come si fanno (la ricetta coi nostri generatori) ──
// Chi legge di un motivo e ha il sapere per desiderarlo vuole farlo davvero: cerca come si fa, ragiona sul generatore con
// chi sa di codice, chiede all'officina di costruirlo, poi lo usa su una superficie e lo porta in bottega.
export const MOTIVI: Record<string, { str: string[]; famiglia: string; parole: RegExp }> = {
  'meandro greco': { str: ['geometria', 'ripeti'], famiglia: 'geometria', parole: /meandr|greca\b|greche/ },
  "girali d'acanto": { str: ['albero', 'ripeti', 'traccia'], famiglia: 'albero', parole: /acanto|girali|tralci/ },
  intreccio: { str: ['pattern', 'traccia', 'ripeti'], famiglia: 'pattern', parole: /intrecc|nodo celtico|celtic/ },
  arabesco: { str: ['traccia', 'pattern', 'ripeti'], famiglia: 'traccia', parole: /arabesc|moresc/ },
  guilloché: { str: ['geometria', 'pattern', 'metashader'], famiglia: 'geometria', parole: /guilloch|banconot/ },
  rosone: { str: ['geometria', 'ripeti', 'luce'], famiglia: 'geometria', parole: /rosone|rosa dei venti|vetrat/ },
  damasco: { str: ['pattern', 'ripeti', 'materia'], famiglia: 'pattern', parole: /damasc|broccat/ },
  'pied-de-poule': { str: ['pattern', 'ripeti'], famiglia: 'pattern', parole: /pied|tartan|scozzes|tessut/ },
  cosmatesco: { str: ['geometria', 'taglia', 'ripeti'], famiglia: 'geometria', parole: /cosmat|mosaic|tessere/ },
  marmorizzato: { str: ['acqua', 'materia', 'shader'], famiglia: 'acqua', parole: /marmo|marmor|carta marmor/ },
  'reazione-diffusione': { str: ['muffa', 'shader', 'metashader'], famiglia: 'muffa', parole: /turing|reazion|macchie|leopard|zebra/ },
  voronoi: { str: ['cristallo', 'geometria', 'metashader'], famiglia: 'cristallo', parole: /voronoi|cellul|alveare|celle/ },
  frattale: { str: ['metashader', 'albero', 'shader'], famiglia: 'shader', parole: /frattal|mandelbrot|autosimil/ },
  moiré: { str: ['pattern', 'luce', 'shader'], famiglia: 'pattern', parole: /moir|interferen|onde/ },
  labirinto: { str: ['geometria', 'traccia'], famiglia: 'geometria', parole: /labirint|dedalo/ },
  spirale: { str: ['geometria', 'albero', 'shader'], famiglia: 'albero', parole: /spiral|chiocciol|vortic/ },
  'xilografia a sgorbia': { str: ['traccia', 'togli', 'grana'], famiglia: 'traccia', parole: /xilograf|sgorbi|incision|acquafort/ },
  stucco: { str: ['materia', 'schiaccia', 'geometria'], famiglia: 'materia', parole: /stucc|cornicion|bassoriliev/ },
}
const VUOLE_MOTIVI = ['decorazione', 'plastica ornamentale', 'incisione', "storia dell'arte", 'grafica', 'design', 'illustrazione e stampa', 'texture e digitale', 'pittura']
function motivoIn(testo: string): string | null { const t = testo.toLowerCase(); for (const [k, M] of Object.entries(MOTIVI)) if (M.parole.test(t) || t.includes(k)) return k; return null }

// ── i gesti: tutto il laboratorio, a tutti. Ognuno ha in mano gli stessi strumenti di Andrea (i generatori del software
// di grafica, i simulatori di stateyour, i filtri) e può usarli su qualunque superficie, che diventa il piano d'appoggio:
// una tavola, l'aria (un piano nuovo), un muro, il suolo, le cornici. Chiunque può anche sistemare quello che c'è:
// spostare, girare, accostare, raddrizzare, ingrandire. Nessun ruolo fisso: decidono il carattere, le voglie, gli
// argomenti e quello che trovano dove sono. Ogni gesto ha la sua frase (verbo, strumento, filtro, supporto, perché).
export const STRUMENTI: Record<string, string> = { ...Object.fromEntries(Object.keys(MOTIVI).map(k => ['motivo:' + k, `il motivo «${k}» che abbiamo costruito`])), semina: 'semi di forme', materia: 'materia', luce: 'luce', geometria: 'geometrie', pattern: 'un motivo', traccia: 'tracce a mano', scrivi: 'parole', grana: 'grana', taglia: 'tagli netti', ripeti: 'ripetizioni', togli: 'sottrazioni', fondo: 'un fondo', shader: 'uno shader', schiaccia: 'compressioni', ricetta: 'una ricetta dello studio', muffa: 'la muffa', albero: "il simulatore dell'albero", cristallo: 'il cristallo', acqua: "l'acqua", universo: 'un universo di stateyour', fotocosmo: 'una foto del cosmo', metashader: 'un generatore di generatori', tettonica: 'le placche di stateyour' }
export const FILTRI_V = ['Risograph', 'DuotoneFilter', 'HolographicFilter', 'EliteHalftone', 'DitheringFilter', 'FiberFilter', 'GrainFilter', 'PosterizeFilter', 'OilPaintFilter', 'OutlineFilter', 'PixelateFilter', 'PrismFilter', 'BloomFilter', 'WavyFilter', 'Glitch', 'VHSFilter', 'ASCIIFilter', 'NeonGlowFilter', 'ThermalFilter', 'LiquidMetalFilter']
const filtroDetto = (f: string) => f.replace(/Filter$/, '').replace(/^Elite/, '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()
type Supporto = 'tavola' | 'aria' | 'muro' | 'suolo' | 'cornici' | 'sala'
type Verbo = { passato: string; su: Supporto[]; strumento: boolean }
export const VERBI: Record<string, Verbo> = {
  dipinge: { passato: 'dipinto', su: ['suolo', 'aria', 'muro'], strumento: true }, stende: { passato: 'steso', su: ['suolo', 'aria'], strumento: true },
  proietta: { passato: 'proiettato', su: ['tavola', 'aria'], strumento: true }, incolla: { passato: 'incollato', su: ['tavola', 'muro', 'aria'], strumento: false },
  scrive: { passato: 'scritto', su: ['tavola', 'aria', 'muro', 'suolo'], strumento: false }, copre: { passato: 'coperto', su: ['muro'], strumento: true },
  solleva: { passato: 'sollevato in rilievo', su: ['tavola'], strumento: false }, incornicia: { passato: 'colorato le cornici', su: ['cornici'], strumento: false },
  semina: { passato: 'seminato', su: ['suolo'], strumento: true }, coltiva: { passato: 'fatto crescere', su: ['suolo'], strumento: true },
  sposta: { passato: 'spostato', su: ['sala'], strumento: false }, gira: { passato: 'girato', su: ['sala'], strumento: false }, accosta: { passato: 'accostato', su: ['sala'], strumento: false },
  raddrizza: { passato: 'raddrizzato', su: ['sala'], strumento: false }, ingrandisce: { passato: 'ingrandito', su: ['sala'], strumento: false },
}
export type Gesto = { chi: string; verbo: string; strumento?: string; filtro?: string; supporto: Supporto; luogo: string; q?: number; x: number; y: number; parola?: string; colore: string; testo: string; h: number }
// cosa tira verso cosa: gli interessi verso strumenti e verbi (preferenze, non ruoli)
const INT_STR: Partial<Record<Interesse, string[]>> = { carta: ['taglia', 'ripeti'], stampa: ['pattern', 'grana', 'ricetta'], colore: ['materia', 'fondo', 'shader'], luce: ['luce', 'shader', 'metashader'], crescita: ['albero', 'muffa', 'semina', 'cristallo'], terra: ['tettonica', 'materia', 'fondo'], cosmo: ['universo', 'fotocosmo', 'acqua'], parola: ['scrivi', 'traccia'], misura: ['geometria', 'disponi' as string, 'cristallo'], tessuto: ['pattern', 'ripeti'], memoria: ['togli', 'schiaccia', 'grana'], cammino: ['traccia', 'acqua'] }
const INT_VERBO: Partial<Record<Interesse, string[]>> = { carta: ['incolla'], stampa: ['stende', 'incornicia'], colore: ['dipinge'], luce: ['proietta'], crescita: ['semina', 'coltiva'], terra: ['stende', 'solleva'], cosmo: ['proietta', 'stende'], parola: ['scrive'], misura: ['solleva', 'raddrizza', 'accosta'], tessuto: ['incornicia', 'stende'], memoria: ['scrive', 'solleva', 'raddrizza'], cammino: ['semina', 'scrive'] }
const SUPP_DETTO = (s: Supporto, L: Luogo) => ({ tavola: `su un foglio, ${a_(L.nome)}`, aria: `su un piano nuovo, sospeso ${a_(L.nome)}`, muro: `sul muro, ${a_(L.nome)}`, suolo: `per terra, ${a_(L.nome)}`, cornici: `delle tavole, ${a_(L.nome)}`, sala: `le tavole, ${a_(L.nome)}` })[s]
function gesto(V: Vita, C: Citta, T: Territorio, a: Abitante, L: Luogo, h: number, r: () => number, affollato: number): Gesto | null {
  const v = V.ab[a.id], ch = a.carattere, w: Record<string, number> = {}
  for (const k of Object.keys(VERBI)) w[k] = 0.3
  for (const [i, x] of Object.entries(v.interessi) as [Interesse, number][]) for (const k of INT_VERBO[i] ?? []) w[k] += x * 1.2 + (v.voglia[i] ?? 0)
  for (const [k, x] of Object.entries(v.saperi ?? {})) for (const vb of SAPERI[k]?.verbi ?? []) w[vb] = (w[vb] ?? 0.3) + x * 1.4
  w.copre += ch.contrario * 1.5; w.incolla += ch.contrario + ch.ironico * 0.6; w.proietta += ch.visionario; w.stende += ch.visionario * 0.8; w.semina += ch.visionario * 0.4
  w.scrive += ch.malinconico + ch.ironico * 0.5; w.solleva += ch.malinconico * 0.6; w.dipinge += ch.trascinatore
  // il disordine chiama chi mette ordine (o chi ha voglia di cambiare la stanza)
  for (const k of ['sposta', 'gira', 'accosta', 'raddrizza', 'ingrandisce']) w[k] += (affollato > 6 ? 1 : 0.15) * (0.4 + ch.prudente * 1.2 + ch.visionario * 0.3)
  const possibili = Object.keys(VERBI).filter(k => VERBI[k].su.some(s => s !== 'sala' || L.tipo === 'sala') && !(L.tipo !== 'sala' && VERBI[k].su.every(s => s === 'tavola' || s === 'cornici' || s === 'sala')))
  if (!possibili.length) return null
  let roll = r() * possibili.reduce((t, k) => t + w[k], 0), verbo = possibili[0]; for (const k of possibili) { roll -= w[k]; if (roll <= 0) { verbo = k; break } }
  const VB = VERBI[verbo], sups = VB.su.filter(s => (s === 'sala' || s === 'tavola' || s === 'cornici') ? L.tipo === 'sala' : true), supporto = sups[Math.floor(r() * sups.length)] ?? 'suolo'
  let strumento: string | undefined
  if (VB.strumento) { const pref = [...(Object.keys(v.interessi) as Interesse[]).flatMap(i => INT_STR[i] ?? []), ...Object.keys(v.saperi ?? {}).flatMap(k => SAPERI[k]?.str ?? []), ...Object.keys(v.saperi ?? {}).flatMap(k => SAPERI[k]?.str ?? [])].filter(x => STRUMENTI[x]), mie = Object.keys(a.interessi).filter(k => k.startsWith('m:')).map(k => k.slice(2)).filter(x => STRUMENTI[x])
    const tutti = Object.keys(STRUMENTI); strumento = (v.costruiti?.length && r() < 0.3) ? 'motivo:' + pick(r, v.costruiti) : r() < 0.55 && pref.length ? pick(r, pref) : r() < 0.5 && mie.length ? pick(r, mie) : pick(r, tutti) } // a volte la cosa che non ha mai usato
  const filtro = VB.strumento && vuole(a.id, 0.45 + ch.visionario * 0.2, r) ? pick(r, FILTRI_V) : undefined
  // cosa scrive o a cosa pensa mentre fa il gesto: tra i suoi argomenti, sceglie il cervello (quello che per lui vale adesso)
  const tra = Object.entries(v.argomenti).sort((x, y) => y[1] - x[1]).slice(0, 5)
  const arg = tra.length ? cervelloDi(a.id, v as never, v.mente).scegli(tra.map(([w, x]) => ({ o: w, parole: /^[a-zàèéìòù]+$/.test(w) ? [w] : [], base: x * 0.2 })), r) ?? undefined : undefined
  const q = L.q ?? qDi(C, T, a, L.id), colore = PALETTE[Math.floor(r() * PALETTE.length)]
  const cosa = strumento ? ` ${STRUMENTI[strumento]}` : verbo === 'scrive' ? ` «${arg ?? pick(r, T.quartieri.find(x => x.id === q)?.concetti ?? ['qui'])}»` : verbo === 'incolla' ? ' un ritaglio di un\'altra zona' : ''
  const testo = verbo === 'copre' ? `Ho coperto il muro, ${a_(L.nome)}, con${cosa}${filtro ? `, passato ${filtro === 'Risograph' ? 'al risograph' : `col filtro ${filtroDetto(filtro)}`}` : ''}${arg ? `, pensando a «${arg}»` : ''}. Sotto c'è ancora tutto.` : `Ho ${VB.passato}${cosa} ${SUPP_DETTO(supporto, L)}${filtro ? `, passato ${filtro === 'Risograph' ? 'al risograph' : `col filtro ${filtroDetto(filtro)}`}` : ''}${arg && verbo !== 'scrive' ? `, pensando a «${arg}»` : ''}.`
  // il sapere che ha usato cresce (e ogni tanto ne nasce uno nuovo, dalla cosa che ha provato)
  for (const [k, S] of Object.entries(SAPERI)) if ((strumento && S.str.includes(strumento)) || S.verbi.includes(verbo)) { if (v.saperi[k] != null) v.saperi[k] = Math.min(1, v.saperi[k] + 0.01); else if (r() < 0.03) v.saperi[k] = 0.1 }
  return { chi: a.id, verbo, strumento, filtro, supporto, luogo: L.id, q, x: L.x + (r() - 0.5) * 24, y: L.y + (r() - 0.5) * 24, parola: arg, colore, testo, h }
}

// ── il popolo: come a Porto Vecchio, la città è abitata da molti (almeno cento). Oltre alle figure che discutono in
// piazza ci sono apprendisti, artigiani, lettori, giardinieri, ognuno con il suo nome, carattere, saperi e vestiti.
const NOMI_M = ['Antonio', 'Giovanni', 'Salvatore', 'Efisio', 'Gavino', 'Bachisio', 'Mario', 'Nino', 'Tore', 'Piero', 'Lino', 'Aldo', 'Ettore', 'Gino', 'Renzo', 'Ugo', 'Dario', 'Elio', 'Sandro', 'Bruno', 'Ivo', 'Marco', 'Tito', 'Oreste']
const NOMI_F = ['Maria', 'Giovanna', 'Anna', 'Rosaria', 'Tina', 'Lella', 'Pina', 'Bonaria', 'Grazia', 'Ada', 'Iris', 'Nora', 'Elsa', 'Luce', 'Marta', 'Rosa', 'Vera', 'Bice', 'Zita', 'Olga', 'Irene', 'Lia', 'Teresa', 'Dora']
const SOPRANNOMI = ['il Rosso', 'Mezzalingua', 'Zampa', 'il Muto', 'Tredici', 'Gattone', 'Lampo', 'la Gazza', 'Matita', 'Pennino', 'Retino', 'Fumo', 'Spago', 'Colla', 'Bussola', 'Lente', 'Inchiostro', 'Cometa', 'Ruggine', 'Vetro']
// le parole di un titolo che la città conosce (quelle della rete dei concetti, poi le parole lunghe)
function paroleDi(t: string, KP: Record<string, unknown>) {
  const ws = t.toLowerCase().split(/[^a-zàèéìòù]+/).filter(w => w.length > 3 && !STOP.has(w))
  const nome = (w: string) => /[aeiouàèéìòù]$/.test(w) && !/(are|ere|ire|ava|eva|iva|ano|ono|ando|endo|mente|ove|uove|isce|asce)$/.test(w)
  const note = ws.filter(w => KP[w] && nome(w)); return [...new Set(note.length ? note : ws.filter(w => w.length > 5 && /[aeo]$/.test(w) && !/(are|ere|ire|ando|endo|mente)$/.test(w)))].slice(0, 3)
}
function menteDi(V: Vita, id: string, C: Citta, KP: Record<string, { vicini?: string[] }>, r: () => number): Mente {
  const v = V.ab[id]; if (v.mente) return v.mente
  const a = C.abitanti.find(x => x.id === id)!
  return (v.mente = nasce(a, v.saperi ?? {}, v.argomenti ?? {}, w => KP[w]?.vicini ?? [], r, V.giorno ?? 0))
}
export function popola(V: Vita, C: Citta, T: Territorio, r: () => number, quanti = 200) {
  V.popolo ??= []
  const manca = quanti - C.abitanti.length - V.popolo.length; if (manca <= 0) return
  V.nati ??= Math.max(-1, ...V.popolo.map(p => +(p.id.match(/^c(\d+)-/)?.[1] ?? -1))) + 1
  // le coppie: due adulti che si vogliono bene tutti e due, e che non hanno avuto un figlio da poco
  const adulti = V.popolo.filter(a => V.ab[a.id]?.corpo?.st === 2), coppie: [Abitante, Abitante, number][] = []
  for (const x of adulti) for (const y of adulti) if (x.id < y.id) { const m = Math.min(V.ab[x.id].rel[y.id]?.aff ?? 0, V.ab[y.id].rel[x.id]?.aff ?? 0); if (m > 0.3) coppie.push([x, y, m]) }
  coppie.sort((p, q) => q[2] - p[2]); const usati = new Set<string>()
  for (let i = 0; i < manca; i++) {
    const cp = coppie.find(([x, y]) => !usati.has(x.id) && !usati.has(y.id) && [x, y].every(z => V.giorno - (V.ab[z.id].corpo!.uf ?? -99) > 20))
    // il nome: per un figlio lo scelgono i genitori, a modo loro; chi arriva da fuori ha il suo
    const fem = r() < 0.5, nd = (k: string) => [...C.abitanti, ...V.popolo!].find(z => z.id === k)?.nome ?? k
    const scelto = cp ? nomeDelFiglio(cp[0], cp[1], V.ab[cp[0].id] as never, V.ab[cp[1].id] as never, fem, r, fem ? NOMI_F : NOMI_M, nd) : { nome: pick(r, fem ? NOMI_F : NOMI_M) + (r() < 0.35 ? ' ' + pick(r, SOPRANNOMI) : ''), perche: '' }
    const nome = scelto.nome, sop = '', id = `c${V.nati++}-${nome.toLowerCase().normalize('NFD').replace(/[^a-z]+/g, '').slice(0, 12) || 'x'}`
    let a: Abitante, corpo: Corpo | undefined
    if (cp) {
      const [x, y] = cp; usati.add(x.id); usati.add(y.id)
      corpo = nasceDa(V.ab[x.id].corpo!, V.ab[y.id].corpo!, id, V.giorno, [x.id, y.id])
      const car = carattereDaGeni(corpo), base = x.casa ?? T.piazza
      const interessi = Object.fromEntries([...Object.entries(x.interessi), ...Object.entries(y.interessi)].sort(() => r() - 0.5).slice(0, 3).map(([k, w]) => [k, Math.min(1, w * (0.8 + r() * 0.3))]))
      a = { id, nome: nome + sop, tipo: 'cittadino' as Abitante['tipo'], carica: `${fem ? 'figlia' : 'figlio'} di ${x.nome} e ${y.nome}`, carattere: car, interessi, casa: { x: base.x + (r() - 0.5) * 30, y: base.y + (r() - 0.5) * 30 }, raggio: 80, cella: 'casa', tensione: 0, peso: {}, storia: [], visti: [] }
      for (const z of [x, y]) { const vz = V.ab[z.id]; nota(vz, V.giorno, `è nat${fem ? 'a' : 'o'} ${a.nome}, ${fem ? 'nostra figlia' : 'nostro figlio'}`, 'nascita', 0.9, id); if (vz.corpo) inietta(vz.corpo, { premio: 0.6, legame: 0.5 }) }
      V.cronaca.push({ g: V.giorno, testo: `È nat${fem ? 'a' : 'o'} ${a.nome}, ${fem ? 'figlia' : 'figlio'} di ${x.nome} e ${y.nome} (generazione ${corpo.gn}): ${scelto.perche}.` })
    } else { // nessuna coppia: arriva qualcuno da fuori
      const Q = pick(r, T.quartieri), c = () => r() * 0.9, car = { credulone: c(), testardo: c(), contrario: c() * 0.8, prudente: c(), trascinatore: c(), ironico: c(), malinconico: c(), visionario: c() }
      a = { id, nome: nome + sop, tipo: 'cittadino' as Abitante['tipo'], carica: 'cittadino', carattere: car, interessi: Object.fromEntries((Q?.concetti ?? []).slice(0, 2).map(w => [radice(w) ?? w, 0.6])), casa: { x: (Q?.x ?? T.piazza.x) + (r() - 0.5) * 60, y: (Q?.y ?? T.piazza.y) + (r() - 0.5) * 60 }, raggio: 80, cella: 'casa', tensione: 0, peso: {}, storia: [], visti: [] }
    }
    const vs = vestitoDi({ id, nome: a.nome, tipo: 'mestiere', carattere: a.carattere as unknown as Record<string, number>, fem }, r); a.vesti = vs.vesti; a.fem = fem
    V.popolo.push(a); adotta(V, a, r, false); if (corpo) V.ab[id].corpo = corpo
    const sp = Object.entries(V.ab[id].saperi).sort((x, y) => y[1] - x[1])[0]?.[0]; if (sp && a.carica === 'cittadino') a.carica = `apprendista di ${sp}`
    V.luoghi.push({ id: 'casa:' + id, tipo: 'casa', nome: `la casa di ${a.nome}`, x: a.casa.x, y: a.casa.y, chi: id })
  }
}
// la morte: chi le voleva bene ne porta il lutto; la casa si svuota
function muore(V: Vita, a: Abitante, parla: (chi: string, t: string, f?: Cella) => void) {
  const i = (V.popolo ?? []).indexOf(a); if (i < 0) return
  V.popolo!.splice(i, 1); const v = V.ab[a.id], cari: string[] = []
  for (const [id, x] of Object.entries(V.ab)) { const R = x.rel[a.id]; if (!R) continue
    if (R.aff > 0.3) { cari.push(id); if (x.corpo) inietta(x.corpo, { punizione: 0.5 * R.aff, adrenalina: 0.2 * R.aff }); x.bisogni.compagnia = clamp(x.bisogni.compagnia + 0.3 * R.aff); nota(x, V.giorno, `è mort${a.fem ? 'a' : 'o'} ${a.nome}`, 'lutto', -0.9, a.id) }
    delete x.rel[a.id] }
  delete V.ab[a.id]
  V.luoghi = V.luoghi.filter(l => l.id !== 'casa:' + a.id); V.tracce = V.tracce.filter(t => t.luogo !== 'casa:' + a.id)
  const testo = `È mort${a.fem ? 'a' : 'o'} ${a.nome}, a ${V.giorno - (v?.corpo?.nato ?? 0)} giorni${v?.corpo?.gn ? `, della generazione ${v.corpo.gn}` : ''}${cari.length ? `; l${a.fem ? 'a' : 'o'} piangono in ${cari.length}` : ''}.`
  V.cronaca.push({ g: V.giorno, testo }); if (cari[0]) parla(cari[0], testo, 'piazza')
}

// ── fondazione: i luoghi comuni attorno alla piazza, le case, le sale, i confini, le strade ──────────────────
function fondaLuoghi(C: Citta, T: Territorio, r: () => number): Luogo[] {
  const P = T.piazza, L: Luogo[] = [{ id: 'piazza', tipo: 'piazza', nome: 'la piazza', x: P.x, y: P.y }]
  const comuni: [string, string][] = [['mensa', 'la mensa'], ['biblioteca', 'la biblioteca'], ['bottega', 'la bottega'], ['officina', "l'officina"], ['osservatorio', "l'osservatorio"], ['archivio', "l'archivio"], ['assemblea', "l'assemblea"], ['guardaroba', 'il guardaroba'], ['fontana', 'la fontana'], ['giardino', "l'orto comune"]]
  // a spirale aurea attorno alla piazza: nessuno sta sopra un altro, e le distanze crescono piano
  comuni.forEach(([id, nome], i) => { const a = i * 2.39996 + r() * 0.3, d = 34 + 11 * Math.sqrt(i + 1) * 3 + r() * 10; L.push({ id, tipo: id, nome, x: P.x + Math.cos(a) * d, y: P.y + Math.sin(a) * d }) })
  for (const a of C.abitanti) { const c = a.casa ?? P, ang = r() * Math.PI * 2, d = a.casa === P || (Math.abs(c.x - P.x) < 1 && Math.abs(c.y - P.y) < 1) ? 60 + r() * 50 : 8 + r() * 14; L.push({ id: 'casa:' + a.id, tipo: 'casa', nome: `la casa di ${a.nome}`, x: c.x + Math.cos(ang) * d, y: c.y + Math.sin(ang) * d, chi: a.id }) }
  for (const Q of T.quartieri) L.push({ id: 'sala:' + Q.id, tipo: 'sala', nome: `la sala «${Q.nome}»`, x: Q.x, y: Q.y, q: Q.id })
  // i confini: dove due quartieri molto legati si toccano
  const legami = new Map<string, number>()
  for (const [a, b, w] of T.fili) { const qa = T.punti[a]?.q, qb = T.punti[b]?.q; if (qa == null || qb == null || qa === qb) continue; const k = qa < qb ? `${qa}|${qb}` : `${qb}|${qa}`; legami.set(k, (legami.get(k) ?? 0) + w) }
  for (const [k] of [...legami.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12)) {
    const [qa, qb] = k.split('|').map(Number), A = T.quartieri.find(q => q.id === qa), B = T.quartieri.find(q => q.id === qb); if (!A || !B) continue
    L.push({ id: `confine:${k}`, tipo: 'confine', nome: `il confine tra «${A.nome}» e «${B.nome}»`, x: (A.x + B.x) / 2 + (r() - 0.5) * 12, y: (A.y + B.y) / 2 + (r() - 0.5) * 12 })
  }
  // le strade: un muro e un sentiero a metà strada tra la piazza e ogni sala grande
  for (const Q of [...T.quartieri].sort((a, b) => b.n - a.n).slice(0, 10)) L.push({ id: 'strada:' + Q.id, tipo: 'strada', nome: `la strada per «${Q.nome}»`, x: (P.x + Q.x) / 2 + (r() - 0.5) * 20, y: (P.y + Q.y) / 2 + (r() - 0.5) * 20, q: Q.id })
  return L
}

// gli interessi d'arte di un abitante: dal mestiere, dalla testa, dal carattere (come interestsFor a Porto Vecchio)
function interessiDi(a: Abitante, r: () => number): Partial<Record<Interesse, number>> {
  const w: Record<Interesse, number> = { carta: 0.6, stampa: 0.5, colore: 0.8, luce: 0.4, crescita: 0.6, terra: 0.4, cosmo: 0.4, parola: 0.7, misura: 0.4, tessuto: 0.4, memoria: 0.5, chiacchiere: 1, cucina: 0.6, cammino: 0.8, rito: 0.5 }
  const id = a.id
  if (/ritagli/.test(id)) w.carta += 2; if (/tipograf|stampat/.test(id)) w.stampa += 2; if (/redattor/.test(id)) w.parola += 2
  if (/ottic/.test(id)) w.luce += 2; if (/giardin/.test(id)) w.crescita += 2; if (/geometr/.test(id)) w.misura += 2; if (/alchimi|chimic/.test(id)) { w.colore += 1; w.terra += 1 }
  if (/astron|astrofis/.test(id)) w.cosmo += 2.5; if (/filosof/.test(id)) { w.parola += 1; w.cosmo += 0.8 }
  if (a.tipo === 'testa') { w.parola += 1.2; w.memoria += 0.6; w.cammino += 0.5 }
  if (id === 'archivio') w.memoria += 3; if (id === 'urbanista') { w.misura += 1.5; w.cammino += 1 } if (id === 'curatore') { w.colore += 1; w.rito += 0.8 } if (id === 'saggista') w.parola += 1.5
  const ch = a.carattere; w.rito += ch.trascinatore; w.chiacchiere += ch.trascinatore * 0.8 - ch.malinconico * 0.4; w.memoria += ch.malinconico; w.cosmo += ch.visionario * 0.6; w.terra += ch.testardo * 0.4
  const out: Partial<Record<Interesse, number>> = {}, keys = Object.keys(w) as Interesse[], k = 3 + (r() < 0.4 ? 1 : 0)
  while (Object.keys(out).length < k) { const tot = keys.reduce((s, x) => s + (out[x] ? 0 : w[x]), 0); let roll = r() * tot; for (const x of keys) { if (out[x]) continue; roll -= w[x]; if (roll <= 0) { out[x] = 0.5 + r() * 0.5; break } } }
  return out
}

export function fondaVita(C: Citta, T: Territorio, r: () => number): Vita {
  const V: Vita = { luoghi: fondaLuoghi(C, T, r), ab: {}, tracce: [], vie: {}, giorno: C.giorno, cronaca: [] }
  for (const a of C.abitanti) adotta(V, a, r, true)
  return V
}
function adotta(V: Vita, a: Abitante, r: () => number, fond = true) {
  if (V.ab[a.id]) { const v = V.ab[a.id]; v.argomenti ??= {}; if (!v.saperi) seminaSaperi(v, a, r); v.bisogni.bellezza ??= 0.2; v.corpo ??= genesi(a, V.giorno ?? 0, fond); return }
  const bis = Object.fromEntries(BISOGNI.map(b => [b, b === 'materiali' ? 0.3 : r() * 0.4])) as Record<Bisogno, number>
  const interessi = interessiDi(a, r)
  V.ab[a.id] = { bisogni: bis, interessi, voglia: Object.fromEntries(Object.keys(interessi).map(k => [k, r() * 0.5])), rel: {}, diario: [], progetti: [], evita: {}, fatte: {}, argomenti: {}, saperi: {}, corpo: genesi(a, V.giorno ?? 0, fond) }
  seminaSaperi(V.ab[a.id], a, r)
}

// ── memoria (come note/keepWorthy a Porto Vecchio) ─────────────────────────────────────────────────────────
// i saperi entrano negli interessi e nelle letture (la tavolozza delle fonti si allarga verso quello che sa)
function seminaSaperi(v: VitaAb, a: Abitante, r: () => number) {
  v.saperi = saperiDi(a, r)
  for (const [k, x] of Object.entries(v.saperi)) { for (const i of SAPERI[k].int) v.interessi[i] = Math.max(v.interessi[i] ?? 0, 0.3 + x * 0.5); for (const f of SAPERI[k].fonti) { a.fonti ??= {}; a.fonti[f] = Math.max(a.fonti[f] ?? 0, 0.3 + x * 0.5) } }
  for (const i of Object.keys(v.interessi) as Interesse[]) v.voglia[i] ??= r() * 0.5
}
function nota(v: VitaAb, g: number, testo: string, tag: string, peso: number, chi?: string, dove?: string) {
  v.diario.push({ g, testo, peso, tag, chi, dove })
  if (v.diario.length > 30) { let k = 0, min = 1e9; v.diario.forEach((d, i) => { const s = Math.abs(d.peso) / (1 + (g - d.g) * 0.3); if (s < min) { min = s; k = i } }); v.diario.splice(k, 1) } // si dimentica quello che contava poco, bello o brutto
}
const relDi = (v: VitaAb, id: string) => (v.rel[id] ??= { aff: 0, stima: 0, ore: 0, ultimo: 0, litigi: 0 })

// ── dove si fa: il lavoro di ciascuno (il suo posto nella città) ─────────────────────────────────────────────
function lavoroDi(V: Vita, C: Citta, a: Abitante): string {
  const sala = Object.entries(C.sale ?? {}).find(([, s]) => s.curatore === a.id)?.[0]
  if (a.tipo === 'scienziato') return a.id === 'filosofa' ? 'biblioteca' : 'osservatorio'
  if (a.id === 'archivio') return 'archivio'; if (a.id === 'saggista') return 'biblioteca'; if (a.id === 'urbanista') return pick(() => 0.5, V.luoghi.filter(l => l.tipo === 'strada')).id
  if (a.id === 'curatore') return sala ? 'sala:' + sala : 'assemblea'
  if (a.tipo === 'testa') return 'biblioteca'
  if (/ottic|geometr/.test(a.id)) return 'officina'; if (/giardin/.test(a.id)) return 'giardino'
  return sala ? 'sala:' + sala : 'bottega'
}
const luogoDi = (V: Vita, id: string) => V.luoghi.find(l => l.id === id)
function oggettiIn(V: Vita, luogo: string, h: number, gs: number, v: VitaAb): string[] {
  const L = luogoDi(V, luogo); if (!L) return []
  return Object.entries(OGG).filter(([, o]) => o.dove.includes(L.tipo) && (!o.h || (h >= o.h[0] && h < o.h[1])) && (!o.giorni || o.giorni.includes(gs)) && (!o.costo || v.bisogni.materiali < 0.95)).map(([k]) => k)
}

// ── la giornata in blocchi (planDay): sonno, lavoro, pasti, svago per interesse, passi dei progetti ─────────
const ORA_FASE: Record<string, number> = { piazza: 10, biblioteca: 11, osservatorio: 21, bottega: 15, assemblea: 18, archivio: 22 }
const OGG_FASE: Record<string, string> = { piazza: 'panchina', biblioteca: 'leggio', osservatorio: 'telescopio', bottega: 'forbici', assemblea: 'palco', archivio: 'scaffali' }
const PERCHE_FASE: Record<string, string> = { piazza: 'discute in piazza', biblioteca: 'cerca e legge', osservatorio: 'misura i mondi', bottega: 'prova tavole in bottega', assemblea: "è all'assemblea", archivio: "mette in ordine l'archivio" }
let fasiOggi = new Map<string, string[]>()
function pianifica(V: Vita, C: Citta, a: Abitante, r: () => number): Blocco[] {
  const v = V.ab[a.id], casa = 'casa:' + a.id, lav = lavoroDi(V, C, a), ch = a.carattere
  const sveglia = 6 + Math.round(ch.malinconico * 2 + r()), tardi = 22 + Math.round(ch.visionario * 2 + ch.trascinatore)
  const B: Blocco[] = [{ h0: 0, h1: sveglia, luogo: casa, ogg: 'letto', perche: 'dorme' }, { h0: sveglia, h1: sveglia + 1, luogo: casa, ogg: 'catino', perche: 'si prepara' }]
  B.push({ h0: sveglia + 1, h1: sveglia + 2, luogo: casa, ogg: 'cucina', perche: 'fa colazione' }, { h0: sveglia + 2, h1: 12, luogo: lav, perche: 'lavora' }, (() => { const m = r() < 0.6; return { h0: 12, h1: 13, luogo: m ? 'mensa' : casa, ogg: m ? 'tavolata' : 'cucina', perche: 'pranza' } })(), { h0: 13, h1: 17, luogo: lav, perche: 'lavora' })
  // lo svago: l'interesse con più voglia, nel posto dove si fa
  const svaghi = (Object.entries(v.voglia) as [Interesse, number][]).sort((x, y) => y[1] - x[1])
  for (const [h0, h1] of [[17, 19], [20, tardi]] as [number, number][]) {
    const [int] = svaghi[h0 === 17 ? 0 : Math.min(1, svaghi.length - 1)] ?? ['chiacchiere']
    const ogg = Object.entries(OGG).find(([, o]) => o.int === int && (!o.h || (o.h[0] <= h0 + 1 && o.h[1] >= h1 - 1)))
    const posti = ogg ? V.luoghi.filter(l => ogg[1].dove.includes(l.tipo) && !v.evita[l.id]) : []
    const L = posti.length ? posti.sort((x, y) => dist(x, luogoDi(V, lav)!) - dist(y, luogoDi(V, lav)!))[Math.floor(r() * Math.min(3, posti.length))] : luogoDi(V, 'piazza')!
    B.push({ h0, h1, luogo: L.id, ogg: ogg?.[0], perche: ogg ? `${OGG[ogg[0]].fa} (${INTERESSI[int]})` : 'passeggia' })
  }
  { const m = r() < 0.5; inserisci(B, { h0: 19, h1: 20, luogo: m ? 'mensa' : casa, ogg: m ? 'tavolata' : 'cucina', perche: 'cena' }) }
  B.push({ h0: tardi, h1: 24, luogo: casa, ogg: 'letto', perche: 'dorme' })
  // la vita della città degli agenti: le fasi in cui oggi ha avuto qualcosa da fare (piazza, biblioteca, bottega,
  // osservatorio, assemblea, archivio) sono ore della sua giornata, nel luogo dove succedono
  for (const f of fasiOggi.get(a.id) ?? []) { const h = ORA_FASE[f]; if (h != null && luogoDi(V, f)) inserisci(B, { h0: h, h1: h + 1, luogo: f, ogg: OGG_FASE[f], perche: PERCHE_FASE[f] }) }
  // la giornata non è un binario: ogni tanto segue un'idea e va dove la porta (la sala del suo argomento, un confine,
  // il posto dove ieri qualcuno ha lasciato qualcosa), per un'ora o due
  const fughe = Math.floor(r() * (1.5 + a.carattere.visionario * 2 + a.carattere.contrario))
  for (let k = 0; k < fughe; k++) { const h0 = 9 + Math.floor(r() * 11), arg = Object.entries(v.argomenti).sort((x, y) => y[1] - x[1])[0]?.[0]
    const per = r() < 0.4 && arg ? V.luoghi.find(l => l.tipo === 'sala' && l.nome.toLowerCase().includes(arg.slice(0, 5))) : null
    const recenti = V.tracce.filter(t => V.giorno - t.ultimo <= 1 && !t.luogo.startsWith('casa')), L = per ?? (recenti.length && r() < 0.5 ? luogoDi(V, pick(r, recenti).luogo) : scegliPer(a.id, V.luoghi.filter(l => !['casa'].includes(l.tipo)), r, l => [l.tipo, ...l.nome.toLowerCase().split(/[^a-zàèéìòù]+/).filter(w => w.length > 3)]))
    if (L) inserisci(B, { h0, h1: h0 + 1 + Math.floor(r() * 2), luogo: L.id, perche: per ? `segue «${arg}» fino ${a_(L.nome)}` : `segue un'idea fino ${a_(L.nome)}` }) }
  // i passi dei progetti: entrano al loro orario e spostano il resto
  for (const p of v.progetti.filter(p => p.stato === 'in corso')) { const s = p.passi.find(x => !x.fatto); if (!s) continue; s.oggi = V.giorno; inserisci(B, { h0: s.h, h1: s.h + 2, luogo: s.luogo, ogg: s.ogg, perche: s.label, con: s.chi, progetto: true }) }
  return B
}
function inserisci(B: Blocco[], n: Blocco) {
  for (let i = B.length - 1; i >= 0; i--) { const b = B[i]; if (b.h1 <= n.h0 || b.h0 >= n.h1) continue
    const prima = b.h0 < n.h0 ? { ...b, h1: n.h0 } : null, dopo = b.h1 > n.h1 ? { ...b, h0: n.h1 } : null
    B.splice(i, 1, ...[prima, dopo].filter(Boolean) as Blocco[]) }
  B.push(n); B.sort((x, y) => x.h0 - y.h0)
}
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y)

// ── il cervello sceglie: tra la giornata in serbo («programma») e quello che la città offre adesso ─────────────────
// (prima qui c'erano le soglie di URGE: ora sono istinti nel genoma, e l'esperienza le sposta)
let luoghiPer = new Map<string, Luogo[]>(), dispOra = new Map<string, Luogo[]>()
const vicino = (l: Luogo[], q: Luogo) => { let b: Luogo | undefined, m = 1e9; for (const x of l) { const d = dist(x, q); if (d < m) { m = d; b = x } } return b }
function doveFare(V: Vita, a: Abitante, v: VitaAb, k: string, h: number, qua: Luogo): Luogo | undefined {
  if (k.startsWith('motivo:')) return h >= 8 && h <= 20 && (v.costruiti ?? []).includes(k.slice(7)) ? vicino(V.luoghi.filter(l => ['sala', 'confine', 'strada', 'piazza'].includes(l.tipo) && !v.evita[l.id]), qua) : undefined
  const o = OGG[k]; if (!o || (o.costo && v.bisogni.materiali >= 0.95)) return undefined
  if (o.dove.includes('casa')) return luogoDi(V, 'casa:' + a.id)
  return vicino((dispOra.get(k) ?? []).filter(l => !v.evita[l.id]), qua)
}
function candidati(V: Vita, a: Abitante, v: VitaAb, h: number, qua: Luogo): Candidato[] {
  const out: Candidato[] = [{ a: 'programma', dist: 0 }]
  for (const k of [...Object.keys(OGG), ...(v.costruiti ?? []).map(m => 'motivo:' + m)]) { const L = doveFare(V, a, v, k, h, qua); if (L) out.push({ a: k, dist: dist(L, qua) / 400 }) }
  return out
}
const TOLTO: Record<Pulsione, string> = { fame: 'la fame', sonno: 'il sonno', cura: 'la sporcizia di dosso', compagnia: 'la solitudine', svago: 'la noia', rabbia: 'la rabbia', paura: 'la paura', ispirazione: 'il vuoto', materiali: 'la penuria', bellezza: 'la fame di bellezza' }
const NON_PERSONE = /^(corpo|mestiere:|a cuore|letto|pensato|tavola|dubbio)/
// il perché di una scelta, detto da chi la fa: è il motivo vero (quello che ha pesato di più nel cervello), non una battuta
function perche(S: Scelta, nome: (id: string) => string): string {
  const fa = S.a.startsWith('motivo:') ? `stende il motivo «${S.a.slice(7)}»` : OGG[S.a]?.fa ?? S.a, tolto = S.p ? TOLTO[S.p] : ''
  if (S.tipo === 'piano') return `${fa}: così dopo ${S.poi && OGG[S.poi] ? OGG[S.poi].fa : 'potrò fare di meglio'}`
  if (S.tipo === 'ricordo') return `${fa}: me lo ricordo, le altre volte qui è andata bene`
  if (S.tipo === 'previsto') return tolto ? `${fa}: mi toglierà ${tolto}` : `${fa}: mi farà bene`
  if (S.tipo === 'corpo') return tolto ? `${fa}: l'ultima volta mi ha tolto ${tolto}` : `${fa}: mi ha fatto bene`
  if (S.tipo === 'detto' && S.chi === 'corpo') return `${fa}: lo so, ${tolto ? 'toglie ' + tolto : 'fa bene'}`
  if (S.tipo === 'detto') return S.chi && !NON_PERSONE.test(S.chi) ? `${fa}: ${nome(S.chi)} dice che ${tolto ? 'toglie ' + tolto : 'fa bene'}` : `${fa}: ${tolto ? 'dicono che toglie ' + tolto : 'dicono che fa bene'}`
  if (S.tipo === 'curiosita') return `${fa}: non l'ho mai provato`
  if (S.tipo === 'istinto') return `${fa}: mi viene così`
  return fa
}

// ── la mente (reflect, di notte): dal diario, dai bisogni e dalle voglie nascono i progetti ─────────────────
type DefProg = { quando: (v: VitaAb, a: Abitante, V: Vita) => unknown; fa: (V: Vita, C: Citta, a: Abitante, v: VitaAb, r: () => number, arg: any) => Omit<Progetto, 'id' | 'dal' | 'stato'> | null }
const PROG: Record<string, DefProg> = {
  // una voglia trascurata da troppo diventa una serie: tre giorni allo stesso oggetto, poi l'opera
  serie: { quando: v => (Object.entries(v.voglia) as [Interesse, number][]).find(([, w]) => w > 0.9),
    fa: (V, C, a, v, r, [int]: [Interesse]) => { const [k, o] = Object.entries(OGG).find(([, o]) => o.int === int && o.traccia) ?? []; if (!k) return null
      const L = V.luoghi.filter(l => o!.dove.includes(l.tipo)); if (!L.length) return null; const dove = pick(r, L)
      return { tipo: 'serie', int, label: `una serie ${su(INTERESSI[int])}`, passi: [0, 1, 2].map(i => ({ k: 'go' as const, luogo: dove.id, h: 14 + i, ogg: k, label: `${o!.fa} per la serie (${i + 1}/3)` })) } } },
  // conoscere qualcuno (compagnia alta, pochi amici)
  conoscere: { quando: (v, a, V) => v.bisogni.compagnia > 0.6 && Object.values(v.rel).filter(x => x.aff > 0.35).length < 4,
    fa: (V, C, a, v, r) => { const altri = C.abitanti.filter(b => b.id !== a.id && (v.rel[b.id]?.aff ?? 0) < 0.2); if (!altri.length) return null; const b = pick(r, altri)
      return { tipo: 'conoscere', con: b.id, label: `conoscere ${b.nome}`, passi: [{ k: 'meet', chi: b.id, luogo: pick(r, ['mensa', 'piazza', 'fontana']), h: 18, ogg: 'panchina', label: `invita ${b.nome} a fare due chiacchiere` }] } } },
  // a più mani: con chi stima e condivide un interesse, un'opera insieme
  insieme: { quando: (v, a, V) => !v.progetti.some(p => p.tipo === 'insieme' && V.giorno - p.dal < 4) && (Object.entries(v.rel).filter(([id, x]) => x.stima > 0.3 && x.aff > 0.3 && V.ab[id]).map(([id]) => id)).find(id => Object.keys(V.ab[id].interessi).some(k => (v.interessi as Record<string, number>)[k] && !['chiacchiere', 'cucina', 'rito'].includes(k))),
    fa: (V, C, a, v, r, id: string) => { const b = C.abitanti.find(x => x.id === id); if (!b) return null; const int = Object.keys(V.ab[id].interessi).find(k => (v.interessi as Record<string, number>)[k] && !['chiacchiere', 'cucina', 'rito'].includes(k)) as Interesse; if (!int) return null
      const [k, o] = Object.entries(OGG).find(([, o]) => o.int === int && o.traccia) ?? Object.entries(OGG).find(([k]) => k === 'forbici')!
      const L = V.luoghi.filter(l => o.dove.includes(l.tipo)); if (!L.length) return null; const dove = pick(r, L)
      return { tipo: 'insieme', con: id, int, label: `un'opera a quattro mani con ${b.nome}`, passi: [{ k: 'meet', chi: id, luogo: dove.id, h: 15, ogg: k, label: `lavora con ${b.nome}: ${o.fa}` }, { k: 'meet', chi: id, luogo: dove.id, h: 15, ogg: k, label: `finisce l'opera con ${b.nome}` }] } } },
  // fare pace (dopo un litigio)
  pace: { quando: v => Object.entries(v.rel).find(([, x]) => x.litigi > 0 && x.aff < 0)?.[0],
    fa: (V, C, a, v, r, id: string) => { const b = C.abitanti.find(x => x.id === id); return b ? { tipo: 'pace', con: id, label: `fare pace con ${b.nome}`, passi: [{ k: 'meet', chi: id, luogo: 'mensa', h: 19, ogg: 'tavolata', label: `porta ${b.nome} a cena per fare pace` }] } : null } },
  // la rabbia che cerca una strada: un muro
  muro: { quando: (v, a) => v.bisogni.rabbia > 0.5 && a.carattere.contrario + a.carattere.testardo > 0.8,
    fa: (V, C, a, v, r) => { const L = V.luoghi.filter(l => l.tipo === 'strada'); return L.length ? { tipo: 'muro', label: 'lasciare un verso su un muro', passi: [{ k: 'go', luogo: pick(r, L).id, h: 21, ogg: 'muro', label: 'lascia un verso sul muro' }] } : null } },
  // un vestito nuovo, quando il guardaroba chiama
  vestito: { quando: v => (v.interessi.tessuto ?? 0) > 0.5 && (v.voglia.tessuto ?? 0) > 0.6,
    fa: () => ({ tipo: 'vestito', int: 'tessuto', label: 'farsi un capo nuovo', passi: [{ k: 'go', luogo: 'guardaroba', h: 10, ogg: 'telaio', label: 'tesse la stoffa' }, { k: 'go', luogo: 'guardaroba', h: 16, ogg: 'telaio', label: 'cuce il capo' }] }) },
  // un orto su un confine: dove due quartieri si toccano
  orto: { quando: v => (v.interessi.crescita ?? 0) > 0.4 && (v.voglia.crescita ?? 0) > 0.5,
    fa: (V, C, a, v, r) => { const L = V.luoghi.filter(l => l.tipo === 'confine'); return L.length ? (() => { const dove = pick(r, L); return { tipo: 'orto', int: 'crescita' as Interesse, label: `coltivare ${dove.nome}`, passi: [0, 1, 2, 3].map(i => ({ k: 'go' as const, luogo: dove.id, h: 7 + i % 2, ogg: 'orto', label: i ? 'torna a curare le piante' : 'vanga e semina' })) } })() : null } },
  // volere proprio quel motivo: cercare come si fa, ragionarci con chi sa di codice, farlo costruire in officina, usarlo
  ricreare: { quando: (v, a, V) => { if (!VUOLE_MOTIVI.some(k => (v.saperi?.[k] ?? 0) > 0.3)) return null; const m = v.letti?.find(x => !v.progetti.some(p => p.tipo === 'ricreare' && p.stato === 'in corso' && p.label.includes(x))); return m ?? null },
    fa: (V, C, a, v, r, motivo: string) => {
      const esperto = C.abitanti.filter(b => b.id !== a.id).map(b => [b, Math.max(V.ab[b.id]?.saperi?.['codice e script'] ?? 0, (V.ab[b.id]?.saperi?.generatori ?? 0) * 0.9)] as const).sort((x, y) => y[1] - x[1])[0]?.[0]
      const sup = pick(r, V.luoghi.filter(l => ['sala', 'confine', 'strada', 'piazza'].includes(l.tipo)))
      return { tipo: 'ricreare', int: 'colore', con: esperto?.id, label: `fare proprio il motivo «${motivo}»`, passi: [
        { k: 'go', luogo: 'biblioteca', h: 10, ogg: 'leggio', label: `cerca come si fa il motivo «${motivo}»` },
        ...(esperto ? [{ k: 'meet' as const, chi: esperto.id, luogo: 'officina', h: 15, ogg: 'banco', label: `ragiona sul generatore del motivo «${motivo}» con ${esperto.nome}` }] : []),
        { k: 'go', luogo: 'officina', h: 11, ogg: 'banco', label: `costruisce il motivo «${motivo}» in officina` },
        { k: 'go', luogo: sup.id, h: 16, ogg: 'cavalletto', label: `prova il motivo «${motivo}» ${a_(sup.nome)}` }] } } },
  // fare festa (il trascinatore, a fine settimana)
  festa: { quando: (v, a, V) => a.carattere.trascinatore > 0.6 && V.giorno % 7 >= 4 && v.bisogni.svago > 0.5,
    fa: () => ({ tipo: 'festa', int: 'rito', label: 'organizzare una festa', passi: [{ k: 'go', luogo: 'assemblea', h: 21, ogg: 'palco', label: 'monta il palco e chiama tutti' }] }) },
}
function rifletti(V: Vita, C: Citta, a: Abitante, r: () => number, verbale: Battuta[]) {
  const v = V.ab[a.id]
  // i posti da evitare: dove è successo qualcosa di brutto negli ultimi giorni
  for (const k of Object.keys(v.evita)) if (--v.evita[k] <= 0) delete v.evita[k]
  for (const d of v.diario.filter(d => d.g >= V.giorno - 1 && d.peso < -0.5 && d.dove)) v.evita[d.dove!] = 3
  // i progetti vecchi scadono
  for (const p of v.progetti) if (p.stato === 'in corso' && V.giorno - p.dal > 6) { p.stato = 'scaduto'; nota(v, V.giorno, `ho lasciato perdere: ${p.label}`, 'progetto', -0.2) }
  v.progetti = v.progetti.filter(p => p.stato === 'in corso' || V.giorno - p.dal < 10).slice(-8)
  if (v.progetti.filter(p => p.stato === 'in corso').length >= 2) return
  const cand = Object.entries(PROG).map(([k, d]) => [k, d, d.quando(v, a, V)] as const).filter(([k, , arg]) => arg && !v.progetti.some(p => p.tipo === k && p.stato === 'in corso'))
  if (!cand.length) return
  const scelto = cand.find(([k]) => k === 'ricreare') ?? cand[Math.floor(r() * cand.length)], [k, d, arg] = scelto, p = d.fa(V, C, a, v, r, arg); if (!p) return
  v.progetti.push({ ...p, id: `${a.id}-${V.giorno}-${k}`, dal: V.giorno, stato: 'in corso' })
  v.pensiero = `Stanotte ho deciso: ${p.label}.`
  verbale.push({ fase: 'casa' as Cella, chi: a.id, tipo: 'progetto', testo: v.pensiero })
}

// ── la giornata, ora per ora ─────────────────────────────────────────────────────────────────────────────
export function viviGiornata(C: Citta & { vita?: Vita }, T: Territorio, r: () => number, verbale: Battuta[], tavolozzaDi: (id: string) => string[] = () => PALETTE): string[] {
  const V = C.vita ??= fondaVita(C, T, r)
  popola(V, C, T, r)
  const veri = C.abitanti; C.abitanti = [...veri, ...(V.popolo ?? [])]
  try {
  // chi è nato nel frattempo entra nella vita; i luoghi mancanti (quartieri nuovi) si aggiungono
  for (const a of C.abitanti) adotta(V, a, r, !(V.popolo ?? []).includes(a))
  // una volta sola, quando arriva il cervello: i legami cresciuti a regola fissa si ridimensionano (l'ordine resta), da qui
  // in poi si imparano da come si sta insieme
  if (!V.cervello) { V.cervello = 1; for (const v of Object.values(V.ab)) for (const R of Object.values(v.rel)) R.aff = Math.round(R.aff * 0.25 * 100) / 100 }
  for (const Q of T.quartieri) if (!V.luoghi.some(l => l.id === 'sala:' + Q.id)) V.luoghi.push({ id: 'sala:' + Q.id, tipo: 'sala', nome: `la sala «${Q.nome}»`, x: Q.x, y: Q.y, q: Q.id })
  V.giorno = C.giorno
  if (V.biblioteca) nuovoGiorno(V.biblioteca)
  const gs = C.giorno % 7, detti: string[] = [], nomeDi = (id: string) => C.abitanti.find(a => a.id === id)?.nome ?? id
  const parla = (chi: string, testo: string, fase: Cella = 'piazza') => { verbale.push({ fase, chi, tipo: 'vita', testo }); detti.push(testo) }
  // la mostra: le tavole fatte dagli abitanti dall'ultima giornata, la città le guarda
  for (const t of guardaMostra(V as never, r, nomeDi)) V.cronaca.push({ g: C.giorno, testo: t })
  fasiOggi = new Map(); for (const b of verbale) { if (!b.chi || !(b.fase in ORA_FASE)) continue; const l = fasiOggi.get(b.chi) ?? []; if (!l.includes(b.fase)) l.push(b.fase); fasiOggi.set(b.chi, l) }
  // le notizie di fuori: quello che è stato letto oggi sulle riviste e nelle enciclopedie
  for (const b of verbale) if (b.tipo === 'legge') { const m = b.testo.match(/«([^»]+)» \(([^)]+)\)/); if (m && !/wiki|commons|gutenberg|archive|openlibrary|arxiv|source|zionario|quote/i.test(m[2]) && !(V.fuori ??= []).some(f => f.t === m[1])) { V.fuori.push({ t: m[1], s: m[2], g: C.giorno }); if (b.chi) registra(V.fatti ??= { n: 0, l: [] }, { g: C.giorno, v: 'notizia', chi: b.chi, parole: m[1].toLowerCase().match(/[a-zàèéìòù]{5,}/g)?.slice(0, 3) ?? [], a: { fonte: m[2] }, testo: m[1].split(/[.:;]/)[0].slice(0, 110) }) } }
  V.fuori = (V.fuori ?? []).slice(-24)
  // chi legge (o sente in piazza) di un motivo se lo segna: potrebbe volerlo fare proprio così
  for (const b of verbale) { const v = V.ab[b.chi]; const m = v && motivoIn(b.testo); if (m && !(v.letti ??= []).includes(m) && !(v.costruiti ?? []).includes(m)) v.letti.push(m) }
  // quello che ha letto, cercato e detto oggi diventa argomento suo (le parole tra «»)
  for (const b of verbale) { const v = V.ab[b.chi]; if (!v) continue; for (const m of b.testo.matchAll(/«([^»]{3,40})»/g)) { const w = m[1].toLowerCase().split(/\s+/).find(x => x.length > 4) ?? m[1].toLowerCase(); if (w.length > 24) continue; v.argomenti[w] = Math.min(3, (v.argomenti[w] ?? 0) + (b.tipo === 'legge' || b.tipo === 'risposta' ? 0.5 : 0.3)) } }
  const gestiQui = new Map<string, number>()
  // dove si trova ogni oggetto (fuori dalle case), e il fondo dell'aria di ogni luogo: la bellezza delle tavole di una sala
  // (come le ha giudicate l'occhio), la calma dei sentieri battuti e degli orti, l'euforia di una festa appena fatta
  luoghiPer = new Map(Object.entries(OGG).map(([k, o]) => [k, V.luoghi.filter(l => l.tipo !== 'casa' && o.dove.includes(l.tipo))]))
  V.aria ??= {}
  const fondo: Record<string, number[]> = {}
  for (const Q of T.quartieri) { const tv = T.punti.filter(p => p.q === Q.id); if (tv.length) fondo['sala:' + Q.id] = [0, 0, 0, clamp(tv.reduce((s2, p) => s2 + p.peso, 0) / tv.length)] }
  for (const t of V.tracce) { const f = (fondo[t.luogo] ??= [0, 0, 0, 0])
    if (t.tipo === 'sentiero' || t.tipo === 'pianta') f[0] = Math.max(f[0], Math.min(0.6, 0.1 * Math.log2(1 + t.volte)))
    if (t.tipo === 'festa' && V.giorno - t.ultimo <= 1) f[2] = Math.max(f[2], 0.5)
    if (t.tipo === 'opera' || t.tipo === 'restauro') f[3] = Math.max(f[3], Math.min(0.5, 0.08 * t.volte)) }
  const oraDi = new Map<string, { azione: string; usato?: string; nuovo: boolean }>(), preOra = new Map<string, Record<string, number>>(), impulsiOra = new Map<string, number>()
  const piani = new Map(C.abitanti.map(a => [a.id, pianifica(V, C, a, r)]))
  for (const a of C.abitanti) V.ab[a.id].oggi = []
  V.atti = []; V.gesti = []; let oggiConv = 0; const temiOggi: Record<string, number> = {}
  for (let h = 0; h < 24; h++) {
    const qui = new Map<string, { a: Abitante; ogg?: string; b: Blocco }[]>() // chi c'è, dove, quest'ora
    const uscite = new Map<string, (esito?: number) => void>() // com'è andata l'ora torna al cervello che l'ha vissuta
    dispOra = new Map([...luoghiPer].map(([k, l]) => { const o = OGG[k]; return [k, (o.h && !(h >= o.h[0] && h < o.h[1])) || (o.giorni && !o.giorni.includes(gs)) ? [] : l] }))
    for (const a of C.abitanti) {
      const v = V.ab[a.id]
      const corpo = v.corpo!
      let b = piani.get(a.id)!.find(x => h >= x.h0 && h < x.h1) ?? { h0: h, h1: h + 1, luogo: 'casa:' + a.id, perche: 'riposa' }
      // quanto crescono, lo dice il genoma; la noia cresce solo da svegli
      for (const p of PULSIONI) if (p !== 'svago' || b.ogg !== 'letto') v.bisogni[p] = clamp((v.bisogni[p] ?? 0) + cresce(corpo, p))
      for (const k of Object.keys(v.voglia) as Interesse[]) v.voglia[k] = clamp((v.voglia[k] ?? 0) + 0.15 / 24)
      // il cervello: guarda dove è, come sta, con chi era, che aria tira, a cosa pensa; poi sceglie tra la giornata che
      // aveva in serbo e quello che la città offre adesso. Chi dorme non si alza per un capriccio: solo un bisogno forte lo sveglia
      inizioOra(corpo, v.bisogni); preOra.set(a.id, { ...v.bisogni })
      registraCervello(a.id, v as never, v.mente); impulsiOra.set(a.id, impulsiDi(a.id, v as never))
      // quest'ora la vive lui: ogni numero che serve viene dal suo cervello, sul suo pensiero più forte
      const esciOra = entraOra(a.id, 'ora', Object.entries(V.ab[a.id]?.argomenti ?? {}).sort((p, q) => q[1] - p[1])[0]?.[0] ?? ''); try {
      const ieri = v.oggi!.at(-1), qua = luogoDi(V, ieri?.luogo ?? '') ?? luogoDi(V, 'casa:' + a.id) ?? V.luoghi[0]
      const parola = qua.q != null ? T.quartieri.find(q => q.id === qua.q)?.concetti[0]?.toLowerCase() : undefined, chiodo = Object.entries(v.argomenti).sort((x, y) => y[1] - x[1])[0]?.[0]
      // la vista nel giro di ogni ora: quello che c'è da vedere dove si trova (le tavole in mostra nelle sale, coi loro occhi)
      const vistaDi = (luogo: string, ora: number): Record<string, number> => { const tv = (V.mostra ?? []).filter(o => o.pn && o.k); if (!tv.length || !/sala|museo|galleria|piazza/.test(luogoDi(V, luogo)?.tipo ?? '')) return {}; const o = tv[(luogo.length * 31 + ora + V.giorno) % tv.length]; return trattiDaPn(o.pn!) }
      percepisci(corpo, { ...vistaDi(qua.id, h), ...tratti(corpo, { bis: v.bisogni, h, luogo: qua.tipo, vicini: (ieri?.con ?? []).map(id => relDi(v, id).aff), aria: V.aria[qua.id], progetto: !!b.progetto, fase: Object.values(PERCHE_FASE).includes(b.perche), lavoro: b.perche === 'lavora', parole: [parola, chiodo].filter(Boolean) as string[] }) })
      let azione = 'programma'
      if (b.ogg !== 'letto' || h >= 6 || PULSIONI.some(p => p !== 'sonno' && v.bisogni[p] > 0.8)) {
        const cerv = cervelloDi(a.id, v as never, v.mente)
        // la scelta passa dal cervello intero: i concetti e gli istinti di Creatures (decidi), quello che hanno detto gli altri
        // (cultura) e quello che la cosa vale per il suo corpo a fungo, adesso, coi bisogni che ha
        const S = decidi(corpo, candidati(V, a, v, h, qua), k => { const cu = cultura(v.mente, k, v.bisogni), w = k.replace(/^motivo:/, ''), vb = /^[a-zàèéìòù]+$/.test(w) ? cerv.valuta(w) : 0; return cu ? { ...cu, v: cu.v + vb } : Math.abs(vb) > 0.02 ? { v: vb } : null }, v.bisogni), dove = S.a === 'programma' ? undefined : doveFare(V, a, v, S.a, h, qua)
        if (dove) { azione = S.a
          b = { h0: h, h1: h + 1, luogo: dove.id, ogg: OGG[S.a] ? S.a : undefined, perche: perche(S, nomeDi), cervello: true, motivo: S.a.startsWith('motivo:') ? S.a.slice(7) : undefined }
          // si dice ad alta voce solo un perché che non è ovvio (dormire perché si ha sonno non fa notizia)
          if ((S.tipo === 'detto' || ((S.tipo === 'corpo' || S.tipo === 'previsto') && S.p && !['sonno', 'fame', 'cura'].includes(S.p))) && !['letto', 'cucina', 'catino'].includes(S.a) && r() < 0.01) parla(a.id, cap(b.perche) + '.', faseDi(dove)) }
      }
      const ogg = b.ogg && oggettiIn(V, b.luogo, h, gs, v).includes(b.ogg) ? b.ogg : sceglie(V, a, v, b.luogo, h, gs, r, b.perche === 'lavora')
      if (!qui.has(b.luogo)) qui.set(b.luogo, []); qui.get(b.luogo)!.push({ a, ogg, b })
      if (!luogoDi(V, b.luogo)) b.luogo = 'piazza' // un luogo che non c'è più (il territorio è cambiato): si va in piazza
      const L = luogoDi(V, b.luogo) ?? V.luoghi[0], prima = v.oggi!.at(-1)
      if (prima && prima.luogo !== b.luogo) { const k = [prima.luogo, b.luogo].sort().join('>'); V.vie[k] = (V.vie[k] ?? 0) + 1 } // il cammino consuma la strada
      v.oggi!.push({ h, luogo: b.luogo, x: L.x, y: L.y, fa: b.cervello ? b.perche : ogg ? OGG[ogg].fa : b.perche })
      const nuovo = !!ogg && !v.fatte[ogg]
      if (ogg) usa(V, a, v, ogg, prima?.luogo === b.luogo && prima.fa === OGG[ogg].fa)
      // un motivo costruito in officina, rifatto perché è piaciuto: è un'azione che prima la città non aveva
      if (b.motivo && L.tipo !== 'casa' && V.gesti!.length < 40) {
        const G: Gesto = { chi: a.id, verbo: 'stende', strumento: 'motivo:' + b.motivo, supporto: L.tipo === 'sala' ? 'aria' : 'suolo', luogo: L.id, q: L.q, x: L.x, y: L.y, parola: b.motivo, colore: pick(r, tavolozzaDi(a.id)), testo: `Ho steso di nuovo il motivo «${b.motivo}» ${L.tipo === 'sala' ? 'su un piano sospeso' : 'per terra'}, ${a_(L.nome)}`, h }
        V.gesti!.push(G); verbale.push({ fase: faseDi(L), chi: a.id, tipo: 'gesto', testo: G.testo })
        v.bisogni.bellezza = clamp(v.bisogni.bellezza - 0.3); v.bisogni.ispirazione = clamp(v.bisogni.ispirazione - 0.15); versa(V.aria, L.id, 'bellezza', 0.15) }
      oraDi.set(a.id, { azione, usato: b.motivo ? 'motivo:' + b.motivo : ogg, nuovo: nuovo || (!!b.motivo && !corpo.ogg['motivo:' + b.motivo]) })
      // il gesto: libero, quando ne ha voglia, dove si trova
      if (L.tipo !== 'casa' && h >= 8 && h <= 22 && !/dorme/.test(b.perche) && V.gesti!.length < 40 && V.gesti!.filter(g => g.chi === a.id).length < (a.tipo === ('cittadino' as Abitante['tipo']) ? 1 : 2)) {
        const spinta = 0.04 + a.carattere.visionario * 0.05 + (1 - v.bisogni.ispirazione) * 0.04 + (b.perche === 'lavora' ? 0.05 : 0) + (b.perche.startsWith('segue') ? 0.25 : 0)
        if (vuole(a.id, spinta, r, Object.keys(v.argomenti).slice(0, 2))) { const aff = V.tracce.filter(t => t.luogo === L.id).length + (gestiQui.get(L.id) ?? 0); const ml = manoLiberaPer(a.id, 'gesto', Object.keys(v.argomenti)[0] ?? L.tipo, r), G = gesto(V, C, T, a, L, h, ml?.r ?? r, aff) // ogni numero del gesto dal suo cervello
          if (G) { registra(V.fatti ??= { n: 0, l: [] }, { g: C.giorno, v: 'gesto', chi: a.id, parole: G.parola ? [G.parola] : [], a: { luogo: L.id }, testo: G.testo }); V.gesti!.push(G); gestiQui.set(L.id, (gestiQui.get(L.id) ?? 0) + 1); verbale.push({ fase: faseDi(L), chi: a.id, tipo: 'gesto', testo: G.testo }); nota(v, C.giorno, G.testo, 'gesto', 0.4, undefined, L.id); v.bisogni.ispirazione = clamp(v.bisogni.ispirazione - 0.2); v.bisogni.bellezza = clamp(v.bisogni.bellezza - 0.25); versa(V.aria!, L.id, 'bellezza', 0.12) } }
      }
      // l'atto: quello che domani si vedrà nella città (un graffito, un ritaglio, un velario, una tavola spostata…)
      if (ogg && OGG[ogg].traccia && OGG[ogg].traccia !== 'incontro' && !V.atti.some(x => x.chi === a.id && x.ogg === ogg)) V.atti.push({ chi: a.id, ogg, luogo: b.luogo, q: L.q ?? qDi(C, T, a, b.luogo), h })
    } finally { esciOra(); uscite.set(a.id, esciOra) } }
    // gli incontri: chi sta nello stesso posto alla stessa ora si conosce, si stima, a volte litiga; e lavora insieme
    for (const [luogo, gente] of qui) {
      if (gente.length < 2 || luogo.startsWith('casa:')) continue
      for (let i = 0; i < gente.length; i++) for (let j = i + 1; j < gente.length; j++) {
        const A = gente[i], B = gente[j], va = V.ab[A.a.id], vb = V.ab[B.a.id], ra = relDi(va, B.a.id), rb = relDi(vb, A.a.id)
        const comune = (Object.keys(va.interessi) as Interesse[]).filter(k => vb.interessi[k]), stessoOgg = A.ogg && A.ogg === B.ogg
        va.bisogni.compagnia = clamp(va.bisogni.compagnia - 0.03); vb.bisogni.compagnia = clamp(vb.bisogni.compagnia - 0.03)
        ra.ore++; rb.ore++; ra.ultimo = rb.ultimo = V.giorno
        // qui solo la familiarità: il legame vero si impara a fine ora, da come si è stati insieme
        const dAff = 0.004 + (stessoOgg ? 0.006 : 0); if (ra.aff < 0.2) ra.aff = Math.min(0.2, ra.aff + dAff); if (rb.aff < 0.2) rb.aff = Math.min(0.2, rb.aff + dAff) // conoscersi, non ancora volersi bene
        if (ra.aff > 0.3 && rb.aff > 0.3 && va.corpo && vb.corpo) contagio(va.corpo, vb.corpo, Math.min(ra.aff, rb.aff))
        if (ra.aff > 0.3 && rb.aff > 0.3) insegna(va.mano, vb.mano, r) // chi si vuole bene si passa il mestiere
        if (comune.length && stessoOgg) { ra.stima = clamp(ra.stima + 0.04, -1, 1); rb.stima = clamp(rb.stima + 0.04, -1, 1) }
        for (const x of [A, B]) V.ab[x.a.id].oggi!.at(-1)!.con = [...(V.ab[x.a.id].oggi!.at(-1)!.con ?? []), (x === A ? B : A).a.id]
        // le idee girano (come a Porto Vecchio): chi parla passa il suo argomento; il credulone lo prende, il testardo no,
        // il bastian contrario lo rovescia; ogni tanto si capisce male e nasce una parola vicina (l'errore creativo)
        if (A.ogg && OGG[A.ogg].int === 'chiacchiere' || (comune.length && r() < 0.3)) for (const [X, Y] of [[A, B], [B, A]]) {
          const vx = V.ab[X.a.id], vy = V.ab[Y.a.id], top = Object.entries(vx.argomenti).sort((p, q) => q[1] - p[1])[0]; if (!top) continue
          const cy = Y.a.carattere, presa = 0.08 + cy.credulone * 0.6 - cy.testardo * 0.4 + relDi(vy, X.a.id).stima * 0.3
          if (!vuole(Y.a.id, presa, r, [top[0]])) continue // chi ascolta lo prende (o no) col suo cervello
          let w = top[0]; if (r() < 0.06) { const vicine = T.quartieri.flatMap(q => q.concetti).filter(c => c[0] === w[0] && c !== w); if (vicine.length) w = pick(r, vicine).toLowerCase() }
          const segno = r() < cy.contrario * 0.5 ? -1 : 1, nuovo = vy.argomenti[w] == null
          vy.argomenti[w] = Math.max(-2, Math.min(3, (vy.argomenti[w] ?? 0) + segno * 0.25))
          if (nuovo && r() < 0.05) parla(Y.a.id, dice(Y.a, segno > 0 ? 'preso' : 'contro', { b: X.a.nome, w }, r), faseDi(luogoDi(V, luogo)!))
        }
        // e si parla di fuori: una notizia letta che pesa (qui si ragiona sulla realtà; fuori il mondo è più duro)
        if (V.fuori?.length && A.ogg && OGG[A.ogg].int === 'chiacchiere' && r() < 0.03) {
          const nf: { t: string; s: string; g: number; detto?: number } = V.fuori[Math.floor(r() * V.fuori.length)]
          if ((nf.detto ?? 0) < 2 && !detti.some(d => d.includes(nf.t))) { nf.detto = (nf.detto ?? 0) + 1
            parla(A.a.id, dice(A.a, 'fuori', { t: nf.t, s: nf.s }, r), 'piazza'); const w = nf.t.toLowerCase().split(/\s+/).find((y: string) => y.length > 5); if (w) for (const z of [va, vb]) z.argomenti[w] = Math.min(3, (z.argomenti[w] ?? 0) + 0.4) } }
        // il litigio: due bastian contrari arrabbiati nello stesso posto
        const scintilla = (va.bisogni.rabbia + vb.bisogni.rabbia) / 2 * (A.a.carattere.contrario + B.a.carattere.contrario) / 2
        if (va.bisogni.rabbia + vb.bisogni.rabbia > 0.9 && r() < scintilla * 0.06) { versa(V.aria!, luogo, 'tensione', 0.15); ra.aff -= 0.3; rb.aff -= 0.3; ra.litigi++; rb.litigi++; va.bisogni.rabbia = clamp(va.bisogni.rabbia + 0.2); vb.bisogni.rabbia = clamp(vb.bisogni.rabbia + 0.2)
          nota(va, V.giorno, `ho litigato con ${B.a.nome}, ${a_(luogoDi(V, luogo)?.nome ?? '')}`, 'litigio', -0.6, B.a.id, luogo); nota(vb, V.giorno, `ho litigato con ${A.a.nome}`, 'litigio', -0.6, A.a.id, luogo)
          parla(A.a.id, dice(A.a, 'litigio', { b: B.a.nome, dove: a_(luogoDi(V, luogo)?.nome ?? '') }, r)) }
        // l'opera a più mani: stesso oggetto, un interesse in comune, abbastanza stima
        else if (stessoOgg && OGG[A.ogg!].traccia && OGG[A.ogg!].traccia !== 'incontro' && OGG[A.ogg!].int && comune.includes(OGG[A.ogg!].int!) && ra.stima > 0.15 && r() < 0.08) {
          const int = OGG[A.ogg!].int!, L = luogoDi(V, luogo)!, t = lascia(V, 'opera', L, [A.a.id, B.a.id], int, pick(r, tavolozzaDi(A.a.id)), r)
          t.parola = t.parola ?? `${INTERESSI[int]}`; const cosaF = `${NOI[A.ogg!] ?? 'abbiamo lavorato insieme'}${t.parola && !/^(il|lo|la|le|i|gli|l') /.test(t.parola) ? `, su «${t.parola}»` : ''}`; nota(va, V.giorno, `con ${B.a.nome} ${cosaF}`, 'opera', 0.7, B.a.id, luogo); nota(vb, V.giorno, `con ${A.a.nome} ${cosaF}`, 'opera', 0.7, A.a.id, luogo)
          if (t.volte === 1) parla(A.a.id, dice(A.a, 'opera', { b: B.a.nome, dove: a_(L.nome), noi: NOI[A.ogg!] ?? 'abbiamo lavorato insieme' }, r), faseDi(L))
        }
      }
    }
    // le conversazioni: chi si trova nello stesso posto (non in casa, di giorno) a volte parla davvero, in due, tre o quattro.
    // Più facile dove ci sono panchine e banconi, e per chi ha voglia di compagnia; ogni conversazione ha turni, un tema, un esito
    if (h >= 8 && h <= 23) for (const [luogo, gente] of qui) {
      if (gente.length < 2 || luogo.startsWith('casa:') || oggiConv >= 160) continue
      const occupati = new Set<string>()
      for (let gi = 0; gi < Math.min(3, Math.floor(gente.length / 3) + 1); gi++) {
      const chiacchiera = gente.some(x => x.ogg && OGG[x.ogg].int === 'chiacchiere'), voglia = gente.reduce((a2, x) => a2 + V.ab[x.a.id].bisogni.compagnia, 0) / gente.length
      if (r() > (chiacchiera ? 0.8 : 0.4) * (0.5 + voglia)) continue
      const KP = (C as Citta & { costruito?: { parole?: Record<string, { vicini?: string[] }> } }).costruito?.parole ?? {}
      const L = luogoDi(V, luogo)!, gruppo = gente.filter(x => !occupati.has(x.a.id)).sort(() => r() - 0.5).slice(0, 2 + (r() < 0.35 ? 1 : 0) + (r() < 0.12 ? 1 : 0)).map(x => x.a)
      // gli spunti: le tavole di quella parte di città, le notizie di fuori, i gesti fatti oggi da altri
      const spunti: Spunto[] = []
      const tv = T.punti.filter(p => p.titolo && (L.q === undefined || p.q === L.q)).slice(-60); for (let k = 0; k < 2 && tv.length; k++) { const t = tv[Math.floor(r() * tv.length)]; spunti.push({ tipo: 'tavola', testo: t.titolo, parole: paroleDi(t.titolo, KP) }) }
      const lib = (C as Citta & { libro?: { t: string; parole: string[] }[] }).libro ?? []
      if (lib.length && r() < 0.3) { const x = lib[Math.floor(r() * lib.length)], f = x.t.split(/(?<=[.!?])\s/)[0].slice(0, 160); spunti.push({ tipo: 'fuori', testo: f, parole: paroleDi(x.t, KP) }) }
      const fu = (V.fuori ?? []).slice(-12); if (fu.length && r() < 0.4) { const f = fu[Math.floor(r() * fu.length)]; spunti.push({ tipo: 'fuori', testo: f.t, parole: paroleDi(f.t, KP) }) }
      const ge = (V.gesti ?? []).filter(g => !gruppo.some(x => x.id === g.chi) && /«([^»]+)»/.test(g.testo)); if (ge.length && r() < 0.4) { const g = ge[Math.floor(r() * ge.length)], w = g.testo.match(/«([^»]+)»/)![1]; spunti.push({ tipo: 'gesto', testo: `cosa ha fatto ${nomeDi(g.chi)} con «${w}»`, parole: paroleDi(w, KP) }) }
      const cv = conversa({ gente: gruppo, luogo: L, h, giorno: V.giorno, r, mente: id => menteDi(V, id, C, KP, r), rel: (a2, b2) => relDi(V.ab[a2], b2), nome: nomeDi, spunti, detti: temiOggi, cervello: id => V.ab[id] ? cervelloDi(id, V.ab[id] as never, menteDi(V, id, C, KP, r)) : null,
        fatti: id => fattiDi((V.ab[id] as { corpo?: Corpo } | undefined)?.corpo, { label: a2 => OGG[a2]?.label, dove: a2 => OGG[a2]?.dove ?? [], fem: !!(gruppo.find(x => x.id === id) as { fem?: boolean } | undefined)?.fem }) })
      if (!cv) continue
      for (const id of cv.chi) occupati.add(id)
      oggiConv++; dopo(cv, id => V.ab[id].argomenti, (a2, b2) => relDi(V.ab[a2], b2))
      { const scontro = cv.esito.startsWith('ognuno'); versa(V.aria!, luogo, scontro ? 'tensione' : 'calma', 0.03) } // una discussione lascia l'aria tesa, un accordo la scioglie
      ;(V.conversazioni ??= []).push(cv)
      // l'intelligenza della città: la discussione è un fatto; le idee nascono e girano; a volte se ne sente un frammento, e lì può nascere un nome
      { const I = (V.pensa ??= nuovaIntelligenza()), K = (V.commedia ??= { frammenti: [], culti: [], usate: [] }), F = (V.fatti ??= { n: 0, l: [] }), notizie = (V.fuori ?? []).slice(-12).map(f => f.t)
        registra(F, { g: V.giorno, v: 'discussione', chi: cv.chi[0], con: cv.chi.slice(1), parole: [cv.tema], a: {}, esito: cv.esito })
        for (const id of cv.chi) nasceIdea(I, id, r, V.giorno, { notizia: notizie.length && r() < 0.3 ? notizie[Math.floor(r() * notizie.length)] : undefined, tema: cv.tema, esito: cv.esito, fatto: F.l.filter(f => f.chi === id && f.v === 'opera').at(-1) })
        for (const t of ascolta(I, cv.chi, id => V.ab[id]?.corpo, nomeDi, r, V.giorno, L.q)) if (r() < 0.5) verbale.push({ fase: faseDi(L), chi: cv.chi[0], tipo: 'voce', testo: t })
        const Bb = V.biblioteca, bib = Bb ? { chiEra: (n: string) => chiEra(Bb, n), segnala: (vid: string, n: string, chi: string) => { segnala(Bb, { voce: vid, campo: 'chi', q: n }, chi, V.giorno) },
          // ragionare su una voce letta: le tesi della voce e di quelle che ognuno ha letto, i fatti suoi recenti, il carattere
          ragiona: (A: string, B2: string, C2: string | undefined, vid: string, rr: () => number) => ragionaLettura({ A, B: B2, C: C2, voce: vid, r: rr, tesiDi: id => tesiDi(Bb, id), conosce: id => Bb.letti[id] ?? [], fattiDi: id => F.l.filter(x => x.chi === id && V.giorno - x.g <= 5 && x.v === 'opera').slice(-3), tr: id => trattiDi(I, id, V.ab[id]?.corpo), esempiDi: id => casiLegati(Bb, id) }),
          // la propria tavola letta con i casi: chi è rimasto sul banco ci trova chi c'è rimasto prima, e cosa ne è venuto
          analogia: (A: string, B2: string, rr: () => number) => {
            const f = F.l.filter(x => x.chi === A && x.v === 'opera' && x.esito && V.giorno - x.g <= 3).pop(); if (!f) return null
            const ignorata = f.esito === 'resta' && (f.visti ?? 0) <= 2 && rr() < 0.5
            const evento = ignorata ? { chiave: "la gente:colpire:l'opera", frase: 'nessuno ha guardato la mia opera' }
              : f.esito === 'resta' ? { chiave: "il potere:colpire:l'opera", frase: 'la Redazione ha lasciato dentro la mia opera' }
              : { chiave: "il potere:premiare:l'opera", frase: 'la Redazione ha portato fuori la mia opera' }
            // chi non conosce un caso che gli somigli va a cercarlo: in biblioteca, tra i casi, qualcuno a cui è successo lo stesso
            let lettiA = Bb.letti[A] ?? [], cercato = ''
            if (!analogieDaiCasi(lettiA, evento.chiave).length) { const c = analogieDaiCasi(tuttiICasi(), evento.chiave); if (!c.length) return null
              const id = c[Math.floor(rr() * c.length)].caso; (Bb.letti[A] ??= []).push(id); lettiA = Bb.letti[A]; cercato = id }
            const righe = analogiaDaiCasi({ A, B: B2, evento, lettiA: cercato ? [cercato] : lettiA, lettiB: Bb.letti[B2] ?? [], citta: { potere: 'la Redazione', opera: 'la mia opera', gente: 'la gente' }, r: rr })
            if (righe && cercato) righe[0] = { ...righe[0], testo: `Sono andato in biblioteca a cercare chi c'era passato prima di me. ${righe[0].testo}` }
            return righe },
          studioAperto: (A: string) => studioDi(Bb, A)?.tema,
          ricerca: (A: string) => { const R = V.arte && ricercaDi(V.arte, A); return R ? { k: 'ricerca:' + R.id, perché: `Sto lavorando ${R.tema.match(/^[aeiouàèéìòù]/i) ? "all'" : 'a '}${R.tema}: ${R.desiderio.replace(/^./, x => x.toLowerCase())}.`, forza: 0.45 + 0.45 * spinteDi(V.arte!, A).ambizione } : undefined },
          parlaRicerca: (A: string, B2: string, rr: () => number) => V.arte ? parlaDiRicerca(V.arte, A, B2, { letti: id => Bb.letti[id] ?? [], voce: id => voceDi(Bb, id), r: rr }) : null,
          studio: (A: string, B2: string, rr: () => number) => { const S = studioDi(Bb, A); if (!S) return null
            const righe = [{ chi: A, testo: S.domanda.endsWith('?') ? S.domanda : `Sto cercando di capire «${S.tema}».` }], esp = espertoDi(Bb, S.tema)
            const sua = (Bb.letti[B2] ?? []).map(id => voceDi(Bb, id)).find(v => v && (v.parole ?? []).some(p => p.startsWith(S.tema.slice(0, 5))))
            if (sua) righe.push({ chi: B2, testo: primaFrase(sua.t === 'caso' ? sua.fatto : sua.def) })
            else if (esp && esp !== A && esp !== B2) righe.push({ chi: B2, testo: `Chiedilo a ${nomeDi(esp)}: l'ha studiato.` })
            else if (S.appunti.length) { const ap = S.appunti[S.appunti.length - 1]; righe.push({ chi: A, testo: ap.voce ? primaFrase(ap.testo) : `Ho letto che ${nocciolo(ap.testo).replace(/^./, c => c.toLowerCase())}` }) }
            return righe.length > 1 ? righe : null },
          discuti: (A: string, B2: string, C2: string | undefined, rr: () => number) => discuti({ A, B: B2, C: C2, r: rr, tesiDi: id => tesiDi(Bb, id), conosce: id => [...(Bb.letti[id] ?? []), ...(((Bb as Biblioteca & { studi?: { chi: string; id: string }[] }).studi ?? []).filter(s => s.chi === id).map(s => 'studio:' + s.id))], fattiDi: id => F.l.filter(x => x.chi === id && V.giorno - x.g <= 5 && x.v === 'opera').slice(-3), tr: id => trattiDi(I, id, V.ab[id]?.corpo), detti: (Bb as Biblioteca & { sostenuti?: Record<string, string[]> }).sostenuti ??= {} }) } : undefined
        const fresca = (id: string) => F.l.some(x => x.chi === id && x.v === 'opera' && x.esito && V.giorno - x.g <= 3) // chi ha una tavola appena giudicata ha qualcosa in testa
        const gente = [...cv.chi].sort((x, y) => Number(fresca(y)) - Number(fresca(x)))
        if (r() < 0.5) { const fr = commedia(K, { gente, ab: id => V.ab[id], tr: id => trattiDi(I, id, V.ab[id]?.corpo), nome: nomeDi, luogo: L.nome, g: V.giorno, r, F, bib,
            // il pensiero unico: ognuno pensa col suo cervello (fungo, bisogni, credenze, immagine mentale, suono) le cose che ha a cuore
            pensa: (id, w) => V.ab[id] ? pensa(id, V.ab[id] as never, w, { mente: V.ab[id].mente, vista: { occhio: occhioComune(), fungo: fungoDi(id, V.ab[id] as never) }, r }) : null,
            pensieri: id => Object.entries(V.ab[id]?.argomenti ?? {}).filter(([w]) => /^[a-zàèéìòù]+$/.test(w)).sort((x, y) => y[1] - x[1]).slice(0, 2).map(([w]) => w) })
          if (fr?.studia && Bb && apriStudio(Bb, fr.studia.chi, fr.studia.tema, fr.studia.domanda, 'discussione', V.giorno)) verbale.push({ fase: 'biblioteca', chi: fr.studia.chi, tipo: 'studio', testo: `${nomeDi(fr.studia.chi)} vuole capire «${fr.studia.tema}»: comincia a studiare.` })
          if (fr) { verbale.push({ fase: faseDi(L), chi: fr.chi[0], a: fr.chi[1], tipo: 'commedia', testo: leggi(fr, nomeDi) }); if (fr.nome) { const c = K.culti.find(x => x.nome === fr.nome)!; V.cronaca.push({ g: V.giorno, testo: `${nomeDi(c.fondatore)} e ${c.seguaci.filter(x => x !== c.fondatore).map(nomeDi).join(', ')} fondano ${c.nome}: «${c.dogma}» (${L.nome}).` })
            // la città si scrive in biblioteca: il culto diventa un concetto delle Cronache di Copibolo, con la sua regola come definizione
            if (fondoPronto()) scriviCronaca(V.biblioteca ??= nuovaBiblioteca(), { t: 'concetto', nome: c.nome, def: c.dogma, chi: [nomeDi(c.fondatore)], quando: `giorno ${V.giorno}`, dove: L.nome, parole: [...c.radice, 'regola', 'culto'] }) } } } }
    } }
    // i passi dei progetti: fatti se all'ora giusta erano nel posto giusto (e, per gli appuntamenti, se è venuto anche l'altro)
    for (const a of C.abitanti) for (const p of V.ab[a.id].progetti.filter(p => p.stato === 'in corso')) {
      const s = p.passi.find(x => !x.fatto); if (!s || h !== s.h + 1 || s.oggi !== V.giorno) continue
      const io = V.ab[a.id].oggi!.at(-1), cEra = io?.luogo === s.luogo
      if (s.k === 'meet') { const lui = V.ab[s.chi!]?.oggi?.at(-1), venuto = lui?.luogo === s.luogo || vuole(s.chi, (p.tipo === 'ricreare' ? 0.85 : 0.55) + relDi(V.ab[s.chi!] ?? V.ab[a.id], a.id).aff * 0.4, r, [p.label])
        if (cEra && venuto) { s.fatto = true; const ra = relDi(V.ab[a.id], s.chi!); ra.aff = clamp(ra.aff + 0.15, -1, 1); if (p.tipo === 'pace') { ra.litigi = 0; ra.aff = Math.max(ra.aff, 0.1) } }
        else { p.stato = 'fallito'; nota(V.ab[a.id], V.giorno, `${nomeDi(s.chi!)} mi ha dato buca`, 'bidone', -0.4, s.chi, s.luogo); const ra = relDi(V.ab[a.id], s.chi!); ra.aff = clamp(ra.aff - 0.15, -1, 1) } }
      else if (cEra) s.fatto = true
      if (s.fatto && p.tipo === 'ricreare') passoRicreare(V, C, a, p, s, parla)
      if (p.stato === 'in corso' && p.passi.every(x => x.fatto)) { p.stato = 'riuscito'; compi(V, C, a, p, r, tavolozzaDi, parla) }
    }
    // il corpo fa i conti dell'ora: la chimica, il premio, quello che si impara; e chi c'era diventa più (o meno) caro
    for (const a of C.abitanti) { const v = V.ab[a.id], x = oraDi.get(a.id), io = v?.oggi?.at(-1); if (!x || !io || !v.corpo) continue
      const aria = (V.aria![io.luogo] ??= [0, 0, 0, 0])
      // il cervello impara dall'ora: la cosa fatta (le sue cellule) e i bisogni scesi o saliti (premio o punizione)
      { const w = (x.usato ?? x.azione ?? '').replace(/^motivo:/, ''), pre = preOra.get(a.id); if (pre && /^[a-zàèéìòù]+$/.test(w)) { const cv = cervelloDi(a.id, v as never, v.mente); cv.attende(w); cv.esitoDaBisogni(pre, v.bisogni) }
        { const pre = preOra.get(a.id); if (pre) uscite.get(a.id)?.(PULSIONI.reduce((t, p) => t + ((pre as Record<string, number>)[p] ?? 0) - (v.bisogni[p] ?? 0), 0)) } }
      // l'energia: vedere, sentire e pensare hanno speso impulsi (il fungo li conta); la fatica va al bisogno di sonno
      { const spesi = impulsiDi(a.id, v as never) - (impulsiOra.get(a.id) ?? 0); if (spesi > 0) v.bisogni.sonno = clamp((v.bisogni.sonno ?? 0) + spesi * 2e-5) }
      const R = fineOra(v.corpo, v.bisogni, { aria, emetti: (k, q) => { aria[k] = clamp(aria[k] + q) }, azione: x.azione, usato: x.usato, nuovo: x.nuovo })
      if (Math.abs(R) > 0.02 && io.con?.length) { const k = 0.2 * fenotipoDi(v.corpo).cer.legame; for (const id of io.con) { const Rl = relDi(v, id); Rl.aff = clamp(Rl.aff + k * R, -1, 1) } } }
    ariaOra(V.aria!, fondo); oraDi.clear()
  }
  // la notte: la mente rilegge il diario e decide
  for (const a of C.abitanti) { rifletti(V, C, a, r, verbale)
    const v = V.ab[a.id]; for (const [w, x] of Object.entries(v.argomenti)) { v.argomenti[w] = x * 0.85; if (Math.abs(v.argomenti[w]) < 0.05) { delete v.argomenti[w]; continue } const k = radice(w); if (k && x > 0.6) a.interessi[k] = Math.min(1.5, (a.interessi[k] ?? 0) * 0.9 + x * 0.15) } }
  consolida(V, C, parla, r)
  V.cronaca.push(...detti.slice(0, 6).map(t => ({ g: C.giorno, testo: t }))); V.cronaca = V.cronaca.slice(-60)
  V.conversazioni = (V.conversazioni ?? []).slice(-300)
  // la notte si pensa: ognuno guarda un paio di tavole della sua parte di città e compone due credenze in una conclusione nuova
  { const KP = (C as Citta & { costruito?: { parole?: Record<string, { vicini?: string[] }> } }).costruito?.parole ?? {}
    for (const a of C.abitanti) { const Mn = menteDi(V, a.id, C, KP, r), tv = T.punti.filter(p => p.titolo).slice(-200)
      for (let k = 0; k < 2 && tv.length; k++) { const t = tv[Math.floor(r() * tv.length)]; guarda(Mn, t.titolo, paroleDi(t.titolo, KP), V.giorno, r, a.id) }
      ripensa(Mn, r, V.giorno, 2) } }
  // e si sogna: la giornata rivissuta col premio arrivato dopo, gli istinti dello stadio nuovo, e quello che il corpo ha
  // provato passa alla mente (dove si verifica quello che avevano detto gli altri). Poi, a chi tocca, la morte
  { const KP = (C as Citta & { costruito?: { parole?: Record<string, { vicini?: string[] }> } }).costruito?.parole ?? {}, morti: Abitante[] = []
    for (const a of C.abitanti) { const v = V.ab[a.id]; if (!v?.corpo) continue
      const S = sogno(v.corpo, { g: V.giorno, mente: menteDi(V, a.id, C, KP, r), stima: (id, d) => { const R = relDi(v, id); R.stima = clamp(R.stima + d, -1, 1) }, persona: id => id !== a.id && !!V.ab[id] })
      if (S.stadio != null) nota(v, V.giorno, `sono diventat${a.fem ? 'a' : 'o'} ${STADI[S.stadio].replace(/o$/, a.fem ? 'a' : 'o')}`, 'stadio', 0.5)
      if (S.smentiti.length) nota(v, V.giorno, `${nomeDi(S.smentiti[0])} mi aveva detto una cosa che non è vera`, 'smentita', -0.3, S.smentiti[0])
      // l'immagine mentale: a volte, di notte, immagina una delle cose a cui pensa e la guarda con i suoi occhi
      if (formeCaricate() && r() < 0.3) { const k = Object.entries(v.argomenti ?? {}).filter(([x]) => /^[a-zàèéìòù]+$/.test(x)).sort((x, y) => y[1] - x[1])[Math.floor(r() * 3)]?.[0]
        if (k) { const t = sognaUnaCosa(a.id, v as never, k, { occhio: occhioComune(), fungo: fungoDi(a.id, v as never) }); if (t) nota(v, V.giorno, t, 'immagine', 0.2) } }
      // quello che il corpo ha imparato guardando (il valore delle cose) diventa credenza, da sostenere in piazza
      // il sonno (sonno.ts): ripassa la giornata, sogna ricombinando, guarda il sogno; poi l'omeostasi (riposa)
      { const G = { g: V.giorno, ore: (v.oggi ?? []).map(x => ({ h: x.h, luogo: luogoDi(V, x.luogo)?.nome ?? '', fa: x.fa, con: x.con ?? [] })), diario: v.diario.filter(d => d.g === V.giorno).map(d => ({ testo: d.testo, peso: d.peso })) }
        const Sg = dormi(a.id, v as never, G, { mente: menteDi(V, a.id, C, KP, r), vista: { occhio: occhioComune(), fungo: fungoDi(a.id, v as never) }, nome: nomeDi, r, fem: a.fem })
        if (Sg) { nota(v, V.giorno, Sg.testo, Sg.incubo ? 'incubo' : 'sogno', Sg.incubo ? -0.2 : 0.2); if (Sg.incubo) inietta(v.corpo, { adrenalina: 0.15, punizione: 0.05 }); else if (Sg.tono > 0.1) inietta(v.corpo, { premio: 0.05 }) } }
      if ((v as { fungo?: unknown }).fungo) { const Fz = fungoDi(a.id, v as never); riposa(Fz); riponi(a.id, v as never, Fz) }
      if ((v as { fungo?: unknown }).fungo) { const parole = Object.keys(v.argomenti ?? {}).filter(x => /^[a-zàèéìòù]+$/.test(x)).slice(0, 8); credenzeDalCorpo(menteDi(V, a.id, C, KP, r), fungoDi(a.id, v as never), parole, V.giorno) }
      if (S.muore) morti.push(a) }
    for (const v of Object.values(V.ab)) dimentica(v.mano)
    // i nomi: soprannomi tra amici (quelli che usano in tanti restano), e chi si cambia il nome
    for (const t of soprannomi(V.ab as never, C.abitanti, V.giorno, r, k => OGG[k]?.label)) V.cronaca.push({ g: V.giorno, testo: t })
    for (const a of C.abitanti) { const v = V.ab[a.id]; if (!v || morti.includes(a)) continue; const t = rinomina(a, v as never, V.giorno, r, nomeDi, n => C.abitanti.some(z => z !== a && z.nome === n)); if (t) { V.cronaca.push({ g: V.giorno, testo: t }); parla(a.id, t) } }
    for (const a of morti) muore(V, a, parla) }
  // la città che pensa: idee di quartiere, gruppi, imprese, proverbi, miti
  if (V.pensa) { const qDi = (id: string) => T.insiemi.find(i => i.abitante.id === id)?.quartieri[0]
    const G = giornoIntelligenza(V.pensa, { culti: V.commedia?.culti, g: V.giorno, r, nome: nomeDi, corpo: id => V.ab[id]?.corpo, qDi, presente: id => !!V.ab[id]?.oggi?.some(o => !o.luogo.startsWith('casa:')), qNome: q => T.quartieri.find(Q => Q.id === q)?.nome ?? String(q) })
    for (const t of G.cronaca) V.cronaca.push({ g: V.giorno, testo: t })
    if (V.biblioteca) for (const t of maturaStudi(V.biblioteca, V.giorno, nomeDi)) { V.cronaca.push({ g: V.giorno, testo: t }); verbale.push({ fase: 'biblioteca', chi: 'biblioteca', tipo: 'studio', testo: t }) }
    // la ricerca artistica: le spinte si nutrono dei fatti del giorno, un'ossessione può nascere, chi ne ha una ci lavora
    if (V.biblioteca && fondoPronto()) { const Ar = V.arte ??= { spinte: {}, ricerche: [], n: 0 }, Bb2 = V.biblioteca, spazi = V.commedia?.spazi ?? {}
      riordinaRicerche(Ar, V.giorno)
      for (const f of (V.fatti?.l ?? []).filter(f => f.v === 'opera' && f.g === V.giorno && f.esito)) { const a = C.abitanti.find(x => x.id === f.chi); const S = spinteDi(Ar, f.chi, a?.carattere); if (f.esito === 'esce') nutri(S, 'ambizione', 0.1); else ferita(S, a?.carattere) }
      for (const a of C.abitanti) { const v = V.ab[a.id]; if (!v) continue
        const temi = [...Object.entries(v.argomenti ?? {}).map(([tema, w]) => ({ tema, forza: w / 3 })), ...(spazi[a.id]?.dentro ?? []).flatMap(c => [...c.perché.matchAll(/«([^»]+)»/g)].flatMap(m => m[1].split(/ e /)).map(tema => ({ tema, forza: c.forza })))]
        const nata = nasceRicerca(Ar, a.id, V.giorno, temi, r, a.carattere)
        if (nata) { V.cronaca.push({ g: V.giorno, testo: `${nomeDi(a.id)}: «${nata.desiderio}.»` }); verbale.push({ fase: 'biblioteca', chi: a.id, tipo: 'ricerca', testo: `${nomeDi(a.id)} si mette in testa una cosa: ${nata.desiderio.replace(/^./, x => x.toLowerCase())}.` }) }
        const R = ricercaDi(Ar, a.id); if (!R) continue
        for (const t of giornoDiRicerca(Ar, R, { voci: () => tutteLeVoci(Bb2), tesiDi: id => tesiDi(Bb2, id), studia: (chi, tema, domanda) => !!apriStudio(Bb2, chi, tema, domanda, 'ricerca', V.giorno), nome: nomeDi, r, g: V.giorno }, a.carattere)) { V.cronaca.push({ g: V.giorno, testo: t }); verbale.push({ fase: 'biblioteca', chi: a.id, tipo: 'ricerca', testo: t }) } } }
    // le imprese finite diventano casi delle Cronache di Copibolo (il mito nasce lo stesso giorno)
    if (fondoPronto()) for (const M of V.pensa.miti.filter(m => m.g === V.giorno && m.volte === 0)) { const [gr, mezzo] = M.testo.split(': ')
      scriviCronaca(V.biblioteca ??= nuovaBiblioteca(), { t: 'caso', nome: `L'impresa ${art(gr, 'di')}`, quando: `giorno ${V.giorno}`, dove: 'Copibolo', chi: M.chi.map(nomeDi), fatto: `${gr.charAt(0).toUpperCase() + gr.slice(1)} fa questo: ${mezzo}.`, poi: G.cronaca.find(t => t.includes(mezzo))?.split(`${mezzo}. `)[1], parole: mezzo.toLowerCase().match(/[a-zàèéìòù]{5,}/g)?.slice(0, 4) ?? [] }) }
    for (const t of G.voci) parla(C.abitanti[Math.floor(r() * C.abitanti.length)].id, t) }
  return detti
  } finally { C.abitanti = veri }
}
// in che territorio lavora chi usa un attrezzo fuori dalle sale: la sala che cura, o quella dei suoi interessi
function qDi(C: Citta, T: Territorio, a: Abitante, luogo: string): number | undefined {
  if (luogo.startsWith('confine:')) return +luogo.split(':')[1].split('|')[0]
  const mia = Object.entries(C.sale ?? {}).find(([, s]) => s.curatore === a.id)?.[0]; if (mia) return +mia
  let best: number | undefined, bv = -1; for (const Q of T.quartieri) { const v = Q.concetti.reduce((s, c) => s + (a.interessi[radice(c) ?? ''] ?? 0), 0); if (v > bv) { bv = v; best = Q.id } } return best
}
const faseDi = (L: Luogo): Cella => (['piazza', 'biblioteca', 'bottega', 'osservatorio', 'archivio', 'assemblea'].includes(L.tipo) ? L.tipo : L.tipo === 'casa' ? 'casa' : 'cammino') as Cella

// sceglie un oggetto nel posto dove si trova (chooseObj): per bisogno, per voglia, per abitudine
function sceglie(V: Vita, a: Abitante, v: VitaAb, luogo: string, h: number, gs: number, r: () => number, lavoro = false): string | undefined {
  const lista = oggettiIn(V, luogo, h, gs, v); if (!lista.length) return undefined
  let best: string | undefined, bv = -1e9
  for (const k of lista) { const o = OGG[k]; let s = r() * 0.2
    for (const [b, x] of Object.entries({ ...o.once, ...o.perH }) as [Bisogno, number][]) s += -x * v.bisogni[b] * 3
    if (o.int) s += (v.interessi[o.int] ?? 0) * 0.6 + (v.voglia[o.int] ?? 0) * 0.5
    s += Math.min(0.4, (v.fatte[k] ?? 0) * 0.01) // l'abitudine
    if (lavoro && o.traccia && o.traccia !== 'incontro') s += 1.2 // al lavoro si lavora con gli attrezzi
    if (k === 'letto' && h > 7 && h < 21) s -= 2
    if (s > bv) { bv = s; best = k } }
  return best
}
// l'uso di un oggetto: cala i bisogni, sazia la voglia, lascia la traccia (la ripetizione la fa crescere)
function usa(V: Vita, a: Abitante, v: VitaAb, k: string, continua: boolean) {
  const o = OGG[k]
  for (const [b, x] of Object.entries(o.once ?? {}) as [Bisogno, number][]) v.bisogni[b] = clamp(v.bisogni[b] + x)
  for (const [b, x] of Object.entries(o.perH ?? {}) as [Bisogno, number][]) v.bisogni[b] = clamp(v.bisogni[b] + x)
  if (o.costo) v.bisogni.materiali = clamp(v.bisogni.materiali + o.costo * 0.03)
  if (o.sost && v.corpo) inietta(v.corpo, o.sost) // il caffè, il vino, le erbe: cosa fanno lo decide il genoma di chi li prende
  // il sapere di Copibolo si consulta: in biblioteca si legge (l'atlante, la scuola, i linguaggi, l'archivio), in officina si
  // impara il codice, al banco del quaderno gli strumenti
  if (k === 'leggio') leggeInBiblioteca(V, a, v)
  if (v.mano) { if (k === 'leggio') consulta(v.mano, (['atlante', 'scuola', 'linguaggi', 'archivio'] as const)[v.fatte[k]! % 4], Math.random); else if (o.dove.includes('officina')) consulta(v.mano, 'codice', Math.random); else if (o.int && (o.dove.includes('bottega') || o.dove.includes('sala'))) consulta(v.mano, 'quaderno', Math.random, 0.01) }
  if (o.int && v.voglia[o.int] != null) v.voglia[o.int] = clamp(v.voglia[o.int]! - 0.12)
  v.fatte[k] = (v.fatte[k] ?? 0) + 1
  const L = luogoDi(V, v.oggi!.at(-1)!.luogo)
  if (o.traccia && o.traccia !== 'opera' && o.traccia !== 'incontro' && L && !continua) lascia(V, o.traccia, L, [a.id], o.int, undefined, () => 0.5)
  if (o.traccia === 'incontro' && L) { const t = V.tracce.find(t => t.tipo === 'incontro' && t.luogo === L.id); if (t) { t.volte++; t.ultimo = V.giorno; if (!t.chi.includes(a.id)) t.chi.push(a.id) } else lascia(V, 'incontro', L, [a.id], 'chiacchiere', undefined, () => 0.5) }
}
// la biblioteca: al leggio si prende una voce (vicina a quello che uno ha in testa, o legata all'ultima letta); diventa un fatto
// suo, le sue parole diventano argomenti, e chi è attento ai vuoti (una persona nominata e mai spiegata) li segna da cercare
function leggeInBiblioteca(V: Vita, a: Abitante, v: VitaAb) {
  if (!fondoPronto()) return
  const B = (V.biblioteca ??= nuovaBiblioteca())
  if (lettiOggi(B, a.id) >= 2) return
  const r = Math.random, idee = (V.pensa?.idee[a.id] ?? []).map(x => x.s.replace(/^(il |lo |la |l'|i |gli |le )/, ''))
  const parole = [...Object.entries(v.argomenti).sort((p, q) => q[1] - p[1]).slice(0, 4).map(([w]) => w), ...idee].filter(w => w.length > 3)
  // chi ha uno studio aperto legge per lo studio (quasi sempre); se no prende quello che gli serve
  const S = studioDi(B, a.id), xs = S && vuole(a.id, 0.75, r) ? studiaInBiblioteca(B, S, r, V.giorno) : undefined
  const x = xs ?? consultaBiblioteca(B, a.id, { parole, r, g: V.giorno }); if (!x) return
  if (xs) { (B.letti[a.id] ??= []).push(xs.id); B.oggi[a.id] = (B.oggi[a.id] ?? 0) + 1 }
  // la domanda di un capitolo può far nascere uno studio, in chi è curioso
  const C0 = capitoloDi(x), curioso = (a.carattere.prudente ?? 0) + (a.carattere.visionario ?? 0)
  if (!S && C0 && x.parole?.[0] && curioso > 0.9 && vuole(a.id, 0.12, r, [x.parole[0]])) apriStudio(B, a.id, x.parole[0], C0.domanda, 'capitolo', V.giorno)
  const f = fattoDi(x)
  registra(V.fatti ??= { n: 0, l: [] }, { g: V.giorno, v: 'lettura', chi: a.id, parole: f.parole, a: f.a, testo: f.testo })
  for (const w of f.parole) if (!w.includes(' ') && w.length > 3) v.argomenti[w] = Math.min(3, (v.argomenti[w] ?? 0) + 0.3)
  const attento = 0.15 + (a.carattere.prudente ?? 0) * 0.4 + (a.carattere.visionario ?? 0) * 0.2
  for (const l of lacuneDi(B, x)) if (vuole(a.id, attento, r)) segnala(B, l, a.id, V.giorno)
}
function lascia(V: Vita, tipo: Traccia, L: Luogo, chi: string[], int?: Interesse, colore?: string, r: () => number = Math.random): TracciaSpazio {
  // la stessa cosa nello stesso posto non si duplica: si ripete, e cresce
  const t = V.tracce.find(t => t.tipo === tipo && t.luogo === L.id && (tipo !== 'opera' || t.chi.join() === chi.join()))
  if (t) { t.volte++; t.ultimo = V.giorno; for (const c of chi) if (!t.chi.includes(c)) t.chi.push(c); return t }
  const n: TracciaSpazio = { id: `${tipo}-${L.id}-${V.giorno}-${V.tracce.length}`, tipo, luogo: L.id, x: L.x + (r() - 0.5) * 10, y: L.y + (r() - 0.5) * 10, chi: [...chi], dal: V.giorno, ultimo: V.giorno, volte: 1, int, colore: colore ?? PALETTE[(V.tracce.length * 7) % PALETTE.length] }
  V.tracce.push(n); if (V.tracce.length > 600) V.tracce.splice(V.tracce.findIndex(x => x.volte < 2), 1)
  return n
}
// i passi del volere un motivo: domanda ai saggisti (che cercano davvero in rete), richiesta all'officina, uso
function passoRicreare(V: Vita, C: Citta, a: Abitante, p: Progetto, s: Passo, parla: (chi: string, t: string, f?: Cella) => void) {
  const motivo = p.label.match(/«(.+)»/)?.[1] ?? '', M = MOTIVI[motivo]; if (!M) return
  const Cx = C as Citta & { domande: { giorno: number; chi: string; testo: string; stato: string; argomento?: string; cerca?: string }[]; officina?: { richieste: { autore: string; scopo: string; strumenti: string[]; modo: 'zero' | 'ramo' | 'innesto'; base?: string; giorno: number }[]; esiti: unknown[]; tenuti: unknown[] } }
  if (s.ogg === 'leggio') { Cx.domande.push({ giorno: C.giorno, chi: a.id, testo: `Come si fa il motivo «${motivo}»? Con che regole si costruisce, passo per passo?`, stato: 'aperta', argomento: motivo, cerca: `${motivo} costruzione geometrica` }); parla(a.id, `Ho letto del motivo «${motivo}» e lo voglio fare proprio così. Ho chiesto alla biblioteca come si costruisce.`, 'biblioteca') }
  else if (s.k === 'meet') parla(a.id, `Con ${C.abitanti.find(x => x.id === s.chi)?.nome} abbiamo smontato il motivo «${motivo}»: ci vogliono ${M.str.map(x => STRUMENTI[x] ?? x).join(', ')}. Sulla carta torna, adesso va fatto tornare davvero.`, 'bottega')
  else if (s.ogg === 'banco') { (Cx.officina ??= { richieste: [], esiti: [], tenuti: [] }).richieste.push({ autore: a.nome, scopo: `il motivo «${motivo}»`, strumenti: M.str, modo: 'zero', giorno: C.giorno }); (V.ab[a.id].costruiti ??= []).push(motivo); parla(a.id, `In officina ho messo insieme il generatore del motivo «${motivo}», con ${M.str.map(x => STRUMENTI[x] ?? x).join(', ')}. Se regge, entra tra gli attrezzi di tutti.`, 'bottega') }
  else { const L = luogoDi(V, s.luogo); if (L) { const G: Gesto = { chi: a.id, verbo: 'stende', strumento: 'motivo:' + motivo, supporto: L.tipo === 'sala' ? 'aria' : 'suolo', luogo: L.id, q: L.q, x: L.x, y: L.y, parola: motivo, colore: PALETTE[C.giorno % PALETTE.length], testo: `Ho steso il motivo «${motivo}» che abbiamo costruito ${L.tipo === 'sala' ? 'su un piano nuovo' : 'per terra'}, ${a_(L.nome)}. È venuto quasi come nel libro, e il quasi è la parte nostra.`, h: s.h }
    ;(V.gesti ??= []).push(G); parla(a.id, G.testo, faseDi(L)); const v = V.ab[a.id]; v.letti = (v.letti ?? []).filter(x => x !== motivo) } }
}
// un progetto riuscito lascia la sua cosa
function compi(V: Vita, C: Citta, a: Abitante, p: Progetto, r: () => number, tav: (id: string) => string[], parla: (chi: string, t: string, f?: Cella) => void) {
  const v = V.ab[a.id], ultimo = p.passi.at(-1)!, L = luogoDi(V, ultimo.luogo) ?? luogoDi(V, 'piazza')!
  nota(v, V.giorno, `ce l'ho fatta: ${p.label}`, 'progetto', 0.8, p.con, L.id)
  const T: Record<string, Traccia> = { serie: 'opera', insieme: 'opera', orto: 'pianta', vestito: 'capo', muro: 'scritta', festa: 'festa' }
  const tipo = T[p.tipo]; if (tipo) { const t = lascia(V, tipo, L, p.con ? [a.id, p.con] : [a.id], p.int, pick(r, tav(a.id)), r); t.volte += 2; t.nome = p.label }
  const bNome = C.abitanti.find(x => x.id === p.con)?.nome ?? '', detto = dice(a, p.tipo, { b: bNome, dove: a_(L.nome), label: p.label }, r)
  if (detto) parla(a.id, detto, faseDi(L))
  if (p.tipo === 'vestito') (a as Abitante & { capoNuovo?: number }).capoNuovo = V.giorno
  // la serie e l'opera a più mani diventano una tavola vera: una commissione in bottega, con le mani di chi l'ha fatta
  if (p.tipo === 'serie' || p.tipo === 'insieme' || p.tipo === 'ricreare') {
    const B = C.abitanti.find(x => x.id === p.con), Cb = C as Citta & { bottega?: import('./sospese').Commissione[] }
    const fam: Record<string, string> = { vetri: 'luce', torchio: 'grana', forbici: 'taglia', cavalletto: 'materia', scavo: 'fondo', telescopio: 'shader', simulatore: 'shader', orto: 'semina', leggio: 'scrivi', muro: 'scrivi', banco: 'geometria', sentiero: 'traccia', telaio: 'pattern', scaffali: 'ripeti' }
    const sts = [...new Set([...(p.tipo === 'ricreare' ? MOTIVI[(p.label.match(/«(.+)»/)?.[1] ?? '')]?.str ?? [] : []), ...(p.passi.map(x => fam[x.ogg ?? '']).filter(Boolean) as string[]), ...[a, B].filter(Boolean).flatMap(x => Object.keys(x!.interessi).filter(k => k.startsWith('m:')).map(k => k.slice(2)))])]
    const arg = p.tipo === 'ricreare' ? (p.label.match(/«(.+)»/)?.[1] ?? '') : Object.entries(v.argomenti).filter(([w]) => !B || (V.ab[B.id]?.argomenti[w] ?? 0) > 0).sort((x, y) => y[1] - x[1])[0]?.[0] ?? Object.entries(v.argomenti).sort((x, y) => y[1] - x[1])[0]?.[0]
    if (sts.length && arg && !(Cb.bottega ??= []).some(c => c.stato === 'in attesa' && c.giorno === C.giorno)) {
      Cb.bottega.push({ id: `v${C.giorno}.${Cb.bottega.length}`, giorno: C.giorno, autore: a.id, nome: a.nome, con: B?.nome, parola: arg, strumenti: sts.slice(0, 6), perche: `nata ${a_(L.nome)}: ${p.label}`, stato: 'in attesa' })
      parla(a.id, L.id === 'bottega' ? `Quello che abbiamo fatto qui diventa un'opera su «${arg}».` : `Quello che abbiamo fatto ${a_(L.nome)} lo porto in bottega: un'opera su «${arg}».`, 'bottega')
    }
  }
}
// i cicli di ripetizione: quello che si ripete si consolida e diventa città
function consolida(V: Vita, C: Citta, parla: (chi: string, t: string, f?: Cella) => void, r: () => number) {
  for (const t of V.tracce) {
    // una panchina frequentata da molti diventa un luogo con un nome, dato da chi ci passa di più
    if (t.tipo === 'incontro' && t.volte >= 40 && t.chi.length >= 5 && !t.nome) { const L = luogoDi(V, t.luogo)!; if (L.tipo !== 'confine' && L.tipo !== 'piazza') continue
      const chi = t.chi[0], nome = `la piazzetta ${di_(C.abitanti.find(a => a.id === chi)?.nome ?? chi)}`; t.nome = nome
      V.luoghi.push({ id: 'piazzetta:' + t.id, tipo: 'piazza', nome, x: t.x + 14, y: t.y + 8, nato: V.giorno, chi }); parla(chi, dice(C.abitanti.find(a => a.id === chi) ?? C.abitanti[0], 'piazzetta', { dove: a_(L.nome), nome }, r)) }
    // un orto curato per tanti giorni diventa giardino
    if (t.tipo === 'pianta' && t.volte >= 12 && !t.nome) { t.nome = 'giardino'; parla(t.chi[0], dice(C.abitanti.find(a => a.id === t.chi[0]) ?? C.abitanti[0], 'giardino', { dove: a_(luogoDi(V, t.luogo)?.nome ?? '') }, r)) }
    // le scritte sullo stesso muro si stratificano: dopo tante, il muro è di tutti
    if (t.tipo === 'scritta' && t.volte >= 6 && t.chi.length >= 3 && !t.nome) { t.nome = 'il muro di tutti'; parla(t.chi.at(-1)!, dice(C.abitanti.find(a => a.id === t.chi.at(-1)) ?? C.abitanti[0], 'muroTutti', { dove: luogoDi(V, t.luogo)?.nome ?? '' }, r)) }
  }
  // i sentieri che nessuno fa più si richiudono piano
  for (const k of Object.keys(V.vie)) { V.vie[k] *= 0.97; if (V.vie[k] < 0.5) delete V.vie[k] }
}

/** per il sito: quello che serve a disegnare la vita (luoghi, tracce, vie, e la giornata di ciascuno) */
export function vitaPerIlSito(C: Citta & { vita?: Vita }) {
  const V = C.vita; if (!V) return null
  const nomeDi = (id: string) => C.abitanti.find(a => a.id === id)?.nome ?? V.popolo?.find(a => a.id === id)?.nome ?? id
  return {
    raccolte: raccoltePerIlSito(V.raccolte, nomeDi),
    biblioteca: bibliotecaPerIlSito(V.biblioteca),
    popolo: (V.popolo ?? []).map(a => ({ id: a.id, nome: a.nome, tipo: a.tipo, carica: a.carica, carattere: a.carattere, vesti: a.vesti, fem: a.fem, casa: a.casa })),
    conversazioni: (V.conversazioni ?? []).filter(c => c.g >= (V.giorno ?? 0) - 1).slice(-160),
    luoghi: V.luoghi, tracce: V.tracce, gesti: (V.gesti ?? []).map(g => ({ chi: g.chi, testo: g.testo, luogo: g.luogo })), vie: Object.entries(V.vie).filter(([, n]) => n >= 1).map(([k, n]) => [...k.split('>'), +n.toFixed(1)]), cronaca: V.cronaca.slice(-20),
    ab: Object.fromEntries(Object.entries(V.ab).map(([id, v]) => [id, {
      bisogni: Object.fromEntries(Object.entries(v.bisogni).map(([k, x]) => [k, +x.toFixed(2)])), saperi: Object.fromEntries(Object.entries(v.saperi ?? {}).sort((x, y) => y[1] - x[1]).map(([k, x]) => [k, +x.toFixed(2)])), interessi: Object.keys(v.interessi).map(k => INTERESSI[k as Interesse]),
      amici: Object.entries(v.rel).filter(([, x]) => x.aff > 0.35).sort((a, b) => b[1].aff - a[1].aff).slice(0, 5).map(([k]) => k),
      rivali: Object.entries(v.rel).filter(([, x]) => x.aff < -0.1).map(([k]) => k), progetti: v.progetti.slice(-4).map(p => ({ label: p.label, stato: p.stato, passo: p.passi.filter(x => x.fatto).length + '/' + p.passi.length })),
      pensiero: v.pensiero, diario: v.diario.slice(-5).map(d => `giorno ${d.g} · ${d.testo}`), oggi: v.oggi,
      mano: manoPerIlSito(v.mano),
      corpo: corpoPerIlSito(v.corpo, nomeDi, k => (k === 'programma' ? 'seguire la giornata' : k.startsWith('motivo:') ? `stendere il motivo «${k.slice(7)}»` : OGG[k]?.fa ?? k)),
    }])),
    aria: Object.fromEntries(Object.entries(V.aria ?? {}).filter(([, a]) => a.some(x => x > 0.05)).map(([k, a]) => [k, Object.fromEntries(['calma', 'tensione', 'euforia', 'bellezza'].map((n, i) => [n, +a[i].toFixed(2)]))])),
  }
}
