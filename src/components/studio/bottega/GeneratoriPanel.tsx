'use client'

/**
 * Pannello «Generatori»: prima si vede che cosa si può fare, poi come.
 *  1. In cima Copibolo: scrivi un titolo e fa una tavola intera con quello che ha imparato (arte + testo modificabile).
 *  2. Le schede: un generatore per scheda (Muffa, Albero, Pattern, Caleidoscopio…), con l'anteprima, il nome e a cosa
 *     serve; poi i pattern già composti e le tavole migliori di Copibolo da cui partire.
 *  3. Un clic apre la scheda: anteprima grande, il seme (da scrivere, ±1 o a caso), colori, formato, tutte le
 *     regolazioni di ogni passo con il suo seme, e «Metti sulla tavola».
 *  4. Chi vuole di più apre «Combina più generatori» (l'editor a passi della bottega).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ChevronDown, ChevronRight, Download, Layers, Loader2, Plus, RotateCcw, Shuffle, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ComposeBoard } from '@/lib/design/compose-spec'
import { arteDiCopibolo, miglioriDiCopibolo, sapere, type Genoma } from '@/lib/studio-agent/copibolo'
import { FORMATI, IMPOSTAZIONI_BASE, TONES, esegui, formato, immagine, nomeStrumento, nuovoSeme, variante, type Catena, type Impostazioni, type Passo } from './motore'
import type { Params } from '@/lib/studio-agent/hands/tools'
import { GRUPPI_GENERATORI, type Generatore } from './generatori'
import { tavolaDiCopibolo } from './tavolaCopibolo'
import { BottegaPanel, Parametri } from './BottegaPanel'
import { Seme } from './Seme'
import { REGOLE_ORNATO } from './regolazioni'
import { BASE_ORNATO, disegnaOrnamento, type OpzioniOrnato } from '@/lib/ornato'

/** i colori delle anteprime: uno diverso per scheda (si vede subito che i colori si possono cambiare) */
const TONI_ANTEPRIMA = ['carta', 'osso', 'cobalto', 'notte', 'acido', 'rosanotte', 'carta', 'livido']
/** la scacchiera chiara dietro i disegni senza fondo (come nei programmi di grafica): si vede anche un segno scuro */
const CHECKER = 'repeating-conic-gradient(#e4e4e4 0% 25%, #ffffff 0% 50%) 50% / 14px 14px'
/** quella scura, per un disegno chiaro */
const CHECKER_SCURO = 'repeating-conic-gradient(#2a2a2a 0% 25%, #1f1f1f 0% 50%) 50% / 14px 14px'
const chiaro = (hex: string) => { const n = parseInt(hex.replace('#', '').slice(0, 6), 16); return ((n >> 16 & 255) * 0.299 + (n >> 8 & 255) * 0.587 + (n & 255) * 0.114) > 150 }
const VERSIONE_ANTEPRIME = 'v7'

/** una scheda: un generatore della bottega o una delle tavole migliori di Copibolo */
interface Scheda { id: string; nome: string; serve: string; parole?: boolean; gen?: Generatore; genoma?: Genoma; /** i colori con cui si apre (quelli dell'anteprima) */ tono?: string }

/** seme: quello usato davvero (se il primo dava un foglio vuoto se ne prova un altro) */
type Fatto = { url: string; catena?: Catena; seme: number }
/** quante mosse Copibolo aggiunge alla sua tavola di partenza */
interface Opzioni { gesti?: number; /** solo l'elemento: senza fondo, trasparente e ritagliato attorno al disegno */ solo?: boolean; /** quante prove con un altro seme se il foglio viene vuoto (di base tre) */ prove?: number }

/** un'immagine quasi tutta di un colore (il generatore ha disegnato poco o niente) */
async function quasiVuota(url: string): Promise<boolean> {
  const img = new Image(); img.src = url
  try { await img.decode() } catch { return false }
  const c = document.createElement('canvas'); c.width = 32; c.height = 40
  const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(img, 0, 0, 32, 40)
  const d = g.getImageData(0, 0, 32, 40).data, ls: number[] = []
  // le parti trasparenti contano come un grigio medio: un disegno senza fondo non sembra vuoto
  for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; ls.push((d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) * a + 128 * (1 - a)) }
  const m = ls.reduce((a, b) => a + b, 0) / ls.length
  return Math.sqrt(ls.reduce((a, b) => a + (b - m) ** 2, 0) / ls.length) < 5
}

