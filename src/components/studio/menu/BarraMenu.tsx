'use client'

/**
 * Barra dei menù (File · Modifica · Oggetto · …) con sottomenù, e la ricerca dei comandi (Ctrl+K).
 *
 * Ogni voce ha un nome semplice, il tasto (solo se funziona davvero) e una frase «a cosa serve», che si
 * legge in fondo al menù mentre il mouse ci passa sopra. Le voci che ora non si possono usare restano
 * visibili ma spente, e in fondo si legge perché («Seleziona prima un elemento»).
 * Si usa col mouse e con la tastiera: frecce, Invio, Esc.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronRight, Search } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface Voce {
  id: string
  nome: string
  serve?: string
  tasto?: string
  /** false = spenta; il motivo va in `perche` */
  attiva?: boolean
  perche?: string
  /** interruttore: mostra la spunta */
  spuntata?: boolean
  esegui?: () => void
  sotto?: (Voce | '-')[]
}
export interface Menu { nome: string; voci: (Voce | '-')[] }

const attiva = (v: Voce) => v.attiva !== false

/* ═════════ barra ═════════ */
export function BarraMenu({ menu }: { menu: Menu[] }) {
  const [aperto, setAperto] = useState<number | null>(null)
  const bottoni = useRef<(HTMLButtonElement | null)[]>([])
  useEffect(() => {
    if (aperto === null) return
    const fuori = (e: MouseEvent) => {
      const t = e.target as HTMLElement
      if (t.closest('[data-menu-tendina]') || bottoni.current.some(b => b?.contains(t))) return
      setAperto(null)
    }
    window.addEventListener('mousedown', fuori)
    return () => window.removeEventListener('mousedown', fuori)
  }, [aperto])

  return (
    <nav aria-label="Menù" className="flex items-center gap-0.5" role="menubar">
      {menu.map((m, i) => (
        <React.Fragment key={m.nome}>
          <button ref={el => { bottoni.current[i] = el }} role="menuitem" aria-haspopup="menu" aria-expanded={aperto === i}
            onClick={() => setAperto(a => (a === i ? null : i))}
            onMouseEnter={() => { if (aperto !== null && aperto !== i) setAperto(i) }}
            onKeyDown={e => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setAperto(i) }
              if (e.key === 'ArrowRight') { e.preventDefault(); bottoni.current[(i + 1) % menu.length]?.focus(); if (aperto !== null) setAperto((i + 1) % menu.length) }
              if (e.key === 'ArrowLeft') { e.preventDefault(); const j = (i - 1 + menu.length) % menu.length; bottoni.current[j]?.focus(); if (aperto !== null) setAperto(j) }
            }}
            className={cn('h-7 px-2.5 rounded-md text-[13px] transition-colors',
              aperto === i ? 'bg-white/[0.12] text-white' : 'text-white/75 hover:text-white hover:bg-white/[0.06]')}>
            {m.nome}
          </button>
          {aperto === i && bottoni.current[i] && (
            <Tendina voci={m.voci} ancora={bottoni.current[i]!.getBoundingClientRect()} lato="sotto"
              chiudi={() => setAperto(null)} torna={() => bottoni.current[i]?.focus()} />
          )}
        </React.Fragment>
      ))}
    </nav>
  )
}

