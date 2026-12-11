/**
 * Chi agisce adesso. Una giornata chiede migliaia di numeri (cosa leggere, che titolo, che nota, che inquadratura, che
 * riga di codice…): ognuno era il caso. Qui ogni numero viene dal cervello di chi sta agendo in quel momento — la sua
 * mano libera (mind/mano-libera.ts), con il contesto della parola su cui lavora e dei suoi bisogni —; quando non agisce
 * nessun abitante agisce Copibolo, l'artista della città, che ha un cervello suo (id 'copibolo').
 *
 * Una pila: `agisce(id, attività, parola, fn)` mette chi agisce in cima finché `fn` non finisce (anche se è asincrona);
 * dentro, chiunque chieda `r()` riceve i numeri di quel cervello. Ogni attività ha i suoi parametri (strumento
 * 'attivita:<nome>'), e impara dall'esito: subito se `agisce` riceve un `esito`, altrimenti a fine giornata con `chiudi`.
 * Il caso vero resta solo come rumore dell'esplorazione (e nella natura: muffa, acqua, materiali, che non lo chiedono qui).
 */
import { manoLiberaPer, registra, statoRegistrato, type StatoAbitante } from './individuo'

type Flusso = { r: () => number; fine: (delta: number) => void }
export interface Sorgente {
  /** il numero: dal cervello di chi è in cima alla pila (o di Copibolo) */
  r: () => number
  /** `fn` la fa `id`: i numeri chiesti dentro vengono dal suo cervello; `esito` (se c'è) dice com'è andata */
  agisce<T>(id: string | null | undefined, attivita: string, parola: string, fn: () => T, esito?: (x: Awaited<T>) => number | null | undefined): T
  /** cosa fa Copibolo quando non agisce nessuno (cambia il contesto dei suoi numeri) */
  copibolo(attivita: string, parola: string): void
  /** l'esito della giornata a chi non l'ha ancora avuto */
  chiudi(delta: number): void
  /** come `agisce`, senza blocco: chi entra agisce finché non chiama `esci` */
  entra(id: string | null | undefined, attivita: string, parola: string): (esito?: number) => void
  /** chi agisce adesso */
  chi(): string
}

/** l'ultima sorgente aperta (la giornata in corso): chi non la riceve per argomento la trova qui */
let attiva: Sorgente | null = null
export const sorgenteAttiva = () => attiva
/** dentro la giornata in corso, `id` agisce finché non chiama l'uscita (fuori da una giornata non fa niente) */
export function entraOra(id: string | null | undefined, attivita: string, parola: string): (esito?: number) => void { return attiva ? attiva.entra(id, attivita, parola) : () => {} }

export const COPIBOLO = 'copibolo'

/** il cervello di Copibolo vive nello stato della città (o dello studio, se la città non c'è ancora) */
export function registraCopibolo(casa: { copibolo?: StatoAbitante; citta?: { copibolo?: StatoAbitante } }, bisogni?: Record<string, number>) {
  const dove = (casa.citta ?? casa) as { copibolo?: StatoAbitante }
  const s = dove.copibolo ??= { bisogni: {} }
  if (bisogni) s.bisogni = bisogni
  if (statoRegistrato(COPIBOLO)?.store !== s) registra(COPIBOLO, s)
  return s
}

export function sorgente(caso: () => number): Sorgente {
  const pila: { id: string; f: Flusso }[] = []
  const aperti: Flusso[] = []
  let base: Flusso | null = null, attivitaBase = 'giornata', parolaBase = ''
  const apri = (id: string, attivita: string, parola: string): Flusso => {
    const f = manoLiberaPer(id, `attivita:${attivita}`, parola, caso) ?? { r: caso, fine: () => {} }
    aperti.push(f); return f
  }
  const r = () => {
    const top = pila[pila.length - 1]
    if (top) return top.f.r()
    base ??= apri(COPIBOLO, attivitaBase, parolaBase)
    return base.r()
  }
  const S: Sorgente = {
    r,
    chi: () => pila[pila.length - 1]?.id ?? COPIBOLO,
    copibolo(attivita, parola) { if (attivita === attivitaBase && parola === parolaBase) return; attivitaBase = attivita; parolaBase = parola; base = null },
    agisce(id, attivita, parola, fn, esito) {
      const chi = id || COPIBOLO
      const f = apri(chi, attivita, parola), voce = { id: chi, f }
      pila.push(voce)
      const togli = () => { const i = pila.lastIndexOf(voce); if (i >= 0) pila.splice(i, 1) }
      const valuta = (x: unknown) => { if (!esito) return; const d = esito(x as never); if (d != null && Number.isFinite(d)) { f.fine(d); const i = aperti.indexOf(f); if (i >= 0) aperti.splice(i, 1) } }
      let x: unknown
      try { x = fn() } catch (e) { togli(); throw e }
      if (x && typeof (x as Promise<unknown>).then === 'function') {
        return (x as Promise<unknown>).then(v => { togli(); valuta(v); return v }, e => { togli(); throw e }) as never
      }
      togli(); valuta(x); return x as never
    },
    entra(id, attivita, parola) {
      const voce = { id: id || COPIBOLO, f: apri(id || COPIBOLO, attivita, parola) }
      pila.push(voce)
      return (esito?: number) => {
        const i = pila.lastIndexOf(voce); if (i >= 0) pila.splice(i, 1)
        if (esito != null && Number.isFinite(esito)) { voce.f.fine(esito); const j = aperti.indexOf(voce.f); if (j >= 0) aperti.splice(j, 1) }
      }
    },
    chiudi(delta) { for (const f of aperti.splice(0)) f.fine(delta); base = null },
  }
  attiva = S
  return S
}
