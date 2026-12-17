/**
 * I generatori, uno per uno, come li vede chi usa il software: un nome che dice cosa viene fuori, a cosa serve,
 * e la piccola catena di passi della bottega che lo fa (di solito un fondo, il generatore e a volte una rifinitura).
 * Il pannello li mostra come schede con l'anteprima; chi vuole di più li apre nell'editor a passi («Combina»).
 * Le «combinazioni pronte» sono pattern già disposti e rifiniti: più passi messi insieme che funzionano bene.
 * Ogni generatore fa anche un elemento solo, senza fondo, da mettere dentro una tavola (un albero, un pattern, un fregio).
 */
import type { Catena } from './motore'
import { FAMIGLIE, PIASTRELLE, type OpzioniOrnato } from '@/lib/ornato'
import { DISPOSIZIONE_DI } from '@/lib/ornato/infinito'

export interface Generatore {
  id: string
  nome: string
  /** a cosa serve, in una riga */
  serve: string
  /** i passi della bottega (vuota per gli ornamenti, che si disegnano da sé) */
  catena: Catena
  /** è un ornamento: una piastrella ricostruita, con le sue scelte di partenza */
  ornato?: Partial<OpzioniOrnato>
  /** chiede le parole (strumenti di testo) */
  parole?: boolean
  /** è un elemento da mettere dentro una tavola: si apre «senza fondo» (si può sempre rimettere) */
  solo?: boolean
}
export interface GruppoGeneratori { id: string; nome: string; serve: string; voci: Generatore[]; /** si apre a richiesta, sotto gli altri */ altri?: boolean }

const c = (...tools: string[]): Catena => ({ passi: tools.map(tool => ({ tool, seme: 0, p: {} })) })
/** un passo con alcune regolazioni fisse (le altre restano al caso) */
const con = (catena: Catena, tool: string, forza: Record<string, unknown>): Catena => ({ passi: catena.passi.map(x => (x.tool === tool ? { ...x, forza: { ...x.forza, ...forza } } : x)) })
/** un motivo piccolo da ripetere: una forma geometrica al centro */
const MOTIVO = { size: 0.16, stroke: 7, x: 0.5, y: 0.5, alpha: 1, blend: 'source-over' }
/** una sagoma piena al centro, da trasformare */
const SAGOMA = { shape: 'cerchio', fill: true, size: 0.5, x: 0.5, y: 0.5, alpha: 1, blend: 'source-over' }
/** una cornice a fregio: il motivo ripetuto lungo i bordi, nel posto dato */
const fregio = (posto: string, motivo: Catena = con(c('geometria'), 'geometria', MOTIVO)): Catena =>
  con({ passi: [...motivo.passi, { tool: 'ornato', seme: 0, p: {} }] }, 'ornato', { sistema: 'fregio', posto, sostituisci: true, alpha: 1, traliccio: false })
/** una trasformazione mostrata su una sagoma (o su un pattern e una sagoma, se ne servono due) */
const su = (tool: string, due = false): Catena => con(c(...(due ? ['pattern'] : ['fondo']), 'geometria', tool), 'geometria', SAGOMA)

const SERVE_FAMIGLIA: Record<string, string> = {
  rosone: 'Anelli di petali, perline, intrecci e doppi fili attorno a un centro.',
  palmetta: 'Un ventaglio di petali su una base a doppia voluta, con calice e arco a lira.',
  girale: 'Uno stelo che ondeggia e a ogni onda si avvolge in un viticcio: il fregio classico.',
  candelabra: 'Uno stelo che sale con rami a ricciolo, foglie e un medaglione.',
  stella: 'Stelle annidate, poligoni e riempitivi: la geometria moresca e bizantina.',
  frusta: 'Volute lunghe che girano attorno al centro, come nel liberty.',
  medaglione: 'Un rosone chiuso in una cornice, con le volute negli angoli.',
  arabesco: 'Volute specchiate in due o in quattro, con petali dove si incontrano.',
}
/** un ornamento: nessun passo, la piastrella e le sue scelte */
const orn = (id: string, nome: string, serve: string, o: Partial<OpzioniOrnato>, solo = true): Generatore => ({ id, nome, serve, catena: { passi: [] }, ornato: o, solo })

