'use client'

/**
 * Pannello «Generatori»: prima si vede che cosa si può fare, poi come.
 *  1. In cima Copibolo: scrivi un titolo e fa una tavola intera con quello che ha imparato (arte + testo modificabile).
 *  2. Le schede: un generatore per scheda (Muffa, Albero, Pattern, Caleidoscopio…), con l'anteprima, il nome e a cosa
 *     serve; poi i pattern già composti e le tavole migliori di Copibolo da cui partire.
 *  3. Un clic apre la scheda: anteprima grande, «Un'altra versione», colori, formato e «Metti sulla tavola».
 *  4. Chi vuole di più apre «Combina più generatori» (l'editor a passi della bottega).
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ChevronDown, ChevronRight, Download, Layers, Loader2, Plus, Shuffle, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ComposeBoard } from '@/lib/design/compose-spec'
import { arteDiCopibolo, miglioriDiCopibolo, sapere, type Genoma } from '@/lib/studio-agent/copibolo'
import { FORMATI, IMPOSTAZIONI_BASE, TONES, formato, immagine, variante, type Catena, type Impostazioni } from './motore'
import { GRUPPI_GENERATORI, type Generatore } from './generatori'
import { tavolaDiCopibolo } from './tavolaCopibolo'
import { BottegaPanel } from './BottegaPanel'

/** i colori delle anteprime: uno diverso per scheda (si vede subito che i colori si possono cambiare) */
const TONI_ANTEPRIMA = ['carta', 'osso', 'cobalto', 'notte', 'acido', 'rosanotte', 'carta', 'livido']
const CHECKER = 'repeating-conic-gradient(#2a2a2a 0% 25%, #1f1f1f 0% 50%) 50% / 14px 14px'
const VERSIONE_ANTEPRIME = 'v5'

/** una scheda: un generatore della bottega o una delle tavole migliori di Copibolo */
interface Scheda { id: string; nome: string; serve: string; parole?: boolean; gen?: Generatore; genoma?: Genoma; /** i colori con cui si apre (quelli dell'anteprima) */ tono?: string }

type Fatto = { url: string; catena?: Catena }

/** un'immagine quasi tutta di un colore (il generatore ha disegnato poco o niente) */
async function quasiVuota(url: string): Promise<boolean> {
  const img = new Image(); img.src = url
  try { await img.decode() } catch { return false }
  const c = document.createElement('canvas'); c.width = 32; c.height = 40
  const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(img, 0, 0, 32, 40)
  const d = g.getImageData(0, 0, 32, 40).data, ls: number[] = []
  for (let i = 0; i < d.length; i += 4) ls.push(d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114)
  const m = ls.reduce((a, b) => a + b, 0) / ls.length
  return Math.sqrt(ls.reduce((a, b) => a + (b - m) ** 2, 0) / ls.length) < 5
}

/** fa la scheda; se viene (quasi) vuota riprova con un altro caso, fino a tre volte */
async function faiScheda(s: Scheda, imp: Impostazioni, seme: number): Promise<Fatto | null> {
  let f: Fatto | null = null
  for (let k = 0; k < 3; k++) {
    f = await faiUnaVolta(s, imp, seme + k * 7919, k)
    if (f && !(await quasiVuota(f.url))) return f
  }
  return f
}
async function faiUnaVolta(s: Scheda, imp: Impostazioni, seme: number, tentativo: number): Promise<Fatto | null> {
  if (s.gen) {
    const v = await variante(s.gen.catena, imp, seme)
    const f = v.fogli[v.fogli.length - 1]
    if (!f.layers.length && f.bg === v.fogli[0].bg) return null
    return { url: immagine(f, 1).toDataURL('image/png'), catena: v.catena }
  }
  if (s.genoma) {
    const m = imp.misura ?? formato(imp.formato)
    const t = TONES.find(x => x.id === imp.tono) ?? TONES[0], col = imp.colori ?? [t.bg, t.ink, t.acc]
    const a = await arteDiCopibolo({ W: m.W, H: m.H, colori: { bg: col[0], ink: col[1], accent: col[2] }, partenza: s.genoma.id, gesti: imp.misura && !tentativo ? 0 : 2, seme })
    return a ? { url: a.url } : null
  }
  return null
}

