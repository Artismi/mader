# Creative OS Studio — passaggio di consegne

Ramo: `claude/eager-volta-uvv0hz` (repo `Artismi/mader`; prima `claude/trusting-bardeen-01d03o`). Cartella: `apps/studio/`.
Stato al 17/12/2026, alla chiusura del lavoro. Per ripartire leggi prima `PASSAGGIO-STUDIO.md` nella radice del repo.

---

## 1. Le richieste (parole dell'utente)

1. «Impacchettare una versione del software di grafica di Creative OS, con tutti i filtri, gli effetti, gli strumenti,
   i generatori procedurali e di pattern, tutto quello che abbiamo creato assieme, non più per la città ma per l'uso
   da parte dell'utente, template procedurali ecc.»
2. «Che funzioni tutto offline, poi verifica che tutto funzioni come deve, sia correttamente collegato e completo;
   la disposizione di menù e sottomenù va potenziata e mancano ancora diversi elementi.»
3. «Tutto modificabile dall'utente; a livello di UX/UI deve essere tutto a prova di bambino, leggibile e
   comprensibile, ergonomico a livello cognitivo, di comprensione e di uso. I nomi comprensibili, menù leggibili,
   anteprime e gerarchie di disposizione di strumenti ed effetti, regolazioni. Si deve capire al volo ogni cosa
   a cosa serve e come funziona.»

La 1 è fatta. La 2 è a metà (offline quasi completo; verifica, menù ed elementi mancanti da fare). La 3 è da fare.

---

## 2. Cosa è stato fatto

### 2.1 L'app (commit `f1dd671`)

- **`apps/studio/`**: Next.js 16 in esportazione statica + Electron 32. Niente account, niente server, niente città.
- **Nessun codice duplicato.** `scripts/sync.mjs` copia da `src/` la chiusura degli import dell'editor
  (`creative-studio.tsx`) e dei pannelli `src/components/studio/bottega/`; i moduli legati alla città sono
  sostituiti dagli stub in `apps/studio/senza-citta/` (stesso percorso relativo). Le copie sono in `.gitignore`.
  **Le modifiche si fanno sempre in `src/`, mai nelle copie.**
- **Bottega** (`src/components/studio/bottega/BottegaPanel.tsx` + `motore.ts`): gli strumenti di
  `studio-agent/hands` messi in mano all'utente. Catena di passi, semi, varianti (4 alla volta), anteprima,
  inserimento nel canvas, ricette salvabili/esportabili (`localStorage 'cos-studio:ricette'`, file JSON
  `creative-os-ricetta`), shader dell'utente (`'cos-studio:shader'`), impostazioni (formato, tono, parole, gusto,
  colori, qualità).
- **Modelli** (`modelli.ts` + `ModelliPanel.tsx`): 20 modelli procedurali sul motore di composizione
  (copertine, locandine, elenchi, serie numerate…), «Sorprendimi», arte generativa dentro le tavole, modelli
  dell'utente costruiti dalle ricette.
- **Editor**: `LibPanel` ha le schede Modelli · Bottega · Genera · Pack · Caratteri · Forme · Icone · Texture ·
  Bricolage (Modelli predefinita). La finestra di salvataggio nasconde «Cliente» e «Descrizione per l'IA» quando
  non ci sono clienti.
- **Progetti**: archivio IndexedDB (`src/app-studio/archivio.ts`), import/export `.cosproj`, pulsante «File» in
  basso a sinistra.
- **Guida** «Che cosa c'è nello Studio» (stub di `cervello-dashboard.tsx`).
- **Desktop**: protocollo `studio://` che serve `out/` senza server; electron-builder (AppImage/tar.gz, NSIS +
  portable, DMG), `publish: null`.
- **CI**: `.github/workflows/studio.yml` costruisce gli installer su Linux/Windows/macOS con
  `workflow_dispatch` o con un tag `studio-v*` (il tag `studio-v1.0.0` non è ancora stato spinto).

Collaudato con Playwright: editor, Bottega (catena Pattern→Flusso→Caleido), tutti i 39 strumenti uno per uno,
Modelli, anteprima = PNG scaricato, app Electron (salva, riapri, il progetto resta).

### 2.2 Offline (lavoro di questo turno, in questo commit)

