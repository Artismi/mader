# Censimento dello Studio

Fatto il 17/12/2026 sulla build di `apps/studio`, con `scripts/censimento/`.

Sono due censimenti:
- **dai cataloghi del codice**: ogni strumento, effetto, variante, regolazione, generatore, pennello e preset che esiste;
- **dal vivo**: lo Studio aperto davvero, con ogni pulsante, cursore, scelta e voce di menù raggiungibile usato uno per uno, per ogni tipo di elemento.

Per ogni controllo provato dal vivo si guarda se la tavola cambia; se cambia, si prova anche Annulla e Ripeti. Si guarda pure se escono errori.

Il contratto per le fasi successive è `capacita.json`: niente di quello che c'è lì si può perdere.

## In numeri

| Dai cataloghi | quante |
| --- | ---: |
| Comandi · comando | 22 |
| Effetti della finestra · effetto | 22 |
| Effetti della finestra · regolazione | 34 |
| Effetti speciali · generatore | 19 |
| Effetti speciali · preset | 9 |
| Effetti speciali · regolazione | 169 |
| Effetti speciali · scelta | 5 |
| Effetti · effetto | 53 |
| Effetti · regolazione | 311 |
| Effetti · scelta | 8 |
| Effetti · variante | 222 |
| Filtri immagine · filtro | 26 |
| Generatori · generatore | 86 |
| Generatori · regolazione | 22 |
| Laboratorio · interruttore | 21 |
| Laboratorio · nodo | 15 |
| Laboratorio · regolazione | 108 |
| Libreria · scheda | 9 |
| Look foto · preset | 30 |
| Menù · voce di menù | 96 |
| Modelli · modello | 20 |
| Modelli · preset | 13 |
| Pennelli · pennello | 18 |
| Regolazioni foto · preset | 6 |
| Regolazioni foto · regolazione | 30 |
| Ritocco · strumento | 10 |
| Stili di testo · preset | 29 |
| Strumenti · strumento | 13 |

| Dal vivo | provati | funzionano | niente | errore | spenti | non provati | non raggiungibili | da provare su un computer vero | Annulla non torna |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Strumenti | 12 | 12 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| Tasti | 12 | 12 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Barra in basso | 12 | 12 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| Cerca un comando | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Menù | 112 | 72 | 6 | 0 | 22 | 12 | 0 | 0 | 1 |
| Ispettore | 422 | 317 | 41 | 29 | 35 | 0 | 0 | 0 | 36 |
| Barra sulla selezione | 114 | 90 | 0 | 0 | 24 | 0 | 0 | 0 | 3 |
| Pennelli | 18 | 17 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| Effetti | 669 | 601 | 11 | 5 | 0 | 0 | 0 | 0 | 0 |
| Look foto | 30 | 30 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Regolazioni foto | 18 | 13 | 2 | 0 | 3 | 0 | 0 | 0 | 0 |
| Generatori | 86 | 84 | 0 | 2 | 0 | 0 | 0 | 0 | 0 |
| Effetti della finestra | 88 | 0 | 0 | 0 | 0 | 0 | 88 | 0 | 0 |
| Laboratorio | 90 | 0 | 0 | 2 | 0 | 0 | 0 | 88 | 0 |
| Libreria | 49 | 40 | 9 | 0 | 0 | 0 | 0 | 0 | 0 |

## 1. Da riparare

### 1a. Sicuri: danno un errore

| Dove | Controllo | Errore |
| --- | --- | --- |
| Pennelli | Callig. | this._getfreeDrawingPathData is not a function |

### 1b. Da guardare a mano

Usati dal vivo non hanno cambiato niente: né la tavola, né la vista, né la selezione, né il pannello. Oppure non si sono trovati dove il catalogo li mette, o non si sono potuti cliccare nemmeno riaprendo lo Studio.
Alcuni lavorano solo in certe condizioni (un altro interruttore acceso, un certo tipo di elemento, un valore già al massimo): si guardano uno per uno prima di ripararli.

| Dove | Controllo | Cosa succede |
| --- | --- | --- |
| Menù › Modifica | Copia | niente |
| Menù › Vista | Adatta allo schermo | niente |
| Menù › Vista | Schermo intero | niente |
| Menù › Finestra | Modifica | niente |
| Ispettore › Rettangolo › Effetti | Effetti1 | niente |
| Ispettore › Rettangolo › Effetti | Rimuovi | niente |
| Ispettore › Rettangolo › Effetti › AGGIUNGI EFFETTO | Pixel sorting | non si può usare: locator.click: Timeout 2000ms exceeded. |
| Ispettore › Cerchio › Effetti | Effetti1 | niente |
| Ispettore › Cerchio › Effetti | Rimuovi | niente |
| Ispettore › Cerchio › Effetti › AGGIUNGI EFFETTO | Pixel sorting | non si può usare: locator.click: Timeout 2000ms exceeded. |
| Ispettore › Stella › Effetti | Effetti1 | niente |
| Ispettore › Stella › Effetti | Rimuovi | niente |
| Ispettore › Linea › Effetti | Effetti1 | niente |
| Ispettore › Linea › Effetti | Nascondi | niente |
| Ispettore › Linea › Effetti | Rimuovi | niente |
| Ispettore › Testo › Testo | (senza nome) | non si può usare: locator.click: Timeout 2000ms exceeded. |
| Ispettore › Testo › Testo › A | (senza nome) | non si può usare: locator.click: Timeout 2000ms exceeded. |
| Ispettore › Testo › Testo | ¶ | niente |
| Ispettore › Testo › Testo | Aggiungi link | non si può usare: locator.click: Timeout 2000ms exceeded. |
| Ispettore › Testo › Testo | EFFETTI | non si può usare: locator.click: Timeout 2000ms exceeded. |
| Ispettore › Testo › Testo | Togli dai preferiti | niente |
| Ispettore › Testo › Effetti | Stili | niente |
| Ispettore › Testo › Effetti | Effetti1 | niente |
| Ispettore › Testo › Effetti | Rimuovi | niente |
| Ispettore › Testo › Effetti › AGGIUNGI EFFETTO | Pixel sorting | non si può usare: locator.click: Timeout 2000ms exceeded. |
| Ispettore › Pennello › Effetti | Effetti1 | niente |
| Ispettore › Pennello › Effetti | Rimuovi | niente |
| Ispettore › Penna › Effetti | Effetti1 | niente |
| Ispettore › Penna › Effetti | Rimuovi | niente |
| Effetti › Ombre e bordi › Bagliore › regolazioni | Due colori | niente |
| Effetti › Ombre e bordi › Bagliore interno › regolazioni | Origine | niente |
| Effetti › Ombre e bordi › Rilievo › regolazioni | Tecnica | niente |
| Effetti › Ombre e bordi › Colore › regolazioni | Fusione | non trovato nel pannello |
| Effetti › Ombre e bordi › Colore › regolazioni | Opacità | non trovato nel pannello |
| Effetti › Ombre e bordi › Colore | Rimuovi | non si può usare: locator.click: Timeout 2500ms exceeded. |
| Effetti › Ombre e bordi › Sfumatura › regolazioni | Tipo | niente |
| Effetti › Ombre e bordi › Sfumatura › regolazioni | Fusione | niente |
| Effetti › Vecchi schermi › Pixel sorting › regolazioni | Ordine inverso | niente |
| Effetti › Effetti per testo › Estrusione 3D › regolazioni | Bordo scuro | niente |
| Effetti › Stampa › Risograph › regolazioni | Trama | niente |
| Effetti › Stampa › Dithering › regolazioni | Trama | niente |
| Effetti › Stampa › Dithering › regolazioni | Quattro toni | niente |
| Effetti › Colore › Mappa sfumatura › regolazioni | Tre colori | niente |
| Laboratorio › SIM. | (sottoscheda) | non si può usare: locator.click: Timeout 2500ms exceeded. |
| Laboratorio › GENESIS › 3D GENESIS ACTIVE | (senza nome) | non si può usare: locator.click: Timeout 2000ms exceeded. |
| Libreria › Generatori | Rosone ad anelli Anelli di petali, perline, intrec | niente |
| Libreria › Generatori | Palmetta composta Un ventaglio di petali su una ba | niente |
| Libreria › Generatori | Girale (fregio di volute) Uno stelo che ondeggia e | niente |
| Libreria › Generatori | Candelabra Uno stelo che sale con rami a ricciolo, | niente |
| Libreria › Caratteri | Supreme Supreme · 4 pesi · Fontshare | niente |
| Libreria › Texture | CINEMATIC GRAIN | niente |
| Libreria › Texture | ANALOG FIBER | niente |
| Libreria › Pack | (nessun riquadro) | niente |

### 1c. Annulla non torna indietro del tutto

| Dove | Controllo | Annulla | Ripeti |
| --- | --- | --- | --- |
| Strumenti | Gomma | in parte | sì |
| Ispettore › Rettangolo › Forma | (senza nome) | in parte | sì |
| Ispettore › Rettangolo › Forma › OPACITÀ | (senza nome) | in parte | sì |
| Ispettore › Cerchio › Forma | (senza nome) | in parte | sì |
| Ispettore › Cerchio › Forma › OPACITÀ | (senza nome) | in parte | sì |
| Ispettore › Stella › Posizione e misura › Larghezza | Larghezza | in parte | sì |
| Ispettore › Stella › Posizione e misura › Altezza | Altezza | in parte | sì |
| Ispettore › Stella › Forma | (senza nome) | in parte | sì |
| Ispettore › Stella › Forma › OPACITÀ | (senza nome) | in parte | sì |
| Barra sulla selezione › Stella | Selezione diretta | in parte | no |
| Ispettore › Linea › Posizione e misura › Larghezza | Larghezza | in parte | sì |
| Ispettore › Linea › Posizione e misura › Altezza | Altezza | in parte | sì |
| Ispettore › Linea › Colore › #1a1a1a | Nessun colore | in parte | no |
| Barra sulla selezione › Linea | Allinea a sinistra | in parte | no |
| Ispettore › Testo › Posizione e misura › Larghezza | Larghezza | in parte | sì |
| Ispettore › Testo › Posizione e misura › Altezza | Altezza | in parte | sì |
| Ispettore › Testo › Colore › #1a1a1a | Nessun colore | in parte | sì |
| Ispettore › Testo › Colore › #1a1a1a | (senza nome) | in parte | sì |
| Ispettore › Testo › Colore › #1a1a1a | (senza nome) | in parte | sì |
| Ispettore › Testo › Colore › Opacità | Opacità 100% ↺ | in parte | sì |
| Ispettore › Testo › Colore › #ffffff | Nessun colore | in parte | sì |
| Ispettore › Testo › Colore › #ffffff | (senza nome) | in parte | sì |
| Ispettore › Testo › Colore › #ffffff | (senza nome) | in parte | sì |
| Ispettore › Testo › Colore › Spessore | Spessore 1 | in parte | sì |
| Ispettore › Testo › Colore › Opacità | Opacità 15% ↺ | in parte | sì |
| Ispettore › Testo › Colore › Spessore | Spessore 43 | in parte | sì |
| Ispettore › Testo › Colore › Opacità | Opacità 85% ↺ | in parte | sì |
| Ispettore › Testo › Colore › Spessore | Spessore 8 | in parte | sì |
| Ispettore › Testo › Testo | Peso del carattere | in parte | sì |
| Ispettore › Testo › Testo › A | (senza nome) | in parte | sì |
| Ispettore › Testo › Testo › ILA | (senza nome) | in parte | sì |
| Ispettore › Testo › Testo › CURVA | (senza nome) | in parte | sì |
| Ispettore › Immagine › Immagine | ANIMAZIONE | in parte | no |
| Ispettore › Pennello › Posizione e misura › Larghezza | Larghezza | in parte | sì |
| Ispettore › Pennello › Posizione e misura › Altezza | Altezza | in parte | sì |
| Ispettore › Pennello › Forma › OPACITÀ | (senza nome) | in parte | sì |
| Barra sulla selezione › Pennello | Selezione diretta | in parte | no |
| Ispettore › Penna › Posizione e misura › Larghezza | Larghezza | in parte | sì |
| Ispettore › Penna › Posizione e misura › Altezza | Altezza | in parte | sì |
| Ispettore › Penna › Forma › OPACITÀ | (senza nome) | in parte | sì |

### 1d. Verificati a mano

Guardati uno per uno dopo il giro automatico (elenco in `scripts/censimento/verificati.json`).

| Dove | Cosa | Che succede | Tipo |
| --- | --- | --- | --- |
| Barre Forma e Testo › pulsante «Effetti» | 22 effetti della vecchia finestra (Liquid, Wave, Glitch, VHS, Matrix, Neon, Chrome, Holo, Prism, Bloom, Grain, Halftone, Riso, Heat, ASCII, Glass, Oil, Outline, Pixel, 3D, Retro, Skew) e i Gradienti | La finestra non si apre più: il pulsante porta alla scheda Effetti nuova. Il codice c'è ancora e gli oggetti salvati con questi effetti li mostrano, ma non si possono più mettere né regolare. | non raggiungibile |
| Laboratorio | Tutto il Laboratorio (6 sottoschede) | Disegna con WebGPU: nel browser di prova la tavola diventa nera e non si vede l'effetto, quindi non si è potuto verificare. Da provare su un computer con scheda video. Se la scheda video non risponde, la tavola resta nascosta: va mostrato un avviso e lasciata visibile. | da provare |
| Pennelli (barra matita) | Callig. | Non disegna: errore «this._getfreeDrawingPathData is not a function». | rotto |
| Libreria › Texture | Crushed Paper | L'anteprima è rotta: l'immagine SVG dentro il codice è guasta. | rotto |
| Libreria › Texture | Plastic Wrap, Distortion Layer | Anteprime rotte. | rotto |
| Libreria › Texture | Grana e Fibra (gruppo «Materic») | Su forme, testi e linee non fanno niente: usano filtri che valgono solo per le immagini. | rotto |
| Oggetto › Unisci forme, Testo su tracciato | Unione, Sottrai, Interseca, Testo su tracciato | Accesi anche con un solo elemento scelto, ma servono due elementi: dovrebbero essere spenti con il motivo. | spento male |
| Ispettore › Colore | Campioni di colore e cursori dell'opacità | Senza nome: chi usa lettore di schermo o suggerimenti non sa cosa sono. | senza nome |
| Libreria › Texture | Nomi delle texture e dei gruppi | In inglese («MATERIC (ORGANIC/FLUID)», «Crushed Paper», …). | nome |
| Laboratorio | Tutte le voci | In inglese («PROFESSIONAL LAB CONNECT ENGINE», …). | nome |
| extensions/filters | AdvancedCRT, Duotone, Posterize, Vignette, Grain, Fiber, ASCII, Dithering | Otto filtri scritti ma non raggiungibili da nessun pulsante. | non raggiungibile |
| Ispettore › Immagine | Vettorializza | Su un'immagine già scontornata (o con effetti applicati) non fa niente: cerca il file dell'immagine, che a quel punto non c'è più (errore 404). Su un'immagine appena messa va provato su un computer vero. | rotto |
| Ispettore › Testo | Circa 19 pulsanti a icona (allineamento, stile, maiuscole…) | Senza nome: né suggerimento né etichetta. | senza nome |
| Ovunque | Il nome «Colore» | Lo stesso nome indica quattro cose diverse: la scheda dell'ispettore, il pulsante della barra sulla selezione, la famiglia di effetti e l'effetto dentro Ombre e bordi. | nome doppio |
| Generatori › Trasforma un disegno (altri) | Deformazione, Disposizione | Nel browser di prova l'anteprima non ha finito in 90 secondi. Da provare su un computer vero: se ci mettono tanto anche lì, serve almeno un segno che stanno lavorando. | da provare |

