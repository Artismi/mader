// L'iconografia di Copibolo: le cose che i suoi strumenti sanno far vedere davvero, e come si comandano.
//
// Ogni soggetto è una cosa che uno strumento sa rendere bene (una galassia vera di stateyour, l'acqua alla scala delle
// molecole, le tracce di una camera a bolle, un rametto a tratto fine, una rete neurale d'inchiostro…), con:
//  · le parole che lo NOMINANO (per rappresentarlo: «mare» → il mare di un pianeta);
//  · i concetti di cui può essere METAFORA (radici: la rete cosmica sta per i legami, la corona di spine per il dolore);
//  · le QUALITÀ che porta nell'immagine (gli stessi assi della scena: luce, densità, vuoto, linee, punti, simmetria…);
//  · la SCALA a cui sta (cosmica, planetaria, umana, atomica…): serve al racconto, che va da una scala all'altra;
//  · il modo di COMANDARE lo strumento: dati l'inquadratura e la mano, i parametri uno per uno. Niente sorteggio dove
//    c'è una decisione da prendere: il caso resta solo dove è la materia a deciderlo (il seme di un ramo, una stella).
//
// Puro: niente DOM. Le regolazioni le applica il progetto (mind/progetto.ts) con gli strumenti veri.

import type { Features } from '../core/types'

export type Famiglia = 'cosmo' | 'pianeta' | 'particelle' | 'atomi' | 'vita' | 'inchiostro' | 'segno' | 'ornamento' | 'moto' | 'dati' | 'parola' | 'codice' | 'forma'
export type Scala = 'cosmica' | 'galattica' | 'stellare' | 'planetaria' | 'paesaggio' | 'umana' | 'minuta' | 'atomica' | 'nessuna'
export const SCALE: Scala[] = ['cosmica', 'galattica', 'stellare', 'planetaria', 'paesaggio', 'umana', 'minuta', 'atomica']
export type Modo = 'rappresentativo' | 'metaforico' | 'narrativo' | 'illustrativo' | 'astratto'
export const MODI: Modo[] = ['rappresentativo', 'metaforico', 'narrativo', 'illustrativo', 'astratto']

/** i piani dell'inquadratura, dal più lontano al più vicino: quanto è grande il soggetto rispetto al foglio */
export type Piano = 'campo lunghissimo' | 'campo lungo' | 'totale' | 'piano americano' | 'primo piano' | 'dettaglio' | 'macro'
export const PIANI: Piano[] = ['campo lunghissimo', 'campo lungo', 'totale', 'piano americano', 'primo piano', 'dettaglio', 'macro']
/** la grandezza del soggetto (diametro sul lato corto) per piano: oltre 1 esce dai bordi, il foglio lo taglia */
export const GRANDEZZA: Record<Piano, [number, number]> = {
  'campo lunghissimo': [0.18, 0.3], 'campo lungo': [0.32, 0.5], totale: [0.55, 0.85], 'piano americano': [0.9, 1.15],
  'primo piano': [1.2, 1.7], dettaglio: [2, 4], macro: [5, 10],
}

export interface Tono { bg: string; ink: string; acc: string; dark: boolean }
/** quello che il progetto passa al soggetto: dove, quanto, da che angolo, con che mano */
export interface Ordine {
  piano: Piano; grandezza: number; cx: number; cy: number; rot: number; incl: number
  tono: Tono; gusto: Features
  /** il soggetto riempie il foglio (porta il suo fondo) o sta sopra quello che c'è */
  pieno: boolean
  /** 0..1, dalla mano e dal concetto: quanta materia, quanto dettaglio, quanta luce, quanta profondità */
  densita: number; dettaglio: number; luce: number; profondita: number
  /** i colori: quelli veri della cosa, quelli del tono, uno solo */
  colori: 'veri' | 'tono' | 'uno'
  /** il seme della materia (la stella, il ramo): l'unica cosa lasciata al caso, e scelta una volta */
  seme: number
  /** chi guarda la ricetta: le sue regolazioni (per le ricette del laboratorio, per etichetta) */
  ricetta?: Record<string, number | string | boolean>
}

export interface Soggetto {
  id: string; nome: string; famiglia: Famiglia; scala: Scala; tool: string
  radici: string[]; temi: string[]; q: Features
  /** porta il suo fondo (scuro: il cosmo; il colore della ricetta) o si appoggia sulla tavola */
  fondo: 'suo' | 'tavola'
  /** il soggetto chiede qualcosa che c'è solo a volte (le foto del cosmo della giornata) */
  serve?: 'rullino'
  regola: (o: Ordine) => Record<string, unknown>
}

import { motivoCamera, motivoCristallo, gruppoPer, type FormaCamera, type FamigliaCristallo, type Motivo } from './motivi'
const c01 = (x: number) => Math.max(0, Math.min(1, x))
const lerp = (a: number, b: number, t: number) => a + (b - a) * c01(t)
const sceltaDi = <T,>(xs: readonly T[], x: number) => xs[Math.min(xs.length - 1, Math.max(0, Math.floor(c01(x) * xs.length)))]