/** anteprime piccole, fatte una alla volta e tenute in memoria del browser */
function chiaveAnteprima(id: string) { return `cos-studio:anteprima-gen:${VERSIONE_ANTEPRIME}:${id}` }
const IMP_ANTEPRIMA = (tono: string): Impostazioni => ({ ...IMPOSTAZIONI_BASE, tono, parole: 'Ciao', qualita: 0.35, misura: { W: 648, H: 810 } })
let coda: Promise<unknown> = Promise.resolve()
function anteprimaDi(s: Scheda, tono: string): Promise<string | null> {
  try { const c = localStorage.getItem(chiaveAnteprima(s.id)); if (c) return Promise.resolve(c === 'x' ? null : c) } catch { /* niente */ }
  const p = coda.then(async () => {
    await new Promise(r => setTimeout(r, 30))
    const f = await faiScheda(s, IMP_ANTEPRIMA(tono), 7).catch(() => null)
    let url: string | null = null
    if (f) {
      const img = new Image(); img.src = f.url; await img.decode().catch(() => null)
      const c = document.createElement('canvas'); c.width = 216; c.height = 270
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
      url = c.toDataURL('image/jpeg', 0.78)
    }
    try { localStorage.setItem(chiaveAnteprima(s.id), url ?? 'x') } catch { /* memoria piena: si rifà la prossima volta */ }
    return url
  })
  coda = p.catch(() => null)
  return p
}

function Anteprima({ s, tono }: { s: Scheda; tono: string }) {
  const [url, setUrl] = useState<string | null | undefined>(undefined)
  const el = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let vivo = true
    const io = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return
      io.disconnect()
      anteprimaDi(s, tono).then(u => { if (vivo) setUrl(u) })
    }, { rootMargin: '200px' })
    if (el.current) io.observe(el.current)
    return () => { vivo = false; io.disconnect() }
  }, [s, tono])
  return (
    <div ref={el} className="aspect-[4/5] w-full rounded-lg overflow-hidden bg-white/[0.04] flex items-center justify-center">
      {url ? <img src={url} alt="" className="w-full h-full object-cover" />
        : url === null ? <span className="text-[11px] text-white/55 px-2 text-center">Si vede quando lo apri</span>
          : <Loader2 className="w-4 h-4 animate-spin text-white/40" />}
    </div>
  )
}

function SchedaPiccola({ s, tono, onApri }: { s: Scheda; tono: string; onApri: () => void }) {
  return (
    <button onClick={onApri} className="text-left rounded-xl border border-white/8 bg-white/[0.02] hover:border-accent/50 hover:bg-white/[0.05] p-1.5 space-y-1.5 transition-colors">
      <Anteprima s={s} tono={tono} />
      <span className="block px-0.5 text-[13px] font-semibold text-white/90 leading-tight">{s.nome}</span>
      <span className="block px-0.5 pb-0.5 text-[12px] text-white/65 leading-snug">{s.serve}</span>
    </button>
  )
}

function Colori({ imp, setImp }: { imp: Impostazioni; setImp: (i: Impostazioni) => void }) {
  const t = TONES.find(x => x.id === imp.tono) ?? TONES[0]
  const base = imp.colori ?? [t.bg, t.ink, t.acc]
  return (
    <div>
      <span className="text-[12px] font-semibold text-white/75">Colori</span>
      <div className="flex flex-wrap gap-1.5 mt-1">
        {TONES.map(x => (
          <button key={x.id} onClick={() => setImp({ ...imp, tono: x.id, colori: undefined })} aria-label={`Colori ${x.label}`} aria-pressed={imp.tono === x.id && !imp.colori}
            className={cn('w-8 h-8 rounded-lg border overflow-hidden flex', imp.tono === x.id && !imp.colori ? 'border-accent ring-1 ring-accent' : 'border-white/10')}>
            <span className="flex-1 h-full" style={{ background: x.bg }} /><span className="w-2 h-full" style={{ background: x.ink }} /><span className="w-2 h-full" style={{ background: x.acc }} />
          </button>
        ))}
        <span className={cn('h-8 px-2 rounded-lg border flex items-center gap-1.5', imp.colori ? 'border-accent' : 'border-white/10')}>
          <span className="text-[11px] text-white/65">i tuoi</span>
          {[0, 1, 2].map(k => (
            <input key={k} type="color" value={base[k]} aria-label={['Colore del fondo', 'Colore del disegno', 'Colore di risalto'][k]}
              onChange={e => { const c = base.slice(); c[k] = e.target.value; setImp({ ...imp, colori: c }) }} className="w-5 h-5 bg-transparent border-0 p-0 cursor-pointer" />
          ))}
        </span>
      </div>
    </div>
  )
}

