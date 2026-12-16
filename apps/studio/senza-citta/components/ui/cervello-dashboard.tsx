'use client'
/**
 * Creative OS Studio: il cervello di Creative OS (memorie, vault, abilità) qui non c'è.
 * Al suo posto, dietro lo stesso pulsante, la guida di quello che c'è nello Studio.
 */
const SEZIONI: [string, string][] = [
  ['Modelli', 'Libreria → modelli. Modelli procedurali: scrivi il tuo contenuto, scegli stile, impaginazione, formato e arte generativa; ogni «Crea» impagina tavole nuove. «Serie coerente» fa un carosello numerato. «Sorprendimi» inventa un modello.'],
  ['Bottega', 'Libreria → bottega. Più di cinquanta strumenti generativi (pattern, flussi, caleidoscopi, cristalli, cosmo, atomi, rocce, muffe, alberi, retini, dither, vetro, acqua, shader…) da concatenare passo dopo passo. Ogni passo si rilancia, si regola o si toglie; la catena si salva come ricetta e rigenera varianti infinite. «Il tuo gusto» guida le proposte.'],
  ['Genera', 'Libreria → genera. Le ricette del laboratorio: sigilli, gotico, cromo, inchiostri, distorsioni, decori, in alta risoluzione.'],
  ['Effetti e filtri', 'Seleziona un oggetto → Proprietà. Filtri fotografici, regolazioni, effetti WebGL (retino, duotono, glitch, cromo, neon, estrusione 3D…), stili di testo, ombre e sfumature.'],
  ['Lab', 'Nodi WebGPU: bloom, Chladni, CRT, dither, nebbia, glitch, retino, liquido, rumore, pattern, soglia, VHS.'],
  ['Vettori', 'Penna e Bézier, forme vive (poligoni, stelle), operazioni booleane, offset, fusioni, ripetizioni, testo su tracciato, vettorializzazione delle immagini.'],
  ['Tavole ed esportazione', 'Più tavole per progetto, allineamenti, misure, griglie editoriali; esporta PNG, JPG, SVG, PDF e video. «Launch Hub» prepara le tavole per i canali.'],
  ['Animazione e suono', 'Timeline di animazione per livello, modalità video, tracce audio con battiti.'],
  ['Progetti', 'Ctrl+S salva in questo dispositivo. Il pulsante «File» in basso a sinistra esporta e importa i progetti come file .cosproj.'],
]

export function CervelloDashboard({ onClose }: { onClose: () => void }) {
  return (
    <div className="w-full h-full overflow-y-auto rounded-3xl bg-[#0d0d0d] border border-white/10 shadow-2xl">
      <div className="max-w-2xl mx-auto p-8 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-accent">Creative OS Studio</p>
            <h2 className="text-2xl font-semibold text-white mt-1">Che cosa c&apos;è nello Studio</h2>
            <p className="text-sm text-white/50 mt-2">Tutti gli strumenti, gli effetti, i generatori e i modelli di Creative OS, senza account e senza rete.</p>
          </div>
          <button onClick={onClose} className="px-4 py-2 rounded-xl bg-white/10 text-white/80 text-xs hover:bg-white/20 shrink-0">Chiudi</button>
        </div>
        <div className="grid gap-3">
          {SEZIONI.map(([t, d]) => (
            <div key={t} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <p className="text-[11px] font-black uppercase tracking-widest text-white/70">{t}</p>
              <p className="text-[13px] text-white/55 mt-1 leading-relaxed">{d}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
