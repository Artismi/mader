# Sceglie le voci per i nomi del lessico (+ disambigue risolte in candidati, + voci citate dagli incipit)
# e scrive enciclopedia.json.gz: {fonte, licenza, data, voci: [[titolo, testo, [superficie, indice, ...]]], idx: {parola: [indici]}}
import json, gzip, glob, sys, re, collections
lex = json.load(open(sys.argv[1]))
outp = sys.argv[2]
nomi = sorted(k for k, v in lex['lex'].items() if any(lex['syn'][i][2] == 'n' for i in v))
pages = {}; red = {}; low = collections.defaultdict(list)
for f in sorted(glob.glob('data/pezzo-*.jsonl.gz')):
    for l in gzip.open(f, 'rt', encoding='utf-8'):
        d = json.loads(l); t = d['t']; pages[t] = d
        for r in d.get('r', []): red[r] = t
print('pagine', len(pages), 'redirect', len(red), file=sys.stderr)
for t in list(pages): low[t.lower()].append(t)
for r, t in red.items(): low[r.lower()].append(t)
def trova(titolo):
    for c in (titolo, titolo[:1].upper() + titolo[1:]):
        if c in pages: return c
        if c in red and red[c] in pages: return red[c]
    for c in low.get(titolo.lower(), []):
        if c in pages: return c
    return None
scelte = collections.OrderedDict(); idx = collections.defaultdict(list)
def tieni(t, w=None):
    if t not in scelte: scelte[t] = len(scelte)
    if w is not None and scelte[t] not in idx[w]: idx[w].append(scelte[t])
for w in nomi:
    t = trova(w)
    if not t: continue
    p = pages[t]
    if p.get('d'):
        base = w.lower()
        for ct, desc in p.get('c', []):
            ct2 = trova(ct)
            if not ct2 or pages[ct2].get('d'): continue
            b = ct2.split(' (')[0].lower()
            if b == base or ct.split(' (')[0].lower() == base:
                tieni(ct2, w)
            if len(idx[w]) >= 6: break
    else:
        tieni(t, w)
primo = len(scelte)
# voci citate dagli incipit (nomi comuni: superficie in minuscolo), un livello
cit = collections.Counter()
for t in list(scelte):
    for v, tt in pages[t].get('l', {}).items():
        if v[:1].islower() and not re.match(r'^\d', v):
            c = trova(tt)
            if c and c not in scelte and not pages[c].get('d'): cit[c] += 1
for c, n in cit.most_common():
    tieni(c)
    w = c.split(' (')[0].lower()
    if w not in idx: idx[w].append(scelte[c])
print('voci lessico', primo, 'citate', len(scelte) - primo, file=sys.stderr)
# titoli come chiavi anche per le voci del lessico (es. "equus ferus caballus")
for t, i in scelte.items():
    k = t.lower()
    if k not in idx: idx[k] = [i]
LEXK = set(lex['lex'])
def apostrofo(x):
    # il wikitesto scrive l'elisione in grassetto come L{{'}}occhio: il template sparisce, si rimette l'apostrofo
    def f(m):
        pre, rest = m.group(1), m.group(2)
        w = (pre + rest).lower()
        return pre + "'" + rest if rest.lower() in LEXK and w not in LEXK else m.group(0)
    return re.sub(r"\b(L|l|Un|un|Dell|dell|All|all|Nell|nell|Sull|sull|Dall|dall|D|d)([aeiouàèéìòùh][a-zàèéìòù]+)", f, x)
def corto(x, n):
    if len(x) <= n: return x
    cut = x[:n]; k = cut.rfind('. ')
    return cut[:k + 1] if k > 100 else cut
voci = []
for t, i in scelte.items():
    p = pages[t]; x = corto(apostrofo(p['x']), 700 if i < primo else 320)
    L = []
    for v, tt in p.get('l', {}).items():
        if v not in x: continue
        c = trova(tt)
        if c in scelte: L += [v, scelte[c]]
    voci.append([t, x, L] if L else [t, x])
out = {'fonte': 'Wikipedia in lingua italiana, incipit delle voci (dump CirrusSearch itwiki 2026-12-06)', 'licenza': 'CC BY-SA 4.0 — testo degli autori di Wikipedia, https://it.wikipedia.org; adattato (troncato, ripulito dal wikitesto)', 'data': '2026-12-06', 'voci': voci, 'idx': idx}
with gzip.open(outp, 'wt', encoding='utf-8', compresslevel=9) as f: json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
print('nomi del lessico con voce', sum(1 for w in nomi if w in idx), 'di', len(nomi), file=sys.stderr)
