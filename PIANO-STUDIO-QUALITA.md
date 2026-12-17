# Piano: qualità «da strumento vero» ovunque, Laboratorio unito, interfaccia unica

Questo è il piano per lo Studio di Creative OS (editor in `src/components/studio/`, impacchettato in `apps/studio/`).

È scritto il 17/12/2026 da un primo sopralluogo del codice; i numeri sono di quel giorno. Va letto con
`PASSAGGIO-STUDIO.md`.

## Le richieste (parole dell'utente)

> «Implementare a tutti i livelli e in tutti gli elementi la qualità che abbiamo dato ai pennelli, e unire il lab con
> il resto e rendere l'interfaccia unica ancora più organizzata e leggibile, accorpare le regolazioni dello stesso
> parametro in uno strumento solo se capita, rimuovere le cose superflue che confondono lasciando il totale controllo
> e rendendo tutti gli strumenti ed effetti sia accessibili rapidamente che ben organizzati e comprensibili al volo.»

> Sui pennelli: «la resa deve essere iperrealistica: rulli, marker, spray, aerografo, pennelli di vario genere, e
> sperimentali» — quelli «basic, semplificati» non vanno.

## La regola che vale sopra tutto: non si perde niente

> «Non si deve perdere nessuna feature in questo processo, si deve poter fare tutto quello che si faceva prima più gli
> strumenti e le regolazioni che non funzionavano.»

- **Ogni funzione di oggi resta.** Unire due doppioni vuol dire tenere tutte le regolazioni di entrambi in un solo
  posto, non sceglierne una e buttare l'altra. Lo stesso vale per effetti, preset, pennelli, scorciatoie e formati.
- **Quello che non funziona si ripara, non si toglie.** Il censimento prova ogni strumento e ogni regolazione:
  - lo usa sul serio;
  - controlla che la tavola cambi;
  - controlla che l'annulla torni indietro e che il salvataggio la conservi.

  Le voci rotte entrano nella fase in cui si lavora su quella parte, e si chiudono funzionanti.
- **L'elenco delle capacità è il contratto.** Dal censimento esce `apps/studio/capacita.json`: tutto quello che si
  può fare oggi, e da dove. Alla fine di ogni fase un collaudo automatico ripassa l'elenco. Ogni voce deve essere
  ancora raggiungibile, magari da un posto nuovo, e funzionante. Se una voce manca, la fase non è chiusa.
- **I vecchi progetti si aprono uguali.** Oggetti, effetti e preset salvati si convertono al primo caricamento senza
  cambiare aspetto; si prova con un archivio di progetti veri.
- «Togliere» in questo piano vuol dire solo **togliere un doppione dalla vista** o **cambiare un nome che confonde**,
  mai togliere una possibilità.

## La misura della qualità

La «qualità dei pennelli» qui vuol dire **la resa dello strumento vero**: si guarda il risultato accanto a un segno
reale e non si deve capire quale dei due è finto.

Accanto a questo vale lo standard già raggiunto con gli ornamenti: **tratto pulito e continuo**, niente pezzi
staccati, niente linee a caso, seme e tutte le regolazioni a vista.

Un elemento è «fatto» quando passa tre prove:
1. **Il foglio di prova**: una pagina che disegna l'elemento in tutte le sue varianti, con riferimenti reali accanto
   dove servono. L'utente la guarda e approva.
2. **Le regole dell'interfaccia** di `CLAUDE.md`: nome, «a cosa serve», «come si usa», leggibilità.
3. **Il collaudo** a rete bloccata: 0 errori e 0 richieste esterne.

---

## 1. Lo stato oggi