/** la scheda aperta: anteprima grande e poche regolazioni chiare */
function Dettaglio({ s, onIndietro, onInsert, onCombina, onTavola }: {
  s: Scheda; onIndietro: () => void; onInsert: (url: string, name: string) => void
  onCombina: (c: Catena, imp: Impostazioni) => void; onTavola: (partenza: string) => void
}) {
  const [imp, setImp] = useState<Impostazioni>({ ...IMPOSTAZIONI_BASE, tono: s.tono ?? (s.genoma?.tone && TONES.some(t => t.id === s.genoma!.tone) ? s.genoma.tone : 'carta'), parole: s.parole ? 'Ciao' : '' })
  const [seme, setSeme] = useState(7)
  const [fatto, setFatto] = useState<Fatto | null>(null)
  const [lavoro, setLavoro] = useState(false)
  const [errore, setErrore] = useState('')
  const gen = useRef(0)
  const rifai = useCallback(async () => {
    const mio = ++gen.current
    setLavoro(true); setErrore('')
    try {
      const f = await faiScheda(s, imp, seme)
      if (gen.current !== mio) return
      setFatto(f); if (!f) setErrore('Questa volta non è venuto niente: prova «Un’altra versione».')
    } catch { if (gen.current === mio) setErrore('Qualcosa non ha funzionato: prova «Un’altra versione».') }
    finally { if (gen.current === mio) setLavoro(false) }
  }, [s, imp, seme])
  useEffect(() => { const t = setTimeout(rifai, s.parole ? 350 : 0); return () => clearTimeout(t) }, [rifai, s.parole])

  const scarica = () => { if (!fatto) return; const a = document.createElement('a'); a.href = fatto.url; a.download = `${s.nome}.png`; a.click() }
  return (
    <div className="space-y-3 text-white/80">
      <button onClick={onIndietro} className="flex items-center gap-1.5 text-[12px] text-white/70 hover:text-white"><ArrowLeft className="w-3.5 h-3.5" /> Tutti i generatori</button>
      <div>
        <h3 className="text-[15px] font-semibold text-white">{s.nome}</h3>
        <p className="text-[12px] text-white/70 leading-snug">{s.serve}</p>
      </div>
      <div className="relative rounded-2xl overflow-hidden border border-white/10" style={{ background: CHECKER }}>
        {fatto ? <img src={fatto.url} alt={`Anteprima: ${s.nome}`} className="w-full block" /> : <div className="aspect-[4/5]" />}
        {lavoro && <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/40"><Loader2 className="w-6 h-6 animate-spin text-white/80" /><span className="text-[12px] text-white/80">Lo sto facendo…</span></div>}
      </div>
      {errore && <p role="status" className="text-[12px] text-amber-200">{errore}</p>}
      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => fatto && onInsert(fatto.url, s.nome)} disabled={!fatto || lavoro} className="h-10 rounded-xl bg-accent text-white text-[13px] font-semibold flex items-center justify-center gap-1.5 disabled:opacity-40"><Plus className="w-4 h-4" /> Metti sulla tavola</button>
        <button onClick={() => setSeme(Math.floor(Math.random() * 1e9))} disabled={lavoro} className="h-10 rounded-xl bg-white/10 text-[13px] font-semibold flex items-center justify-center gap-1.5 disabled:opacity-40"><Shuffle className="w-4 h-4" /> Un’altra versione</button>
      </div>
      <Colori imp={imp} setImp={setImp} />
      <label className="block">
        <span className="text-[12px] font-semibold text-white/75">Formato</span>
        <select value={imp.formato} onChange={e => setImp({ ...imp, formato: e.target.value })} className="mt-1 w-full h-9 bg-white/5 border border-white/10 rounded-xl px-2 text-[13px] focus:outline-none">
          {FORMATI.map(f => <option key={f.id} value={f.id} className="bg-[#141414]">{f.label}</option>)}
        </select>
      </label>
      {s.parole && (
        <label className="block">
          <span className="text-[12px] font-semibold text-white/75">La parola da disegnare</span>
          <input value={imp.parole} onChange={e => setImp({ ...imp, parole: e.target.value })} className="mt-1 w-full h-9 bg-white/5 border border-white/10 rounded-xl px-3 text-[13px] focus:outline-none" />
        </label>
      )}
      <div className="flex gap-2">
        <button onClick={scarica} disabled={!fatto} className="flex-1 h-9 rounded-xl bg-white/5 text-[12px] flex items-center justify-center gap-1.5 disabled:opacity-40"><Download className="w-3.5 h-3.5" /> Scarica</button>
        {s.gen && <button onClick={() => fatto?.catena && onCombina(fatto.catena, imp)} disabled={!fatto?.catena} className="flex-1 h-9 rounded-xl bg-white/5 text-[12px] flex items-center justify-center gap-1.5 disabled:opacity-40"><Layers className="w-3.5 h-3.5" /> Cambialo a passi</button>}
        {s.genoma && <button onClick={() => onTavola(s.genoma!.id)} className="flex-1 h-9 rounded-xl bg-white/5 text-[12px] flex items-center justify-center gap-1.5"><Sparkles className="w-3.5 h-3.5" /> Fanne una tavola</button>}
      </div>
      {s.gen && <p className="text-[12px] text-white/60 leading-snug">«Cambialo a passi» apre l’editor dove puoi regolare ogni passo e aggiungere altri generatori sopra.</p>}
    </div>
  )
}

