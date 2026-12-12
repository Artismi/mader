/**
 * Il brano di un episodio, nel browser: lo stesso brano intero che gli abitanti hanno composto (suono/opera), rifatto dal
 * suo progetto (è deterministico) e tenuto in memoria. Si ascolta tutto di fila; ogni tavola del carosello porta il suo
 * tratto, che è un pezzo continuo dello stesso brano (non un pezzo a sé).
 */
import { componiOpera, type SpecOpera } from './opera'

const SR = 48000 // quello che il codificatore AAC accetta sempre (suono/video)
const memoria = new Map<string, Promise<{ buf: AudioBuffer; tavole: { da: number; a: number }[] }>>()

export function branoEpisodio(id: string, spec: SpecOpera) {
  let p = memoria.get(id)
  if (!p) {
    p = new Promise(res => setTimeout(res, 0)).then(() => { // lascia che la pagina dica «compongo…» prima di mettersi al lavoro
      const op = componiOpera({ ...spec, sr: SR }), buf = new AudioBuffer({ numberOfChannels: 2, length: op.L.length, sampleRate: op.sr })
      buf.getChannelData(0).set(op.L); buf.getChannelData(1).set(op.R)
      return { buf, tavole: op.tavole }
    })
    p.catch(() => memoria.delete(id))
    memoria.set(id, p); if (memoria.size > 4) memoria.delete(memoria.keys().next().value!)
  }
  return p
}

/** il tratto del brano fra `da` e `a` secondi, con un attacco e un'uscita morbidi (l'ultimo tratto tiene la sua fine) */
export function tratto(buf: AudioBuffer, da: number, a: number): AudioBuffer {
  const i0 = Math.max(0, Math.floor(da * buf.sampleRate)), i1 = Math.min(buf.length, Math.ceil(a * buf.sampleRate)), n = Math.max(1, i1 - i0)
  const out = new AudioBuffer({ numberOfChannels: buf.numberOfChannels, length: n, sampleRate: buf.sampleRate })
  const fin = Math.round(0.03 * buf.sampleRate), fout = i1 >= buf.length ? 0 : Math.round(0.6 * buf.sampleRate)
  for (let c = 0; c < buf.numberOfChannels; c++) { const x = buf.getChannelData(c).subarray(i0, i1), y = out.getChannelData(c); y.set(x)
    if (i0 > 0) for (let i = 0; i < Math.min(fin, n); i++) y[i] *= i / fin
    for (let i = 0; i < Math.min(fout, n); i++) y[n - 1 - i] *= i / fout }
  return out
}