| Cosa | Dove | Problema |
|---|---|---|
| Pennelli | `libraries/brush-library.ts`: 17 varianti del pennello base di Fabric (carboncino, acquerello, spray, marker, liquido…) | Segni vettoriali semplici: niente punte vere, pressione, inclinazione, colore che si scarica o si mescola, grana della carta |
| Effetti, motore 1 | `fx/catalog.ts` + `fx/engine.ts` (WebGL): circa 60 famiglie con le loro varianti, sull'elemento o sulla tavola (`fx/livello.ts`) | È il sistema più completo e già con i nomi in italiano |
| Effetti, motore 2 | `extensions/filters/*`: filtri di Fabric (ottici, movimento, stile, texture) | Fa in parte le stesse cose del motore 1 |
| Effetti, motore 3 | `lab/` (4081 righe): Laboratorio WebGPU con 15 nodi (halftone, dither, glitch, vhs, crt, rumore, soglia, colore, bloom, nebbia, liquido, motivo, Chladni, matrice di punti, movimento) e il 3D «Vanguard» | Una scheda a parte con un suo modo di ragionare; metà dei nodi esiste già nel motore 1 |
| Ritocco | `image/` (ritocco, ritaglio, deformazione) | Regole e cursori diversi da quelli degli effetti |
| Generatori | `bottega/` (Generatori, Combina, Modelli) e `genera/` (pannello Genera) | Due posti per generare; il pannello Genera fa a sé |
| Ispettore | `creative-studio.tsx` (6472 righe): Posizione fissa in alto, poi le schede Pennello · Colore · Testo · Forma · Linea · Immagine · Gruppo · Effetti · Laboratorio | Opacità, fusione, colore, spessore e sfocatura si regolano in più posti, con nomi e scale diverse |
| Barre in alto | Testo, Forma, Linea, Immagine, Pennello, Disponi | Ripetono una parte dell'ispettore |
| Libreria | Modelli · Bottega · Genera · Pack · Caratteri · Forme · Icone · Texture · Bricolage + Generatori | Troppe schede allo stesso livello |

Doppioni già visti nei file:
- halftone, dither, glitch, VHS, CRT, grana e rumore, bloom, colore: in 2 o 3 motori;
- «Opacità» in 4 file, la fusione in 7, «Spessore» in 6, ognuno con il suo controllo.

---

## 2. Il motore dei pennelli (il cuore della qualità)

### 2.1 Come funziona

Un motore nuovo, `src/components/studio/pennelli/`, che sostituisce le varianti di Fabric.

Il pennello timbra la sua **punta** lungo il tratto, su una superficie in pixel. A fine tratto il risultato diventa
un oggetto immagine della tavola: si sposta, ha effetti, si annulla.

| Parte | Cosa fa |
|---|---|
| Punta | Immagine in scala di grigi ad alta risoluzione, presa da **segni veri scansionati**. Più punte per pennello, scelte a caso o in sequenza, così due timbri non sono mai uguali |
| Setole | Per i pennelli a setole, oltre alla punta: un modello a fili. Ogni setola ha carico, posizione e lunghezza sue; le setole si scaricano una per una e lasciano le righe vere |
| Dinamiche | Pressione, inclinazione e rotazione della penna (`PointerEvent.pressure`, `tiltX/Y`, `twist`), velocità, direzione e casualità. Si possono legare a dimensione, flusso, opacità, rotazione, rotondità e dispersione, con una curva per ognuna |
| Colore | Carico che si esaurisce, colore che si mescola con quello sotto (bagnato su bagnato), bordi bagnati, accumulo, modalità di fusione |
| Supporto | La grana della carta o della tela (texture vere ad alta risoluzione) entra nel timbro: il secco gratta sui rilievi |
| Rilievo | Una mappa d'altezza accanto al colore, per olio, acrilico e impasto: la luce la rende spessa, senza un passaggio a mano |
| Prestazioni | Si timbra su WebGL in un worker (`OffscreenCanvas`) per restare fluidi a 4K. Il tratto in corso si vede subito; il risultato pieno si compone a fine tratto |

### 2.2 Le famiglie

Ogni famiglia ha 3–6 pennelli; ognuno ha nome, «a cosa serve», «come si usa» e anteprima del tratto.

