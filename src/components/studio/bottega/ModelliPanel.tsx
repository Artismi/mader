'use client'

/**
 * Pannello "Modelli": modelli procedurali. Si sceglie un modello (o «Sorprendimi»), si scrive il proprio
 * contenuto e lo Studio impagina tavole nuove a ogni clic: varianti libere dello stesso modello o una
 * serie coerente per un carosello. Le arti dei modelli escono dalla bottega (o da una ricetta propria).
 */
import React, { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Dices, Loader2, Save, Sparkles, Trash2, Wand2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ComposeBoard, ComposeContent } from '@/lib/design/compose-spec'
import { ARTI, COMPOSE_FORMATS, LAYOUTS, MODELLI, STYLES, modelliMiei, salvaModello, sorprendimi, tavole, togliModello, type Modello } from './modelli'
import { ricetteMie } from './motore'

const campo = 'w-full bg-white/5 border border-white/10 rounded-xl px-2 py-1.5 text-[11px] focus:outline-none focus:border-accent/40'

function Anteprima({ m }: { m: Modello }) {
  const st = STYLES.find(s => s.id === m.style) ?? STYLES[0], p = st.palettes[0]
  const f = COMPOSE_FORMATS[m.format] ?? COMPOSE_FORMATS.verticale
  return (
    <div className="w-full rounded-xl overflow-hidden relative" style={{ aspectRatio: `${f.w} / ${f.h}`, background: p.bg, maxHeight: 150 }}>
      <div className="absolute inset-0 p-2 flex flex-col justify-end" style={{ textAlign: st.align, alignItems: st.align === 'center' ? 'center' : 'flex-start' }}>
        <span className="block w-6 h-1 mb-1 rounded" style={{ background: p.accent }} />
        <span className="block leading-none text-[13px]" style={{ color: p.ink, fontFamily: st.display.family, fontWeight: st.display.weight, textTransform: st.display.upper ? 'uppercase' : 'none' }}>{m.esempio.title}</span>
        <span className="block text-[10px] mt-0.5 opacity-70" style={{ color: p.ink }}>{st.label} · {LAYOUTS.find(l => l.id === m.layout)?.label}</span>
      </div>
      {m.arte && m.arte !== 'nessuna' && <span className="absolute top-1.5 right-1.5 text-[10px] px-1 rounded" style={{ background: p.accent, color: p.bg }}>arte</span>}
    </div>
  )
}

