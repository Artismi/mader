/**
 * Un solo punto per i fogli CSS dei caratteri (Google Fonts, Fontshare).
 *
 * In Creative OS il foglio arriva dalla rete, come sempre. Nello Studio autonomo (apps/studio) i caratteri
 * stanno dentro l'app: la pagina imposta `window.__cosCaratteri` e qui il foglio si costruisce con i file
 * locali, senza uscire in rete. Una famiglia che in locale non c'è si chiede alla rete (se c'è).
 */

type Indice = { famiglie: Record<string, unknown> }
type Offline = { eCaratteri(u: string): boolean; css(u: string, i: Indice): string; mancanti(u: string, i: Indice): string[] }
declare global {
  interface Window {
    /** impostato dallo Studio autonomo: dove stanno l'indice dei caratteri e il costruttore dei fogli */
    __cosCaratteri?: { indice: string; script: string }
    CaratteriOffline?: Offline
  }
}

let locale: Promise<{ off: Offline; indice: Indice } | null> | null = null
function caratteriLocali() {
  if (locale) return locale
  const cfg = typeof window !== 'undefined' ? window.__cosCaratteri : undefined
  if (!cfg) return (locale = Promise.resolve(null))
  locale = (async () => {
    try {
      if (!window.CaratteriOffline) await new Promise<void>((res, rej) => {
        const s = document.createElement('script')
        s.src = cfg.script; s.onload = () => res(); s.onerror = () => rej(new Error(cfg.script))
        document.head.appendChild(s)
      })
      const indice = await (await fetch(cfg.indice)).json() as Indice
      return window.CaratteriOffline ? { off: window.CaratteriOffline, indice } : null
    } catch { return null }
  })()
  return locale
}

function collegaRete(id: string, href: string): Promise<void> {
  let l = document.getElementById(id) as HTMLLinkElement | null
  if (!l) {
    l = document.createElement('link')
    l.id = id; l.rel = 'stylesheet'; l.href = href
    document.head.appendChild(l)
  }
  if (l.sheet) return Promise.resolve()
  const link = l
  return new Promise(res => {
    link.addEventListener('load', () => res(), { once: true })
    link.addEventListener('error', () => res(), { once: true })
    setTimeout(res, 8000)
  })
}

const fatti = new Map<string, Promise<void>>()
/** aggiunge (una volta per id) il foglio dei caratteri; si risolve quando le regole @font-face sono in pagina */
export function aggiungiFoglioCaratteri(id: string, href: string): Promise<void> {
  if (typeof document === 'undefined') return Promise.resolve()
  if (!fatti.has(id)) fatti.set(id, (async () => {
    const loc = await caratteriLocali()
    if (loc && loc.off.eCaratteri(href)) {
      const st = document.createElement('style')
      st.id = id; st.dataset.caratteri = 'locali'
      st.textContent = loc.off.css(href, loc.indice)
      document.head.appendChild(st)
      // quello che in locale manca si prova a prendere dalla rete (se non c'è, resta il carattere di riserva)
      const via = loc.off.mancanti(href, loc.indice)
      if (via.length && typeof navigator !== 'undefined' && navigator.onLine) {
        const u = new URL(href)
        if (u.host === 'fonts.googleapis.com') {
          const fam = u.searchParams.getAll('family').filter(f => via.includes(f.split(':')[0].replace(/\+/g, ' ').trim()))
          u.searchParams.delete('family'); fam.forEach(f => u.searchParams.append('family', f))
        }
        await collegaRete(id + '-rete', u.toString())
      }
      return
    }
    await collegaRete(id, href)
  })())
  return fatti.get(id)!
}
