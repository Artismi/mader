'use client'
/**
 * Creative OS Studio: il cervello di Creative OS (memorie, vault, abilità) qui non c'è.
 * Al suo posto, dietro lo stesso pulsante («Guida»), la guida dello Studio. Gli strumenti e i comandi si leggono dal
 * dizionario dell'editor (components/studio/nomi.ts), così la guida usa gli stessi nomi dell'interfaccia.
 */
import { STRUMENTI, GRUPPI_STRUMENTI, COMANDI } from '../studio/nomi'

const INIZIO: [string, string][] = [
  ['Scegli uno strumento', 'A sinistra ci sono gli strumenti: Testo, Rettangolo, Pennello… Clicca uno strumento, poi clicca o trascina sul foglio bianco.'],
  ['Seleziona e cambia', 'Con «Seleziona» clicca su un oggetto. A destra, in «Modifica», ne cambi colore, misura ed effetti.'],
  ['Oppure parti da qualcosa di pronto', 'A destra, in «Libreria», trovi modelli già impaginati e generatori che creano immagini da soli.'],
  ['Salva e porta via', 'Ctrl+S salva nel computer. «Esporta» in alto scarica il lavoro come immagine, PDF o video.'],
]

const DOVE: [string, string, string][] = [
  ['Modelli pronti', 'Libreria → Modelli', 'Scrivi il tuo testo, scegli uno stile e premi «Crea»: lo Studio impagina tavole nuove ogni volta. «Serie coerente» fa un carosello numerato, «Sorprendimi» inventa un modello.'],
  ['Generatori', 'Libreria → Generatori', 'Un generatore per scheda, con l’anteprima. In cima gli ornamenti infiniti: ogni seme ne compone uno nuovo (rosoni, palmette, girali, candelabre, stelle, medaglioni, arabeschi), con il dettaglio da 1 a 5 e altre sei versioni da sfogliare sotto l’anteprima. Poi le piastrelle ricostruite (palmetta, acanto, candelabro, girale, spirali greche, stelle bizantine…): si dispongono a griglia, a mattoni, a nido d’ape, in fascia o in cornice, si girano, si colorano per parti o a scacchi e si combinano fra loro. Poi muffa e albero; gli altri sono sotto «Altri generatori». Aprine uno e scegli «Solo l’elemento» (senza fondo, da mettere dentro una tavola) o «Con il fondo». Il seme si scrive a mano: lo stesso seme rifà sempre lo stesso disegno. Sotto ci sono tutte le regolazioni di ogni passo, ognuna con il suo seme; ↺ rimette il valore di prima. Poi «Metti sulla tavola». Per mettere più generatori uno sopra l’altro c’è «Combina più generatori».'],
  ['Tavole di Copibolo', 'Libreria → Generatori, in cima', 'Copibolo è l’artista che ha imparato a usare questi generatori in migliaia di tavole. Scrivi un titolo e premi «Fai la tavola»: sceglie lui da dove partire, gli strumenti e i caratteri, e impagina il testo, che poi modifichi come vuoi.'],
  ['Effetti speciali', 'Libreria → Effetti speciali', 'Sigilli, scritte gotiche, cromo, inchiostri, distorsioni e decori, in alta risoluzione.'],
  ['Menù e ricerca', 'In alto: File · Modifica · Oggetto · … · Aiuto', 'Ogni comando dello Studio è in un menù. In fondo a ogni menù leggi a cosa serve la voce sotto il mouse. Non trovi qualcosa? Premi Ctrl+K e scrivi cosa vuoi fare.'],
  ['Filtri ed effetti', 'Menù Effetti, oppure Modifica → Effetti', 'Filtri fotografici pronti, regolazioni di luce e colore, ombre, bagliori, retino, neon, 3D, glitch e molto altro. Ogni effetto ha esempi pronti da cliccare.'],
  ['Effetti su tutta la tavola', 'Effetti → Effetti su tutta la tavola', 'Gli stessi filtri ed effetti, ma su tutta la tavola insieme: stanno in un livello a parte, «Effetti della tavola». Quello che metti sopra il livello resta pulito; lo togli quando vuoi.'],
  ['Laboratorio', 'Seleziona un oggetto → Modifica → Laboratorio', 'Effetti sperimentali dal vivo (scheda grafica): bagliore, onde, vecchio televisore, liquido, rumore.'],
  ['Forme, icone, caratteri, texture', 'Libreria', 'Raccolte da mettere sul foglio con un clic.'],
  ['Tavole', 'In alto: Tavole · File → Aggiungi una tavola', 'Più fogli nello stesso progetto, ognuno della misura giusta (post, storia, A4…).'],
  ['Pubblicare', 'In alto: Pubblica', 'Prepara le tavole per social, newsletter e video, con i testi pronti da copiare.'],
  ['Animazione', 'In basso: Animazione', 'La linea del tempo per far muovere gli oggetti, con movimenti pronti.'],
  ['Progetti', 'Menù File · in alto: nome del progetto', 'Ctrl+S salva nel computer. «File → Salva il progetto come file…» lo porta su un altro computer (file .cosproj); «Apri un progetto da file…» lo riapre.'],
]

