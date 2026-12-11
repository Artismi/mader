# Unisce i pezzi delle sezioni descrittive in descrizioni.json.gz: {fonte, licenza, s: {titolo voce: testo}}
import json, gzip, glob, sys
s = {}
for f in sorted(glob.glob(sys.argv[2] + '/sez-*.jsonl.gz')):
    for l in gzip.open(f, 'rt', encoding='utf-8'):
        d = json.loads(l); s[d['t']] = d['s']
out = {'fonte': 'Wikipedia in lingua italiana, sezioni descrittive delle voci (Descrizione, Morfologia, Anatomia, Caratteristiche, Habitat, Uso…), dump CirrusSearch itwiki 2026-12-06',
       'licenza': 'CC BY-SA 4.0 — testo degli autori di Wikipedia, https://it.wikipedia.org; adattato (sezioni scelte, ripulite dal wikitesto, troncate)', 's': s}
with gzip.open(sys.argv[1], 'wt', encoding='utf-8', compresslevel=9) as f: json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
print('voci con sezioni', len(s), file=sys.stderr)
