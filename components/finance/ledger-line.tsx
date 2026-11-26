'use client';

import { useState, useSyncExternalStore } from 'react';
import { PerformanceChart, type ChartMarker, type ChartPoint } from '@/components/charts/performance-chart';
import { Segmented } from '@/components/ui/segmented';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/cn';
import { formatMoney } from '@/lib/format';
import type { Range } from '@/types/domain';
import { Delta, HeroAmount } from './money';

export const RANGE_OPTIONS: { value: Range; label: string }[] = [
  { value: '1d', label: '1D' },
  { value: '1w', label: '1W' },
  { value: '1m', label: '1M' },
  { value: '6m', label: '6M' },
  { value: 'ytd', label: 'YTD' },
  { value: 'all', label: 'All' },
];

export const RANGE_PHRASE: Record<Range, string> = {
  '1d': 'today',
  '1w': 'past week',
  '1m': 'past month',
  '6m': 'past 6 months',
  ytd: 'this year',
  '1y': 'past year',
  all: 'since you started',
};

const dayFmt = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' });
const timeFmt = new Intl.DateTimeFormat('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' });

export function scrubDateLabel(t: number, range: Range) {
  return range === '1d' || range === '1w' ? timeFmt.format(t) : dayFmt.format(t);
}

const rangeListeners = new Set<() => void>();

/** Per-viewer remembered period (a convenience only; falls back silently). */
export function useRememberedRange(key: string, fallback: Range): [Range, (r: Range) => void] {
  const stored = useSyncExternalStore(
    (cb) => {
      rangeListeners.add(cb);
      return () => rangeListeners.delete(cb);
    },
    () => {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    () => null,
  );
  const range = stored && RANGE_OPTIONS.some((o) => o.value === stored) ? (stored as Range) : fallback;
  const set = (r: Range) => {
    try {
      localStorage.setItem(key, r);
    } catch {
      /* ignore */
    }
    rangeListeners.forEach((l) => l());
  };
  return [range, set];
}

export interface LedgerLineProps {
  sentence: React.ReactNode;
  amount: number | null;
  currency: string | null;
  /** Change for the selected period when not scrubbing */
  delta: { amount: number; pct: number } | null;
  range: Range;
  onRangeChange: (r: Range) => void;
  points: ChartPoint[];
  chartLoading?: boolean;
  baseline?: number;
  markers?: ChartMarker[];
  /** Change from the period start to point i */
  deltaAt: (i: number) => { amount: number; pct: number };
  footnote?: React.ReactNode;
  className?: string;
  chartHeight?: number;
  ariaSubject: string;
}

/**
 * The signature unit (spec §5.7): a plain sentence, the hero amount, the period change, and the chart.
 * Scrubbing the chart rewrites all three to that moment; letting go returns them to now.
 */
export function LedgerLine({
  sentence,
  amount,
  currency,
  delta,
  range,
  onRangeChange,
  points,
  chartLoading,
  baseline,
  markers,
  deltaAt,
  footnote,
  className,
  chartHeight = 200,
  ariaSubject,
}: LedgerLineProps) {
  const [scrub, setScrub] = useState<number | null>(null);
  const scrubbing = scrub !== null && points[scrub] !== undefined;
  const shownAmount = scrubbing ? points[scrub!].v : amount;
  const shownDelta = scrubbing ? deltaAt(scrub!) : delta;
  const label = scrubbing ? `since ${scrubDateLabel(points[0].t, range).replace(/, \d{4}$/, '')}` : RANGE_PHRASE[range];

  return (
    <section aria-label={`${ariaSubject} overview`} className={className}>
      <p className="type-sentence min-h-[1.5rem] max-w-[34ch] text-ink-2 md:max-w-[60ch]" aria-live="polite">
        {scrubbing ? scrubDateLabel(points[scrub!].t, range) : sentence}
      </p>
      <div className="mt-1 flex items-baseline gap-2.5">
        {shownAmount !== null && currency ? (
          <>
            <HeroAmount amount={shownAmount} currency={currency} />
            <span className="type-label text-ink-3">{currency}</span>
          </>
        ) : (
          <Skeleton className="my-1.5 h-10 w-56 lg:h-14 lg:w-72" />
        )}
      </div>
      <div className="type-ui mt-1 min-h-5">
        {shownDelta && currency ? (
          <>
            <Delta amount={shownDelta.amount} pct={shownDelta.pct} currency={currency} />{' '}
            <span className="font-normal text-ink-3">{label}</span>
          </>
        ) : (
          <Skeleton className="h-4 w-48" />
        )}
      </div>

      <div className="mt-5" style={{ height: chartHeight }}>
        {chartLoading || points.length < 2 ? (
          <div className={cn('h-full w-full rounded-md', chartLoading && 'bg-[linear-gradient(to_top,var(--color-accent-soft),transparent)] opacity-60')} aria-hidden />
        ) : (
          <PerformanceChart
            points={points}
            baseline={baseline}
            markers={markers}
            onScrub={setScrub}
            height={chartHeight}
            ariaLabel={`${ariaSubject}, ${RANGE_PHRASE[range]}. Drag or use arrow keys to see past values.`}
            describe={(p) => ({ label: scrubDateLabel(p.t, range), value: currency ? formatMoney(p.v, currency) : String(p.v) })}
          />
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Period" size="sm" value={range} onChange={onRangeChange} options={RANGE_OPTIONS} />
        {footnote}
      </div>
    </section>
  );
}
