'use client';

import { area as d3area, curveMonotoneX, line as d3line } from 'd3-shape';
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { indexAtX, nearestByTime, yDomain } from './scale';

export interface ChartPoint {
  t: number;
  v: number;
}

export interface ChartMarker {
  t: number;
  label: string;
}

interface Props {
  points: ChartPoint[];
  /** Dashed reference line, usually the period's starting value */
  baseline?: number;
  markers?: ChartMarker[];
  /** Called with the scrubbed index, or null when the pointer leaves / lifts. Throttled to animation frames. */
  onScrub?: (index: number | null) => void;
  height?: number;
  ariaLabel: string;
  /** Text for each row of the screen-reader table */
  describe?: (p: ChartPoint) => { label: string; value: string };
  className?: string;
}

const PAD_Y = 10;

/**
 * The ledger-line chart (spec §5.7, §7.10). One ink-blue line, faint fill, no axes or gridlines.
 * Scrubbing tracks the pointer 1:1 by writing transforms directly (no React state per move).
 */
export function PerformanceChart({ points, baseline, markers = [], onScrub, height = 200, ariaLabel, describe, className }: Props) {
  const id = useId().replace(/:/g, '');
  const wrapRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<SVGGElement>(null);
  const [width, setWidth] = useState(0);
  const scrubIndex = useRef<number | null>(null);
  const frame = useRef(0);
  const dragging = useRef(false);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(el);
    setWidth(Math.round(el.getBoundingClientRect().width));
    return () => ro.disconnect();
  }, []);

  const geo = useMemo(() => {
    if (points.length < 2 || width === 0) return null;
    const [lo, hi] = yDomain(
      points.map((p) => p.v),
      baseline,
    );
    const n = points.length;
    const x = (i: number) => (n === 1 ? 0 : (i / (n - 1)) * width);
    const y = (v: number) => PAD_Y + (1 - (v - lo) / (hi - lo)) * (height - PAD_Y * 2);
    const line = d3line<ChartPoint>()
      .x((_, i) => x(i))
      .y((p) => y(p.v))
      .curve(curveMonotoneX)(points);
    const fill = d3area<ChartPoint>()
      .x((_, i) => x(i))
      .y0(height)
      .y1((p) => y(p.v))
      .curve(curveMonotoneX)(points);
    return { x, y, line: line ?? '', fill: fill ?? '', n };
  }, [points, baseline, width, height]);

  const placeCursor = useCallback(
    (i: number | null) => {
      const g = cursorRef.current;
      if (!g || !geo) return;
      if (i === null) {
        g.style.opacity = '0';
        return;
      }
      g.style.opacity = '1';
      const cx = geo.x(i);
      const cy = geo.y(points[i].v);
      g.querySelector('line')?.setAttribute('transform', `translate(${cx} 0)`);
      g.querySelector('circle')?.setAttribute('transform', `translate(${cx} ${cy})`);
    },
    [geo, points],
  );

  const emit = useCallback(
    (i: number | null) => {
      if (scrubIndex.current === i) return;
      scrubIndex.current = i;
      placeCursor(i);
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => onScrub?.(i));
    },
    [onScrub, placeCursor],
  );

  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  useEffect(() => {
    scrubIndex.current = null;
    placeCursor(null);
  }, [points, placeCursor]);

  const indexFromEvent = (e: React.PointerEvent) => {
    const rect = wrapRef.current!.getBoundingClientRect();
    return indexAtX(e.clientX - rect.left, rect.width, points.length);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (!geo) return;
    dragging.current = true;
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    emit(indexFromEvent(e));
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!geo) return;
    if (e.pointerType === 'mouse' || dragging.current) emit(indexFromEvent(e));
  };
  const end = () => {
    dragging.current = false;
    emit(null);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!geo) return;
    const cur = scrubIndex.current ?? points.length - 1;
    if (e.key === 'ArrowLeft') emit(Math.max(0, cur - 1));
    else if (e.key === 'ArrowRight') emit(Math.min(points.length - 1, cur + 1));
    else if (e.key === 'Home') emit(0);
    else if (e.key === 'End') emit(points.length - 1);
    else if (e.key === 'Escape') emit(null);
    else return;
    e.preventDefault();
  };

  const markerIdx = useMemo(() => markers.map((m) => ({ ...m, i: nearestByTime(points, m.t) })), [markers, points]);
  const sample = useMemo(() => {
    const step = Math.max(1, Math.floor(points.length / 12));
    return points.filter((_, i) => i % step === 0 || i === points.length - 1);
  }, [points]);

  return (
    <div ref={wrapRef} className={cn('relative w-full select-none', className)} style={{ height }}>
      {geo && (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={ariaLabel}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onBlur={() => emit(null)}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={end}
          onPointerCancel={end}
          onPointerLeave={(e) => e.pointerType === 'mouse' && end()}
          className="block cursor-crosshair touch-pan-y overflow-visible rounded-md outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        >
          <defs>
            <linearGradient id={`fill-${id}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="var(--color-accent)" stopOpacity="0.14" />
              <stop offset="1" stopColor="var(--color-accent)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <g key={`${points.length}-${points[0]?.t}`} className="motion-safe:animate-[fade-in_180ms_var(--ease-out)]">
            {baseline !== undefined && (
              <line
                x1={0}
                x2={width}
                y1={geo.y(baseline)}
                y2={geo.y(baseline)}
                stroke="var(--color-ink-3)"
                strokeOpacity={0.55}
                strokeDasharray="2 4"
                strokeWidth={1}
              />
            )}
            <path d={geo.fill} fill={`url(#fill-${id})`} />
            <path d={geo.line} fill="none" stroke="var(--color-accent)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            {markerIdx.map((m) => (
              <circle key={`${m.t}-${m.label}`} cx={geo.x(m.i)} cy={geo.y(points[m.i].v)} r={4} fill="var(--color-surface)" stroke="var(--color-accent)" strokeWidth={2}>
                <title>{m.label}</title>
              </circle>
            ))}
          </g>
          <g ref={cursorRef} style={{ opacity: 0 }} pointerEvents="none">
            <line y1={0} y2={height} stroke="var(--color-ink-3)" strokeWidth={1} strokeOpacity={0.6} />
            <circle r={5} fill="var(--color-surface)" stroke="var(--color-accent)" strokeWidth={2.5} />
          </g>
        </svg>
      )}
      {describe && (
        <div className="sr-only">
        <table>
          <caption>{ariaLabel}</caption>
          <tbody>
            {sample.map((p) => {
              const d = describe(p);
              return (
                <tr key={p.t}>
                  <th scope="row">{d.label}</th>
                  <td>{d.value}</td>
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
