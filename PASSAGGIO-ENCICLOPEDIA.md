# Passaggio di consegne: enciclopedia, descrizioni, occhi composti e corpo a fungo (mader) → moscerino artista

Ciao. Riprendi due lavori che vanno uniti, fatti in due chat diverse l'11 dicembre 2026. Leggi tutto prima di toccare
codice.
1. **Questo** (repo `Artismi/mader`, ramo `enciclopedia`): gli abitanti di Copibolo hanno un'enciclopedia letta come
   rete di significato, una descrizione simbolica di ogni cosa, occhi composti da insetto e un corpo a fungo che dà
   valore a quello che vedono.
2. **Il moscerino artista** (repo `Artismi/stateyour`, ramo `claude/focused-einstein-mjdi0e`, file
   `PASSAGGIO-MOSCERINO.md`): un corpo a fungo che dalla parola «dice» l'indirizzo 3D di una forma, e un occhio che legge
   i disegni in pezzi.

Il compito adesso è **collegare il moscerino al lavoro già fatto qui**: un solo cervello di moscerino per abitante, che
vede, dà valore, sa com'è fatta una cosa e ne trova la forma.

---

## Chi e come
- **Andrea** è designer e artista a Torino.
  - Rispondigli in italiano, diretto, conciso e informale.
  - Corregge con messaggi brevi.
  - «Fai tutto» vuol dire: vai fino in fondo, poi riferisci.
- **Copibolo** è la città procedurale di abitanti-artisti dentro mader.
  - Il sorgente dell'agente sta in `src/lib/studio-agent/`.
  - L'app autonoma sta in `apps/artista/`, che lo copia con `node scripts/sync.mjs`.
  - Il giro live sta in `Artismi/artista-osservatore`.
- **La sessione madre** di questa chat si aspetta un messaggio breve a fine lavoro (`send_message` a `@parent`).

## Regole che non si toccano
- **Mai chiedere né maneggiare password o token.**
- **Niente AI esterne dentro Copibolo:** niente LLM e niente embedding esterni a runtime. Tutto è procedurale:
  regole, pattern sull'italiano, leggi con una fonte.
- **Rami:**
  - Questo lavoro si pusha **solo** su `enciclopedia`: mai `main`, mai merge.
  - Il moscerino vive su `claude/focused-einstein-mjdi0e` di stateyour, che da qui è in **sola lettura**.
  - Il passaggio del moscerino propone di lavorare in Copibolo sul ramo `citta-interna`: prima chiedilo ad Andrea
    (vedi «Rami» sotto).
- **Niente live senza il suo «vai live».**
- **Non cancellare né riscrivere il lavoro vecchio:** si aggiungono moduli nuovi. Le modifiche ai file esistenti
  devono essere piccole e additive.
- **Vai piano con i token.**
- **Licenze:**
  - Testi di Wikipedia e Wikizionario: CC BY-SA 4.0. Le opere derivate (i nostri `.json.gz`) restano CC BY-SA, e
    l'attribuzione è nel modulo e in `public/lessico/LICENZA-Wikipedia.txt`.
  - Lessico: MultiWordNet CC BY 3.0, con relazioni da Princeton WordNet 3.0.
  - Disegni: «Quick, Draw! Dataset — Google, CC BY 4.0».
  - FlyWire: CC BY 4.0, ma ne usiamo solo le **statistiche**, non i dati.
  - Una licenza assente vale «tutti i diritti riservati».
- **Non modificare la copia vendorizzata di stateyour** in `apps/artista/public/stateyour/camera/`: si corregge in
  stateyour e si ricopia.

## Dove sta il lavoro

### mader, ramo `enciclopedia`
Parte da `biblioteca` (commit `77ac7bd`, 10 dicembre). Sono 7 commit, l'ultimo è `9a313c3`, più quello di questo file:

| commit | cosa |
|---|---|
| `aebbfa2`, `bf0b15d` | enciclopedia: modulo e dati (37.297 incipit di Wikipedia it) |
| `25f990a`, `00a0813` | descrizione simbolica: sezioni descrittive di Wikipedia, Wikizionario, regole, eredità |
| `c8e76c9`, `e16e479` | occhi composti, corpo a fungo, `guardare.ts` |
| `9a313c3` | la vista nella vita della città (mostra, diario, scelta delle parole) |

- **`biblioteca` e `citta-interna` sono divergenti:** 50 commit solo in `biblioteca`, 280 solo in `citta-interna`.
  Portare questo lavoro su `citta-interna` vuol dire cherry-pick dei 7 commit. I file dati e i moduli nuovi entrano
  puliti; i conflitti sono probabili nelle **piccole modifiche** a `day.ts`, `mind/mani.ts`, `mind/maniDay.ts`,
  `core/types.ts` e `reader/concepts.ts`, elencate sotto: sono poche righe, si rifanno a mano. **Chiedi ad Andrea
  prima**: la regola di questa chat era «mai merge».
- **Ambiente:** ho aggiunto l'host `dumps.wikimedia.org` all'ambiente cloud «artrtr», con l'approvazione di Andrea.
  L'API di Wikipedia risponde quasi sempre 429. `thumb.wikimedia.org` non è permesso, e `upload.wikimedia.org` limita
  molto.

### stateyour
Clonato in sola lettura in `/home/user/artismi/stateyour`. È effimero: si riclona.

---

## Che cosa c'è (mader, `src/lib/studio-agent/`)

### 1. `reader/enciclopedia.ts`: l'enciclopedia come rete
- **Dati:** `public/lessico/enciclopedia.json.gz` (6,6 MB, si carica a parte con `DecompressionStream`), cioè gli
  incipit di Wikipedia it dal dump CirrusSearch del 2026-12-06.
  - 37.297 voci: 23.732 per i nomi del lessico (24.311 dei 36.934 nomi hanno almeno una voce; le disambigue sono
    risolte in più sensi) e 13.565 citate dagli incipit.
  - Ogni voce ha i suoi collegamenti verso le altre voci del file.
