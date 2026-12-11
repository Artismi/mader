// Cosa fa un corpo, e come si muove per farlo. Il cavallo non è una sagoma ferma: ha articolazioni che piegano in un verso
// solo e fin dove possono (il ginocchio davanti piega indietro, il garretto dietro piega in avanti), un peso che deve
// stare sopra i piedi che appoggiano, un ritmo per camminare, trottare, galoppare. Un'azione è uno scopo detto col corpo
// (brucare: il muso a terra; impennarsi: gli zoccoli davanti in alto, il peso dietro) e il corpo trova da sé come piegarsi
// per raggiungerlo senza cadere. Le pose che ne vengono sono le sagome che il cavallo può assumere: servono a disegnarlo
// mentre fa qualcosa, e a riconoscere, davanti a un'immagine, cosa sta facendo.
import { QUADRUPEDE, tubo, ovale, da, rasterizza, iou, G, type Misure, type Pezzo } from './corpo'
type Pt = [number, number]

// ── le articolazioni: riposo e limiti (radianti; gambe misurate dalla verticale, positivo = il piede va avanti) ─────────
export type Posa = { beccheggio: number; ant: [number, number, number][]; post: [number, number, number][]; collo: number; testa: number; coda: number; alto?: number }
const LIM = { beccheggio: [-1.3, 0.5], a1: [-0.9, 1.4], a2: [0, 2.2], a3: [-0.3, 1.2], p1: [-1.2, 1.0], p2: [-0.2, 2.0], p3: [-0.3, 1.2], collo: [-1.8, 1.45], testa: [-0.7, 1.3], coda: [1.5, 3.7] } as const
export const RIPOSO = (m: Misure): Posa => ({ beccheggio: 0, ant: [[m.ant_ang, 0, 0.1], [m.ant_ang, 0, 0.1]], post: [[m.post_ang - 0.35, 0.4, 0.1], [m.post_ang - 0.35, 0.4, 0.1]], collo: m.collo_ang, testa: m.testa_ang, coda: m.coda_ang })
const cl = (v: number, [a, b]: readonly number[]) => Math.max(a, Math.min(b, v))

/** dove sta ogni cosa del corpo in questa posa (prima di poggiarlo a terra) */
function cinematica(m: Misure, q: Posa) {
  const h = m.busto_h, p = q.beccheggio, R = (v: Pt): Pt => [v[0] * Math.cos(p) - v[1] * Math.sin(p), v[0] * Math.sin(p) + v[1] * Math.cos(p)]
  const giu = (a: number): Pt => [Math.sin(a), Math.cos(a)], piu = (P: Pt, v: Pt, l: number): Pt => [P[0] + v[0] * l, P[1] + v[1] * l]
  const gamba = (top: Pt, [a1, a2, a3]: [number, number, number], ant: boolean) => { const l = m.gamba_l, A1 = a1 - p * 0.6, A2 = ant ? A1 - a2 : A1 + a2, A3 = ant ? A2 + a3 * 0.6 : A2 + a3 * 0.6 - (ant ? 0 : 0.1)
    const g = piu(top, giu(A1), l * 0.5), s = piu(g, giu(A2), l * 0.38), z = piu(s, giu(A3), l * 0.12); return { top, g, s, z } }
  const sp = R([0.38, h * 0.12]), an = R([-0.36, h * 0.12])
  const ant = q.ant.map((a, k) => gamba([sp[0] + (k ? -0.04 : 0), sp[1]], a, true)), post = q.post.map((a, k) => gamba([an[0] + (k ? -0.04 : 0), an[1]], a, false))
  const nb = R([0.38, -h * 0.25]), ac = q.collo + p, nf = da(nb, ac, m.collo_l), at = ac + q.testa + Math.PI / 2 * 0.9, t0 = da(nf, ac, -m.collo_w * 0.2), muso = da(t0, at, m.testa_l)
  const tb = R([-0.5, -h * 0.3]), tf = da(tb, q.coda + p, m.coda_l)
  return { h, p, R, ant, post, nb, nf, ac, at, t0, muso, tb, tf }
}