/** gli strumenti che si disegnano il fondo da soli: senza fondo glielo si toglie */
const COL_FONDO = new Set(['roccia', 'cosmo', 'atomi'])
/** la catena senza il fondo: niente passo «Fondo» e niente fondo disegnato dagli strumenti */
function senzaFondo(c: Catena, inchiostro: string): Catena {
  const passi = c.passi.filter(x => x.tool !== 'fondo')
  return { passi: (passi.length ? passi : c.passi).map(x => (
    COL_FONDO.has(x.tool) ? { ...x, forza: { ...x.forza, fondo: false } }
      // la ripetizione si colora da sé: senza fondo, con il colore del disegno (quello del fondo sparirebbe sulla tavola)
      : x.tool === 'ornato' ? { ...x, forza: { colore: inchiostro, ...x.forza } } : x)) }
}
/** taglia i bordi trasparenti, lasciando un po' d'aria attorno al disegno; null se non c'è niente */
function ritaglia(cv: HTMLCanvasElement): HTMLCanvasElement | null {
  const { width: W, height: H } = cv, d = cv.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, W, H).data
  let x0 = W, y0 = H, x1 = -1, y1 = -1
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
  if (x1 < 0) return null
  const m = Math.round(Math.max(W, H) * 0.015)
  x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(W - 1, x1 + m + 1); y1 = Math.min(H - 1, y1 + m + 1)
  const out = document.createElement('canvas'); out.width = x1 - x0 + 1; out.height = y1 - y0 + 1
  out.getContext('2d')!.drawImage(cv, x0, y0, out.width, out.height, 0, 0, out.width, out.height)
  return out
}

