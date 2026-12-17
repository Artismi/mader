# Passaggio di consegne: Creative OS Studio (mader) — chiusura del 17/12/2026

Ciao. Riprendi il software di grafica di Creative OS impacchettato per chi lo usa: **Creative OS Studio**.

Leggi tutto prima di toccare codice. Il dettaglio di ogni blocco sta in `apps/studio/CONSEGNE.md`; questo file dice
dove siamo, come si lavora e cosa resta.

- Repo `Artismi/mader`, ramo **`claude/eager-volta-uvv0hz`**.
- Ultimo commit di lavoro: `4806669` (ornamenti senza pezzi staccati), più questo passaggio.

---

## Chi e come

- **Andrea** è designer e artista.
  - Rispondigli in italiano, diretto e conciso.
  - Corregge con messaggi brevi e giudica dal risultato visivo.
  - Se sono «brutti» o «basic», non regge un ritocco: serve un salto di qualità.
- «Fai tutto» o «prosegui» vuol dire: vai fino in fondo, collauda, poi riferisci.
- Vuole sempre:
  - il seme e tutte le regolazioni a vista;
  - nomi in italiano semplice;
  - niente concetti della città nei generatori;
  - un tratto pulito e continuo da illustrazione: niente pezzi staccati, niente linee a caso.

## Regole che non si toccano

- Si modifica solo in **`src/`**, mai nelle copie di `apps/studio` (le crea `apps/studio/scripts/sync.mjs`).
- Valgono le regole di `CLAUDE.md`:
  - nomi in `src/components/studio/nomi.ts`;
  - `Suggerimento.tsx` al posto di `title`;
  - testo da 10 px in su (12 px per i testi di lettura), grigi da `text-white/55` in su;
  - nella barra dei menù solo voci vere;
  - per l'arte «da sistema», Copibolo e mai un generatore di immagini esterno.
- Si spinge solo sul ramo di lavoro.
  - Niente pull request se non le chiede.
  - I tag non si possono spingere (403).
  - Niente identificativi di modello nei commit.
- `tsc` deve restare a **93 errori**, tutti preesistenti nell'editor. Non aumentarli.

## Cosa è fatto (in ordine)

1. App web statica offline + Electron, installatori dalla CI (`f1dd671`, `3ea33f9`, `72b5b1a`).
2. Barra dei menù con sottomenù, elementi mancanti, effetti e filtri sulla tavola come livello o sul singolo
   elemento (`4b20b34`).
3. CI al push sui rami `claude/**` che toccano `apps/studio/**` (`2e2f27f`). Gli installatori stanno negli
   «Artifacts» del giro.
4. Generatori uno per scheda, senza la città, e tavole fatte «da sistema» con il sapere di Copibolo (`e16ea41`).
5. Ogni generatore mostra seme e tutte le regolazioni; gli elementi si fanno da soli, senza fondo; cornici e fregi
   (`78229fe`).
6. Ornamenti e rosoni a tratto continuo: il motore di `stateyour/pattern` portato in `src/lib/ornato/` (`575d4e6`).
7. Ornamenti infiniti dal seme: 8 famiglie, dettaglio da 1 a 5, «Altre versioni» (`ec3108a`).
8. Ornamenti senza pezzi staccati né linee in più (`4806669`).

## Dove stanno le cose

| Cosa | File |
|---|---|
| Schede dei generatori | `src/components/studio/bottega/generatori.ts` |
| Regolazioni (anche `REGOLE_ORNATO`) | `src/components/studio/bottega/regolazioni.ts` |
| Pannello | `src/components/studio/bottega/GeneratoriPanel.tsx` (`VERSIONE_ANTEPRIME = 'v7'`: alzala se cambia il disegno) |
| Ornamenti | `src/lib/ornato/index.ts` (disposizioni, colori, pennello `tratteggia`, timbri), `infinito.ts` (famiglie dal seme), il resto è il motore portato |
| Copibolo «da sistema» | `src/lib/studio-agent/copibolo.ts`, `bottega/tavolaCopibolo.ts`, `public/copibolo/sapere.json` |
| Menù | `src/components/studio/menu/` |
| Effetti sulla tavola | `src/components/studio/fx/livello.ts` |

## Come si verifica

```bash
cd apps/studio && node scripts/sync.mjs && npx tsc --noEmit -p .   # 93 errori, non di più
npm run build                                                       # export statico + precache
cd out && python3 -m http.server 3210                               # poi Playwright su http://127.0.0.1:3210
```

Collaudo dei generatori, a rete bloccata:
- apri lo Studio, poi Libreria › Generatori;
- prova le schede Ornamenti, Infiniti e Composti;
- cambia seme e regolazioni, poi «Metti nella tavola»;
- deve dare 0 errori in console e 0 richieste esterne.

Per i disegni conviene un foglio di prova: impacchetta `src/lib/ornato` con esbuild in una pagina, disegna tutte le
famiglie con più semi e guardale insieme.

## Cosa resta

Il piano completo del prossimo lavoro è in **`PIANO-STUDIO-QUALITA.md`**: qualità da strumento vero in tutti gli
elementi, Laboratorio unito, interfaccia unica. Regola sopra tutto: **non si perde nessuna funzione**, e quello che
non funzionava si ripara.


1. **Cornice del girale**: nella disposizione «cornice» lo stelo si spezza agli angoli. Serve un pezzo d'angolo
   che raccordi i due lati.
2. **Girale e stella**: si possono arricchire con più varianti dal seme.
3. **E. Anteprime e gerarchie**: miniature degli effetti, Famiglia → Strumento → Regolazioni, ricerca e preferiti.
   Vedi `CONSEGNE.md` §3.E.
4. **F. Tutto modificabile**: scorciatoie, preset degli effetti, modelli dell'utente, tema, esporta le
   personalizzazioni. Vedi §3.F.
5. **G. Rilascio**: README e guida, collaudo finale, poi il tag `studio-v1.x`. Il tag va spinto dall'utente o con
   il suo ok, perché da qui è 403.
6. **CI macOS**: nel giro `50036020991` il job macOS è stato annullato senza passi, perché nessun runner l'ha preso
   in 15 minuti. Linux e Windows sono verdi. Controlla il giro di questo commit.

## Fuori dal repo: pennelli per Affinity

Andrea ha chiesto un kit di pennelli per la pittura a olio in Affinity. Si usa la sua scheda nella modalità Pixel.

Il primo tentativo è stato fatto da codice:
- punte procedurali, ABR v2, tele senza giunture, palette ASE, guida;
- è servito a scoprire che le punte «a fila di setole» vanno disegnate **verticali** se la rotazione segue la
  direzione.

Andrea l'ha bocciato: «basic, semplificati, niente a che vedere con gli strumenti reali».

Vuole una resa **iperrealistica** e un set ampio:
- rulli, marker, spray, aerografo, pennelli di vario genere e sperimentali.

Questa resa si ottiene solo con punte **scansionate da segni veri**, ad alta risoluzione, e con le dinamiche
impostate. Non conviene rigenerarle da codice.

Le strade:
- pacchetti già fatti da scansioni (Design Cuts «Ultimate Brush Toolbox», spray da scansioni, marker reali);
- un motore che simula la pittura (Rebelle, Krita);
- se Andrea fotografa o scansiona segni suoi, trasformarli in punte: ritaglio, livelli, pulizia, ABR o PNG per
  «Nuovo pennello immagine».

Il kit di prova non è nel repo.