/* ═════════ tendina (anche dei sottomenù) ═════════ */
function Tendina({ voci, ancora, lato, chiudi, torna, livello = 0 }: {
  voci: (Voce | '-')[]; ancora: DOMRect; lato: 'sotto' | 'destra'; chiudi: () => void; torna?: () => void; livello?: number
}) {
  const [sopra, setSopra] = useState<number | null>(null)   // voce sotto il mouse o la tastiera
  const [sottoAperto, setSottoAperto] = useState<number | null>(null)
  const righe = useRef<(HTMLButtonElement | null)[]>([])
  const box = useRef<HTMLDivElement | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [pos, setPos] = useState<{ left: number; top: number }>(() =>
    lato === 'sotto' ? { left: ancora.left, top: ancora.bottom + 4 } : { left: ancora.right + 2, top: ancora.top - 6 })

  // dentro lo schermo
  useEffect(() => {
    const el = box.current; if (!el) return
    const r = el.getBoundingClientRect()
    let { left, top } = pos
    if (r.right > window.innerWidth - 8) left = lato === 'destra' ? ancora.left - r.width - 2 : window.innerWidth - r.width - 8
    if (r.bottom > window.innerHeight - 8) top = Math.max(8, window.innerHeight - r.height - 8)
    if (left !== pos.left || top !== pos.top) setPos({ left, top })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (livello === 0) righe.current.find(Boolean)?.focus() }, [livello])

  const indici = voci.map((v, i) => (v === '-' ? -1 : i)).filter(i => i >= 0)
  const muovi = (da: number, d: 1 | -1) => {
    const k = indici.indexOf(da); const j = indici[(k + d + indici.length) % indici.length]
    righe.current[j]?.focus(); setSopra(j)
  }
  const usa = (v: Voce, i: number) => {
    if (!attiva(v)) return
    if (v.sotto) { setSottoAperto(i); return }
    chiudi(); v.esegui?.()
  }
  const info = sopra !== null && voci[sopra] !== '-' ? voci[sopra] as Voce : null

  return createPortal(
    <div ref={box} data-menu-tendina role="menu" style={{ left: pos.left, top: pos.top }}
      className="fixed z-[10000] min-w-[260px] max-w-[320px] bg-[#161616] border border-white/12 rounded-xl shadow-2xl py-1.5"
      onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); chiudi(); torna?.() } }}>
      {voci.map((v, i) => v === '-' ? <div key={`s${i}`} className="h-px bg-white/[0.08] my-1.5 mx-2" role="separator" /> : (
        <div key={v.id} className="relative px-1.5">
          <button ref={el => { righe.current[i] = el }} role="menuitem" aria-disabled={!attiva(v)} aria-haspopup={v.sotto ? 'menu' : undefined}
            aria-expanded={v.sotto ? sottoAperto === i : undefined}
            onMouseEnter={() => {
              setSopra(i)
              if (timer.current) clearTimeout(timer.current)
              timer.current = setTimeout(() => setSottoAperto(v.sotto && attiva(v) ? i : null), v.sotto ? 120 : 220)
            }}
            onFocus={() => setSopra(i)}
            onClick={() => usa(v, i)}
            onKeyDown={e => {
              if (e.key === 'ArrowDown') { e.preventDefault(); muovi(i, 1) }
              if (e.key === 'ArrowUp') { e.preventDefault(); muovi(i, -1) }
              if (e.key === 'ArrowRight' && v.sotto) { e.preventDefault(); setSottoAperto(i) }
              if (e.key === 'ArrowLeft' && livello > 0) { e.preventDefault(); torna?.() }
              if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); usa(v, i) }
            }}
            className={cn('w-full h-8 px-2.5 rounded-lg flex items-center gap-2 text-left text-[13px] outline-none',
              attiva(v) ? 'text-white/90 hover:bg-white/[0.08] focus-visible:bg-white/[0.08]' : 'text-white/35 cursor-default',
              sottoAperto === i && 'bg-white/[0.08]')}>
            <span className="w-4 flex-shrink-0 flex justify-center">{v.spuntata && <Check className="w-3.5 h-3.5 text-violet-300" />}</span>
            <span className="flex-1 truncate">{v.nome}</span>
            {v.tasto && <kbd className="text-[11px] text-white/55 font-sans tabular-nums">{v.tasto}</kbd>}
            {v.sotto && <ChevronRight className="w-3.5 h-3.5 text-white/55" />}
          </button>
          {v.sotto && sottoAperto === i && righe.current[i] && (
            <Tendina voci={v.sotto} ancora={righe.current[i]!.getBoundingClientRect()} lato="destra" livello={livello + 1}
              chiudi={chiudi} torna={() => { setSottoAperto(null); righe.current[i]?.focus() }} />
          )}
        </div>
      ))}
      {/* a cosa serve la voce sotto il mouse (o perché ora è spenta) */}
      <div className="mt-1.5 mx-1.5 px-2.5 py-2 rounded-lg bg-white/[0.04] min-h-[44px]">
        {info ? (
          <p className="text-[12px] leading-snug text-white/70">
            {!attiva(info) && info.perche ? <span className="text-amber-200">{info.perche}</span> : (info.serve || info.nome)}
          </p>
        ) : <p className="text-[12px] leading-snug text-white/45">Passa sopra una voce per sapere a cosa serve.</p>}
      </div>
    </div>,
    document.body,
  )
}

/* ═════════ cerca un comando ═════════ */
interface Trovata { v: Voce; percorso: string }
function appiattisci(menu: Menu[]): Trovata[] {
  const out: Trovata[] = []
  const giu = (voci: (Voce | '-')[], percorso: string) => voci.forEach(v => {
    if (v === '-') return
    if (v.sotto) giu(v.sotto, `${percorso} ▸ ${v.nome}`)
    else if (v.esegui) out.push({ v, percorso })
  })
  menu.forEach(m => giu(m.voci, m.nome))
  return out
}
const semplice = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

