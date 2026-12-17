'use client'

/** il seme di un generatore: si scrive, si sposta di uno o si tira a caso. Lo stesso seme rifà sempre lo stesso disegno */
import React, { useEffect, useState } from 'react'
import { Dices, Minus, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { nuovoSeme } from './motore'

/** un seme scritto a mano: un numero intero da 0 a un miliardo */
const semeValido = (v: string) => { const n = Math.floor(Math.abs(Number(v.replace(/\D/g, '')))); return Number.isFinite(n) ? n % 1e9 : 0 }

/** il seme: si scrive, si sposta di uno o si tira a caso. Lo stesso seme rifà sempre lo stesso disegno */
export function Seme({ valore, onChange, etichetta, piccolo }: { valore: number; onChange: (n: number) => void; etichetta: string; piccolo?: boolean }) {
  const [testo, setTesto] = useState(String(valore))
  useEffect(() => setTesto(String(valore)), [valore])
  const b = cn('rounded-lg bg-white/10 hover:bg-white/15 flex items-center justify-center flex-shrink-0', piccolo ? 'w-7 h-7' : 'w-9 h-9')
  return (
    <div className="flex items-center gap-1.5">
      <button type="button" onClick={() => onChange(Math.max(0, valore - 1))} aria-label={`${etichetta}: uno in meno`} className={b}><Minus className="w-3.5 h-3.5" /></button>
      <input value={testo} inputMode="numeric" aria-label={etichetta}
        onChange={e => { setTesto(e.target.value); if (e.target.value.trim()) onChange(semeValido(e.target.value)) }}
        onBlur={() => setTesto(String(valore))}
        className={cn('flex-1 min-w-0 bg-white/5 border border-white/10 rounded-lg px-2 tabular-nums focus:outline-none focus:border-accent/60', piccolo ? 'h-7 text-[12px]' : 'h-9 text-[13px]')} />
      <button type="button" onClick={() => onChange(valore + 1)} aria-label={`${etichetta}: uno in più`} className={b}><Plus className="w-3.5 h-3.5" /></button>
      <button type="button" onClick={() => onChange(nuovoSeme())} aria-label={`${etichetta}: a caso`} className={b}><Dices className="w-3.5 h-3.5" /></button>
    </div>
  )
}

