# Creative OS Studio

Il software di grafica di Creative OS, da solo, per chi lo usa: l'editor completo con tutti gli strumenti,
i filtri, gli effetti, i generatori procedurali e di pattern, e i modelli. Niente account, niente server,
niente rete: i progetti stanno nel dispositivo e si portano via come file `.cosproj`.

Non è un'altra copia del codice: `scripts/sync.mjs` copia da `../../src` (e dalle risorse in `../../public`
e `../artista/public`) esattamente quello che l'editor importa, seguendo gli import. Ogni miglioramento fatto
in Creative OS arriva nello Studio alla build successiva.

## Che cosa c'è

- **Editor** (`creative-studio.tsx`): tavole, livelli, testo, forme vive, penna e Bézier, booleane, offset,
  fusioni, ripetizioni, testo su tracciato, vettorializzazione, ritaglio e scontorno, griglie, righelli,
  animazione, audio, esportazione PNG / JPG / SVG / PDF e video.
- **Menù** in alto (File · Modifica · Oggetto · Testo · Immagine · Effetti · Genera · Vista · Finestra · Aiuto),
  con la spiegazione di ogni voce; **Ctrl+K** cerca un comando scrivendo cosa si vuole fare.
- **Filtri ed effetti** (su un elemento o su tutta la tavola, in un livello a parte): filtri fotografici, regolazioni, effetti WebGL, stili di testo, Lab WebGPU (bloom,
  Chladni, CRT, dither, nebbia, glitch, retino, liquido, rumore, pattern, soglia, VHS).
- **Libreria → Modelli** — *modelli procedurali*: un modello è una regola (stile, impaginazione, formato,
  arte generativa). Si scrive il proprio contenuto e ogni «Crea» impagina tavole nuove con palette,
  ornamenti, fondi e arte tirati a sorte entro lo stile; «Serie coerente» fa un carosello numerato;
  «Sorprendimi» inventa un modello. I modelli si salvano («I miei modelli»).
- **Libreria → Generatori** — un generatore per scheda, con l'anteprima e una riga che dice a cosa serve.
  In cima **Ornamenti infiniti**: ogni seme compone un ornamento nuovo (rosone ad anelli, palmetta composta,
  girale, candelabra, stelle geometriche, volute a colpo di frusta, medaglione in cornice, arabesco), con
  «Quanto dettaglio» da 1 a 5 e sei «Altre versioni» da sfogliare sotto l'anteprima. Poi **Ornamenti e rosoni**: le piastrelle ricostruite dalle tavole degli ornamenti (Rosone dal seme,
  Palmetta, Foglia d'acanto, Candelabro, Spirali greche, Palmetta greca, Girale, Nuvole, Stelle ed esagoni
  bizantini, Cerchi intrecciati, Greca, Corolle, Riquadri a ritmo, Ventagli, Rombi, Quattro spicchi, Fregio a
  onde), a tratto continuo; ognuna si dispone (sola, a griglia, a mattoni, a nido d'ape, in fascia, in cornice)
  con il gruppo di simmetria che si vuole, si gira, si colora (un colore, per parti, a righe, a colonne, a
  scacchi), si disegna piena, a doppio filo o a filo, e si combina con le parti di un'altra; il seme fa il rosone
  e varia le altre di quanto si vuole. Poi **Ornamenti già disposti** (cornice di palmette, rosoni a griglia,
  acanto a scacchi…), Muffa e Albero; sotto «Altri generatori»:
   Albero, Cristallo, Roccia e neve, Bolle, Campo di flusso, Cerchi che disegnano, Pennellate, Pattern,
  Pattern infinito, Ornato, Caleidoscopio, Tasselli, Cosmo, Atomi, Colore che si muove, Forma geometrica, Parola
  come immagine; **cornici e fregi** (cornice, pattern in cornice, fregio sopra e sotto o ai lati, fascia),
  **motivi disposti** (a mattoni, a squame, a rombi, sparso), i **pattern già composti**, **trasforma un disegno**
  (particelle, ombra, deformazione, vetro, acqua, tratteggio…) e **le tavole migliori di Copibolo**. Un clic apre
  la scheda: «Solo l'elemento» (senza fondo, ritagliato, da mettere dentro una tavola) o «Con il fondo», il **seme**
  (da scrivere, ±1 o a caso: lo stesso seme rifà lo stesso disegno), colori, formato e **tutte le regolazioni di
  ogni passo** con nomi chiari, menù per le scelte e il seme del passo; le regolazioni cambiate restano quando si
  cambia il seme. Poi «Metti sulla tavola». «Combina più generatori» apre l'editor a passi (più di cinquanta strumenti uno sopra l'altro, ricette
  salvabili e su file, shader GLSL dell'utente).
- **Fai una tavola con Copibolo** — in cima ai Generatori: si scrive un titolo e Copibolo, l'artista che ha
  imparato questi strumenti in migliaia di tavole (l'Artista Osservatore), fa la tavola intera con il suo sapere
  (`public/copibolo/sapere.json`): parte da una delle sue tavole migliori, sceglie strumenti e regolazioni dal suo
  quaderno, tiene solo i gesti che la migliorano, sceglie i caratteri e impagina il testo, che resta modificabile.
- **Libreria → Effetti speciali, Pack, Caratteri, Forme, Icone, Texture, Ritagli**: le ricette del laboratorio e le librerie.

## Senza città

Gli strumenti della bottega vengono da `src/lib/studio-agent/hands`. Quello che lì appartiene alla città
non si copia: al suo posto `scripts/sync.mjs` mette i moduli di `senza-citta/` (stesso percorso):

- `components/studio/edizione.ts` — dice all’editor che è lo Studio (nome dell’assistente: «Guida»);
- `lib/studio-agent/mind/mani.ts` — la mano di chi lavora è quella dell'utente, con il suo gusto;
- `components/ui/cervello-dashboard.tsx` — il pulsante «Guida» in alto apre la guida dello Studio (strumenti, dove trovare cosa, tasti); al primo avvio c’è un benvenuto di 4 pagine.

## Usare

```bash
npm install
npm run dev          # http://127.0.0.1:3210 (sincronizza da Creative OS e avvia)
npm run build        # esportazione statica in out/ (gira da qualunque hosting statico, anche offline)
npm run desktop      # build e app desktop (Electron)
npm run dist         # installatore per il sistema in uso, in dist/
```

L'app desktop serve `out/` con un protocollo proprio (`studio://`), senza server. Gli installatori per
Windows, macOS e Linux li costruisce il workflow **Creative OS Studio** (`.github/workflows/studio.yml`):
si lancia a mano da Actions o con un tag `studio-v*`.

Sito statico (es. Vercel): Root Directory `apps/studio`, build `npm run build`, output `out`.

## Note

- I progetti stanno in IndexedDB (browser o app desktop); il pulsante **File** in basso a sinistra li
  esporta e importa come `.cosproj`. Ricette, modelli e shader propri stanno nel `localStorage`.
- La build non blocca sugli errori di tipo già presenti nell'editor (`npm run typecheck` li elenca):
  i file nuovi (`bottega/`, `app-studio/`, `senza-citta/`) sono senza errori.
- Le funzioni che in Creative OS passano dal server (foto da archivi, proxy delle immagini, riferimenti
  online) qui non ci sono: gli strumenti che le usano ripiegano da soli.
