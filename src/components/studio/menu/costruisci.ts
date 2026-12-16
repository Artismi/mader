/**
 * Che cosa c'è nei menù. Ogni voce è collegata a una funzione vera dell'editor (passata in `Fa`), e si spegne
 * quando ora non si può usare, dicendo perché. I nomi vengono da VOCI_MENU in nomi.ts.
 */
import type * as fabric from 'fabric'
import { VOCI_MENU, type VoceMenuId, type SchedaLibreria } from '../nomi'
import type { Menu, Voce } from './BarraMenu'
import { scelti, haAppunti, bloccato } from './azioni'
import { canAlign, isMaskGroup, type AlignMode } from '../arrange/align'
import { livelloDi } from '../fx/livello'
import { boardOf } from '../arrange/artboards'
import { ASSISTENTE } from '../edizione'

export interface Stato {
  c: fabric.Canvas | null
  griglia: boolean; calamita: boolean; righelli: boolean; colonne: boolean
  aMano: boolean; gravita: boolean; animazione: boolean
  audio: boolean
  studio: boolean
  formati: { label: string }[]
}
export interface Fa {
  nuovo(): void; progetti(): void; salva(): void; importaImmagine(): void
  tavola(i: number): void; ordinaTavole(m: 'fila' | 'griglia'): void
  esporta(): void; esportaSubito(f: 'png' | 'jpg' | 'svg' | 'pdf'): void; pubblica(): void
  annulla(): void; ripeti(): void; taglia(): void; copia(): void; incolla(): void; duplica(): void; elimina(): void
  selezionaTutto(): void; deseleziona(): void
  ordina(d: 'primo' | 'avanti' | 'indietro' | 'fondo'): void
  allinea(m: AlignMode): void; distribuisci(a: 'h' | 'v'): void
  raggruppa(): void; separa(): void; maschera(): void; togliMaschera(): void
  capovolgi(a: 'x' | 'y'): void; ruota(g: number): void; blocca(si: boolean): void; nascondi(): void; mostraTutto(): void
  booleana(op: 'union' | 'subtract' | 'intersect'): void; rilassa(): void; aMano(): void
  strumentoTesto(): void; impilato(): void; suLinea(): void
  togliSfondo(): void; vettoriale(): void; sottotitoli(): void
  importaVideo(): void; modificaVideo(): void; ritaglia(): void
  effetti(scheda: 'stili' | 'filtri' | 'regola' | 'effetti', dove: 'elemento' | 'tavola'): void
  togliFxTavola(): void; laboratorio(): void; modificaTesto(): void
  libreria(s: SchedaLibreria): void
  zoom(f: number | 'adatta' | 'reale'): void; schermoIntero(): void
  griglia(): void; calamita(): void; righelli(): void; colonne(): void; gravita(): void; animazione(): void
  pannello(p: 'prop' | 'layers' | 'lib'): void
  guida(): void; benvenuto(): void; tasti(): void; cerca(): void
}

const PERCHE = {
  niente: 'Seleziona prima un elemento sul foglio.',
  due: 'Seleziona almeno due elementi: clicca il primo, poi tieni premuto Maiusc e clicca gli altri.',
  tre: 'Seleziona almeno tre elementi (con Maiusc).',
  foto: 'Seleziona prima una foto o un’immagine.',
  testo: 'Seleziona prima un testo.',
  linea: 'Seleziona una linea disegnata con la Penna o il Pennello.',
  gruppo: 'Seleziona prima un gruppo.',
  tavola: 'Serve almeno una tavola: aggiungila da File ▸ Aggiungi una tavola.',
  appunti: 'Prima copia o taglia qualcosa.',
  maschera: 'Seleziona un elemento ritagliato.',
  audio: 'Serve un video o un audio sul foglio.',
  fxTavola: 'Questa tavola non ha effetti.',
  bloccato: 'Seleziona prima un elemento bloccato.',
}

