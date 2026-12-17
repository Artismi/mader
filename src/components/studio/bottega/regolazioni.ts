/**
 * Le regolazioni dei generatori, dette a chi usa il software: un nome che si capisce, le scelte possibili (quando lo
 * strumento ne sceglie una fra poche), quale numero è un seme e quali chiavi sono interne e non si mostrano.
 * Le chiavi sono quelle che gli strumenti di `studio-agent/hands` mettono nei loro parametri.
 */
import { LOOKS } from '@/components/studio/fx/catalog'
import { CENTRI_ROSONE, FAMIGLIE, COLORI as COLORI_ORNATO, DISPOSIZIONI, FORME_PETALI, GRUPPI_ESAGONI_NOMI, GRUPPI_NOMI, PARTI, PIASTRELLE, TRATTI, type OpzioniOrnato } from '@/lib/ornato'

export type Scelte = readonly (readonly [string | number, string])[]
export interface Regola {
  nome?: string
  /** le scelte possibili: un menù invece di un campo di testo */
  scelte?: Scelte
  /** è un seme: si scrive, si sposta di uno o si tira a caso */
  seme?: boolean
  /** riferimento interno (un indirizzo, il testo preso dalle parole): non si mostra */
  nascosta?: boolean
  /** l'intervallo del cursore, quando quello calcolato dal valore non va bene */
  min?: number
  max?: number
}

const COLORE_DEL_TONO: Scelte = [['bg', 'Il colore del fondo'], ['ink', 'Il colore del disegno'], ['acc', 'Il colore di risalto']]
const COLORI_DA: Scelte = [['tono', 'I colori scelti qui sopra'], ['uno', 'Un colore solo']]
const PI = Math.PI

/** valgono per tutti gli strumenti */
const COMUNI: Record<string, Regola> = {
  seme: { nome: 'Seme del disegno', seme: true },
  seed: { nome: 'Seme del disegno', seme: true },
  use: { nome: 'Colore', scelte: COLORE_DEL_TONO },
  fondo: { nome: 'Con il suo fondo' },
  fondoColore: { nome: 'Colore del fondo' },
  sostituisci: { nome: 'Al posto del disegno di prima' },
  pieno: { nome: 'Pieno' },
  incl: { nome: 'Inclinazione' },
  rot: { nome: 'Rotazione', min: -PI, max: PI },
  testo: { nascosta: true },
}