/** Copibolo: una tavola intera da un titolo */
function TavolaCopibolo({ onCompose, partenza, onPartenzaUsata }: { onCompose: (b: ComposeBoard[]) => Promise<void> | void; partenza?: string | null; onPartenzaUsata: () => void }) {
  const [titolo, setTitolo] = useState('')
  const [sotto, setSotto] = useState('')
  const [format, setFormat] = useState('verticale')
  const [tono, setTono] = useState<string>('')
  const [stato, setStato] = useState('')
  const [lavoro, setLavoro] = useState(false)
  const [perche, setPerche] = useState<string[]>([])
  const [mostra, setMostra] = useState(false)
  const [pronto, setC] = useState<boolean | null>(null)
  useEffect(() => { sapere().then(s => setC(!!s)) }, [])
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { if (partenza) box.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, [partenza])

  async function fai() {
    if (lavoro) return
    setLavoro(true); setPerche([]); setStato('Copibolo sceglie da dove partire…')
    try {
      const t = await tavolaDiCopibolo({ titolo: titolo.trim() || 'Senza titolo', sottotitolo: sotto.trim() || undefined, formato: format, tono: tono || undefined, partenza: partenza ?? undefined,
        passo: (i, n, cosa) => setStato(i ? `Copibolo lavora: gesto ${i} di circa ${n} (${cosa})…` : 'Copibolo rifà la tavola di partenza con i tuoi colori…') })
      if (!t) { setStato('Il sapere di Copibolo non si è caricato. Riprova fra poco.'); return }
      setStato('Impagino il testo…')
      await onCompose([t.board])
      setPerche(t.perche); setStato('Fatto: la tavola è sul foglio. Titolo e testi si modificano come sempre.')
      onPartenzaUsata()
    } catch (e) { setStato(`Non è riuscita: ${e instanceof Error ? e.message : 'errore'}. Riprova.`) }
    finally { setLavoro(false) }
  }

  if (pronto === false) return null
  return (
    <div ref={box} className="rounded-2xl border border-accent/30 bg-accent/[0.07] p-3 space-y-2.5">
      <div className="flex items-start gap-2">
        <Sparkles className="w-4 h-4 text-accent mt-0.5 flex-shrink-0" />
        <div>
          <h3 className="text-[14px] font-semibold text-white">Fai una tavola con Copibolo</h3>
          <p className="text-[12px] text-white/70 leading-snug">Copibolo è l’artista che ha imparato a usare tutti questi generatori in migliaia di tavole. Scrivi il titolo: sceglie lui da dove partire, quali strumenti usare e i caratteri, poi impagina il testo sopra. Tutto resta modificabile.</p>
        </div>
      </div>
      {partenza && <p className="text-[12px] text-accent">Parte dalla tavola che hai scelto.</p>}
      <input value={titolo} onChange={e => setTitolo(e.target.value)} placeholder="Il titolo (es. Festa d’estate)" aria-label="Titolo della tavola" className="w-full h-9 bg-black/30 border border-white/10 rounded-xl px-3 text-[13px] focus:outline-none focus:border-accent/60" />
      <input value={sotto} onChange={e => setSotto(e.target.value)} placeholder="Una riga sotto, se vuoi (es. Sabato 21 giugno, ore 20)" aria-label="Sottotitolo" className="w-full h-9 bg-black/30 border border-white/10 rounded-xl px-3 text-[13px] focus:outline-none focus:border-accent/60" />
      <div className="grid grid-cols-2 gap-2">
        <select value={format} onChange={e => setFormat(e.target.value)} aria-label="Formato" className="h-9 bg-black/30 border border-white/10 rounded-xl px-2 text-[12px] focus:outline-none">
          <option value="verticale" className="bg-[#141414]">Post 4:5</option>
          <option value="quadrato" className="bg-[#141414]">Quadrato</option>
          <option value="storia" className="bg-[#141414]">Storia 9:16</option>
          <option value="orizzontale" className="bg-[#141414]">Slide 16:9</option>
          <option value="poster" className="bg-[#141414]">Poster</option>
          <option value="a4" className="bg-[#141414]">A4</option>
        </select>
        <select value={tono} onChange={e => setTono(e.target.value)} aria-label="Colori" className="h-9 bg-black/30 border border-white/10 rounded-xl px-2 text-[12px] focus:outline-none">
          <option value="" className="bg-[#141414]">Colori: sceglie lui</option>
          {TONES.map(t => <option key={t.id} value={t.id} className="bg-[#141414]">Colori: {t.label}</option>)}
        </select>
      </div>
      <button onClick={fai} disabled={lavoro || pronto === null} className="w-full h-10 rounded-xl bg-accent text-white text-[13px] font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50">
        {lavoro ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />} {lavoro ? 'Sta lavorando…' : 'Fai la tavola'}
      </button>
      {stato && <p role="status" className="text-[12px] text-white/75 leading-snug">{stato}</p>}
      {perche.length > 0 && (
        <div>
          <button onClick={() => setMostra(!mostra)} className="flex items-center gap-1 text-[12px] text-white/70 hover:text-white">{mostra ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />} Come ci è arrivato</button>
          {mostra && <ul className="mt-1 space-y-1 text-[12px] text-white/65 leading-snug list-disc pl-4">{perche.map((p, i) => <li key={i}>{p}</li>)}</ul>}
        </div>
      )}
    </div>
  )
}

