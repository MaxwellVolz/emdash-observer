#!/usr/bin/env python3
"""Progress of the first-week count.  python3 scripts/progress.py [--watch]"""
import glob, json, os, re, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "agg_out")
MONTHS = [f"{y}-{m:02d}" for y in (2025, 2026) for m in range(1, 13)][5:22]  # 2025-06 .. 2026-10
DAYS = 7


def bar(frac, width):
    full = int(frac * width)
    return "█" * full + "░" * (width - full)


def snapshot():
    rows, done_days, comments = [], 0, 0
    for m in MONTHS:
        p = os.path.join(OUT, f"RC_{m}.json")
        d, state = 0, "waiting"
        if os.path.exists(p):
            try:
                j = json.load(open(p))
                d = DAYS if j["complete"] else min(len(j["days"]), DAYS - 1)
                comments += sum(v["count"] for v in j["days"].values())
                state = "done" if j["complete"] else "counting"
            except Exception:
                state = "counting"
        elif os.path.exists(os.path.join(OUT, f"{m}.log")):
            state = "counting"
        log = os.path.join(OUT, f"{m}.log")
        if state != "done" and os.path.exists(log) and open(log).read().count("attempt-restart"):
            state = "retrying"
        done_days += d
        rows.append((m, d, state))
    return rows, done_days, comments


def render():
    rows, done_days, comments = snapshot()
    total = len(MONTHS) * DAYS
    frac = done_days / total
    start = None
    try:
        start = os.path.getmtime(os.path.join(OUT, ".started"))
    except OSError:
        pass
    lines = [f"Em dash count: first {DAYS} days of {len(MONTHS)} months", ""]
    for m, d, state in rows:
        lines.append(f"  {m}  {bar(d / DAYS, 14)}  {d}/{DAYS} days  {state}")
    eta = ""
    if start and done_days:
        el = time.time() - start
        left = el / frac - el
        eta = f"   elapsed {el / 3600:.1f} h, about {left / 3600:.1f} h left"
    elif start:
        eta = f"   elapsed {(time.time() - start) / 60:.0f} min, first days still downloading"
    try:
        wd = open(os.path.join(OUT, "watchdog.log")).read().strip().splitlines()[-1]
        if "offline" in wd:
            lines += ["", "  PAUSED: internet is down. Nothing is lost; it resumes on reconnect. (" + wd[:19] + ")"]
    except OSError:
        pass
    lines += ["", f"  TOTAL    {bar(frac, 30)}  {frac * 100:5.1f}%  ({done_days}/{total} days, {comments / 1e6:,.0f}M comments){eta}"]
    return "\n".join(lines)


if __name__ == "__main__":
    if "--watch" in sys.argv:
        try:
            while True:
                print("\033[2J\033[H" + render(), flush=True)
                time.sleep(30)
        except KeyboardInterrupt:
            pass
    else:
        print(render())