export function CercaComando({ menu, aperto, chiudi }: { menu: Menu[]; aperto: boolean; chiudi: () => void }) {
  const [q, setQ] = useState('')
  const [k, setK] = useState(0)
  const tutte = useMemo(() => appiattisci(menu), [menu])
  const trovate = useMemo(() => {
    const parole = semplice(q).split(/\s+/).filter(Boolean)
    if (!parole.length) return tutte.slice(0, 60)
    // prima chi comincia con le parole cercate, poi chi le contiene nel nome, poi nella spiegazione
    return tutte
      .map(t => {
        const nome = semplice(t.v.nome), resto = semplice(`${t.percorso} ${t.v.serve ?? ''}`)
        if (!parole.every(p => nome.includes(p) || resto.includes(p))) return null
        const punti = (nome.startsWith(parole[0]) ? 4 : 0) + (parole.every(p => nome.includes(p)) ? 2 : 0) + (attiva(t.v) ? 1 : 0)
        return { t, punti }
      })
      .filter((x): x is { t: Trovata; punti: number } => !!x).sort((a, b) => b.punti - a.punti).map(x => x.t).slice(0, 60)
  }, [q, tutte])
  useEffect(() => { if (aperto) { setQ(''); setK(0) } }, [aperto])
  useEffect(() => setK(0), [q])
  if (!aperto) return null
  const usa = (t?: Trovata) => { if (!t || !attiva(t.v)) return; chiudi(); t.v.esegui?.() }
  return createPortal(
    <div className="fixed inset-0 z-[10001] bg-black/50 flex items-start justify-center pt-[12vh]" onMouseDown={e => { if (e.target === e.currentTarget) chiudi() }}>
      <div role="dialog" aria-label="Cerca un comando" className="w-[560px] max-w-[92vw] bg-[#161616] border border-white/12 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center gap-2 px-4 h-14 border-b border-white/[0.08]">
          <Search className="w-4 h-4 text-white/60" />
          <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Cosa vuoi fare? Per esempio: togli lo sfondo, ruota, griglia…"
            onKeyDown={e => {
              if (e.key === 'Escape') chiudi()
              if (e.key === 'ArrowDown') { e.preventDefault(); setK(x => Math.min(trovate.length - 1, x + 1)) }
              if (e.key === 'ArrowUp') { e.preventDefault(); setK(x => Math.max(0, x - 1)) }
              if (e.key === 'Enter') { e.preventDefault(); usa(trovate[k]) }
            }}
            className="flex-1 bg-transparent text-[15px] text-white placeholder:text-white/45 outline-none" />
          <kbd className="text-[11px] text-white/50">Esc</kbd>
        </div>
        <div className="max-h-[52vh] overflow-y-auto py-1.5" role="listbox">
          {!trovate.length && <p className="text-[13px] text-white/60 px-4 py-6 text-center">Nessun comando con queste parole. Prova con un’altra parola.</p>}
          {trovate.map((t, i) => (
            <button key={t.v.id + t.percorso} role="option" aria-selected={i === k} aria-disabled={!attiva(t.v)}
              onMouseEnter={() => setK(i)} onClick={() => usa(t)}
              className={cn('w-full px-4 py-2 flex items-center gap-3 text-left', i === k && 'bg-white/[0.07]', !attiva(t.v) && 'opacity-45')}>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] text-white truncate">{t.v.nome} <span className="text-white/45 text-[12px]">· {t.percorso}</span></p>
                <p className="text-[12px] text-white/60 truncate">{!attiva(t.v) && t.v.perche ? t.v.perche : t.v.serve}</p>
              </div>
              {t.v.tasto && <kbd className="text-[11px] text-white/55">{t.v.tasto}</kbd>}
            </button>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  )
}

/* ═════════ elenco dei tasti ═════════ */
export function ElencoTasti({ aperto, chiudi, gruppi }: { aperto: boolean; chiudi: () => void; gruppi: { nome: string; voci: { nome: string; tasto: string }[] }[] }) {
  if (!aperto) return null
  return createPortal(
    <div className="fixed inset-0 z-[10001] bg-black/55 flex items-center justify-center" onMouseDown={e => { if (e.target === e.currentTarget) chiudi() }}
      onKeyDown={e => { if (e.key === 'Escape') chiudi() }}>
      <div role="dialog" aria-label="Tasti utili" className="w-[720px] max-w-[94vw] max-h-[84vh] overflow-y-auto bg-[#161616] border border-white/12 rounded-2xl shadow-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[18px] font-semibold text-white">Tasti utili</h2>
          <button autoFocus onClick={chiudi} className="h-8 px-3 rounded-lg bg-white/[0.08] text-[13px] text-white hover:bg-white/15">Chiudi</button>
        </div>
        <p className="text-[13px] text-white/65 mb-4">Su Mac, al posto di Ctrl usa ⌘. I tasti delle lettere funzionano quando non stai scrivendo un testo.</p>
        <div className="grid grid-cols-2 gap-x-8 gap-y-5">
          {gruppi.map(g => (
            <div key={g.nome}>
              <p className="text-[13px] font-semibold text-violet-200 mb-1.5">{g.nome}</p>
              {g.voci.map(v => (
                <div key={v.nome} className="flex items-center justify-between py-1 border-b border-white/[0.05]">
                  <span className="text-[13px] text-white/85">{v.nome}</span>
                  <kbd className="text-[12px] text-white/75 bg-white/[0.07] rounded px-1.5 py-0.5">{v.tasto}</kbd>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  )
}
