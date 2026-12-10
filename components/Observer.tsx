"use client";

import { useMemo, useState } from 'react';
import Chart, { ChartEvent, ChartSeries } from './Chart';
import Subreddits from './Subreddits';
import { allMonthly, buckets, ext, fmtMonth, HIST_END, meta, pooled, rate, Resolution, subs } from '@/lib/data';

const U = (y: number, m: number, d = 1) => Date.UTC(y, m - 1, d);

const EVENTS: ChartEvent[] = [
  { n: 1, t: U(2017, 9, 19), label: 'iOS 11 ships smart punctuation: typing two hyphens becomes an em dash (Sep 2017)' },
  { n: 2, t: U(2022, 11, 30), label: 'ChatGPT launches (Nov 2022)' },
  { n: 3, t: U(2024, 5, 13), label: 'GPT-4o launches (May 2024)' },
  { n: 4, t: U(2025, 8, 7), label: 'GPT-5 launches (Aug 2025)' },
  { n: 5, t: U(2025, 11, 13), label: 'Sam Altman says ChatGPT will now avoid em dashes when asked to (Nov 2025)' },
];

const BASE_FROM = U(2019, 1);
const BASE_TO = U(2022, 11); // up to, not including, the month ChatGPT launched

const pct = (v: number) => (v >= 10 ? v.toFixed(1) : v.toFixed(2)) + '%';
const pct0 = (v: number) => v.toFixed(0) + '%';
const idx = (v: number) => v.toFixed(0);
const big = (n: number) => (n >= 1e9 ? (n / 1e9).toFixed(1) + 'B' : (n / 1e6).toFixed(0) + 'M');

const first = allMonthly[0].t;
const last = allMonthly[allMonthly.length - 1].t;
const END = last + 40 * 86400000;
const PRESETS: { key: string; label: string; from: number }[] = [
  { key: 'all', label: 'All', from: first },
  { key: '2010', label: '2010 on', from: U(2010, 1) },
  { key: '2019', label: '2019 on', from: U(2019, 1) },
  { key: '2022', label: '2022 on', from: U(2022, 1) },
  { key: '2024', label: '2024 on', from: U(2024, 1) },
];

