#!/usr/bin/env python3
"""Merge the historical dash.csv (2005-12 .. 2025-05, every comment) with the
first-week-of-month counts in agg_out/ (2025-06 onward) into one compact file
for the site, plus a flat CSV for download.

    python3 scripts/build_data.py
"""
import csv
import glob
import json
import os
from collections import defaultdict
from datetime import date, timedelta

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
EPOCH = date(1970, 1, 1)
TEMPLATE_SHARE = 0.20
NSFW = json.load(open(os.path.join(HERE, "nsfw.json")))
EXTRA = ["removed", "automod", "am_em", "bot", "bot_em", "en", "dd", "em_spaced", "em_tight", "em_chars", "chars",
         "n0", "n1", "n2", "n3", "e0", "e1", "e2", "e3"]


def iso(day):
    return (EPOCH + timedelta(days=day)).isoformat()


def main():
    # ---- history: every comment, daily -------------------------------------
    hist = defaultdict(lambda: {"count": 0, "dash": 0, "emdash": 0, "both": 0})
    with open(os.path.join(HERE, "dash.csv")) as f:
        for day, kind, n in csv.reader(f):
            hist[int(day)][kind] = int(n)
    hist_last = max(hist)

    # ---- extension: first N days of each month -----------------------------
    ext = {}
    months = []
    subs_by_month = {}
    clean = []
    for path in sorted(glob.glob(os.path.join(HERE, "agg_out", "RC_*.json"))):
        d = json.load(open(path))
        days = {int(k): v for k, v in d["days"].items()}
        if not d["complete"] and days:
            del days[max(days)]  # the day being counted when we looked
        days = {k: v for k, v in days.items() if k > hist_last}
        if not days:
            continue
        ext.update(days)
        months.append({"month": d["month"], "days": len(days), "complete": d["complete"]})
        if d["complete"]:
            subs_by_month[d["month"]] = d["subs"]
            # "Templated" subreddits: at least TEMPLATE_SHARE of the month's comments carry an
            # em dash. In practice these are games that post a scorecard as the player's comment.
            S = lambda k: sum(v[k] for v in days.values())
            flagged = sorted(((s, v[0], v[1]) for s, v in d["subs"].items() if v[1] / v[0] >= TEMPLATE_SHARE), key=lambda r: -r[2])
            tn, te = sum(r[1] for r in flagged), sum(r[2] for r in flagged)
            clean.append({
                "month": d["month"],
                "n": S("count") - S("removed") - S("automod") - tn,
                "em": S("emdash") - S("am_em") - te,
                "tn": tn, "te": te,
                "top": [list(r) for r in flagged if NSFW.get(r[0], 2) == 0][:6],
            })

    # ---- daily columns ------------------------------------------------------
    all_days = sorted(set(hist) | set(ext))
    cols = {k: [] for k in ["day", "count", "dash", "emdash", "both"]}
    for day in all_days:
        r = ext.get(day) or hist[day]
        cols["day"].append(day)
        for k in ["count", "dash", "emdash", "both"]:
            cols[k].append(r[k])
    ext_days = sorted(ext)
    ext_cols = {"day": ext_days}
    for k in EXTRA:
        ext_cols[k] = [ext[d][k] for d in ext_days]

    # ---- how representative is a month's first week? ------------------------
    by_month = defaultdict(list)
    for day in sorted(hist):
        by_month[iso(day)[:7]].append(hist[day])
    ratios = []
    for m, rows in by_month.items():
        if m < "2019-01" or len(rows) < 28:
            continue
        full = sum(r["emdash"] for r in rows) / sum(r["count"] for r in rows)
        wk = sum(r["emdash"] for r in rows[:7]) / sum(r["count"] for r in rows[:7])
        ratios.append(wk / full - 1)
    first_week = {
        "months": len(ratios),
        "meanAbsPct": round(sum(abs(x) for x in ratios) / len(ratios) * 100, 2),
        "meanPct": round(sum(ratios) / len(ratios) * 100, 2),
        "maxAbsPct": round(max(abs(x) for x in ratios) * 100, 2),
    }

    # ---- subreddits ---------------------------------------------------------
    done = sorted(subs_by_month)
    subs_out = {"early": [], "late": [], "rows": []}
    if len(done) >= 2:
        k = min(3, len(done) // 2)
        early, late = done[:k], done[-k:]
        agg = defaultdict(lambda: [0, 0, 0, 0])  # late n, late em, early n, early em
        for m in late:
            for s, (n, e) in subs_by_month[m].items():
                agg[s][0] += n
                agg[s][1] += e
        for m in early:
            for s, (n, e) in subs_by_month[m].items():
                agg[s][2] += n
                agg[s][3] += e
        # 1 = most posts marked over_18, 0 = not, 2 = no posts seen (see nsfw_stream.py)
        nsfw = json.load(open(os.path.join(HERE, "nsfw.json")))
        rows = [[s] + v + [1 if v[1] / v[0] >= TEMPLATE_SHARE else 0, nsfw.get(s, 2)] for s, v in agg.items() if v[0] >= 3000 and not s.startswith("u_")]
        rows.sort(key=lambda r: -r[1])
        subs_out = {"early": early, "late": late, "rows": rows[:2500]}

    out = {
        "meta": {
            "histLastDay": hist_last,
            "histLast": iso(hist_last),
            "first": iso(all_days[0]),
            "last": iso(all_days[-1]),
            "totalComments": sum(cols["count"]),
            "histComments": sum(r["count"] for r in hist.values()),
            "extComments": sum(r["count"] for r in ext.values()),
            "extMonths": months,
            "firstWeekCheck": first_week,
        },
        "daily": cols,
        "ext": ext_cols,
        "clean": clean,
        "subs": subs_out,
    }
    os.makedirs(os.path.join(ROOT, "lib"), exist_ok=True)
    with open(os.path.join(ROOT, "lib", "observer.json"), "w") as f:
        json.dump(out, f, separators=(",", ":"))

    os.makedirs(os.path.join(ROOT, "public", "data"), exist_ok=True)
    with open(os.path.join(ROOT, "public", "data", "emdash-daily.csv"), "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["date", "coverage", "comments", "with_hyphen", "with_em_dash", "with_both"] + EXTRA)
        for day in all_days:
            if day in ext:
                r = ext[day]
                w.writerow([iso(day), "first-week-sample", r["count"], r["dash"], r["emdash"], r["both"]] + [r[k] for k in EXTRA])
            else:
                r = hist[day]
                w.writerow([iso(day), "full", r["count"], r["dash"], r["emdash"], r["both"]] + [""] * len(EXTRA))
    with open(os.path.join(ROOT, "public", "data", "emdash-subreddits.csv"), "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["subreddit", "late_comments", "late_with_em_dash", "early_comments", "early_with_em_dash", "templated", "nsfw_1_yes_0_no_2_unrated"])
        w.writerows(subs_out["rows"])

    with open(os.path.join(ROOT, "public", "data", "emdash-cleaned-monthly.csv"), "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["month", "comments_kept", "with_em_dash_kept", "template_subreddit_comments", "template_subreddit_with_em_dash"])
        for c in clean:
            w.writerow([c["month"], c["n"], c["em"], c["tn"], c["te"]])

    m = out["meta"]
    print(f"{m['first']} .. {m['last']}  total={m['totalComments']:,}  ext={m['extComments']:,}")
    print("ext months:", [(x["month"], x["days"], x["complete"]) for x in months])
    print("first-week check:", first_week)
    print("subs:", len(subs_out["rows"]), subs_out["early"], subs_out["late"])
    print("observer.json bytes:", os.path.getsize(os.path.join(ROOT, "lib", "observer.json")))


if __name__ == "__main__":
    main()