Sembravano non funzionare nel giro automatico, ma guardati a mano funzionano:

| Dove | Cosa | Nota |
| --- | --- | --- |
| Oggetto › Sopra e sotto | Porta davanti a tutto, Porta avanti di uno | Funzionano: nel giro automatico l'elemento era già davanti a tutto. Nessun difetto. |
| Selettore colore (ovunque) | Nessun colore | Funziona. Usa ancora l'attributo title invece del Suggerimento. |
| Ispettore › Immagine | Rimuovi BG | Funziona (ci mette qualche secondo: nel giro automatico l'attesa era troppo corta). |
| Effetti › Ombre e bordi | Cursore «Intensità» | Non c'è in Ombra, Ombra interna, Bagliore, Bagliore interno, Rilievo, Contorno, Raso, Colore, Sfumatura, Texture: è voluto (si regola con l'opacità). |
| Libreria | Modelli, Generatori, Effetti speciali, Forme, Icone, Caratteri, Ritagli | Funzionano (provati i primi sei riquadri di ogni scheda). |
| Effetti › Luce | Colatura | Funziona (nel giro il riquadro era fuori vista). |
| Effetti › Ombre e bordi | Pieno, Tinta, Velo | L'effetto «Colore» e le sue varianti funzionano. Nel giro il clic è finito sulla scheda «Colore» dell'ispettore. |
| Ispettore › Effetti | Solo questo elemento | È la scelta già attiva: cliccarla non cambia niente, ed è giusto. |

## 2. Spenti, e se dicono perché

| Dove | Controllo | Motivo scritto |
| --- | --- | --- |
Nei menù il motivo non sta sul pulsante: compare in fondo alla tendina passando sopra la voce, e il giro non l'ha letto.

| Menù › File | Metti in ordine le tavole | (nel menù: passando sopra) |
| Menù › Modifica | Incolla | (nel menù: passando sopra) |
| Menù › Oggetto | Distribuisci | (nel menù: passando sopra) |
| Menù › Oggetto | Raggruppa | (nel menù: passando sopra) |
| Menù › Oggetto | Separa il gruppo | (nel menù: passando sopra) |
| Menù › Oggetto | Usa come ritaglio | (nel menù: passando sopra) |
| Menù › Oggetto | Togli il ritaglio | (nel menù: passando sopra) |
| Menù › Oggetto › Forme e linee | Unisci le forme | (nel menù: passando sopra) |
| Menù › Oggetto › Forme e linee | Sottrai | (nel menù: passando sopra) |
| Menù › Oggetto › Forme e linee | Tieni solo l’incrocio | (nel menù: passando sopra) |
| Menù › Oggetto › Forme e linee | Ammorbidisci la linea… | (nel menù: passando sopra) |
| Menù › Testo | Carattere e paragrafo… | (nel menù: passando sopra) |
| Menù › Testo | Stili di testo pronti… | (nel menù: passando sopra) |
| Menù › Testo | Scrivi lungo una linea | (nel menù: passando sopra) |
| Menù › Immagine | Ritaglia la foto | (nel menù: passando sopra) |
| Menù › Immagine | Togli lo sfondo | (nel menù: passando sopra) |
| Menù › Immagine | Trasforma in disegno | (nel menù: passando sopra) |
| Menù › Immagine | Filtri pronti… | (nel menù: passando sopra) |
| Menù › Immagine | Luce e colore… | (nel menù: passando sopra) |
| Menù › Immagine | Modifica il video… | (nel menù: passando sopra) |
| Menù › Immagine | Sottotitoli automatici | (nel menù: passando sopra) |
| Menù › Effetti | Togli gli effetti dalla tavola | (nel menù: passando sopra) |
| Ispettore › Rettangolo › Colore › Opacità | ↺ | Ripristina |
| Ispettore › Rettangolo › Effetti | Su (applicato prima) | Su (applicato prima) |
| Ispettore › Rettangolo › Effetti | Giù (applicato dopo) | Giù (applicato dopo) |
| Ispettore › Rettangolo › Effetti › 0 | Ripristina Sdoppiamento RGB | Ripristina |
| Ispettore › Rettangolo › Effetti › 0 | Ripristina Luminosità | Ripristina |
| Barra sulla selezione › Rettangolo | Distribuisci in orizzontale | (nessun motivo scritto) |
| Barra sulla selezione › Rettangolo | Distribuisci in verticale | (nessun motivo scritto) |
| Barra sulla selezione › Rettangolo | Maschera di ritaglio | (nessun motivo scritto) |
| Ispettore › Cerchio › Colore › Opacità | ↺ | Ripristina |
| Ispettore › Cerchio › Effetti | Su (applicato prima) | Su (applicato prima) |
| Ispettore › Cerchio › Effetti | Giù (applicato dopo) | Giù (applicato dopo) |
| Ispettore › Cerchio › Effetti › 0 | Ripristina Sdoppiamento RGB | Ripristina |
| Ispettore › Cerchio › Effetti › 0 | Ripristina Luminosità | Ripristina |
| Barra sulla selezione › Cerchio | Distribuisci in orizzontale | (nessun motivo scritto) |
| Barra sulla selezione › Cerchio | Distribuisci in verticale | (nessun motivo scritto) |
| Barra sulla selezione › Cerchio | Maschera di ritaglio | (nessun motivo scritto) |
| Ispettore › Stella › Colore › Opacità | ↺ | Ripristina |
| Ispettore › Stella › Effetti | Su (applicato prima) | Su (applicato prima) |
| Ispettore › Stella › Effetti | Giù (applicato dopo) | Giù (applicato dopo) |
| Ispettore › Stella › Effetti › 0 | Ripristina Sdoppiamento RGB | Ripristina |
| Ispettore › Stella › Effetti › 0 | Ripristina Luminosità | Ripristina |
| Barra sulla selezione › Stella | Distribuisci in orizzontale | (nessun motivo scritto) |
| Barra sulla selezione › Stella | Distribuisci in verticale | (nessun motivo scritto) |
| Barra sulla selezione › Stella | Maschera di ritaglio | (nessun motivo scritto) |
| Ispettore › Linea › Colore › Opacità | ↺ | Ripristina |
| Ispettore › Linea › Effetti | Su (applicato prima) | Su (applicato prima) |
| Ispettore › Linea › Effetti | Giù (applicato dopo) | Giù (applicato dopo) |
| Ispettore › Linea › Effetti › 0 | Ripristina Sdoppiamento RGB | Ripristina |
| Ispettore › Linea › Effetti › 0 | Ripristina Luminosità | Ripristina |
| Barra sulla selezione › Linea | Distribuisci in orizzontale | (nessun motivo scritto) |
| Barra sulla selezione › Linea | Distribuisci in verticale | (nessun motivo scritto) |
| Barra sulla selezione › Linea | Maschera di ritaglio | (nessun motivo scritto) |
| Ispettore › Testo › Colore › Opacità | ↺ | Ripristina |
| Ispettore › Testo › Effetti | Su (applicato prima) | Su (applicato prima) |
| Ispettore › Testo › Effetti | Giù (applicato dopo) | Giù (applicato dopo) |
| Ispettore › Testo › Effetti › 0 | Ripristina Sdoppiamento RGB | Ripristina |
| Ispettore › Testo › Effetti › 0 | Ripristina Luminosità | Ripristina |
| Barra sulla selezione › Testo | Distribuisci in orizzontale | (nessun motivo scritto) |
| Barra sulla selezione › Testo | Distribuisci in verticale | (nessun motivo scritto) |
| Barra sulla selezione › Testo | Maschera di ritaglio | (nessun motivo scritto) |
| Barra sulla selezione › Immagine | Distribuisci in orizzontale | (nessun motivo scritto) |
| Barra sulla selezione › Immagine | Distribuisci in verticale | (nessun motivo scritto) |
| Barra sulla selezione › Immagine | Maschera di ritaglio | (nessun motivo scritto) |
| Ispettore › Pennello › Colore › Opacità | ↺ | Ripristina |
| Ispettore › Pennello › Effetti | Su (applicato prima) | Su (applicato prima) |
| Ispettore › Pennello › Effetti | Giù (applicato dopo) | Giù (applicato dopo) |
| Ispettore › Pennello › Effetti › 0 | Ripristina Sdoppiamento RGB | Ripristina |
| Ispettore › Pennello › Effetti › 0 | Ripristina Luminosità | Ripristina |
| Barra sulla selezione › Pennello | Distribuisci in orizzontale | (nessun motivo scritto) |
| Barra sulla selezione › Pennello | Distribuisci in verticale | (nessun motivo scritto) |
| Barra sulla selezione › Pennello | Maschera di ritaglio | (nessun motivo scritto) |
| Ispettore › Penna › Colore › Opacità | ↺ | Ripristina |
| Ispettore › Penna › Effetti | Su (applicato prima) | Su (applicato prima) |
| Ispettore › Penna › Effetti | Giù (applicato dopo) | Giù (applicato dopo) |
| Ispettore › Penna › Effetti › 0 | Ripristina Sdoppiamento RGB | Ripristina |
| Ispettore › Penna › Effetti › 0 | Ripristina Luminosità | Ripristina |
| Barra sulla selezione › Penna | Distribuisci in orizzontale | (nessun motivo scritto) |
| Barra sulla selezione › Penna | Distribuisci in verticale | (nessun motivo scritto) |
| Barra sulla selezione › Penna | Maschera di ritaglio | (nessun motivo scritto) |
| Regolazioni foto › Bilanciamento › 0 | Ripristina Temperatura | Ripristina |
| Regolazioni foto › Bilanciamento › 0 | Ripristina Tinta | Ripristina |
| Regolazioni foto › Bilanciamento | Ripristina tutte le regolazioni | (nessun motivo scritto) |

## 3. Doppioni: lo stesso parametro o effetto in più posti

Unire vuol dire un posto solo con **tutte** le regolazioni di ogni versione, non sceglierne una.

### Opacità

In: Effetti · Laboratorio · Ispettore

- Effetti › Ombre e bordi › Ombra › Opacità
- Effetti › Ombre e bordi › Ombra interna › Opacità
- Effetti › Ombre e bordi › Bagliore › Opacità
- Effetti › Ombre e bordi › Bagliore interno › Opacità
- Effetti › Ombre e bordi › Rilievo › Opacità luce
- Effetti › Ombre e bordi › Rilievo › Opacità ombra
- Effetti › Ombre e bordi › Contorno › Opacità
- Effetti › Ombre e bordi › Raso › Opacità
- Effetti › Ombre e bordi › Colore › Opacità
- Effetti › Ombre e bordi › Sfumatura › Opacità
- Effetti › Ombre e bordi › Texture › Opacità
- Effetti › Effetti per testo › Ombra lunga › Opacità
- Laboratorio › three › threeDGridOpacity

Nell'ispettore, dal vivo: Colore › Opacità · Forma › OPACITÀ · Linea › Opacità · Immagine › OPACITÀ

### Fusione

In: Effetti · Laboratorio · Ispettore

- Effetti › Ombre e bordi › Colore › Fusione
- Effetti › Ombre e bordi › Sfumatura › Fusione
- Effetti › Ombre e bordi › Texture › Fusione
- Laboratorio › pattern › patternBlendMode

Nell'ispettore, dal vivo: Forma · Forma › METODO FUSIONE

### Sfocatura

In: Effetti · Regolazioni foto · Ritocco · Ispettore

- Effetti › Vecchi schermi › ASCII › Fondo · sfocatura
- Effetti › Foto › Tilt-shift
- Effetti › Foto › Tilt-shift › Sfocatura
- Regolazioni foto › Dettaglio › Sfocatura
- Ritocco › blur

Nell'ispettore, dal vivo: Effetti › AGGIUNGI EFFETTO

### Nitidezza

In: Regolazioni foto · Look foto · Ritocco

- Regolazioni foto › Presenza › Chiarezza
- Regolazioni foto › Dettaglio › Nitidezza
- Look foto › Naturali › Nitido
- Ritocco › sharpen

### Grana e rumore

In: Effetti · Regolazioni foto · Effetti speciali · Laboratorio · Filtri immagine · Effetti della finestra