/** il corpo in posa, poggiato a terra (y = 0 è il suolo; la cosa più bassa lo tocca, salvo un salto) */
export function inPosa(m: Misure, q: Posa) {
  const K = cinematica(m, q), piedi = [...K.ant, ...K.post].map(g => g.z), ventre = [0, 1, 2, 3, 4, 5, 6, 7].map(k => K.R([Math.cos(k / 8 * Math.PI * 2) * 0.52, Math.sin(k / 8 * Math.PI * 2) * K.h / 2]))
  const basso = Math.max(...piedi.map(z => z[1] + m.gamba_w * 0.5), ...ventre.map(v => v[1]), K.muso[1] + m.testa_w * 0.3), dy = -basso - (q.alto ?? 0)
  const su = (P: Pt): Pt => [P[0], P[1] + dy]
  // il baricentro: il busto pesa più di tutto, poi collo e testa (avanti), le gambe poco
  const pesi: [Pt, number][] = [[[0, 0], 6], [[(K.nb[0] + K.nf[0]) / 2, (K.nb[1] + K.nf[1]) / 2], 1.2], [[(K.t0[0] + K.muso[0]) / 2, (K.t0[1] + K.muso[1]) / 2], 0.8], ...[...K.ant, ...K.post].map(g => [g.g, 0.4] as [Pt, number])]
  const W = pesi.reduce((s, [, w]) => s + w, 0), bari: Pt = su([pesi.reduce((s, [c, w]) => s + c[0] * w, 0) / W, pesi.reduce((s, [c, w]) => s + c[1] * w, 0) / W])
  return { K, dy, su, piedi: piedi.map(su), ginocchia: [...K.ant, ...K.post].flatMap(g => [su(g.g), su(g.s)]), ventre: ventre.map(su), muso: su(K.muso), centro: su([0, 0]), bari, coda: su(K.tf) }
}