const PER_STRUMENTO: Record<string, Record<string, Regola>> = {
  muffa: { S: { nome: 'Dettaglio', min: 200, max: 900 } },
  albero: { natura: { nome: 'Che cosa cresce', scelte: [['albero', 'Un albero'], ['radice', 'Una radice'], ['corallo', 'Un corallo'], ['rizoma', 'Un rizoma (cresce di lato)']] } },
  cristallo: { indirizzo: { nome: 'Seme della forma', seme: true }, spessore: { nome: 'Spessore del bordo' } },
  camera: { indirizzo: { nascosta: true }, spessore: { nome: 'Spessore del bordo' } },
  universo: {
    indirizzo: { nascosta: true }, fino: { nome: 'Finezza' },
    caleido: { nome: 'Specchi', scelte: [['', 'Nessuno'], ['sei', 'Sei spicchi'], ['quattro', 'Quattro spicchi'], ['specchio', 'A specchio'], ['giro', 'In giro'], ['affiancata', 'Affiancato']] },
  },
  roccia: {
    cosa: { nome: 'Che cosa', scelte: [['granito', 'Granito'], ['basalto', 'Basalto'], ['vetro', 'Vetro vulcanico'], ['neve', 'Fiocco di neve'], ['sedimento', 'Strati di terra']] },
    raffreddamento: { nome: 'Quanto in fretta si raffredda' }, T: { nome: 'Temperatura', min: 0, max: 600 }, umidita: { nome: 'Umidità' }, N: { nome: 'Dettaglio' },
    colori: { nome: 'Colori', scelte: [['veri', 'I colori veri della roccia'], ...COLORI_DA] },
  },
  flusso: { n: { nome: 'Quante linee' }, passi: { nome: 'Lunghezza delle linee' }, scala: { nome: 'Larghezza delle correnti', min: 0.001, max: 0.02 }, giro: { nome: 'Quanto girano', min: 0, max: 2 * PI }, seme: { nome: 'Variante delle correnti', min: 0, max: 1000 } },
  epicicli: { N: { nome: 'Quanti cerchi', min: 1, max: 40 }, macchina: { nome: 'Mostra i cerchi che girano' }, t: { nome: 'Fino a dove disegna' }, ruota: { nome: 'Rotazione', min: -0.5, max: 0.5 }, seme: { nome: 'Variante', min: 0, max: 1 }, cosa: { nome: 'Che cosa disegna (una parola)' } },
  traccia: { width: { nome: 'Larghezza del pennello', min: 1, max: 40 }, dry: { nome: 'Pennello secco' } },
  pattern: {
    kind: { nome: 'Motivo', scelte: [['righe', 'Righe'], ['punti', 'Pois'], ['griglia', 'Quadretti'], ['onde', 'Onde'], ['tratteggio', 'Tratteggio'], ['scacchi', 'Scacchi']] },
    step: { nome: 'Distanza', min: 4, max: 120 }, angle: { nome: 'Angolo', min: 0, max: 2 * PI }, weight: { nome: 'Spessore', min: 0.5, max: 12 },
    region: { nome: 'Dove', scelte: [['tutto', 'Su tutto il foglio'], ['sinistra', 'A sinistra'], ['destra', 'A destra'], ['alto', 'In alto'], ['basso', 'In basso'], ['centro', 'Al centro']] },
  },
  geometria: { shape: { nome: 'Forma', scelte: [['cerchio', 'Cerchio'], ['arco', 'Arco'], ['linea', 'Linea'], ['rettangolo', 'Rettangolo'], ['croce', 'Croce'], ['fascia', 'Fascia'], ['strappo', 'Strappo']] }, fill: { nome: 'Piena' } },
  ornato: {
    sistema: { nome: 'Come si dispone', scelte: [['quadrato', 'In fila, a quadrati'], ['mezzosalto', 'A mezzo salto'], ['mattone', 'A mattoni'], ['diamante', 'A rombi'], ['triangolo', 'A triangoli'], ['squame', 'A squame'], ['ogiva', 'A ogive'], ['spolvero', 'Sparso'], ['fregio', 'In una cornice (fregio)']] },
    op: { nome: 'Il motivo', scelte: [['nessuna', 'Sempre uguale'], ['ribalta', 'A specchio, uno sì e uno no'], ['gira', 'Girato di un quarto ogni volta']] },
    posto: { nome: 'Dove sta la cornice', scelte: [['cornice', 'Tutt’attorno'], ['testa', 'In alto'], ['piede', 'In basso'], ['testa+piede', 'In alto e in basso'], ['sinistra', 'A sinistra'], ['destra', 'A destra'], ['ai lati', 'Ai due lati'], ['fascia', 'Una fascia in mezzo']] },
    gruppo: { nome: 'Come si ripete nella cornice', scelte: [['p111', 'In fila'], ['p1m1', 'Specchiato sopra e sotto'], ['pm11', 'Specchiato di lato'], ['p112', 'A mezzi giri'], ['p1a1', 'A onda'], ['pma2', 'A meandro'], ['pmm2', 'A specchi (cornice classica)']] },
    passo: { nome: 'Distanza fra le copie', min: 0.04, max: 0.5 }, scala: { nome: 'Grandezza del motivo' }, traliccio: { nome: 'Mostra la griglia sotto' },
    filetti: { nome: 'Righe sottili ai bordi' }, alto: { nome: 'Altezza della cornice', min: 0.02, max: 0.25 },
  },
  caleido: { spicchi: { nome: 'Spicchi', scelte: [[4, '4'], [6, '6'], [8, '8'], [12, '12']] } },
  tasselli: { nx: { nome: 'Colonne', min: 1, max: 12 }, ny: { nome: 'Righe', min: 1, max: 12 } },
  tipografia: {
    modo: { nome: 'Come', scelte: [['gigante', 'Gigante'], ['tessitura', 'Ripetuta come una trama'], ['barra', 'Su una barra'], ['colonna', 'In colonna']] },
    face: { nome: 'Carattere', scelte: [['condensato', 'Stretto'], ['espanso', 'Largo'], ['grotesk', 'Bastoni'], ['bodoni', 'Elegante con grazie'], ['gotico', 'Gotico'], ['mono', 'Macchina da scrivere']] },
    barra: { nome: 'Colore della barra' },
  },
  retino: { passo: { nome: 'Grandezza dei puntini', min: 3, max: 40 }, angolo: { nome: 'Angolo', scelte: [[0, '0°'], [15, '15°'], [45, '45°'], [75, '75°']] } },
  ripeti: { n: { nome: 'Quante copie', min: 1, max: 20 }, dx: { nome: 'Sposta di lato', min: -0.2, max: 0.2 }, dy: { nome: 'Sposta in giù', min: -0.2, max: 0.2 }, dscale: { nome: 'Ogni copia più piccola', min: 0.5, max: 1.2 }, drot: { nome: 'Ogni copia gira', min: -0.6, max: 0.6 }, fade: { nome: 'Le copie sfumano' } },
  duotono: { a: { nome: 'Colore scuro' }, b: { nome: 'Colore chiaro' }, soglia: { nome: 'Solo due colori netti' } },
  grana: { size: { nome: 'Grandezza del grano', min: 0.5, max: 4 } },
  luce: { look: { nome: 'Aspetto', scelte: LOOKS.map(l => [l.id, l.label] as const) }, amount: { nome: 'Intensità', min: 0, max: 100 } },
  cosmo: {
    ripresa: { nome: 'Che cosa', scelte: [['ragnatela', 'La ragnatela delle galassie'], ['rete', 'La rete cosmica'], ['galassia', 'Una galassia'], ['stelle', 'Un campo di stelle'], ['sistema', 'Un sistema di pianeti']] },
    cosmo: { nome: 'Seme del cielo', seme: true }, galassia: { nome: 'Seme della galassia', seme: true }, stella: { nome: 'Seme della stella', seme: true },
    colori: { nome: 'Colori', scelte: [['veri', 'I colori veri'], ...COLORI_DA] }, getto: { nome: 'Con il getto di luce' }, px: { nome: 'Getto, da sinistra' }, py: { nome: 'Getto, dall’alto' },
  },
  atomi: {
    scena: { nome: 'Che cosa', scelte: [['acqua', 'Acqua'], ['cristallo', 'Un cristallo'], ['bagnato', 'Un cristallo bagnato']] },
    minerale: { nome: 'Minerale', scelte: [['salgemma', 'Sale'], ['quarzo', 'Quarzo'], ['ghiaccio', 'Ghiaccio']] },
    modo: { nome: 'Come si disegnano', scelte: [['sfere', 'Sfere'], ['bastoncini', 'Bastoncini'], ['legami', 'Legami'], ['punti', 'Punti']] },
    colori: { nome: 'Colori', scelte: [['elementi', 'Un colore per elemento'], ...COLORI_DA] }, lato: { nome: 'Quanto è grande il pezzo', min: 1, max: 6 },
  },
  shader: { time: { nome: 'Momento', min: 0, max: 60 }, seed: { nome: 'Variante', min: 0, max: 1 } },
}