- **Pennelli**: setola piatta, tonda, lingua di gatto, angolato, ventaglio, rigger, secco, consumato.
- **Pittura**: olio e impasto, acrilico, gouache, acquerello (con bagnato e granulazione), tempera, spatola.
- **Matite e secco**: grafite in più durezze, carboncino, sanguigna, pastello a olio, pastello secco, gessetto.
- **Inchiostro**: pennino, pennello a china, brush pen, penna a sfera, tecnico. Questi escono come **vettore a
  spessore variabile**, con il contorno continuo del pennello degli ornamenti: si stampano nitidi a ogni misura.
- **Marker**: marker ad alcol (si scurisce dove passa due volte, bordo più scuro), evidenziatore, pennarello
  scarico, marker a punta larga.
- **Spray e aerografo**: aerografo morbido e a goccia, bomboletta (nebulizzato, colature dove insiste, schizzi), stencil.
- **Rulli**: rullo da pittura (trama che si ripete, buchi dove scarica), rullo da stampa a inchiostro, rullo a texture.
- **Sfumini e strumenti**: sfumino, dito, spugna, gomma pane, tampone.
- **Sperimentali**: i pennelli generativi di oggi (liquido, glitch, neon, cromo, spine…) riscritti sul motore. In più
  pennelli che seminano motivi o ornamenti lungo il tratto, e pennelli che disegnano con gli effetti (per esempio
  uno che dipinge halftone o pixel).

### 2.3 Le punte vere

La resa iperrealistica viene dalle scansioni; il codice da solo non ci arriva (è la lezione del kit per Affinity).

1. **Fonti**:
   - segni fatti e scansionati dall'utente (la scelta migliore, ed è tutto suo);
   - raccolte con licenza libera, tipo CC0;
   - pacchetti comprati con una licenza che permette di ridistribuirli dentro un software. Va controllata caso per
     caso; se non c'è, non entrano.
2. **Strumento di import** (`scripts/punte.mjs`): da una scansione a una punta pronta, in questi passi.
   - Toglie la carta e corregge la luce.
   - Isola i timbri.
   - Riconosce la direzione della pennellata.
   - Prepara le versioni a 2048, 512 e 128 px.
   - Scrive la scheda del pennello.
   - Gli stessi file valgono anche fuori dallo Studio, per esempio come ABR per Affinity.
3. Dentro lo Studio, **«Nuovo pennello da immagine»**: l'utente trascina una foto di un suo segno e ottiene un
   pennello.
4. Peso: le punte vanno nella precache offline (`apps/studio/scripts/precache.mjs`). Bisogna fissare un tetto: le
   prime 2048 px si scaricano a richiesta e restano in cache.

### 2.4 Prova di qualità dei pennelli

Il foglio di prova per ogni pennello mostra:
- un tratto lento e uno veloce;
- pressione che cresce e cala;
- una curva stretta;
- due colori che si incontrano;
- un passaggio sopra a una pennellata asciutta;
- lo stesso tratto su carta liscia e su tela.

Accanto mette, dove c'è, la foto dello strumento vero. Il pennello è pronto quando l'utente lo approva.

---

## 3. La stessa qualità in tutti gli elementi

| Elemento | Cosa cambia |
|---|---|
| **Linee e contorni** delle forme | Il contorno può essere «a mano» con un pennello del motore (china, matita, marker, pennello): si disegna lungo il tracciato con le dinamiche simulate. Restano modificabili i nodi del tracciato |
| **Testo** | Effetti di stampa vera: inchiostro che si allarga (tipografia), letterpress con rilievo, serigrafia fuori registro, timbro, scritto a pennello lungo il contorno delle lettere |
| **Riempimenti** | Pieno, sfumato, a pennello (campitura a rullo, a spugna, acquerello che si allarga), a trama; con la grana del supporto |
| **Immagini** | Il ritocco usa i pennelli del motore (pennello correttivo, sfumino, scherma e brucia con setole vere) |
| **Effetti** | Ogni effetto che imita qualcosa di vero si confronta con il vero. Le pellicole con curve e grana misurate; l'halftone con gli angoli veri della stampa a quattro colori; carta e tela con texture vere ad alta risoluzione |
| **Generatori** | Lo standard degli ornamenti per tutti: tratto continuo, niente pezzi staccati. In più, il disegno del generatore si può «ripassare» con un pennello del motore, che lo trasforma in disegnato a mano |
| **Texture della libreria** | Rifatte ad alta risoluzione, senza giunture, da fonti vere |
| **Esportazione** | Stampa a 300 dpi, PNG a 16 bit dove serve, misure fisiche (mm), indicazione chiara se la tavola è adatta alla stampa |

