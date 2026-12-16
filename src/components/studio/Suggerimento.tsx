'use client'
/**
 * Suggerimento: al passaggio del mouse (o con il fuoco da tastiera) dopo un attimo compare un riquadro con il nome,
 * a cosa serve, come si usa e il tasto. Sostituisce il `title` del browser, che è piccolo, lento e senza spiegazione.
 * Avvolge un solo elemento figlio senza aggiungere contenitori (il layout non cambia).
 */
import React, { cloneElement, isValidElement, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Voce } from './nomi'

type Lato = 'destra' | 'sopra' | 'sotto' | 'sinistra'
type Props = { voce: Voce; lato?: Lato; children: React.ReactElement; disattivo?: boolean }

const ATTESA = 450

export function Suggerimento({ voce, lato = 'destra', children, disattivo }: Props) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])
  if (!isValidElement(children)) return children
  const figlio = children as React.ReactElement<Record<string, unknown>>

  const apri = (el: HTMLElement) => {
    if (disattivo) return
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      const r = el.getBoundingClientRect()
      const x = lato === 'destra' ? r.right + 10 : lato === 'sinistra' ? r.left - 10 : r.left + r.width / 2
      const y = lato === 'sopra' ? r.top - 10 : lato === 'sotto' ? r.bottom + 10 : r.top + r.height / 2
      setPos({ x, y })
    }, ATTESA)
  }
  const chiudi = () => { if (timer.current) clearTimeout(timer.current); setPos(null) }
  const p = figlio.props as { onMouseEnter?: (e: React.MouseEvent) => void; onMouseLeave?: (e: React.MouseEvent) => void; onFocus?: (e: React.FocusEvent) => void; onBlur?: (e: React.FocusEvent) => void; onMouseDown?: (e: React.MouseEvent) => void }

  const trasla = { destra: 'translate(0,-50%)', sinistra: 'translate(-100%,-50%)', sopra: 'translate(-50%,-100%)', sotto: 'translate(-50%,0)' }[lato]
  return (
    <>
      {cloneElement(figlio, {
        'aria-label': (figlio.props['aria-label'] as string | undefined) ?? voce.nome,
        onMouseEnter: (e: React.MouseEvent) => { p.onMouseEnter?.(e); apri(e.currentTarget as HTMLElement) },
        onMouseLeave: (e: React.MouseEvent) => { p.onMouseLeave?.(e); chiudi() },
        onMouseDown: (e: React.MouseEvent) => { p.onMouseDown?.(e); chiudi() },
        onFocus: (e: React.FocusEvent) => { p.onFocus?.(e); if ((e.currentTarget as HTMLElement).matches(':focus-visible')) apri(e.currentTarget as HTMLElement) },
        onBlur: (e: React.FocusEvent) => { p.onBlur?.(e); chiudi() },
      })}
      {pos && typeof document !== 'undefined' && createPortal(
        <div role="tooltip" className="fixed z-[10000] pointer-events-none max-w-[260px] rounded-xl bg-[#1d1d1f] border border-white/15 shadow-2xl px-3.5 py-2.5"
          style={{ left: Math.max(8, Math.min(pos.x, window.innerWidth - 268)), top: Math.max(8, pos.y), transform: trasla }}>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[13px] font-semibold text-white">{voce.nome}</span>
            {voce.tasto && <kbd className="text-[11px] font-mono text-white/75 bg-white/10 border border-white/15 rounded px-1.5 py-0.5">{voce.tasto}</kbd>}
          </div>
          {voce.serve && <p className="text-[12px] leading-snug text-white/80 mt-1">{voce.serve}</p>}
          {voce.uso && <p className="text-[12px] leading-snug text-violet-200 mt-1.5">{voce.uso}</p>}
        </div>,
        document.body,
      )}
    </>
  )
}
