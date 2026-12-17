'use client'

/**
 * Pannello "Bottega": tutti gli strumenti delle tavole (generatori procedurali, pattern, materie, luci,
 * trasformazioni, parole) in mano a chi usa il software. Si costruisce un'immagine passo dopo passo:
 * ogni passo si può rilanciare, regolare o togliere, e la catena intera si salva come ricetta propria,
 * da rigenerare in varianti infinite.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowUp, ChevronDown, ChevronRight, Dices, Download, Loader2, Plus, Save, Shuffle, Trash2, Upload, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { regolaDi } from './regolazioni'
import { Seme } from './Seme'
import type { Sheet } from '@/lib/studio-agent/hands/sheet'
import {
  FORMATI, IMPOSTAZIONI_BASE, TONES, catalogo, cosaServe, disponibili, esegui, esportaRicetta, immagine, importaRicetta, nomeStrumento,
  nuovoSeme, proponi, ricetteMie, salvaRicetta, salvaShader, togliRicetta, variante,
  type Catena, type Impostazioni, type Passo, type RicettaMia,
} from './motore'

const IMP_KEY = 'cos-studio:bottega-impostazioni'
const CHECKER = 'repeating-conic-gradient(#2a2a2a 0% 25%, #1f1f1f 0% 50%) 50% / 14px 14px'

function anteprima(s: Sheet, lato = 360) {
  const sc = Math.min(1, lato / Math.max(s.W, s.H))
  return immagine(s, sc).toDataURL('image/jpeg', 0.82)
}

export function BottegaPanel({ search = '', onInsert, iniziale, onIndietro }: {
  search?: string; onInsert: (url: string, name: string) => void
  /** si apre con questi passi già messi (un generatore scelto dalle schede) */
  iniziale?: { catena: Catena; imp?: Partial<Impostazioni> }
  /** torna alle schede dei generatori */
  onIndietro?: () => void
}) {
  const [imp, setImp] = useState<Impostazioni>(IMPOSTAZIONI_BASE)
  const [catena, setCatena] = useState<Catena>(iniziale?.catena ?? { passi: [] })
  const [fogli, setFogli] = useState<Sheet[]>([])
  const [vista, setVista] = useState<string>('')
  const [lavoro, setLavoro] = useState(false)
  const [scelto, setScelto] = useState<number | null>(null)
  const [aperto, setAperto] = useState<string | null>('segno')
  const [mostraShader, setMostraShader] = useState(false)
  const [ricette, setRicette] = useState<RicettaMia[]>([])
  const [varianti, setVarianti] = useState<{ catena: Catena; fogli: Sheet[]; url: string }[]>([])
  const gen = useRef(0)
  const q = search.trim().toLowerCase()

  useEffect(() => {
    // (il gusto degli abitanti non c'è più: le impostazioni salvate prima lo lasciano da parte)
    try { const x = JSON.parse(localStorage.getItem(IMP_KEY) || 'null'); if (x || iniziale?.imp) setImp({ ...IMPOSTAZIONI_BASE, ...(x ?? {}), ...(iniziale?.imp ?? {}), gusto: null }) } catch { /* niente */ }
    setRicette(ricetteMie())
  }, [])
  useEffect(() => { try { localStorage.setItem(IMP_KEY, JSON.stringify(imp)) } catch { /* pieno */ } }, [imp])

  const ultimo = fogli[fogli.length - 1]
  const [avviso, setAvviso] = useState<{ nome: string; perche: string } | null>(null)
  const ok = useMemo(() => (ultimo ? disponibili(ultimo, imp) : new Set<string>()), [ultimo, imp])
  const gruppi = useMemo(() => catalogo().map(g => ({ ...g, voci: g.voci.filter(v => !q || v.label.toLowerCase().includes(q) || v.id.includes(q)) })).filter(g => g.voci.length), [q])

  /** rifà la catena da un passo (gli altri fogli restano quelli già fatti) */
  const rifai = useCallback(async (c: Catena, da: number, i2 = imp) => {
    const mio = ++gen.current
    setLavoro(true)
    try {
      const fs = await esegui(c, i2, { fogli: da > 0 ? fogli : undefined, da, stop: () => gen.current !== mio })
      if (gen.current !== mio) return
      setFogli(fs); setVista(anteprima(fs[fs.length - 1]))
    } finally { if (gen.current === mio) setLavoro(false) }
  }, [fogli, imp])

  // il foglio vuoto all'inizio e quando cambiano formato o tono
  useEffect(() => { rifai(catena, 0) }, [imp.formato, imp.tono, imp.colori?.join()]) // eslint-disable-line react-hooks/exhaustive-deps

  function aggiungi(tool: string) {
    if (!ultimo || lavoro) return
    const p = proponi(tool, ultimo, imp); if (!p) return
    const c = { passi: [...catena.passi, p] }
    setCatena(c); setScelto(c.passi.length - 1)
    rifai(c, catena.passi.length)
  }
  function cambiaPasso(i: number, nuovo: Passo | null) {
    const passi = catena.passi.slice()
    if (nuovo) passi[i] = nuovo; else passi.splice(i, 1)
    const c = { passi }
    setCatena(c); setScelto(nuovo ? i : null)
    rifai(c, i)
  }
  function rilancia(i: number) {
    const base = fogli[i]; if (!base) return
    const p = proponi(catena.passi[i].tool, base, imp, nuovoSeme()); if (p) cambiaPasso(i, p)
  }
  function sposta(i: number, d: -1 | 1) {
    const j = i + d; if (j < 0 || j >= catena.passi.length) return
    const passi = catena.passi.slice(); [passi[i], passi[j]] = [passi[j], passi[i]]
    const c = { passi }; setCatena(c); setScelto(j); rifai(c, Math.min(i, j))
  }
  function svuota() { const c = { passi: [] }; setCatena(c); setScelto(null); setVarianti([]); rifai(c, 0) }

  async function faiVarianti(n = 4) {
    if (!catena.passi.length) return
    setLavoro(true); setVarianti([])
    try {
      for (let k = 0; k < n; k++) {
        const v = await variante(catena, imp)
        setVarianti(xs => [...xs, { ...v, url: anteprima(v.fogli[v.fogli.length - 1], 200) }])
      }
    } finally { setLavoro(false) }
  }
  function prendiVariante(k: number) {
    const v = varianti[k]; if (!v) return
    gen.current++
    setCatena(v.catena); setFogli(v.fogli); setVista(anteprima(v.fogli[v.fogli.length - 1])); setScelto(null)
  }

  function inserisci(trasparente = false) {
    if (!ultimo) return
    const c = immagine(ultimo, 1, trasparente)
    const nome = catena.passi.map(p => nomeStrumento(p.tool)).slice(0, 3).join(' + ') || 'Bottega'
    onInsert(c.toDataURL('image/png'), nome)
  }
  function scarica() {
    if (!ultimo) return
    const a = document.createElement('a'); a.href = immagine(ultimo, 1).toDataURL('image/png'); a.download = 'bottega.png'; a.click()
  }
  function salva() {
    if (!catena.passi.length) return
    const nome = prompt('Nome della ricetta', catena.passi.map(p => nomeStrumento(p.tool)).slice(0, 3).join(' + '))
    if (!nome) return
    salvaRicetta({ nome, imp, catena, anteprima: ultimo ? anteprima(ultimo, 160) : undefined })
    setRicette(ricetteMie())
  }
  async function apriRicetta(r: RicettaMia, nuova: boolean) {
    const i2 = { ...IMPOSTAZIONI_BASE, ...r.imp }
    setImp(i2); setScelto(null); setVarianti([])
    if (!nuova) { setCatena(r.catena); rifai(r.catena, 0, i2); return }
    setLavoro(true)
    try { const v = await variante(r.catena, i2); gen.current++; setCatena(v.catena); setFogli(v.fogli); setVista(anteprima(v.fogli[v.fogli.length - 1])) }
    finally { setLavoro(false) }
  }
  function esporta(r: RicettaMia) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(esportaRicetta(r)); a.download = `${r.nome.replace(/[^\w\- ]+/g, '')}.ricetta.json`; a.click()
  }
  async function importa(f?: File | null) {
    if (!f) return
    const r = await importaRicetta(f); if (r) setRicette(ricetteMie()); else alert('Questo file non è una ricetta di Creative OS.')
  }

  const passoScelto = scelto !== null ? catena.passi[scelto] : null

  return (
    <div className="space-y-4 text-white/80">
      {onIndietro && (
        <div className="space-y-1">
          <button onClick={onIndietro} className="flex items-center gap-1.5 text-[12px] text-white/70 hover:text-white"><ArrowLeft className="w-3.5 h-3.5" /> Tutti i generatori</button>
          <h3 className="text-[14px] font-semibold text-white">Combina più generatori</h3>
          <p className="text-[12px] text-white/65 leading-snug">Metti i generatori uno sopra l’altro, come i passi di una ricetta. Ogni passo si può rilanciare, regolare, spostare o togliere.</p>
        </div>
      )}
      {/* impostazioni */}
      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1">
          <span className="text-[11px] font-black uppercase tracking-widest text-white/60">Formato</span>
          <select value={imp.formato} onChange={e => setImp({ ...imp, formato: e.target.value })}
            className="w-full h-8 bg-white/5 border border-white/10 rounded-xl px-2 text-[11px] focus:outline-none">
            {FORMATI.map(f => <option key={f.id} value={f.id} className="bg-[#141414]">{f.label}</option>)}
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-[11px] font-black uppercase tracking-widest text-white/60">Qualità</span>
          <select value={imp.qualita} onChange={e => setImp({ ...imp, qualita: Number(e.target.value) })}
            className="w-full h-8 bg-white/5 border border-white/10 rounded-xl px-2 text-[11px] focus:outline-none">
            <option value={0.35} className="bg-[#141414]">Bozza (veloce)</option>
            <option value={0.5} className="bg-[#141414]">Normale</option>
            <option value={1} className="bg-[#141414]">Piena (lenta)</option>
          </select>
        </label>
      </div>
      <div>
        <span className="text-[11px] font-black uppercase tracking-widest text-white/60">Tono</span>
        <div className="flex flex-wrap gap-1.5 mt-1">
          {TONES.map(t => (
            <button key={t.id} title={t.label} onClick={() => setImp({ ...imp, tono: t.id, colori: undefined })}
              className={cn('w-7 h-7 rounded-lg border overflow-hidden flex', imp.tono === t.id && !imp.colori ? 'border-accent ring-1 ring-accent' : 'border-white/10')}>
              <span className="flex-1 h-full" style={{ background: t.bg }} /><span className="w-2 h-full" style={{ background: t.ink }} /><span className="w-2 h-full" style={{ background: t.acc }} />
            </button>
          ))}
          <label title="Colori tuoi" className={cn('h-7 px-1.5 rounded-lg border flex items-center gap-1', imp.colori ? 'border-accent' : 'border-white/10')}>
            {[0, 1, 2].map(k => {
              const t = TONES.find(x => x.id === imp.tono) ?? TONES[0]
              const base = imp.colori ?? [t.bg, t.ink, t.acc]
              return <input key={k} type="color" value={base[k]} onChange={e => { const c = base.slice(); c[k] = e.target.value; setImp({ ...imp, colori: c }) }} className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer" />
            })}
          </label>
        </div>
      </div>
      <label className="block space-y-1">
        <span className="text-[11px] font-black uppercase tracking-widest text-white/60">Parole (una per riga, per gli strumenti di testo)</span>
        <textarea value={imp.parole} onChange={e => setImp({ ...imp, parole: e.target.value })} rows={2}
          className="w-full bg-white/5 border border-white/10 rounded-xl px-2 py-1.5 text-[11px] focus:outline-none resize-none" />
      </label>

      {/* l'opera */}
      <div className="relative rounded-2xl overflow-hidden border border-white/10" style={{ background: CHECKER }}>
        {vista ? <img src={vista} alt="anteprima" className="w-full block" /> : <div className="aspect-[4/5]" />}
        {lavoro && <div className="absolute inset-0 flex items-center justify-center bg-black/30"><Loader2 className="w-6 h-6 animate-spin text-white/70" /></div>}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => inserisci(false)} disabled={!ultimo || lavoro} className="h-9 rounded-xl bg-accent text-white text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-1.5 disabled:opacity-40"><Plus className="w-3.5 h-3.5" /> Inserisci</button>
        <button onClick={() => faiVarianti(4)} disabled={!catena.passi.length || lavoro} className="h-9 rounded-xl bg-white/10 text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-1.5 disabled:opacity-40"><Shuffle className="w-3.5 h-3.5" /> 4 varianti</button>
        <button onClick={salva} disabled={!catena.passi.length} className="h-8 rounded-xl bg-white/5 text-[10px] font-bold flex items-center justify-center gap-1.5 disabled:opacity-40"><Save className="w-3.5 h-3.5" /> Salva ricetta</button>
        <div className="flex gap-2">
          <button onClick={scarica} disabled={!ultimo} title="Scarica PNG" className="flex-1 h-8 rounded-xl bg-white/5 flex items-center justify-center disabled:opacity-40"><Download className="w-3.5 h-3.5" /></button>
          <button onClick={() => inserisci(true)} disabled={!ultimo} title="Inserisci senza fondo" className="flex-1 h-8 rounded-xl bg-white/5 text-[11px] font-bold disabled:opacity-40">senza fondo</button>
          <button onClick={svuota} title="Ricomincia" className="flex-1 h-8 rounded-xl bg-white/5 flex items-center justify-center"><Trash2 className="w-3.5 h-3.5" /></button>
        </div>
      </div>

      {varianti.length > 0 && (
        <div>
          <p className="text-[11px] font-black uppercase tracking-widest text-white/60 mb-2">Varianti: scegline una</p>
          <div className="grid grid-cols-4 gap-1.5">
            {varianti.map((v, k) => <button key={k} onClick={() => prendiVariante(k)} className="rounded-lg overflow-hidden border border-white/10 hover:border-accent"><img src={v.url} alt="" className="w-full block" /></button>)}
          </div>
        </div>
      )}

      {/* i passi */}
      {catena.passi.length > 0 && (
        <div className="space-y-1">
          <p className="text-[11px] font-black uppercase tracking-widest text-white/60">Passi</p>
          {catena.passi.map((p, i) => (
            <div key={i} className={cn('flex items-center gap-1 rounded-xl px-2 py-1 border text-[11px]', scelto === i ? 'border-accent/50 bg-accent/10' : 'border-white/5 bg-white/[0.03]')}>
              <button onClick={() => setScelto(scelto === i ? null : i)} className="flex-1 text-left truncate">{i + 1}. {nomeStrumento(p.tool)}</button>
              <button onClick={() => sposta(i, -1)} title="Su" className="p-1 text-white/60 hover:text-white"><ArrowUp className="w-3 h-3" /></button>
              <button onClick={() => sposta(i, 1)} title="Giù" className="p-1 text-white/60 hover:text-white"><ArrowDown className="w-3 h-3" /></button>
              <button onClick={() => rilancia(i)} title="Rilancia il caso" className="p-1 text-white/60 hover:text-white"><Dices className="w-3 h-3" /></button>
              <button onClick={() => cambiaPasso(i, null)} title="Togli" className="p-1 text-white/60 hover:text-red-400"><X className="w-3 h-3" /></button>
            </div>
          ))}
          {passoScelto && scelto !== null && <Parametri passo={passoScelto} onChange={p => cambiaPasso(scelto, p)} />}
        </div>
      )}

      {/* gli strumenti */}
      <div className="space-y-2">
        <p className="text-[11px] font-black uppercase tracking-widest text-white/60">Aggiungi un passo</p>
        <p className="text-[12px] text-white/65 leading-snug">Apri un gruppo e clicca uno strumento: disegna sopra quello che c’è già. I pulsanti tratteggiati per ora non si possono usare: cliccali per sapere cosa serve.</p>
        {avviso && (
          <div role="status" className="rounded-xl border border-amber-300/30 bg-amber-300/10 px-3 py-2.5 text-[12px] leading-snug text-amber-100 flex gap-2">
            <span className="flex-1"><b>{avviso.nome}</b>: {avviso.perche}</span>
            <button onClick={() => setAvviso(null)} aria-label="Chiudi l’avviso" className="text-amber-100/70 hover:text-white"><X className="w-3.5 h-3.5" /></button>
          </div>
        )}
        {gruppi.map(g => (
          <div key={g.nature} className="rounded-2xl border border-white/8">
            <button onClick={() => setAperto(aperto === g.nature ? null : g.nature)} className="w-full flex items-center justify-between px-3 py-2">
              <span className="text-left"><span className="block text-[10px] font-black uppercase tracking-widest text-white/60">{g.label}</span><span className="block text-[10px] text-white/60">{g.hint}</span></span>
              {aperto === g.nature || q ? <ChevronDown className="w-3 h-3 text-white/60" /> : <ChevronRight className="w-3 h-3 text-white/60" />}
            </button>
            {(aperto === g.nature || q) && (
              <div className="grid grid-cols-2 gap-1.5 px-2 pb-2">
                {g.voci.map(v => (
                  <button key={v.id} onClick={() => { if (ok.has(v.id)) { setAvviso(null); aggiungi(v.id) } else setAvviso({ nome: v.label, perche: cosaServe(v.id) }) }}
                    disabled={lavoro} aria-disabled={!ok.has(v.id)}
                    className={cn('text-left px-2.5 py-2 rounded-lg border text-[12px] transition-colors',
                      ok.has(v.id) ? 'bg-white/[0.06] hover:bg-white/[0.12] border-transparent hover:border-accent/40 text-white/90' : 'bg-transparent border-dashed border-white/15 text-white/50')}>{v.label}</button>
                ))}
              </div>
            )}
          </div>
        ))}
        <div className="rounded-2xl border border-white/8">
          <button onClick={() => setMostraShader(!mostraShader)} className="w-full flex items-center justify-between px-3 py-2 text-[10px] font-black uppercase tracking-widest text-white/60">
            Il tuo shader GLSL {mostraShader ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
          </button>
          {mostraShader && <ShaderMio />}
        </div>
      </div>

      {/* le ricette */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-black uppercase tracking-widest text-white/60">Le mie ricette</p>
          <label className="text-[10px] text-white/65 hover:text-white cursor-pointer flex items-center gap-1"><Upload className="w-3 h-3" /> importa
            <input type="file" accept=".json,application/json" className="hidden" onChange={e => importa(e.target.files?.[0])} />
          </label>
        </div>
        {!ricette.length && <p className="text-[10px] text-white/60">Costruisci una catena di passi e salvala: diventa un modello da rigenerare in varianti sempre nuove.</p>}
        <div className="grid grid-cols-2 gap-2">
          {ricette.map(r => (
            <div key={r.id} className="rounded-xl border border-white/8 overflow-hidden bg-white/[0.02]">
              {r.anteprima ? <img src={r.anteprima} alt="" className="w-full block" /> : <div className="aspect-[4/5] bg-white/5" />}
              <div className="p-1.5 space-y-1">
                <p className="text-[10px] truncate" title={r.nome}>{r.nome}</p>
                <div className="flex gap-1">
                  <button onClick={() => apriRicetta(r, true)} title="Nuova variante" className="flex-1 h-6 rounded-md bg-accent/80 text-[11px] font-bold flex items-center justify-center"><Shuffle className="w-3 h-3" /></button>
                  <button onClick={() => apriRicetta(r, false)} title="Apri così com'è" className="flex-1 h-6 rounded-md bg-white/10 text-[11px]">apri</button>
                  <button onClick={() => esporta(r)} title="Esporta" className="h-6 px-1.5 rounded-md bg-white/5"><Download className="w-3 h-3" /></button>
                  <button onClick={() => { togliRicetta(r.id); setRicette(ricetteMie()) }} title="Elimina" className="h-6 px-1.5 rounded-md bg-white/5 hover:text-red-400"><Trash2 className="w-3 h-3" /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/** nomi semplici per le regolazioni dei passi (le chiavi sono quelle dei generatori) */
const NOMI_REGOLAZIONI: Record<string, string> = {
  x: 'Da sinistra', y: "Dall'alto", cx: 'Centro, da sinistra', cy: "Centro, dall'alto", dx: 'Sposta in orizzontale', dy: 'Sposta in verticale',
  size: 'Grandezza', scala: 'Grandezza', scale: 'Grandezza', zoom: 'Ingrandimento', rot: 'Rotazione', ang: 'Angolo', angolo: 'Angolo', angle: 'Angolo',
  alpha: 'Opacità', blend: 'Fusione', colore: 'Colore', color: 'Colore', fondoColore: 'Colore del fondo', accento: 'Colore di risalto',
  stroke: 'Spessore del tratto', spessore: 'Spessore', peso: 'Spessore', weight: 'Spessore', width: 'Larghezza', height: 'Altezza',
  passi: 'Quante copie', n: 'Quanti', N: 'Quanti', densita: 'Fittezza', freq: 'Frequenza', forza: 'Forza', amount: 'Intensità', energia: 'Energia',
  seme: 'Caso', seed: 'Caso', shape: 'Forma', forma: 'Forma', fill: 'Pieno', chiuso: 'Chiuso', modo: 'Modo', mode: 'Modo', tipo: 'Tipo', type: 'Tipo',
  look: 'Aspetto', variant: 'Variante', text: 'Testo', testo: 'Testo', soglia: 'Soglia', bagliore: 'Bagliore', luce: 'Luce', fade: 'Dissolvenza',
  profondita: 'Profondità', prospettiva: 'Prospettiva', giro: 'Giri', spicchi: 'Spicchi', taper: 'Assottiglia le punte', edge: 'Bordo', tutta: 'Su tutto il foglio',
}
const nomeRegolazione = (k: string) => NOMI_REGOLAZIONI[k] ?? (k.charAt(0).toUpperCase() + k.slice(1)).replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().replace(/^./, c => c.toUpperCase())
/** i modi di fusione, con un nome che si capisce */
const FUSIONI: readonly (readonly [string, string])[] = [
  ['source-over', 'Normale'], ['multiply', 'Moltiplica (scurisce)'], ['screen', 'Scherma (schiarisce)'], ['overlay', 'Sovrapponi'],
  ['soft-light', 'Luce morbida'], ['hard-light', 'Luce forte'], ['darken', 'Solo il più scuro'], ['lighten', 'Solo il più chiaro'],
  ['color-dodge', 'Colore brillante'], ['color-burn', 'Colore bruciato'], ['difference', 'Differenza'], ['exclusion', 'Esclusione'],
  ['hue', 'Tinta'], ['saturation', 'Saturazione'], ['color', 'Colore'], ['luminosity', 'Luminosità'], ['lighter', 'Somma la luce'],
]
/** chiavi che sono riferimenti interni, non regolazioni */
const INTERNE = new Set(['perche', 'layer', 'id', 'fonte', 'source', 'code', 'recipe'])

/** i parametri di un passo, regolabili a mano: numeri, colori, scelte, testi */
export function Parametri({ passo, onChange }: { passo: Passo; onChange: (p: Passo) => void }) {
  const [p, setP] = useState(passo.p)
  useEffect(() => setP(passo.p), [passo])
  // i valori di partenza del passo (cambiano solo se cambia lo strumento o il caso), per il ↺
  const chiave = `${passo.tool}:${passo.seme}`
  const [origine, setOrigine] = useState({ chiave, p: passo.p })
  if (origine.chiave !== chiave) setOrigine({ chiave, p: passo.p })
  const t = useRef<ReturnType<typeof setTimeout> | null>(null)
  const metti = (k: string, v: unknown) => {
    const np = { ...p, [k]: v }; setP(np)
    if (t.current) clearTimeout(t.current)
    t.current = setTimeout(() => onChange({ ...passo, p: np }), 250)
  }
  const voci = Object.entries(p).filter(([k, v]) => !INTERNE.has(k) && !k.startsWith('__') && !regolaDi(passo.tool, k, v).nascosta
    && (typeof v === 'number' || typeof v === 'boolean' || (typeof v === 'string' && v.length < 80)))
  const riga = 'flex items-center gap-2 text-[12px]'
  const etichetta = 'w-28 flex-shrink-0 text-white/70 leading-tight'
  const indietro = (k: string, v: unknown) => origine.p[k] !== undefined && JSON.stringify(origine.p[k]) !== JSON.stringify(v)
    ? <button type="button" onClick={e => { e.preventDefault(); metti(k, origine.p[k]) }} aria-label="Rimetti il valore di prima" className="w-5 flex-shrink-0 text-white/60 hover:text-white">↺</button>
    : <span className="w-5 flex-shrink-0" aria-hidden />
  return (
    <div className="rounded-xl border border-accent/20 bg-black/20 p-2 space-y-1.5">
      {typeof p.perche === 'string' && <p className="text-[11px] text-white/65 italic">{p.perche}</p>}
      {voci.length > 0 && <p className="text-[11px] text-white/60">Il disegno si aggiorna da solo. ↺ rimette il valore di prima.</p>}
      {!voci.length && <p className="text-[11px] text-white/60">Questo passo non ha regolazioni: cambia il suo seme.</p>}
      {voci.map(([k, v]) => {
        const r = regolaDi(passo.tool, k, v), nome = r.nome ?? nomeRegolazione(k)
        if (typeof v === 'boolean') return <label key={k} data-chiave={k} data-valore={String(v)} className={riga}><input type="checkbox" checked={v} onChange={e => metti(k, e.target.checked)} /> <span className="flex-1">{nome}</span>{indietro(k, v)}</label>
        const scelte = k === 'blend' && typeof v === 'string' ? FUSIONI : r.scelte
        if (scelte) {
          const tutte = scelte.some(([id]) => id === v) ? scelte : [[v as string, String(v)] as const, ...scelte]
          return (
            <label key={k} data-chiave={k} data-valore={String(v)} className={riga}><span className={etichetta}>{nome}</span>
              <select value={String(v)} aria-label={nome} onChange={e => { const x = tutte.find(([id]) => String(id) === e.target.value)?.[0]; metti(k, x ?? e.target.value) }}
                className="flex-1 min-w-0 bg-white/5 border border-white/10 rounded px-1.5 py-1">
                {tutte.map(([id, n]) => <option key={String(id)} value={String(id)} className="bg-[#141414]">{n}</option>)}
              </select>{indietro(k, v)}</label>
          )
        }
        if (r.seme) return (
          <div key={k} data-chiave={k} data-valore={String(v)} className={riga}><span className={etichetta}>{nome}</span>
            <div className="flex-1 min-w-0"><Seme piccolo valore={v as number} onChange={n => metti(k, n)} etichetta={nome} /></div>{indietro(k, v)}</div>
        )
        if (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) return <label key={k} data-chiave={k} data-valore={String(v)} className={riga}><span className={etichetta}>{nome}</span><input type="color" value={v} aria-label={nome} onChange={e => metti(k, e.target.value)} className="w-8 h-6 bg-transparent" /><span className="flex-1" />{indietro(k, v)}</label>
        if (typeof v === 'string') return <label key={k} data-chiave={k} data-valore={String(v)} className={riga}><span className={etichetta}>{nome}</span><input value={v} aria-label={nome} onChange={e => metti(k, e.target.value)} className="flex-1 min-w-0 bg-white/5 border border-white/10 rounded px-1.5 py-1" />{indietro(k, v)}</label>
        const n = v as number
        // l'intervallo del cursore: quello della regola, o calcolato dal valore di partenza (così non scappa mentre lo muovi)
        const o = typeof origine.p[k] === 'number' ? origine.p[k] as number : n
        const intero = Number.isInteger(o) && Math.abs(o) > 1
        const [min0, max0] = r.min !== undefined && r.max !== undefined ? [r.min, r.max]
          : o >= 0 && o <= 1 && !intero ? [0, 1] : o < 0 && o >= -1 ? [-1, 1] : intero ? [0, Math.max(10, Math.ceil(Math.abs(o) * 2.5))] : [Math.min(0, o * 2.5), Math.max(1, Math.abs(o) * 2.5)]
        const min = Math.min(min0, n), max = Math.max(max0, n)
        const passoCursore = intero ? 1 : (max - min) / 200
        return (
          <label key={k} data-chiave={k} data-valore={String(v)} className={riga}>
            <span className={etichetta}>{nome}</span>
            <input type="range" min={min} max={max} step={passoCursore} value={n} onChange={e => metti(k, intero ? Math.round(Number(e.target.value)) : Number(e.target.value))} aria-label={nome} className="flex-1 min-w-0 accent-[var(--color-accent)]" />
            <span className="w-11 flex-shrink-0 text-right text-white/70 tabular-nums">{intero ? n : Math.abs(n) >= 10 ? n.toFixed(0) : n.toFixed(Math.abs(n) < 0.1 && n !== 0 ? 3 : 2)}</span>
            {indietro(k, v)}
          </label>
        )
      })}
    </div>
  )
}

function ShaderMio() {
  const [nome, setNome] = useState('mio shader')
  const [code, setCode] = useState('void mainImage(out vec4 o, in vec2 f){\n  vec2 u = f / iResolution.xy;\n  o = vec4(u, 0.5 + 0.5 * sin(iTime + u_seed * 6.28), 1.0);\n}')
  const [fatto, setFatto] = useState(false)
  return (
    <div className="px-3 pb-3 space-y-1.5">
      <p className="text-[10px] text-white/60 leading-snug">Incolla uno shader di frammento (stile Shadertoy o con u_time e u_resolution). Lo usa lo strumento «Shader».</p>
      <input value={nome} onChange={e => setNome(e.target.value)} className="w-full bg-white/5 rounded-lg px-2 py-1 text-[11px]" />
      <textarea value={code} onChange={e => { setCode(e.target.value); setFatto(false) }} rows={7} spellCheck={false} className="w-full bg-black/40 rounded-lg px-2 py-1.5 text-[10px] font-mono resize-y" />
      <button onClick={() => { salvaShader(nome, code); setFatto(true) }} className="w-full h-7 rounded-lg bg-white/10 text-[10px] font-bold">{fatto ? 'Salvato ✓' : 'Salva shader'}</button>
    </div>
  )
}