export function ModelliPanel({ search = '', onCompose }: { search?: string; onCompose: (boards: ComposeBoard[]) => Promise<void> | void }) {
  const [attivo, setAttivo] = useState<Modello | null>(null)
  const [miei, setMiei] = useState<Modello[]>([])
  useEffect(() => setMiei(modelliMiei()), [])
  const q = search.trim().toLowerCase()
  const lista = useMemo(() => MODELLI.filter(m => !q || `${m.label} ${m.uso} ${m.style} ${m.layout}`.toLowerCase().includes(q)), [q])

  if (attivo) return <Editor key={attivo.id} m={attivo} onBack={() => { setAttivo(null); setMiei(modelliMiei()) }} onCompose={onCompose} />

  return (
    <div className="space-y-5">
      <button onClick={() => setAttivo(sorprendimi())} className="w-full h-10 rounded-2xl bg-accent text-white text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2">
        <Dices className="w-4 h-4" /> Sorprendimi
      </button>
      {miei.length > 0 && (
        <div>
          <p className="text-[11px] font-black uppercase tracking-widest text-white/55 mb-2 ml-1">I miei modelli</p>
          <div className="grid grid-cols-2 gap-2.5">
            {miei.map(m => (
              <div key={m.id} className="relative group">
                <button onClick={() => setAttivo(m)} className="w-full text-left space-y-1">
                  <Anteprima m={m} />
                  <p className="text-[10px] text-white/70 truncate">{m.label}</p>
                </button>
                <button onClick={() => { togliModello(m.id); setMiei(modelliMiei()) }} title="Elimina" className="absolute top-1 left-1 p-1 rounded bg-black/50 opacity-0 group-hover:opacity-100"><Trash2 className="w-3 h-3" /></button>
              </div>
            ))}
          </div>
        </div>
      )}
      <div>
        <p className="text-[11px] font-black uppercase tracking-widest text-white/55 mb-2 ml-1">Modelli</p>
        <div className="grid grid-cols-2 gap-2.5">
          {lista.map(m => (
            <button key={m.id} onClick={() => setAttivo(m)} title={m.uso} className="text-left space-y-1 group">
              <Anteprima m={m} />
              <p className="text-[10px] text-white/70 group-hover:text-white truncate">{m.label}</p>
              <p className="text-[11px] text-white/60 truncate">{m.uso}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function Editor({ m, onBack, onCompose }: { m: Modello; onBack: () => void; onCompose: (boards: ComposeBoard[]) => Promise<void> | void }) {
  const [mod, setMod] = useState<Modello>(m)
  const [c, setC] = useState<ComposeContent>(JSON.parse(JSON.stringify(m.esempio)))
  const [formato, setFormato] = useState(m.format)
  const [arte, setArte] = useState<string>(m.arte ?? 'nessuna')
  const [n, setN] = useState(3)
  const [serie, setSerie] = useState(false)
  const [densita, setDensita] = useState<ComposeBoard['density'] | ''>('')
  const [lavoro, setLavoro] = useState(false)
  const mie = useMemo(() => (typeof window === 'undefined' ? [] : ricetteMie()), [])

  const testo = (k: keyof ComposeContent, label: string, righe = 1) => (
    <label className="block space-y-1">
      <span className="text-[11px] font-black uppercase tracking-widest text-white/60">{label}</span>
      {righe > 1
        ? <textarea rows={righe} value={(c[k] as string) ?? ''} onChange={e => setC({ ...c, [k]: e.target.value || undefined })} className={cn(campo, 'resize-none')} />
        : <input value={(c[k] as string) ?? ''} onChange={e => setC({ ...c, [k]: e.target.value || undefined })} className={campo} />}
    </label>
  )
  const lista = (k: 'items' | 'meta' | 'tags', label: string) => (
    <label className="block space-y-1">
      <span className="text-[11px] font-black uppercase tracking-widest text-white/60">{label} (uno per riga)</span>
      <textarea rows={3} value={(c[k] ?? []).join('\n')} onChange={e => { const xs = e.target.value.split('\n'); setC({ ...c, [k]: xs.some(x => x.trim()) ? xs : undefined }) }} className={cn(campo, 'resize-none')} />
    </label>
  )
  const coppie = (k: 'stats' | 'details', label: string, a: string, b: string) => (
    <label className="block space-y-1">
      <span className="text-[11px] font-black uppercase tracking-widest text-white/60">{label} («{a} | {b}», uno per riga)</span>
      <textarea rows={3}
        value={(k === 'stats' ? (c.stats ?? []).map(s => `${s.value} | ${s.label}`) : (c.details ?? []).map(d => `${d.label} | ${d.value}`)).join('\n')}
        onChange={e => {
          const xs = e.target.value.split('\n').filter(x => x.trim()).map(x => x.split('|').map(s => s.trim()))
          if (k === 'stats') setC({ ...c, stats: xs.length ? xs.map(([v, l]) => ({ value: v ?? '', label: l ?? '' })) : undefined })
          else setC({ ...c, details: xs.length ? xs.map(([l, v]) => ({ label: l ?? '', value: v ?? '' })) : undefined })
        }} className={cn(campo, 'resize-none')} />
    </label>
  )

  async function crea() {
    setLavoro(true)
    try {
      const pulito: ComposeContent = { ...c, items: c.items?.filter(x => x.trim()), meta: c.meta?.filter(x => x.trim()), tags: c.tags?.filter(x => x.trim()) }
      const bs = await tavole({ modello: mod, contenuto: pulito, formato, arte, varianti: n, serie, densita: densita || undefined })
      await onCompose(bs)
    } catch (e) { console.error('[modelli]', e); alert('Non sono riuscito a impaginare questo modello: ' + (e as Error).message) }
    finally { setLavoro(false) }
  }
  function salva() {
    const nome = prompt('Nome del modello', mod.label); if (!nome) return
    salvaModello({ ...mod, id: `mio-${Date.now().toString(36)}`, label: nome, format: formato, arte, density: densita || mod.density, esempio: c })
    alert('Modello salvato in «I miei modelli».')
  }

  const lay = LAYOUTS.find(l => l.id === mod.layout)
  return (
    <div className="space-y-4 text-white/80">
      <button onClick={onBack} className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-white/65 hover:text-white"><ArrowLeft className="w-3.5 h-3.5" /> Tutti i modelli</button>
      <div>
        <p className="text-sm font-semibold">{mod.label}</p>
        <p className="text-[10px] text-white/65">{lay?.use}</p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1">
          <span className="text-[11px] font-black uppercase tracking-widest text-white/60">Stile</span>
          <select value={mod.style} onChange={e => setMod({ ...mod, style: e.target.value })} className={campo}>
            {STYLES.map(s => <option key={s.id} value={s.id} className="bg-[#141414]">{s.label}</option>)}
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-[11px] font-black uppercase tracking-widest text-white/60">Impaginazione</span>
          <select value={mod.layout} onChange={e => setMod({ ...mod, layout: e.target.value })} className={campo}>
            {LAYOUTS.map(l => <option key={l.id} value={l.id} className="bg-[#141414]">{l.label}{l.needsImage ? ' (immagine)' : ''}</option>)}
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-[11px] font-black uppercase tracking-widest text-white/60">Formato</span>
          <select value={formato} onChange={e => setFormato(e.target.value)} className={campo}>
            {Object.entries(COMPOSE_FORMATS).map(([k, f]) => <option key={k} value={k} className="bg-[#141414]">{f.label}</option>)}
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-[11px] font-black uppercase tracking-widest text-white/60">Arte generativa</span>
          <select value={arte} onChange={e => setArte(e.target.value)} className={campo}>
            {Object.entries(ARTI).map(([k, a]) => <option key={k} value={k} className="bg-[#141414]">{a.label}</option>)}
            {mie.map(r => <option key={r.id} value={`mia:${r.id}`} className="bg-[#141414]">Mia: {r.nome}</option>)}
          </select>
        </label>
      </div>
      {lay?.needsImage && arte === 'nessuna' && <p className="text-[10px] text-amber-300/70">Questa impaginazione vive di un&apos;immagine: scegli un&apos;arte generativa (o diventerà «Eroe»).</p>}

      <div className="space-y-2">
        {testo('eyebrow', 'Occhiello')}
        {testo('title', 'Titolo', 2)}
        {testo('subtitle', 'Sottotitolo')}
        {(['rivista', 'manifesto', 'bento', 'scheda', 'diviso'].includes(mod.layout) || c.body) && testo('body', 'Testo', 3)}
        {(mod.layout === 'citazione' || c.quote) && <>{testo('quote', 'Citazione', 3)}{testo('author', 'Autore')}</>}
        {(['numeri', 'bento'].includes(mod.layout) || c.stats) && coppie('stats', 'Numeri', 'valore', 'etichetta')}
        {(['elenco', 'manuale'].includes(mod.layout) || c.items) && lista('items', 'Punti')}
        {(['tipografico', 'manuale', 'cover'].includes(mod.layout) || c.details) && coppie('details', 'Scheda tecnica', 'etichetta', 'valore')}
        {lista('meta', 'Informazioni')}
        {(['bento', 'collage'].includes(mod.layout) || c.tags) && lista('tags', 'Etichette')}
        <div className="grid grid-cols-2 gap-2">{testo('cta', 'Azione')}{testo('brand', 'Marchio')}</div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1">
          <span className="text-[11px] font-black uppercase tracking-widest text-white/60">Quante tavole</span>
          <select value={n} onChange={e => setN(Number(e.target.value))} className={campo}>
            {[1, 2, 3, 4, 6, 8].map(k => <option key={k} value={k} className="bg-[#141414]">{k}</option>)}
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-[11px] font-black uppercase tracking-widest text-white/60">Regia</span>
          <select value={densita} onChange={e => setDensita(e.target.value as ComposeBoard['density'] | '')} className={campo}>
            <option value="" className="bg-[#141414]">Al caso</option>
            <option value="essenziale" className="bg-[#141414]">Essenziale</option>
            <option value="ricco" className="bg-[#141414]">Ricca</option>
            <option value="massimo" className="bg-[#141414]">Massima</option>
          </select>
        </label>
      </div>
      <label className="flex items-center gap-2 text-[11px] text-white/60">
        <input type="checkbox" checked={serie} onChange={e => setSerie(e.target.checked)} /> Serie coerente (carosello: stessa palette, tavole numerate)
      </label>

      <button onClick={crea} disabled={lavoro || !c.title?.trim()} className="w-full h-10 rounded-2xl bg-accent text-white text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 disabled:opacity-40">
        {lavoro ? <Loader2 className="w-4 h-4 animate-spin" /> : serie ? <Sparkles className="w-4 h-4" /> : <Wand2 className="w-4 h-4" />}
        {lavoro ? 'Impagino…' : serie ? `Crea la serie (${n})` : `Crea ${n > 1 ? `${n} varianti` : 'la tavola'}`}
      </button>
      <button onClick={salva} className="w-full h-8 rounded-xl bg-white/5 text-[10px] font-bold flex items-center justify-center gap-1.5"><Save className="w-3.5 h-3.5" /> Salva come mio modello</button>
      <p className="text-[10px] text-white/60 leading-snug">Ogni clic dà tavole nuove: palette, ornamenti, fondi e arte cambiano entro lo stile. I testi restano modificabili sul foglio.</p>
    </div>
  )
}