export function GeneratoriPanel({ search = '', onInsert, onCompose }: { search?: string; onInsert: (url: string, name: string) => void; onCompose: (b: ComposeBoard[]) => Promise<void> | void }) {
  const [aperta, setAperta] = useState<Scheda | null>(null)
  const [combina, setCombina] = useState<{ catena: Catena; imp?: Partial<Impostazioni> } | null>(null)
  const [migliori, setMigliori] = useState<Scheda[]>([])
  const [vediMigliori, setVediMigliori] = useState(false)
  const [partenza, setPartenza] = useState<string | null>(null)
  const q = search.trim().toLowerCase()
  useEffect(() => { miglioriDiCopibolo().then(xs => setMigliori(xs.map(g => ({ id: `copibolo-${g.id}`, nome: g.nome, serve: 'Una delle tavole migliori di Copibolo, rifatta con i tuoi colori.', genoma: g })))) }, [])

  if (combina) return <BottegaPanel search={search} onInsert={onInsert} iniziale={combina} onIndietro={() => setCombina(null)} />
  if (aperta) return <Dettaglio key={aperta.id} s={aperta} onIndietro={() => setAperta(null)} onInsert={onInsert}
    onCombina={(c, imp) => { setAperta(null); setCombina({ catena: c, imp }) }} onTavola={id => { setAperta(null); setPartenza(id) }} />

  const trova = (s: Scheda) => !q || s.nome.toLowerCase().includes(q) || s.serve.toLowerCase().includes(q)
  const gruppi = GRUPPI_GENERATORI.map(g => ({ ...g, schede: g.voci.map(v => ({ id: v.id, nome: v.nome, serve: v.serve, parole: v.parole, gen: v } as Scheda)).filter(trova) })).filter(g => g.schede.length)
  const mieiMigliori = migliori.filter(trova)
  return (
    <div className="space-y-5 text-white/80">
      {!q && <TavolaCopibolo onCompose={onCompose} partenza={partenza} onPartenzaUsata={() => setPartenza(null)} />}
      {gruppi.map((g, gi) => (
        <section key={g.id} className="space-y-2">
          <div>
            <h3 className="text-[13px] font-semibold text-white">{g.nome}</h3>
            <p className="text-[12px] text-white/60 leading-snug">{g.serve}</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {g.schede.map((s, i) => { const tono = g.id === 'spazio' ? 'notte' : TONI_ANTEPRIMA[(gi * 3 + i) % TONI_ANTEPRIMA.length]; return <SchedaPiccola key={s.id} s={s} tono={tono} onApri={() => setAperta({ ...s, tono })} /> })}
          </div>
        </section>
      ))}
      {mieiMigliori.length > 0 && (
        <section className="space-y-2">
          <button onClick={() => setVediMigliori(!vediMigliori)} className="w-full text-left flex items-start justify-between gap-2">
            <span>
              <span className="block text-[13px] font-semibold text-white">Le tavole migliori di Copibolo</span>
              <span className="block text-[12px] text-white/60 leading-snug">Le {mieiMigliori.length} tavole che gli sono riuscite meglio, una per stile. Aprine una per rifarla con i tuoi colori o per partire da lì.</span>
            </span>
            {vediMigliori || q ? <ChevronDown className="w-4 h-4 mt-0.5 text-white/60" /> : <ChevronRight className="w-4 h-4 mt-0.5 text-white/60" />}
          </button>
          {(vediMigliori || q) && <div className="grid grid-cols-2 gap-2">{mieiMigliori.map(s => <SchedaPiccola key={s.id} s={s} tono={s.genoma?.tone ?? 'carta'} onApri={() => setAperta({ ...s, tono: s.genoma?.tone })} />)}</div>}
        </section>
      )}
      {!gruppi.length && !mieiMigliori.length && <p className="text-[12px] text-white/60">Nessun generatore con «{search}».</p>}
      <section className="rounded-2xl border border-white/10 p-3 space-y-2">
        <h3 className="text-[13px] font-semibold text-white flex items-center gap-1.5"><Layers className="w-4 h-4" /> Combina più generatori</h3>
        <p className="text-[12px] text-white/65 leading-snug">Per chi vuole di più: metti i generatori, le materie e i filtri uno sopra l’altro, come i passi di una ricetta, e salva la tua ricetta.</p>
        <button onClick={() => setCombina({ catena: { passi: [] } })} className="w-full h-9 rounded-xl bg-white/10 hover:bg-white/15 text-[13px] font-semibold">Apri l’editor a passi</button>
      </section>
    </div>
  )
}