export const GRUPPI_GENERATORI: GruppoGeneratori[] = [
  { id: 'infiniti', nome: 'Ornamenti infiniti', serve: 'Ogni seme compone un ornamento nuovo, mai visto: sfoglia le altre versioni sotto l’anteprima e alza il dettaglio per più anelli, rami e perline.', voci: [
    orn('orn-infinito', 'Ornamento infinito', 'Ogni seme un ornamento nuovo, di una famiglia a caso.', { cella: 'infinito', disposizione: 'solo', dettaglio: 3 }),
    ...FAMIGLIE.filter(([id]) => id).map(([id, nome]) => orn(`inf-${id}`, nome, SERVE_FAMIGLIA[id] ?? '', { cella: 'infinito', famiglia: id, dettaglio: 3, disposizione: DISPOSIZIONE_DI[id] as OpzioniOrnato['disposizione'], perRiga: id === 'girale' ? 3 : 3 }, DISPOSIZIONE_DI[id] !== 'griglia')),
  ] },
  { id: 'ornamenti', nome: 'Ornamenti e rosoni', serve: 'Le piastrelle ricostruite dalle tavole degli ornamenti: tratto continuo, da illustrazione. Ognuna si dispone, si gira, si colora e si combina.', voci:
    PIASTRELLE.filter(p => p.id !== 'infinito').map(p => orn(`orn-${p.id}`, p.nome, p.serve, { cella: p.id, disposizione: p.disposizione, ...(p.perRiga ? { perRiga: p.perRiga } : {}) }, p.disposizione === 'solo' || p.disposizione === 'fregio')) },
  { id: 'ornamenti-composti', nome: 'Ornamenti già disposti', serve: 'Piastrelle messe in cornice, a scacchi, combinate fra loro: pronte da usare o da cambiare.', voci: [
    orn('orn-cornice-palmette', 'Cornice di palmette', 'Palmette tutt’attorno, rivolte verso l’esterno.', { cella: 'palmetta', disposizione: 'cornice', perRiga: 6 }),
    orn('orn-cornice-girali', 'Cornice di girali', 'Il girale che corre lungo i quattro lati.', { cella: 'girale', disposizione: 'cornice', perRiga: 7 }),
    orn('orn-fregio-spirali', 'Fregio di spirali', 'Spirali greche in fila, sopra e sotto.', { cella: 'spirali_greche', disposizione: 'fregio', perRiga: 5 }),
    orn('orn-rosoni-griglia', 'Rosoni a griglia', 'Rosoni fatti dal seme, ripetuti, a due colori.', { cella: 'rosone', disposizione: 'griglia', perRiga: 4, colore: 'parti' }, false),
    orn('orn-acanto-scacchi', 'Acanto a scacchi', 'Foglie d’acanto specchiate, a due colori come una scacchiera.', { cella: 'acanto', disposizione: 'griglia', perRiga: 4, gruppo: 'pmm', colore: 'scacchi' }, false),
    orn('orn-palmette-mattoni', 'Palmette inclinate', 'Palmette greche a file sfalsate, girate e a righe di due colori.', { cella: 'palmetta_greca', disposizione: 'mattoni', perRiga: 5, rotazione: 30, colore: 'righe' }, false),
    orn('orn-stelle-palmette', 'Stelle con palmette', 'Le stelle bizantine con una palmetta dentro ognuna.', { cella: 'bizantino_stelle', disposizione: 'griglia', perRiga: 4, aggiungi: 'palmetta_greca', parti: 'centro', colore: 'parti' }, false),
    orn('orn-nuvole-esagoni', 'Nuvole a nido d’ape', 'Nuvole che girano di un sesto da una cella all’altra.', { cella: 'nuvola_ruyi', disposizione: 'esagoni', perRiga: 5, gruppo: 'p6' }, false),
    orn('orn-candelabro-filo', 'Candelabro a doppio filo', 'Il candelabro disegnato solo con il contorno, come nelle tavole incise.', { cella: 'candelabro', disposizione: 'solo', tratto: 'contorno', spessore: 1.4 }),
  ] },
  { id: 'natura', nome: 'Natura che cresce', serve: 'Forme che crescono da sole, come in natura.', voci: [
    { id: 'muffa', nome: 'Muffa', serve: 'Macchie che si allargano e si toccano, come la muffa su un muro.', catena: c('fondo', 'muffa'), solo: true },
    { id: 'albero', nome: 'Albero', serve: 'Rami che si dividono e crescono come un albero vero.', catena: c('fondo', 'albero'), solo: true },
  ] },
  { id: 'natura-altre', nome: 'Altre forme naturali', serve: 'Cristalli, rocce e bolle.', altri: true, voci: [
    { id: 'cristallo', nome: 'Cristallo', serve: 'Un cristallo a facce che cresce da un punto.', catena: c('fondo', 'cristallo'), solo: true },
    { id: 'roccia', nome: 'Roccia e neve', serve: 'Granito visto al microscopio, un fiocco di neve, strati di terra.', catena: c('roccia') },
    { id: 'bolle', nome: 'Bolle', serve: 'Bolle e celle che si spingono una contro l’altra.', catena: c('fondo', 'camera'), solo: true },
  ] },
  { id: 'linee', nome: 'Linee e movimento', serve: 'Segni che seguono una corrente o un giro.', altri: true, voci: [
    { id: 'flusso', nome: 'Campo di flusso', serve: 'Migliaia di linee che seguono una corrente invisibile.', catena: c('fondo', 'flusso') },
    { id: 'fourier', nome: 'Cerchi che disegnano', serve: 'Un disegno tracciato da cerchi che girano uno dentro l’altro.', catena: c('fondo', 'epicicli'), solo: true },
    { id: 'pennellate', nome: 'Pennellate', serve: 'Segni di pennello fatti a mano, con il loro ritmo.', catena: c('fondo', 'traccia'), solo: true },
  ] },
  { id: 'pattern', nome: 'Pattern', serve: 'Un motivo che si ripete su tutto il foglio.', altri: true, voci: [
    { id: 'pattern', nome: 'Pattern', serve: 'Righe, quadretti, pois, onde: un motivo che riempie il foglio.', catena: c('pattern') },
    { id: 'infinito', nome: 'Pattern infinito', serve: 'Un motivo diverso ogni volta, preso da una biblioteca di regole.', catena: c('universo') },
    { id: 'ornato', nome: 'Ornato', serve: 'Una forma ripetuta a griglia, come una carta da parati.', catena: c('fondo', 'geometria', 'ornato') },
    { id: 'caleido', nome: 'Caleidoscopio', serve: 'Il disegno si specchia in spicchi, come in un caleidoscopio.', catena: c('pattern', 'caleido') },
    { id: 'tasselli', nome: 'Tasselli', serve: 'Il foglio diviso in tessere che mescolano due disegni.', catena: c('pattern', 'geometria', 'tasselli') },
  ] },
  { id: 'cornici', nome: 'Cornici e fregi', serve: 'Un motivo ripetuto lungo i bordi: una cornice da mettere attorno o dentro una tavola.', altri: true, voci: [
    { id: 'cornice', nome: 'Cornice a fregio', serve: 'Un motivo che gira tutt’attorno al foglio, come una cornice.', catena: fregio('cornice'), solo: true },
    { id: 'cornice-pattern', nome: 'Pattern in cornice', serve: 'Un pattern disposto lungo una cornice tutt’attorno.', catena: fregio('cornice', c('pattern')), solo: true },
    { id: 'fregio-testa-piede', nome: 'Fregio sopra e sotto', serve: 'Due fasce decorate, in alto e in basso.', catena: fregio('testa+piede'), solo: true },
    { id: 'fregio-lati', nome: 'Fregio ai lati', serve: 'Due fasce decorate, a sinistra e a destra.', catena: fregio('ai lati'), solo: true },
    { id: 'fascia', nome: 'Fascia decorata', serve: 'Una fascia con il motivo ripetuto, a metà foglio.', catena: fregio('fascia'), solo: true },
  ] },
  { id: 'disposti', nome: 'Motivi disposti', serve: 'Una forma ripetuta secondo una regola: mattoni, squame, rombi, sparsa.', altri: true, voci: [
    { id: 'mattoni', nome: 'A mattoni', serve: 'Il motivo ripetuto a file sfalsate, come i mattoni.', catena: con(con(c('geometria', 'ornato'), 'geometria', MOTIVO), 'ornato', { sistema: 'mattone', sostituisci: true, alpha: 1 }), solo: true },
    { id: 'squame', nome: 'A squame', serve: 'Il motivo ripetuto a squame, come la pelle di un pesce.', catena: con(con(c('geometria', 'ornato'), 'geometria', MOTIVO), 'ornato', { sistema: 'squame', sostituisci: true, alpha: 1 }), solo: true },
    { id: 'rombi', nome: 'A rombi', serve: 'Il motivo ripetuto su una griglia di rombi.', catena: con(con(c('geometria', 'ornato'), 'geometria', MOTIVO), 'ornato', { sistema: 'diamante', sostituisci: true, alpha: 1 }), solo: true },
    { id: 'sparso', nome: 'Sparso', serve: 'Il motivo sparso sul foglio, senza una fila che si veda.', catena: con(con(c('geometria', 'ornato'), 'geometria', MOTIVO), 'ornato', { sistema: 'spolvero', sostituisci: true, alpha: 1 }), solo: true },
  ] },
  { id: 'composti', nome: 'Pattern già composti', serve: 'Più passi già messi insieme e rifiniti: pronti da usare.', altri: true, voci: [
    { id: 'ornato-grana', nome: 'Carta da parati', serve: 'Un ornato sopra un pattern, con la grana della stampa.', catena: c('pattern', 'geometria', 'ornato', 'grana') },
    { id: 'tessuto', nome: 'Tessuto a retino', serve: 'Un pattern stampato a puntini, come un tessuto serigrafato.', catena: c('pattern', 'retino', 'grana') },
    { id: 'caleido-flussi', nome: 'Caleidoscopio di correnti', serve: 'Linee di flusso specchiate in un caleidoscopio.', catena: c('fondo', 'flusso', 'caleido') },
    { id: 'cristalli-ripetuti', nome: 'Cristalli in fila', serve: 'Un cristallo ripetuto in più copie sul foglio.', catena: c('fondo', 'cristallo', 'ripeti') },
    { id: 'infinito-duotono', nome: 'Pattern a due colori', serve: 'Un pattern infinito stampato in due soli colori.', catena: c('universo', 'duotono') },
    { id: 'muffa-grana', nome: 'Muro antico', serve: 'Muffa con la grana: un muro vecchio e vissuto.', catena: c('fondo', 'muffa', 'grana') },
    { id: 'albero-luce', nome: 'Albero fotografico', serve: 'Un albero con un look da fotografia e la grana.', catena: c('fondo', 'albero', 'luce', 'grana') },
  ] },
  { id: 'spazio', nome: 'Spazio e luce', serve: 'Cieli, stelle, particelle, colore che si muove.', altri: true, voci: [
    { id: 'cosmo', nome: 'Cosmo', serve: 'Una galassia, un campo di stelle o una rete di punti.', catena: c('cosmo', 'grana') },
    { id: 'atomi', nome: 'Atomi', serve: 'Nuclei e orbite, come in un disegno di fisica.', catena: c('fondo', 'atomi'), solo: true },
    { id: 'onde', nome: 'Colore che si muove', serve: 'Onde, celle o anelli di colore disegnati dal codice.', catena: c('shader') },
  ] },
  { id: 'forme', nome: 'Forme e parole', serve: 'Forme geometriche e parole usate come immagine.', altri: true, voci: [
    { id: 'forma', nome: 'Forma geometrica', serve: 'Un cerchio, un arco, una croce o un rettangolo grande, disegnato con la geometria.', catena: con(c('fondo', 'geometria'), 'geometria', { x: 0.5, y: 0.5, size: 0.6, stroke: 14, alpha: 1, blend: 'source-over' }), solo: true },
    { id: 'parola', nome: 'Parola come immagine', serve: 'Una tua parola grande, usata come una forma.', catena: con(c('fondo', 'tipografia'), 'tipografia', { modo: 'gigante', blend: 'source-over' }), parole: true, solo: true },
  ] },
  { id: 'trasforma', nome: 'Trasforma un disegno', serve: 'Gli strumenti che cambiano un disegno: qui li vedi su una forma, poi li usi sui tuoi passi.', altri: true, voci: [
    { id: 't-particelle', nome: 'Nuvola di particelle', serve: 'Il disegno si sfalda in migliaia di puntini.', catena: su('particelle'), solo: true },
    { id: 't-sciame', nome: 'Sciame di pixel', serve: 'I pixel del disegno volano via come uno sciame.', catena: su('sciame') },
    { id: 't-ombra', nome: 'Ombra ed estrusione', serve: 'Il disegno prende spessore e fa ombra, come un oggetto.', catena: su('ombra'), solo: true },
    { id: 't-luce3d', nome: 'Luce di scena', serve: 'Una luce che illumina il disegno come su un palco.', catena: su('luce3d') },
    { id: 't-deforma', nome: 'Deformazione', serve: 'Il disegno ondeggia, si torce o scorre.', catena: su('deforma'), solo: true },
    { id: 't-sfasa', nome: 'Fuori registro', serve: 'I colori scivolano un po’ fuori posto, come una stampa sbagliata.', catena: su('sfasa') },
    { id: 't-affettatore', nome: 'Affettatore', serve: 'Il disegno tagliato a fette e spostato.', catena: su('affettatore') },
    { id: 't-stiro', nome: 'Pixel stirati', serve: 'Una riga di pixel tirata fino al bordo.', catena: su('stiro') },
    { id: 't-mosaico', nome: 'Mosaico di segni', serve: 'Il disegno rifatto con tanti piccoli segni.', catena: su('mosaico') },
    { id: 't-dither', nome: 'Dither a due colori', serve: 'Il disegno fatto di puntini in due colori, come un vecchio computer.', catena: su('dither') },
    { id: 't-colata', nome: 'Colata di luce', serve: 'Il colore cola giù dal disegno.', catena: su('colata') },
    { id: 't-vetro', nome: 'Vetro lavorato', serve: 'Il disegno visto attraverso un vetro a righe o a bolle.', catena: su('vetro') },
    { id: 't-acqua', nome: 'Acqua', serve: 'Il disegno che si riflette e trema come nell’acqua.', catena: su('acqua', true) },
    { id: 't-tratteggio', nome: 'Tratteggio da incisione', serve: 'Le ombre rifatte a righe, come in una vecchia incisione.', catena: su('tratteggio', true) },
    { id: 't-disponi', nome: 'Disposizione', serve: 'Il disegno spostato e messo in un altro posto del foglio.', catena: su('disponi'), solo: true },
    { id: 't-texture', nome: 'Texture', serve: 'Una pelle dalla libreria (carta, fibra, griglia…) sopra il disegno.', catena: su('texture') },
    { id: 't-filtro', nome: 'Filtro', serve: 'Uno dei filtri del software, provato sul disegno.', catena: su('filtro') },
    { id: 't-effetto', nome: 'Effetto', serve: 'Un effetto sul disegno: sfocatura, luce, colore.', catena: su('materia') },
  ] },
]

export const TUTTI_I_GENERATORI = GRUPPI_GENERATORI.flatMap(g => g.voci)
export const generatoreDi = (id: string) => TUTTI_I_GENERATORI.find(g => g.id === id)