export function costruisciMenu(s: Stato, fa: Fa, vociFile: Voce[] = []): Menu[] {
  const c = s.c
  const objs = c ? scelti(c) : []
  const n = objs.length
  const a = c?.getActiveObject()
  const tipo = (o?: fabric.FabricObject) => o?.type ?? ''
  const eTesto = n === 1 && ['textbox', 'i-text', 'text'].includes(tipo(objs[0]))
  const eFoto = n === 1 && tipo(objs[0]) === 'image' && !(objs[0] as { isVideo?: boolean }).isVideo
  const eVideo = n === 1 && !!(objs[0] as { isVideo?: boolean }).isVideo
  const eLinea = n === 1 && ['path', 'polyline'].includes(tipo(objs[0]))
  const eGruppo = n === 1 && tipo(objs[0]) === 'group' && !isMaskGroup(objs[0])
  const tavole = c ? c.getObjects().filter(o => (o as { isArtboard?: boolean }).isArtboard) : []
  const tavolaScelta = a && (a as { isArtboard?: boolean }).isArtboard ? a : (a && c ? boardOf(c, a) : tavole[0])
  const conFx = !!(c && tavolaScelta && livelloDi(c, tavolaScelta))
  const tuttiBloccati = n > 0 && objs.every(o => bloccato(o))

  /** voce dal dizionario */
  const v = (id: VoceMenuId, esegui: () => void, altro: Partial<Voce> = {}): Voce => ({ id, ...VOCI_MENU[id], esegui, ...altro })
  const se = (ok: boolean, perche: string) => (ok ? {} : { attiva: false, perche })
  const sotto = (id: VoceMenuId, voci: (Voce | '-')[], altro: Partial<Voce> = {}): Voce => ({ id, ...VOCI_MENU[id], sotto: voci, ...altro })

  const allinea: [VoceMenuId, AlignMode][] = [['alSinistra', 'left'], ['alCentroO', 'hcenter'], ['alDestra', 'right'], ['alAlto', 'top'], ['alCentroV', 'vcenter'], ['alBasso', 'bottom']]

  return [
    { nome: 'File', voci: [
      v('nuovo', fa.nuovo), v('progetti', fa.progetti), v('salva', fa.salva),
      ...(vociFile.length ? ['-' as const, ...vociFile] : []),
      '-',
      sotto('tavolaNuova', s.formati.map((f, i) => ({ id: `tav${i}`, nome: f.label, esegui: () => fa.tavola(i) }))),
      sotto('ordinaTavole', [
        { id: 'fila', nome: 'Una sotto l’altra', esegui: () => fa.ordinaTavole('fila') },
        { id: 'griglia', nome: 'In griglia, 4 per riga', esegui: () => fa.ordinaTavole('griglia') },
      ], se(tavole.length > 1, 'Servono almeno due tavole.')),
      '-',
      v('importaImmagine', fa.importaImmagine),
      v('esporta', fa.esporta, se(tavole.length > 0, PERCHE.tavola)),
      v('esportaVideo', fa.pubblica, se(tavole.length > 0, PERCHE.tavola)),
      sotto('esportaSubito', (['png', 'jpg', 'svg', 'pdf'] as const).map(f => ({ id: `es-${f}`, nome: `In ${f.toUpperCase()}`, esegui: () => fa.esportaSubito(f) })), se(tavole.length > 0, PERCHE.tavola)),
      '-',
      v('pubblica', fa.pubblica, se(tavole.length > 0, PERCHE.tavola)),
    ] },
    { nome: 'Modifica', voci: [
      v('annulla', fa.annulla), v('ripeti', fa.ripeti), '-',
      v('taglia', fa.taglia, se(n > 0, PERCHE.niente)), v('copia', fa.copia, se(n > 0, PERCHE.niente)),
      v('incolla', fa.incolla, se(haAppunti(), PERCHE.appunti)), v('duplica', fa.duplica, se(n > 0, PERCHE.niente)),
      v('elimina', fa.elimina, se(n > 0, PERCHE.niente)), '-',
      v('selezionaTutto', fa.selezionaTutto), v('deseleziona', fa.deseleziona, se(!!a, 'Non c’è niente di selezionato.')),
    ] },
    { nome: 'Oggetto', voci: [
      sotto('ordine', [v('primo', () => fa.ordina('primo')), v('avanti', () => fa.ordina('avanti')), v('indietro', () => fa.ordina('indietro')), v('fondo', () => fa.ordina('fondo'))], se(n > 0, PERCHE.niente)),
      sotto('allinea', allinea.map(([id, m]) => v(id, () => fa.allinea(m))), se(!!c && canAlign(c), PERCHE.niente)),
      sotto('distribuisci', [v('distO', () => fa.distribuisci('h')), v('distV', () => fa.distribuisci('v'))], se(n >= 3, PERCHE.tre)),
      '-',
      v('raggruppa', fa.raggruppa, se(n >= 2, PERCHE.due)), v('separa', fa.separa, se(eGruppo, PERCHE.gruppo)),
      v('maschera', fa.maschera, se(n >= 2, PERCHE.due)), v('togliMaschera', fa.togliMaschera, se(isMaskGroup(a), PERCHE.maschera)),
      '-',
      sotto('capovolgi', [v('capO', () => fa.capovolgi('x')), v('capV', () => fa.capovolgi('y'))], se(n > 0, PERCHE.niente)),
      sotto('ruota', [v('ruotaD', () => fa.ruota(90)), v('ruotaS', () => fa.ruota(-90)), v('ruota180', () => fa.ruota(180))], se(n > 0, PERCHE.niente)),
      tuttiBloccati ? v('sblocca', () => fa.blocca(false)) : v('blocca', () => fa.blocca(true), se(n > 0, PERCHE.niente)),
      v('nascondi', fa.nascondi, se(n > 0, PERCHE.niente)), v('mostraTutto', fa.mostraTutto),
      '-',
      sotto('tracciato', [
        v('unisci', () => fa.booleana('union'), se(n >= 2, PERCHE.due)),
        v('sottrai', () => fa.booleana('subtract'), se(n >= 2, PERCHE.due)),
        v('interseca', () => fa.booleana('intersect'), se(n >= 2, PERCHE.due)),
        '-',
        v('rilassa', fa.rilassa, se(eLinea && tipo(objs[0]) === 'path', PERCHE.linea)),
      ]),
      v('aMano', fa.aMano, { spuntata: s.aMano, ...se(n > 0, PERCHE.niente) }),
    ] },
    { nome: 'Testo', voci: [
      v('testoNuovo', fa.strumentoTesto),
      v('carattere', fa.modificaTesto, se(eTesto, PERCHE.testo)),
      v('stiliTesto', () => fa.effetti('stili', 'elemento'), se(eTesto, PERCHE.testo)),
      '-',
      v('impilato', fa.impilato, se(tavole.length > 0, PERCHE.tavola)),
      v('suLinea', fa.suLinea, se(n === 2 && objs.some(o => ['textbox', 'i-text'].includes(tipo(o))) && objs.some(o => tipo(o) === 'path'), 'Seleziona insieme un testo e una linea (con Maiusc).')),
    ] },
    { nome: 'Immagine', voci: [
      v('importaImmagine', fa.importaImmagine), '-',
      v('ritaglia', fa.ritaglia, se(eFoto, PERCHE.foto)),
      v('togliSfondo', fa.togliSfondo, se(eFoto, PERCHE.foto)),
      v('vettoriale', fa.vettoriale, se(eFoto, PERCHE.foto)),
      v('filtriFoto', () => fa.effetti('filtri', 'elemento'), se(eFoto, PERCHE.foto)),
      v('regolaFoto', () => fa.effetti('regola', 'elemento'), se(eFoto, PERCHE.foto)),
      '-',
      v('importaVideo', fa.importaVideo),
      v('modificaVideo', fa.modificaVideo, se(eVideo, 'Seleziona prima un video sul foglio.')),
      v('sottotitoli', fa.sottotitoli, se(s.audio, PERCHE.audio)),
    ] },
    { nome: 'Effetti', voci: [
      v('fxElemento', () => fa.effetti('effetti', 'elemento'), se(n > 0, PERCHE.niente)),
      v('fxTavola', () => fa.effetti('effetti', 'tavola'), se(!!tavolaScelta, PERCHE.tavola)),
      '-',
      sotto('filtriSu', [v('suElemento', () => fa.effetti('filtri', 'elemento'), se(n > 0, PERCHE.niente)), v('suTavola', () => fa.effetti('filtri', 'tavola'), se(!!tavolaScelta, PERCHE.tavola))]),
      sotto('regolaSu', [v('suElemento', () => fa.effetti('regola', 'elemento'), se(n > 0, PERCHE.niente)), v('suTavola', () => fa.effetti('regola', 'tavola'), se(!!tavolaScelta, PERCHE.tavola))]),
      v('togliFxTavola', fa.togliFxTavola, se(conFx, PERCHE.fxTavola)),
      '-',
      v('genSpeciali', () => fa.libreria('genera')),
      v('laboratorio', fa.laboratorio, se(n > 0, PERCHE.niente)),
    ] },
    { nome: 'Genera', voci: [
      v('genModelli', () => fa.libreria('modelli')), v('genGeneratori', () => fa.libreria('bottega')), v('genSpeciali', () => fa.libreria('genera')),
      '-',
      v('genForme', () => fa.libreria('shapes')), v('genIcone', () => fa.libreria('icons')), v('genTexture', () => fa.libreria('textures')),
      v('genRitagli', () => fa.libreria('bricolage')), v('genPack', () => fa.libreria('pack')),
    ] },
    { nome: 'Vista', voci: [
      v('zoomPiu', () => fa.zoom(1.25)), v('zoomMeno', () => fa.zoom(0.8)), v('adatta', () => fa.zoom('adatta')), v('realeVista', () => fa.zoom('reale')),
      '-',
      { id: 'griglia', nome: 'Griglia', serve: 'Mostra una griglia sul foglio, per allineare a occhio.', tasto: 'G', spuntata: s.griglia, esegui: fa.griglia },
      { id: 'calamita', nome: 'Calamita', serve: 'Gli elementi si agganciano alla griglia e fra loro mentre li sposti.', spuntata: s.calamita, esegui: fa.calamita },
      { id: 'righelli', nome: 'Righelli', serve: 'Righelli sui bordi, per misurare.', spuntata: s.righelli, esegui: fa.righelli },
      { id: 'colonne', nome: 'Colonne', serve: 'La griglia a colonne dell’impaginazione.', spuntata: s.colonne, esegui: fa.colonne },
      { id: 'gravita', nome: 'Gravità', serve: 'Gli elementi cadono e rimbalzano: per giocare con la composizione.', spuntata: s.gravita, esegui: fa.gravita },
      '-',
      v('schermoIntero', fa.schermoIntero),
    ] },
    { nome: 'Finestra', voci: [
      v('pModifica', () => fa.pannello('prop')), v('pLivelli', () => fa.pannello('layers')), v('pLibreria', () => fa.pannello('lib')),
      '-',
      { id: 'animazione', nome: 'Animazione', serve: 'La linea del tempo per far muovere gli elementi.', spuntata: s.animazione, esegui: fa.animazione },
    ] },
    { nome: 'Aiuto', voci: [
      v('guida', fa.guida, s.studio ? {} : { nome: ASSISTENTE.nome, serve: ASSISTENTE.serve }), ...(s.studio ? [v('benvenuto', fa.benvenuto)] : []), v('tasti', fa.tasti), v('cerca', fa.cerca),
    ] },
  ]
}
