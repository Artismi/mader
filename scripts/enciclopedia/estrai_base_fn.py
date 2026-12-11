# Legge un pezzo del dump CirrusSearch (json per riga, da stdin) e tiene per ogni voce: titolo, redirect,
# incipit in chiaro (wikitesto ripulito), collegamenti dell'incipit, se è una disambigua (con le righe candidate).
import sys, json, re, gzip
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