/** fa la scheda; se viene (quasi) vuota riprova con un altro caso, fino a tre volte */
async function faiScheda(s: Scheda, imp: Impostazioni, seme: number, o: Opzioni = {}): Promise<Fatto | null> {
  let f: Fatto | null = null
  if (s.gen?.ornato) return faiOrnamento(s.gen.ornato, imp, seme, !!o.solo)
  for (let k = 0; k < (o.prove ?? 3); k++) {
    f = await faiUnaVolta(s, imp, seme + k * 7919, k, o)
    if (f && !(await quasiVuota(f.url))) return f
  }
  return f
}
/** un ornamento: la piastrella disposta sul foglio, con i colori scelti; senza fondo è trasparente e ritagliato */
async function faiOrnamento(scelte: Partial<OpzioniOrnato>, imp: Impostazioni, seme: number, solo: boolean): Promise<Fatto | null> {
  const m = imp.misura ?? formato(imp.formato)
  const t = TONES.find(x => x.id === imp.tono) ?? TONES[0], col = imp.colori ?? [t.bg, t.ink, t.acc]
  const cv = document.createElement('canvas'); cv.width = m.W; cv.height = m.H
  const ok = disegnaOrnamento(cv.getContext('2d')!, m.W, m.H, { ...BASE_ORNATO, ...scelte }, seme, { bg: col[0], ink: col[1], acc: col[2] }, !solo)
  if (!ok) return null
  const out = solo ? ritaglia(cv) : cv
  return out ? { url: out.toDataURL('image/png'), seme } : null
}
async function faiUnaVolta(s: Scheda, imp: Impostazioni, seme: number, tentativo: number, o: Opzioni): Promise<Fatto | null> {
  if (s.gen) {
    const t = TONES.find(x => x.id === imp.tono) ?? TONES[0]
    const v = await variante(o.solo ? senzaFondo(s.gen.catena, imp.colori?.[1] ?? t.ink) : s.gen.catena, imp, seme)
    const f = v.fogli[v.fogli.length - 1]
    if (!f.layers.length && f.bg === v.fogli[0].bg) return null
    if (o.solo) {
      // senza fondo, un colore uguale al fondo sparirebbe sulla tavola: diventa il colore del disegno (se non l'hai scelto tu)
      const bg = (imp.colori?.[0] ?? t.bg).toLowerCase(), ink = imp.colori?.[1] ?? t.ink
      let cambiato = false
      const passi = v.catena.passi.map(x => {
        const p = Object.fromEntries(Object.entries(x.p).map(([k, val]) => {
          if (typeof val === 'string' && val.toLowerCase() === bg && !(x.forza && k in x.forza)) { cambiato = true; return [k, ink] }
          return [k, val]
        }))
        return { ...x, p }
      })
      const fogli = cambiato ? await esegui({ passi }, imp) : v.fogli
      const r = ritaglia(immagine(fogli[fogli.length - 1], 1, true))
      return r ? { url: r.toDataURL('image/png'), catena: cambiato ? { passi } : v.catena, seme } : null
    }
    return { url: immagine(f, 1).toDataURL('image/png'), catena: v.catena, seme }
  }
  if (s.genoma) {
    const m = imp.misura ?? formato(imp.formato)
    const t = TONES.find(x => x.id === imp.tono) ?? TONES[0], col = imp.colori ?? [t.bg, t.ink, t.acc]
    const a = await arteDiCopibolo({ W: m.W, H: m.H, colori: { bg: col[0], ink: col[1], accent: col[2] }, partenza: s.genoma.id, gesti: o.gesti ?? (imp.misura && !tentativo ? 0 : 2), seme })
    return a ? { url: a.url, seme } : null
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

/** le regolazioni cambiate a mano: per passo, quelle diverse dalla proposta */
function diverse(prima: Params, dopo: Params): Params {
  return Object.fromEntries(Object.entries(dopo).filter(([k, v]) => JSON.stringify(prima[k]) !== JSON.stringify(v)))
}

/** sotto l'anteprima: altre sei versioni (i semi che seguono), da sfogliare all'infinito; un clic sceglie quella */
function AltreVersioni({ scelte, imp, seme, solo, onScegli }: { scelte: Partial<OpzioniOrnato>; imp: Impostazioni; seme: number; solo: boolean; onScegli: (n: number) => void }) {
  const [da, setDa] = useState(1)
  const [viste, setViste] = useState<Record<number, string>>({})
  const chiave = JSON.stringify([scelte, imp.tono, imp.colori, imp.formato, solo, seme, da])
  useEffect(() => {
    let vivo = true
    setViste({})
    const m = imp.misura ?? formato(imp.formato), k = 260 / Math.max(m.W, m.H)
    ;(async () => {
      for (let i = 0; i < 6 && vivo; i++) {
        await new Promise(res => setTimeout(res, 20))
        const n = seme + da + i
        const f = await faiOrnamento(scelte, { ...imp, misura: { W: Math.round(m.W * k), H: Math.round(m.H * k) } }, n, solo).catch(() => null)
        if (vivo && f) setViste(v => ({ ...v, [n]: f.url }))
      }
    })()
    return () => { vivo = false }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chiave])
  const ink = imp.colori?.[1] ?? (TONES.find(x => x.id === imp.tono) ?? TONES[0]).ink
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-semibold text-white/75">Altre versioni</span>
        <button onClick={() => setDa(d => d + 6)} className="text-[12px] text-white/70 hover:text-white flex items-center gap-1"><Shuffle className="w-3 h-3" /> Altre sei</button>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {Array.from({ length: 6 }, (_, i) => seme + da + i).map(n => (
          <button key={n} onClick={() => onScegli(n)} aria-label={`Scegli la versione con il seme ${n}`}
            className="rounded-lg overflow-hidden border border-white/10 hover:border-accent aspect-square flex items-center justify-center"
            style={{ background: solo ? (chiaro(ink) ? CHECKER_SCURO : CHECKER) : 'rgba(255,255,255,0.03)' }}>
            {viste[n] ? <img src={viste[n]} alt="" className="max-w-full max-h-full object-contain" /> : <Loader2 className="w-3.5 h-3.5 animate-spin text-white/40" />}
          </button>
        ))}
      </div>
      <p className="text-[12px] text-white/60 leading-snug">Sono i semi che vengono dopo questo: scegline una e continua da lì.</p>
    </div>
  )
}

/** le regolazioni di un ornamento, a gruppi: la piastrella, come sono disposte, tratto e colore, combina */
function RegolazioniOrnato({ o, base, onChange, onRimetti, toccato }: {
  o: OpzioniOrnato; base: OpzioniOrnato; onChange: (k: keyof OpzioniOrnato, v: unknown) => void; onRimetti: () => void; toccato: boolean
}) {
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-semibold text-white/75">Regolazioni</span>
        {toccato && <button onClick={onRimetti} className="flex items-center gap-1 text-[12px] text-white/70 hover:text-white"><RotateCcw className="w-3.5 h-3.5" /> Rimetti tutto com’era</button>}
      </div>
      {REGOLE_ORNATO.map(g => {
        const regole = g.regole.filter(x => !x.quando || x.quando(o))
        if (!regole.length) return null
        return (
          <div key={g.gruppo} className="rounded-xl border border-white/10 bg-white/[0.02] p-2 space-y-1.5">
            <span className="block text-[13px] font-semibold text-white/90">{g.gruppo}</span>
            {regole.map(x => {
              const v = o[x.k], cambiato = JSON.stringify(v) !== JSON.stringify(base[x.k])
              const id = `orn-${String(x.k)}-${x.nome}`
              return (
                <div key={id} className="space-y-0.5" data-chiave={String(x.k)} data-valore={String(v)}>
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor={id} className="text-[12px] text-white/70">{x.nome}{typeof v === 'number' ? `: ${Number.isInteger(x.passo ?? 0.01) && x.passo! >= 1 ? v : (v as number).toFixed(2).replace(/\.?0+$/, '')}${x.unita ?? ''}` : ''}</label>
                    {cambiato && <button onClick={() => onChange(x.k, base[x.k])} aria-label={`Rimetti ${x.nome}`} className="text-white/55 hover:text-white"><RotateCcw className="w-3 h-3" /></button>}
                  </div>
                  {x.scelte ? (
                    <select id={id} value={String(v)} onChange={e => onChange(x.k, e.target.value)} className="w-full h-8 bg-white/5 border border-white/10 rounded-lg px-2 text-[12px] focus:outline-none">
                      {x.scelte.map(([val, nome]) => <option key={String(val)} value={String(val)} className="bg-[#141414]">{nome}</option>)}
                    </select>
                  ) : typeof v === 'boolean' ? (
                    <input id={id} type="checkbox" checked={v} onChange={e => onChange(x.k, e.target.checked)} className="accent-[var(--color-accent)]" />
                  ) : (
                    <input id={id} type="range" min={x.min} max={x.max} step={x.passo} value={v as number} onChange={e => onChange(x.k, Number(e.target.value))} className="w-full accent-[var(--color-accent)]" />
                  )}
                </div>
              )
            })}
          </div>
        )
      })}
    </section>
  )
}

