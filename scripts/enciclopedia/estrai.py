# Legge un pezzo del dump CirrusSearch (json per riga, da stdin) e tiene per ogni voce: titolo, redirect,
# incipit in chiaro (wikitesto ripulito), collegamenti dell'incipit, se è una disambigua (con le righe candidate).
import sys, json, re, gzip
out = gzip.open(sys.argv[1], 'wt', encoding='utf-8')
TA = re.compile(r'\{\{(?:TA|Tutto attaccato|nowrap|lang|Lingue|Sm|M|Sp|Smallcaps)\|(?:[a-z]{2,3}\|)?([^{}|]*)[^{}]*\}\}', re.I)
def strip_templates(s):
    s = TA.sub(r'\1', s)
    for _ in range(8):
        n = re.sub(r'\{\{[^{}]*\}\}', '', s)
        if n == s: break
        s = n
    s = re.sub(r'\{\|.*?\|\}', '', s, flags=re.S)
    return s
def strip_files(s):
    for _ in range(4):
        n = re.sub(r'\[\[(?:File|Immagine|Image|Categoria|Category|Media):(?:[^\[\]]|\[\[[^\[\]]*\]\])*\]\]', '', s, flags=re.I)
        if n == s: break
        s = n
    return s
LINK = re.compile(r'\[\[([^\[\]|#]+)(?:#[^\[\]|]*)?(?:\|([^\[\]]*))?\]\]')
def clean(src, links):
    s = re.sub(r'<!--.*?-->', '', src, flags=re.S)
    s = re.sub(r'<ref[^>]*/>', '', s); s = re.sub(r'<ref[^>]*>.*?</ref>', '', s, flags=re.S)
    s = strip_templates(s); s = strip_files(s)
    s = re.sub(r'<[^>]+>', '', s)
    def lk(m):
        t, v = m.group(1).strip(), (m.group(2) or m.group(1)).strip()
        if v and t: links.append((v, t))
        return v
    s = LINK.sub(lk, s)
    s = re.sub(r'\[https?://\S+\s*([^\]]*)\]', r'\1', s)
    s = s.replace("'''", '').replace("''", '')
    s = '\n'.join(l for l in s.split('\n') if not re.match(r'\s*[*#:;|!{}]', l))
    s = re.sub(r'&nbsp;', ' ', s)
    s = re.sub(r'\(\s*[,;]?\s*\)', '', s); s = re.sub(r'\(\s*[,;]\s*', '(', s)
    s = re.sub(r'\s+', ' ', s).strip()
    s = re.sub(r'\s+([,.;:])', r'\1', s)
    return s
def trim(x, n=700):
    if len(x) <= n: return x
    cut = x[:n]; k = cut.rfind('. ')
    return cut[:k+1] if k > 150 else cut
k = 0
for line in sys.stdin:
    if line.startswith('{"index"'): continue
    try: d = json.loads(line)
    except Exception: continue
    if str(d.get('namespace')) != '0': continue
    src = d.get('source_text') or ''
    title = d.get('title') or ''
    red = [r['title'] for r in d.get('redirect') or [] if r.get('namespace') == 0][:30]
    tpl = d.get('template') or []
    rec = {'t': title}
    if red: rec['r'] = red
    if any(t in ('Template:Disambigua', 'Template:Disambigua2') for t in tpl):
        rec['d'] = 1; cand = []
        for l in src.split('\n'):
            if l.startswith('*') and '[[' in l:
                ls = []; txt = clean(l.lstrip('*'), ls)
                if ls: cand.append([ls[0][1], txt[:160]])
        rec['c'] = cand[:25]
    else:
        lead = re.split(r'\n==', src, maxsplit=1)[0]
        links = []; x = trim(clean(lead, links))
        if len(x) < 20: continue
        rec['x'] = x
        L = {}
        for v, t in links:
            if v in x and v not in L: L[v] = t
        if L: rec['l'] = L
    out.write(json.dumps(rec, ensure_ascii=False) + '\n'); k += 1
out.close()
print('voci', k, file=sys.stderr)
