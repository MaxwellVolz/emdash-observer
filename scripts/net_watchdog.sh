#!/bin/bash
# Freeze the dump downloads while the internet is down, thaw them when it is back.
# A frozen downloader does not burn its retry budget, so an outage of any length
# costs nothing: on thaw it reconnects with a Range header at the byte it stopped on.
LOG="$(cd "$(dirname "$0")" && pwd)/agg_out/watchdog.log"
online() { nc -z -G 4 1.1.1.1 443 >/dev/null 2>&1 || nc -z -G 4 8.8.8.8 443 >/dev/null 2>&1; }
state=up; misses=0
echo "$(date '+%F %T') watchdog started" >> "$LOG"
trap 'pkill -CONT -f "stream_dl.py https"; echo "$(date "+%F %T") watchdog stopped" >> "$LOG"; exit 0' TERM INT
while pgrep -f "scripts/fetch_months.sh" >/dev/null; do
  if online; then
    misses=0
    if [ "$state" = down ]; then
      state=up; pkill -CONT -f "stream_dl.py https"
      echo "$(date '+%F %T') online again: downloads resumed" >> "$LOG"
    fi
  else
    misses=$((misses + 1))
    if [ "$misses" -ge 2 ]; then
      [ "$state" = up ] && echo "$(date '+%F %T') offline: downloads paused" >> "$LOG"
      state=down; pkill -STOP -f "stream_dl.py https"   # repeated so streams that start mid-outage are caught too
    fi
  fi
  sleep 10
done
pkill -CONT -f "stream_dl.py https"
echo "$(date '+%F %T') count finished, watchdog exiting" >> "$LOG"
