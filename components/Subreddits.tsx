"use client";

import { useMemo, useState } from 'react';
import { subs, subsWindow } from '@/lib/data';

type Sort = 'high' | 'low' | 'rise' | 'size';
const SORTS: { key: Sort; label: string }[] = [
  { key: 'high', label: 'Highest share' },
  { key: 'rise', label: 'Biggest rise' },
  { key: 'low', label: 'Lowest share' },
  { key: 'size', label: 'Most comments' },
];
const MIN_EARLY = 1500;
const span = (m: string[]) => (m.length ? (m.length > 1 ? `${m[0]} to ${m[m.length - 1]}` : m[0]) : '');

export default function Subreddits() {
  const [sort, setSort] = useState<Sort>('high');
  const [min, setMin] = useState(20000);
  const [q, setQ] = useState('');
  const [shown, setShown] = useState(20);
  const [tmpl, setTmpl] = useState(false);
  const [revealed, setRevealed] = useState<Set<string>>(new Set());

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase().replace(/^r\//, '');
    const r = subs
      .filter((s) => (tmpl || !s.templated) && s.n >= min && (!needle || s.name.toLowerCase().includes(needle)))
      .map((s) => {
        const now = (s.em / s.n) * 100;
        const then = s.n0 >= MIN_EARLY ? (s.em0 / s.n0) * 100 : null;
        return { ...s, now, then, delta: then == null ? null : now - then };
      });
    if (sort === 'high') r.sort((a, b) => b.now - a.now);
    if (sort === 'low') r.sort((a, b) => a.now - b.now);
    if (sort === 'size') r.sort((a, b) => b.n - a.n);
    if (sort === 'rise') r.sort((a, b) => (b.delta ?? -1e9) - (a.delta ?? -1e9));
    return r;
  }, [sort, min, q, tmpl]);

  const vis = rows.slice(0, shown);
  const max = Math.max(...vis.map((r) => r.now), 0.01);

  return (
    <section className="card" id="subreddits">
      <h2>Where the em dashes are</h2>
      <p className="sub">
        Share of comments containing an em dash, by subreddit, in the first weeks of {span(subsWindow.late)}. The change
        column compares with {span(subsWindow.early)}. AutoModerator and removed comments are left out, and so, unless
        you tick the box, are subreddits where at least 1 in 5 comments has an em dash. Names of subreddits whose
        posts are mostly marked 18+ stay hidden until you confirm.
      </p>
      <div className="filters inner">
        <div className="seg" role="group" aria-label="Sort">
          {SORTS.map((s) => (
            <button key={s.key} type="button" aria-pressed={sort === s.key} onClick={() => { setSort(s.key); setShown(20); }}>{s.label}</button>
          ))}
        </div>
        <label className="field">
          At least
          <select value={min} onChange={(e) => { setMin(+e.target.value); setShown(20); }}>
            <option value={3000}>3,000</option>
            <option value={20000}>20,000</option>
            <option value={100000}>100,000</option>
          </select>
          comments
        </label>
        <label className="field">
          <input type="checkbox" checked={tmpl} onChange={(e) => { setTmpl(e.target.checked); setShown(20); }} />
          Include template subreddits
        </label>
        <input type="search" placeholder="Find a subreddit" aria-label="Find a subreddit" value={q} onChange={(e) => { setQ(e.target.value); setShown(20); }} />
      </div>
      <div className="table-wrap open">
        <table className="subs">
          <thead>
            <tr>
              <th scope="col">Subreddit</th>
              <th scope="col" className="barcol">Comments with an em dash</th>
              <th scope="col">Change</th>
              <th scope="col">Comments read</th>
            </tr>
          </thead>
          <tbody>
            {vis.map((r) => (
              <tr key={r.name}>
                <th scope="row">
                  {r.rating === 'sfw' || revealed.has(r.name) ? (
                    <>
                      <a href={`https://www.reddit.com/r/${encodeURIComponent(r.name)}/`} rel="noreferrer">r/{r.name}</a>
                      {r.rating !== 'sfw' && <span className="tag">{r.rating === 'nsfw' ? 'NSFW' : 'Unrated'}</span>}
                    </>
                  ) : (
                    <span className="masked">
                      <span className="tag">{r.rating === 'nsfw' ? 'NSFW' : 'Unrated'}</span>
                      <span className="hidden-name">Name hidden</span>
                      <button type="button" className="confirm" onClick={() => setRevealed(new Set(revealed).add(r.name))}>
                        I&rsquo;m 18+, show
                      </button>
                    </span>
                  )}
                </th>
                <td className="barcol">
                  <div className="barrow">
                    <span className="meter"><span style={{ width: `${(r.now / max) * 100}%` }} /></span>
                    <span className="num">{r.now.toFixed(2)}%</span>
                  </div>
                </td>
                <td className="num">{r.delta == null ? '' : `${r.delta >= 0 ? '+' : '−'}${Math.abs(r.delta).toFixed(2)} pts`}</td>
                <td className="num">{r.n.toLocaleString('en-US')}</td>
              </tr>
            ))}
            {vis.length === 0 && <tr><td colSpan={4}>No subreddit matches.</td></tr>}
          </tbody>
        </table>
      </div>
      {rows.length > shown && (
        <button type="button" className="link" onClick={() => setShown(shown + 40)}>Show more ({rows.length - shown} left)</button>
      )}
    </section>
  );
}