L'ordine: prima i pennelli, poi i contorni e i riempimenti (che li usano), poi il ritocco, poi testo ed effetti,
poi generatori e texture.

---

## 4. Il Laboratorio unito al resto

L'utente non deve sapere quale motore c'è sotto: vede **un solo catalogo di effetti**.

1. **Catalogo unico** in `fx/catalog.ts`: ogni effetto ha un nome, una famiglia e un'implementazione. Le
   implementazioni possibili sono il WebGL di oggi, un nodo WebGPU del Laboratorio o un filtro di Fabric.
2. **Doppioni**: per ciascuno (halftone, dither, glitch, VHS, CRT, grana e rumore, bloom, colore) si confrontano le
   versioni su un foglio di prova. Il motore della più bella diventa quello unico, e assorbe **tutte** le regolazioni
   e i preset delle altre: nessuna resa che si otteneva prima va persa. I nodi che ci sono solo nel Laboratorio (nebbia, liquido, Chladni, matrice di punti, motivo) entrano nel
   catalogo come effetti normali.
3. **La catena**: la pila di effetti che oggi c'è sull'elemento e sulla tavola (`fx/livello.ts`) diventa la catena
   del Laboratorio. Si possono riordinare, spegnere, duplicare e regolare uno per uno, mascherare a pennello, salvare
   come preset. È la stessa cosa per elemento e tavola.
4. **Il 3D**: «Vanguard 3D» diventa un **tipo di elemento** («3D»), con la sua scheda nell'ispettore come Testo o
   Immagine.
5. **Il ritocco** (`image/`) passa alle stesse regole: stessi cursori e stesse famiglie.
6. **La scheda «Laboratorio» sparisce**: dentro «Effetti» c'è tutto. Il WebGPU resta come motore dove il computer lo
   regge; dove non lo regge l'effetto usa il WebGL o lo dice nel nome, spento con il motivo.
7. I preset del Laboratorio salvati dall'utente si convertono una volta sola nel formato della catena, senza
   perderli.

---

## 5. L'interfaccia unica

### 5.1 Una sola gerarchia, uguale ovunque

**Famiglia → Strumento → Regolazioni.**

Lo stesso ordine e gli stessi nomi valgono nella barra degli strumenti, nella Libreria, nei menù, nell'ispettore e
nella ricerca dei comandi. I nomi stanno tutti in `nomi.ts`.

### 5.2 L'ispettore: una sezione per parametro

Le regolazioni dello stesso parametro diventano **un solo controllo**, sempre nello stesso posto, valido per ogni
tipo di elemento. Ordine dell'ispettore:

1. **Posizione e misura** (come oggi, fissa in alto).
2. **Aspetto**: opacità, fusione, colore o riempimento, contorno (spessore, pennello, tratteggio). Ogni controllo
   compare una volta sola: oggi opacità e fusione stanno in 4–7 posti con scale diverse.
3. **La scheda del tipo**: solo quello che è suo, cioè testo, forma, linea, immagine, gruppo, 3D o pennello.
4. **Effetti**: la catena unica.

Le barre in alto (Testo, Forma, Linea, Immagine, Pennello) tengono **solo i 4–6 comandi più usati** del tipo. Ognuno
apre lo stesso controllo dell'ispettore: un comando, un controllo.