/** le parti da disegnare (come in corpo.ts, ma ogni gamba coi suoi tre pezzi piegati) */
export function pezziInPosa(m: Misure, q: Posa): Pezzo[] {
  const I = inPosa(m, q), K = I.K, s = I.su, P: Pezzo[] = []
  const gamba = (g: { top: Pt; g: Pt; s: Pt; z: Pt }, ant: boolean, dietro: boolean, nome: string) => {
    P.push({ nome: nome + (ant ? ' (braccio)' : ' (coscia)'), poli: tubo(s(g.top), s(g.g), m.gamba_w * (ant ? 1.9 : 2.3), m.gamba_w * 1.1), dietro, asse: [s(g.top), s(g.g)], r: m.gamba_w })
    P.push({ nome: nome + ' (stinco)', poli: tubo(s(g.g), s(g.s), m.gamba_w * 1.05, m.gamba_w * 0.85), dietro, asse: [s(g.g), s(g.s)], r: m.gamba_w * 0.5 })
    P.push({ nome: nome + ' (pastorale)', poli: tubo(s(g.s), s(g.z), m.gamba_w * 0.8, m.gamba_w * 1.2, 4), dietro, segni: [[s([g.z[0] - 0.04, g.z[1] + 0.02]), s([g.z[0] + 0.05, g.z[1] + 0.02])]], asse: [s(g.s), s(g.z)], r: m.gamba_w * 0.45 }) }
  gamba(K.ant[1], true, true, 'zampa anteriore lontana'); gamba(K.post[1], false, true, 'zampa posteriore lontana')
  P.push({ nome: 'coda', poli: tubo(s(K.tb), s(K.tf), 0.09, 0.05), dietro: true, segni: Array.from({ length: 7 }, (_, k) => { const p0 = da(s(K.tb), K.p + q.coda, m.coda_l * (0.3 + k * 0.1)); return [p0, da(p0, K.p + q.coda + 0.3, m.coda_l * 0.25)] }), asse: [s(K.tb), s(K.tf)], r: 0.04 })
  P.push({ nome: 'busto', poli: ovale(s([0, 0]), 0.52, K.h / 2, K.p, 32), segni: [ovale(s(K.R([0.33, -0.02])), 0.17, K.h * 0.38, 0.4 + K.p, 14).slice(2, 11), ovale(s(K.R([-0.33, -0.04])), 0.2, K.h * 0.42, -0.3 + K.p, 14).slice(2, 11)], asse: [s(K.R([-0.5, 0])), s(K.R([0.5, 0]))], r: K.h / 2 })
  gamba(K.ant[0], true, false, 'zampa anteriore'); gamba(K.post[0], false, false, 'zampa posteriore')
  const crin: Pt[][] = Array.from({ length: Math.round(m.criniera * 14) }, (_, k) => { const p0 = da(s([K.nb[0] - 0.03, K.nb[1] - m.collo_w * 0.4]), K.ac, m.collo_l * k / 14); return [p0, da(p0, K.ac - 2.3, 0.06 + 0.05 * Math.sin(k))] })
  P.push({ nome: 'collo', poli: tubo(s(K.nb), s(K.nf), m.collo_w * 1.5, m.collo_w), segni: crin, asse: [s(K.nb), s(K.nf)], r: m.collo_w / 2 })
  const t0 = s(K.t0), mu = s(K.muso), occhio = da(t0, K.at, m.testa_l * 0.28), sopra = da(occhio, K.at - Math.PI / 2, m.testa_w * 0.18), naso = da(t0, K.at, m.testa_l * 0.88)
  P.push({ nome: 'testa', poli: tubo(t0, mu, m.testa_w, m.testa_w * 0.62, 8), segni: [ovale(sopra, 0.022, 0.014, K.at, 10), ovale(da(naso, K.at - Math.PI / 2, m.testa_w * 0.12), 0.016, 0.012, K.at, 8), [da(mu, K.at + 1.9, m.testa_w * 0.2), da(mu, K.at + 2.6, m.testa_w * 0.35)]], asse: [t0, mu], r: m.testa_w / 2 })
  for (const k of [0, 1]) { const base = da(t0, K.at - Math.PI / 2 - 0.2, m.testa_w * 0.45), punta = da(base, K.ac - 0.3 - k * 0.25, m.orecchie * 1.4); P.push({ nome: k ? 'orecchio lontano' : 'orecchio', poli: [da(base, K.at, -0.025), punta, da(base, K.at, 0.025)], dietro: !!k }) }
  return P
}

