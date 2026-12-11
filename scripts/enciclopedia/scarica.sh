#!/bin/bash
# scarica un pezzo del dump e lo estrae in streaming
B="https://dumps.wikimedia.org/other/cirrus_search_index/20261206/index_name%3Ditwiki_content"
n=$1; D=${ENC_DIR:-$(pwd)}
for k in 1 2 3; do
  curl -sf --retry 5 "$B/itwiki_content-20261206-$n.json.bz2" | bzcat | python3 -I $(dirname "$0")/estrai.py $D/data/pezzo-$n.jsonl.gz 2> $D/data/log-$n.txt && grep -q voci $D/data/log-$n.txt && exit 0
  sleep 10
done