// ── il cosmo (hands/cosmo.ts) ────────────────────────────────────────────────────────────────────────────────────────
const cosmo = (ripresa: string, extra: (o: Ordine) => Record<string, unknown> = () => ({})) => (o: Ordine) => ({
  ripresa, cosmo: 1 + (o.seme % 37), galassia: Math.floor(o.seme / 37) % 60, stella: Math.floor(o.seme / 2221) % 2500,
  cx: o.cx, cy: o.cy, scala: o.grandezza, incl: o.incl, rot: o.rot, colori: o.colori, bagliore: lerp(0.15, 0.95, o.luce),
  densita: lerp(0.35, 1, o.densita), fondo: o.pieno, getto: o.luce > 0.45, px: ((o.seme * 0.618) % 1), py: ((o.seme * 0.382) % 1),
  colore: o.tono.ink, accento: o.tono.acc, fondoColore: o.tono.dark ? o.tono.bg : '#07080c', alpha: 1, blend: o.pieno ? 'source-over' : o.tono.dark ? 'screen' : 'multiply',
  ...extra(o),
})
// ── la materia (hands/atomi.ts) ──────────────────────────────────────────────────────────────────────────────────────
const atomi = (scena: string, minerale = 'salgemma') => (o: Ordine) => ({
  scena, minerale, lato: lerp(1.6, 6, 1 - Math.min(1, o.grandezza / 3) + o.densita * 0.5), cx: o.cx, cy: o.cy, scala: Math.min(3, o.grandezza),
  rot: o.rot, incl: o.incl, prospettiva: c01(o.profondita * 0.8 + (o.piano === 'macro' || o.piano === 'dettaglio' ? 0.3 : 0)),
  modo: o.densita > 0.7 ? 'sfere' : o.dettaglio > 0.6 ? 'bastoncini' : o.gusto.linee > 0.5 ? 'legami' : 'bastoncini',
  colori: o.colori === 'veri' ? 'elementi' : o.colori, profondita: lerp(0.2, 0.9, o.profondita), luce: lerp(0.2, 1, o.luce),
  fondo: o.pieno, colore: o.tono.ink, accento: o.tono.acc, fondoColore: o.tono.bg, alpha: 1, blend: 'source-over', seme: 0,
})
// ── la camera dei pattern e il cristallo (hands/tools3.ts): indirizzi comandati (mind/motivi), non pescati ────────────
// la veste: il colore come luce, dalla luce della parola e dal tono (mai a caso)
const vesteDi = (o: Ordine) => ({
  luce: o.colori === 'uno' ? 'mono' : o.luce > 0.66 ? 'radiale' : o.luce > 0.4 ? 'lineare' : 'mono',
  colori: o.colori === 'uno' ? [o.tono.ink] : [o.tono.ink, o.tono.acc], angolo: o.rot,
  bagliore: o.tono.dark ? lerp(0, 0.9, o.luce) : 0, grana: lerp(0, 0.14, o.gusto.rumore ?? 0),
})
const posa = (o: Ordine, m: Motivo) => ({
  indirizzo: m.indirizzo, perche: m.perche, misura: Math.round(m.voto * 100) / 100,
  colore: o.colori === 'uno' ? o.tono.ink : o.luce > 0.6 ? o.tono.acc : o.tono.ink, veste: vesteDi(o),
  pieno: o.grandezza >= 1.15, scala: o.grandezza >= 1.15 ? Math.min(1.5, o.grandezza) : o.grandezza,
  x: o.cx, y: o.cy, rot: o.rot * 0.3, alpha: 1, spessore: lerp(1.2, 4, o.densita), blend: 'source-over',
})
const vicinoDi = (o: Ordine) => c01((o.grandezza - 0.3) / 2.5)
const camera = (forma: FormaCamera, cosmico?: boolean) => (o: Ordine) => posa(o, motivoCamera({
  forma, gruppo: gruppoPer(forma, o.gusto, o.seme), incl: forma === 'tracce' ? o.incl : o.incl * 0.6, vicino: vicinoDi(o), tempo: o.dettaglio,
  cosmico: cosmico ?? o.profondita > 0.45,
}, o.seme))
const cristallo = (fam?: FamigliaCristallo) => (o: Ordine) => posa(o, motivoCristallo(
  fam ?? ((o.gusto.simmetria ?? 0.4) > 0.5 ? 'orbite' : (o.gusto.diagonali ?? 0.3) > 0.45 ? 'corridoio' : 'canale'), o.densita, o.gusto.simmetria ?? 0.4, o.seme))
const mondo = (o: Ordine) => camera('tracce')(o)
// ── le ricette del laboratorio: si comandano per quello che le loro manopole dicono di essere (l'etichetta) ────────────
const ricetta = (id: string, scelte: (o: Ordine) => Record<string, number | string | boolean> = () => ({})) => (o: Ordine) => ({
  recipe: id, seed: o.seme, values: { ...(o.ricetta ?? {}), ...scelte(o) }, piece: !o.pieno,
  x: o.cx, y: o.cy, scale: Math.min(1.4, o.grandezza), rot: o.rot * 0.25, blend: 'source-over',
})