- Effetti › Fondi generati › Riempimento › Grana
- Effetti › Stampa › Impressione › Grana materiale
- Effetti › Effetti per testo › Glitter › Grana
- Effetti › Effetti per testo › Glitch › Rumore
- Effetti › Stampa › Risograph › Grana
- Regolazioni foto › Pellicola › Grana
- Regolazioni foto › Pellicola › Dimensione grana
- Effetti speciali › Organici › Membrana › Grana
- Effetti speciali › Organici › Rete neurale › Grana
- Effetti speciali › Organici › Falce gotica › Grana
- Effetti speciali › Sigilli › Corona di spine › Grana
- Effetti speciali › Sigilli › Fascia tribale › Grana
- Effetti speciali › Gotico › Ghirigoro gotico › Grana
- Effetti speciali › Alieno & cromo › Crescita aliena › Grana
- Effetti speciali › Alieno & cromo › Cromo liquido › Grana
- Effetti speciali › Inchiostro › Goccia d'inchiostro › Grana
- Effetti speciali › Inchiostro › Macchia simmetrica › Grana
- Effetti speciali › Distorsioni › Colata › Grana
- Effetti speciali › Distorsioni › Fette Risograph › Grana
- Effetti speciali › Distorsioni › Fotocopia punk › Grana
- Effetti speciali › Distorsioni › Vortice tipografico › Grana
- Effetti speciali › Distorsioni › Cromo 1-bit › Grana
- Effetti speciali › Leggeri › Tattoo flash › Grana
- Effetti speciali › Leggeri › Rametto › Grana
- Effetti speciali › Leggeri › Costellazione › Grana
- Effetti speciali › Leggeri › Fregio calligrafico › Grana
- Laboratorio › noise › noiseEnabled
- Laboratorio › noise › noiseIntensity
- Laboratorio › noise › noiseMonochrome
- Filtri immagine › texture-filters › GrainFilter
- Laboratorio › Nodi WebGPU › noise
- Effetti della finestra › Texture › Grain
- Effetti della finestra › Texture › Halftone › Grana
- Effetti della finestra › Texture › ASCII › Grana

### Retino (halftone)

In: Effetti · Generatori · Laboratorio · Filtri immagine · Effetti della finestra

- Effetti › Stampa › Usura › Puntini
- Effetti › Stampa › Retino
- Effetti › Stampa › Retino › Retino
- Effetti › Colore › Poster › Retinatura
- Generatori › Pattern già composti (altri) › Tessuto a retino
- Laboratorio › halftone › halftoneEnabled
- Laboratorio › halftone › halftoneSpacing
- Laboratorio › halftone › halftoneDotSize
- Laboratorio › halftone › halftoneAngle
- Laboratorio › halftone › halftoneMode
- Laboratorio › dot › dotMatrixEnabled
- Laboratorio › dot › dotMatrixSpacing
- Laboratorio › dot › dotMatrixDotSize
- Laboratorio › dot › dotMatrixThreshold
- Laboratorio › dot › dotMatrixShape
- Laboratorio › dot › dotMatrixPattern
- Laboratorio › dot › dotMatrixMotion
- Laboratorio › dot › dotMatrixSpeed
- Laboratorio › dot › dotMatrixStrength
- Laboratorio › dot › dotMatrixPatScale
- Laboratorio › dot › dotMatrixAngle
- Laboratorio › dot › dotMatrixDotW
- Laboratorio › dot › dotMatrixDotH
- Filtri immagine › texture-filters › EliteHalftone
- Laboratorio › Nodi WebGPU › halftone
- Effetti della finestra › Texture › Halftone

### Dither

In: Effetti · Generatori · Laboratorio · Filtri immagine

- Effetti › Stampa › Dithering
- Effetti › Colore › Poster › Retinatura
- Generatori › Trasforma un disegno (altri) › Dither a due colori
- Laboratorio › dither › ditherEnabled
- Laboratorio › dither › ditherMode
- Laboratorio › dither › ditherColorDepth
- Laboratorio › cinema › cinemaDitherEnabled
- Filtri immagine › texture-filters › DitheringFilter
- Laboratorio › Nodi WebGPU › dither

### Glitch

In: Effetti · Stili di testo · Pennelli · Laboratorio · Filtri immagine · Effetti della finestra · Ispettore

- Effetti › Vecchi schermi › Pixel sorting
- Effetti › Effetti per testo › Glitch
- Stili di testo › Glitch
- Pennelli › Glitch
- Laboratorio › glitch › glitchEnabled
- Laboratorio › glitch › glitchAmount
- Laboratorio › glitch › glitchSeed
- Filtri immagine › motion-filters › Glitch
- Laboratorio › Nodi WebGPU › glitch
- Effetti della finestra › Motion › Glitch

Nell'ispettore, dal vivo: Effetti › AGGIUNGI EFFETTO · Effetti

### VHS / videocassetta

In: Effetti · Stili di testo · Effetti speciali · Laboratorio · Effetti della finestra

- Effetti › Vecchi schermi › VHS
- Stili di testo › Nastro VHS
- Effetti speciali › Distorsioni › Fotocopia punk › Nastro
- Laboratorio › Nodi WebGPU › vhs
- Effetti della finestra › Motion › VHS

### CRT / vecchio schermo

In: Effetti · Stili di testo · Laboratorio

- Effetti › Vecchi schermi › CRT
- Stili di testo › Terminale
- Laboratorio › crt › crtScanlineIntensity
- Laboratorio › three › threeDScanlineEnabled
- Laboratorio › three › threeDScanlineIntensity
- Laboratorio › Nodi WebGPU › crt

### Bagliore (bloom, glow)

In: Effetti · Regolazioni foto · Effetti speciali · Pennelli · Laboratorio · Filtri immagine · Effetti della finestra

- Effetti › Ombre e bordi › Bagliore
- Effetti › Ombre e bordi › Bagliore interno
- Effetti › Effetti per testo › Neon › Alone
- Effetti › Luce › Colatura › Bagliore
- Effetti › Vecchi schermi › ASCII › Bagliore
- Effetti › Deforma › Low-poly › Bagliore
- Effetti › Luce › Bloom
- Effetti › Vecchi schermi › CRT › Bagliore
- Regolazioni foto › Pellicola › Halation
- Effetti speciali › Organici › Membrana › Alone
- Effetti speciali › Organici › Rete neurale › Alone
- Effetti speciali › Organici › Falce gotica › Alone
- Effetti speciali › Sigilli › Corona di spine › Alone
- Effetti speciali › Sigilli › Fascia tribale › Alone
- Effetti speciali › Gotico › Ghirigoro gotico › Alone
- Effetti speciali › Alieno & cromo › Crescita aliena › Alone
- Effetti speciali › Alieno & cromo › Cromo liquido › Alone
- Effetti speciali › Leggeri › Tattoo flash › Alone
- Pennelli › Glow
- Laboratorio › bloom › bloomEnabled
- Laboratorio › bloom › bloomIntensity
- Laboratorio › bloom › bloomThreshold
- Laboratorio › bloom › bloomRadius
- Laboratorio › bloom › bloomSmoothing
- Laboratorio › liquid › liquidSurfaceGlow
- Filtri immagine › optical-filters › NeonGlowFilter
- Filtri immagine › optical-filters › BloomFilter
- Laboratorio › Nodi WebGPU › bloom
- Effetti della finestra › Optical › Bloom

### Vignettatura

In: Regolazioni foto · Filtri immagine

- Regolazioni foto › Pellicola › Vignettatura
- Regolazioni foto › Pellicola › Sfumatura vignetta
- Filtri immagine › style-filters › VignetteFilter

### Contrasto

In: Effetti · Regolazioni foto · Laboratorio · Effetti della finestra

- Effetti › Vecchi schermi › ASCII › Contrasto colore
- Effetti › Vecchi schermi › ASCII › Contrasto locale
- Effetti › Stampa › Dithering › Contrasto
- Effetti › Colore › Mappa sfumatura › Contrasto
- Regolazioni foto › Tono › Contrasto
- Laboratorio › grade › gradeContrast
- Effetti della finestra › Optical › Chrome › Contrasto

### Saturazione e vividezza

In: Effetti · Regolazioni foto · Laboratorio

- Effetti › Colore › Poster › Saturazione
- Regolazioni foto › Presenza › Vividezza
- Regolazioni foto › Presenza › Saturazione
- Laboratorio › grade › gradeVibrance

### Luminosità ed esposizione

In: Effetti · Regolazioni foto · Laboratorio · Ispettore

- Effetti › Vecchi schermi › ASCII › Luminosità
- Effetti › Stampa › Incisione › Esposizione
- Regolazioni foto › Tono › Esposizione
- Laboratorio › crt › crtBrightness
- Laboratorio › grade › gradeExposure

Nell'ispettore, dal vivo: Effetti › 0

### Temperatura e tinta

In: Effetti · Regolazioni foto · Laboratorio

- Effetti › Stampa › Impressione › Tinta
- Effetti › Vecchi schermi › ASCII › Tinta fondo
- Regolazioni foto › Bilanciamento › Temperatura
- Regolazioni foto › Bilanciamento › Tinta
- Laboratorio › grade › gradeTemperature

### Ombra

In: Effetti · Regolazioni foto · Generatori

- Effetti › Ombre e bordi › Ombra
- Effetti › Ombre e bordi › Ombra interna
- Effetti › Ombre e bordi › Rilievo › Colore ombra
- Effetti › Ombre e bordi › Rilievo › Opacità ombra
- Effetti › Effetti per testo › Lamina › Ombra metallo
- Effetti › Effetti per testo › Ombra lunga
- Regolazioni foto › Tono › Ombre
- Generatori › Trasforma un disegno (altri) › Ombra ed estrusione

### Contorno e bordo

In: Effetti · Effetti speciali · Filtri immagine · Effetti della finestra · Ispettore

- Effetti › Ombre e bordi › Contorno
- Effetti › Effetti per testo › Estrusione 3D › Bordo scuro
- Effetti speciali › Leggeri › Rametto › Solo contorno
- Filtri immagine › style-filters › OutlineFilter
- Effetti della finestra › Style › Glass › Bordo
- Effetti della finestra › Style › Outline

Nell'ispettore, dal vivo: Forma › BORDO

### Spessore

In: Effetti · Generatori · Effetti speciali · Laboratorio · Ispettore

- Effetti › 3D › Materiale 3D › Spessore
- Effetti › Ombre e bordi › Contorno › Spessore
- Effetti › Sfocature › Vetro scanalato › Larghezza coste
- Effetti › Effetti per testo › Vuoto › Spessore
- Effetti › Effetti per testo › Spaccato › Spessore
- Effetti › Foto › Tilt-shift › Larghezza
- Generatori › Regolazioni ornamenti › Tratto e colore › Spessore del tratto
- Effetti speciali › Organici › Falce gotica › Spessore
- Laboratorio › pattern › patternThickness

Nell'ispettore, dal vivo: Colore › Spessore

### Risograph

In: Effetti · Stili di testo · Modelli · Effetti speciali · Filtri immagine · Effetti della finestra

- Effetti › Stampa › Risograph
- Stili di testo › Risograph
- Modelli › Elenco risograph
- Effetti speciali › Distorsioni › Fette Risograph
- Filtri immagine › style-filters › Risograph
- Effetti della finestra › Texture › Riso

### Mosaico e pixel

In: Effetti · Generatori · Effetti speciali · Filtri immagine · Effetti della finestra · Ispettore

- Effetti › Sfocature › Mosaico a specchio
- Effetti › Stampa › Dithering › Pixel
- Effetti › Deforma › Mosaico
- Generatori › Trasforma un disegno (altri) › Sciame di pixel
- Generatori › Trasforma un disegno (altri) › Pixel stirati
- Generatori › Trasforma un disegno (altri) › Mosaico di segni
- Effetti speciali › Distorsioni › Cromo 1-bit › Pixel
- Filtri immagine › optical-filters › PixelateFilter
- Effetti della finestra › Style › Pixel

Nell'ispettore, dal vivo: Testo

### Onde e liquido

In: Effetti · Look foto · Stili di testo · Effetti speciali · Pennelli · Laboratorio · Filtri immagine · Effetti della finestra

- Effetti › Stampa › Incisione › Onde da banconota
- Effetti › Deforma › Onda
- Effetti › Deforma › Onda › Lunghezza d’onda
- Effetti › Deforma › Increspatura
- Look foto › Creativi › Vaporwave
- Stili di testo › Cromo liquido
- Effetti speciali › Alieno & cromo › Cromo liquido
- Pennelli › Liquid
- Laboratorio › liquid › liquidEnabled
- Laboratorio › liquid › liquidIntensity
- Laboratorio › liquid › liquidViscosity
- Laboratorio › liquid › liquidComplexity
- Laboratorio › liquid › liquidSurfaceGlow
- Filtri immagine › motion-filters › WavyFilter
- Filtri immagine › motion-filters › LiquidMotionFilter
- Filtri immagine › motion-filters › LiquidMetalFilter
- Laboratorio › Nodi WebGPU › liquid
- Effetti della finestra › Motion › Liquid
- Effetti della finestra › Motion › Wave

### Neon

In: Effetti · Stili di testo · Modelli · Pennelli · Filtri immagine · Effetti della finestra

- Effetti › Effetti per testo › Neon
- Stili di testo › Neon che cola
- Stili di testo › Insegna neon
- Modelli › Notte neon
- Pennelli › Neon
- Filtri immagine › optical-filters › NeonGlowFilter
- Effetti della finestra › Optical › Neon

### Olografico

In: Stili di testo · Filtri immagine

- Stili di testo › Olografico
- Filtri immagine › optical-filters › HolographicFilter

### Cromo e metallo

In: Effetti · Look foto · Stili di testo · Effetti speciali · Pennelli · Laboratorio · Filtri immagine · Effetti della finestra

- Effetti › Effetti per testo › Lamina › Ombra metallo
- Effetti › Effetti per testo › Lamina › Luce metallo
- Look foto › Pellicola › Kodachrome
- Stili di testo › Cromo liquido
- Stili di testo › Cromo studio
- Effetti speciali › Alieno & cromo › Cromo liquido
- Effetti speciali › Distorsioni › Cromo 1-bit
- Pennelli › Chrome
- Laboratorio › noise › noiseMonochrome
- Laboratorio › three › threeDMetalness
- Filtri immagine › motion-filters › LiquidMetalFilter
- Effetti della finestra › Optical › Chrome

### Rilievo e bisello

In: Effetti · Laboratorio