| Cosa | Come |
|---|---|
| Caratteri Google + Fontshare | `scripts/offline.mjs` scarica in `public/offline/caratteri/` le famiglie citate nel codice (542 famiglie, 2582 facce, solo latino, ~32 MB) e scrive `indice.json` |
| Traduzione dei fogli CSS | `public/caratteri-offline.js` trasforma un URL `fonts.googleapis.com` / `api.fontshare.com` in `@font-face` locali |
| Web | `public/sw.js` (service worker): precache di app, caratteri, modelli (`out/offline/precache.json`, 1377 file, scritto da `scripts/precache.mjs` dopo la build); registrato in `StudioApp.tsx` solo in produzione su http(s) |
| Desktop | `electron/main.js` intercetta `https:` e risponde ai fogli dei caratteri con i file locali; il resto passa alla rete se c'è |
| Trascrizione (Whisper) | modello `whisper-tiny` quantizzato in `public/models/` (~46 MB), wasm di onnxruntime in `public/vendor/ort-transformers/`; `transcription-worker.ts` usa prima i file locali |
| Font dei laboratori | `sync.mjs` copia anche `apps/artista/public/fonts` (prima davano 404) |
| Script | `prebuild`/`predev` = sync + offline; `postbuild` = precache; `npm run offline` da solo |

Collaudo a rete bloccata (web, prima apertura): unica richiesta esterna rimasta `fonts.googleapis.com` ×1
(al primo avvio il service worker non è ancora attivo); un 404 su `/library/manifest.json`. Prima erano
`fonts.googleapis.com` ×5 + `api.fontshare.com` ×43 + 404 sui font dei laboratori.

---

## 3. Progetto completo di quello che resta

A, B, C e D sono fatti, più gli effetti sulla tavola intera (sotto, lo stato). Ordine consigliato per il resto:
anteprime e gerarchie (E), personalizzazione (F), rilascio (G).

### A. Offline e collaudo (richiesta 2) — FATTO

Cosa è cambiato:
- Tutti i caricamenti di caratteri passano da `libraries/font-css.ts` (`aggiungiFoglioCaratteri`): nello Studio
  costruisce i `@font-face` dai file locali (`window.__cosCaratteri`, impostato in `StudioApp.tsx`), e chiede alla
  rete solo le famiglie mancanti e solo se c'è connessione. In Creative OS funziona come prima.
- `/library/manifest.json`: `sync.mjs` copia `public/library` se c'è, altrimenti scrive un manifest vuoto.
- Whisper nel worker: i percorsi di modelli e wasm sono assoluti (dentro un worker `blob:` quelli relativi fallivano).
- `offline.mjs` dice il vero: «pronti» solo se tutto è scaricato, elenca quello che manca; con
  `STUDIO_OFFLINE_RIGOROSO=1` (impostato nella CI) la build fallisce se manca qualcosa.
- Electron: spenti aggiornamento componenti e rete di fondo di Chromium.
- Bottega, «Ombra / estrusione»: nei formati non quadrati non era mai utilizzabile (un livello a tutto foglio ha
  scala lato lungo/lato corto = 1,25 e il criterio chiedeva < 1,2). Ora esclude solo ciò che copre davvero tutto il
  foglio (`sagoma` in `studio-agent/hands/tools2.ts`). Si usa per esempio sopra «Parola come immagine».

Collaudo a rete bloccata (Playwright su `out/` e Electron con xvfb), tutto senza richieste esterne:

| Area | Esito |
|---|---|
| Web, prima apertura | 0 richieste esterne, 0 file mancanti, 0 errori |
| Electron | 0 richieste dalla pagina, 64 facce e 45 fogli caratteri locali |
| Caratteri scaricati | 552 famiglie / 2625 facce (~32 MB) |
| Whisper (video → sottotitoli) | OK, modello da `/models` |
| Generatori (Bottega) | 44/44 (Ombra dopo la correzione); quasi tutti < 1 s |
| Effetti / Filtri / Modelli | 55/55 · 31/31 · 20/20 |
| Esporta PNG / JPG / SVG / PDF | OK |
| Salva e riapri progetto | OK |

Limiti noti:
- Il modello «Diviso anni 70» (arte «albero») impiega ~40 s in un browser senza GPU: è il generatore, non la rete.
- Restano online di proposito: immagini da prompt (pollinations) e il collegamento newsletter nell'export della
  landing. Manca ancora il badge «serve internet» nell'interfaccia (va in D/E).