### 5.3 Controllo totale, senza confusione

- **Niente si nasconde per sempre**. Ogni gruppo ha «Essenziale» aperto e «Tutte le regolazioni» richiudibile; si
  ricorda come l'utente l'ha lasciato.
- Ogni regolazione ha:
  - il valore scritto;
  - il ↺ che la riporta al valore di partenza;
  - la scala nelle unità del mondo (px, mm, gradi, %);
  - il «come si usa» nel suggerimento.
- Le regolazioni legate (dimensione e pressione, flusso e pressione) si mostrano insieme, con la curva.

### 5.4 Arrivare subito a tutto

- **Cerca comando** (già nei menù) diventa la porta di tutto. Trova strumenti, effetti, pennelli, preset e
  regolazioni, e li applica subito. Le parole sono in italiano, con i sinonimi («sfocare», «blur», «sfuocatura»).
- **Preferiti** e **Usati di recente** in cima alla barra degli strumenti, alla Libreria e agli effetti.
- **Anteprima dal vivo** passando il mouse su un effetto o un pennello: la miniatura sulla selezione vera, in cache.
- **Scorciatoie** modificabili (Aiuto › Scorciatoie), scritte accanto a ogni comando.

### 5.5 La Libreria più semplice

Le schede da 10 diventano 4:
- **Modelli**: tavole intere, modelli dell'utente.
- **Genera**: Generatori, Combina, il pannello Genera e il Bricolage, che diventano gruppi di una sola scheda.
- **Risorse**: caratteri, forme, icone, texture, pack.
- **Pennelli**: le famiglie della §2.2, con l'anteprima del tratto.

---

## 6. Cosa togliere: doppioni e confusione, mai funzioni

Niente si toglie senza l'ok dell'utente.

