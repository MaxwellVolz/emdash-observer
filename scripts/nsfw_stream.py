#!/usr/bin/env python3
"""Tally, per subreddit, how many posts in a submissions dump are marked over_18.

    stream_dl.py .../submissions/RS_2026-10.zst | zstd -d --long=31 -c | nsfw_stream.py OUT.json DAYS

A subreddit counts as NSFW when most of its posts in the window are marked over_18.
"""
import calendar, json, sys
import orjson

out, days = sys.argv[1], float(sys.argv[2])
tally = {}
start = None
for raw in sys.stdin.buffer:
    try:
        p = orjson.loads(raw)
        t = int(p["created_utc"])
    except Exception:
        continue
    if start is None:
        start = t - t % 86400
    if t >= start + days * 86400 + 3600:
        break
    s = tally.setdefault(p.get("subreddit") or "?", [0, 0])
    s[0] += 1
    if p.get("over_18"):
        s[1] += 1
json.dump({k: v for k, v in tally.items()}, open(out, "w"))
print(len(tally), "subreddits", file=sys.stderr)