export function CervelloDashboard({ onClose }: { onClose: () => void }) {
  return (
    <div className="w-full h-full overflow-y-auto rounded-3xl bg-[#0d0d0d] border border-white/10 shadow-2xl">
      <div className="max-w-3xl mx-auto p-8 space-y-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[12px] font-semibold text-accent">Creative OS Studio · Guida</p>
            <h2 className="text-2xl font-semibold text-white mt-1">Come si usa lo Studio</h2>
            <p className="text-[14px] text-white/70 mt-2">Disegni, scrivi, metti foto e le trasformi con effetti e generatori. Funziona anche senza internet.
              Passa il mouse su qualsiasi pulsante: compare a cosa serve e come si usa.</p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button onClick={() => { onClose(); window.dispatchEvent(new Event('cos-studio:benvenuto')) }}
              className="px-4 py-2 rounded-xl bg-white/10 text-white/85 text-[13px] hover:bg-white/20">Rivedi il benvenuto</button>
            <button onClick={onClose} className="px-4 py-2 rounded-xl bg-accent text-black text-[13px] font-semibold hover:brightness-110">Chiudi</button>
          </div>
        </div>

        <section>
          <h3 className="text-[16px] font-semibold text-white mb-3">Da dove cominciare</h3>
          <ol className="grid sm:grid-cols-2 gap-3">
            {INIZIO.map(([t, d], i) => (
              <li key={t} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 flex gap-3">
                <span className="w-7 h-7 rounded-full bg-accent text-black text-[13px] font-bold flex items-center justify-center shrink-0">{i + 1}</span>
                <div><p className="text-[14px] font-semibold text-white">{t}</p><p className="text-[13px] text-white/70 mt-1 leading-relaxed">{d}</p></div>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h3 className="text-[16px] font-semibold text-white mb-3">Gli strumenti (a sinistra)</h3>
          <div className="space-y-4">
            {GRUPPI_STRUMENTI.map(g => (
              <div key={g.nome}>
                <p className="text-[12px] font-semibold text-white/60 mb-1.5">{g.nome}</p>
                <div className="grid sm:grid-cols-2 gap-2">
                  {g.strumenti.map(t => { const v = STRUMENTI[t]; return (
                    <div key={t} className="rounded-xl bg-white/[0.03] border border-white/[0.07] px-3 py-2.5">
                      <p className="text-[13px] font-semibold text-white flex items-center justify-between">{v.nome}
                        {v.tasto && <kbd className="text-[11px] font-mono text-white/70 bg-white/10 rounded px-1.5">{v.tasto}</kbd>}</p>
                      <p className="text-[12px] text-white/70 mt-0.5">{v.serve}</p>
                      {v.uso && <p className="text-[12px] text-violet-200 mt-0.5">{v.uso}</p>}
                    </div>
                  ) })}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h3 className="text-[16px] font-semibold text-white mb-3">Cosa trovi dove</h3>
          <div className="grid gap-2.5">
            {DOVE.map(([t, dove, d]) => (
              <div key={t} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-[14px] font-semibold text-white">{t} <span className="text-[12px] font-normal text-violet-200 ml-1">{dove}</span></p>
                <p className="text-[13px] text-white/70 mt-1 leading-relaxed">{d}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h3 className="text-[16px] font-semibold text-white mb-3">Tasti utili</h3>
          <div className="grid sm:grid-cols-2 gap-x-6 gap-y-1.5 text-[13px] text-white/80">
            {[COMANDI.annulla, COMANDI.ripeti, COMANDI.salva, COMANDI.nuovo, COMANDI.adatta, COMANDI.griglia,
              { nome: 'Duplica', tasto: 'Ctrl+D' }, { nome: 'Raggruppa', tasto: 'Ctrl+G' }, { nome: 'Elimina', tasto: 'Canc' },
              { nome: 'Sposta la vista', tasto: 'Spazio + trascina' }, { nome: 'Porta su / giù di un livello', tasto: '] / [' }].map(v => (
              <div key={v.nome} className="flex justify-between border-b border-white/[0.06] py-1">
                <span>{v.nome}</span><kbd className="font-mono text-[12px] text-white/70">{v.tasto}</kbd>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
