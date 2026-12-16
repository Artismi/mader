/**
 * L'archivio dei progetti di Creative OS Studio: tutto nel browser (IndexedDB), niente server né account.
 * Un progetto si può anche esportare e reimportare come file .cosproj (JSON).
 */
export interface Progetto {
  id: string
  client_id: string | null
  name: string
  canvas_state: string | null
  thumbnail?: string | null
  updated_at: string
  created_at: string
  metadata?: Record<string, unknown>
}

const DB = 'creative-os-studio', STORE = 'progetti'

function apri(): Promise<IDBDatabase> {
  return new Promise((ok, ko) => {
    const r = indexedDB.open(DB, 1)
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE, { keyPath: 'id' }) }
    r.onsuccess = () => ok(r.result)
    r.onerror = () => ko(r.error)
  })
}
async function tx<T>(modo: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await apri()
  return new Promise((ok, ko) => {
    const t = db.transaction(STORE, modo), q = fn(t.objectStore(STORE))
    q.onsuccess = () => ok(q.result)
    q.onerror = () => ko(q.error)
  })
}

export async function progetti(): Promise<Progetto[]> {
  const xs = await tx<Progetto[]>('readonly', s => s.getAll() as IDBRequest<Progetto[]>)
  return xs.sort((a, b) => b.updated_at.localeCompare(a.updated_at))
}
export async function salva(p: { id: string | null; name: string; clientId: string | null; canvasState: string; thumbnail?: string | null }): Promise<Progetto> {
  const ora = new Date().toISOString()
  const prima = p.id ? await tx<Progetto | undefined>('readonly', s => s.get(p.id!) as IDBRequest<Progetto | undefined>) : undefined
  const x: Progetto = {
    id: p.id ?? (crypto.randomUUID?.() ?? `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`),
    client_id: p.clientId, name: p.name || 'Senza titolo', canvas_state: p.canvasState,
    thumbnail: p.thumbnail ?? prima?.thumbnail ?? null, updated_at: ora, created_at: prima?.created_at ?? ora, metadata: prima?.metadata ?? {},
  }
  await tx('readwrite', s => s.put(x))
  return x
}
export async function togli(id: string) { await tx('readwrite', s => s.delete(id)) }

export function esporta(p: Progetto) {
  const blob = new Blob([JSON.stringify({ tipo: 'creative-os-progetto', versione: 1, ...p })], { type: 'application/json' })
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${p.name.replace(/[^\w\- ]+/g, '') || 'progetto'}.cosproj`; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
export async function importa(f: File): Promise<Progetto | null> {
  try {
    const d = JSON.parse(await f.text())
    if (d?.tipo !== 'creative-os-progetto' || typeof d.canvas_state !== 'string') return null
    return await salva({ id: null, name: String(d.name || f.name.replace(/\.cosproj$/, '')), clientId: null, canvasState: d.canvas_state, thumbnail: d.thumbnail })
  } catch { return null }
}
