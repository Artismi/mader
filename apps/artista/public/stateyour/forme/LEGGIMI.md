# stateyour/forme (copia di sola lettura)

Copia di `src/forme/` di stateyour (il motore degli indirizzi delle forme e il «moscerino»): repository
`Artismi/stateyour`, ramo `claude/focused-einstein-mjdi0e`, commit `ba0ca90`. Con `dati/indirizzi.json`: l'indirizzo
3D (pezzi, testo Sculta-Pipe, bit, IoU) delle 90 cose disegnate.

- Sta accanto a `../camera/` (da cui usa solo `camera/eventi.js`, identico a quello di stateyour) e si carica nel browser
  così com'è (moduli ES), senza bundler. La usa `src/lib/studio-agent/mind/immagine.ts` (l'immagine mentale).
- **Non si modifica qui:** le correzioni si fanno in stateyour e poi si ricopia (le regole in `PASSAGGIO-MOSCERINO.md` di
  stateyour).
- Disegni: «Quick, Draw! Dataset — Google, CC BY 4.0». Lessico degli odori: MultiWordNet (CC BY 3.0) e Princeton WordNet.
- La sintassi degli indirizzi è un sottoinsieme di Sculta-Pipe (wrong-nebula/forma, GPL-3.0): qui c'è solo il nostro
  valutatore (`alfabeto.js`), nessun codice di Sculta.
