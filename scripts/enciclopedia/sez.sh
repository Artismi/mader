#!/bin/bash
B="https://dumps.wikimedia.org/other/cirrus_search_index/20261206/index_name%3Ditwiki_content"
n=$1; D=${ENC_DIR:-$(pwd)}
curl -sf --retry 5 "$B/itwiki_content-20261206-$n.json.bz2" -o $D/data/raw$n.bz2 && bzcat $D/data/raw$n.bz2 | python3 -I $(dirname "$0")/sezioni.py $D/data/sez-$n.jsonl.gz $D/data/titoli_voci.txt 2> $D/data/slog-$n.txt; rm -f $D/data/raw$n.bz2
