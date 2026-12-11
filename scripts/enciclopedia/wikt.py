# Wikizionario it (dump XML bz2 da stdin): per i nomi del lessico tiene le definizioni del sostantivo italiano
# (con l'ambito: [zoologia]), gli aggettivi correlati e gli iperonimi. Scrive dizionario.json.gz.
import sys, json, re, gzip, bz2
import xml.etree.ElementTree as ET
lex = json.load(open(sys.argv[2]))
nomi = set(k for k, v in lex['lex'].items() if any(lex['syn'][i][2] == 'n' for i in v))
NS = '{http://www.mediawiki.org/xml/export-0.11/}'
def tpl(m, parola):
    parts = [p.strip() for p in m.group(1).split('|')]
    n = parts[0].lower()
    if n == 'term': return '[' + ', '.join(p for p in parts[1:] if p and p != 'it') + '] '
    if n == 'taxon': return parts[1] if len(parts) > 1 else ''
    if n == 'pn': return parola
    if n in ('est', 'fig', 'raro', 'spreg', 'dim', 'accr', 'lett', 'pop', 'gerg', 'antiq', 'disus', 'region', 'tosc', 'pl', 'spec pl', 'iron', 'scherz', 'fam', 'volg', 'poet', 'arc', 'tecn'): return '[' + n + '] '
    if n == 'glossa': return '(' + '|'.join(parts[1:]) + ') '
    return ''
def pulisci(s, parola):
    for _ in range(3): s = re.sub(r'\{\{([^{}]*)\}\}', lambda m: tpl(m, parola), s)
    s = re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]', r'\1', s)
    s = re.sub(r"''+", '', s); s = re.sub(r'<[^>]+>', '', s)
    s = re.sub(r'\s+', ' ', s).strip(' ;,')
    return s
def sezione(txt, nome):
    m = re.search(r'\{\{-' + nome + r'-[^}]*\}\}(.*?)(?=\n\{\{-|\n==|\Z)', txt, re.S)
    return m.group(1) if m else ''
out = {}
for ev, el in ET.iterparse(sys.stdin.buffer, events=('end',)):
    if el.tag != NS + 'page': continue
    t = el.findtext(NS + 'title') or ''
    if el.findtext(NS + 'ns') == '0' and t in nomi:
        txt = el.findtext(f'{NS}revision/{NS}text') or ''
        it = re.split(r'\n== *\{\{-(?!it-)', txt.split('{{-it-}}', 1)[1], maxsplit=1)[0] if '{{-it-}}' in txt else ''
        m = re.search(r'\{\{-sost-\|it\}\}(.*?)(?=\n\{\{-(?!sost)|\Z)', it, re.S)
        if m:
            defs = [pulisci(l[1:], t) for l in m.group(1).split('\n') if l.startswith('#') and not l.startswith('#*') and not l.startswith('#:')]
            defs = [d for d in defs if len(d) > 3][:6]
            if defs:
                rec = {'d': defs}
                rel = sezione(it, 'rel')
                agg = re.findall(r'\[\[([^\]|]+)', ' '.join(l for l in rel.split('\n') if 'aggettiv' in l.lower())) if rel else []
                if agg: rec['a'] = agg[:20]
                ip = re.findall(r'\[\[([^\]|]+)', sezione(it, 'iperon'))
                if ip: rec['h'] = ip[:5]
                out[t] = rec
    el.clear()
with gzip.open(sys.argv[1], 'wt', encoding='utf-8', compresslevel=9) as f:
    json.dump({'fonte': 'Wikizionario in lingua italiana (dump itwiktionary 2026-12-01)', 'licenza': 'CC BY-SA 4.0 — autori di Wikizionario, https://it.wiktionary.org', 'voci': out}, f, ensure_ascii=False, separators=(',', ':'))
print('parole', len(out), file=sys.stderr)