// ── le azioni: scopi detti col corpo, e le andature come ritmi ───────────────────────────────────────────────────────
type Stato = ReturnType<typeof inPosa>
/** chi appoggia: [anteriore, anteriore lontana, posteriore, posteriore lontana] */
const aTerra = (S: Stato, quali: number[], m: Misure) => quali.reduce((c, k) => c + (S.piedi[k][1] + m.gamba_w * 0.5) ** 2 * 40, 0)
const inEquilibrio = (S: Stato, quali: number[]) => { const xs = quali.map(k => S.piedi[k][0]), a = Math.min(...xs) - 0.05, b = Math.max(...xs) + 0.05; return S.bari[0] < a ? (a - S.bari[0]) ** 2 * 30 : S.bari[0] > b ? (S.bari[0] - b) ** 2 * 30 : 0 }
export type Azione = { nome: string; /** se può stare col corpo a terra */ giu?: boolean; verbi: string[]; scopo?: (S: Stato, m: Misure, q: Posa) => number; inAria?: number; andatura?: { fasi: [number, number, number, number]; appoggio: number; ampiezza: number; volo?: number } }
// (queste sono conoscenze sul corpo e sul mondo — l'erba sta a terra, chi s'impenna sta sulle zampe di dietro — scritte qui
// come primo sapere; l'enciclopedia le darà dal testo delle voci)
export const AZIONI: Azione[] = [
  { nome: 'stare', verbi: ['stare', 'riposare', 'aspettare'], scopo: (S, m) => aTerra(S, [0, 1, 2, 3], m) + inEquilibrio(S, [0, 1, 2, 3]) },
  { nome: 'brucare', verbi: ['brucare', 'pascolare', 'mangiare', 'bere'], scopo: (S, m) => aTerra(S, [0, 1, 2, 3], m) + (S.muso[1] + 0.02) ** 2 * 60 + inEquilibrio(S, [0, 1, 2, 3]) },
  { nome: 'nitrire', verbi: ['nitrire', 'guardare', 'ascoltare'], scopo: (S, m) => aTerra(S, [0, 1, 2, 3], m) + Math.max(0, S.muso[1] - (S.centro[1] - m.busto_h - 0.4)) ** 2 * 40 + inEquilibrio(S, [0, 1, 2, 3]) },
  { nome: 'impennarsi', verbi: ['impennarsi', 'rizzarsi'], scopo: (S, m) => aTerra(S, [2, 3], m) + [0, 1].reduce((c, k) => c + Math.max(0, S.piedi[k][1] + m.gamba_l * 0.8) ** 2 * 30, 0) + inEquilibrio(S, [2, 3]) * 2 },
  { nome: 'scalciare', verbi: ['scalciare', 'sgroppare', 'tirare calci'], scopo: (S, m) => aTerra(S, [0, 1], m) + [2, 3].reduce((c, k) => c + Math.max(0, S.piedi[k][1] + m.gamba_l * 0.5) ** 2 * 30 + Math.max(0, S.piedi[k][0] + 0.75) ** 2 * 20, 0) + inEquilibrio(S, [0, 1]) * 2 },
  { nome: 'sdraiarsi', giu: true, verbi: ['sdraiarsi', 'coricarsi', 'dormire'], scopo: (S, m) => (S.centro[1] + m.busto_h * 0.55) ** 2 * 50 },
  { nome: 'camminare', verbi: ['camminare', 'andare', 'passeggiare'], andatura: { fasi: [0.25, 0.75, 0, 0.5], appoggio: 0.62, ampiezza: 0.35 } },
  { nome: 'trottare', verbi: ['trottare'], andatura: { fasi: [0.5, 0, 0, 0.5], appoggio: 0.5, ampiezza: 0.5 } },
  { nome: 'galoppare', verbi: ['galoppare', 'correre', 'fuggire'], andatura: { fasi: [0.45, 0.55, 0, 0.1], appoggio: 0.38, ampiezza: 0.75, volo: 0.12 } },
  { nome: 'saltare', verbi: ['saltare', 'superare'], inAria: 0.35, scopo: (S, m, q) => [0, 1].reduce((c, k) => c + (q.ant[k][1] < 1.4 ? (1.4 - q.ant[k][1]) ** 2 * 5 : 0), 0) + [2, 3].reduce((c, k) => c + Math.max(0, S.piedi[k][0] + 0.7) ** 2 * 10, 0) + (q.beccheggio + 0.35) ** 2 * 10 },
]

/** il corpo che cerca come fare: si parte dal riposo, si piegano le articolazioni (dentro i loro limiti) finché lo scopo è
 *  raggiunto, pagando un poco ogni piega lontana dal riposo (il corpo fa la cosa nel modo più semplice) */
