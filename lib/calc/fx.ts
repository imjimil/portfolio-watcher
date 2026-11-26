import { parseLocalDate } from '@/lib/format';
import type { Currency, PricePoint } from '@/types/domain';

/** Rates convert one unit of a listing currency into the base currency. */
export interface FxTable {
  base: Currency;
  current: Record<Currency, number>;
  daily: Record<Currency, PricePoint[]>;
}

const DAY = 86_400_000;

/** Last point at or before `t` (points sorted ascending). */
export function valueAt(points: PricePoint[] | undefined, t: number): number | undefined {
  if (!points || points.length === 0) return undefined;
  let lo = 0;
  let hi = points.length - 1;
  if (points[0].t > t) return undefined;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (points[mid].t <= t) lo = mid;
    else hi = mid - 1;
  }
  return points[lo].v;
}

export function endOfDay(date: string): number {
  return parseLocalDate(date).getTime() + DAY - 1;
}

/**
 * Rate from `from` into the base currency.
 * With a date: the daily rate on or before that date, else the earliest known daily rate, else the current rate
 * (`fallback: true` whenever we didn't find the rate for that exact period). Without a date: the current rate.
 * Returns null when no rate exists at all.
 */
export function rate(fx: FxTable, from: Currency, date?: string | number): { rate: number; fallback: boolean } | null {
  if (from === fx.base) return { rate: 1, fallback: false };
  const daily = fx.daily[from];
  const current = fx.current[from];
  if (date === undefined) {
    if (Number.isFinite(current) && current > 0) return { rate: current, fallback: false };
    const last = daily?.[daily.length - 1]?.v;
    return last ? { rate: last, fallback: true } : null;
  }
  const t = typeof date === 'number' ? date : endOfDay(date);
  const exact = valueAt(daily, t);
  if (exact) return { rate: exact, fallback: false };
  if (daily && daily.length > 0) return { rate: daily[0].v, fallback: true };
  if (Number.isFinite(current) && current > 0) return { rate: current, fallback: true };
  return null;
}