/** la scheda aperta: anteprima grande, il seme e tutte le regolazioni di ogni passo */
function Dettaglio({ s, onIndietro, onInsert, onCombina, onTavola }: {
  s: Scheda; onIndietro: () => void; onInsert: (url: string, name: string) => void
  onCombina: (c: Catena, imp: Impostazioni) => void; onTavola: (partenza: string) => void
}) {
  const [imp, setImp] = useState<Impostazioni>({ ...IMPOSTAZIONI_BASE, tono: s.tono ?? (s.genoma?.tone && TONES.some(t => t.id === s.genoma!.tone) ? s.genoma.tone : 'carta'), parole: s.parole ? 'Ciao' : '' })
  const [seme, setSeme] = useState(7)
  /** le regolazioni cambiate a mano e i semi dei passi scelti a mano: restano anche cambiando il seme generale */
  const [forze, setForze] = useState<Record<number, Params>>({})
  const [semi, setSemi] = useState<Record<number, number>>({})
  /** gli ornamenti: le scelte cambiate a mano */
  const [orn, setOrn] = useState<Partial<OpzioniOrnato>>({})
  const [gesti, setGesti] = useState(2)
  const [solo, setSolo] = useState(!!s.gen?.solo)
  const [fatto, setFatto] = useState<Fatto | null>(null)
  const [lavoro, setLavoro] = useState(false)
  const [errore, setErrore] = useState('')
  const gen = useRef(0)
  const salta = useRef(false)
  const toccato = Object.keys(forze).length > 0 || Object.keys(semi).length > 0 || Object.keys(orn).length > 0

  const scheda = useMemo<Scheda>(() => {
    if (!s.gen) return s
    if (s.gen.ornato) return { ...s, gen: { ...s.gen, ornato: { ...s.gen.ornato, ...orn } } }
    const passi = s.gen.catena.passi.map((x, i): Passo => ({
      ...x,
      ...(forze[i] || x.forza ? { forza: { ...x.forza, ...forze[i] } } : {}),
      ...(semi[i] !== undefined ? { semeFisso: semi[i] } : {}),
    }))
    return { ...s, gen: { ...s.gen, catena: { passi } } }
  }, [s, forze, semi, orn])

  const rifai = useCallback(async () => {
    const mio = ++gen.current
    setLavoro(true); setErrore('')
    try {
      const f = await faiScheda(scheda, imp, seme, { ...(s.genoma ? { gesti } : {}), ...(toccato ? { prove: 1 } : {}), ...(s.gen && solo ? { solo } : {}) })
      if (gen.current !== mio) return
      setFatto(f); if (!f) setErrore('Con queste regolazioni non viene niente: cambia il seme o rimetti tutto com’era.')
      // il primo seme dava un foglio vuoto e se n'è usato un altro: si mostra quello vero
      if (f && f.seme !== seme) { salta.current = true; setSeme(f.seme) }
    } catch { if (gen.current === mio) setErrore('Qualcosa non ha funzionato: cambia il seme.') }
    finally { if (gen.current === mio) setLavoro(false) }
  }, [scheda, imp, seme, gesti, s.genoma, toccato, solo])
  useEffect(() => {
    if (salta.current) { salta.current = false; return }
    const t = setTimeout(rifai, 250); return () => clearTimeout(t)
  }, [rifai])

  const cambiaPasso = (i: number, prima: Passo, dopo: Passo) => {
    const d = diverse(prima.p, dopo.p); if (!Object.keys(d).length) return
    setForze(f => ({ ...f, [i]: { ...f[i], ...d } }))
  }
  const rimettiPasso = (i: number) => {
    setForze(f => { const n = { ...f }; delete n[i]; return n })
    setSemi(x => { const n = { ...x }; delete n[i]; return n })
  }

  const scarica = () => { if (!fatto) return; const a = document.createElement('a'); a.href = fatto.url; a.download = `${s.nome}-${fatto.seme}.png`; a.click() }
  const passi = fatto?.catena?.passi ?? []
  return (
    <div className="space-y-3 text-white/80">
      <button onClick={onIndietro} className="flex items-center gap-1.5 text-[12px] text-white/70 hover:text-white"><ArrowLeft className="w-3.5 h-3.5" /> Tutti i generatori</button>
      <div>
        <h3 className="text-[15px] font-semibold text-white">{s.nome}</h3>
        <p className="text-[12px] text-white/70 leading-snug">{s.serve}</p>
      </div>
      <div className="relative rounded-2xl overflow-hidden border border-white/10" style={{ background: chiaro(imp.colori?.[1] ?? (TONES.find(x => x.id === imp.tono) ?? TONES[0]).ink) ? CHECKER_SCURO : CHECKER }}>
        {fatto ? <img src={fatto.url} alt={`Anteprima: ${s.nome}`} className="w-full block" /> : <div className="aspect-[4/5]" />}
        {lavoro && <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/40"><Loader2 className="w-6 h-6 animate-spin text-white/80" /><span className="text-[12px] text-white/80">Lo sto facendo…</span></div>}
      </div>
      {errore && <p role="status" className="text-[12px] text-amber-200">{errore}</p>}
      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => fatto && onInsert(fatto.url, s.nome)} disabled={!fatto || lavoro} className="h-10 rounded-xl bg-accent text-white text-[13px] font-semibold flex items-center justify-center gap-1.5 disabled:opacity-40"><Plus className="w-4 h-4" /> Metti sulla tavola</button>
        <button onClick={() => setSeme(nuovoSeme())} disabled={lavoro} className="h-10 rounded-xl bg-white/10 text-[13px] font-semibold flex items-center justify-center gap-1.5 disabled:opacity-40"><Shuffle className="w-4 h-4" /> Un’altra versione</button>
      </div>

      {s.gen?.ornato && (['infinito', 'rosone'].includes(scheda.gen!.ornato!.cella ?? '') || (scheda.gen!.ornato!.variazione ?? 0) > 0) && <AltreVersioni scelte={scheda.gen!.ornato!} imp={imp} seme={seme} solo={solo} onScegli={setSeme} />}
      {s.gen && (
        <div role="radiogroup" aria-label="Che cosa fare" className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white/5">
          {([[true, 'Solo l’elemento', 'senza fondo, da mettere dentro'], [false, 'Con il fondo', 'un’immagine intera']] as const).map(([v, nome, sotto]) => (
            <button key={nome} role="radio" aria-checked={solo === v} onClick={() => setSolo(v)}
              className={cn('rounded-lg px-2 py-1.5 text-left', solo === v ? 'bg-accent text-white' : 'text-white/75 hover:bg-white/10')}>
              <span className="block text-[12px] font-semibold">{nome}</span><span className={cn('block text-[11px]', solo === v ? 'text-white/85' : 'text-white/60')}>{sotto}</span>
            </button>
          ))}
        </div>
      )}
      <div className="space-y-1">
        <span className="text-[12px] font-semibold text-white/75">Seme</span>
        <Seme valore={seme} onChange={setSeme} etichetta="Seme" />
        <p className="text-[12px] text-white/60 leading-snug">Lo stesso seme rifà sempre lo stesso disegno: annotalo per ritrovarlo. {s.gen ? 'Le regolazioni che cambi a mano restano anche quando cambi il seme.' : ''}{s.gen?.ornato ? ' Negli ornamenti infiniti e nel rosone ogni seme è un disegno nuovo; le altre piastrelle cambiano quando «Quanto la cambia il seme» è sopra zero.' : ''}</p>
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
      {s.genoma && (
        <label className="block">
          <span className="text-[12px] font-semibold text-white/75">Quanto la cambia Copibolo: {gesti === 0 ? 'per niente, la rifà uguale' : `${gesti} ${gesti === 1 ? 'gesto' : 'gesti'} in più`}</span>
          <input type="range" min={0} max={12} step={1} value={gesti} onChange={e => setGesti(Number(e.target.value))} aria-label="Quanti gesti aggiunge Copibolo" className="mt-1 w-full accent-[var(--color-accent)]" />
        </label>
      )}

      {s.gen?.ornato && (
        <RegolazioniOrnato o={{ ...BASE_ORNATO, ...s.gen.ornato, ...orn }} base={{ ...BASE_ORNATO, ...s.gen.ornato }}
          onChange={(k, v) => setOrn(x => ({ ...x, [k]: v }))} onRimetti={() => setOrn({})} toccato={toccato} />
      )}
      {s.gen && !s.gen.ornato && (
        <section className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold text-white/75">Regolazioni</span>
            {toccato && <button onClick={() => { setForze({}); setSemi({}); setOrn({}) }} className="flex items-center gap-1 text-[12px] text-white/70 hover:text-white"><RotateCcw className="w-3.5 h-3.5" /> Rimetti tutto com’era</button>}
          </div>
          <p className="text-[12px] text-white/60 leading-snug">Il disegno si fa in {s.gen.catena.passi.length} {s.gen.catena.passi.length === 1 ? 'passo' : 'passi'}, uno sopra l’altro. Ogni passo ha le sue regolazioni e il suo seme.</p>
          {!passi.length && <p className="text-[12px] text-white/60">{lavoro ? 'Le regolazioni compaiono appena il disegno è pronto…' : 'Nessuna regolazione da mostrare.'}</p>}
          {passi.map((passo, i) => (
            <div key={i} className="rounded-xl border border-white/10 bg-white/[0.02] p-2 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-white/90">{i + 1}. {nomeStrumento(passo.tool)}</span>
                {(forze[i] || semi[i] !== undefined) && <button onClick={() => rimettiPasso(i)} className="flex items-center gap-1 text-[12px] text-white/65 hover:text-white"><RotateCcw className="w-3 h-3" /> Com’era</button>}
              </div>
              <div className="space-y-1">
                <span className="block text-[12px] text-white/65">Seme del passo (cambia tutte le sue regolazioni insieme)</span>
                <div><Seme piccolo valore={passo.seme} onChange={n => { setSemi(x => ({ ...x, [i]: n })); setForze(f => { const m = { ...f }; delete m[i]; return m }) }} etichetta={`Seme del passo ${i + 1}`} /></div>
              </div>
              <Parametri passo={passo} onChange={dopo => cambiaPasso(i, passo, dopo)} />
            </div>
          ))}
        </section>
      )}

      <div className="flex gap-2">
        <button onClick={scarica} disabled={!fatto} className="flex-1 h-9 rounded-xl bg-white/5 text-[12px] flex items-center justify-center gap-1.5 disabled:opacity-40"><Download className="w-3.5 h-3.5" /> Scarica</button>
        {s.gen && !s.gen.ornato && <button onClick={() => fatto?.catena && onCombina(fatto.catena, imp)} disabled={!fatto?.catena} className="flex-1 h-9 rounded-xl bg-white/5 text-[12px] flex items-center justify-center gap-1.5 disabled:opacity-40"><Layers className="w-3.5 h-3.5" /> Aggiungi altri passi</button>}
        {s.genoma && <button onClick={() => onTavola(s.genoma!.id)} className="flex-1 h-9 rounded-xl bg-white/5 text-[12px] flex items-center justify-center gap-1.5"><Sparkles className="w-3.5 h-3.5" /> Fanne una tavola</button>}
      </div>
      {s.gen && !s.gen.ornato && <p className="text-[12px] text-white/60 leading-snug">«Aggiungi altri passi» apre l’editor dove puoi mettere altri generatori, materie e filtri sopra a questo.</p>}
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
  const [vediAltri, setVediAltri] = useState(false)
  const q = search.trim().toLowerCase()
  useEffect(() => { miglioriDiCopibolo().then(xs => setMigliori(xs.map(g => ({ id: `copibolo-${g.id}`, nome: g.nome, serve: 'Una delle tavole migliori di Copibolo, rifatta con i tuoi colori.', genoma: g })))) }, [])

  if (combina) return <BottegaPanel search={search} onInsert={onInsert} iniziale={combina} onIndietro={() => setCombina(null)} />
  if (aperta) return <Dettaglio key={aperta.id} s={aperta} onIndietro={() => setAperta(null)} onInsert={onInsert}
    onCombina={(c, imp) => { setAperta(null); setCombina({ catena: c, imp }) }} onTavola={id => { setAperta(null); setPartenza(id) }} />

  const trova = (s: Scheda) => !q || s.nome.toLowerCase().includes(q) || s.serve.toLowerCase().includes(q)
  const tutti = GRUPPI_GENERATORI.map(g => ({ ...g, schede: g.voci.map(v => ({ id: v.id, nome: v.nome, serve: v.serve, parole: v.parole, gen: v } as Scheda)).filter(trova) })).filter(g => g.schede.length)
  const gruppi = tutti.filter(g => !g.altri || q || vediAltri)
  const nascosti = tutti.filter(g => g.altri).reduce((n, g) => n + g.schede.length, 0)
  const mieiMigliori = migliori.filter(trova)
  const sezione = (g: (typeof tutti)[number], gi: number) => (
      <section key={g.id} className="space-y-2">
          <div>
            <h3 className="text-[13px] font-semibold text-white">{g.nome}</h3>
            <p className="text-[12px] text-white/60 leading-snug">{g.serve}</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {g.schede.map((s, i) => { const tono = g.id === 'spazio' ? 'notte' : TONI_ANTEPRIMA[(gi * 3 + i) % TONI_ANTEPRIMA.length]; return <SchedaPiccola key={s.id} s={s} tono={tono} onApri={() => setAperta({ ...s, tono })} /> })}
          </div>
        </section>
  )
  return (
    <div className="space-y-5 text-white/80">
      {!q && <TavolaCopibolo onCompose={onCompose} partenza={partenza} onPartenzaUsata={() => setPartenza(null)} />}
      {gruppi.filter(g => !g.altri).map(sezione)}
      {!q && nascosti > 0 && (
        <button onClick={() => setVediAltri(!vediAltri)} className="w-full text-left flex items-start justify-between gap-2 rounded-xl border border-white/10 p-2.5 hover:bg-white/[0.04]">
          <span>
            <span className="block text-[13px] font-semibold text-white">{vediAltri ? 'Nascondi gli altri generatori' : `Altri generatori (${nascosti})`}</span>
            <span className="block text-[12px] text-white/60 leading-snug">Pattern semplici, cornici a forme, cosmo, trasformazioni: utili da combinare nell’editor a passi.</span>
          </span>
          {vediAltri ? <ChevronDown className="w-4 h-4 mt-0.5 text-white/60" /> : <ChevronRight className="w-4 h-4 mt-0.5 text-white/60" />}
        </button>
      )}
      {gruppi.filter(g => g.altri).map((g, gi) => sezione(g, gi + 3))}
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