export default function Observer() {
  const [res, setRes] = useState<Resolution>('month');
  const [range, setRange] = useState<[number, number]>([U(2010, 1), END]);
  const preset = PRESETS.find((p) => p.from === range[0] && range[1] === END)?.key;

  const base = pooled(BASE_FROM, BASE_TO);
  const baseDash = pooled(BASE_FROM, BASE_TO, 'dash');
  const latest = allMonthly[allMonthly.length - 1];
  const latestRate = rate(latest.em, latest.count)!;
  const peak = allMonthly.reduce((a, b) => ((rate(b.em, b.count) ?? 0) > (rate(a.em, a.count) ?? 0) && b.t >= U(2010, 1) ? b : a), latest);
  const peakRate = rate(peak.em, peak.count)!;
  const hasExt = ext.length >= 2;
  const extDone = meta.extMonths.filter((m) => m.complete).length;

  const main: ChartSeries[] = useMemo(() => [{
    key: 'em',
    label: 'Comments with an em dash',
    color: 'var(--series-1)',
    points: buckets(res).map((b) => ({ t: b.t, v: rate(b.em, b.count), label: b.label, dot: b.sample && res !== 'day' })),
  }], [res]);

  const indexed: ChartSeries[] = useMemo(() => [
    { key: 'em', label: 'Em dash', color: 'var(--series-1)', points: allMonthly.map((b) => ({ t: b.t, v: (rate(b.em, b.count)! / base) * 100, label: b.label, dot: b.sample })) },
    { key: 'dash', label: 'Hyphen', color: 'var(--series-2)', points: allMonthly.map((b) => ({ t: b.t, v: (rate(b.dash, b.count)! / baseDash) * 100, label: b.label, dot: b.sample })) },
  ], [base, baseDash]);

  const people: ChartSeries[] = [
    { key: 'all', label: 'All comments', color: 'var(--series-1)', points: ext.map((b) => ({ t: b.t, v: rate(b.em, b.count), label: b.label, dot: true })) },
    { key: 'ppl', label: 'Bots removed', color: 'var(--series-2)', points: ext.map((b) => ({ t: b.t, v: rate(b.em - b.am_em - b.bot_em, b.count - b.removed - b.automod - b.bot), label: b.label, dot: true })) },
  ];
  const LEN = ['Under 100 characters', '100 to 299', '300 to 999', '1,000 or more'];
  const byLength: ChartSeries[] = LEN.map((label, i) => ({
    key: 'l' + i, label, color: `var(--ord-${i + 1})`,
    points: ext.map((b) => ({ t: b.t, v: rate(b.e[i], b.n[i]), label: b.label, dot: true })),
  }));
  const style: ChartSeries[] = [
    { key: 'tight', label: 'Tight: word—word', color: 'var(--series-1)', points: ext.map((b) => ({ t: b.t, v: rate(b.em_tight, b.em), label: b.label, dot: true })) },
    { key: 'spaced', label: 'Spaced: word — word', color: 'var(--series-2)', points: ext.map((b) => ({ t: b.t, v: rate(b.em_spaced, b.em), label: b.label, dot: true })) },
  ];
  const others: ChartSeries[] = [
    { key: 'em', label: 'Em dash —', color: 'var(--series-1)', points: ext.map((b) => ({ t: b.t, v: rate(b.em, b.count), label: b.label, dot: true })) },
    { key: 'dd', label: 'Double hyphen --', color: 'var(--series-2)', points: ext.map((b) => ({ t: b.t, v: rate(b.dd, b.count), label: b.label, dot: true })) },
    { key: 'en', label: 'En dash –', color: 'var(--series-3)', points: ext.map((b) => ({ t: b.t, v: rate(b.en, b.count), label: b.label, dot: true })) },
  ];
  const e0 = ext[0];
  const e1 = ext[ext.length - 1];
  const perComment = (b: typeof e0) => b.em_chars / b.em;

  return (
    <main className="viz-root">
      <header className="top">
        <p className="eyebrow">Em Dash Observer</p>
        <h1>
          <span className="hero-n">1 in {Math.round(100 / latestRate)}</span> Reddit comments now contains an em dash.
          Before ChatGPT it was 1 in {Math.round(100 / base)}.
        </h1>
        <p className="lede">
          The em dash (&#8212;) has no key on most keyboards, and large language models are fond of it. That makes it a
          rough, public tracer for machine-written text. This page counts it in {big(meta.totalComments)} Reddit
          comments from {meta.first.slice(0, 4)} to {fmtMonth(last)}.
        </p>
      </header>

      <section className="tiles" aria-label="Key figures">
        <div className="tile">
          <div className="tile-l">2019 to Oct 2022 average</div>
          <div className="tile-v">{pct(base)}</div>
          <div className="tile-s">the pre-ChatGPT baseline</div>
        </div>
        <div className="tile">
          <div className="tile-l">Latest, {latest.label}</div>
          <div className="tile-v">{pct(latestRate)}</div>
          <div className="tile-s">{(latestRate / base).toFixed(1)} times the baseline</div>
        </div>
        <div className="tile">
          <div className="tile-l">Peak, {peak.label}</div>
          <div className="tile-v">{pct(peakRate)}</div>
          <div className="tile-s">{(peakRate / base).toFixed(1)} times the baseline</div>
        </div>
        <div className="tile">
          <div className="tile-l">Comments counted</div>
          <div className="tile-v">{big(meta.totalComments)}</div>
          <div className="tile-s">{big(meta.extComments)} of them since June 2025</div>
        </div>
      </section>

      <div className="filters" role="group" aria-label="Chart range and resolution">
        <div className="seg" role="group" aria-label="Date range">
          {PRESETS.map((p) => (
            <button key={p.key} type="button" aria-pressed={preset === p.key} onClick={() => setRange([p.from, END])}>{p.label}</button>
          ))}
          {!preset && <span className="custom">{fmtMonth(range[0])} to {fmtMonth(Math.min(range[1], last))}</span>}
        </div>
        <div className="seg" role="group" aria-label="Resolution">
          {(['month', 'week', 'day'] as Resolution[]).map((r) => (
            <button key={r} type="button" aria-pressed={res === r} onClick={() => setRes(r)}>
              {r === 'month' ? 'Monthly' : r === 'week' ? 'Weekly' : 'Daily'}
            </button>
          ))}
        </div>
      </div>

      <section className="card">
        <h2>Share of Reddit comments containing an em dash</h2>
        <p className="sub">
          Percent of all comments posted in each period. Through May 2025 every comment is counted. After that, each
          dot is the first seven days of a month.
        </p>
        <Chart
          title="Share of Reddit comments containing an em dash"
          series={main}
          format={pct}
          height={400}
          domain={range}
          events={EVENTS}
          shadeFrom={HIST_END}
          shadeLabel="first week of each month"
          refLine={{ v: base, label: `2019–22 baseline ${pct(base)}`, side: 'right' }}
          onZoom={(a, b) => setRange([a, b])}
          onReset={() => setRange([U(2010, 1), END])}
        />
      </section>

      <section className="card">
        <h2>The hyphen did not move</h2>
        <p className="sub">
          Both marks indexed to their own 2019 to Oct 2022 average (100). If people had simply started punctuating
          more, the hyphen would have risen too.
        </p>
        <Chart title="Em dash and hyphen use, indexed to the 2019 to 2022 average" series={indexed} format={idx} height={320} domain={range} shadeFrom={HIST_END} refLine={{ v: 100, label: 'baseline = 100' }} />
      </section>

      <h2 className="section-h">A closer look, June 2025 onward</h2>
      <p className="section-p">
        For the newer months I re-read the raw comments, so there is more to measure than a yes or no.
        {hasExt ? ` ${extDone} of 17 monthly samples are in.` : ' These charts fill in as the monthly samples finish counting.'}
      </p>

      {hasExt && (
        <div className="grid">
          <section className="card">
            <h3>Is it bots?</h3>
            <p className="sub">
              Share of comments with an em dash, before and after dropping AutoModerator, accounts whose names end in
              &ldquo;bot&rdquo;, and removed comments.
            </p>
            <Chart title="Em dash share with and without bot accounts" series={people} format={pct} height={250} />
          </section>
          <section className="card">
            <h3>Is it longer comments?</h3>
            <p className="sub">Share of comments with an em dash, by comment length. Longer comments have more room for one, so each length band is tracked on its own.</p>
            <Chart title="Em dash share by comment length" series={byLength} format={pct} height={250} />
          </section>
          <section className="card">
            <h3>Tight or spaced?</h3>
            <p className="sub">
              Of comments with an em dash, the share that set it tight against the words and the share that put spaces
              around it. A comment can do both. Chatbots usually write it tight.
            </p>
            <Chart title="Em dash spacing style among comments that use one" series={style} format={pct0} height={250} />
          </section>
          <section className="card">
            <h3>The other dashes</h3>
            <p className="sub">Share of comments containing each mark. Two hyphens is how most people type a dash by hand.</p>
            <Chart title="Share of comments with an em dash, a double hyphen, or an en dash" series={others} format={pct} height={250} />
          </section>
        </div>
      )}
      {hasExt && (
        <p className="section-p">
          A comment that uses the em dash at all used it {perComment(e0).toFixed(2)} times on average in {fmtMonth(e0.t)} and{' '}
          {perComment(e1).toFixed(2)} times in {fmtMonth(e1.t)}.
        </p>
      )}

      {subs.length > 0 && <Subreddits />}

      <section className="card prose" id="method">
        <h2>How this was counted</h2>
        <ul>
          <li>
            <strong>Source.</strong> The monthly Reddit comment dumps published by the Pushshift and Arctic Shift
            projects on Academic Torrents. They aim to hold every public comment.
          </li>
          <li>
            <strong>2005 to May 2025.</strong> Daily counts over all {big(meta.histComments)} comments, computed by{' '}
            <a href="https://news.ycombinator.com/item?id=46236514">jonatron</a>, who published the CSV this page started from.
          </li>
          <li>
            <strong>June 2025 onward.</strong> I streamed each monthly dump and counted every comment created in the
            first seven days of the month, {big(meta.extComments)} so far. Seven days covers each weekday once. My
            counter reproduces jonatron&rsquo;s numbers for 1 May 2025 exactly.
          </li>
          <li>
            <strong>How good is a first week?</strong> In the {meta.firstWeekCheck.months} full months from 2019 to
            May 2025, the first-week rate differed from the full-month rate by {meta.firstWeekCheck.meanAbsPct}% of its
            value on average, and by {meta.firstWeekCheck.maxAbsPct}% at worst.
          </li>
          <li>
            <strong>What counts.</strong> A comment counts once if its body contains U+2014 anywhere, including inside
            a quote or a link. The denominator is all comments, including removed ones.
          </li>
        </ul>
        <h3>What this does not show</h3>
        <ul>
          <li>An em dash is not proof of a chatbot. Plenty of people type them, and phones insert them.</li>
          <li>
            The 2017 step is a keyboard change, not a writing change. It is a reminder that software defaults move
            this number.
          </li>
          <li>Reddit itself changes: which communities are large, what gets removed, and how the archive is collected (the archivers flagged a change in method for October 2026).</li>
          <li>A falling rate would not mean less machine text. Models and their users can drop the habit.</li>
        </ul>
        <h3>Data and code</h3>
        <p>
          <a href="data/emdash-daily.csv" download>Daily counts (CSV)</a> · <a href="data/emdash-subreddits.csv" download>Subreddit counts (CSV)</a> ·{' '}
          <a href="https://github.com/MaxwellVolz/emdash-observer">Source on GitHub</a>
        </p>
      </section>

      <footer className="foot">
        Built by <a href="https://intervolz.com">intervolz</a>. Original count by jonatron. Data from Pushshift and Arctic Shift.
      </footer>
    </main>
  );
}
