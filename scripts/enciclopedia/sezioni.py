# Dal dump CirrusSearch (stdin): per le voci in lista (argv[2]) tiene le sezioni che descrivono com'è fatta la cosa
# (Descrizione, Morfologia, Anatomia, Caratteristiche, Aspetto…), ripulite, coi titoli delle sottosezioni come [Testa].
import sys, json, re, gzip, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from estrai_base_fn import clean
titoli = set(l.rstrip('\n') for l in open(sys.argv[2], encoding='utf-8'))
out = gzip.open(sys.argv[1], 'wt', encoding='utf-8')
KEY = re.compile(r'^(descrizione|morfologia|anatomia|caratteristiche|aspetto|struttura|forma|descrizione fisica|caratteristiche fisiche|caratteristiche morfologiche|aspetto fisico|fisiologia|costruzione|parti|componenti|tipologia|tipologie|elementi|materiali|dimensioni|colorazione|habitat|distribuzione|distribuzione e habitat|utilizzo|uso|usi|impiego|funzione|funzionamento)\b', re.I)
H = re.compile(r'^(={2,5})\s*(.*?)\s*\1\s*$', re.M)
k = 0
for line in sys.stdin:
    if line.startswith('{"index"'): continue
    if '"namespace":0' not in line.replace(' ', '') and '"namespace": 0' not in line: pass
    try: d = json.loads(line)
    except Exception: continue
    t = d.get('title')
    if t not in titoli: continue
    src = d.get('source_text') or ''
    hs = [(m.start(), m.end(), len(m.group(1)), m.group(2)) for m in H.finditer(src)]
    parts = []; i = 0
    while i < len(hs):
        s, e, lv, name = hs[i]
        nm = re.sub(r'\[\[|\]\]|\'', '', name).strip()
        if KEY.match(nm):
            j = i + 1; seg = []
            body_end = hs[j][0] if j < len(hs) else len(src)
            seg.append(src[e:body_end])
            while j < len(hs) and hs[j][2] > lv:
                sub = re.sub(r'\[\[|\]\]|\'', '', hs[j][3]).strip()
                be = hs[j + 1][0] if j + 1 < len(hs) else len(src)
                seg.append('\n[' + sub + '] ' + src[hs[j][1]:be]); j += 1
            txt = ' '.join(clean(x, []) for x in seg).strip()
            if len(txt) > 40: parts.append('{' + nm.lower() + '} ' + txt[:1500])
            i = j; continue
        i += 1
    if parts:
        out.write(json.dumps({'t': t, 's': ' '.join(parts)[:2500]}, ensure_ascii=False) + '\n'); k += 1
out.close(); print('sezioni', k, file=sys.stderr)