- Electron 32 (Chromium 128): valutare l'aggiornamento; in 128 alcuni elementi flex senza altezza esplicita
  risultavano alti 0 (corretto nei campioni di tono della Bottega).
- Non collaudati: export video, import di immagini da disco (va fatto a mano, servono file e finestre di sistema).

### B. Fondamenta UX «a prova di bambino» (richiesta 3) — FATTO (le fondamenta)

- **Dizionario** `src/components/studio/nomi.ts`: strumenti (13, nomi semplici e tasti veri), gruppi della barra
  (Seleziona · Forme · Disegna · Aggiungi), comandi, famiglie di effetti, schede della Libreria. Ogni voce ha
  nome, «a cosa serve», «come si usa», tasto.
- **Suggerimento** `src/components/studio/Suggerimento.tsx` al posto di `title`: riquadro con nome, tasto, a cosa
  serve, come si usa; si apre anche da tastiera.
- **Barra strumenti** larga con icona + nome sotto e gruppi titolati; barra in basso con interruttori a parole
  (Griglia, Calamita, Righelli, Colonne, A mano, Gravità, Animazione), Annulla/Ripeti con testo.
- **Barra in alto**: Guida (o Art Director in Creative OS, da `edizione.ts`), Salva, Esporta, Pubblica; tolto il
  doppione «Launch Hub».
