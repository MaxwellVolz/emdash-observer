"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
import { bisectLeft } from 'd3-array';
import { scaleLinear, scaleUtc } from 'd3-scale';
import { line as d3line } from 'd3-shape';

export interface ChartPoint {
  t: number;
  v: number | null;
  label: string;
  dot?: boolean;
}
export interface ChartSeries {
  key: string;
  label: string;
  color: string; // a CSS colour, normally var(--series-N)
  points: ChartPoint[];
}
export interface ChartEvent {
  t: number;
  n: number;
  label: string;
}

interface Props {
  title: string; // accessible name, also the table caption
  series: ChartSeries[];
  format: (v: number) => string;
  height?: number;
  domain?: [number, number];
  events?: ChartEvent[];
  shadeFrom?: number;
  shadeLabel?: string;
  refLine?: { v: number; label: string; side?: 'left' | 'right' };
  onZoom?: (from: number, to: number) => void;
  onReset?: () => void;
  valueHeader?: string;
}

const M = { top: 26, right: 18, bottom: 28, left: 50 };
const EVENT_TOP = 46; // room for two rows of event badges

export default function Chart({
  title, series, format, height = 340, domain, events = [], shadeFrom, shadeLabel, refLine, onZoom, onReset,
}: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<number | null>(null); // index into xs
  const [drag, setDrag] = useState<{ x0: number; x1: number } | null>(null);
  const [table, setTable] = useState(false);
  const clip = useId();

  useIsoLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    setWidth(Math.max(280, Math.round(el.getBoundingClientRect().width)));
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const view = useMemo(() => {
    const all = series.flatMap((s) => s.points);
    const t0 = domain ? domain[0] : Math.min(...all.map((p) => p.t));
    const t1 = domain ? domain[1] : Math.max(...all.map((p) => p.t));
    const vis = series.map((s) => ({ ...s, points: s.points.filter((p) => p.t >= t0 && p.t <= t1) }));
    const vals = vis.flatMap((s) => s.points).map((p) => p.v).filter((v): v is number => v != null);
    if (refLine) vals.push(refLine.v);
    const vmax = vals.length ? Math.max(...vals) : 1;
    const xs = Array.from(new Set(vis.flatMap((s) => s.points.filter((p) => p.v != null).map((p) => p.t)))).sort((a, b) => a - b);
    return { t0, t1, vis, vmax, xs };
  }, [series, domain, refLine]);

  const endLabels = series.length > 1;
  const longest = Math.max(...series.map((s) => s.label.length));
  const endNames = endLabels && width >= 720 && longest <= 20;
  const right = endLabels ? (endNames ? 52 + longest * 5.7 : 58) : M.right;
  const iw = width - M.left - right;
  const top = events.length ? EVENT_TOP : M.top;
  const ih = height - top - M.bottom;
  const x = scaleUtc().domain([view.t0, view.t1]).range([0, iw]);
  const y = scaleLinear().domain([0, view.vmax * 1.08]).nice(5).range([ih, 0]);
  const yTicks = y.ticks(5);
  const xTicks = x.ticks(Math.max(2, Math.floor(iw / 88)));
  const xFmt = x.tickFormat();
  const path = d3line<ChartPoint>().defined((p) => p.v != null).x((p) => x(p.t)).y((p) => y(p.v as number));

  // Break the line where consecutive points are far apart (sampled months in daily view).
  const gapBreak = (pts: ChartPoint[]) => {
    if (pts.length < 3) return pts;
    const gaps = pts.slice(1).map((p, i) => p.t - pts[i].t).sort((a, b) => a - b);
    const typical = gaps[Math.floor(gaps.length / 2)];
    const out: ChartPoint[] = [];
    pts.forEach((p, i) => {
      if (i > 0 && p.t - pts[i - 1].t > typical * 6) out.push({ t: p.t - 1, v: null, label: '' });
      out.push(p);
    });
    return out;
  };

  const hoverT = hover != null ? view.xs[hover] : null;
  const hoverRows = hoverT == null ? [] : view.vis.map((s) => ({ s, p: s.points.find((p) => p.t === hoverT && p.v != null) })).filter((r) => r.p);

  const locate = (clientX: number) => {
    const box = wrap.current!.getBoundingClientRect();
    return clientX - box.left - M.left;
  };
  const nearest = (px: number) => {
    const t = +x.invert(Math.max(0, Math.min(iw, px)));
    const i = bisectLeft(view.xs, t);
    if (i <= 0) return 0;
    if (i >= view.xs.length) return view.xs.length - 1;
    return t - view.xs[i - 1] < view.xs[i] - t ? i - 1 : i;
  };

  // direct end labels, dropped if they would collide
  const ends = view.vis
    .map((s) => {
      const last = [...s.points].reverse().find((p) => p.v != null);
      return last ? { s, last, py: y(last.v as number) } : null;
    })
    .filter((e): e is NonNullable<typeof e> => !!e)
    .sort((a, b) => a.py - b.py);
  const endsFit = endLabels && ends.every((e, i) => i === 0 || e.py - ends[i - 1].py >= 15);

  // badges that would touch their left neighbour go up a row
  let prevX = -99;
  let prevRow = 0;
  const visEvents = events.filter((e) => e.t >= view.t0 && e.t <= view.t1).map((e) => {
    const px = x(e.t);
    const row = px - prevX < 22 && prevRow === 0 ? 1 : 0;
    prevX = px;
    prevRow = row;
    return { ...e, row };
  });
  const tipLeft = hoverT != null ? M.left + x(hoverT) : 0;
  const tipFlip = tipLeft > width * 0.6;
  const tableRows = view.xs.slice(-400);

  return (
    <div className="chart">
      {series.length > 1 && (
        <ul className="legend" aria-label="Series">
          {series.map((s) => (
            <li key={s.key}>
              <span className="key" style={{ background: s.color }} />
              {s.label}
            </li>
          ))}
        </ul>
      )}
      <div className="plot" ref={wrap} style={{ height }}>
        {width > 0 && <svg
          width={width}
          height={height}
          role="img"
          aria-label={title}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
              e.preventDefault();
              const cur = hover ?? view.xs.length - 1;
              setHover(Math.max(0, Math.min(view.xs.length - 1, cur + (e.key === 'ArrowLeft' ? -1 : 1))));
            } else if (e.key === 'Escape') {
              setHover(null);
              onReset?.();
            }
          }}
          onBlur={() => setHover(null)}
        >
          <defs>
            <clipPath id={clip}>
              <rect x={-6} y={-6} width={iw + 12} height={ih + 12} />
            </clipPath>
          </defs>
          <g transform={`translate(${M.left},${top})`}>
            {shadeFrom != null && shadeFrom < view.t1 && (
              <g>
                <rect className="shade" x={Math.max(0, x(shadeFrom))} y={0} width={iw - Math.max(0, x(shadeFrom))} height={ih} />
                {shadeLabel && iw - Math.max(0, x(shadeFrom)) > 150 && (
                  <text className="tick" x={Math.max(0, x(shadeFrom)) + 6} y={ih - 8}>{shadeLabel}</text>
                )}
              </g>
            )}
            {yTicks.map((t) => (
              <g key={t} transform={`translate(0,${y(t)})`}>
                <line className={t === 0 ? 'base' : 'grid'} x2={iw} />
                <text className="tick num" x={-8} dy="0.32em" textAnchor="end">{format(t)}</text>
              </g>
            ))}
            {xTicks.map((t) => (
              <text key={+t} className="tick num" x={x(t)} y={ih + 18} textAnchor="middle">{xFmt(t)}</text>
            ))}
            {refLine && (
              <g transform={`translate(0,${y(refLine.v)})`}>
                <line className="ref" x2={iw} />
                {iw < 420 ? null : refLine.side === 'right'
                  ? <text className="tick" x={iw - 4} y={15} textAnchor="end">{refLine.label}</text>
                  : <text className="tick" x={4} y={-5}>{refLine.label}</text>}
              </g>
            )}
            {visEvents.map((e) => (
              <g key={e.n} transform={`translate(${x(e.t)},0)`}>
                <line className="ref" y1={-4 - e.row * 20} y2={ih} />
                <circle className="badge" cy={-14 - e.row * 20} r={9} />
                <text className="badge-n" y={-14 - e.row * 20} dy="0.34em" textAnchor="middle">{e.n}</text>
                <title>{e.label}</title>
              </g>
            ))}
            <g clipPath={`url(#${clip})`}>
              {view.vis.map((s) => (
                <g key={s.key}>
                  <path className="line" d={path(gapBreak(s.points)) ?? ''} stroke={s.color} />
                  {s.points.filter((p) => p.dot && p.v != null).map((p) => (
                    <circle key={p.t} className="dot" cx={x(p.t)} cy={y(p.v as number)} r={4} fill={s.color} />
                  ))}
                </g>
              ))}
            </g>
            {endsFit && ends.map((e) => (
              <text key={e.s.key} className="end" x={iw + 10} y={e.py} dy="0.32em">
                <tspan className="end-v">{format(e.last.v as number)}</tspan>{endNames ? ` ${e.s.label}` : ''}
              </text>
            ))}
            {!endLabels && ends[0] && (
              <text className="end end-v" x={Math.min(iw - 4, x(ends[0].last.t) - 8)} y={ends[0].py - 12} textAnchor="end">
                {format(ends[0].last.v as number)}
              </text>
            )}
            {hoverT != null && (
              <g pointerEvents="none">
                <line className="cross" x1={x(hoverT)} x2={x(hoverT)} y2={ih} />
                {hoverRows.map((r) => (
                  <circle key={r.s.key} className="dot" cx={x(hoverT)} cy={y(r.p!.v as number)} r={5} fill={r.s.color} />
                ))}
              </g>
            )}
            {drag && <rect className="brush" x={Math.min(drag.x0, drag.x1)} y={0} width={Math.abs(drag.x1 - drag.x0)} height={ih} />}
            <rect
              className="hit"
              x={0}
              y={0}
              width={iw}
              height={ih}
              style={{ cursor: onZoom ? 'crosshair' : 'default' }}
              onPointerMove={(e) => {
                const px = locate(e.clientX);
                setHover(nearest(px));
                if (drag) setDrag({ x0: drag.x0, x1: Math.max(0, Math.min(iw, px)) });
              }}
              onPointerLeave={() => { if (!drag) setHover(null); }}
              onPointerDown={(e) => {
                if (!onZoom || e.pointerType === 'touch') return;
                (e.target as Element).setPointerCapture(e.pointerId);
                const px = locate(e.clientX);
                setDrag({ x0: px, x1: px });
              }}
              onPointerUp={() => {
                if (drag && Math.abs(drag.x1 - drag.x0) > 12 && onZoom) {
                  onZoom(+x.invert(Math.min(drag.x0, drag.x1)), +x.invert(Math.max(drag.x0, drag.x1)));
                }
                setDrag(null);
              }}
              onDoubleClick={() => onReset?.()}
            />
          </g>
        </svg>}
        {hoverT != null && hoverRows.length > 0 && !drag && (
          <div className="tip" style={tipFlip ? { right: width - tipLeft + 12 } : { left: tipLeft + 12 }} role="status">
            <div className="tip-h">{hoverRows[0].p!.label}</div>
            {hoverRows.map((r) => (
              <div className="tip-r" key={r.s.key}>
                <span className="key" style={{ background: r.s.color }} />
                <strong>{format(r.p!.v as number)}</strong>
                <span>{r.s.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      {visEvents.length > 0 && (
        <ol className="events">
          {visEvents.map((e) => (
            <li key={e.n}><span className="badge-inline">{e.n}</span>{e.label}</li>
          ))}
        </ol>
      )}
      <div className="chart-foot">
        <button type="button" className="link" aria-expanded={table} onClick={() => setTable(!table)}>
          {table ? 'Hide table' : 'View as table'}
        </button>
        {onZoom && <span className="hint">Drag across the chart to zoom. Double-click to reset.</span>}
      </div>
      {table && (
        <div className="table-wrap">
          <table>
            <caption>{title}{view.xs.length > tableRows.length ? ` (latest ${tableRows.length} rows; the CSV has all of them)` : ''}</caption>
            <thead>
              <tr>
                <th scope="col">Period</th>
                {series.map((s) => <th scope="col" key={s.key}>{s.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {[...tableRows].reverse().map((t) => {
                const cells = view.vis.map((s) => s.points.find((p) => p.t === t));
                return (
                  <tr key={t}>
                    <th scope="row">{cells.find((c) => c)?.label}</th>
                    {cells.map((c, i) => <td key={i}>{c && c.v != null ? format(c.v) : ''}</td>)}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