- **API:** `loadEnciclopedia`, `voce(parola, ctx)` (sceglie il senso: la rosa fiore, non l'araldica), `definizione`,
  `analizza`, `genere`, `parti`, `attributi`, `luoghi`, `funzioni`, `somiglianze`, `rimandi`, `catenaGeneri`,
  `partiEreditate`, `attributiEreditati`, `riassunto`, `leggiTesto(testo, soggetto)`, `genereDiFrase`, `lemmaDi`.
- **Regole** (tutte pattern sull'italiano):
  - **Genere prossimo:** «è un X», «una classe di X», «il cucciolo del X». È collegato al synset che sta sulla catena
    degli iperonimi della parola.
  - **Parti con quantità:** «ha / comprende / dotato di / formato da / caratterizzato dalla presenza di» + numero +
    nome. Il nome deve essere di categoria fisica nel lessico.
  - **Posizione delle parti:** «sul collo», «in cima», «ai lati».
  - **Parti come soggetto:** «le orecchie sono dritte».
  - **Attributi:** colori, materiali, forme, taglia, famiglia tassonomica, misure con numero e unità.
  - **Luoghi, funzioni e somiglianze** («simile a», «a forma di»).
- **Prova:** `npx tsx scripts/prova-enciclopedia.mts` con cavallo, cane, uccello, rosa, mano, sedia, vaso, albero.

### 2. `reader/descrizione.ts`: una descrizione simbolica per ogni cosa
- **Dati:**
  - `public/lessico/descrizioni.json.gz` (6,4 MB): per 13.345 voci, le sezioni Descrizione, Morfologia, Anatomia,
    Caratteristiche, Habitat, Uso…, con i titoli delle sottosezioni tra quadre («[Testa] …»), che danno la posizione
    delle parti.
  - `public/lessico/dizionario.json.gz` (1 MB): Wikizionario, per 17.601 nomi del lessico, con le definizioni del
    sostantivo («[zoologia] mammifero quadrupede…»), gli aggettivi correlati (baio, pezzato…) e gli iperonimi.
- **API:** `loadDescrizioni()` (dopo `loadConcepts` e `loadEnciclopedia`), `descrizione(parola, schema?)`, `descrivi`
  (in una riga) e `copertura`.
- **Che cosa dà:** genere, catena dei generi, definizioni, parti con quantità, posizione e attributi, poi attributi,
  aggettivi tipici, luoghi, funzioni e `propria` (vera se qualcosa è detto della cosa stessa, falsa se è tutto
  ereditato). Ogni pezzo porta la **fonte** (enciclopedia, descrizione, dizionario, lessico, regola, rimando) e, se è
  ereditato, il campo `da`.
- **Strati:**
  1. incipit;
  2. sezioni della stessa voce;
  3. dizionario: il senso scelto è quello coerente col genere dell'enciclopedia, più le altre definizioni dello stesso
     ambito;
  4. relazioni parte/tutto del lessico;
  5. regole fisse `MORFO` (quadrupede → 4 zampe, uccello → 2 ali, 2 zampe e becco, insetto → 6 zampe, mammifero →
     pelo, 4 zampe e coda, con eccezioni per primati e cetacei…);
  6. rimandi inversi del dizionario: «criniera: i crini del collo del cavallo» diventa «il cavallo ha la criniera sul
     collo»;
  7. eredità dal genere più vicino. Il puledro eredita dal cavallo, e una parte non può essere un tipo della cosa
     stessa.
- **Copertura**, su un campione di 739 nomi: 556 con descrizione propria, 182 solo ereditata, 1 senza nulla.
- **Esempi:**
  - cavallo: pelo, 4 zampe, coda, 4 zoccoli, garrese, criniera (sul collo); tipici baio, pezzato, purosangue.
  - ragno: 8 zampe, cheliceri.
  - sedia: piano orizzontale, 4 gambe, schienale; legno, paglia, plastica.
- **Prova:** `npx tsx scripts/prova-descrizione.mts`.

### 3. `eyes/occhio-composto.ts`: gli occhi composti
È la biologia delle note di stateyour (`research_notes/.../vita_neuroni_bioelettricita.md` e, nel ramo `claude/vita`,
`sensi_sistema_nervoso.md`), con Lappalainen e altri 2024 per le vie del moto.

**Le tappe:**
- **Retina:** due occhi da circa 500–700 ommatidi su reticolo esagonale.
  - Fotorecettori R1–6 (Rh1), R7 «UV» (sostituito dal blu: le foto non hanno UV, ed è dichiarato), R8 blu (Rh5) e
    verde (Rh6).
  - Adattamento di Naka–Rushton.
- **Lamina:** ON (L1) e OFF (L2), centro meno contorno.
- **Medulla:** opponenza blu–verde e «uv»–verde, bordi su tre assi, moto (correlatore di Hassenstein–Reichardt in sei
  direzioni sul contrasto, cioè T4/T5).
- **Lobula e piastra del lobulo:** figure piccole (LC11), espansione (LPLC2), flusso globale (HS/VS).
- **Sguardo attivo:** saccadi verso il saliente, con inibizione di ritorno, avvicinandosi.
- **Costo:** si contano gli impulsi.

**L'uscita:** 64 **neuroni di proiezione visivi**, cioè 7 regioni × 8 canali più 8 globali, e i tratti `vista:*`.

**API:**
- `nuovoOcchio`;
- `guarda(O, immagine, { passi, prima })`;
- `guardaUnaVolta`;
- `occhioDiRaster(R)`: dal raster di `eyes/measure.ts` dà 64 numeri arrotondati. È quello che ogni tavola ora porta in
  `visual.occhio`.

### 4. `mind/fungo.ts`: il corpo a fungo (valore e riconoscimento)
- **Cablaggio:** si genera dal seme con le statistiche di FlyWire (Dorkenwald e altri 2024): 2000 cellule di Kenyon,
  7 ingressi ciascuna.
  - **Due sottoclassi**, vista (80% ingressi visivi) e senso (80% glomeruli). APL tiene accese circa il 5%
    **per sottoclasse**: così una parola da sola accende le stesse cellule del senso che accende vedendo.
- **Ingressi:** 64 visivi, più 128 glomeruli di senso. Ogni tratto simbolico ne eccita 3 per hash, con normalizzazione
  divisiva.
- **Uscite:** per ognuna delle 10 pulsioni di `cervello.ts`, due compartimenti MBON («avvicina» ed «evita»).
  - I pesi KC→MBON partono a 1; la **dopamina li deprime** sulle cellule con traccia: il premio deprime «evita», la
    punizione deprime «avvicina».
  - Valenza = avvicina − evita.
- **Impronte dei nomi:** `ricorda` e `riconosci`, per sovrapposizione delle cellule.
- **Nello stato della città** si tiene in forma compatta (`compatta`, `scompatta`, `fungoDi(id, store)`, `riponi`):
  solo i pesi cambiati e le impronte, circa 3,6 KB per abitante. Il cablaggio si rifà dal seme.

### 5. `mind/guardare.ts`: vista + parole + descrizioni
- `sensoDi(parola)`: la descrizione come «odore» pesato. Contiene `g:` per la cosa stessa e per i generi (più deboli
  salendo), `p:` per le parti, `a:` per gli attributi e `t:` per gli aggettivi tipici. È ciò che fa condividere cellule
  al puledro e al cavallo.
- Le altre funzioni sono `nuovaVista`, `guardaCosa(V, img, nome?)`, `sentiPoi` (la dopamina), `immagina(V, parola)`
  (il valore senza vedere), `diciCosaVedi` («un cavallo, un mammifero: ha pelo, 4 zampe… — mi mette a disagio») e
  `valoreParola(F, parola)`.

### 6. Agganci nella vita della città (le sole modifiche a file esistenti)
- `core/types.ts`: in `VisualCard` c'è il nuovo campo opzionale `occhio?: number[]`.
- `day.ts`:
  - nei 4 punti dove nasce `visual` si aggiunge `occhio: occhioDiRaster(R)`;
  - all'avvio carica enciclopedia e descrizioni, dopo il lessico.
- `mind/maniDay.ts`:
  - `restituisci` passa `pn: w.visual?.occhio`;
  - in `parolaSua`, tra i suoi argomenti l'abitante sceglie più volentieri quelli che **per lui valgono**
    (`exp(4·valore)`).
- `mind/mani.ts`:
  - `Mostra.pn` e `AbM.fungo` sono nuovi campi opzionali; `esito` salva `pn`;
  - in `guardaMostra` chi guarda accende vista e parola nel proprio fungo, e il valore pesa per il 15% su `piace`;
  - poi la dopamina (bellezza = piace − 0,5) e `ricorda`;
  - se la tavola somiglia molto (oltre 0,5) a un'altra vista prima, scrive nel diario «La tavola di X su «w» mi ha
    fatto pensare a «y»» (tag `vista`).
- `reader/concepts.ts`: in fondo ci sono tre funzioni nuove, `sensoInfo`, `catenaIperonimi`, `tuttiSensi`.

### 7. Script e prove (root di mader)

| comando | cosa verifica | stato |
|---|---|---|
| `npx tsx scripts/prova-enciclopedia.mts` | 8 parole: genere, parti, 5 dita della mano | tutto bene |
| `npx tsx scripts/prova-descrizione.mts` | zampe, criniera, ali, dita, gambe, tronco, ragno a 8 zampe; copertura | tutto bene |
| `npx tsx scripts/prova-occhi.mts` | riconoscere (24/30, a caso 6), valore, moto, atteggiamento verso parole mai viste | tutto bene |
| `npx tsx scripts/prova-mostra-vista.mts` | mostra con 6 abitanti, fungo compatto, valore rosa > nebbia | tutto bene |
| `cd apps/artista && node scripts/sync.mjs && npx tsc --noEmit -p tsconfig.json` | typecheck | restano solo i 4 errori di prima (`onnxruntime-web`, `culori`), da fare dopo `npm ci` |

**Rigenerare i dati** (`scripts/enciclopedia/`, Python e bash; serve `dumps.wikimedia.org`):
- `scarica.sh NNNNN` più `estrai.py`: incipit, pezzi 00000–00011 del dump CirrusSearch.
  - **Attenzione:** lo streaming a volte tronca un pezzo (circa 80 mila voci invece di circa 133 mila). Controlla
    `log-*.txt` e rifai scaricando prima il file.
- `costruisci.py lessico.json enciclopedia.json.gz`;
- `sez.sh` + `sezioni.py` + `costruisci_sez.py`: le sezioni descrittive;
- `wikt.py`: Wikizionario, dal dump `itwiktionary-latest-pages-articles.xml.bz2`.

---

## Le misure, oneste
- **Gli incipit parlano di classificazione, non di forma.** La forma viene dalle sezioni, dal dizionario, dalle regole
  e dai rimandi inversi.
  - Le parti ereditate dal lessico sono generiche: costa e fegato da vertebrato.
  - Restano rumori: «piuma (su la)» e qualche funzione fuori tema.
- **Misure perse:** i template `{{M|5|cm}}` hanno perso l'unità durante la pulizia del wikitesto. Si corregge in
  `estrai.py` (template M e TA), ma va riestratto il dump.
- **Gli occhi sono provati solo su scene disegnate dal codice, non su foto vere,** perché Wikimedia ha limitato i
  download. Su quelle scene confondono a volte l'albero col cavallo (stesso cielo e prato).
- **I valori imparati sono deboli** (±0,03–0,17): passano alle parole simili (tulipano +, puledro −), ma pesano poco.
- **Nella mostra, con tavole molto simili, i ricordi possono essere strani.** Per questo c'è la soglia 0,5.
- **Il giro orario di `vita.ts` non usa ancora la vista:** non ci sono immagini nel mondo puro, solo le tavole in
  mostra portano `pn`.

---

## Il collegamento col moscerino artista (il compito)

### I due lavori, uno accanto all'altro

| | moscerino (stateyour, `src/forme/`) | questo lavoro (mader) |
|---|---|---|
| ingresso del senso | odore = synset del lessico → 51 glomeruli | `sensoDi`: descrizione (genere, parti con quantità, attributi) → 128 glomeruli |
| cellule di Kenyon | 2000, 5% (APL) | 2000 in due sottoclassi (vista e senso), 5% ciascuna |
| uscite | 84 = 6 pezzi × 14 numeri (l'indirizzo della forma) | 20 MBON = 10 pulsioni × (avvicina, evita): il valore |
| apprendimento | strategie evolutive, oppure delta dal maestro (l'occhio che legge) | dopamina a tre fattori (traccia × premio) dalle pulsioni |
| occhio | `occhio.js` (dal disegno al solido: palla, cubo, tornio) e `lettura.js` (pezzi per MDL) | `occhio-composto.ts`: retina → 64 neuroni di proiezione, moto, saccadi |
| memoria | `ricorda`, `richiama`, `guarda`, `riguarda` (forme, pensiero rifatto al bit) | `ricorda` e `riconosci` (impronte sulle cellule), compatte nello stato |
| risultato chiave | a generalizzare è l'**occhio**; dalla sola parola una forma nuova non si indovina, perché la correlazione odore–disegno è **zero** con gli odori dal lessico | il valore passa per **descrizione** (puledro ← cavallo); si riconosce dalla vista (24/30) |

### Perché si incastrano
Il moscerino lascia aperto il punto **«un odore che porti la forma»**: le parti di WordNet sono semantiche (stanze,
cucine) e servirebbe un lessico di **parti visive**. **`descrizione.ts` è proprio quel lessico**, fatto a regole da
fonti aperte:
- sedia: piano, 4 gambe, schienale;
- tavolo: 4 gambe, piano;
- albero: tronco, rami, chioma o foglie;
- casa: porta, finestre, tetto;
- uccello: 2 ali, 2 zampe, becco.

Le parti arrivano con quantità, posizione («sul collo», «in cima») e forma («dritte», «arrotondata»).
**Non è ancora misurato** se questo nuovo odore correla coi disegni: è la prima cosa da fare.

### Il piano proposto, in ordine
Tutto è da proporre ad Andrea in due righe prima di partire; il ramo per Copibolo va confermato.

1. **Misura: odore dalle descrizioni contro disegni.**
   - Nel banco di stateyour (`ricerca/esperimenti/`, sul ramo del moscerino) rifai il confronto «somiglianza d'odore ↔
     somiglianza dei disegni» sulle 90 parole, con l'odore preso da `sensoDi(parola)` invece che dai synset.
   - Servono i tre `.json.gz` e `concepts`/`enciclopedia`/`descrizione`: o si esporta da mader un `odori-descrizione.json`
     (parola → tratti pesati) con uno script, oppure si fa girare lo script in mader leggendo
     `src/forme/dati/parole.json`.
   - **Se correla** (anche poco più di zero): l'istinto del moscerino ha finalmente materia; rifai le prove 13 + 11.
   - **Se non correla:** scrivilo in `FORME.md` e passa al punto 2, che non dipende da questo.
2. **Dalle parti alla forma, a regole: la descrizione come proposta per `lettura.js`.**
   - Una piccola tabella con fonte (Biederman per i geoni, o simili) va dalla parte al pezzo:
     - gamba, zampa, palo, tronco, stelo, colonna → `colonna`;
     - tetto, falda → `tetto`;
     - chioma, testa, fiore, palla → `palla`;
     - guglia, cono, punta → `cono`;
     - piano, sedile, schienale, corpo, base → `blocco`;
     - le quantità 2 e 4 → pezzi **doppi a specchio**;
     - «in cima», «sul collo» → posizione verticale.
   - La si usa come **partenza** dell'occhio che legge e si tiene solo se fa risparmiare bit (MDL, già lì). È un
     maestro in più per `insegna`, senza AI esterne.
   - Misura: bit e IoU sulle 28 parole mai viste, contro la partenza dai ricordi.
3. **Un solo corpo a fungo per abitante, con più uscite.**
   - Unisci il cablaggio: stesse cellule di Kenyon dal seme, ingressi
     - di vista (`occhio-composto`, i 64 neuroni di proiezione del disegno o della tavola),
     - di senso (`sensoDi`),
     - e, se serve, gli odori-synset del moscerino;
   - e due famiglie di uscite:
     - **valore**: gli MBON di `fungo.ts`, con la dopamina dalle pulsioni;
     - **forma**: le 84 uscite del moscerino, con il delta dall'occhio che legge.
   - Il moscerino ha mostrato che a generalizzare è l'occhio, e le cellule di vista ne sono l'equivalente nel corpo a
     fungo. Tieni `fungo.ts` com'è e aggiungi un modulo nuovo (per esempio `mind/moscerino.ts`) che lo estende; non
     riscriverlo.
4. **Il moscerino artista nella città.** È il piano del suo passaggio, più quello che c'è qui:
   - vendorizza le forme in `apps/artista/public/stateyour/forme/`: `src/forme/*.js` più `dati/indirizzi.json`, con un
     `LEGGIMI.md` che dica ramo, commit e «non si modifica qui». Chiedi prima di toccare il `LEGGIMI.md` di
     `stateyour/`;
   - abitante «moscerino»: ogni giorno impara dalle tavole del giorno e, davanti a una parola nuova, **guarda** e
     propone in piazza la forma («somiglia a una candela, con due pezzi di sedia»). Ora può anche dire **com'è fatta**
     (`descrivi`) e **quanto gli piace** (fungo). Conserva solo il pensiero (poche decine di byte per cosa) più il suo
     fungo compatto;
   - solidi delle parole in `citta.js` (artista-osservatore): primitive three oppure SDF smussato, come chiede Andrea.
     Il valore del fungo può decidere **quali** solidi un abitante mette davanti alla sua sala;
   - `hands/forma.ts`: stampo 3D accanto allo stampo 2D.
5. **La vista anche nel giro orario.** I luoghi della città hanno le loro tavole e i loro solidi. Dai a
   `cervello.percepisci` anche i tratti `vista:*` e `vedo:*` di quello che c'è nel luogo, calcolati quando la tavola
   nasce. Nel mondo puro non ci sono pixel: si usano i `pn` salvati.
6. **Prove a ogni passo:**
   - le 4 di mader;
   - le 13 + 11 di stateyour (`node test/test_forme_moscerino.mjs`, `node test/test_forme_decodifica.mjs`);
   - la foto della città (`strumenti/foto-citta.mjs`) prima di mostrare qualunque cosa ad Andrea.

### Che cosa resta aperto
- **Foto vere.** Serve un modo stabile di avere immagini: o le tavole e le opere della città stessa, o un permesso di
  rete adatto, che va chiesto ad Andrea con gli strumenti di ambiente. `thumb.wikimedia.org` non è permesso e
  `upload.wikimedia.org` limita molto.
- **Dettagli sottili** (il palo del lampione nel moscerino; le zampe sottili negli occhi): un giudice che pesi il
  contorno.
- **Odore delle 90 parole contro 345 categorie di Quick, Draw!:** più disegni vuol dire più ricordi, ma la licenza dei
  disegni va tenuta (CC BY 4.0).
- **Le citazioni di Gemini** (preprint arXiv 2026, licenze Text2CAD e TU-Berlin): non verificate.
- **Le unità delle misure nel dump** (vedi sopra).

---

## Un cervello per ognuno: la mente (la direzione di Andrea da qui in poi)
Andrea: «da qui costruiamo un cervello per ognuno di loro, per la creazione di immagini mentali e la rappresentazione,
insieme al resto: la mente». Non è un modulo in più: è il modo di tenere insieme quello che c'è. Ogni abitante ha **un**
cervello, fatto di pezzi che esistono già o quasi, e che si parlano solo per segnali (come i «loci» di `cervello.ts`).

### I pezzi e da dove vengono

| organo | fa | c'è già | dove |
|---|---|---|---|
| occhi | vedono: retina → 64 neuroni di proiezione, moto, saccadi | sì | `eyes/occhio-composto.ts` |
| senso delle parole | l'«odore» di una cosa: genere, parti con quantità e posizione, attributi | sì | `reader/descrizione.ts` + `mind/guardare.ts` (`sensoDi`) |
| corpo a fungo | codice sparso (cellule di Kenyon), valore per pulsione (dopamina), riconoscere | sì | `mind/fungo.ts` |
| forma (il moscerino) | dalla parola o dal disegno all'**indirizzo** 3D (pezzi, Sculta-Pipe) | sì, in stateyour | `src/forme/moscerino.js`, `lettura.js`, `occhio.js` |
| chimica e pulsioni | bisogni, sostanze, aria dei luoghi; premio e punizione | sì | `mind/cervello.ts` (da Creatures) |
| mente simbolica | credenze, progetti, conversazioni, memoria del giro | sì | `mind/mente.ts`, `vita.ts`, `conversa.ts`… |
| **immagine mentale** | rendere l'indirizzo e guardarlo con i propri occhi | **da fare** | vedi sotto |
| **sonno** | ripassare il giorno: generare e riconoscere a vuoto, consolidare | in parte (`sogno` in `cervello.ts`) | vedi sotto |

### L'immagine mentale: generare e riconoscere insieme
È il ciclo «analisi per sintesi» (macchina di Helmholtz, Dayan e altri 1995). Il nostro generatore e il nostro lettore
sono procedurali, senza reti esterne.
1. **Parola → senso.** `sensoDi(parola)` dà parti con quantità e posizione («4 gambe», «schienale», «criniera sul
   collo»).
2. **Senso → indirizzo.** Il moscerino d'istinto (le uscite forma del corpo a fungo), oppure la tabella parti→pezzi del
   punto 2 del piano. Il risultato è un programma di pezzi.
3. **Indirizzo → immagine.** Il solido si rende: `alfabeto.compila` per l'SDF; poi vista di fronte o isometrica a
   pochi pixel, oppure mappa di profondità con `occhio.js`.
4. **Immagine → occhi.** L'abitante **guarda la propria immagine mentale** con `occhio-composto`. Le cellule di vista
   si accendono come se la cosa fosse lì, quindi:
   - riconosce cosa ha immaginato;
   - sente quanto gli piace (fungo);
   - nota cosa manca rispetto alla descrizione (se mancano le «4 gambe», l'indirizzo è sbagliato).
5. **Correggere.** Se quello che vede non torna col senso, cambia l'indirizzo e lo tiene solo se fa risparmiare bit:
   MDL, già nel moscerino (`collassa`/`ripensa`, che è una ricerca a rami con seme, non «quantistica»).
6. **Usare.** L'immagine mentale diventa:
   - il soggetto di una tavola: lo stampo in `hands/forma.ts`, i volumi in `hands/disegno.ts`;
   - il solido davanti alla sala;
   - la cosa di cui parla in piazza.
   Si conserva **solo il pensiero** (il seme, il ricordo di partenza, i rami tenuti), che si rifà al bit.

**Il sonno** (per ogni abitante, la notte, già prevista in `cervello.sogno`):
- ripassa le immagini mentali del giorno e le tavole viste, cioè genera e riconosce a vuoto (wake-sleep);
- rinforza le impronte usate e lascia decadere le altre;
- estrae i **macro-pezzi** ricorrenti dai propri indirizzi, cioè le «astrazioni» alla DreamCoder o ShapeCoder, fatte
  in JS. Lo stile di ognuno diventa una libreria di pezzi propri.

**Che cosa rende ognuno diverso:**
- il seme del cablaggio (le cellule di Kenyon);
- i geni di `cervello.ts` (pulsioni, carattere);
- quello che ha visto e vissuto (pesi e impronte);
- la sua libreria di macro-pezzi.

Lo stesso «cavallo» si immagina diverso da abitante ad abitante, ma riconoscibile.

**Costi da tenere d'occhio:**
- lo stato per abitante oggi pesa circa 3,6 KB di fungo; più i pensieri (decine di byte per cosa) e i macro-pezzi;
- il tempo: rendere e guardare un'immagine mentale costa qualche millisecondo (occhio a circa 500 ommatidi, griglia
  piccola). Va misurato con tutta la città.

### La ricerca di Gemini (incollata da Andrea l'11 dicembre): cosa tenere
Il rapporto è utile come mappa. **I numeri e le licenze non sono verificati qui**, salvo quelli già nelle note di
stateyour (FlyWire: circa 139 mila neuroni, circa 2000 cellule di Kenyon per lato, circa 7 ingressi, licenza
CC BY 4.0). Come già scritto in `PASSAGGIO-MOSCERINO.md`, il primo rapporto di Gemini aveva numeri inventati e previsioni
smentite dalle misure: **trattalo come ipotesi**.

**Da tenere:**
- **Normalizzare l'ingresso prima del 5%:** Dasgupta e altri 2017, il codice di hash del moscerino come LSH.
  `fungo.glomeruli` lo fa già (normalizzazione divisiva); per i 64 neuroni visivi c'è solo la sottrazione della media.
  Da controllare.
- **Le cellule di Kenyon visive esistono** (γd e αβp, con pochi ingressi: mediana circa 3). Giustifica la sottoclasse
  vista di `fungo.ts`. Va controllata la fonte citata (PMC11228034) prima di usarne i numeri.
- **Non è la regola del delta.** La dopamina deprime KC→MBON; la regola del delta del moscerino è una distillazione dal
  lettore, non biologia. Va bene, ma va detto così.
- **Odore con iperonimi e meronimi (esperimento 1 di Gemini).** Corrisponde al nostro punto 1 del piano, e
  `sensoDi` ha già generi e parti, con le parti dalle descrizioni e non solo da WordNet.
- **Grammatiche di forma con split e ripetizione** (CGA, Müller 2006; Stiny 1980) e **geoni** (Biederman 1987): sono
  la base della tabella parti→pezzi e degli operatori «specchio» e «ripeti», che si pagano in bit solo se risparmiano.
- **Macro-pezzi** (DreamCoder, ShapeCoder; e-graph alla Szalinski/egg): l'idea si fa in JS puro. Le librerie vanno
  verificate prima di copiarne qualunque cosa.
- **Senza gradienti:** node perturbation (Werfel, Xie e Seung 2005) scala meglio della perturbazione di tutte le
  sinapsi; la regola 1/5 regola il passo. CMA-ES è troppo pesante per il browser.

**Critiche giuste da tenere a mente:**
- eguagliare il lettore su 10 parole è memoria, non generalizzazione;
- una lista piatta di pezzi perde gerarchia e ordine (serve la struttura: chi sta sopra chi, cosa scava cosa);
- scegliere il modo dell'occhio dalla categoria del lessico è rigido;
- «collasso» è una metafora: è una ricerca a rami con seme.

**Esperimenti proposti da Gemini, adattati a noi** (soglie fissate prima di guardare i risultati):
1. **Odore dalle descrizioni** (`sensoDi`) contro odore dai synset, sulle parole mai viste: si vuole −10% di bit medi
   senza peggiorare di oltre il 5% le parole viste. È il nostro punto 1, e si fa per primo.
2. **Da 10 a 50 parole viste:** il divario tra parole viste e mai viste deve scendere di almeno il 15%.
3. **Node perturbation contro perturbazione dei pesi:** almeno −5% di bit a parità di 500 valutazioni per parola, su
   5 semi.

**Domande aperte** (anche nostre):
- la grammatica minima;
- la composizione («torre + campana → campanile»: serve una relazione spaziale, «sopra», che la descrizione già dà in
  parte con «in cima» e «sul collo»);
- quanto il maestro procedurale aiuti o vincoli;
- come allineare bit e IoU al giudizio «è una casa?». Ci sono già i giudici e il pubblico della città
  (`eyes/judgement.ts`, la mostra).

### L'ordine consigliato per costruire la mente
1. **Esperimento 1** (odore dalle descrizioni), come sopra.
2. **Tabella parti→pezzi** con fonte (geoni o CGA), usata come proposta per `lettura.js`, misurata in bit e IoU.
3. **`mind/immagine.ts`** (nuovo): parola → senso → indirizzo → resa → occhio → riconoscere, valutare, correggere. Con
   una prova: le 28 parole mai viste del moscerino; «l'abitante riconosce la propria immagine mentale» almeno quanto
   riconosce i disegni veri.
4. **Un solo corpo a fungo per abitante**, con uscite valore + forma (`mind/moscerino.ts`, che estende `fungo.ts`).
5. **Il sonno:** ripasso, impronte e macro-pezzi propri, dentro `cervello.sogno` o un modulo accanto.
6. **Nella città:** immagini mentali come soggetti delle tavole, solidi davanti alle sale, parole in piazza. Il tutto
   sul ramo che Andrea sceglie, niente live.

---

## Tutti gli apparati: l'individuo e la comunità (la stessa cura del cervello per ognuno)
Andrea: «anche il parlato e i dibattiti. Ognuno diventa pensatore autonomo con una struttura complessa. La ricerca
copre una parte, ma serve la stessa attenzione alle mani e a tutti gli apparati che fanno l'individuo e la comunità nel
simulatore, e il cervello».

### Il principio, uguale per ogni apparato
Ogni apparato va portato allo stesso livello del cervello:
1. **Un fondamento con fonte.** Una legge o un modello pubblicato (biologia, psicologia, linguistica, sociologia), non
   regole messe a mano. I numeri vengono dalle fonti; le soglie dei test non si allentano.
2. **Appartiene all'individuo.** Ha uno stato proprio, nasce da un seme e dai geni di `cervello.ts`, si eredita dai
   genitori (come `nasceDa`), cambia con l'esperienza e si salva compatto nello stato.
3. **Parla con gli altri per segnali comuni.** Sono i loci di `cervello.ts` (pulsioni, sostanze, aria), i tratti
   `vista:*`/`vedo:*`, i codici delle cellule di Kenyon e il senso delle parole (`sensoDi`). Niente chiamate dirette
   tra apparati che ne saltino uno.
4. **Ha una misura e una prova.** C'è uno script in `scripts/prova-*.mts` con soglie fissate prima, e si dichiara cosa
   non funziona.
5. **È procedurale.** Niente AI esterne; le librerie vanno verificate nella licenza.

**Il ciclo di ogni ora c'è già** in `vita.ts`: percepire → sentire (chimica) → decidere (`cervello.decidi`) → agire
(oggetti, gesti, mani, parlare) → esito → premio o punizione. La notte c'è il sogno (`cervello.sogno`). Gli apparati
nuovi vanno **dentro** questo ciclo, non accanto.

### La mappa: cosa c'è e cosa manca
I file sono in `src/lib/studio-agent/`. Le fonti in corsivo sono da leggere e verificare prima di usarne i numeri.

**1. Percezione**
- C'è:
  - occhi composti (`eyes/occhio-composto.ts`);
  - misure, giudizio e gusto di un'immagine (`eyes/measure.ts`, `judgement.ts`, `gusto.ts`, `occhioDi.ts`, «parole
    visive» in `visual-words.ts`);
  - lettura da pittore (`hands/leggere.ts`, `vedere.ts`, `sguardo.ts`, `parti.ts`, `schema.ts`);
  - orecchio (`suono/ascolto.ts`).
- Manca:
  - un solo percorso: oggi gli occhi composti e le misure di `measure.ts` corrono separati. `measure` è «cosa misura un
    designer», l'occhio composto è «cosa vede un corpo»: vanno uniti nei neuroni di proiezione del fungo;
  - l'orecchio come organo dell'individuo, sul modello del sistema uditivo (banco di filtri cocleari, *Patterson e
    altri, gammatone*), che porti il suono nel fungo come la vista;
  - l'attenzione visiva legata alle pulsioni: chi ha fame guarda il cibo (salienza pesata dalla valenza del fungo).

**2. Corpo e chimica**
- C'è: `mind/cervello.ts` (da Creatures: pulsioni, sostanze, aria, geni, stadi di vita), i bisogni e gli oggetti di
  `vita.ts`.
- Manca:
  - l'energia vera: vista, pensiero e parola costano impulsi (`fungo.impulsi`, `occhio.impulsi`), ma il conto non torna
    alla fame (note di stateyour: ATP per impulso). Basta un locus «stanchezza» che salga con gli impulsi;
  - la fatica delle mani e la voce che si stanca.

**3. Cervello**
- C'è: corpo a fungo, moscerino (in stateyour), concetti a tre fattori di `cervello.ts`, sogno.
- Manca:
  - unirli (vedi «Un cervello per ognuno»);
  - ruoli diversi per le classi di cellule di Kenyon: γ veloce, α′β′ di passaggio, αβ stabile (*Aso e altri 2014*). È
    il modo naturale di avere memoria breve e lunga nello stesso fungo;
  - il complesso centrale per orientarsi (nella città e nella rete delle parole): è una bussola ad anello, un attrattore
    (*Seelig e Jayaraman 2015; Kim e altri 2017*).

**4. Mente e pensiero**
- C'è:
  - credenze, proposizioni, conversazioni (`mind/mente.ts`, `pensiero.ts`, `ragiona.ts`, `capire.ts`);
  - attenzione e spazio di lavoro (`spazio.ts`, «livello 1 di PROGETTO-COSCIENZA.md», documento da cercare in
    artista-osservatore);
  - curiosità e ricerca (`arte.ts`, `ricerca.ts`, `atlante.ts`);
  - intenzione (`intenzione.ts`, `intention.ts`), scuola e lezioni (`scuola.ts`, `lezioni.ts`), poetica
    (`poetics.ts`).
- Manca:
  - che il pensiero si appoggi al cervello: le credenze nascono da esperienze con un valore (fungo), le immagini mentali
    entrano nello spazio di lavoro, l'attenzione è la competizione dello spazio di lavoro globale (*Baars; Dehaene e
    Changeux*) tra quello che vale di più adesso;
  - un **modello degli altri** per ognuno (teoria della mente): cosa credo che tu creda e voglia. È il seme dei
    dibattiti veri;
  - la **struttura complessa** come una mente fatta di molte parti, ciascuna una piccola abitudine misurata (*Minsky,
    la società della mente*, come mappa, non come codice).

**5. Parlato e lingua**
- C'è:
  - il realizzatore italiano (`voice/lingua.ts`, da Porto Vecchio);
  - frasi che dicono una relazione (`voice/semantic.ts`), scrittura e conclusioni (`voice/scrittura.ts`,
    `conclusioni.ts`);
  - dire un pensiero già formato (`mind/parla.ts`), conversazioni come pensiero ad alta voce (`mind/conversa.ts`);
  - adesso c'è anche quello che dicono vedendo (`guardare.diciCosaVedi`).
- Manca:
  - la produzione come nel modello di Levelt (*Speaking, 1989*), in tre tappe:
    - **concettualizzare**: cosa dire, dallo spazio di lavoro e dal valore;
    - **formulare**: lessico e sintassi, `lingua.ts`;
    - **articolare**: la voce, il ritmo, le pause; si possono dare a `suono/` come prosodia.
  - un **idioletto per ognuno**: parole preferite (il fungo dice quali valgono), lunghezza delle frasi, figure
    retoriche. Si eredita e si contagia tra chi si frequenta (`cervello.contagio` lo fa già per la chimica);
  - la **comprensione**: chi ascolta analizza la frase (`reader/`), ne ricava la proposizione e la valuta con il proprio
    fungo e le proprie credenze. Oggi il parlato passa come struttura già fatta;
  - la **lingua della comunità** che deriva: le parole nuove della città (motivi, nomi) che si diffondono o muoiono
    (*modelli di Naming Game, Steels*).

**6. Dibattiti e argomentazione**
- C'è:
  - argomentazione di Dung con attacchi pesati (`mind/argue.ts`);
  - le voci del dibattito interno, ognuna col suo criterio (`voices.ts`, `criteria.ts`), la retorica emergente
    (`retorica.ts`);
  - la riunione e la redazione (`riunione.ts`, `redazione.ts`), il giudice (`giudice.ts`), la commedia (`commedia.ts`).
- Manca:
  - che ogni abitante argomenti **dalle sue credenze**: il suo grafo di argomenti, con pesi dalla sua esperienza (il
    valore nel fungo, quante volte la credenza è stata confermata sul corpo, come in `cervello.sogno`);
  - un **dibattito tra persone**: ognuno attacca e difende, chi ascolta cambia idea secondo la stima per chi parla e la
    forza dell'argomento. Questo c'è già in piccolo per le credenze del corpo;
  - il ragionamento come strumento sociale: si ragiona per convincere e per valutare chi ci vuole convincere (*teoria
    argomentativa, Mercier e Sperber 2011*). Dà la misura: un dibattito è riuscito se chi ascolta cambia idea quando
    l'argomento è migliore, non quando parla il più stimato;
  - la memoria dei dibattiti nei fatti della città (`fatti.ts`), con chi aveva ragione dopo, alla prova del corpo.

**7. Mani**
- C'è: le mani della città e il passaggio di mano (`mind/mani.ts`, `maniDay.ts`), circa 60 strumenti in `hands/`
  (disegno, forma, schema, personaggi, figure, vettori, tavola, motore…), officina e codice vivo (`officina.ts`,
  `officinaCitta.ts`, `ricette.ts`, `hands/codiceVivo.ts`), la mano nei geni (`cervello.manoACaso`, `manoGeni`).
- Manca: la **mano come corpo**. Oggi la mano è un insieme di gusti e metodi; il tratto non ha fisica. Con leggi del
  movimento con fonte, ogni abitante avrebbe una mano riconoscibile:
  - minimo jerk (*Flash e Hogan 1985*);
  - legge di potenza dei due terzi tra velocità e curvatura (*Lacquaniti e altri 1983*);
  - legge di Fitts per i movimenti mirati;
  - tremore fisiologico, pressione e velocità che cambiano lo spessore;
  - parametri dai geni e dall'età, e stanchezza a fine giornata.

  Serve anche il **circuito mano–occhio**: chi disegna guarda il proprio tratto con gli occhi composti (copia
  efferente: quello che si voleva fare contro quello che si vede) e corregge. È la stessa analisi per sintesi
  dell'immagine mentale, in piccolo.

  Infine l'**imitazione vera**: chi impara da un maestro (oggi `M.maestri`) ne copia i parametri del gesto, non solo
  il gusto.

**8. Memoria e cultura**
- C'è: i fatti (`fatti.ts`), la biblioteca (`biblioteca.ts`), le raccolte e il deposito (`raccolte.ts`), il territorio
  delle tavole (`territorio.ts`), il quaderno degli strumenti (`quaderno.ts`), il cassetto (`hands/cassetto.ts`), i nomi
  (`nomi.ts`), l'enciclopedia e le descrizioni.
- Manca:
  - la **memoria personale** come episodi (*Tulving*): cosa ho visto, fatto, detto, con chi, quanto valeva. Si
    consolida nel sonno e si dimentica secondo una legge (*curva dell'oblio, Ebbinghaus*). Oggi c'è il diario, ma senza
    oblio né richiamo per somiglianza;
  - il richiamo per somiglianza col corpo a fungo: un'impronta richiama gli episodi che ha accanto.

**9. Comunità**
- C'è:
  - la città e la vita (`citta.ts`, `vita.ts`): relazioni, affetto, stima, litigi, contagio della chimica, credenze
    dette in piazza con filtro di stima;
  - nascita ed eredità (`cervello.nasceDa`, `mani.eredita`), maestri;
  - allestimento delle sale, cantiere della città, curatori, redazione, osservatorio, laboratorio condiviso,
    intelligenza della città (`intelligenza.ts`), musica insieme (`suono/insieme.ts`).
- Manca, con modelli con fonte:
  - la **diffusione della cultura**: gusti, parole, gesti che si diffondono per somiglianza e si stabilizzano in gruppi
    (*Axelrod 1997*);
  - l'**evoluzione culturale** con prestigio, conformismo e anticonformismo (*Boyd e Richerson*). I geni `imitazione` e
    `ostinazione` ci sono già in `mani.ts`;
  - i **limiti dei legami**: quanti amici si possono tenere (*numero di Dunbar*, da scalare al costo di un legame nel
    simulatore);
  - la **divisione del lavoro** che emerge dai mestieri (`sospese.ts` ha già «spinte verso un mestiere»).
  - La misura della comunità: gruppi, stili e idioletti che si distinguono e durano, senza che nessuno li scriva.

**10. Suono e musica**
- C'è: beat, musica, musica fatta insieme, ascolto, video (`suono/`).
- Manca: la voce come organo, cioè la prosodia del parlato (tappa «articolare» di Levelt), e l'ascolto come percezione
  nel fungo (punto 1).

### L'ordine consigliato (dopo i primi passi della mente)
1. **Comprendere e argomentare dalle proprie credenze.** Chi ascolta valuta col proprio fungo; i dibattiti tra persone
   usano `argue.ts`.
   - Misura: chi cambia idea, perché, e se dopo aveva ragione.
   - Prova: `scripts/prova-dibattito.mts`.
2. **La mano come corpo.** Minimo jerk, due terzi, Fitts, tremore, più il circuito mano–occhio.
   - Prova: due abitanti, stesso soggetto, tratti riconoscibili (un classificatore a regole sulle statistiche del
     tratto li separa).
3. **Idioletto e lingua della comunità.** Parole preferite dal fungo, contagio tra chi si frequenta, Naming Game.
   - Misura: idioletti distinti che durano.
4. **Memoria episodica con oblio e richiamo per somiglianza**, consolidata nel sonno insieme ai macro-pezzi della forma.
5. **Energia che torna al corpo** (impulsi → stanchezza) e **orecchio** nel fungo.
6. **Comunità:** diffusione culturale (Axelrod), prestigio e conformismo, limiti dei legami. Si misura sulla città
   intera, nella pagina città e coi fatti.

Ogni passo si fa con un modulo nuovo, agganci piccoli nei file esistenti, una prova con soglie fissate prima, e un
messaggio breve ad Andrea e alla sessione madre.

---

## Stato dei lavori (aggiornato a fine sessione: cosa è già fatto del piano sopra)

| passo | fatto | dove | misura |
|---|---|---|---|
| esperimento 1: odore dalle descrizioni | sì | `scripts/esperimenti/odore-forma.mts` | vedi sotto |
| forme del moscerino dentro Copibolo | sì | `apps/artista/public/stateyour/forme/` | |
| immagine mentale | sì | `mind/immagine.ts`, `scripts/prova-immagine.mts` | vedi sotto |
| immagine mentale nella vita | sì | `vita.ts` (notte), `day.ts` (`caricaForme`) | |
| dal corpo alla mente | sì | `guardare.credenzeDalCorpo`, `vita.ts` (notte) | vedi sotto |
| la mano come corpo | sì | `hands/manoCorpo.ts`, `scripts/prova-mano.mts` | vedi sotto |
| la mano motoria nel disegno a mano | sì | `hands/amano.ts` (`ManoDisegno.motoria`), `hands/atelier.ts` | vedi sotto |
| **il cervello di ognuno, da cui passano le azioni** | sì | `mind/individuo.ts`, `scripts/prova-individuo.mts` | vedi sotto |
| **il pensiero unico multilivello** | sì | `mind/pensiero-unico.ts`, `scripts/prova-pensiero.mts` | vedi sotto |
| riposo del fungo (omeostasi notturna) | sì | `fungo.riposa`, `vita.ts` (notte) | |
| **il sonno: ripasso, sogni, oblio** | sì | `mind/sonno.ts`, `vita.ts` (notte), `scripts/prova-sonno.mts` | vedi sotto |
| macro-pezzi nel sonno | sì, prima versione | `sonno.ts` (`store.macro`) | si contano le coppie di pezzi ricorrenti; non ancora usati per immaginare |
| dibattito con vigilanza epistemica | sì | `conversa.ts` (`ascoltano`) | la qualità dell'argomento pesa più della stima; non c'è ancora una prova dedicata |
| circuito mano–occhio | sì | `hands/manoCorpo.ts` (`occhio`) | nel tratto lento lo scarto scende da 1,70 a 1,27 px; nei gesti veloci non serve (Woodworth) |
| memoria episodica | sì | `sonno.ts` | |
| energia: la fatica del pensare va al sonno | sì | `vita.ts` (impulsi del fungo → bisogno di sonno) | |
| vista nel giro di ogni ora (le sale) | sì | `vita.ts` (`vistaDi`, `guardare.trattiDaPn`) | |
| registro dei cervelli: ogni parte del programma li raggiunge | sì | `individuo.registra` / `cervelloRegistrato` | |
| musica d'insieme dal cervello di chi suona | sì | `hands/assemblea.ts` (`musicaDi`) | eccitazione → densità e vuoto, valore del tema → squilibrio e contrasto |
| mano dai geni e dall'età | sì | `manoCorpo.manoMotoriaDi` (dal registro) | |
| un solo corpo a fungo con uscite forma | **no** | | |
| idioletto, lingua della comunità | **no** | | |
| orecchio (il suono nel fungo) | **no** | | |
| comunità (diffusione, prestigio, conformismo, legami) | **no** | | |

**Dettagli dei passi fatti:**
- **Esperimento 1.** Il moscerino impara dal maestro sulle 56 parole viste, poi dice le 28 mai viste; le soglie erano
  fissate prima.
  - Sole parti: le mai viste migliorano del 10,8% (soglia superata), ma le viste peggiorano del 34% (oltre il 5%):
    **soglia non superata**.
  - Secondo tentativo, dichiarato dopo aver visto il primo: parti più identità della parola. Viste −1,2%, mai viste +6%.
  - Diagnosi (Spearman tra odore e disegni): dai synset −0,09, dalle sole parti +0,16.
  - Lettura: le parti portano forma ma confondono le parole viste. Da qui le due strade dell'immagine mentale: ricordare
    se la cosa è nota, comporre dalle parti se no. Da confermare su un'altra divisione delle parole.
- **Immagine mentale.**
  - Un abitante impara 90 cose da 6 disegni ciascuna.
  - Riconosce i disegni che non ha visto il 25% delle volte; riconosce come sé le proprie immagini mentali il 26%
    (il caso è l'1%).
  - Le cose mai disegnate si compongono dalle parti, con i geoni. Per esempio la giraffa: corpo, 4 zampe a specchio,
    collo, coda e testa; «mi ricorda un lampione».
  - Il pensiero conservato pesa 29 byte e rifà la stessa forma.
- **Dal corpo alla mente.** Di notte il valore imparato dal corpo a fungo diventa la credenza «x vale», con fonte
  «corpo», e la mente la sostiene. Nella prova «la rosa vale» viene 0,50, contro 0,25 per la nebbia.
- **La mano come corpo.** Ci sono:
  - la legge dei due terzi: β stimato 0,29–0,33, misurato a 1 kHz con un filtro a 80 ms;
  - la legge di Fitts;
  - il minimo jerk;
  - un rumore che cresce con la velocità ed è continuo nel tempo;
  - il tremore 8–12 Hz, che cresce con la stanchezza.

  Su 48 tratti, 47 sono riconosciuti come della mano giusta (a caso sarebbero 8).
  **Non controllato a occhio sulla tela.**
- **La mano motoria nel disegno.** `amano.tratto` usa la mano motoria quando c'è: il tremito di prima viene spento e
  lo spessore segue la pressione del movimento. L'atelier dà a ogni abitante la sua mano: per ora solo dal nome, non
  ancora dai geni di `cervello.ts` (temperamento, ordine e forza sono già nella lista `MANO`).

**Il cervello di ognuno e il pensiero unico** (richiesta di Andrea: «tutte le azioni devono passare dal loro cervello»;
«non perdere nessuna prestazione vecchia, unire tutto in un unico ragionamento multilivello: visuale, semantico
relazionale, concettuale, musicale e ritmico, dinamico e rappresentativo, illustrativo e immaginifico»):
- **`mind/individuo.ts`.** `cervelloDi(id, stato, mente)` fa tre cose:
  - `valuta(parola)`: la valenza del fungo per pulsione, pesata dai bisogni di adesso, più la credenza «x vale»;
  - `eccitazione()`: adrenalina, novità, rabbia, paura;
  - `esito(segnale)`: dopamina sulle cellule della cosa appena fatta (`attende`). Più `scegli(opzioni)`, che è un
    softmax con la temperatura data dall'eccitazione.

  I valori restano in memoria finché il fungo non cambia.
- **Dove passa adesso:**
  - **ogni ora** (`vita.ts`): `decidi` di Creatures riceve anche la voce del cervello per ogni oggetto possibile; a fine
    ora il cervello impara dai bisogni scesi o saliti;
  - **conversazioni** (`conversa.ts`, opzione `cervello`): il tema pesa per il corpo di chi apre, chi prende la parola è
    anche quanto è acceso e quanto la cosa gli importa, e l'esito (accordo, convincere, scontro) torna al fungo di
    ognuno;
  - **gesti in città**: la parola scelta col cervello;
  - **soggetto delle tavole** (`maniDay.parolaSua`): scelto col cervello;
  - **mostra**: già col fungo;
  - **notte**: immagine mentale, credenze dal corpo, riposo del fungo;
  - **commedie in piazza** (`commedia.ts`, opzioni `pensa` e `pensieri`): i pensieri entrano in gara nello spazio di
    lavoro; se vincono, chi apre li dice a tutti i livelli e l'altro risponde col proprio.
- **Tutto è additivo:** senza le opzioni nuove, `conversa` e `commedia` fanno come prima, e le 6 prove vecchie passano.
- **`mind/pensiero-unico.ts`.** `pensa(id, stato, parola)` lega tutti i livelli:
  - concetto: genere e catena;
  - relazioni: parti con quantità e posto, attributi, dove sta, a cosa serve, a cosa somiglia;
  - credenze;
  - immagine mentale guardata;
  - suono, dalle corrispondenze tra sensi con fonte:
    - valenza → modo (Hevner; Juslin e Laukka);
    - eccitazione → tempo;
    - grandezza → registro (Spence 2011);
    - tondo o spigoloso → timbro (bouba/kiki);
    - parti → ritmo euclideo (Toussaint);
  - dinamica;
  - valore.

  Ne escono una salienza e una frase. Esempio: «La giraffa: dei mammiferi, con lingua, arto, collo, pelle; la vedo in 5
  pezzi; si muove, la sento grave, aspra, in minore, 5 colpi su 8». `nelloSpazio` lo mette nello spazio di lavoro
  (`spazio.ts`, nuovo tipo «pensiero»).
- **Limiti visti:**
  - i valori del fungo saturano dopo molte esperienze; per questo c'è il riposo notturno, ma va tarato;
  - il motivo è una rappresentazione e **non è ancora collegato a `suono/insieme.ts`**: il prossimo passo è che la
    musica fatta insieme prenda modo, tempo, registro, timbro e ritmo dai pensieri di chi suona;
  - qualche genere grammaticale e plurale delle descrizioni è sbagliato («un rosacee»);
  - alcune misure di Wikipedia sono senza unità.

**Il sonno** (`mind/sonno.ts`; Andrea: «di notte sognano»). Si aggiunge a quello che la notte già faceva, che resta:
il sogno di Creatures, l'immagine mentale, le credenze dal corpo, il riposo del fungo. Le tappe:
1. **Episodi.** La giornata (`v.oggi` più il diario di oggi) diventa episodi: dove, con chi, cosa, quanto valeva.
   L'oblio segue Ebbinghaus, R = e^(−t/S).
2. **Sonno lento.** Ripassa gli episodi carichi, da 1 a 3 volte secondo l'emozione (Wilson e McNaughton; Payne), e la
   dopamina li rinforza.
3. **REM.** Il sogno ricombina un episodio di oggi con un altro di oggi o di 5–7 giorni fa (dream-lag), a volte con un
   salto lontano nel lessico (Stickgold; Cai). La minaccia pesa una volta e mezza (Revonsuo). La cosa sognata è
   l'immagine mentale di due cose fuse.
4. **Sveglia-sonno.** Gli occhi guardano l'ibrido e il fungo dice cosa ci riconosce; il legame diventa una credenza
   debole «x con y», di fonte «sogno».
5. **Risveglio.** Gli elementi del sogno diventano argomenti. L'incubo dà adrenalina, il bel sogno un po' di premio
   (alla chimica, non al valore delle cose). Il diario: «Ho sognato: ero nel giardino con Bea, c'era un ragno che aveva
   qualcosa di rosa; si sentiva qualcosa di sommesso, 2 colpi su 12, in minore».

**Misure** (8 notti finte):
- consolidamento: il ragno vale −0,36 per chi dorme, contro −0,26 per chi non dorme;
- il ragno entra nell'88% dei sogni, contro il 33% delle giornate;
- l'aquilone senza emozione è dimenticato, i ragni dei primi giorni no.

**Rischio:** la minaccia che domina i sogni, più gli argomenti che i sogni rinforzano, può diventare un'ossessione
(ruminazione). Il riposo del fungo la frena, ma va guardato sulla città vera.

**Il cervello collegato a tutto** (Andrea: «prima collegare il cervello a tutto»). In `individuo.ts` ci sono quattro
strumenti comuni, e senza cervello registrato fanno esattamente come prima:
- `scegliPer(id, lista, r, parole)`: scegli tra opzioni;
- `vuole(id, p, r, parole)`: «lo fa?». La probabilità di prima viene spostata dal valore delle cose in gioco e
  dall'eccitazione;
- `quantoVale(id, parola)`;
- `esitoPer` e `vedeEImpara`: com'è andata torna al cervello. `vedeEImpara` lo fa anche guardando il codice visivo.

`maniDay.preparaMani` registra i cervelli all'inizio della giornata di studio, la vita a ogni ora.

Dove passa adesso:
- **studio** (`day.ts`): andare a lavorare, ripetere, rompere il copione, imitare, cambiare linguaggio, insistere sulla
  finitura, amare la tavola. Chi ha fatto la tavola la guarda coi suoi occhi e l'esito (riuscita, tenuta) torna al suo
  cervello (`maniDay.restituisci`);
- **commedie**: lasciare o entrare in un culto, discutere una lettura, fondare un culto;
- **intelligenza della città**: un'idea che passa da uno all'altro, resistere, entrare o fondare un gruppo, un'impresa;
- **vita**: dove andare seguendo un'idea, fare un gesto e con quale filtro, prendere un argomento da chi parla, venire
  all'appuntamento, studiare in biblioteca, aprire uno studio, segnalare una lacuna;
- **raccolte**: curarle e scegliere il tema;
- **cantiere**: allargare la sala;
- **ragionare sulle letture**: negare;
- **riunione**: il voto, dove conta anche quanto il tema vale per chi vota.

Prova `prova-individuo` punto 4: con p = 0,3, senza cervello lo fa il 30% delle volte; con la fame e il pane che la
sazia, il 65%.

Le scelte di stile (nomi di culti, colori, disposizioni) restano a caso di proposito.

Restano fuori:
- la redazione e il curatore, che sono di Copibolo e non degli abitanti;
- i nomi;
- il moscerino della forma;
- l'unificazione dei tre sistemi di valore;
- l'eredità dei parametri del cervello.

**Azione libera, non elenchi** (Andrea: «non deve essere una lista di possibilità, deve essere azione libera: le regole
alla base descrivono la somma di tutte le mosse possibili, dentro cui muoversi; un controllo capillare di ogni
parametro»). File: `mind/mano-libera.ts`.
- **L'idea.** Le regole di ogni strumento (`hands/tools*.ts`, `propose` e `apply`) e del gesto in città (`vita.gesto`)
  descrivono già tutto lo spazio delle mosse. Ogni decisione dentro (dove, quanto, che colore, quale variante) è un
  numero chiesto alla sorgente `r`. Ora quella sorgente è il cervello di chi fa.
- **Come funziona.** Ogni numero vale Φ(b_k + W_k·x + ε_k), dove x è il contesto (il senso della parola su cui lavora
  e i suoi bisogni) e ε è l'esplorazione. Una mano nuova dà numeri uniformi come il caso, quindi niente varietà persa.
- **Come impara.** Dopo il gesto, il `delta` della tavola sposta ogni numero nella direzione della sua esplorazione
  (perturbazione dei nodi, Werfel e altri 2005). L'esplorazione si allarga o si stringe con la regola di 1/5
  (Rechenberg). I primi 24 numeri di ogni gesto sono suoi; oltre torna il caso.
- **Dove agisce:**
  - in `studio.runStudio` (opzione `ToolCtx.manoLibera`): la scelta dello strumento e tutti i suoi numeri;
  - in `day.ts`, per chi ha la scheda o è al lavoro;
  - nel gesto in città.
- **Peso:** circa 1,5 KB per abitante nello stato (`manoLibera`).
- **Prova** (`prova-mano-libera`): uno strumento con tre numeri liberi e due parole con mosse buone diverse. Dopo 400
  gesti l'errore scende da 0,71 (a caso) a circa 0,23, e la mossa dipende dalla parola.
- **Non verificato nel browser:** gli strumenti veri usano la tela, che nella prova non c'è.

## Ogni numero da un cervello (mind/agire.ts)

Chi agisce passa a tutto quello che fa il proprio cervello come sorgente dei numeri. Niente elenchi da cui scegliere:
le regole di ogni attività descrivono lo spazio delle mosse, e ogni numero che chiedono viene dalla mano libera di chi fa.

- **La sorgente** (`sorgente(caso)`): una pila di chi agisce. `agisce(id, attività, parola, fn, esito?)` mette `id` in cima
  finché `fn` finisce (anche asincrona); `entraOra(id, …)` fa lo stesso senza blocco e restituisce l'uscita, che può portare
  l'esito. Fuori dalla pila agisce **Copibolo**, con un cervello suo (id `copibolo`, stato in `citta.copibolo` o nello stato
  dello studio). Il caso resta solo come rumore dell'esplorazione.
- **La mano libera senza limite**: oltre il 24° numero i parametri si riusano a giro (k mod 24); prima, dal 25° tornava il caso.
  I primi 24 si comportano come prima.
- **Dove**: la giornata dello studio (`day.ts`: Copibolo sulla parola del giorno; la tavola, la ricerca, l'opera di chi lavora;
  la regia della sequenza; ogni scheda di chi la fa). Dentro c'è tutto quello che chiamano: scrittura (writer, scrittura),
  musica, reel, atlante, officina, scena, intenzione, nomi. La giornata della città (`citta.ts`, Copibolo) e l'ora di ogni
  abitante (`vita.ts`): tutto quello che succede nella sua ora viene dal suo cervello.
- **Imparare**: ogni attività ha i suoi parametri (`attivita:<nome>`). L'esito arriva così: tavola, ricerca e opera da
  tenuta + interesse; regia dalla media delle schede; l'ora dai bisogni scesi; quello che resta (Copibolo) a fine giornata.
- **Restano al caso, di proposito**: muffa, acqua, materiali (la natura), e i generatori a seme (beat, musica, montaggio,
  regia, coreografo). Il seme però viene ora dal cervello, e ricalcolarli dal seme resta possibile.
- **Prove**: `scripts/prova-agire.mts` (uniforme prima di imparare; impara anche sui numeri dal 25° al 60°; fuori dalla pila
  agisce Copibolo). `giro-citta`: 200 cervelli su 200 imparano dalle loro ore, circa 16 s al giorno, 9–10 MB.

## Verso un cervello vero: previsione, incertezza, memoria (ramo `claude/tender-galileo-z8gs4l`)

Piano e fonti: il rapporto «Cervello vero per gli abitanti» nel repo `stateyour` (`reports/`, ramo `claude/tender-galileo-z8gs4l`).
Fatti i passi 0–2 del piano, tutti in `mind/cervello.ts`:
- **immaginazione** (`immagina`): per ogni oggetto il calo atteso di ogni bisogno e ora anche quanto lo fa salire (`su`, il
  costo), per fascia del giorno (`fb/fn`), ricombinati coi bisogni di adesso e di tra due ore. Le cose mai provate valgono a
  priori quanto la media delle cose note (`priore`), e la stima sta tra osservato e priore secondo la fiducia;
- **incertezza**: passo di Kalman per oggetto (`p`), una sorpresa la riapre, l'errore medio (`e`) è l'affidabilità, e quello
  che non si prova da dieci giorni perde metà della fiducia (`u`);
- **memoria degli episodi** (`c.epi`, 64 per abitante): si scrive per sorpresa o per peso, sopravvive alla notte, si richiama
  per somiglianza dei tratti, recenza e forza; il sogno ripassa per primi gli episodi che i concetti prevedono peggio;
- **decisione** (`decidi`): previsione, ricordo e abitudine sono tre stime della stessa cosa, fuse per fiducia (non sommate);
  il valore si campiona (Thompson), frenato dove si conoscono costi e nei prudenti; la perseveranza cala dopo una delusione;
- **modi** per le prove: `modoCervello('pieno' | 'abitudine' | 'stretta' | 'nosogno' | 'giornata' | 'caso')`, `MISURA`,
  `spiaDecisioni`;
- **la noia** (`vita.ts`): non cresce dormendo, e lo svago la toglie davvero (prima stava a 0,96 in ogni modo).

Prove: `npx tsx scripts/prova-cervello-vero.mts` (svalutazione e inversione distinguono il cervello intero dall'abitudine;
lo spavento è una guardia, perché anche l'abitudine impara in un colpo solo). Città: `npx tsx scripts/misura-cervello.mts
<modo> 6 <seme>`. Su 3 semi: ore con un bisogno sopra 0,8 pieno 37%, solo abitudine 47%, programma 71%; ma col cervello
intero la noia resta a 0,35 (0,07 con l'abitudine): sceglie l'ora per l'ora e lo svago, che rende poco per volta, perde.
È il limite del passo 3 (la mappa e la pianificazione su più ore), il prossimo da fare.
Costo: ~16 s per giorno come prima; lo stato sale da ~10 a 11,5 MB.


### Passi 3–8 (fatti)
- **3 Mappa e piano** (`cervello.ts`, `guardaMappa`, `dove`): ognuno impara dove porta ogni azione e che cosa c'è in ogni luogo; per ogni opzione immagina l'ora dopo.
- **7 Opzioni / strada lunga**: iterazione del valore sui luoghi fino a tre ore avanti, senza tornare da dove si è (prova T9: 0,81 contro 0,50 dell'abitudine).
- **4 Psi**: bisogni di certezza e competenza (`c.ps`), modulatori (`psi`, `umore`), curiosità per il progresso dell'apprendimento (guardia C1 «televisore rumoroso»).
- **5 Altre menti** (`mente.ts`: `altri`, `sente`, `detto`, `credeChe`): ognuno sa che cosa credono gli altri; nelle conversazioni si dice quello che l'altro non sa, o lo si corregge («l'altra volta dicevi che…»). Prova Sally-Anne T18.
- **6 Nomi delle cose** (`NOMI`, `nomeDi`, `udito`, `capito`, `colMioNome`): gioco dei nomi; ognuno parla col suo nome («la pressa», «la pedana») e la città converge (prova L1; `giro-citta` stampa il consenso).
- **8 Eredità**: il gene del cervello ha due byte nuovi, lungimiranza (`lungi`, sostituisce GAMMA) e fiducia nei ricordi (`memo`); i giovani esplorano e imparano di più (`giov`).
- Non fatto: memoria di lavoro a slot, NARS, gusto. Prove: `npx tsx scripts/prova-cervello-vero.mts 20` (tutto bene).

### Ragionare con quello che si è vissuto (`mind/vissuto.ts`)
Prima le conversazioni giravano su slogan di mestiere («il racconto conta, è il mestiere»), alla domanda «perché?» un
abitante su tre non sapeva rispondere e l'altro si fidava lo stesso; «ci sono passato» veniva detto anche del «ragno»
(era una sensazione del fungo davanti a una parola, non un'esperienza). Adesso:
- gli episodi del cervello (`Ricordo`, con la sorpresa `d`) diventano **fatti** raccontabili: quando, dove, con chi, che
  cosa è cambiato nei bisogni, se me l'aspettavo («ieri sera ero al bancone: la noia è sparita, e non me l'aspettavo»);
- si parla anche **della propria vita**: chi apre può raccontare un fatto che l'altro non sa (15% delle conversazioni);
- le **prove**: al «perché?» si risponde prima con un caso proprio; chi è d'accordo porta il suo («anche a me…»), chi non
  lo è porta il caso contrario; un caso vissuto convince più di un principio (vigilanza epistemica);
- l'**induzione della condizione** (NARS in piccolo: casi pro e contro, `prove`, `veritaDa`): due casi opposti si
  confrontano su ora, compagnia e posto, e ne esce «allora dipende da quando ci vai: la mattina sì, la sera no»;
- senza risposta al perché, chi ha chiesto non si fida a scatola chiusa (salvo i creduloni);
- l'istinto del fungo sulle parole ha la sua fonte, `pelle` («lo sento a pelle»); `corpo` resta per le cose provate;
- le frasi pratiche sono dette come le dice chi le ha provate («la tavolata sazia», «l'orto fa compagnia»);
- sogni senza «3 colpi su 12» (la musica del sogno detta a parole, non sempre), senza ripetizioni e senza «di il»;
  l'immagine mentale detta a parole (`comeE`: «un blocco grande, con due blocchi a specchio accanto e una palla a
  destra»); il diario dell'opera a più mani dice che cosa hanno fatto.
Prova: `npx tsx scripts/prova-ragionare.mts 3` (soglie fissate prima; tutto bene). Il «dipende» è ancora raro (poche
volte in tre giorni): i casi contrari sullo stesso oggetto sono pochi finché la città è giovane.

## Per cominciare
1. Leggi questo file (anche «Un cervello per ognuno» e «Tutti gli apparati»), poi `PASSAGGIO-MOSCERINO.md` e `FORME.md` (stateyour, ramo `claude/focused-einstein-mjdi0e`),
   poi `PASSAGGIO-CITTA.md` (artista-osservatore).
2. In mader, sul ramo `enciclopedia`, lancia le 4 prove: devono dire «tutto bene».
3. Proponi ad Andrea in due righe:
   - **(a)** la misura del punto 1 (l'odore dalle descrizioni contro i disegni);
   - **(b)** su quale ramo portare tutto in Copibolo: cherry-pick di `enciclopedia` su `citta-interna`, oppure
     continuare qui.
4. Poi procedi, e a fine lavoro manda un messaggio breve alla sessione madre.
