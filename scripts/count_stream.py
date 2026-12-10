#!/usr/bin/env python3
"""Count dash usage in a Reddit comment dump streamed on stdin (one JSON object per line).

Usage:
    curl -s $URL | zstd -d --long=31 -c | python3 count_stream.py 2026-03 --days 7 --out agg_out

Counts every comment created in the first N days of the month, then exits
(closing the pipe stops the download). The first four fields per day match
the original dash.csv categories:

    count   all comments
    dash    body contains "-" but not "—"
    emdash  body contains "—" but not "-"
    both    body contains both

Everything after that is new for the 2025-06+ extension.
"""
import argparse
import calendar
import json
import os
import re
import sys
from collections import defaultdict

try:
    import orjson
    loads = orjson.loads
except ImportError:  # pragma: no cover
    loads = json.loads

EM = "—"
EN = "–"
TIGHT = re.compile(r"\S—\S")
BOT = re.compile(r"(?i)(bot|moderator)$")
BUCKETS = (100, 300, 1000)  # body length in characters: <100, <300, <1000, 1000+

DAY_FIELDS = [
    "count", "dash", "emdash", "both",
    "removed", "automod", "am_em", "bot", "bot_em",
    "en", "dd", "em_spaced", "em_tight", "em_chars", "chars",
    "n0", "n1", "n2", "n3", "e0", "e1", "e2", "e3",
]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("month")  # YYYY-MM
    ap.add_argument("--days", type=int, default=7)
    ap.add_argument("--out", default="agg_out")
    ap.add_argument("--min-sub", type=int, default=200)
    a = ap.parse_args()

    y, m = map(int, a.month.split("-"))
    start = calendar.timegm((y, m, 1, 0, 0, 0))
    end = start + a.days * 86400
    stop_at = end + 3600  # dumps are near-sorted; allow an hour of disorder

    days = defaultdict(lambda: dict.fromkeys(DAY_FIELDS, 0))
    subs = defaultdict(lambda: [0, 0])
    os.makedirs(a.out, exist_ok=True)
    path = os.path.join(a.out, f"RC_{a.month}.json")
    lines = 0
    last_day = None
    complete = False

    def write(done):
        tmp = path + ".tmp"
        with open(tmp, "w") as f:
            json.dump({
                "month": a.month,
                "window_days": a.days,
                "complete": done,
                "lines_read": lines,
                "days": {str(k): v for k, v in sorted(days.items())},
                "subs": {k: v for k, v in subs.items() if v[0] >= a.min_sub} if done else {},
            }, f)
        os.replace(tmp, path)

    for raw in sys.stdin.buffer:
        lines += 1
        try:
            c = loads(raw)
            t = int(c["created_utc"])
            body = c.get("body") or ""
        except Exception:
            continue
        if t >= stop_at:
            complete = True
            break
        if t < start or t >= end:
            continue
        day = t // 86400
        if day != last_day:
            if last_day is not None and day > last_day:
                write(False)
                print(f"{a.month} reached day {day - start // 86400 + 1} lines={lines}", file=sys.stderr, flush=True)
            last_day = day
        d = days[day]
        d["count"] += 1
        has_em = EM in body
        has_dash = "-" in body
        if has_dash:
            d["dash"] += 1
        if has_em:
            d["emdash"] += 1
            if has_dash:
                d["both"] += 1
        gone = body == "[removed]" or body == "[deleted]"
        if gone:
            d["removed"] += 1
        author = c.get("author") or ""
        automod = author == "AutoModerator"
        if automod:
            d["automod"] += 1
            if has_em:
                d["am_em"] += 1
        elif BOT.search(author):
            d["bot"] += 1
            if has_em:
                d["bot_em"] += 1
        n = len(body)
        d["chars"] += n
        b = 0 if n < BUCKETS[0] else 1 if n < BUCKETS[1] else 2 if n < BUCKETS[2] else 3
        d["n%d" % b] += 1
        if EN in body:
            d["en"] += 1
        if "--" in body:
            d["dd"] += 1
        if has_em:
            d["e%d" % b] += 1
            d["em_chars"] += body.count(EM)
            if " — " in body:
                d["em_spaced"] += 1
            if TIGHT.search(body):
                d["em_tight"] += 1
        # per-subreddit: people only (no AutoModerator, no removed/deleted bodies)
        if not gone and not automod:
            s = subs[c.get("subreddit") or "?"]
            s[0] += 1
            if has_em:
                s[1] += 1
    else:
        # stdin ended: only complete if the window covers the whole month
        complete = a.days >= calendar.monthrange(y, m)[1]

    write(complete)
    print(f"{a.month} done complete={complete} lines={lines}", file=sys.stderr, flush=True)
    return 0 if complete else 2


if __name__ == "__main__":
    sys.exit(main())
