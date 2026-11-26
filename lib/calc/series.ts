import { parseLocalDate } from '@/lib/format';
import type { Currency, PricePoint, Transaction } from '@/types/domain';
import { rate, valueAt, type FxTable } from './fx';
import { applyTransaction, emptyPosition, sortTransactions, type PositionState } from './ledger';

export interface SeriesPoint {
  t: number;
  value: number;
  /** Cumulative net external flow in base currency (buys +, sells −, dividends −) */
  flow: number;
  /** Cumulative money put in (buys only) */
  inflow: number;
}

/**
 * Portfolio value over time, rebuilt from transactions and per-symbol prices.
 * Points: `from` plus every price timestamp inside [from, to]. A transaction counts from the start of its date.
 */
export function buildSeries(
  txs: Transaction[],
  prices: Record<string, PricePoint[]>,
  currencies: Record<string, Currency>,
  fx: FxTable,
  from: number,
  to: number,
): SeriesPoint[] {
  // A holding with no prices at all can't be valued, so its flows are left out too (otherwise a buy reads as a loss).
  const priced = txs.filter((t) => (prices[t.symbol]?.length ?? 0) > 0);
  if (priced.length === 0) return [];
  const sorted = sortTransactions(priced);
  const stamps = new Set<number>([from]);
  for (const pts of Object.values(prices)) for (const p of pts) if (p.t >= from && p.t <= to) stamps.add(p.t);
  const times = [...stamps].sort((a, b) => a - b);

  const positions = new Map<string, PositionState>();
  let flow = 0;
  let inflow = 0;
  let next = 0;
  const out: SeriesPoint[] = [];

  for (const t of times) {
    while (next < sorted.length && parseLocalDate(sorted[next].date).getTime() <= t) {
      const tr = sorted[next];
      let pos = positions.get(tr.symbol);
      if (!pos) {
        pos = emptyPosition(tr.symbol, currencies[tr.symbol] ?? 'USD');
        positions.set(tr.symbol, pos);
      }
      const f = applyTransaction(pos, tr, fx);
      flow += f.flow;
      inflow += f.inflow;
      next += 1;
    }
    let value = 0;
    for (const pos of positions.values()) {
      if (pos.quantity <= 0) continue;
      const series = prices[pos.symbol];
      const price = valueAt(series, t) ?? series?.[0]?.v;
      if (price === undefined) continue;
      const r = rate(fx, pos.currency, t)?.rate ?? rate(fx, pos.currency)?.rate;
      if (r === undefined) continue;
      value += pos.quantity * price * r;
    }
    out.push({ t, value, flow, inflow });
  }
  return out;
}

/**
 * For the 1D chart: start the line at yesterday's close when the points are today's intraday ticks. When the market
 * is closed the history is already the last two daily closes, which carry their own starting point.
 */
export function withPreviousClose(points: { t: number; v: number }[], previousClose: number) {
  if (points.length === 0) return points;
  const first = new Date(points[0].t);
  const last = new Date(points[points.length - 1].t);
  const sameDay = first.toDateString() === last.toDateString();
  return sameDay ? [{ t: points[0].t - 1, v: previousClose }, ...points] : points;
}

/** Gain from the first point to `atIndex` (default: last), net of money added or taken out. */
export function periodChange(series: SeriesPoint[], atIndex = series.length - 1): { gain: number; pct: number } {
  if (series.length === 0) return { gain: 0, pct: 0 };
  const s = series[0];
  const e = series[Math.max(0, Math.min(atIndex, series.length - 1))];
  const gain = e.value - s.value - (e.flow - s.flow);
  const den = s.value + (e.inflow - s.inflow);
  return { gain, pct: den > 0 ? (gain / den) * 100 : 0 };
}
