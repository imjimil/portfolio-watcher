'use client';

import { curveMonotoneX, line as d3line } from 'd3-shape';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { formatPercent } from '@/lib/format';
import type { PricePoint } from '@/types/domain';
import { yDomain } from './scale';

export interface IndexedSeries {
  key: string;
  label: string;
  points: PricePoint[];
}

/** Rebase each series to 100 at its first point so different units share one axis (never a dual axis). */
export function indexSeries(points: PricePoint[]): PricePoint[] {
  const first = points.find((p) => p.v !== 0)?.v;
  if (!first) return [];
  return points.map((p) => ({ t: p.t, v: (p.v / first) * 100 }));
}

export function IndexedLines({ series, height = 180, ariaLabel }: { series: IndexedSeries[]; height?: number; ariaLabel: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const indexed = useMemo(() => series.map((s) => ({ ...s, pts: indexSeries(s.points) })).filter((s) => s.pts.length > 1), [series]);
  const labelW = 64;
  const plotW = Math.max(0, width - labelW);
  const all = indexed.flatMap((s) => s.pts);
  const tMin = Math.min(...all.map((p) => p.t));
  const tMax = Math.max(...all.map((p) => p.t));
  const [lo, hi] = all.length ? yDomain(all.map((p) => p.v), 100) : [90, 110];
  const x = (t: number) => (tMax === tMin ? 0 : ((t - tMin) / (tMax - tMin)) * plotW);
  const y = (v: number) => 8 + (1 - (v - lo) / (hi - lo)) * (height - 16);

  return (
    <div ref={ref} className="w-full">
      {width > 0 && indexed.length > 0 && (
        <svg width={width} height={height} role="img" aria-label={ariaLabel} className="block overflow-visible">
          <line x1={0} x2={plotW} y1={y(100)} y2={y(100)} stroke="var(--color-ink-3)" strokeOpacity={0.5} strokeDasharray="2 4" />
          {indexed.map((s, i) => {
            const d = d3line<PricePoint>().x((p) => x(p.t)).y((p) => y(p.v)).curve(curveMonotoneX)(s.pts);
            const last = s.pts[s.pts.length - 1];
            return (
              <g key={s.key}>
                <path d={d ?? ''} fill="none" stroke={`var(--color-cat-${(i % 6) + 1})`} strokeWidth={2} strokeLinejoin="round" />
                <text x={plotW + 8} y={y(last.v)} dominantBaseline="middle" className="fill-ink-2 font-sans text-[12px] font-medium">
                  {formatPercent(last.v - 100, { sign: true })}
                </text>
              </g>
            );
          })}
        </svg>
      )}
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5">
        {indexed.map((s, i) => (
          <li key={s.key} className="type-meta flex items-center gap-2 text-ink-2">
            <span aria-hidden className="h-0.5 w-4 rounded-full" style={{ background: `var(--color-cat-${(i % 6) + 1})` }} />
            {s.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