export const SOGGETTI: Soggetto[] = [
  // il cosmo
  { id: 'ragnatela', nome: 'la ragnatela cosmica', famiglia: 'cosmo', scala: 'cosmica', tool: 'cosmo', fondo: 'suo',
    radici: ['ragnatel', 'cosm', 'univers', 'filament', 'materia oscur'],
    temi: ['rete', 'relazion', 'legam', 'connes', 'social', 'comunit', 'internet', 'sistem', 'struttur', 'infinit', 'total', 'destin', 'tutt', 'insiem', 'intrecc', 'trama', 'dipend', 'globa'],
    q: { linee: 0.8, complessita: 0.7, luminosita: -0.6, vuoto: 0.3, punti: 0.3 }, regola: cosmo('ragnatela') },
  { id: 'galassia', nome: 'una galassia', famiglia: 'cosmo', scala: 'galattica', tool: 'cosmo', fondo: 'suo',
    radici: ['galass', 'via latte', 'nebulos', 'spiral'],
    temi: ['infinit', 'eternit', 'origin', 'centr', 'gravit', 'attrazion', 'vortic', 'immens', 'solitud', 'dio', 'sacr', 'luce', 'sogn', 'mistero', 'nascit', 'creazion', 'potenz'],
    q: { luminosita: -0.5, punti: 0.6, simmetria: 0.5, vuoto: 0.5, saturazione: 0.2 }, regola: cosmo('galassia') },
  { id: 'galassia di taglio', nome: 'una galassia vista di taglio', famiglia: 'cosmo', scala: 'galattica', tool: 'cosmo', fondo: 'suo',
    radici: ['disco', 'lama'],
    temi: ['confin', 'orizzont', 'limit', 'lama', 'tagli', 'margin', 'linea', 'distanz', 'separ', 'divis', 'frontier', 'equilibr', 'bilanc'],
    q: { orizzontali: 0.8, luminosita: -0.5, vuoto: 0.6, linee: 0.4 }, regola: cosmo('galassia', o => ({ incl: lerp(0.82, 0.92, o.incl), rot: (o.rot % 0.5) - 0.25 })) },
  { id: 'campo di stelle', nome: 'un campo di stelle', famiglia: 'cosmo', scala: 'stellare', tool: 'cosmo', fondo: 'suo',
    radici: ['stell', 'stellat', 'cielo', 'firmament', 'nott'],
    temi: ['foll', 'popol', 'moltitud', 'masse', 'dispers', 'nostalg', 'sogn', 'silenz', 'desider', 'speranz', 'ricord', 'lontan', 'assenz', 'migliai', 'anonim', 'cittadin'],
    q: { punti: 0.9, luminosita: -0.6, densita: 0.3, complessita: 0.4 }, regola: cosmo('stelle', o => ({ scala: lerp(2.2, 5, o.densita), densita: lerp(0.7, 1, o.densita) })) },
  { id: 'sistema', nome: 'un sistema planetario', famiglia: 'cosmo', scala: 'stellare', tool: 'cosmo', fondo: 'suo',
    radici: ['sistema solar', 'orbit', 'pianet', 'sole'],
    temi: ['ordin', 'orbit', 'famigl', 'cicl', 'ritorn', 'calendar', 'ritm', 'abitudin', 'gerarch', 'dipend', 'potere', 'centr', 'organizz', 'govern', 'istituz', 'economi', 'mercat', 'stato', 'regol', 'anno', 'stagion'],
    q: { linee: 0.5, simmetria: 0.6, vuoto: 0.6, punti: 0.3 }, regola: cosmo('sistema', o => ({ densita: o.dettaglio })) },
  // i pianeti fotografati (hands/fotocosmo.ts)
  { id: 'pianeta', nome: 'un pianeta intero', famiglia: 'pianeta', scala: 'planetaria', tool: 'fotocosmo', fondo: 'tavola', serve: 'rullino',
    radici: ['pianet', 'mond', 'terra', 'globo', 'sfera', 'luna'],
    temi: ['casa', 'ecolog', 'clima', 'ambient', 'patria', 'nazion', 'identit', 'isol', 'corpo', 'fragil', 'tutto', 'umanit', 'futur', 'abitar'],
    q: { superfici: 0.6, forma: 0.8, simmetria: 0.5 }, regola: o => ({ vista: 'disco', d: o.grandezza, cx: o.cx, cy: o.cy, alpha: 1 }) },
  { id: 'mare', nome: 'il mare di un pianeta', famiglia: 'pianeta', scala: 'paesaggio', tool: 'fotocosmo', fondo: 'suo', serve: 'rullino',
    radici: ['mar', 'ocean', 'acqu', 'onda', 'lago', 'golfo'],
    temi: ['profond', 'emozion', 'inconsc', 'viagg', 'migra', 'fluid', 'calma', 'tempest', 'abisso', 'nostalg', 'libert', 'orizzont'],
    q: { superfici: 0.7, complessita: 0.4, saturazione: 0.4 }, regola: o => ({ vista: 'dettaglio', cerca: 'mare', zoom: o.grandezza, alpha: 1 }) },
  { id: 'costa', nome: 'una costa', famiglia: 'pianeta', scala: 'paesaggio', tool: 'fotocosmo', fondo: 'suo', serve: 'rullino',
    radici: ['cost', 'spiagg', 'riva', 'litoral', 'isol', 'penisol'],
    temi: ['confin', 'frontier', 'margin', 'bordo', 'incontr', 'limit', 'soglia', 'passagg', 'approd', 'arriv', 'partenz', 'dogan'],
    q: { linee: 0.5, complessita: 0.7, superfici: 0.4 }, regola: o => ({ vista: 'dettaglio', cerca: 'costa', zoom: o.grandezza, alpha: 1 }) },
  { id: 'ghiaccio', nome: 'il ghiaccio di un pianeta', famiglia: 'pianeta', scala: 'paesaggio', tool: 'fotocosmo', fondo: 'suo', serve: 'rullino',
    radici: ['ghiacc', 'gelo', 'nev', 'polo', 'artic', 'inverno'],
    temi: ['fredd', 'silenz', 'immobil', 'attes', 'sospes', 'congel', 'mort', 'purezz', 'bianco', 'solitud', 'distacc'],
    q: { luminosita: 0.6, superfici: 0.6, vuoto: 0.3 }, regola: o => ({ vista: 'dettaglio', cerca: 'ghiaccio', zoom: o.grandezza, alpha: 1 }) },
  { id: 'rilievi', nome: 'le montagne di un pianeta', famiglia: 'pianeta', scala: 'paesaggio', tool: 'fotocosmo', fondo: 'suo', serve: 'rullino',
    radici: ['mont', 'roccia', 'monte', 'valle', 'deserto', 'cratere', 'vulcan', 'terren'],
    temi: ['fatic', 'ostacol', 'difficolt', 'crisi', 'fratt', 'ferit', 'cicatric', 'strat', 'tempo', 'memor', 'rovin', 'storia', 'passato', 'resistenz'],
    q: { complessita: 0.7, superfici: 0.5, contrasto: 0.4 }, regola: o => ({ vista: 'dettaglio', cerca: 'rilievi', zoom: o.grandezza, alpha: 1 }) },
  // le particelle e i reticoli
  { id: 'tracce', nome: 'le tracce delle particelle', famiglia: 'particelle', scala: 'minuta', tool: 'camera', fondo: 'tavola',
    radici: ['particell', 'trace', 'bolle', 'elettron', 'atom', 'fisic', 'quant'],
    temi: ['scontr', 'collision', 'conflitt', 'guerr', 'urto', 'energi', 'event', 'incident', 'caso', 'destin', 'scelt', 'bivi', 'biforc', 'decision', 'ricerc', 'scienz', 'traiettor', 'percors', 'vite'],
    q: { linee: 0.8, curve: 0.6, complessita: 0.5, vuoto: 0.3 }, regola: mondo },
  { id: 'reticolo', nome: 'una pallina nel reticolo', famiglia: 'particelle', scala: 'minuta', tool: 'cristallo', fondo: 'tavola',
    radici: ['reticol', 'cristall', 'griglia', 'labirint'],
    temi: ['regol', 'legge', 'norm', 'ordin', 'disciplin', 'burocra', 'logic', 'calcol', 'algoritm', 'macchin', 'prigion', 'gabbia', 'percors', 'fuga', 'ripetiz'],
    q: { linee: 0.7, simmetria: 0.4, ripetizione: 0.6 }, regola: cristallo() },
  { id: 'rosone', nome: 'un rosone dal cristallo', famiglia: 'ornamento', scala: 'nessuna', tool: 'cristallo', fondo: 'tavola',
    radici: ['roson', 'mandal', 'fior', 'stella', 'simmetr', 'centro', 'cattedral'],
    temi: ['centro', 'sacro', 'perfez', 'armonia', 'equilibr', 'unit', 'comunit', 'insieme', 'cerchio', 'rito', 'preghier', 'medit'],
    q: { simmetria: 0.9, curve: 0.6, ripetizione: 0.6 }, regola: cristallo('sorgente') },
  { id: 'corridoio', nome: 'un corridoio nel cristallo', famiglia: 'ornamento', scala: 'nessuna', tool: 'cristallo', fondo: 'tavola',
    radici: ['corridoi', 'tunnel', 'prospett', 'galleri', 'fuga', 'profond'],
    temi: ['futur', 'destin', 'attesa', 'infinit', 'burocra', 'istituz', 'potere', 'vertigin', 'viaggi', 'uscit', 'speranz', 'prigion'],
    q: { linee: 0.8, profondita: 0.8, simmetria: 0.5 }, regola: cristallo('corridoio') },
  { id: 'tessuto', nome: 'il tessuto di una lastra di cristallo', famiglia: 'ornamento', scala: 'minuta', tool: 'cristallo', fondo: 'tavola',
    radici: ['tessut', 'stoff', 'trama', 'ordito', 'tela', 'maglia', 'lana', 'filo'],
    temi: ['lavoro', 'mestier', 'cura', 'pazienz', 'legam', 'societ', 'comunit', 'rete', 'relazion', 'intreccio', 'tradizion', 'mano'],
    q: { linee: 0.7, ripetizione: 0.8, complessita: 0.6 }, regola: cristallo('lastra') },
  { id: 'deriva', nome: 'la deriva di una pallina nel magnete', famiglia: 'moto', scala: 'nessuna', tool: 'cristallo', fondo: 'tavola',
    radici: ['deriv', 'anell', 'spiral', 'cicloid', 'vortic', 'gir'],
    temi: ['tempo', 'ritorn', 'cicl', 'stagion', 'abitudin', 'ossess', 'memor', 'nostalg', 'danza', 'ritmo', 'vita'],
    q: { curve: 0.9, linee: 0.7, ripetizione: 0.5 }, regola: cristallo('viaggio') },
  { id: 'campitura', nome: 'le onde campite del reticolo', famiglia: 'ornamento', scala: 'nessuna', tool: 'cristallo', fondo: 'tavola',
    radici: ['onda', 'campit', 'superfic', 'mare', 'dun'],
    temi: ['calma', 'silenz', 'pace', 'respir', 'sonn', 'vuoto', 'paesaggi', 'lontan', 'orizzont'],
    q: { superfici: 0.7, curve: 0.6, ripetizione: 0.7 }, regola: cristallo('onde') },
  { id: 'carta da parati', nome: 'una carta da parati della camera', famiglia: 'ornamento', scala: 'nessuna', tool: 'camera', fondo: 'tavola',
    radici: ['carta da parati', 'tappezz', 'piastrell', 'mosaic', 'decor', 'ornament', 'pattern', 'motivo'],
    temi: ['casa', 'domestic', 'interno', 'famigl', 'abitudin', 'regol', 'ordin', 'quotidian', 'tradizion', 'borghes', 'ripeti'],
    q: { ripetizione: 0.9, simmetria: 0.8, linee: 0.6 }, regola: o => camera('carta', false)({ ...o, grandezza: Math.max(1.2, o.grandezza) }) },
  { id: 'fregio', nome: 'un fregio della camera', famiglia: 'ornamento', scala: 'nessuna', tool: 'camera', fondo: 'tavola',
    radici: ['fregio', 'cornic', 'bordo', 'nastro', 'fascia', 'greca', 'meandr'],
    temi: ['confin', 'margin', 'limit', 'sequenz', 'storia', 'cronolog', 'marcia', 'processione', 'fila', 'coda', 'tempo', 'cammin'],
    q: { ripetizione: 0.9, linee: 0.7, orizzontali: 0.6 }, regola: camera('fregio', false) },
  { id: 'tracce del cosmo', nome: 'le tracce di un luogo vero del cosmo', famiglia: 'particelle', scala: 'cosmica', tool: 'camera', fondo: 'tavola',
    radici: ['cosm', 'univers', 'stell', 'materia oscura', 'gravit'],
    temi: ['origin', 'nascit', 'creaz', 'infinit', 'mistero', 'caso', 'destin', 'tempo', 'energi', 'event'],
    q: { linee: 0.8, curve: 0.7, complessita: 0.6 }, regola: camera('tracce', true) },
  { id: 'acqua molecolare', nome: 'l\'acqua alla scala delle molecole', famiglia: 'atomi', scala: 'atomica', tool: 'atomi', fondo: 'suo',
    radici: ['molecol', 'acqu', 'idrogen', 'ossigen', 'liquid'],
    temi: ['sete', 'vita', 'piogg', 'lacrim', 'piant', 'fluid', 'sciogl', 'solidar', 'insiem', 'mescol', 'integr', 'divers', 'folla', 'calca', 'agitaz', 'caos'],
    q: { punti: 0.7, densita: 0.7, complessita: 0.6 }, regola: atomi('acqua') },
  { id: 'cristallo di sale', nome: 'un cristallo di sale, atomo per atomo', famiglia: 'atomi', scala: 'atomica', tool: 'atomi', fondo: 'suo',
    radici: ['sale', 'salgemm', 'cristall', 'minerale'],
    temi: ['solid', 'durezz', 'struttur', 'fondament', 'costru', 'architett', 'geometri', 'ordin', 'purezz', 'verit', 'scienz', 'perfez', 'regola'],
    q: { punti: 0.6, simmetria: 0.8, ripetizione: 0.8, densita: 0.6 }, regola: atomi('cristallo', 'salgemma') },
  { id: 'quarzo', nome: 'il reticolo del quarzo', famiglia: 'atomi', scala: 'atomica', tool: 'atomi', fondo: 'suo',
    radici: ['quarz', 'silic', 'vetro', 'sabbi', 'pietra'],
    temi: ['tecnic', 'precision', 'tempo', 'orolog', 'trasparen', 'rigor', 'rete', 'impalcat', 'scheletr', 'infrastrutt'],
    q: { linee: 0.8, ripetizione: 0.7, diagonali: 0.5 }, regola: atomi('cristallo', 'quarzo') },
  { id: 'ghiaccio molecolare', nome: 'il ghiaccio, molecola per molecola', famiglia: 'atomi', scala: 'atomica', tool: 'atomi', fondo: 'suo',
    radici: ['ghiacc', 'brina', 'gelo'],
    temi: ['fredd', 'ordine', 'fermo', 'immobil', 'attes', 'conserv', 'memor', 'congel', 'pausa'],
    q: { punti: 0.5, ripetizione: 0.7, simmetria: 0.6, luminosita: 0.3 }, regola: atomi('cristallo', 'ghiaccio') },
  { id: 'sale bagnato', nome: 'la faccia di un cristallo bagnata dall\'acqua', famiglia: 'atomi', scala: 'atomica', tool: 'atomi', fondo: 'suo',
    radici: ['sciogl', 'disciogl', 'erosion', 'bagn'],
    temi: ['erosion', 'dissol', 'corros', 'incontr', 'confin', 'consum', 'tempo', 'pazienz', 'trasforma', 'cambia', 'scambi', 'contatt', 'resistenz', 'assedio'],
    q: { punti: 0.6, complessita: 0.7, contrasto: 0.4 }, regola: atomi('bagnato', 'salgemma') },
  // la materia al microscopio (hands/roccia.ts): le manopole sono quelle della fisica, scelte per quello che si vuole vedere
  { id: 'fiocco di neve', nome: 'un fiocco di neve', famiglia: 'atomi', scala: 'minuta', tool: 'roccia', fondo: 'suo',
    radici: ['fiocc', 'nev', 'cristall di neve', 'inverno'],
    temi: ['unic', 'fragil', 'irripetibil', 'individu', 'perfez', 'effimer', 'silenz', 'purezz', 'delicat', 'differenz', 'identit', 'nascit'],
    q: { simmetria: 0.9, linee: 0.6, vuoto: 0.5, luminosita: 0.4 },
    // la temperatura decide la forma (Nakaya): chi vuole dettaglio va verso i rami (−15 °C), chi vuole pieno verso le piastre (−2 °C)
    regola: o => ({ cosa: 'neve', T: Math.round(271 - 13 * o.dettaglio), umidita: 0.75 + 0.25 * o.densita, seme: 1 + (o.seme % 1e6), N: 384, cx: o.cx, cy: o.cy, scala: Math.min(1.6, o.grandezza), rot: o.rot % (Math.PI / 3), colori: o.colori, fondo: o.pieno, colore: o.tono.ink, accento: o.tono.acc, fondoColore: o.tono.bg, alpha: 1, blend: 'source-over' }) },
  { id: 'granito', nome: 'un granito al microscopio', famiglia: 'atomi', scala: 'minuta', tool: 'roccia', fondo: 'suo',
    radici: ['granit', 'roccia', 'pietra', 'marmo', 'sasso'],
    temi: ['lentezz', 'profond', 'temp', 'pazienz', 'duro', 'solid', 'fondament', 'mosaic', 'comunit', 'insiem', 'divers', 'convivenz'],
    q: { superfici: 0.8, complessita: 0.6, contrasto: 0.4 },
    regola: o => ({ cosa: 'granito', raffreddamento: 0.001, seme: 1 + (o.seme % 1e6), N: 320, cx: o.cx, cy: o.cy, scala: Math.max(0.6, Math.min(2.5, o.grandezza)), rot: 0, colori: o.colori, fondo: true, colore: o.tono.ink, accento: o.tono.acc, fondoColore: o.tono.bg, alpha: 1, blend: 'source-over' }) },
  { id: 'basalto', nome: 'un basalto di colata', famiglia: 'atomi', scala: 'minuta', tool: 'roccia', fondo: 'suo',
    radici: ['basalt', 'lava', 'vulcan', 'colata', 'magma'],
    temi: ['fretta', 'urgenz', 'violenz', 'eruzion', 'rabbia', 'crisi', 'improvvis', 'catastrof', 'fuoco'],
    q: { complessita: 0.8, densita: 0.8, rumore: 0.4 },
    regola: o => ({ cosa: 'basalto', raffreddamento: 0.1, seme: 1 + (o.seme % 1e6), N: 320, cx: o.cx, cy: o.cy, scala: Math.max(0.6, Math.min(2.5, o.grandezza)), rot: 0, colori: o.colori, fondo: true, colore: o.tono.ink, accento: o.tono.acc, fondoColore: o.tono.bg, alpha: 1, blend: 'source-over' }) },
  { id: 'sedimento', nome: 'un sedimento in sezione', famiglia: 'atomi', scala: 'minuta', tool: 'roccia', fondo: 'suo',
    radici: ['sediment', 'sabbia', 'ghiaia', 'fango', 'strat', 'fondale'],
    temi: ['memor', 'storia', 'tempo', 'archivi', 'accumul', 'deposit', 'ricord', 'passato', 'generazion', 'tradizion', 'eredit', 'polvere'],
    q: { orizzontali: 0.7, punti: 0.5, complessita: 0.5 },
    // l'energia dell'acqua che lo depose: chi vuole dettaglio sceglie una piena (grani grandi e misti), chi vuole quiete un lago
    regola: o => ({ cosa: 'sedimento', energia: Math.round((0.1 + 0.8 * o.dettaglio) * 100) / 100, seme: 1 + (o.seme % 1e6), N: 320, cx: 0.5, cy: 0.5, scala: Math.max(0.8, Math.min(2.5, o.grandezza)), rot: 0, colori: o.colori, fondo: true, colore: o.tono.ink, accento: o.tono.acc, fondoColore: o.tono.bg, alpha: 1, blend: 'source-over' }) },
  // l'ornamento infinito della biblioteca
  { id: 'carta da parati cosmica', nome: 'un pattern infinito della biblioteca', famiglia: 'ornamento', scala: 'nessuna', tool: 'universo', fondo: 'tavola',
    radici: ['decor', 'ornament', 'tappezz', 'carta da parati', 'motivo'],
    temi: ['ripeti', 'routin', 'abitudin', 'domestic', 'casa', 'monoton', 'noia', 'tradizion', 'ritorn', 'sempre', 'quotidian', 'infinit'],
    q: { ripetizione: 0.9, simmetria: 0.7, complessita: 0.5 },
    regola: o => { const m = motivoCamera({ forma: 'carta', gruppo: gruppoPer('carta', o.gusto, o.seme), incl: o.incl * 0.6, vicino: 0.4, tempo: o.dettaglio, cosmico: true }, o.seme); return { indirizzo: m.indirizzo, perche: m.perche, misura: Math.round(m.voto * 100) / 100, colore: o.luce > 0.6 ? o.tono.acc : o.tono.ink, caleido: '', fino: lerp(0.55, 1, o.densita), zoom: lerp(0.25, 1.3, 1 - o.densita), rot: o.rot * 0.2, alpha: lerp(0.5, 1, o.densita) } } },
  // le ricette: la vita, l'inchiostro, il segno
  { id: 'rametto', nome: 'un rametto a tratto fine', famiglia: 'vita', scala: 'umana', tool: 'semina', fondo: 'tavola',
    radici: ['ram', 'fogli', 'fior', 'piant', 'albero', 'bacc', 'felc', 'erba', 'botanic', 'giardin'],
    temi: ['natur', 'crescit', 'primaver', 'cura', 'delicat', 'gentil', 'fragil', 'vita', 'nascit', 'speranz', 'attes', 'pazienz', 'radic'],
    q: { linee: 0.7, vuoto: 0.6, curve: 0.5 }, regola: ricetta('rametto') },
  { id: 'costellazione', nome: 'una costellazione', famiglia: 'segno', scala: 'stellare', tool: 'semina', fondo: 'tavola',
    radici: ['costellaz', 'zodiac', 'astrolog'],
    temi: ['segn', 'destin', 'orient', 'mappa', 'sogn', 'desider', 'navig', 'guida', 'pensier', 'idea', 'promess', 'collegar', 'unir'],
    q: { punti: 0.7, linee: 0.4, vuoto: 0.7 }, regola: ricetta('costellazione') },
  { id: 'rete neurale', nome: 'una rete di neuroni d\'inchiostro', famiglia: 'vita', scala: 'minuta', tool: 'semina', fondo: 'tavola',
    radici: ['neur', 'cervell', 'sinaps', 'nerv'],
    temi: ['pensier', 'ment', 'idea', 'intelligen', 'memor', 'ragion', 'saper', 'conoscen', 'impar', 'scuola', 'studi', 'coscienz', 'ricordo'],
    q: { linee: 0.7, punti: 0.4, complessita: 0.6 }, regola: ricetta('rete') },
  { id: 'membrana', nome: 'un tessuto di cellule', famiglia: 'vita', scala: 'minuta', tool: 'semina', fondo: 'tavola',
    radici: ['cellul', 'tessut', 'pelle', 'membran', 'organ'],
    temi: ['corpo', 'biolog', 'carne', 'vivent', 'malatt', 'cura', 'medic', 'salute', 'contagi', 'virus', 'protez', 'confin', 'intimit'],
    q: { superfici: 0.6, complessita: 0.7, simmetria: 0.5 }, regola: ricetta('membrana') },
  { id: 'goccia', nome: 'una goccia d\'inchiostro nell\'acqua', famiglia: 'inchiostro', scala: 'umana', tool: 'semina', fondo: 'tavola',
    radici: ['gocc', 'inchiostr', 'fumo', 'nuvol'],
    temi: ['inizi', 'nascit', 'esplos', 'diffusion', 'contagi', 'notizi', 'voce', 'scrittur', 'parola', 'idea', 'influen', 'propagand', 'sparger', 'ricadut'],
    q: { curve: 0.7, superfici: 0.4, vuoto: 0.4 }, regola: ricetta('goccia') },
  { id: 'macchia', nome: 'una macchia simmetrica', famiglia: 'inchiostro', scala: 'umana', tool: 'semina', fondo: 'tavola',
    radici: ['macchi', 'rorschach', 'specchi'],
    temi: ['psic', 'inconsc', 'interpret', 'ambigu', 'dubbi', 'doppi', 'simmetr', 'proiez', 'sogn', 'paur', 'ombra', 'identit', 'test'],
    q: { simmetria: 0.9, superfici: 0.6, contrasto: 0.6 }, regola: ricetta('macchia') },
  { id: 'crescita aliena', nome: 'una crescita biomeccanica', famiglia: 'vita', scala: 'umana', tool: 'semina', fondo: 'tavola',
    radici: ['alien', 'cyborg', 'robot', 'macchin'],
    temi: ['tecnolog', 'futur', 'mutaz', 'artificial', 'digital', 'software', 'cyber', 'infrastrutt', 'città', 'progress', 'invasion', 'controll'],
    q: { linee: 0.6, complessita: 0.8, contrasto: 0.5 }, regola: ricetta('alieno') },
  { id: 'sigillo', nome: 'un sigillo neo-tribale', famiglia: 'segno', scala: 'umana', tool: 'semina', fondo: 'tavola',
    radici: ['sigill', 'emblem', 'stemm', 'marchio', 'tatuagg'],
    temi: ['potere', 'autorit', 'identit', 'tribù', 'apparten', 'grupp', 'brand', 'bandier', 'simbol', 'giurament', 'rito', 'legge', 'firma'],
    q: { simmetria: 0.9, forma: 0.7, contrasto: 0.7 }, regola: ricetta('sigillo') },
  { id: 'corona di spine', nome: 'una corona di spine', famiglia: 'segno', scala: 'umana', tool: 'semina', fondo: 'tavola',
    radici: ['spin', 'corona', 'rovo'],
    temi: ['dolor', 'sacrific', 'martir', 'soffer', 'glori', 'potere', 'condann', 'colpa', 'fede', 'prezzo', 'ferit'],
    q: { simmetria: 0.7, linee: 0.6, contrasto: 0.7 }, regola: ricetta('corona') },
  { id: 'falce', nome: 'una falce gotica', famiglia: 'segno', scala: 'umana', tool: 'semina', fondo: 'tavola',
    radici: ['falc', 'lama', 'artigl', 'ala'],
    temi: ['mort', 'raccolt', 'fine', 'tagli', 'minacci', 'violenz', 'lavoro', 'mietit', 'stagion', 'paura'],
    q: { curve: 0.7, contrasto: 0.7, diagonali: 0.5 }, regola: ricetta('falce') },
  { id: 'tattoo', nome: 'un segno da tattoo flash', famiglia: 'segno', scala: 'umana', tool: 'semina', fondo: 'tavola',
    radici: ['sole', 'luna', 'occhio', 'cuore', 'pugnal', 'stella'],
    temi: ['amor', 'promess', 'memor', 'fede', 'destin', 'protez', 'fortun', 'vegli', 'sguard', 'passion'],
    q: { forma: 0.7, linee: 0.6, vuoto: 0.6 }, regola: ricetta('simbolo') },
  // il moto
  { id: 'flusso', nome: 'un campo di flusso', famiglia: 'moto', scala: 'nessuna', tool: 'flusso', fondo: 'tavola',
    radici: ['vent', 'corrent', 'flusso', 'fium', 'aria', 'respir'],
    temi: ['moviment', 'tempo', 'scorr', 'storia', 'cambiament', 'energi', 'divenir', 'trasport', 'migra', 'viagg', 'onda', 'emozion'],
    q: { linee: 0.9, curve: 0.8, complessita: 0.5 },
    regola: o => ({ n: Math.round(lerp(250, 1500, o.densita)), passi: Math.round(lerp(20, 90, o.dettaglio)), scala: lerp(0.012, 0.0025, o.grandezza / 4), giro: lerp(1, 6, o.gusto.complessita ?? 0.5), colori: o.colori === 'uno' ? [o.tono.ink] : [o.tono.ink, o.tono.acc, o.tono.ink], spessore: lerp(0.6, 3, 1 - o.densita), alpha: lerp(0.35, 0.9, o.luce), seme: o.seme % 1000 }) },
  { id: 'onde', nome: 'le righe di un\'onda', famiglia: 'moto', scala: 'nessuna', tool: 'ondine', fondo: 'tavola',
    radici: ['suon', 'music', 'vibra', 'frequenz', 'segnal', 'radio'],
    temi: ['ritmo', 'voce', 'comunica', 'eco', 'risonanz', 'emozion', 'battit', 'cuore', 'ansia', 'interfer'],
    q: { orizzontali: 0.8, linee: 0.8, ripetizione: 0.6 }, regola: o => ({ passo: Math.round(lerp(14, 5, o.densita)), onda: lerp(0.2, 1, o.dettaglio), fondo: o.tono.bg, a: o.tono.ink, b: o.tono.acc, bagliore: o.luce > 0.6 }) },
  // i dati, la parola, il codice, la forma pura
  { id: 'grafico', nome: 'un grafico dei suoi numeri', famiglia: 'dati', scala: 'nessuna', tool: 'grafico', fondo: 'tavola',
    radici: ['grafic', 'dati', 'statistic', 'percentual', 'numer'],
    temi: ['misur', 'economi', 'crescit', 'calo', 'quantit', 'bilanci', 'mercat', 'prezz', 'conto', 'sondagg', 'confront', 'differenz', 'disuguagl'],
    q: { linee: 0.5, orizzontali: 0.5, vuoto: 0.5 }, regola: o => ({ tipo: o.dettaglio > 0.6 ? 'barre' : o.gusto.punti > 0.5 ? 'punti' : 'radiale', colore: o.tono.acc, x: Math.max(0.08, o.cx - o.grandezza / 2), y: Math.max(0.1, o.cy - o.grandezza * 0.3), w: Math.min(0.84, o.grandezza), h: Math.min(0.6, o.grandezza * 0.55) }) },
  { id: 'parola', nome: 'la parola come immagine', famiglia: 'parola', scala: 'nessuna', tool: 'tipografia', fondo: 'tavola',
    radici: ['parol', 'lettera', 'scritt', 'slogan', 'nome', 'testo'],
    temi: ['grido', 'manifest', 'protest', 'voce', 'libro', 'lingua', 'dire', 'ordine', 'comando', 'propaganda', 'pubblicit', 'verità', 'menzogn'],
    q: { contrasto: 0.8, superfici: 0.5, orizzontali: 0.5 }, regola: o => ({ modo: o.grandezza > 1 ? 'gigante' : o.densita > 0.6 ? 'tessitura' : o.gusto.verticali > 0.5 ? 'colonna' : 'barra', face: sceltaDi(['condensato', 'espanso', 'grotesk', 'bodoni', 'gotico', 'mono'] as const, ((o.seme % 97) / 97)), colore: o.tono.ink, barra: o.tono.acc, y: o.cy, blend: 'source-over' }) },
  { id: 'codice', nome: 'uno shader scritto da chi lavora', famiglia: 'codice', scala: 'nessuna', tool: 'codice', fondo: 'suo',
    radici: ['codic', 'software', 'programm', 'algoritm', 'shader', 'pixel'],
    temi: ['digital', 'artificial', 'evoluz', 'genetic', 'mutaz', 'generaz', 'calcol', 'automa', 'simulaz', 'virtual', 'schermo', 'rete'],
    q: { complessita: 0.8, saturazione: 0.5, superfici: 0.6 }, regola: o => ({ seme: o.seme % 100000, tempo: lerp(0, 60, o.dettaglio), generazioni: Math.round(lerp(2, 6, o.dettaglio)), blend: 'source-over', alpha: 1 }) },
]