- Effetti › 3D › Materiale 3D › Smusso
- Effetti › Ombre e bordi › Rilievo
- Effetti › Stampa › Impressione › Smusso
- Effetti › Effetti per testo › Lamina › Smusso
- Effetti › Deforma › Low-poly › Rilievo
- Laboratorio › three › threeDBevel

### Prisma e aberrazione

In: Effetti · Filtri immagine · Effetti della finestra

- Effetti › Deforma › Aberrazione
- Filtri immagine › optical-filters › PrismFilter
- Effetti della finestra › Optical › Prism

### Rotazione

In: Menù · Effetti · Ispettore

- Menù › Ruota
- Effetti › 3D › Materiale 3D › Rotazione
- Effetti › 3D › Materiale 3D › Rotazione continua
- Effetti › Sfocature › Caleidoscopio › Rotazione
- Effetti › Deforma › Vortice › Rotazione

Nell'ispettore, dal vivo: Posizione e misura › Rotazione (gradi)


## 4. Nomi da rivedere

Nomi in inglese, tecnici o di fantasia che non dicono cosa fanno. Il nome vecchio resterà come sinonimo nella ricerca dei comandi.

| Dove | Nome di oggi |
| --- | --- |
| Effetti › Effetti per testo (fx/catalog.ts) | Neon |
| Effetti › Vecchi schermi (fx/catalog.ts) | ASCII |
| Effetti › Effetti per testo (fx/catalog.ts) | Glitch |
| Stili di testo (fx/text-styles.ts) | Neon che cola |
| Stili di testo (fx/text-styles.ts) | Insegna neon |
| Stili di testo (fx/text-styles.ts) | Glitch |
| Generatori › Pattern (altri) (bottega/generatori.ts) | Pattern |
| Generatori › Pattern (altri) (bottega/generatori.ts) | Pattern infinito |
| Generatori › Cornici e fregi (altri) (bottega/generatori.ts) | Pattern in cornice |
| Generatori › Pattern già composti (altri) (bottega/generatori.ts) | Pattern a due colori |
| Generatori › Regolazioni ornamenti › Come sono disposte (bottega/regolazioni.ts) | Gira tutto il pattern |
| Modelli (bottega/modelli.ts) | Notte neon |
| Modelli › Arte dentro le tavole (bottega/modelli.ts) | Pattern infinito |
| Pennelli (libraries/brush-library.ts) | Matita |
| Pennelli (libraries/brush-library.ts) | Spray |
| Pennelli (libraries/brush-library.ts) | Crayon |
| Pennelli (libraries/brush-library.ts) | Ink |
| Pennelli (libraries/brush-library.ts) | Evind. |
| Pennelli (libraries/brush-library.ts) | Gen Art |
| Pennelli (libraries/brush-library.ts) | Liquid |
| Pennelli (libraries/brush-library.ts) | Glow |
| Pennelli (libraries/brush-library.ts) | Neon |
| Pennelli (libraries/brush-library.ts) | Carbon. |
| Pennelli (libraries/brush-library.ts) | Acq. |
| Pennelli (libraries/brush-library.ts) | Punti |
| Pennelli (libraries/brush-library.ts) | Tratti |
| Pennelli (libraries/brush-library.ts) | Chrome |
| Pennelli (libraries/brush-library.ts) | DarkInk |
| Pennelli (libraries/brush-library.ts) | Toxic |
| Pennelli (libraries/brush-library.ts) | Glitch |
| Pennelli (libraries/brush-library.ts) | Callig. |
| Ritocco (image/retouch.ts) | clone |
| Ritocco (image/retouch.ts) | heal |
| Ritocco (image/retouch.ts) | dodge |
| Ritocco (image/retouch.ts) | burn |
| Ritocco (image/retouch.ts) | smudge |
| Ritocco (image/retouch.ts) | blur |
| Ritocco (image/retouch.ts) | sharpen |
| Ritocco (image/retouch.ts) | mask-hide |
| Ritocco (image/retouch.ts) | mask-show |
| Ritocco (image/retouch.ts) | wand |
| Laboratorio › pattern (hooks/use-lab-store.ts) | patternEnabled |
| Laboratorio › pattern (hooks/use-lab-store.ts) | patternType |
| Laboratorio › pattern (hooks/use-lab-store.ts) | patternScale |
| Laboratorio › pattern (hooks/use-lab-store.ts) | patternThickness |
| Laboratorio › pattern (hooks/use-lab-store.ts) | patternColor |
| Laboratorio › pattern (hooks/use-lab-store.ts) | patternBlendMode |
| Laboratorio › crt (hooks/use-lab-store.ts) | crtEnabled |
| Laboratorio › crt (hooks/use-lab-store.ts) | crtMode |
| Laboratorio › crt (hooks/use-lab-store.ts) | crtMaskScale |
| Laboratorio › crt (hooks/use-lab-store.ts) | crtMaskIntensity |
| Laboratorio › crt (hooks/use-lab-store.ts) | crtScanlineIntensity |
| Laboratorio › crt (hooks/use-lab-store.ts) | crtDistortion |
| Laboratorio › crt (hooks/use-lab-store.ts) | crtConvergence |
| Laboratorio › crt (hooks/use-lab-store.ts) | crtBeamFocus |
| Laboratorio › crt (hooks/use-lab-store.ts) | crtPersistence |
| Laboratorio › crt (hooks/use-lab-store.ts) | crtBrightness |
| Laboratorio › dither (hooks/use-lab-store.ts) | ditherEnabled |
| Laboratorio › dither (hooks/use-lab-store.ts) | ditherMode |
| Laboratorio › dither (hooks/use-lab-store.ts) | ditherColorDepth |
| Laboratorio › bloom (hooks/use-lab-store.ts) | bloomEnabled |
| Laboratorio › bloom (hooks/use-lab-store.ts) | bloomIntensity |
| Laboratorio › bloom (hooks/use-lab-store.ts) | bloomThreshold |
| Laboratorio › bloom (hooks/use-lab-store.ts) | bloomRadius |
| Laboratorio › bloom (hooks/use-lab-store.ts) | bloomSmoothing |
| Laboratorio › liquid (hooks/use-lab-store.ts) | liquidEnabled |
| Laboratorio › liquid (hooks/use-lab-store.ts) | liquidIntensity |
| Laboratorio › liquid (hooks/use-lab-store.ts) | liquidViscosity |
| Laboratorio › liquid (hooks/use-lab-store.ts) | liquidComplexity |
| Laboratorio › liquid (hooks/use-lab-store.ts) | liquidSurfaceGlow |
| Laboratorio › vhs (hooks/use-lab-store.ts) | vhsEnabled |
| Laboratorio › vhs (hooks/use-lab-store.ts) | vhsIntensity |
| Laboratorio › vhs (hooks/use-lab-store.ts) | vhsBleed |
| Laboratorio › vhs (hooks/use-lab-store.ts) | vhsTracking |
| Laboratorio › glitch (hooks/use-lab-store.ts) | glitchEnabled |
| Laboratorio › glitch (hooks/use-lab-store.ts) | glitchAmount |
| Laboratorio › glitch (hooks/use-lab-store.ts) | glitchSeed |
| Laboratorio › spring (hooks/use-lab-store.ts) | springEnabled |
| Laboratorio › spring (hooks/use-lab-store.ts) | springStiffness |
| Laboratorio › spring (hooks/use-lab-store.ts) | springDamping |
| Laboratorio › spring (hooks/use-lab-store.ts) | springMass |
| Laboratorio › motion (hooks/use-lab-store.ts) | motionBlurEnabled |
| Laboratorio › motion (hooks/use-lab-store.ts) | motionBlurIntensity |
| Laboratorio › cinema (hooks/use-lab-store.ts) | cinemaDitherEnabled |
| Laboratorio › trail (hooks/use-lab-store.ts) | trailEnabled |
| Laboratorio › trail (hooks/use-lab-store.ts) | trailPersistence |
| Laboratorio › trail (hooks/use-lab-store.ts) | trailScale |
| Laboratorio › reactive (hooks/use-lab-store.ts) | reactiveTypography |
| Laboratorio › bpm (hooks/use-lab-store.ts) | bpmSource |
| Laboratorio › bpm (hooks/use-lab-store.ts) | bpmValue |
| Laboratorio › bpm (hooks/use-lab-store.ts) | bpmActive |
| Laboratorio › selection (hooks/use-lab-store.ts) | selectionRect |
| Laboratorio › selection (hooks/use-lab-store.ts) | selectionActive |
| Laboratorio › selection (hooks/use-lab-store.ts) | selectionFeather |
| Laboratorio › color (hooks/use-lab-store.ts) | colorGradeEnabled |
| Laboratorio › grade (hooks/use-lab-store.ts) | gradeExposure |
| Laboratorio › grade (hooks/use-lab-store.ts) | gradeContrast |
| Laboratorio › grade (hooks/use-lab-store.ts) | gradeSaturation |
| Laboratorio › grade (hooks/use-lab-store.ts) | gradeVibrance |
| Laboratorio › grade (hooks/use-lab-store.ts) | gradeTemperature |
| Laboratorio › grade (hooks/use-lab-store.ts) | gradeHue |
| Laboratorio › grade (hooks/use-lab-store.ts) | gradeToneMap |
| Laboratorio › halftone (hooks/use-lab-store.ts) | halftoneEnabled |
| Laboratorio › halftone (hooks/use-lab-store.ts) | halftoneSpacing |
| Laboratorio › halftone (hooks/use-lab-store.ts) | halftoneDotSize |
| Laboratorio › halftone (hooks/use-lab-store.ts) | halftoneAngle |
| Laboratorio › halftone (hooks/use-lab-store.ts) | halftoneMode |
| Laboratorio › dot (hooks/use-lab-store.ts) | dotMatrixEnabled |
| Laboratorio › dot (hooks/use-lab-store.ts) | dotMatrixSpacing |
| Laboratorio › dot (hooks/use-lab-store.ts) | dotMatrixDotSize |
| Laboratorio › dot (hooks/use-lab-store.ts) | dotMatrixThreshold |
| Laboratorio › dot (hooks/use-lab-store.ts) | dotMatrixShape |
| Laboratorio › dot (hooks/use-lab-store.ts) | dotMatrixPattern |
| Laboratorio › dot (hooks/use-lab-store.ts) | dotMatrixMotion |
| Laboratorio › dot (hooks/use-lab-store.ts) | dotMatrixSpeed |
| Laboratorio › dot (hooks/use-lab-store.ts) | dotMatrixStrength |
| Laboratorio › dot (hooks/use-lab-store.ts) | dotMatrixPatScale |
| Laboratorio › dot (hooks/use-lab-store.ts) | dotMatrixAngle |
| Laboratorio › dot (hooks/use-lab-store.ts) | dotMatrixDotW |
| Laboratorio › dot (hooks/use-lab-store.ts) | dotMatrixDotH |
| Laboratorio › chladni (hooks/use-lab-store.ts) | chladniEnabled |
| Laboratorio › chladni (hooks/use-lab-store.ts) | chladniM |
| Laboratorio › chladni (hooks/use-lab-store.ts) | chladniN |
| Laboratorio › chladni (hooks/use-lab-store.ts) | chladniDensity |
| Laboratorio › chladni (hooks/use-lab-store.ts) | chladniParticleSize |
| Laboratorio › chladni (hooks/use-lab-store.ts) | chladniSettle |
| Laboratorio › chladni (hooks/use-lab-store.ts) | chladniSpeed |
| Laboratorio › chladni (hooks/use-lab-store.ts) | chladniIntensity |
| Laboratorio › chladni (hooks/use-lab-store.ts) | chladniColor |
| Laboratorio › chladni (hooks/use-lab-store.ts) | chladniUseSourceColor |
| Laboratorio › threshold (hooks/use-lab-store.ts) | thresholdEnabled |
| Laboratorio › threshold (hooks/use-lab-store.ts) | thresholdValue |
| Laboratorio › threshold (hooks/use-lab-store.ts) | thresholdSmoothing |
| Laboratorio › noise (hooks/use-lab-store.ts) | noiseEnabled |
| Laboratorio › noise (hooks/use-lab-store.ts) | noiseIntensity |
| Laboratorio › noise (hooks/use-lab-store.ts) | noiseMonochrome |
| Laboratorio › fog (hooks/use-lab-store.ts) | fogEnabled |
| Laboratorio › fog (hooks/use-lab-store.ts) | fogDensity |
| Laboratorio › fog (hooks/use-lab-store.ts) | fogOscillation |
| Laboratorio › fog (hooks/use-lab-store.ts) | fogDepth |
| Laboratorio › fog (hooks/use-lab-store.ts) | fogLuminescence |
| Laboratorio › fog (hooks/use-lab-store.ts) | fogPointScale |
| Laboratorio › filter (hooks/use-lab-store.ts) | filterTarget |
| Laboratorio › isolation (hooks/use-lab-store.ts) | isolationActive |
| Laboratorio › three (hooks/use-lab-store.ts) | threeDEnabled |
| Laboratorio › three (hooks/use-lab-store.ts) | threeDType |
| Laboratorio › three (hooks/use-lab-store.ts) | threeDDepth |
| Laboratorio › three (hooks/use-lab-store.ts) | threeDBevel |
| Laboratorio › three (hooks/use-lab-store.ts) | threeDMaterial |
| Laboratorio › three (hooks/use-lab-store.ts) | threeDMetalness |
| Laboratorio › three (hooks/use-lab-store.ts) | threeDRoughness |
| Laboratorio › three (hooks/use-lab-store.ts) | threeDRefraction |
| Laboratorio › three (hooks/use-lab-store.ts) | threeDInflation |
| Laboratorio › three (hooks/use-lab-store.ts) | threeDRoundness |
| Laboratorio › three (hooks/use-lab-store.ts) | threeDMotion |
| Laboratorio › three (hooks/use-lab-store.ts) | threeDRotX |
| Laboratorio › three (hooks/use-lab-store.ts) | threeDRotY |
| Laboratorio › three (hooks/use-lab-store.ts) | threeDRotZ |
| Laboratorio › three (hooks/use-lab-store.ts) | threeDInertia |
| Laboratorio › three (hooks/use-lab-store.ts) | threeDSnap |
| Laboratorio › three (hooks/use-lab-store.ts) | threeDSnapAngle |
| Laboratorio › three (hooks/use-lab-store.ts) | threeDGridEnabled |
| Laboratorio › three (hooks/use-lab-store.ts) | threeDGridOpacity |
| Laboratorio › three (hooks/use-lab-store.ts) | threeDScanlineEnabled |
| Laboratorio › three (hooks/use-lab-store.ts) | threeDScanlineIntensity |
| Laboratorio › three (hooks/use-lab-store.ts) | threeDLightColor |
| Laboratorio › three (hooks/use-lab-store.ts) | threeDLightIntensity |
| Laboratorio › lab (hooks/use-lab-store.ts) | labActive |
| Laboratorio › animated (hooks/use-lab-store.ts) | animated |
| Laboratorio › anim (hooks/use-lab-store.ts) | animTime |
| Filtri immagine › motion-filters (extensions/filters/motion-filters.ts) | Glitch |
| Filtri immagine › motion-filters (extensions/filters/motion-filters.ts) | WavyFilter |
| Filtri immagine › motion-filters (extensions/filters/motion-filters.ts) | LiquidMotionFilter |
| Filtri immagine › motion-filters (extensions/filters/motion-filters.ts) | VHSFilter |
| Filtri immagine › motion-filters (extensions/filters/motion-filters.ts) | MatrixFilter |
| Filtri immagine › motion-filters (extensions/filters/motion-filters.ts) | LiquidMetalFilter |
| Filtri immagine › motion-filters (extensions/filters/motion-filters.ts) | AdvancedCRTFilter |
| Filtri immagine › optical-filters (extensions/filters/optical-filters.ts) | ThermalFilter |
| Filtri immagine › optical-filters (extensions/filters/optical-filters.ts) | PrismFilter |
| Filtri immagine › optical-filters (extensions/filters/optical-filters.ts) | NeonGlowFilter |
| Filtri immagine › optical-filters (extensions/filters/optical-filters.ts) | HolographicFilter |
| Filtri immagine › optical-filters (extensions/filters/optical-filters.ts) | BloomFilter |
| Filtri immagine › optical-filters (extensions/filters/optical-filters.ts) | PixelateFilter |
| Filtri immagine › style-filters (extensions/filters/style-filters.ts) | Risograph |
| Filtri immagine › style-filters (extensions/filters/style-filters.ts) | EliteClay |
| Filtri immagine › style-filters (extensions/filters/style-filters.ts) | OilPaintFilter |
| Filtri immagine › style-filters (extensions/filters/style-filters.ts) | OutlineFilter |
| Filtri immagine › style-filters (extensions/filters/style-filters.ts) | DuotoneFilter |
| Filtri immagine › style-filters (extensions/filters/style-filters.ts) | PosterizeFilter |
| Filtri immagine › style-filters (extensions/filters/style-filters.ts) | VignetteFilter |
| Filtri immagine › style-filters (extensions/filters/style-filters.ts) | VolumetricDepthFilter |
| Filtri immagine › texture-filters (extensions/filters/texture-filters.ts) | GrainFilter |
| Filtri immagine › texture-filters (extensions/filters/texture-filters.ts) | FiberFilter |
| Filtri immagine › texture-filters (extensions/filters/texture-filters.ts) | EliteHalftone |
| Filtri immagine › texture-filters (extensions/filters/texture-filters.ts) | ASCIIFilter |
| Filtri immagine › texture-filters (extensions/filters/texture-filters.ts) | DitheringFilter |
| Laboratorio › Nodi WebGPU (lab/nodes/bloom-node.ts) | bloom |
| Laboratorio › Nodi WebGPU (lab/nodes/chladni-node.ts) | chladni |
| Laboratorio › Nodi WebGPU (lab/nodes/color-grade-node.ts) | color-grade |
| Laboratorio › Nodi WebGPU (lab/nodes/crt-node.ts) | crt |
| Laboratorio › Nodi WebGPU (lab/nodes/dither-node.ts) | dither |
| Laboratorio › Nodi WebGPU (lab/nodes/dot-matrix-node.ts) | dot-matrix |
| Laboratorio › Nodi WebGPU (lab/nodes/fog-node.ts) | fog |
| Laboratorio › Nodi WebGPU (lab/nodes/glitch-node.ts) | glitch |
| Laboratorio › Nodi WebGPU (lab/nodes/halftone-node.ts) | halftone |
| Laboratorio › Nodi WebGPU (lab/nodes/liquid-node.ts) | liquid |
| Laboratorio › Nodi WebGPU (lab/nodes/motion-node.ts) | motion |
| Laboratorio › Nodi WebGPU (lab/nodes/noise-node.ts) | noise |
| Laboratorio › Nodi WebGPU (lab/nodes/pattern-node.ts) | pattern |
| Laboratorio › Nodi WebGPU (lab/nodes/threshold-node.ts) | threshold |
| Laboratorio › Nodi WebGPU (lab/nodes/vhs-node.ts) | vhs |
| Effetti della finestra › Motion (creative-studio.tsx (UNIFIED_FX_LIST)) | Liquid |
| Effetti della finestra › Motion (creative-studio.tsx (UNIFIED_FX_LIST)) | Glitch |
| Effetti della finestra › Motion (creative-studio.tsx (UNIFIED_FX_LIST)) | Matrix |
| Effetti della finestra › Optical (creative-studio.tsx (UNIFIED_FX_LIST)) | Neon |
| Effetti della finestra › Optical (creative-studio.tsx (UNIFIED_FX_LIST)) | Chrome |
| Effetti della finestra › Optical (creative-studio.tsx (UNIFIED_FX_LIST)) | Prism |
| Effetti della finestra › Texture (creative-studio.tsx (UNIFIED_FX_LIST)) | ASCII |
| creative-studio.tsx:5782 | Offset X |
| creative-studio.tsx:5783 | Offset Y |
| creative-studio.tsx:6104 | Lux |
| creative-studio.tsx:6105 | Chrome |
| creative-studio.tsx:6106 | Core |
| creative-studio.tsx:6107 | Tone |
| creative-studio.tsx:6115 | Focus |
| creative-studio.tsx:6116 | Grit |
| creative-studio.tsx:6117 | Razor |
| creative-studio.tsx:6127 | Glitch |
| lab/LabPanel.tsx:91 | Liquid Motion |
| lab/LabPanel.tsx:92 | Intensity |
| lab/LabPanel.tsx:93 | Viscosity |
| lab/LabPanel.tsx:94 | Complexity |
| lab/LabPanel.tsx:97 | Analog VHS |
| lab/LabPanel.tsx:98 | Intensity |
| lab/LabPanel.tsx:99 | Bleed |
| lab/LabPanel.tsx:100 | Tracking |
| lab/LabPanel.tsx:103 | Cathode Ray (CRT) |
| lab/LabPanel.tsx:106 | Mask Scale |
| lab/LabPanel.tsx:107 | Mask Intens |
| lab/LabPanel.tsx:108 | Curvature |
| lab/LabPanel.tsx:109 | Brightness |
| lab/LabPanel.tsx:113 | Intensity |
| lab/LabPanel.tsx:114 | Threshold |
| lab/LabPanel.tsx:115 | Radius |
| lab/LabPanel.tsx:118 | Digital Glitch |
| lab/LabPanel.tsx:125 | Intensity |
| lab/LabPanel.tsx:130 | Scale |
| lab/LabPanel.tsx:149 | Spacing |
| lab/LabPanel.tsx:154 | Dot Matrix |
| lab/LabPanel.tsx:165 | Spacing |
| lab/LabPanel.tsx:167 | Threshold |
| lab/LabPanel.tsx:169 | Speed |
| lab/LabPanel.tsx:183 | Density |
| lab/LabPanel.tsx:186 | Speed |
| lab/LabPanel.tsx:187 | Intensity |
| lab/LabPanel.tsx:199 | Density |
| lab/LabPanel.tsx:201 | Depth |
| lab/LabPanel.tsx:226 | Adaptive Threshold |
| lab/LabPanel.tsx:227 | Threshold |
| lab/LabPanel.tsx:228 | Smoothing |
| lab/LabPanel.tsx:251 | Vanguard Dynamics |
| lab/LabPanel.tsx:259 | Motion Blur |
| lab/LabPanel.tsx:264 | Scale |
| lab/LabPanel.tsx:311 | Depth |
| lab/LabPanel.tsx:358 | Intensity |
| lab/LabPanel.tsx:367 | Analog Grid |
| lab/LabPanel.tsx:401 | Threshold |
| lab/LabPanel.tsx:424 | Bit Depth |

