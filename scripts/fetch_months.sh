#!/bin/bash
# Stream the first N days of each monthly Reddit comment dump through count_stream.py.
# Nothing is stored on disk except the per-month JSON counts.
#
#   ./fetch_months.sh OUT_DIR DAYS PARALLEL MONTH [MONTH...]
#
# Source: Arctic Shift monthly dumps (Academic Torrents), read via the torrent's HTTP webseed.
set -u
OUT="$1"; DAYS="$2"; PAR="$3"; shift 3
HERE="$(cd "$(dirname "$0")" && pwd)"
BASE="https://seed.pullpush.io/file/RaiderB/reddit/comments"
PY="${PYTHON:-python3}"
mkdir -p "$OUT"

one() {
  m="$1"
  for attempt in 1 2 3 4; do
    if grep -q '"complete": true' "$OUT/RC_$m.json" 2>/dev/null; then
      echo "$(date +%H:%M:%S) $m ok"; return 0
    fi
    echo "$(date +%H:%M:%S) $m attempt $attempt"
    curl -sS --fail --retry 3 "$BASE/RC_$m.zst" 2>>"$OUT/$m.log" \
      | zstd -d --long=31 -c 2>>"$OUT/$m.log" \
      | $PY "$HERE/count_stream.py" "$m" --days "$DAYS" --out "$OUT" 2>>"$OUT/$m.log"
    sleep 5
  done
  grep -q '"complete": true' "$OUT/RC_$m.json" 2>/dev/null && { echo "$(date +%H:%M:%S) $m ok"; return 0; }
  echo "$(date +%H:%M:%S) $m FAILED"; return 1
}
export -f one; export OUT DAYS HERE BASE PY

printf '%s\n' "$@" | xargs -P "$PAR" -I{} bash -c 'one {}'
echo "$(date +%H:%M:%S) all finished"