- **Pannello di destra** Modifica · Livelli · Libreria; quando nulla è selezionato propone 4 azioni e
  «Parti da un modello pronto o da un generatore». Etichette di posizione a parole (Da sinistra, Dall'alto…).
- **Regolazioni**: nome, valore, unità e ↺ Ripristina (pannello Modifica, effetti; nella Bottega i parametri dei
  passi hanno nomi semplici, `NOMI_REGOLAZIONI` in `BottegaPanel.tsx`, e i riferimenti interni sono nascosti).
- **Libreria** in griglia 3×3 con icona e nome, una riga che spiega la scheda, ricerca «Cerca in …».
- **Effetti**: schede Stili/Filtri/Regola/Effetti spiegate, famiglie con nomi semplici, miniature con suggerimento.
- **Bottega**: gli strumenti non ancora usabili sono cliccabili e dicono cosa serve (`cosaServe` in `motore.ts`).
- **Esporta**: «Cosa vuoi salvare · Tipo di file (con spiegazione) · Dimensione», pulsante «Salva il file».
- **Leggibilità**: passata su tutti i pannelli: testo ≥ 10 px, grigi ≥ `text-white/55`, colori al passaggio
  mai più scuri della base. Le regole sono in `CLAUDE.md`.
- **Primo avvio**: benvenuto di 4 pagine (`app-studio/Benvenuto.tsx`), riapribile dalla Guida; la Guida
  (`senza-citta/components/ui/cervello-dashboard.tsx`) spiega strumenti, dove trovare cosa e i tasti.

Da fare dentro B, rimasto per i blocchi successivi: raggruppare Base / Avanzate nelle regolazioni lunghe,
mini‑anteprima nei suggerimenti (E), salvataggio automatico e progetto d'esempio al primo avvio, intestazioni
ancora in maiuscoletto nella Bottega e nel dialogo «Salva progetto».

### C. Barra dei menù con sottomenù (richiesta 2) — FATTO

- **Barra dei menù** sopra la barra del progetto: File · Modifica · Oggetto · Testo · Immagine · Effetti · Genera ·
  Vista · Finestra · Aiuto (`src/components/studio/menu/`). Uguale nel web, in Electron e in Creative OS.
  - `BarraMenu.tsx`: tendine e sottomenù (portale nel body), mouse e tastiera (frecce, Invio, Esc). In fondo a
    ogni tendina una riga dice **a cosa serve** la voce sotto il mouse, o **perché è spenta**
    («Seleziona almeno due elementi…»).
  - `costruisci.ts`: che cosa c'è nei menù; ogni voce chiama una funzione vera dell'editor (oggetto `fa` in
    `creative-studio.tsx`) e si spegne quando non si può usare. Nomi e frasi in `VOCI_MENU` di `nomi.ts`.
  - `azioni.ts`: copia/taglia/incolla/duplica/elimina, seleziona, sopra e sotto, capovolgi, ruota, blocca,
    nascondi, zoom, scelta file.
  - `eventi.ts`: i menù aprono schede di altri pannelli (Modifica ▸ Effetti, Libreria ▸ Generatori…) con un
    evento della finestra; chi si apre subito dopo riceve comunque l'ultimo comando.
- **Cerca un comando** (Ctrl+K o il pulsante in alto a destra): trova ogni voce per nome o per «a cosa serve».
- **Tasti utili** (Aiuto): tutti i tasti che funzionano davvero, in un foglio.
- Lo Studio passa le sue voci al menù File (`vociFile`): «Apri un progetto da file…», «Salva il progetto come
  file…». Il vecchio pulsante «File» in basso a sinistra è tolto.
- Electron: su Windows e Linux niente menù nativo (era un doppione inglese e le sue scorciatoie potevano
  togliere Ctrl+Z, Ctrl+C… al foglio); sul Mac resta il minimo di sistema (app, Modifica, Finestra).
- Corretti strada facendo:
  - «Porta dietro a tutto» (Ctrl+[) e «indietro di uno» non scendono più sotto la tavola (l'oggetto spariva);
  - la cronologia registra il foglio iniziale (il primo disegno ora si annulla);
  - Ctrl+Z subito dopo una modifica non salta più un passo (la modifica in attesa si registra prima);
  - il Pennello disegna scuro (bianco sulla tavola bianca non si vedeva).

Non fatto (scelta): «Recenti», «Salva come…», «Impostazioni documento», «Preferenze», «Ripristina disposizione»,
«Converti testo in forme»: non esiste ancora la funzione dietro, e un menù non deve promettere voci finte.

### D. Elementi mancanti da collegare (richiesta 2) — FATTO

- Testo ▸ **Testo a blocchi…** (`StackedTextPanel`, tradotto e reso leggibile).
- Oggetto ▸ Forme e linee ▸ **Ammorbidisci la linea…** (`PathRelaxPanel`, tradotto e reso leggibile).
- Oggetto ▸ Forme e linee ▸ Unisci / Sottrai / Tieni solo l'incrocio; Testo ▸ Scrivi lungo una linea.
- Immagine ▸ **Ritaglia la foto**, Togli lo sfondo, Trasforma in disegno, **Importa un video…**,
  **Modifica il video…**, Sottotitoli automatici (prima: solo doppio clic o drag and drop).
- File ▸ **Esporta un video…** (apre Pubblica, dove c'è la registrazione delle tavole animate),
  **Esporta subito** in PNG/JPG/SVG/PDF, **Importa un'immagine…**, Aggiungi una tavola, Metti in ordine le tavole.
- Verificato e già a posto: `celestial-library` è già nelle Forme; i Generatori espongono tutti gli strumenti
  registrati in `hands/tools.ts` tranne i tre della città (`ricetta`, `codice`, `fotocosmo`): gli altri moduli di
  `hands/` sono aiutanti, non strumenti; `creative-studio.tsx.broken` era già stato eliminato.

### Effetti e filtri sulla tavola intera (richiesta di questo giro) — FATTO

«Gli effetti e i filtri devono potersi applicare alla tavola come livello o al singolo elemento.»

- Nel pannello Effetti, in cima: **Dove metterli · Solo questo elemento / Tutta la tavola**. Con una tavola
  selezionata vale solo «Tutta la tavola». Dal menù: Effetti ▸ Effetti su tutta la tavola, Filtri pronti ▸ Su
  tutta la tavola, Luce e colore ▸ Su tutta la tavola.
- Come funziona (`fx/livello.ts`): un livello **«Effetti della tavola»**, grande quanto la tavola, mostra dal
  vivo tutto quello che sta *sotto* di lui; filtri, regolazioni ed effetti (gli stessi dell'elemento, motore fx)
  vanno su quel livello. Quello che sta sopra resta pulito: lo si sposta in Livelli.
  - si rifà da solo a ogni modifica della tavola; mentre si trascina o si scrive si nasconde, così si vede il
    disegno vero; non prende i clic (passano agli oggetti sotto);
  - pulsanti «Nascondi effetti» e «Togli dalla tavola»; Effetti ▸ Togli gli effetti dalla tavola;
  - nel progetto salvato non c'è l'immagine (si rifà all'apertura, all'annulla e al ripeti), solo gli effetti
    (`isFxLayer`, `fxBoard`, `fxNascosto` in `canvas-serial.ts`);
  - risoluzione doppia (massimo 4096 px di lato), così l'esportazione a 2× resta nitida.
- Limiti: gli effetti *animati* degli oggetti sotto il livello si vedono fermi dentro il livello; una tavola ruotata
  non è gestita (il livello resta dritto).

Collaudo di questo giro (rete bloccata, browser ed Electron): menù e sottomenù, voci spente con il motivo, Ctrl+K,
tasti, raggruppa/separa, ruota, duplica/elimina, sopra e sotto, testo a blocchi, ammorbidisci, importa immagine,
ritaglia, esporta subito, livello della tavola (filtro, aggiornamento, annulla/ripeti); effetti e filtri 86/86,
modelli 20/20, esportazioni PNG/JPG/SVG/PDF, salvataggio: tutto OK, zero richieste esterne, zero errori.
Da provare su un Mac vero: Cmd+C / Cmd+V sul foglio con il menù di sistema (sul Mac restano le voci Taglia/Copia/Incolla).

### Generatori chiari e tavole fatte da Copibolo (richiesta di questo giro) — FATTO

«La sezione dei generatori è una confusione totale […] dovrebbe vedere tutti i vari singoli generatori, quello della
muffa, quello dei pattern, quello delle combinazioni di pattern già disposti […]. E quando gli chiedi di creare una
tavola, tutto quello che ha imparato l'Artista Osservatore con Copibolo deve essere trasmesso alle operazioni del
sistema, che adesso genera un'immagine con l'AI, ci mette sopra un testo e basta.»

- **Pannello Generatori** (`bottega/GeneratoriPanel.tsx`, catalogo in `bottega/generatori.ts`): schede singole con
  anteprima, nome e «a cosa serve», in gruppi: Natura che cresce (Muffa, Albero, Cristallo, Roccia e neve, Bolle) ·
  Linee e movimento · Pattern · **Pattern già composti** (Carta da parati, Tessuto a retino, Caleidoscopio di
  correnti, Cristalli in fila, Pattern a due colori, Muro antico, Albero fotografico) · Spazio e luce · Forme e
  parole · **Le tavole migliori di Copibolo** (le 23 del suo archivio degli stili, rifatte con i tuoi colori).
  - Un clic apre la scheda: anteprima grande, «Metti sulla tavola», «Un'altra versione», colori, formato,
    «Scarica», «Cambialo a passi» (apre l'editor a passi con quel generatore).
  - Le anteprime si fanno una alla volta quando la scheda entra in vista e restano in `localStorage`
    (`cos-studio:anteprima-gen:v5:*`); se un risultato viene vuoto si riprova con un altro caso.
  - L'editor a passi di prima (`BottegaPanel.tsx`) resta come «Combina più generatori», **senza il gusto degli
    abitanti** (via `TRATTI`/mani) e con «Ricetta a sorpresa» al posto di «Ricetta del laboratorio».
  - Il «Fondo» ora usa i colori scelti (prima tirava un tono a caso: anteprime nere e colori dell'utente ignorati).
- **Il sapere di Copibolo** (`public/copibolo/sapere.json`, 1 MB, 220 KB compresso; lo Studio lo copia e lo tiene
  offline): `node scripts/sapere-copibolo.mjs <archivio.json.gz>` lo estrae dalla memoria dell'Artista Osservatore
  (`git -C ../artista-osservatore show origin/memoria:archivio.json.gz > archivio.json.gz`). Contiene gli strumenti
  (effetto e resa), il quaderno (ultime 120 prove per strumento), gusto, criteri, voci, vocabolario visivo, manopole
  della palestra, bandito (caratteri, accenti…), ultimo brief, firma, tavole migliori e repertorio. Niente città.
  Da rigenerare quando Copibolo ha imparato altro.
- **Copibolo al lavoro** (`src/lib/studio-agent/copibolo.ts`): `arteDiCopibolo` parte da una sua tavola migliore
  (rifatta con i colori chiesti e variata, `replay`), ci lavora con lo studio (`runStudio`: strumento e regolazioni
  dal quaderno, tiene solo i gesti che migliorano la tavola secondo il suo occhio), rifinisce con `occhio`;
  `scelteDiCopibolo` sceglie i caratteri dal bandito. `bottega/tavolaCopibolo.ts` ne fa una tavola intera con il
  motore di composizione (testi veri e modificabili).
  - In cima ai Generatori: «Fai una tavola con Copibolo» (titolo, riga sotto, formato, colori) con l'avanzamento
    gesto per gesto e «Come ci è arrivato».
  - **L'assistente** (`composeDesign` in `creative-studio.tsx`): le tavole che chiedono un'immagine ricevono
    l'arte di Copibolo (`arteNelleTavole`), non più la foto generata da pollinations; le foto vere solo se l'utente
    le dà (`image.url`) o le chiede (`image.query`). Il prompt (`lib/design/compose-prompt.ts`) lo dice al modello.
- Collaudo (rete bloccata): pannello, schede e anteprime, Muffa → Metti sulla tavola, sei tavole di Copibolo
  (3–35 s ciascuna, titolo e sottotitolo come testo modificabile), tavole migliori; zero richieste esterne, zero
  errori. Non provato: il giro dell'assistente in Creative OS con un modello vero (stesso codice, non eseguito qui).
- Limiti: il lavoro di Copibolo gira nel thread della pagina (il pannello resta reattivo fra un gesto e l'altro, ma
  un gesto lungo blocca per un attimo); le sue tavole tendono al bianco e nero perché è il suo gusto.

### Generatori con seme e regolazioni, ogni elemento un generatore — FATTO

«Quando la apri devono esserci tutte le regolazioni e i seed per modificarli, senza doversi solo affidare ad un
pulsante randomizza» e «tutti i singoli elementi devono essere generatori a sé […] magari faccio solo un pattern da
mettere dentro, un pattern disposto secondo una delle nostre cornici procedurali, solo un albero».

- **La scheda** (`Dettaglio` in `bottega/GeneratoriPanel.tsx`): il seme generale (`bottega/Seme.tsx`: si scrive, −1,
  +1, a caso; lo stesso seme rifà lo stesso disegno, provato) e, per ogni passo, il suo seme e tutte le regolazioni
  (`Parametri` di `BottegaPanel.tsx`, ora esportato). Le regolazioni cambiate a mano diventano `forza` del passo e
  i semi scelti a mano `semeFisso` (`motore.ts`: `variante` estrae sempre il seme di ogni passo, così fissarne uno
  non sposta gli altri): restano quando si cambia il seme generale. «Com'era» per passo, «Rimetti tutto com'era».
  Con regolazioni toccate non si riprova con altri semi se il foglio viene vuoto: lo si dice.
- **Nomi e scelte** (`bottega/regolazioni.ts`): per strumento, nomi chiari, menù al posto dei campi di testo (motivo
  del pattern, che cosa cresce, forma, come si dispone, dove sta la cornice, gruppo del fregio, caratteri, look,
  ripresa del cosmo, scena degli atomi…), fusioni con nomi italiani, semi interi come semi, chiavi interne nascoste,
  intervalli dei cursori fissi.
- **Solo l'elemento** (interruttore nella scheda, di base per gli elementi `solo: true`): toglie il passo «Fondo» e
  il fondo che si disegnano roccia/cosmo/atomi, esce trasparente e ritagliato attorno al disegno; i colori uguali al
  fondo diventano quello del disegno (salvo scelti a mano); la scacchiera dell'anteprima è chiara o scura secondo
  il colore del disegno.
- **Schede nuove** (`generatori.ts`): Cornici e fregi (Cornice a fregio, Pattern in cornice, Fregio sopra e sotto,
  Fregio ai lati, Fascia decorata: l'ornato con `sistema: 'fregio'` e il suo `posto`) · Motivi disposti (a mattoni,
  a squame, a rombi, sparso) · Trasforma un disegno (18 strumenti di trasformazione e materia, mostrati su una
  sagoma). 52 schede in tutto.
- Collaudo (rete bloccata): tutte le 52 schede danno un'immagine; seme deterministico; regolazione che resta al
  cambio di seme e «Rimetti»; seme del passo; Cornice a fregio → «In alto e in basso» → Metti sulla tavola
  (immagine trasparente sulla tavola); zero richieste esterne, zero errori.
- Limiti: le anteprime delle schede sono sempre con il fondo; le trasformazioni nella scheda partono da una sagoma
  (per usarle su un proprio disegno: «Aggiungi altri passi» o l'editor a passi).

### Ornamenti e rosoni a tratto continuo — FATTO

«Questi sono orribili a parte la muffa e forse l'albero», «sono tutti interrotti e spezzati, non hanno un tratto
pulito e continuo da illustrazione», «disposizione e colore dei pattern, combinazioni e orientamenti, pattern più
belli e raffinati, rosoni […] così come quelli li avevamo rifatti».

- **Il motore delle piastrelle** (`src/lib/ornato/`): copiato da `stateyour/pattern/src` (motore, catena, partiture,
  motivi, grammatica, celle, pennello; `// @ts-nocheck`, import senza `.js`). Le linee continue per ancoraggi
  (biarchi, volute, rami con la regola di Leonardo) e il pennello a spessore variabile.
- **`lib/ornato/index.ts`**: `disegnaOrnamento(ctx, W, H, opzioni, seme, colori, fondo)`. Disposizioni: come nella
  tavola, una sola, griglia, mattoni, nido d'ape, fregio, cornice (le piastrelle girate verso l'esterno sui quattro
  lati); gruppi p1/pm/pmm/p2/p4/pg/cm e esagonali p3/p6/p31m; rotazione del pattern e della piastrella; aria,
  margine; tratto pieno / doppio filo (bucato, trasparente anche senza fondo) / filo; colori per parti, righe,
  colonne, scacchi; «Aggiungi le parti di» un'altra piastrella (centro, cornice e angoli, corolla); il seme fa il
  rosone (centro, anelli, petali a spatola, a lira, gocce, archi, uncini, volute, raggi) e varia le altre piastrelle
  di quanto dice «Quanto la cambia il seme».
- **Schede** (`generatori.ts`, campo `ornato`): «Ornamenti e rosoni» (18) e «Ornamenti già disposti» (9) in cima;
  Muffa e Albero; tutto il resto in gruppi `altri: true`, sotto «Altri generatori» (si apre a richiesta, la ricerca li
  trova sempre). Regolazioni a gruppi (`REGOLE_ORNATO` in `regolazioni.ts`, ↺ per ognuna, «Rimetti tutto com'era»).
- **Tratti delle ricette** (`genera/strokes.ts`): `taper` riempie l'unione dei pezzi (niente tacche nei riccioli);
  `swash` tiene il filetto visibile e chiude il ricciolo con una goccia.
- Collaudo (rete bloccata): tutte le piastrelle e le combinazioni disegnate (10–420 ms l'una), rosone → gocce → in
  cornice → a scacchi → altro seme (cambia, le regolazioni restano) → Metti sulla tavola; zero richieste esterne,
  zero errori.
- Da fare: la fascia tribale delle ricette è ancora fatta di pezzi (asse, lame, spine): va ridisegnata con le catene
  di `lib/ornato`; i cristalli e le camere della collezione di Copibolo (`sapere.json` → `collezione`) come schede.

### Ornamenti infiniti — FATTO

«Belli ma si può fare molto di meglio, più curati e dettagliati e vari, e infiniti».

- **`lib/ornato/infinito.ts`**: dal seme una piastrella nuova nell'alfabeto della grammatica, in otto famiglie
  (rosone ad anelli, palmetta composta, girale, candelabra, stelle geometriche, volute a colpo di frusta, medaglione
  in cornice, arabesco), con `dettaglio` 1–5 (anelli, rami simili, riempitivi, perline, intrecci, doppi fili). Ogni
  voluta ha il raggio dato (`voluta.R`): senza, la spirale prende il raggio dell'ultimo arco e scappa via.
- **Colori per anelli**: i motivi portano una `tinta` (patch minima in `grammatica.ts`), e «Un colore per parte»
  alterna inchiostro e risalto anello per anello.
- **Timbri**: con più di due piastrelle ognuna si disegna una volta sola (per contenuto e colore) e si ripete con
  `setTransform`; le linee perdono i punti più vicini di mezzo pixel. Griglia di rosoni al dettaglio 5: da 3,3 s a
  0,2 s.
- **Scheda**: gruppo «Ornamenti infiniti» in cima (Ornamento infinito + una scheda per famiglia), regolazioni «Che
  ornamento» e «Quanto dettaglio», e «Altre versioni»: sei miniature dei semi che seguono, «Altre sei», un clic
  sceglie quella.

### Ornamenti senza pezzi staccati — FATTO

«Ci sono ancora molti artefatti e imperfezioni, le decorazioni si interrompono», «punti scollegati, collegati male
che rendono evidente la discontinuità, linee in più a caso».

- **Pennello** (`tratteggia` in `lib/ornato/index.ts`): la linea si traccia a pezzi di spessore costante con le
  estremità tonde (non più il contorno che si ripiega nei riccioli stretti e fa tacche).
- **Traiettorie che scappano**: una linea che esce dalla piastrella (oltre 0,9 del lato) si scarta.
- **Regola delle famiglie** (`infinito.ts`): ogni pezzo nasce da un altro (stelo, anello, cuore, cornice) o è un
  anello chiuso. I riccioli secondari si fanno con `ricciolo()` (l'ultimo tratto piega già verso la voluta, raggio
  dato); il girale non ha più i rami dritti che uscivano dal foglio; le braccia della frusta e dell'arabesco nascono
  sotto il bottone centrale; la palmetta nasce da un cuore pieno (via il calice e l'arco a lira che la
  attraversava); il bocciolo della candelabra sta sullo stelo; nel medaglione le lire nascono dagli angoli della
  cornice, specchiate sulla diagonale (la simmetria agisce nel riferimento di chi contiene il motivo: per questo
  prima metà lira finiva fuori); le stelle non hanno più i cerchi intrecciati che uscivano dalla cornice.
- **Da soli** (`disposizione: 'solo'`) i riempitivi degli angoli e dei lati non si disegnano (resterebbero sospesi),
  salvo nelle piastrelle con `angoliDentro` (il medaglione).
- Tolte le piastrelle fatte solo di segni sparsi: Ventagli e Corolle che girano.

### Restano aperti (alla chiusura)

- **Cornice del girale**: nella disposizione «cornice» lo stelo si spezza agli angoli (manca un pezzo d'angolo).
- **Girale e stella** si possono arricchire ancora (più varianti dal seme).
- **CI macOS**: l'ultimo giro (`50036020991`, commit `4806669`) ha Linux e Windows verdi; macOS è «cancelled»
  senza passi perché nessun runner l'ha preso in 15 minuti. Non è un errore del codice: il push successivo lo rifà.
- E, F, G qui sotto.

### E. Anteprime e gerarchie (richiesta 3)

1. (Generatori: fatto, vedi sopra.) Ogni effetto/filtro mostrato come **scheda con miniatura** generata sull'immagine selezionata
   (o su un campione fisso se non c'è selezione); miniature in cache.
2. Gerarchia unica a tre livelli: **Famiglia → Strumento → Regolazioni**. Stesso ordine nei menù, nei pannelli
   e nella palette comandi.
3. Barra strumenti di sinistra con gruppi etichettati (Seleziona · Forme · Disegno · Testo · Immagine · Genera),
   flyout con nome + descrizione breve, non solo icone.
4. Ricerca dentro ogni libreria e nella palette comandi; «Preferiti» e «Usati di recente» in cima.

### F. Tutto modificabile dall'utente (richiesta 3)

- Preferiti, ordine e visibilità degli strumenti; pannelli spostabili e richiudibili, disposizione salvata.
- Scorciatoie modificabili (Aiuto ▸ Scorciatoie).
- Preset salvabili per ogni effetto/regolazione, oltre alle ricette della Bottega già presenti.
- Modelli dell'utente: salvare una tavola come modello, modificarne colori, testi, formati.
- Tema chiaro/scuro e dimensione dell'interfaccia (normale / grande).
- Esporta/importa tutte le personalizzazioni in un file.

### G. Rilascio

1. Aggiornare `README.md` e la guida interna con i nuovi menù e nomi.
2. `npm run build`, collaudo web + Electron a rete bloccata, `tsc` senza errori nuovi.
3. Spingere il tag `studio-v1.0.0` (o `v1.1.0`) per far costruire gli installer dalla CI — solo con l'ok
   dell'utente.

---

## 4. Come lavorarci

```bash
cd apps/studio
npm ci
npm run dev        # sync + caratteri/modelli offline + Next in sviluppo
npm run build      # export statico in out/ + elenco precache
npm run electron   # app desktop sulla build
npx electron-builder --linux dir   # pacchetto di prova senza installer
```

- La prima `npm run offline` scarica ~100 MB (caratteri, Whisper, wasm); poi è in cache in `public/`.
- `tsc` del progetto ha 93 errori preesistenti nell'editor: nessuno nei file nuovi. Non aumentarli.
- Le regole del repository (`CLAUDE.md`) valgono: modifiche in `src/`, nessuna chiave lato client.
