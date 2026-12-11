import raw from './observer.json';

export type Resolution = 'month' | 'week' | 'day';

/** One bucket of comments. `sample` buckets are the first 7 days of a month. */
export interface Bucket {
  t: number; // UTC ms at the start of the bucket
  label: string;
  days: number;
  sample: boolean;
  count: number;
  dash: number;
  em: number;
  both: number;
}

export interface ExtBucket {
  t: number;
  label: string;
  days: number;
  count: number;
  em: number;
  removed: number;
  automod: number;
  am_em: number;
  bot: number;
  bot_em: number;
  en: number;
  dd: number;
  em_spaced: number;
  em_tight: number;
  em_chars: number;
  chars: number;
  n: number[];
  e: number[];
  /** after dropping AutoModerator, removed comments and templated subreddits */
  cleanN: number;
  cleanEm: number;
  tmplEm: number;
}

export interface SubRow {
  templated: boolean;
  /** 'nsfw' = most of its posts are marked 18+, 'unrated' = no posts seen to judge by */
  rating: 'sfw' | 'nsfw' | 'unrated';
  name: string;
  n: number;
  em: number;
  n0: number;
  em0: number;
}

const DAY = 86400000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export interface Meta {
  histLastDay: number; histLast: string; first: string; last: string;
  totalComments: number; histComments: number; extComments: number;
  extMonths: { month: string; days: number; complete: boolean }[];
  firstWeekCheck: { months: number; meanAbsPct: number; meanPct: number; maxAbsPct: number };
}
export const meta = raw.meta as unknown as Meta;
export const HIST_END = (raw.meta.histLastDay + 1) * DAY;

export function fmtMonth(t: number) {
  const d = new Date(t);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
export function fmtDay(t: number) {
  const d = new Date(t);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}
function monthStart(t: number) {
  const d = new Date(t);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1);
}
function sampleLabel(t: number, days: number) {
  const d = new Date(t);
  return `${MONTHS[d.getUTCMonth()]} 1–${days}, ${d.getUTCFullYear()}`;
}

interface DayRow {
  t: number;
  sample: boolean;
  count: number;
  dash: number;
  em: number;
  both: number;
}

const days: DayRow[] = raw.daily.day.map((day: number, i: number) => ({
  t: day * DAY,
  sample: day > raw.meta.histLastDay,
  count: raw.daily.count[i],
  dash: raw.daily.dash[i],
  em: raw.daily.emdash[i],
  both: raw.daily.both[i],
}));

function group(rows: DayRow[], keyOf: (r: DayRow) => number, label: (t: number, n: number, s: boolean) => string) {
  const out: Bucket[] = [];
  let cur: Bucket | null = null;
  for (const r of rows) {
    const k = keyOf(r);
    if (!cur || cur.t !== k) {
      cur = { t: k, label: '', days: 0, sample: r.sample, count: 0, dash: 0, em: 0, both: 0 };
      out.push(cur);
    }
    cur.days++;
    cur.count += r.count;
    cur.dash += r.dash;
    cur.em += r.em;
    cur.both += r.both;
  }
  for (const b of out) b.label = label(b.t, b.days, b.sample);
  return out;
}

const monthly = group(days, (r) => monthStart(r.t), (t, n, s) => (s ? sampleLabel(t, n) : fmtMonth(t)))
  // a sampled month needs at least a few days before it is worth plotting
  .filter((b) => (b.sample ? b.days >= 3 : true));

// Weeks start on Monday (1970-01-05 was a Monday). Sampled months contribute their one week.
const weekOf = (t: number) => Math.floor((t / DAY - 4) / 7) * 7 * DAY + 4 * DAY;
const weekly = [
  ...group(days.filter((d) => !d.sample), (r) => weekOf(r.t), (t) => `Week of ${fmtDay(t)}`).filter((b) => b.days === 7),
  ...monthly.filter((b) => b.sample),
];

const daily: Bucket[] = days.map((d) => ({ ...d, days: 1, label: fmtDay(d.t) }));

export function buckets(res: Resolution): Bucket[] {
  return res === 'month' ? monthly : res === 'week' ? weekly : daily;
}

export const rate = (num: number, den: number) => (den > 0 ? (num / den) * 100 : null);

/** Pooled em-dash rate (%) over [from, to). */
export function pooled(from: number, to: number, field: 'em' | 'dash' = 'em') {
  let n = 0;
  let c = 0;
  for (const b of monthly) {
    if (b.t >= from && b.t < to) {
      n += b[field];
      c += b.count;
    }
  }
  return (n / c) * 100;
}

// ---- the extra measurements that only exist for the 2025-06+ extension ------
const E = raw.ext as unknown as Record<string, number[]>;
export const ext: ExtBucket[] = (() => {
  const out: ExtBucket[] = [];
  const idx = new Map<number, number>();
  raw.daily.day.forEach((d: number, i: number) => idx.set(d, i));
  let cur: ExtBucket | null = null;
  E.day.forEach((day, i) => {
    const t = monthStart(day * DAY);
    if (!cur || cur.t !== t) {
      cur = {
        t, label: '', days: 0, count: 0, em: 0, removed: 0, automod: 0, am_em: 0, bot: 0, bot_em: 0,
        en: 0, dd: 0, em_spaced: 0, em_tight: 0, em_chars: 0, chars: 0, n: [0, 0, 0, 0], e: [0, 0, 0, 0], cleanN: 0, cleanEm: 0, tmplEm: 0,
      };
      out.push(cur);
    }
    const j = idx.get(day)!;
    cur.days++;
    cur.count += raw.daily.count[j];
    cur.em += raw.daily.emdash[j];
    for (const k of ['removed', 'automod', 'am_em', 'bot', 'bot_em', 'en', 'dd', 'em_spaced', 'em_tight', 'em_chars', 'chars'] as const) {
      cur[k] += E[k][i];
    }
    for (let b = 0; b < 4; b++) {
      cur.n[b] += E['n' + b][i];
      cur.e[b] += E['e' + b][i];
    }
  });
  const clean = raw.clean as unknown as { month: string; n: number; em: number; tn: number; te: number }[];
  for (const b of out) {
    b.label = sampleLabel(b.t, b.days);
    const c = clean.find((x) => Date.UTC(+x.month.slice(0, 4), +x.month.slice(5) - 1, 1) === b.t);
    if (c) { b.cleanN = c.n; b.cleanEm = c.em; b.tmplEm = c.te; }
  }
  return out.filter((b) => b.cleanN > 0);
})();

export const subs: SubRow[] = (raw.subs.rows as unknown as [string, number, number, number, number, number, number][]).map(
  ([name, n, em, n0, em0, t, x]) => ({ name, n, em, n0, em0, templated: t === 1, rating: x === 1 ? 'nsfw' : x === 2 ? 'unrated' : 'sfw' }),
);
export const templateTop = (raw.clean as unknown as { month: string; top: [string, number, number][] }[]);
export const subsWindow = { early: raw.subs.early as unknown as string[], late: raw.subs.late as unknown as string[] };

export const allMonthly = monthly;