Prima si fa un **censimento automatico**: gli script in `apps/studio/scripts/censimento/` elencano ogni strumento, effetto,
preset e regolazione, con il file in cui sta, il posto da cui si raggiunge e i doppioni. Per ognuno scrivono anche se
**funziona** (prova automatica: si usa, la tavola cambia, l'annulla e il salvataggio tengono).

Ne esce una tabella in cui l'utente segna, per ogni voce:
- **Tieni**;
- **Unisci**: un posto solo, con tutte le regolazioni delle due voci;
- **Rinomina**;
- **Ripara**: le voci che oggi non funzionano.

Si propone di:
- **unire i doppioni** di effetti e regolazioni (vedi §4.2 e §5.2), conservando ogni regolazione di ciascuno;
- **unire i preset quasi identici**: diventano un preset con una regolazione in più, per esempio «quanto», così le
  varianti restano tutte ottenibili;
- **unire le voci con lo stesso effetto e nomi diversi** in un solo nome. Il nome vecchio resta come sinonimo nella
  ricerca dei comandi;
- **cambiare i nomi tecnici o di fantasia** che non dicono cosa fanno («Vanguard», «Toxic Thorn», «genFill»…); gli
  sperimentali hanno il loro gruppo;
- **non mostrare i pannelli o le schede vuoti** in certe selezioni;
- **riparare le voci rotte** («non fa niente», «non si salva», «non si annulla») nella fase della loro parte.

Ogni possibilità di controllo resta: un'opzione spostata deve restare raggiungibile dal suo posto unico, e il
collaudo dell'elenco delle capacità lo verifica.

---

## 7. Fasi, in ordine

| Fase | Cosa | Pronto quando |
|---|---|---|
| **0. Censimento** | Script del censimento con la prova «funziona?», `capacita.json` (il contratto di cosa si può fare), collaudo automatico che lo ripassa, tabella Tieni · Unisci · Rinomina · Ripara, fogli di prova di tutti gli effetti e pennelli di oggi | L'utente ha segnato la tabella; l'elenco delle voci rotte è scritto |
| ↳ *stato* | *Fatto: script (`statico`, `dal-vivo`, `libreria`, `rapporto`), `capacita.json`, `CENSIMENTO.md` con la tabella e i difetti verificati a mano. Restano: i fogli di prova di effetti e pennelli, il collaudo che ripassa `capacita.json` a ogni build, il Laboratorio da provare su un computer con scheda video, la tabella segnata dall'utente.* | |
| **1. Motore dei pennelli** | `pennelli/`: timbro, setole, dinamiche, colore, supporto, rilievo, worker. Strumento di import delle punte. Prime famiglie (pennelli, pittura a olio, matite, marker) | Fogli di prova approvati, tratto fluido a 4K, collaudo a rete bloccata |
| **2. Punte vere** | Raccolta delle scansioni (dell'utente o con licenza), import, tutte le famiglie della §2.2, «Nuovo pennello da immagine» | Tutte le famiglie approvate sul foglio di prova |
| **3. Effetti in un catalogo** | Doppioni confrontati e scelti, nodi del Laboratorio nel catalogo, catena unica per elemento e tavola, ritocco sulle stesse regole, 3D come elemento, via la scheda Laboratorio | Nessun effetto in due posti, preset dell'utente convertiti |
| **4. Ispettore e barre** | Sezione Aspetto unica, un parametro un controllo, barre in alto ridotte, Essenziale e Tutte | Il censimento non trova più regolazioni doppie |
| **5. Accesso rapido** | Cerca comando su tutto, preferiti, recenti, anteprime dal vivo, scorciatoie | Ogni strumento si raggiunge in 2 passi o con la ricerca |
| **6. Qualità negli elementi** | Contorni a mano, riempimenti a pennello, testo di stampa, ritocco con i pennelli, effetti confrontati col vero, generatori ripassati, texture ad alta risoluzione, esportazione per la stampa | Fogli di prova approvati, elemento per elemento |
| **7. Libreria e pulizia** | 4 schede, rimozioni approvate, nomi rivisti in `nomi.ts`, guida e README | Censimento pulito |
| **8. Rilascio** | Elenco delle capacità tutto verde, nessuna voce rotta rimasta, collaudo completo (web ed Electron, a rete bloccata), `tsc` non sopra i 93 errori, installatori dalla CI, tag con l'ok dell'utente | Installatori scaricati e provati dall'utente |

Le fasi 1–2 e la 3 possono andare in parallelo su due sessioni: toccano file diversi.

La 4 viene dopo la 3, perché l'ispettore mostra la catena unica.

## 8. Rischi e come si tengono a bada

- **Peso delle punte offline**: si scaricano su richiesta e restano in cache, entro un tetto deciso con l'utente. Si
  misura a ogni build.
- **Prestazioni**: timbri su GPU in un worker. Si misura il tempo per tratto sul foglio di prova e si fissa un
  limite: un tratto non deve mai scattare.
- **WebGPU non c'è dappertutto**: ogni effetto ha una strada WebGL, o è spento con il motivo.
- **`creative-studio.tsx` è enorme (6472 righe)**: l'ispettore si sposta in componenti suoi (`ispettore/`) mentre
  lo si unifica, senza cambiare il comportamento prima di averlo spostato.
- **Progetti salvati**: oggetti, effetti e preset vecchi si convertono quando si aprono. Si prova con un archivio di
  progetti veri prima di ogni fase.
- **Licenze delle punte**: entra solo quello che si può ridistribuire; ogni punta ha la sua provenienza scritta
  nella scheda.

## 9. Cosa serve dall'utente

1. **Segni veri da scansionare.** Questo dà la resa vera e rende i pennelli unici e suoi. Per ogni strumento:
   - 3–5 pennellate e qualche colpo singolo;
   - su carta bianca, a 600 dpi;
   - pressione leggera e forte.
2. La tabella del censimento segnata (Tieni · Unisci · Rinomina · Ripara), più le cose che sa già che non funzionano.
3. Un sì o un no ai fogli di prova, fase per fase.
4. Il tetto di peso dell'app offline (oggi circa 180 MB con caratteri e modelli).