export function trovaPosa(m: Misure, a: Azione, r: () => number, giri = 900): { q: Posa; costo: number } {
  // più tentativi da partenze diverse (a volte bisogna piegare molto prima che lo scopo si avvicini): si tiene il migliore
  let meglio: { q: Posa; costo: number } | null = null
  for (let t = 0; t < 4; t++) { const x = trovaPosaDa(m, a, r, giri, t); if (!meglio || x.costo < meglio.costo) meglio = x }
  return meglio!
}
function trovaPosaDa(m: Misure, a: Azione, r: () => number, giri: number, tentativo: number): { q: Posa; costo: number } {
  const R0 = RIPOSO(m), nat = (q: Posa) => (q.beccheggio ** 2 + [...q.ant, ...q.post].reduce((s, g, k) => s + (g[0] - (k < 2 ? R0.ant[0][0] : R0.post[0][0])) ** 2 * 0.3 + (g[1] - (k < 2 ? 0 : 0.4)) ** 2 * 0.2, 0) + (q.collo - R0.collo) ** 2 * 0.3 + (q.testa - R0.testa) ** 2 * 0.3) * 0.5
  // a terra toccano gli zoccoli: ginocchia e ventre no (salvo chi si sdraia); e piegare il busto costa
  const terra = (S: Stato) => a.giu ? 0 : [...S.ginocchia, ...S.ventre].reduce((c, p) => c + Math.max(0, p[1] + 0.15) ** 2 * 400, 0)
  const costo = (q: Posa) => { const S = inPosa(m, q); return a.scopo!(S, m, q) + nat(q) + terra(S) + q.beccheggio ** 2 * (a.giu ? 0 : 0.4) }
  const q0 = JSON.parse(JSON.stringify(R0)) as Posa
  if (tentativo) { q0.beccheggio = cl((r() - 0.5) * 1.2, LIM.beccheggio); for (const g of q0.ant) { g[0] = cl(g[0] + (r() - 0.5) * 1.6, LIM.a1); g[1] = cl(r() * 2.2 * (tentativo / 3), LIM.a2) } for (const g of q0.post) { g[0] = cl(g[0] + (r() - 0.5) * 1.6, LIM.p1); g[1] = cl(r() * 2 * (tentativo / 3), LIM.p2) } q0.collo = cl(q0.collo + (r() - 0.5) * 2, LIM.collo) }
  let best = { q: q0, c: 0 }; best.c = costo(best.q)
  for (let k = 0; k < giri; k++) { const f = 1 - k / giri * 0.85, q = JSON.parse(JSON.stringify(best.q)) as Posa, w = Math.floor(r() * 7), d = (r() - 0.5) * 0.9 * f
    if (w === 0) q.beccheggio = cl(q.beccheggio + d, LIM.beccheggio)
    else if (w <= 2) { const g = q.ant[Math.floor(r() * 2)], j = Math.floor(r() * 3); g[j] = cl(g[j] + d * 1.5, [LIM.a1, LIM.a2, LIM.a3][j]) }
    else if (w <= 4) { const g = q.post[Math.floor(r() * 2)], j = Math.floor(r() * 3); g[j] = cl(g[j] + d * 1.5, [LIM.p1, LIM.p2, LIM.p3][j]) }
    else if (w === 5) { q.collo = cl(q.collo + d, LIM.collo); q.testa = cl(q.testa + (r() - 0.5) * 0.6 * f, LIM.testa) }
    else q.coda = cl(q.coda + d, LIM.coda)
    const c = costo(q); if (c < best.c) best = { q, c } }
  if (a.inAria) best.q.alto = a.inAria
  return { q: best.q, costo: best.c }
}

/** un'andatura a un istante del ciclo (0..1): ogni zampa ha la sua fase; in appoggio il piede va indietro sotto il corpo,
 *  in volo la zampa si piega e torna avanti */
export function passoDi(m: Misure, a: Azione, fase: number): Posa {
  const A = a.andatura!, q = RIPOSO(m)
  const zampa = (k: number, ant: boolean): [number, number, number] => { const ps = ((fase + A.fasi[k]) % 1 + 1) % 1, base = ant ? m.ant_ang : m.post_ang - 0.35
    if (ps < A.appoggio) { const u = ps / A.appoggio; return [base + A.ampiezza * (0.5 - u) * (ant ? 1 : 0.9), ant ? 0.05 : 0.4, 0.15 + 0.3 * u] }
    const u = (ps - A.appoggio) / (1 - A.appoggio), su = Math.sin(Math.PI * u); return [base + A.ampiezza * (u - 0.5) * (ant ? 1.1 : 0.9) + (ant ? 0.25 * su : -0.1 * su), ant ? 1.6 * su * (0.6 + A.ampiezza) : 0.4 + 1.1 * su * (0.5 + A.ampiezza), 0.2 + 0.6 * su] }
  q.ant = [zampa(0, true), zampa(1, true)]; q.post = [zampa(2, false), zampa(3, false)]
  // il corpo segue: il collo oscilla col passo, al galoppo il busto beccheggia e la coda si alza
  q.collo += 0.12 * Math.sin(fase * Math.PI * 4) * A.ampiezza - (A.volo ? 0.25 : 0); q.beccheggio = (A.volo ? 0.12 : 0.03) * Math.sin(fase * Math.PI * 2)
  q.coda = m.coda_ang + A.ampiezza * 0.6; q.alto = A.volo ? Math.max(0, Math.sin(fase * Math.PI * 2 - 1)) * A.volo : 0
  return q
}

