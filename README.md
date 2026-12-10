# Em Dash Observer

How often Reddit comments contain an em dash (U+2014), from 2005 to now.

Live: https://intervolz.com/emdash-observer/

## What it shows

- The share of comments containing an em dash, monthly, weekly or daily, with drag-to-zoom and annotated events.
- The em dash against the plain hyphen, both indexed to their 2019 to Oct 2022 average.
- For June 2025 onward: the rate with bot accounts removed, by comment length, tight versus spaced style, and against the double hyphen and en dash.
- A sortable, searchable subreddit table.

## Data

| Period | Coverage | Source |
|---|---|---|
| 2005-12 to 2025-05 | every comment, daily | `scripts/dash.csv`, computed by [jonatron](https://news.ycombinator.com/item?id=46236514) |
| 2025-06 onward | every comment in the first 7 days of each month | `scripts/agg_out/RC_*.json`, computed here |

Both come from the monthly Reddit comment dumps published by Pushshift and Arctic Shift on Academic Torrents.

`dash.csv` columns are `day,kind,n`, where `day` is the Unix timestamp divided by 86400 and `kind` is one of:

- `count`: all comments
- `dash`: comments containing `-`
- `emdash`: comments containing an em dash
- `both`: comments containing both

`scripts/count_stream.py` reproduces those four numbers exactly for 2025-05-01, and adds more fields for the newer months (see its `DAY_FIELDS`).

### Extending the data

The dumps are 40 to 60 GB each, so they are streamed and never written to disk:

```bash
uv venv .venv-agg && uv pip install --python .venv-agg/bin/python orjson
# OUT_DIR DAYS PARALLEL MONTH...
PYTHON=.venv-agg/bin/python ./scripts/fetch_months.sh scripts/agg_out 7 4 2026-11 2026-12
npm run data   # rebuilds lib/observer.json and the CSVs in public/data
```

Download speed is the limit. A 7-day window is roughly a quarter of a month's file.

## Develop

```bash
npm install
npm run dev      # http://localhost:3000/emdash-observer
npm run build    # static export to out/
npm run deploy   # build, then copy out/ into ../intervolzdotcom/public/emdash-observer
```

Stack: Next.js 16 static export, React 19, d3-scale and d3-shape for the maths, hand-written SVG for the charts, plain CSS.