## 5. Controlli senza nome

Chi li vede non sa a cosa servono: serve almeno un nome nel suggerimento.

| Dove | Tipo | Cosa fa |
| --- | --- | --- |
| Ispettore › Rettangolo › Colore › transparent | color | cambia la tavola |
| Ispettore › Rettangolo › Colore › transparent | pulsante | cambia la tavola |
| Ispettore › Rettangolo › Forma › FILL | color | cambia la tavola |
| Ispettore › Rettangolo › Forma › FILL | pulsante | cambia la tavola |
| Ispettore › Rettangolo › Forma › BORDO | color | cambia la tavola |
| Ispettore › Rettangolo › Forma › BORDO | pulsante | cambia la tavola |
| Ispettore › Rettangolo › Forma | number | cambia la tavola |
| Ispettore › Rettangolo › Forma › OPACITÀ | range | cambia la tavola |
| Ispettore › Cerchio › Colore › transparent | color | cambia la tavola |
| Ispettore › Cerchio › Colore › transparent | pulsante | cambia la tavola |
| Ispettore › Cerchio › Forma › FILL | color | cambia la tavola |
| Ispettore › Cerchio › Forma › FILL | pulsante | cambia la tavola |
| Ispettore › Cerchio › Forma › BORDO | color | cambia la tavola |
| Ispettore › Cerchio › Forma › BORDO | pulsante | cambia la tavola |
| Ispettore › Cerchio › Forma | number | cambia la tavola |
| Ispettore › Cerchio › Forma › OPACITÀ | range | cambia la tavola |
| Ispettore › Stella › Colore › transparent | color | cambia la tavola |
| Ispettore › Stella › Colore › transparent | pulsante | cambia la tavola |
| Ispettore › Stella › Forma › FILL | color | cambia la tavola |
| Ispettore › Stella › Forma › FILL | pulsante | cambia la tavola |
| Ispettore › Stella › Forma › BORDO | color | cambia la tavola |
| Ispettore › Stella › Forma › BORDO | pulsante | cambia la tavola |
| Ispettore › Stella › Forma | number | cambia la tavola |
| Ispettore › Stella › Forma › OPACITÀ | range | cambia la tavola |
| Ispettore › Linea › Colore › transparent | color | cambia la tavola |
| Ispettore › Linea › Colore › transparent | pulsante | cambia la tavola |
| Ispettore › Linea › Linea › transparent | color | cambia la tavola |
| Ispettore › Linea › Linea › transparent | pulsante | cambia la tavola |
| Ispettore › Testo › Colore › #1a1a1a | color | cambia la tavola |
| Ispettore › Testo › Colore › #1a1a1a | pulsante | cambia la tavola |
| Ispettore › Testo › Colore › #ffffff | color | cambia la tavola |
| Ispettore › Testo › Colore › #ffffff | pulsante | cambia la tavola |
| Ispettore › Testo › Testo | number | cambia la tavola |
| Ispettore › Testo › Testo | pulsante | non si può usare |
| Ispettore › Testo › Testo › A | color | cambia la tavola |
| Ispettore › Testo › Testo › A | pulsante | non si può usare |
| Ispettore › Testo › Testo › ILA | range | cambia la tavola |
| Ispettore › Testo › Testo › CURVA | range | cambia la tavola |
| Ispettore › Immagine › Immagine › OPACITÀ | range | cambia la tavola |
| Ispettore › Pennello › Colore › transparent | color | cambia la tavola |
| Ispettore › Pennello › Colore › transparent | pulsante | cambia la tavola |
| Ispettore › Pennello › Colore › #ffffff | color | cambia la tavola |
| Ispettore › Pennello › Colore › #2a6fdb | color | cambia la tavola |
| Ispettore › Pennello › Forma › FILL | color | cambia la tavola |
| Ispettore › Pennello › Forma › FILL | pulsante | cambia la tavola |
| Ispettore › Pennello › Forma › BORDO | color | cambia la tavola |
| Ispettore › Pennello › Forma › BORDO | pulsante | cambia la tavola |
| Ispettore › Pennello › Forma | number | cambia la tavola |
| Ispettore › Pennello › Forma › OPACITÀ | range | cambia la tavola |
| Ispettore › Penna › Colore › transparent | color | cambia la tavola |
| Ispettore › Penna › Colore › transparent | pulsante | cambia la tavola |
| Ispettore › Penna › Forma › FILL | color | cambia la tavola |
| Ispettore › Penna › Forma › FILL | pulsante | cambia la tavola |
| Ispettore › Penna › Forma › BORDO | color | cambia la tavola |
| Ispettore › Penna › Forma › BORDO | pulsante | cambia la tavola |
| Ispettore › Penna › Forma | number | cambia la tavola |
| Ispettore › Penna › Forma › OPACITÀ | range | cambia la tavola |
| Laboratorio › BASE › NOISE | pulsante | da provare su un computer vero |
| Laboratorio › BASE › THRESHOLD | pulsante | da provare su un computer vero |
| Laboratorio › BASE › BLOOM / ALONE | pulsante | da provare su un computer vero |
| Laboratorio › BASE › HALFTONE | pulsante | da provare su un computer vero |
| Laboratorio › BASE › DITHER | pulsante | da provare su un computer vero |
| Laboratorio › BASE › PASSO 0.01 | range | da provare su un computer vero |
| Laboratorio › BASE › DIM. DOT 0.85 | range | da provare su un computer vero |
| Laboratorio › BASE › ANGOLO 0 | range | da provare su un computer vero |
| Laboratorio › BASE › BIT DEPTH 8 | range | da provare su un computer vero |
| Laboratorio › BASE › PASSO 0.09 | range | da provare su un computer vero |
| Laboratorio › BASE › DIM. DOT 1.70 | range | da provare su un computer vero |
| Laboratorio › BASE › ANGOLO 306 | range | da provare su un computer vero |
| Laboratorio › BASE › BIT DEPTH 14 | range | da provare su un computer vero |
| Laboratorio › BASE › PASSO 0.02 | range | da provare su un computer vero |
| Laboratorio › BASE › DIM. DOT 0.40 | range | da provare su un computer vero |
| Laboratorio › BASE › ANGOLO 54 | range | da provare su un computer vero |
| Laboratorio › BASE › BIT DEPTH 3 | range | da provare su un computer vero |
| Laboratorio › COLORE › COLOR GRADING | pulsante | da provare su un computer vero |
| Laboratorio › COLORE › SELECTIVE ZONE | pulsante | da provare su un computer vero |
| Laboratorio › COLORE › ADAPTIVE THRESHOLD | pulsante | da provare su un computer vero |
| Laboratorio › COLORE › VIBRANCE 0.00 | range | da provare su un computer vero |
| Laboratorio › COLORE › TEMPERATURE 0.00 | range | da provare su un computer vero |
| Laboratorio › COLORE › HUE SHIFT 0 | range | da provare su un computer vero |
| Laboratorio › COLORE › FEATHER 0.02 | range | da provare su un computer vero |
| Laboratorio › COLORE › THRESHOLD 0.50 | range | da provare su un computer vero |
| Laboratorio › COLORE › SMOOTHING 0.10 | range | da provare su un computer vero |
| Laboratorio › COLORE › HUE SHIFT 126 | range | da provare su un computer vero |
| Laboratorio › COLORE › FEATHER 0.17 | range | da provare su un computer vero |
| Laboratorio › COLORE › THRESHOLD 0.85 | range | da provare su un computer vero |
| Laboratorio › COLORE › SMOOTHING 0.85 | range | da provare su un computer vero |
| Laboratorio › COLORE › HUE SHIFT -126 | range | da provare su un computer vero |
| Laboratorio › COLORE › FEATHER 0.03 | range | da provare su un computer vero |
| Laboratorio › COLORE › THRESHOLD 0.15 | range | da provare su un computer vero |
| Laboratorio › COLORE › SMOOTHING 0.15 | range | da provare su un computer vero |
| Laboratorio › DIST. › LIQUID MOTION | pulsante | da provare su un computer vero |
| Laboratorio › DIST. › ANALOG VHS | pulsante | da provare su un computer vero |
| Laboratorio › DIST. › CATHODE RAY (CRT) | pulsante | da provare su un computer vero |
| Laboratorio › DIST. › BLOOM | pulsante | da provare su un computer vero |
| Laboratorio › DIST. › DIGITAL GLITCH | pulsante | da provare su un computer vero |
| Laboratorio › DIST. › GAUSSIAN NOISE | pulsante | da provare su un computer vero |
| Laboratorio › DIST. › PROCEDURAL BASE | pulsante | da provare su un computer vero |
| Laboratorio › DIST. › AMOUNT 0.40 | range | da provare su un computer vero |
| Laboratorio › DIST. › SEED 1.00 | range | da provare su un computer vero |
| Laboratorio › DIST. › MONOCHROME | pulsante | da provare su un computer vero |
| Laboratorio › DIST. › INTENSITY 0.10 | range | da provare su un computer vero |
| Laboratorio › DIST. › SCALE 50 | range | da provare su un computer vero |
| Laboratorio › DIST. › THICKNESS 0.20 | range | da provare su un computer vero |
| Laboratorio › DIST. › COLOR | color | da provare su un computer vero |
| Laboratorio › DIST. › SCALE 172 | range | da provare su un computer vero |
| Laboratorio › DIST. › THICKNESS 0.43 | range | da provare su un computer vero |
| Laboratorio › DIST. › SCALE 39 | range | da provare su un computer vero |
| Laboratorio › DIST. › THICKNESS 0.08 | range | da provare su un computer vero |
| Laboratorio › PATTERN › HALFTONE | pulsante | da provare su un computer vero |
| Laboratorio › PATTERN › DOT MATRIX | pulsante | da provare su un computer vero |
| Laboratorio › PATTERN › CHLADNI FIELD | pulsante | da provare su un computer vero |
| Laboratorio › PATTERN › FOG POINTCLOUD | pulsante | da provare su un computer vero |
| Laboratorio › PATTERN › PARTICLE 0.20 | range | da provare su un computer vero |
| Laboratorio › PATTERN › SETTLE 0.85 | range | da provare su un computer vero |
| Laboratorio › PATTERN › SPEED 1.00 | range | da provare su un computer vero |
| Laboratorio › PATTERN › INTENSITY 0.90 | range | da provare su un computer vero |
| Laboratorio › PATTERN › SOURCE COLOR | pulsante | da provare su un computer vero |
| Laboratorio › PATTERN › DENSITY 0.50 | range | da provare su un computer vero |
| Laboratorio › PATTERN › OSCILLATION 0.50 | range | da provare su un computer vero |
| Laboratorio › PATTERN › DEPTH 0.50 | range | da provare su un computer vero |
| Laboratorio › PATTERN › POINT SIZE 1.00 | range | da provare su un computer vero |
| Laboratorio › PATTERN › LUMINESCENCE 0.80 | range | da provare su un computer vero |
| Laboratorio › PATTERN › DENSITY 0.87 | range | da provare su un computer vero |
| Laboratorio › PATTERN › OSCILLATION 1.70 | range | da provare su un computer vero |
| Laboratorio › PATTERN › DEPTH 1.70 | range | da provare su un computer vero |
| Laboratorio › PATTERN › POINT SIZE 2.60 | range | da provare su un computer vero |
| Laboratorio › PATTERN › LUMINESCENCE 2.55 | range | da provare su un computer vero |
| Laboratorio › PATTERN › DENSITY 0.24 | range | da provare su un computer vero |
| Laboratorio › PATTERN › OSCILLATION 0.30 | range | da provare su un computer vero |
| Laboratorio › PATTERN › DEPTH 0.30 | range | da provare su un computer vero |
| Laboratorio › PATTERN › POINT SIZE 0.50 | range | da provare su un computer vero |
| Laboratorio › PATTERN › LUMINESCENCE 0.45 | range | da provare su un computer vero |
| Laboratorio › GENESIS › 3D GENESIS ACTIVE | pulsante | non si può usare |