/** il repertorio: le sagome che il cavallo può assumere facendo le cose che fa */
export function repertorio(m: Misure, r: () => number, varianti = 2): { azione: string; q: Posa }[] {
  const out: { azione: string; q: Posa }[] = []
  for (const a of AZIONI) { if (a.andatura) for (let k = 0; k < 4 * varianti; k++) out.push({ azione: a.nome, q: passoDi(m, a, k / (4 * varianti)) })
    else for (let k = 0; k < varianti; k++) out.push({ azione: a.nome, q: trovaPosa(m, a, r).q }) }
  return out
}

/** davanti a una sagoma: quale cosa del repertorio la spiega meglio (in che posto, di che grandezza, in che verso), e
 *  quindi cosa sta facendo il cavallo */
export function cosaFa(M: Uint8Array, N: number, m: Misure, rep: { azione: string; q: Posa }[], r: () => number): { azione: string; q: Posa; spiega: number; t: { x: number; y: number; s: number; spec: number }; classifica: [string, number][] } {
  const B = 14, I = G - 2 * B, S = new Uint8Array(G * G); for (let y = 0; y < I; y++) for (let x = 0; x < I; x++) S[(y + B) * G + x + B] = M[Math.floor(y * N / I) * N + Math.floor(x * N / I)]
  let x0 = G, x1 = 0, y0 = G, y1 = 0; for (let i = 0; i < G * G; i++) if (S[i]) { const x = i % G, y = (i / G) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  const voto = (P: Pezzo[], t: any) => { const R = rasterizza(P, t); let a = G, b = 0, c = G, d = 0; for (let i = 0; i < G * G; i++) if (R[i]) { const x = i % G, y = (i / G) | 0; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y) }
    let vu = 0, vok = 0; for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) { const i = y * G + x; if (!R[i]) { vu++; if (!S[i]) vok++ } } return iou(R, S) * (0.55 + 0.45 * (vu ? vok / vu : 1)) }
  const per: Record<string, number> = {}; let best: any = null
  for (const c of rep) { const P = pezziInPosa(m, c.q), xs = P.flatMap(p => p.poli.map(q => q[0])), ys = P.flatMap(p => p.poli.map(q => q[1])), mx0 = Math.min(...xs), mx1 = Math.max(...xs), my0 = Math.min(...ys), my1 = Math.max(...ys)
    for (const spec of [1, -1]) { const s = Math.min((x1 - x0) / (mx1 - mx0), (y1 - y0) / (my1 - my0)); let t = { s, spec, x: (x0 + x1) / 2 - spec * (mx0 + mx1) / 2 * s, y: y1 - my1 * s }, v = voto(P, t)
      for (let k = 0; k < 60; k++) { const f = 1 - k / 60, t2 = { ...t, x: t.x + (r() - 0.5) * 4 * f, y: t.y + (r() - 0.5) * 4 * f, s: t.s * (1 + (r() - 0.5) * 0.16 * f) }, v2 = voto(P, t2); if (v2 > v) { t = t2; v = v2 } }
      per[c.azione] = Math.max(per[c.azione] ?? 0, v); if (!best || v > best.spiega) best = { azione: c.azione, q: c.q, spiega: v, t } } }
  return { ...best, classifica: Object.entries(per).sort((a, b) => b[1] - a[1]) }
}
export { QUADRUPEDE }
