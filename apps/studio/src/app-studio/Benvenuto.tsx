'use client'
/**
 * Benvenuto al primo avvio: quattro schermate brevi su dove stanno le cose. Si vede una volta; dalla Guida si rivede
 * («Rivedi il benvenuto» manda l'evento 'cos-studio:benvenuto').
 */
import { useEffect, useState } from 'react'

const CHIAVE = 'cos-studio:benvenuto-visto'
const PAGINE: { titolo: string; testo: string; dove: string }[] = [
  { titolo: 'Benvenuto nello Studio', dove: 'Il foglio bianco al centro',
    testo: 'Qui disegni, scrivi, metti foto e le trasformi con filtri, effetti e generatori. Funziona anche senza internet, e i progetti restano nel tuo computer.' },
  { titolo: 'A sinistra: gli strumenti', dove: 'Seleziona · Forme · Disegna · Aggiungi',
    testo: 'Clicca uno strumento, poi clicca o trascina sul foglio. Se non sai cosa fa un pulsante, fermati con il mouse sopra: compare una spiegazione.' },
  { titolo: 'A destra: Modifica, Livelli, Libreria', dove: 'Il pannello a destra',
    testo: '«Modifica» cambia colori, misure ed effetti di quello che hai selezionato. «Livelli» mostra tutto quello che c’è sul foglio. In «Libreria» trovi modelli pronti e generatori che creano immagini da soli.' },
  { titolo: 'Non puoi rompere niente', dove: 'Annulla in basso · Salva in alto',
    testo: '«Annulla» (Ctrl+Z) torna sempre indietro. «Salva» (Ctrl+S) tiene il lavoro nel computer. Tutti i comandi sono nei menù in alto; se non trovi qualcosa premi Ctrl+K e scrivi cosa vuoi fare.' },
]

export function Benvenuto() {
  const [i, setI] = useState<number | null>(null)
  useEffect(() => {
    try { if (!localStorage.getItem(CHIAVE)) setI(0) } catch { /* senza memoria locale: niente benvenuto */ }
    const apri = () => setI(0)
    window.addEventListener('cos-studio:benvenuto', apri)
    return () => window.removeEventListener('cos-studio:benvenuto', apri)
  }, [])
  useEffect(() => {
    if (i === null) return
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') chiudi()
      if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); avanti() }
      if (e.key === 'ArrowLeft') setI(x => Math.max(0, (x ?? 0) - 1))
    }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  })
  if (i === null) return null
  function chiudi() { try { localStorage.setItem(CHIAVE, '1') } catch { /* */ } setI(null) }
  function avanti() { if (i === null) return; if (i >= PAGINE.length - 1) chiudi(); else setI(i + 1) }
  const p = PAGINE[i]
  return (
    <div className="fixed inset-0 z-[5000] bg-black/60 backdrop-blur-sm flex items-center justify-center p-6" role="dialog" aria-modal="true" aria-labelledby="benvenuto-titolo">
      <div className="w-full max-w-md rounded-3xl bg-[#161616] border border-white/12 shadow-2xl p-7">
        <p className="text-[12px] font-semibold text-accent">{p.dove}</p>
        <h2 id="benvenuto-titolo" className="text-[22px] font-semibold text-white mt-1">{p.titolo}</h2>
        <p className="text-[15px] leading-relaxed text-white/80 mt-3">{p.testo}</p>
        <div className="flex items-center gap-1.5 mt-6" aria-label={`Pagina ${i + 1} di ${PAGINE.length}`}>
          {PAGINE.map((_, k) => <span key={k} className={`h-1.5 rounded-full transition-all ${k === i ? 'w-6 bg-accent' : 'w-1.5 bg-white/25'}`} />)}
        </div>
        <div className="flex items-center justify-between mt-6">
          <button onClick={chiudi} className="text-[13px] text-white/60 hover:text-white px-2 py-2">Salta</button>
          <div className="flex gap-2">
            {i > 0 && <button onClick={() => setI(i - 1)} className="px-4 py-2.5 rounded-xl bg-white/10 text-white text-[14px] hover:bg-white/15">Indietro</button>}
            <button autoFocus onClick={avanti} className="px-5 py-2.5 rounded-xl bg-accent text-black text-[14px] font-semibold hover:brightness-110">
              {i === PAGINE.length - 1 ? 'Comincia' : 'Avanti'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