## 6. Cose che esistono nel codice ma non si raggiungono

| Cosa | Dove |
| --- | --- |
| AdvancedCRTFilter | extensions/filters/motion-filters.ts |
| DuotoneFilter | extensions/filters/style-filters.ts |
| PosterizeFilter | extensions/filters/style-filters.ts |
| VignetteFilter | extensions/filters/style-filters.ts |
| GrainFilter | extensions/filters/texture-filters.ts |
| FiberFilter | extensions/filters/texture-filters.ts |
| ASCIIFilter | extensions/filters/texture-filters.ts |
| DitheringFilter | extensions/filters/texture-filters.ts |
| Effetti della finestra: Liquid, Wave, Glitch, VHS, Matrix, Neon, Chrome, Holo, Prism, Bloom, Grain, Halftone, Riso, Heat, ASCII, Glass, Oil, Outline, Pixel, 3D, Retro, Skew | la finestra non si apre: il pulsante porta alla scheda Effetti |

## 7. La tabella da segnare

Per ogni riga scrivi una lettera nell'ultima colonna:
- **T**: tieni com'è;
- **U**: unisci con gli altri dello stesso gruppo;
- **R**: rinomina;
- **P**: ripara.

Tutto quello che non è in tabella resta com'è (T).

| # | Gruppo | Voce | Proposta | Tu |
| ---: | --- | --- | --- | --- |
| 1 | Doppione | Opacità | Unisci in un posto solo (Effetti, Laboratorio, Ispettore) |  |
| 2 | Doppione | Fusione | Unisci in un posto solo (Effetti, Laboratorio, Ispettore) |  |
| 3 | Doppione | Sfocatura | Unisci in un posto solo (Effetti, Regolazioni foto, Ritocco, Ispettore) |  |
| 4 | Doppione | Nitidezza | Unisci in un posto solo (Regolazioni foto, Look foto, Ritocco) |  |
| 5 | Doppione | Grana e rumore | Unisci in un posto solo (Effetti, Regolazioni foto, Effetti speciali, Laboratorio, Filtri immagine, Effetti della finestra) |  |
| 6 | Doppione | Retino (halftone) | Unisci in un posto solo (Effetti, Generatori, Laboratorio, Filtri immagine, Effetti della finestra) |  |
| 7 | Doppione | Dither | Unisci in un posto solo (Effetti, Generatori, Laboratorio, Filtri immagine) |  |
| 8 | Doppione | Glitch | Unisci in un posto solo (Effetti, Stili di testo, Pennelli, Laboratorio, Filtri immagine, Effetti della finestra, Ispettore) |  |
| 9 | Doppione | VHS / videocassetta | Unisci in un posto solo (Effetti, Stili di testo, Effetti speciali, Laboratorio, Effetti della finestra) |  |
| 10 | Doppione | CRT / vecchio schermo | Unisci in un posto solo (Effetti, Stili di testo, Laboratorio) |  |
| 11 | Doppione | Bagliore (bloom, glow) | Unisci in un posto solo (Effetti, Regolazioni foto, Effetti speciali, Pennelli, Laboratorio, Filtri immagine, Effetti della finestra) |  |
| 12 | Doppione | Vignettatura | Unisci in un posto solo (Regolazioni foto, Filtri immagine) |  |
| 13 | Doppione | Contrasto | Unisci in un posto solo (Effetti, Regolazioni foto, Laboratorio, Effetti della finestra) |  |
| 14 | Doppione | Saturazione e vividezza | Unisci in un posto solo (Effetti, Regolazioni foto, Laboratorio) |  |
| 15 | Doppione | Luminosità ed esposizione | Unisci in un posto solo (Effetti, Regolazioni foto, Laboratorio, Ispettore) |  |
| 16 | Doppione | Temperatura e tinta | Unisci in un posto solo (Effetti, Regolazioni foto, Laboratorio) |  |
| 17 | Doppione | Ombra | Unisci in un posto solo (Effetti, Regolazioni foto, Generatori) |  |
| 18 | Doppione | Contorno e bordo | Unisci in un posto solo (Effetti, Effetti speciali, Filtri immagine, Effetti della finestra, Ispettore) |  |
| 19 | Doppione | Spessore | Unisci in un posto solo (Effetti, Generatori, Effetti speciali, Laboratorio, Ispettore) |  |
| 20 | Doppione | Risograph | Unisci in un posto solo (Effetti, Stili di testo, Modelli, Effetti speciali, Filtri immagine, Effetti della finestra) |  |
| 21 | Doppione | Mosaico e pixel | Unisci in un posto solo (Effetti, Generatori, Effetti speciali, Filtri immagine, Effetti della finestra, Ispettore) |  |
| 22 | Doppione | Onde e liquido | Unisci in un posto solo (Effetti, Look foto, Stili di testo, Effetti speciali, Pennelli, Laboratorio, Filtri immagine, Effetti della finestra) |  |
| 23 | Doppione | Neon | Unisci in un posto solo (Effetti, Stili di testo, Modelli, Pennelli, Filtri immagine, Effetti della finestra) |  |
| 24 | Doppione | Olografico | Unisci in un posto solo (Stili di testo, Filtri immagine) |  |
| 25 | Doppione | Cromo e metallo | Unisci in un posto solo (Effetti, Look foto, Stili di testo, Effetti speciali, Pennelli, Laboratorio, Filtri immagine, Effetti della finestra) |  |
| 26 | Doppione | Rilievo e bisello | Unisci in un posto solo (Effetti, Laboratorio) |  |
| 27 | Doppione | Prisma e aberrazione | Unisci in un posto solo (Effetti, Filtri immagine, Effetti della finestra) |  |
| 28 | Doppione | Rotazione | Unisci in un posto solo (Menù, Effetti, Ispettore) |  |
| 29 | Da guardare | Menù › Modifica › Copia | Guarda e ripara se serve |  |
| 30 | Da guardare | Menù › Oggetto › Sopra e sotto › Porta davanti a tutto | Guarda e ripara se serve |  |
| 31 | Da guardare | Menù › Oggetto › Sopra e sotto › Porta avanti di uno | Guarda e ripara se serve |  |
| 32 | Da guardare | Menù › Vista › Adatta allo schermo | Guarda e ripara se serve |  |
| 33 | Da guardare | Menù › Vista › Schermo intero | Guarda e ripara se serve |  |
| 34 | Da guardare | Menù › Finestra › Modifica | Guarda e ripara se serve |  |
| 35 | Da guardare | Ispettore › Rettangolo › Colore › transparent › Nessun colore | Guarda e ripara se serve |  |
| 36 | Da guardare | Ispettore › Rettangolo › Forma › FILL › Nessun colore | Guarda e ripara se serve |  |
| 37 | Da guardare | Ispettore › Rettangolo › Forma › Unione | Guarda e ripara se serve |  |
| 38 | Da guardare | Ispettore › Rettangolo › Forma › Sottrai | Guarda e ripara se serve |  |
| 39 | Da guardare | Ispettore › Rettangolo › Forma › Interseca | Guarda e ripara se serve |  |
| 40 | Da guardare | Ispettore › Rettangolo › Forma › Testo su Tracciato | Guarda e ripara se serve |  |
| 41 | Da guardare | Ispettore › Rettangolo › Effetti › Dove metterli › Solo questo elemento | Guarda e ripara se serve |  |
| 42 | Da guardare | Ispettore › Rettangolo › Effetti › Effetti1 | Guarda e ripara se serve |  |
| 43 | Da guardare | Ispettore › Rettangolo › Effetti › Rimuovi | Guarda e ripara se serve |  |
| 44 | Da guardare | Ispettore › Rettangolo › Effetti › AGGIUNGI EFFETTO › Pixel sorting | Guarda e ripara se serve |  |
| 45 | Da guardare | Ispettore › Cerchio › Colore › transparent › Nessun colore | Guarda e ripara se serve |  |
| 46 | Da guardare | Ispettore › Cerchio › Forma › FILL › Nessun colore | Guarda e ripara se serve |  |
| 47 | Da guardare | Ispettore › Cerchio › Forma › Unione | Guarda e ripara se serve |  |
| 48 | Da guardare | Ispettore › Cerchio › Forma › Sottrai | Guarda e ripara se serve |  |
| 49 | Da guardare | Ispettore › Cerchio › Forma › Interseca | Guarda e ripara se serve |  |
| 50 | Da guardare | Ispettore › Cerchio › Forma › Testo su Tracciato | Guarda e ripara se serve |  |
| 51 | Da guardare | Ispettore › Cerchio › Effetti › Dove metterli › Solo questo elemento | Guarda e ripara se serve |  |
| 52 | Da guardare | Ispettore › Cerchio › Effetti › Effetti1 | Guarda e ripara se serve |  |
| 53 | Da guardare | Ispettore › Cerchio › Effetti › Rimuovi | Guarda e ripara se serve |  |
| 54 | Da guardare | Ispettore › Cerchio › Effetti › AGGIUNGI EFFETTO › Pixel sorting | Guarda e ripara se serve |  |
| 55 | Da guardare | Ispettore › Stella › Colore › transparent › Nessun colore | Guarda e ripara se serve |  |
| 56 | Da guardare | Ispettore › Stella › Forma › FILL › Nessun colore | Guarda e ripara se serve |  |
| 57 | Da guardare | Ispettore › Stella › Forma › Unione | Guarda e ripara se serve |  |
| 58 | Da guardare | Ispettore › Stella › Forma › Sottrai | Guarda e ripara se serve |  |
| 59 | Da guardare | Ispettore › Stella › Forma › Interseca | Guarda e ripara se serve |  |
| 60 | Da guardare | Ispettore › Stella › Forma › Testo su Tracciato | Guarda e ripara se serve |  |
| 61 | Da guardare | Ispettore › Stella › Effetti › Dove metterli › Solo questo elemento | Guarda e ripara se serve |  |
| 62 | Da guardare | Ispettore › Stella › Effetti › Effetti1 | Guarda e ripara se serve |  |
| 63 | Da guardare | Ispettore › Stella › Effetti › Rimuovi | Guarda e ripara se serve |  |
| 64 | Da guardare | Ispettore › Linea › Colore › transparent › Nessun colore | Guarda e ripara se serve |  |
| 65 | Da guardare | Ispettore › Linea › Linea › transparent › Nessun colore | Guarda e ripara se serve |  |
| 66 | Da guardare | Ispettore › Linea › Effetti › Dove metterli › Solo questo elemento | Guarda e ripara se serve |  |
| 67 | Da guardare | Ispettore › Linea › Effetti › Effetti1 | Guarda e ripara se serve |  |
| 68 | Da guardare | Ispettore › Linea › Effetti › Nascondi | Guarda e ripara se serve |  |
| 69 | Da guardare | Ispettore › Linea › Effetti › Rimuovi | Guarda e ripara se serve |  |
| 70 | Da guardare | Ispettore › Testo › Testo › (senza nome) | Guarda e ripara se serve |  |
| 71 | Da guardare | Ispettore › Testo › Testo › A › Nessun colore | Guarda e ripara se serve |  |
| 72 | Da guardare | Ispettore › Testo › Testo › A › (senza nome) | Guarda e ripara se serve |  |
| 73 | Da guardare | Ispettore › Testo › Testo › ¶ | Guarda e ripara se serve |  |
| 74 | Da guardare | Ispettore › Testo › Testo › Aggiungi link | Guarda e ripara se serve |  |
| 75 | Da guardare | Ispettore › Testo › Testo › EFFETTI | Guarda e ripara se serve |  |
| 76 | Da guardare | Ispettore › Testo › Testo › Togli dai preferiti | Guarda e ripara se serve |  |
| 77 | Da guardare | Ispettore › Testo › Effetti › Dove metterli › Solo questo elemento | Guarda e ripara se serve |  |
| 78 | Da guardare | Ispettore › Testo › Effetti › Stili | Guarda e ripara se serve |  |
| 79 | Da guardare | Ispettore › Testo › Effetti › AGGIUNGI EFFETTO › ASCII | Guarda e ripara se serve |  |
| 80 | Da guardare | Ispettore › Testo › Effetti › Effetti1 | Guarda e ripara se serve |  |
| 81 | Da guardare | Ispettore › Testo › Effetti › Rimuovi | Guarda e ripara se serve |  |
| 82 | Da guardare | Ispettore › Testo › Effetti › AGGIUNGI EFFETTO › Pixel sorting | Guarda e ripara se serve |  |
| 83 | Da guardare | Ispettore › Immagine › Immagine › RIMUOVI BG | Guarda e ripara se serve |  |
| 84 | Da guardare | Ispettore › Immagine › Immagine › VETTORIALIZZA | Guarda e ripara se serve |  |
| 85 | Da guardare | Ispettore › Immagine › Foto › Dove metterli › Solo questo elemento | Guarda e ripara se serve |  |
| 86 | Da guardare | Ispettore › Pennello › Colore › transparent › Nessun colore | Guarda e ripara se serve |  |
| 87 | Da guardare | Ispettore › Pennello › Forma › FILL › Nessun colore | Guarda e ripara se serve |  |
| 88 | Da guardare | Ispettore › Pennello › Forma › Unione | Guarda e ripara se serve |  |
| 89 | Da guardare | Ispettore › Pennello › Forma › Sottrai | Guarda e ripara se serve |  |
| 90 | Da guardare | Ispettore › Pennello › Forma › Interseca | Guarda e ripara se serve |  |
| 91 | Da guardare | Ispettore › Pennello › Forma › Testo su Tracciato | Guarda e ripara se serve |  |
| 92 | Da guardare | Ispettore › Pennello › Effetti › Dove metterli › Solo questo elemento | Guarda e ripara se serve |  |
| 93 | Da guardare | Ispettore › Pennello › Effetti › Effetti1 | Guarda e ripara se serve |  |
| 94 | Da guardare | Ispettore › Pennello › Effetti › Rimuovi | Guarda e ripara se serve |  |
| 95 | Da guardare | Ispettore › Penna › Colore › transparent › Nessun colore | Guarda e ripara se serve |  |
| 96 | Da guardare | Ispettore › Penna › Forma › FILL › Nessun colore | Guarda e ripara se serve |  |
| 97 | Da guardare | Ispettore › Penna › Forma › BORDO › Nessun colore | Guarda e ripara se serve |  |
| 98 | Da guardare | Ispettore › Penna › Forma › Unione | Guarda e ripara se serve |  |
| 99 | Da guardare | Ispettore › Penna › Forma › Sottrai | Guarda e ripara se serve |  |
| 100 | Da guardare | Ispettore › Penna › Forma › Interseca | Guarda e ripara se serve |  |
| 101 | Da guardare | Ispettore › Penna › Forma › Testo su Tracciato | Guarda e ripara se serve |  |
| 102 | Da guardare | Ispettore › Penna › Effetti › Dove metterli › Solo questo elemento | Guarda e ripara se serve |  |
| 103 | Da guardare | Ispettore › Penna › Effetti › Effetti1 | Guarda e ripara se serve |  |
| 104 | Da guardare | Ispettore › Penna › Effetti › Rimuovi | Guarda e ripara se serve |  |
| 105 | Errore | Pennelli › Callig. | Ripara |  |
| 106 | Da guardare | Effetti › Ombre e bordi › Bagliore › regolazioni › Due colori | Guarda e ripara se serve |  |
| 107 | Da guardare | Effetti › Ombre e bordi › Bagliore interno › regolazioni › Origine | Guarda e ripara se serve |  |
| 108 | Da guardare | Effetti › Ombre e bordi › Rilievo › regolazioni › Tecnica | Guarda e ripara se serve |  |
| 109 | Da guardare | Effetti › Ombre e bordi › Colore › varianti › Pieno | Guarda e ripara se serve |  |
| 110 | Da guardare | Effetti › Ombre e bordi › Colore › varianti › Tinta | Guarda e ripara se serve |  |
| 111 | Da guardare | Effetti › Ombre e bordi › Colore › varianti › Velo | Guarda e ripara se serve |  |
| 112 | Da guardare | Effetti › Ombre e bordi › Colore › regolazioni › Fusione | Guarda e ripara se serve |  |
| 113 | Da guardare | Effetti › Ombre e bordi › Colore › regolazioni › Opacità | Guarda e ripara se serve |  |
| 114 | Da guardare | Effetti › Ombre e bordi › Colore › Rimuovi | Guarda e ripara se serve |  |
| 115 | Da guardare | Effetti › Ombre e bordi › Sfumatura › regolazioni › Tipo | Guarda e ripara se serve |  |
| 116 | Da guardare | Effetti › Ombre e bordi › Sfumatura › regolazioni › Fusione | Guarda e ripara se serve |  |
| 117 | Da guardare | Effetti › Luce › Colatura | Guarda e ripara se serve |  |
| 118 | Da guardare | Effetti › Vecchi schermi › Pixel sorting › regolazioni › Ordine inverso | Guarda e ripara se serve |  |
| 119 | Da guardare | Effetti › Effetti per testo › Estrusione 3D › regolazioni › Bordo scuro | Guarda e ripara se serve |  |
| 120 | Da guardare | Effetti › Stampa › Risograph › regolazioni › Trama | Guarda e ripara se serve |  |
| 121 | Da guardare | Effetti › Stampa › Dithering › regolazioni › Trama | Guarda e ripara se serve |  |
| 122 | Da guardare | Effetti › Stampa › Dithering › regolazioni › Quattro toni | Guarda e ripara se serve |  |
| 123 | Da guardare | Effetti › Colore › Mappa sfumatura › regolazioni › Tre colori | Guarda e ripara se serve |  |
| 124 | Da guardare | Regolazioni foto › Bilanciamento › Dove metterli › Solo questo elemento | Guarda e ripara se serve |  |
| 125 | Da guardare | Regolazioni foto › Mixer colore › Dove metterli › Solo questo elemento | Guarda e ripara se serve |  |
| 126 | Da guardare | Generatori › Trasforma un disegno (altri) › Deformazione | Guarda e ripara se serve |  |
| 127 | Da guardare | Generatori › Trasforma un disegno (altri) › Disposizione | Guarda e ripara se serve |  |
| 128 | Da guardare | Laboratorio › SIM. › (sottoscheda) | Guarda e ripara se serve |  |
| 129 | Da guardare | Laboratorio › GENESIS › 3D GENESIS ACTIVE › (senza nome) | Guarda e ripara se serve |  |
| 130 | Da guardare | Libreria › Generatori › Rosone ad anelli Anelli di petali, perline, intrec | Guarda e ripara se serve |  |
| 131 | Da guardare | Libreria › Generatori › Palmetta composta Un ventaglio di petali su una ba | Guarda e ripara se serve |  |
| 132 | Da guardare | Libreria › Generatori › Girale (fregio di volute) Uno stelo che ondeggia e | Guarda e ripara se serve |  |
| 133 | Da guardare | Libreria › Generatori › Candelabra Uno stelo che sale con rami a ricciolo, | Guarda e ripara se serve |  |
| 134 | Da guardare | Libreria › Caratteri › Supreme Supreme · 4 pesi · Fontshare | Guarda e ripara se serve |  |
| 135 | Da guardare | Libreria › Texture › CINEMATIC GRAIN | Guarda e ripara se serve |  |
| 136 | Da guardare | Libreria › Texture › ANALOG FIBER | Guarda e ripara se serve |  |
| 137 | Da guardare | Libreria › Texture › CRUSHED PAPER | Guarda e ripara se serve |  |
| 138 | Da guardare | Libreria › Pack › (nessun riquadro) | Guarda e ripara se serve |  |
| 139 | Annulla | Strumenti › Gomma | Ripara Annulla |  |
| 140 | Annulla | Ispettore › Rettangolo › Forma › (senza nome) | Ripara Annulla |  |
| 141 | Annulla | Ispettore › Rettangolo › Forma › OPACITÀ › (senza nome) | Ripara Annulla |  |
| 142 | Annulla | Ispettore › Cerchio › Forma › (senza nome) | Ripara Annulla |  |
| 143 | Annulla | Ispettore › Cerchio › Forma › OPACITÀ › (senza nome) | Ripara Annulla |  |
| 144 | Annulla | Ispettore › Stella › Posizione e misura › Larghezza › Larghezza | Ripara Annulla |  |
| 145 | Annulla | Ispettore › Stella › Posizione e misura › Altezza › Altezza | Ripara Annulla |  |
| 146 | Annulla | Ispettore › Stella › Forma › (senza nome) | Ripara Annulla |  |
| 147 | Annulla | Ispettore › Stella › Forma › OPACITÀ › (senza nome) | Ripara Annulla |  |
| 148 | Annulla | Barra sulla selezione › Stella › Selezione diretta | Ripara Annulla |  |
| 149 | Annulla | Ispettore › Linea › Posizione e misura › Larghezza › Larghezza | Ripara Annulla |  |
| 150 | Annulla | Ispettore › Linea › Posizione e misura › Altezza › Altezza | Ripara Annulla |  |
| 151 | Annulla | Ispettore › Linea › Colore › #1a1a1a › Nessun colore | Ripara Annulla |  |
| 152 | Annulla | Barra sulla selezione › Linea › Allinea a sinistra | Ripara Annulla |  |
| 153 | Annulla | Ispettore › Testo › Posizione e misura › Larghezza › Larghezza | Ripara Annulla |  |
| 154 | Annulla | Ispettore › Testo › Posizione e misura › Altezza › Altezza | Ripara Annulla |  |
| 155 | Annulla | Ispettore › Testo › Colore › #1a1a1a › Nessun colore | Ripara Annulla |  |
| 156 | Annulla | Ispettore › Testo › Colore › #1a1a1a › (senza nome) | Ripara Annulla |  |
| 157 | Annulla | Ispettore › Testo › Colore › #1a1a1a › (senza nome) | Ripara Annulla |  |
| 158 | Annulla | Ispettore › Testo › Colore › Opacità › Opacità 100% ↺ | Ripara Annulla |  |
| 159 | Annulla | Ispettore › Testo › Colore › #ffffff › Nessun colore | Ripara Annulla |  |
| 160 | Annulla | Ispettore › Testo › Colore › #ffffff › (senza nome) | Ripara Annulla |  |
| 161 | Annulla | Ispettore › Testo › Colore › #ffffff › (senza nome) | Ripara Annulla |  |
| 162 | Annulla | Ispettore › Testo › Colore › Spessore › Spessore 1 | Ripara Annulla |  |
| 163 | Annulla | Ispettore › Testo › Colore › Opacità › Opacità 15% ↺ | Ripara Annulla |  |
| 164 | Annulla | Ispettore › Testo › Colore › Spessore › Spessore 43 | Ripara Annulla |  |
| 165 | Annulla | Ispettore › Testo › Colore › Opacità › Opacità 85% ↺ | Ripara Annulla |  |
| 166 | Annulla | Ispettore › Testo › Colore › Spessore › Spessore 8 | Ripara Annulla |  |
| 167 | Annulla | Ispettore › Testo › Testo › Peso del carattere | Ripara Annulla |  |
| 168 | Annulla | Ispettore › Testo › Testo › A › (senza nome) | Ripara Annulla |  |
| 169 | Annulla | Ispettore › Testo › Testo › ILA › (senza nome) | Ripara Annulla |  |
| 170 | Annulla | Ispettore › Testo › Testo › CURVA › (senza nome) | Ripara Annulla |  |
| 171 | Annulla | Ispettore › Immagine › Immagine › ANIMAZIONE | Ripara Annulla |  |
| 172 | Annulla | Ispettore › Pennello › Posizione e misura › Larghezza › Larghezza | Ripara Annulla |  |
| 173 | Annulla | Ispettore › Pennello › Posizione e misura › Altezza › Altezza | Ripara Annulla |  |
| 174 | Annulla | Ispettore › Pennello › Forma › OPACITÀ › (senza nome) | Ripara Annulla |  |
| 175 | Annulla | Barra sulla selezione › Pennello › Selezione diretta | Ripara Annulla |  |
| 176 | Annulla | Ispettore › Penna › Posizione e misura › Larghezza › Larghezza | Ripara Annulla |  |
| 177 | Annulla | Ispettore › Penna › Posizione e misura › Altezza › Altezza | Ripara Annulla |  |
| 178 | Annulla | Ispettore › Penna › Forma › OPACITÀ › (senza nome) | Ripara Annulla |  |
| 179 | Non raggiungibile | AdvancedCRTFilter | Collega nel catalogo unico degli effetti |  |
| 180 | Non raggiungibile | DuotoneFilter | Collega nel catalogo unico degli effetti |  |
| 181 | Non raggiungibile | PosterizeFilter | Collega nel catalogo unico degli effetti |  |
| 182 | Non raggiungibile | VignetteFilter | Collega nel catalogo unico degli effetti |  |
| 183 | Non raggiungibile | GrainFilter | Collega nel catalogo unico degli effetti |  |
| 184 | Non raggiungibile | FiberFilter | Collega nel catalogo unico degli effetti |  |
| 185 | Non raggiungibile | ASCIIFilter | Collega nel catalogo unico degli effetti |  |
| 186 | Non raggiungibile | DitheringFilter | Collega nel catalogo unico degli effetti |  |
| 187 | Non raggiungibile | Effetti della finestra (22 voci) | Porta nel catalogo unico degli effetti, con nomi italiani |  |
| 188 | Nome | Effetti › Neon | Rinomina in italiano semplice |  |
| 189 | Nome | Effetti › ASCII | Rinomina in italiano semplice |  |
| 190 | Nome | Effetti › Glitch | Rinomina in italiano semplice |  |
| 191 | Nome | Stili di testo › Neon che cola | Rinomina in italiano semplice |  |
| 192 | Nome | Stili di testo › Insegna neon | Rinomina in italiano semplice |  |
| 193 | Nome | Stili di testo › Glitch | Rinomina in italiano semplice |  |
| 194 | Nome | Generatori › Pattern | Rinomina in italiano semplice |  |
| 195 | Nome | Generatori › Pattern infinito | Rinomina in italiano semplice |  |
| 196 | Nome | Generatori › Pattern in cornice | Rinomina in italiano semplice |  |
| 197 | Nome | Generatori › Pattern a due colori | Rinomina in italiano semplice |  |
| 198 | Nome | Generatori › Gira tutto il pattern | Rinomina in italiano semplice |  |
| 199 | Nome | Modelli › Notte neon | Rinomina in italiano semplice |  |
| 200 | Nome | Modelli › Pattern infinito | Rinomina in italiano semplice |  |
| 201 | Nome | Pennelli › Matita | Rinomina in italiano semplice |  |
| 202 | Nome | Pennelli › Spray | Rinomina in italiano semplice |  |
| 203 | Nome | Pennelli › Crayon | Rinomina in italiano semplice |  |
| 204 | Nome | Pennelli › Ink | Rinomina in italiano semplice |  |
| 205 | Nome | Pennelli › Evind. | Rinomina in italiano semplice |  |
| 206 | Nome | Pennelli › Gen Art | Rinomina in italiano semplice |  |
| 207 | Nome | Pennelli › Liquid | Rinomina in italiano semplice |  |
| 208 | Nome | Pennelli › Glow | Rinomina in italiano semplice |  |
| 209 | Nome | Pennelli › Neon | Rinomina in italiano semplice |  |
| 210 | Nome | Pennelli › Carbon. | Rinomina in italiano semplice |  |
| 211 | Nome | Pennelli › Acq. | Rinomina in italiano semplice |  |
| 212 | Nome | Pennelli › Punti | Rinomina in italiano semplice |  |
| 213 | Nome | Pennelli › Tratti | Rinomina in italiano semplice |  |
| 214 | Nome | Pennelli › Chrome | Rinomina in italiano semplice |  |
| 215 | Nome | Pennelli › DarkInk | Rinomina in italiano semplice |  |
| 216 | Nome | Pennelli › Toxic | Rinomina in italiano semplice |  |
| 217 | Nome | Pennelli › Glitch | Rinomina in italiano semplice |  |
| 218 | Nome | Pennelli › Callig. | Rinomina in italiano semplice |  |
| 219 | Nome | Ritocco › clone | Rinomina in italiano semplice |  |
| 220 | Nome | Ritocco › heal | Rinomina in italiano semplice |  |
| 221 | Nome | Ritocco › dodge | Rinomina in italiano semplice |  |
| 222 | Nome | Ritocco › burn | Rinomina in italiano semplice |  |
| 223 | Nome | Ritocco › smudge | Rinomina in italiano semplice |  |
| 224 | Nome | Ritocco › blur | Rinomina in italiano semplice |  |
| 225 | Nome | Ritocco › sharpen | Rinomina in italiano semplice |  |
| 226 | Nome | Ritocco › mask-hide | Rinomina in italiano semplice |  |
| 227 | Nome | Ritocco › mask-show | Rinomina in italiano semplice |  |
| 228 | Nome | Ritocco › wand | Rinomina in italiano semplice |  |
| 229 | Nome | Laboratorio › patternEnabled | Rinomina in italiano semplice |  |
| 230 | Nome | Laboratorio › crtEnabled | Rinomina in italiano semplice |  |
| 231 | Nome | Laboratorio › ditherEnabled | Rinomina in italiano semplice |  |
| 232 | Nome | Laboratorio › bloomEnabled | Rinomina in italiano semplice |  |
| 233 | Nome | Laboratorio › liquidEnabled | Rinomina in italiano semplice |  |
| 234 | Nome | Laboratorio › vhsEnabled | Rinomina in italiano semplice |  |
| 235 | Nome | Laboratorio › glitchEnabled | Rinomina in italiano semplice |  |
| 236 | Nome | Laboratorio › springEnabled | Rinomina in italiano semplice |  |
| 237 | Nome | Laboratorio › motionBlurEnabled | Rinomina in italiano semplice |  |
| 238 | Nome | Laboratorio › cinemaDitherEnabled | Rinomina in italiano semplice |  |
| 239 | Nome | Laboratorio › trailEnabled | Rinomina in italiano semplice |  |
| 240 | Nome | Laboratorio › colorGradeEnabled | Rinomina in italiano semplice |  |
| 241 | Nome | Laboratorio › halftoneEnabled | Rinomina in italiano semplice |  |
| 242 | Nome | Laboratorio › dotMatrixEnabled | Rinomina in italiano semplice |  |
| 243 | Nome | Laboratorio › chladniEnabled | Rinomina in italiano semplice |  |
| 244 | Nome | Laboratorio › thresholdEnabled | Rinomina in italiano semplice |  |
| 245 | Nome | Laboratorio › noiseEnabled | Rinomina in italiano semplice |  |
| 246 | Nome | Laboratorio › fogEnabled | Rinomina in italiano semplice |  |
| 247 | Nome | Laboratorio › threeDEnabled | Rinomina in italiano semplice |  |
| 248 | Nome | Laboratorio › threeDGridEnabled | Rinomina in italiano semplice |  |
| 249 | Nome | Laboratorio › threeDScanlineEnabled | Rinomina in italiano semplice |  |
| 250 | Nome | Filtri immagine › Glitch | Rinomina in italiano semplice |  |
| 251 | Nome | Filtri immagine › WavyFilter | Rinomina in italiano semplice |  |
| 252 | Nome | Filtri immagine › LiquidMotionFilter | Rinomina in italiano semplice |  |
| 253 | Nome | Filtri immagine › VHSFilter | Rinomina in italiano semplice |  |
| 254 | Nome | Filtri immagine › MatrixFilter | Rinomina in italiano semplice |  |
| 255 | Nome | Filtri immagine › LiquidMetalFilter | Rinomina in italiano semplice |  |
| 256 | Nome | Filtri immagine › AdvancedCRTFilter | Rinomina in italiano semplice |  |
| 257 | Nome | Filtri immagine › ThermalFilter | Rinomina in italiano semplice |  |
| 258 | Nome | Filtri immagine › PrismFilter | Rinomina in italiano semplice |  |
| 259 | Nome | Filtri immagine › NeonGlowFilter | Rinomina in italiano semplice |  |
| 260 | Nome | Filtri immagine › HolographicFilter | Rinomina in italiano semplice |  |
| 261 | Nome | Filtri immagine › BloomFilter | Rinomina in italiano semplice |  |
| 262 | Nome | Filtri immagine › PixelateFilter | Rinomina in italiano semplice |  |
| 263 | Nome | Filtri immagine › Risograph | Rinomina in italiano semplice |  |
| 264 | Nome | Filtri immagine › EliteClay | Rinomina in italiano semplice |  |
| 265 | Nome | Filtri immagine › OilPaintFilter | Rinomina in italiano semplice |  |
| 266 | Nome | Filtri immagine › OutlineFilter | Rinomina in italiano semplice |  |
| 267 | Nome | Filtri immagine › DuotoneFilter | Rinomina in italiano semplice |  |
| 268 | Nome | Filtri immagine › PosterizeFilter | Rinomina in italiano semplice |  |
| 269 | Nome | Filtri immagine › VignetteFilter | Rinomina in italiano semplice |  |
| 270 | Nome | Filtri immagine › VolumetricDepthFilter | Rinomina in italiano semplice |  |
| 271 | Nome | Filtri immagine › GrainFilter | Rinomina in italiano semplice |  |
| 272 | Nome | Filtri immagine › FiberFilter | Rinomina in italiano semplice |  |
| 273 | Nome | Filtri immagine › EliteHalftone | Rinomina in italiano semplice |  |
| 274 | Nome | Filtri immagine › ASCIIFilter | Rinomina in italiano semplice |  |
| 275 | Nome | Filtri immagine › DitheringFilter | Rinomina in italiano semplice |  |
| 276 | Nome | Laboratorio › bloom | Rinomina in italiano semplice |  |
| 277 | Nome | Laboratorio › chladni | Rinomina in italiano semplice |  |
| 278 | Nome | Laboratorio › color-grade | Rinomina in italiano semplice |  |
| 279 | Nome | Laboratorio › crt | Rinomina in italiano semplice |  |
| 280 | Nome | Laboratorio › dither | Rinomina in italiano semplice |  |
| 281 | Nome | Laboratorio › dot-matrix | Rinomina in italiano semplice |  |
| 282 | Nome | Laboratorio › fog | Rinomina in italiano semplice |  |
| 283 | Nome | Laboratorio › glitch | Rinomina in italiano semplice |  |
| 284 | Nome | Laboratorio › halftone | Rinomina in italiano semplice |  |
| 285 | Nome | Laboratorio › liquid | Rinomina in italiano semplice |  |
| 286 | Nome | Laboratorio › motion | Rinomina in italiano semplice |  |
| 287 | Nome | Laboratorio › noise | Rinomina in italiano semplice |  |
| 288 | Nome | Laboratorio › pattern | Rinomina in italiano semplice |  |
| 289 | Nome | Laboratorio › threshold | Rinomina in italiano semplice |  |
| 290 | Nome | Laboratorio › vhs | Rinomina in italiano semplice |  |
| 291 | Nome | Effetti della finestra › Liquid | Rinomina in italiano semplice |  |
| 292 | Nome | Effetti della finestra › Glitch | Rinomina in italiano semplice |  |
| 293 | Nome | Effetti della finestra › Matrix | Rinomina in italiano semplice |  |
| 294 | Nome | Effetti della finestra › Neon | Rinomina in italiano semplice |  |
| 295 | Nome | Effetti della finestra › Chrome | Rinomina in italiano semplice |  |
| 296 | Nome | Effetti della finestra › Prism | Rinomina in italiano semplice |  |
| 297 | Nome | Effetti della finestra › ASCII | Rinomina in italiano semplice |  |
| 298 | Nome | Laboratorio: 108 regolazioni con etichette in inglese | Rinomina tutte |  |