export const soggettoDi = (id: string) => SOGGETTI.find(s => s.id === id)

/** la radice di una parola combacia con una delle radici (all'inizio della parola, o come parola intera nelle locuzioni) */
const tocca = (w: string, rs: string[]) => rs.some(r => r.includes(' ') ? w.includes(r) : w.startsWith(r) && w.length - r.length <= Math.max(4, r.length))

export interface Candidato { s: Soggetto; modo: Modo; peso: number; perche: string }
/**
 * Che cosa può far vedere una parola. Per ogni soggetto: lo NOMINA (si rappresenta la cosa), ne è METAFORA (le radici dei
 * concetti, la parola e il suo campo), gli SOMIGLIA per qualità (la luce, il peso, il vuoto della parola contro quelli
 * del soggetto). Pesano anche le preferenze di chi lavora (la sua iconografia, che cresce con quello che gli è riuscito).
 */
export function candidati(word: string, campo: string[], q: Features, icono: Record<string, number> = {}, disponibili?: (s: Soggetto) => boolean): Candidato[] {
  const w = word.toLowerCase(), cs = campo.map(x => x.toLowerCase())
  const out: Candidato[] = []
  for (const s of SOGGETTI) {
    if (disponibili && !disponibili(s)) continue
    const nomina = tocca(w, s.radici) ? 1 : cs.slice(0, 6).some(c => tocca(c, s.radici)) ? 0.45 : 0
    const tema = tocca(w, s.temi) ? 1 : Math.min(0.7, cs.filter(c => tocca(c, s.temi)).length * 0.2)
    const ks = Object.keys(s.q).filter(k => q[k] !== undefined)
    const somiglia = ks.length ? ks.reduce((a, k) => a + (q[k] ?? 0) * (s.q[k] ?? 0), 0) / ks.length : 0
    const mio = icono[s.id] ?? 0
    const peso = 0.15 + 2.2 * nomina + 1.6 * tema + 0.8 * Math.max(0, somiglia) + 0.9 * mio
    const modo: Modo = nomina >= tema && nomina > 0 ? 'rappresentativo' : 'metaforico'
    const perche = nomina ? `«${word}» nomina ${s.nome}` : tema ? `${s.nome} come metafora di «${tema === 1 ? word : cs.find(c => tocca(c, s.temi))}»` : somiglia > 0.1 ? `${s.nome} ha le qualità di «${word}»` : `${s.nome}, per gusto`
    out.push({ s, modo, peso, perche })
  }
  return out.sort((a, b) => b.peso - a.peso)
}

/** i soggetti della stessa cosa a scale diverse: per il racconto (potenze di dieci) e per il controcampo */
export function aScaleDiverse(s: Soggetto, quanti = 3): Soggetto[] {
  const i = SCALE.indexOf(s.scala)
  const altri = SOGGETTI.filter(x => x.id !== s.id && x.scala !== 'nessuna' && x.scala !== s.scala && (x.famiglia === s.famiglia || x.famiglia === 'cosmo' || x.famiglia === 'atomi' || x.famiglia === 'pianeta'))
  return [s, ...altri.sort((a, b) => Math.abs(SCALE.indexOf(a.scala) - i) - Math.abs(SCALE.indexOf(b.scala) - i)).filter((x, k, xs) => xs.findIndex(y => y.scala === x.scala) === k)].slice(0, quanti)
}
