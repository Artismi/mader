/**
 * I generatori, uno per uno, come li vede chi usa il software: un nome che dice cosa viene fuori, a cosa serve,
 * e la piccola catena di passi della bottega che lo fa (di solito un fondo, il generatore e a volte una rifinitura).
 * Il pannello li mostra come schede con l'anteprima; chi vuole di più li apre nell'editor a passi («Combina»).
 * Le «combinazioni pronte» sono pattern già disposti e rifiniti: più passi messi insieme che funzionano bene.
 */
import type { Catena } from './motore'

export interface Generatore {
  id: string
  nome: string
  /** a cosa serve, in una riga */
  serve: string
  catena: Catena
  /** chiede le parole (strumenti di testo) */
  parole?: boolean
}
export interface GruppoGeneratori { id: string; nome: string; serve: string; voci: Generatore[] }

const c = (...tools: string[]): Catena => ({ passi: tools.map(tool => ({ tool, seme: 0, p: {} })) })
/** un passo con alcune regolazioni fisse (le altre restano al caso) */
const con = (catena: Catena, tool: string, forza: Record<string, unknown>): Catena => ({ passi: catena.passi.map(x => (x.tool === tool ? { ...x, forza } : x)) })

export const GRUPPI_GENERATORI: GruppoGeneratori[] = [
  { id: 'natura', nome: 'Natura che cresce', serve: 'Forme che crescono da sole, come in natura.', voci: [
    { id: 'muffa', nome: 'Muffa', serve: 'Macchie che si allargano e si toccano, come la muffa su un muro.', catena: c('fondo', 'muffa') },
    { id: 'albero', nome: 'Albero', serve: 'Rami che si dividono e crescono come un albero vero.', catena: c('fondo', 'albero') },
    { id: 'cristallo', nome: 'Cristallo', serve: 'Un cristallo a facce che cresce da un punto.', catena: c('fondo', 'cristallo') },
    { id: 'roccia', nome: 'Roccia e neve', serve: 'Granito visto al microscopio, un fiocco di neve, strati di terra.', catena: c('roccia') },
    { id: 'bolle', nome: 'Bolle', serve: 'Bolle e celle che si spingono una contro l’altra.', catena: c('fondo', 'camera') },
  ] },
  { id: 'linee', nome: 'Linee e movimento', serve: 'Segni che seguono una corrente o un giro.', voci: [
    { id: 'flusso', nome: 'Campo di flusso', serve: 'Migliaia di linee che seguono una corrente invisibile.', catena: c('fondo', 'flusso') },
    { id: 'fourier', nome: 'Cerchi che disegnano', serve: 'Un disegno tracciato da cerchi che girano uno dentro l’altro.', catena: c('fondo', 'epicicli') },
    { id: 'pennellate', nome: 'Pennellate', serve: 'Segni di pennello fatti a mano, con il loro ritmo.', catena: c('fondo', 'traccia') },
  ] },
  { id: 'pattern', nome: 'Pattern', serve: 'Un motivo che si ripete su tutto il foglio.', voci: [
    { id: 'pattern', nome: 'Pattern', serve: 'Righe, quadretti, pois, onde: un motivo che riempie il foglio.', catena: c('pattern') },
    { id: 'infinito', nome: 'Pattern infinito', serve: 'Un motivo diverso ogni volta, preso da una biblioteca di regole.', catena: c('universo') },
    { id: 'ornato', nome: 'Ornato', serve: 'Una forma ripetuta a griglia, come una carta da parati.', catena: c('fondo', 'geometria', 'ornato') },
    { id: 'caleido', nome: 'Caleidoscopio', serve: 'Il disegno si specchia in spicchi, come in un caleidoscopio.', catena: c('pattern', 'caleido') },
    { id: 'tasselli', nome: 'Tasselli', serve: 'Il foglio diviso in tessere che mescolano due disegni.', catena: c('pattern', 'geometria', 'tasselli') },
  ] },
  { id: 'composti', nome: 'Pattern già composti', serve: 'Più passi già messi insieme e rifiniti: pronti da usare.', voci: [
    { id: 'ornato-grana', nome: 'Carta da parati', serve: 'Un ornato sopra un pattern, con la grana della stampa.', catena: c('pattern', 'geometria', 'ornato', 'grana') },
    { id: 'tessuto', nome: 'Tessuto a retino', serve: 'Un pattern stampato a puntini, come un tessuto serigrafato.', catena: c('pattern', 'retino', 'grana') },
    { id: 'caleido-flussi', nome: 'Caleidoscopio di correnti', serve: 'Linee di flusso specchiate in un caleidoscopio.', catena: c('fondo', 'flusso', 'caleido') },
    { id: 'cristalli-ripetuti', nome: 'Cristalli in fila', serve: 'Un cristallo ripetuto in più copie sul foglio.', catena: c('fondo', 'cristallo', 'ripeti') },
    { id: 'infinito-duotono', nome: 'Pattern a due colori', serve: 'Un pattern infinito stampato in due soli colori.', catena: c('universo', 'duotono') },
    { id: 'muffa-grana', nome: 'Muro antico', serve: 'Muffa con la grana: un muro vecchio e vissuto.', catena: c('fondo', 'muffa', 'grana') },
    { id: 'albero-luce', nome: 'Albero fotografico', serve: 'Un albero con un look da fotografia e la grana.', catena: c('fondo', 'albero', 'luce', 'grana') },
  ] },
  { id: 'spazio', nome: 'Spazio e luce', serve: 'Cieli, stelle, particelle, colore che si muove.', voci: [
    { id: 'cosmo', nome: 'Cosmo', serve: 'Una galassia, un campo di stelle o una rete di punti.', catena: c('cosmo', 'grana') },
    { id: 'atomi', nome: 'Atomi', serve: 'Nuclei e orbite, come in un disegno di fisica.', catena: c('fondo', 'atomi') },
    { id: 'onde', nome: 'Colore che si muove', serve: 'Onde, celle o anelli di colore disegnati dal codice.', catena: c('shader') },
  ] },
  { id: 'forme', nome: 'Forme e parole', serve: 'Forme geometriche e parole usate come immagine.', voci: [
    { id: 'forma', nome: 'Forma geometrica', serve: 'Un cerchio, un arco, una croce o un rettangolo grande, disegnato con la geometria.', catena: con(c('fondo', 'geometria'), 'geometria', { x: 0.5, y: 0.5, size: 0.6, stroke: 14, alpha: 1, blend: 'source-over' }) },
    { id: 'parola', nome: 'Parola come immagine', serve: 'Una tua parola grande, usata come una forma.', catena: con(c('fondo', 'tipografia'), 'tipografia', { modo: 'gigante', blend: 'source-over' }), parole: true },
  ] },
]

export const TUTTI_I_GENERATORI = GRUPPI_GENERATORI.flatMap(g => g.voci)
export const generatoreDi = (id: string) => TUTTI_I_GENERATORI.find(g => g.id === id)
