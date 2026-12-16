# Creative OS Studio — passaggio di consegne

Ramo: `claude/eager-volta-uvv0hz` (repo `Artismi/mader`; prima `claude/trusting-bardeen-01d03o`). Cartella: `apps/studio/`.
Stato al 16/12/2026 (aggiornato dopo i blocchi A e B).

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

A e B sono fatti (sotto, lo stato). Ordine consigliato per il resto: menù (C),
elementi mancanti (D), anteprime e gerarchie (E), personalizzazione (F), rilascio (G).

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

### C. Barra dei menù con sottomenù (richiesta 2)

Menù in alto, uguale nel web e (via `Menu` nativo che invia comandi alla pagina) in Electron, ogni voce collegata a
una funzione vera di `creative-studio.tsx`, con scorciatoia e voci disattivate quando non si possono usare:

- **File**: Nuovo · Apri… · Recenti ▸ · Salva · Salva come… · Importa immagine/SVG/progetto ▸ · Esporta ▸
  (PNG, JPG, SVG, PDF, Video, Progetto `.cosproj`) · Impostazioni documento
- **Modifica**: Annulla · Ripeti · Taglia · Copia · Incolla · Duplica · Elimina · Seleziona tutto · Deseleziona ·
  Preferenze
- **Oggetto**: Disponi ▸ (porta avanti/indietro) · Allinea ▸ · Distribuisci ▸ · Raggruppa / Separa · Blocca ·
  Nascondi · Capovolgi ▸ · Trasforma ▸ · Tracciato ▸ (unisci, sottrai, interseca, semplifica, rilassa)
- **Testo**: Carattere… · Stili di paragrafo ▸ · Testo impilato · Testo su tracciato · Converti in forme
- **Immagine**: Ritaglia · Scontorna (rimuovi sfondo) · Regolazioni ▸ (luminosità, contrasto, colore…) ·
  Ritocco ▸ · Vettorializza
- **Effetti**: per famiglia ▸ (Sfocature, Distorsioni, Colore, Stilizzati, Grana e texture, Luce, Shader), ognuna con
  anteprima; «Ultimo effetto» e «Ripeti con altre impostazioni»
- **Genera**: Modelli ▸ · Pattern ▸ · Arte generativa ▸ · Forme ▸ · Testo generativo ▸ · Sorprendimi
- **Vista**: Zoom ▸ · Adatta · Righelli · Griglia · Griglia editoriale · Guide · Aggancio · Modalità organica ·
  Schermo intero
- **Finestra**: pannelli (Livelli, Proprietà, Libreria, Bottega, Modelli, Colori, Timeline) mostra/nascondi ·
  Ripristina disposizione
- **Aiuto**: Guida · Scorciatoie da tastiera · Cerca un comando (palette ⌘K che trova qualsiasi voce per nome
  o per «a cosa serve») · Informazioni

### D. Elementi mancanti da collegare (richiesta 2)

Componenti presenti in `src/components/studio/` ma non raggiungibili dall'interfaccia (da verificare uno per uno):

- `PathRelaxPanel.tsx` — non importato da nessuna parte → Oggetto ▸ Tracciato ▸ Rilassa
- `StackedTextPanel.tsx` — non importato → Testo ▸ Testo impilato
- `color/`, `vector/`, `image/` (ColorPanel, VectorPanel, RetouchPanel) — raggiungibili solo da `ArrangeBar`;
  vanno anche nei menù Immagine/Oggetto e in Finestra
- `libraries/celestial-library` — usata solo da `shape-library`; esporla in Libreria ▸ Forme con una categoria
- `procedural-generators.ts`, `brush-library.ts`, `Orbit3D`, `animation-timeline`, `audio-timeline`,
  `video-mode-modal` — collegati all'editor ma da rendere trovabili (Genera, Finestra ▸ Timeline, File ▸ Esporta
  video)
- `src/lib/studio-agent/hands/` ha 86 moduli; la Bottega ne espone 39. Fare l'elenco di quelli non esposti,
  scartare quelli legati alla città (ricetta, codice, fotocosmo) e aggiungere gli altri con nome e spiegazione
- `creative-studio.tsx.broken` — file morto: eliminarlo

### E. Anteprime e gerarchie (richiesta 3)

1. Ogni effetto/filtro/generatore mostrato come **scheda con miniatura** generata sull'immagine selezionata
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
