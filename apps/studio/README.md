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
- **Libreria → Generatori** — gli strumenti che gli abitanti della città usavano sulle loro tavole, ora in mano
  all'utente: più di cinquanta generatori e trasformazioni (pattern, ornati, caleidoscopi, universi infiniti,
  cristalli, camera a bolle, campi di flusso, cerchi di Fourier, alberi, muffe, rocce, atomi, cosmo, retini,
  duotoni, dither, mosaici, vetro, acqua, sciami, shader GLSL…). Si costruisce un'immagine passo dopo
  passo; ogni passo si rilancia, si regola, si sposta o si toglie. La catena si salva come **ricetta**
  (anche su file) e rigenera varianti infinite; le ricette possono fare da arte dei modelli. **Il tuo gusto**
  (densità, contrasto, simmetria, curve…) guida le proposte degli strumenti come prima faceva la mano di chi
  lavorava in città.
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
