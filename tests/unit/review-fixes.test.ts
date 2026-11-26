import { describe, it, expect } from 'vitest';
import { buildSeries, periodChange, withPreviousClose } from '@/lib/calc/series';
import { sortTransactions, wouldGoNegative } from '@/lib/calc/ledger';
import { summarySentence } from '@/lib/summary';
import type { Summary } from '@/lib/calc/holdings';
import { day, fxUsdOnly, tx } from '../fixtures/portfolio';

describe('series ignores holdings it has no prices for', () => {
  it('does not report an unpriced buy as a loss', () => {
    const prices = { AAPL: [{ t: day('2026-01-05'), v: 100 }, { t: day('2026-01-06'), v: 110 }] };
    const txs = [
      tx({ symbol: 'AAPL', type: 'buy', quantity: 1, price: 100, date: '2026-01-05' }),
      tx({ symbol: 'DELISTED', type: 'buy', quantity: 10, price: 50, date: '2026-01-05' }),
    ];
    const s = buildSeries(txs, prices, { AAPL: 'USD', DELISTED: 'USD' }, fxUsdOnly, day('2026-01-01'), day('2026-01-06'));
    expect(periodChange(s).gain).toBeCloseTo(10, 6);
  });
});

describe('withPreviousClose', () => {
  it('prepends the previous close to intraday points', () => {
    const pts = [{ t: day('2026-11-25') - 3_600_000, v: 101 }, { t: day('2026-11-25'), v: 102 }];
    const r = withPreviousClose(pts, 100);
    expect(r[0].v).toBe(100);
    expect(r).toHaveLength(3);
  });
  it('leaves a daily-close fallback alone (market closed)', () => {
    const pts = [{ t: day('2026-11-26'), v: 99 }, { t: day('2026-11-27'), v: 100 }];
    expect(withPreviousClose(pts, 100)).toEqual(pts);
  });
});

describe('ledger ordering and oversell', () => {
  it('applies buys before sells on the same date', () => {
    const sell = tx({ symbol: 'A', type: 'sell', quantity: 5, price: 1, date: '2026-01-02' });
    const buy = tx({ symbol: 'A', type: 'buy', quantity: 5, price: 1, date: '2026-01-02' });
    expect(sortTransactions([sell, buy]).map((t) => t.type)).toEqual(['buy', 'sell']);
  });
  it('catches a backdated sell that overdraws a later sale', () => {
    const txs = [
      tx({ symbol: 'A', type: 'buy', quantity: 10, price: 1, date: '2026-01-10' }),
      tx({ symbol: 'A', type: 'sell', quantity: 10, price: 1, date: '2026-03-10' }),
    ];
    const r = wouldGoNegative(txs, { symbol: 'A', type: 'sell', quantity: 10, date: '2026-02-10' });
    expect(r).toEqual({ date: '2026-03-10', available: 0 });
  });
  it('catches lowering a buy below later sells when editing', () => {
    const buy = tx({ symbol: 'A', type: 'buy', quantity: 10, price: 1, date: '2026-01-10' });
    const txs = [buy, tx({ symbol: 'A', type: 'sell', quantity: 8, price: 1, date: '2026-03-10' })];
    expect(wouldGoNegative(txs, { symbol: 'A', type: 'buy', quantity: 5, date: '2026-01-10' }, buy.id)).not.toBeNull();
  });
  it('allows a valid sell', () => {
    const txs = [tx({ symbol: 'A', type: 'buy', quantity: 10, price: 1, date: '2026-01-10' })];
    expect(wouldGoNegative(txs, { symbol: 'A', type: 'sell', quantity: 10, date: '2026-02-10' })).toBeNull();
  });
});

describe('summary sentence on a closed market', () => {
  it('says markets are closed rather than calling it a quiet day', () => {
    const s = { base: 'CAD', value: 1, costBasis: 0, invested: 0, unrealized: 0, realized: 0, dividends: 0, totalReturn: 0, totalReturnPct: 0, dayChange: 0.5, dayChangePct: 0.02, holdingsCount: 1, unpricedCount: 0, fxFallback: false } as Summary;
    expect(summarySentence({ summary: s, holdings: [], marketOpen: false, lastClose: { weekday: 'Friday' }, empty: false })).toBe('Markets are closed. Friday was a quiet day for your portfolio.');
  });
});