/** la regola di una chiave per uno strumento; un seme vale solo se è un numero intero */
export function regolaDi(tool: string, k: string, v: unknown): Regola {
  const r = { ...COMUNI[k], ...PER_STRUMENTO[tool]?.[k] }
  if (r.seme && !(typeof v === 'number' && Number.isInteger(v))) delete r.seme
  return r
}

/* ─── gli ornamenti (piastrelle ricostruite, `lib/ornato`): le regolazioni, a gruppi ─── */

export interface RegolaOrnato {
  k: keyof OpzioniOrnato
  nome: string
  scelte?: Scelte
  min?: number
  max?: number
  passo?: number
  /** si mostra solo quando serve */
  quando?: (o: OpzioniOrnato) => boolean
  /** come si legge il numero */
  unita?: string
}
const conGriglia = (o: OpzioniOrnato) => o.disposizione !== 'solo' && o.disposizione !== 'tavola'
export const REGOLE_ORNATO: { gruppo: string; regole: RegolaOrnato[] }[] = [
  { gruppo: 'La piastrella', regole: [
    { k: 'cella', nome: 'Quale piastrella', scelte: PIASTRELLE.map(p => [p.id, p.nome] as const) },
    { k: 'famiglia', nome: 'Che ornamento', scelte: FAMIGLIE, quando: o => o.cella === 'infinito' },
    { k: 'dettaglio', nome: 'Quanto dettaglio', min: 1, max: 5, passo: 1, quando: o => o.cella === 'infinito' },
    { k: 'variazione', nome: 'Quanto la cambia il seme', min: 0, max: 1, passo: 0.05, quando: o => o.cella !== 'infinito' },
    { k: 'petali', nome: 'Quanti petali', min: 4, max: 32, passo: 1, quando: o => o.cella === 'rosone' },
    { k: 'anelli', nome: 'Quanti anelli', min: 1, max: 4, passo: 1, quando: o => o.cella === 'rosone' },
    { k: 'formaPetali', nome: 'Che petali', scelte: FORME_PETALI, quando: o => o.cella === 'rosone' },
    { k: 'centroRosone', nome: 'Che cosa c’è al centro', scelte: CENTRI_ROSONE, quando: o => o.cella === 'rosone' },
    { k: 'angoliRosone', nome: 'Riempitivi agli angoli', quando: o => o.cella === 'rosone' },
  ] },
  { gruppo: 'Come sono disposte', regole: [
    { k: 'disposizione', nome: 'Disposizione', scelte: DISPOSIZIONI },
    { k: 'gruppo', nome: 'Come si specchiano e girano', scelte: GRUPPI_NOMI, quando: o => o.disposizione !== 'esagoni' && o.disposizione !== 'solo' },
    { k: 'gruppo', nome: 'Come girano', scelte: GRUPPI_ESAGONI_NOMI, quando: o => o.disposizione === 'esagoni' },
    { k: 'perRiga', nome: 'Quante in una riga', min: 1, max: 16, passo: 1, quando: conGriglia },
    { k: 'aria', nome: 'Spazio fra una e l’altra', min: 0.6, max: 2, passo: 0.05, quando: conGriglia },
    { k: 'rotazione', nome: 'Gira tutto il pattern', min: 0, max: 180, passo: 5, unita: '°', quando: o => ['griglia', 'mattoni', 'esagoni'].includes(o.disposizione) },
    { k: 'giraCella', nome: 'Gira ogni piastrella', min: -180, max: 180, passo: 5, unita: '°' },
    { k: 'margine', nome: 'Margine dai bordi', min: 0, max: 0.25, passo: 0.01 },
  ] },
  { gruppo: 'Tratto e colore', regole: [
    { k: 'tratto', nome: 'Tratto', scelte: TRATTI },
    { k: 'spessore', nome: 'Spessore del tratto', min: 0.3, max: 3, passo: 0.05 },
    { k: 'colore', nome: 'Colori', scelte: COLORI_ORNATO },
  ] },
  { gruppo: 'Combina con un’altra', regole: [
    { k: 'aggiungi', nome: 'Aggiungi le parti di', scelte: [['', 'Nessuna'], ...PIASTRELLE.map(p => [p.id, p.nome] as const)] },
    { k: 'parti', nome: 'Quali parti', scelte: PARTI, quando: o => !!o.aggiungi },
  ] },
]
