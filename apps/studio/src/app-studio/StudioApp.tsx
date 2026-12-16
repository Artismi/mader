'use client'

/**
 * Creative OS Studio: l'editor di Creative OS da solo, per chi lo usa. Niente account, niente rete,
 * niente città: i progetti stanno nel browser (o nell'app desktop) e si portano via come file.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { SidebarProvider, useSidebar } from '@/components/layout/SidebarContext'
import { CanvasErrorBoundary } from '@/components/studio/canvas-error-boundary'
import { esporta, importa, progetti, salva, togli, type Progetto } from './archivio'
import { Benvenuto } from './Benvenuto'

// i caratteri stanno dentro l'app: l'editor costruisce i fogli dai file locali invece di chiederli a Google/Fontshare
if (typeof window !== 'undefined') window.__cosCaratteri = { indice: '/offline/caratteri/indice.json', script: '/caratteri-offline.js' }

const CreativeStudio = dynamic(() => import('@/components/studio/creative-studio').then(m => m.CreativeStudio), {
  ssr: false,
  loading: () => <Avvio />,
})

function Avvio() {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-3 bg-[#0d0d0d]">
      <div className="w-10 h-10 rounded-2xl bg-accent/80 animate-pulse" />
      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30">Creative OS Studio</p>
    </div>
  )
}

function Studio() {
  const [lista, setLista] = useState<Progetto[] | null>(null)
  const [menu, setMenu] = useState(false)
  const ultimo = useRef<string | null>(null)
  const { aiCommand, aiCommands, clearAiCommands, setCanvasSnapshot } = useSidebar()

  useEffect(() => { progetti().then(setLista).catch(() => setLista([])) }, [])
  // sul web, il service worker tiene in cache app, caratteri e modelli: dalla seconda apertura funziona senza rete
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator) || !location.protocol.startsWith('http')) return
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  }, [])

  const onSave = useCallback(async (d: { id: string | null; name: string; clientId: string | null; canvasState: string; thumbnail?: string | null }) => {
    const p = await salva(d)
    ultimo.current = p.id
    setLista(xs => [p, ...(xs ?? []).filter(x => x.id !== p.id)])
    return p.id
  }, [])
  const onDelete = useCallback(async (id: string) => {
    await togli(id)
    setLista(xs => (xs ?? []).filter(x => x.id !== id))
  }, [])

  async function daFile(f?: File | null) {
    setMenu(false)
    if (!f) return
    const p = await importa(f)
    if (!p) { alert('Questo file non è un progetto di Creative OS Studio (.cosproj).'); return }
    setLista(xs => [p, ...(xs ?? [])])
    alert(`«${p.name}» importato: lo trovi nell'elenco dei progetti in alto.`)
  }
  function aFile() {
    setMenu(false)
    const p = lista?.find(x => x.id === ultimo.current) ?? lista?.[0]
    if (!p) { alert('Salva prima il progetto (Ctrl+S).'); return }
    esporta(p)
  }

  if (!lista) return <Avvio />
  return (
    <div className="h-full w-full relative overflow-hidden">
      <CanvasErrorBoundary>
        <CreativeStudio
          clients={[]}
          designProjects={lista}
          imageUrlQueue={null}
          onSaveProject={onSave}
          onDeleteProject={onDelete}
          onClientChange={() => {}}
          onAICommand={aiCommand}
          aiCommands={aiCommands}
          onClearAICommands={clearAiCommands}
          onCanvasSnapshot={setCanvasSnapshot}
        />
      </CanvasErrorBoundary>
      <Benvenuto />
      <div className="absolute left-3 bottom-2 z-[300]">
        {menu && (
          <div className="mb-2 w-72 bg-[#161616] border border-white/12 rounded-xl shadow-2xl py-1 text-[13px] text-white/85">
            <label className="block px-3 py-2.5 hover:bg-white/[0.07] cursor-pointer">Apri un progetto da file…
              <input type="file" accept=".cosproj,application/json" className="hidden" onChange={e => daFile(e.target.files?.[0])} />
            </label>
            <button onClick={aFile} className="w-full text-left px-3 py-2.5 hover:bg-white/[0.07]">Salva il progetto come file…</button>
            <p className="px-3 py-2.5 text-[12px] leading-snug text-white/60 border-t border-white/[0.08]">I progetti si salvano in questo computer. Per portarli su un altro computer, salvali come file (.cosproj) e aprili di là.</p>
          </div>
        )}
        <button onClick={() => setMenu(!menu)} aria-expanded={menu} className="h-7 px-3 rounded-lg bg-[#1a1a1a] border border-white/12 text-[12px] font-medium text-white/80 hover:text-white">File</button>
      </div>
    </div>
  )
}

export function StudioApp() {
  return (
    <div className="h-screen w-screen">
      <SidebarProvider>
        <Studio />
      </SidebarProvider>
    </div>
  )
}
