import { describe, it, expect } from 'vitest';
import { buildSeries, periodChange } from '@/lib/calc/series';
import { day, fxUsdOnly, tx } from '../fixtures/portfolio';

describe('buildSeries', () => {
  const prices = {
    AAPL: [
      { t: day('2026-01-05'), v: 100 },
      { t: day('2026-01-06'), v: 110 },
      { t: day('2026-01-07'), v: 120 },
    ],
  };
  const txs = [
    tx({ symbol: 'AAPL', type: 'buy', quantity: 1, price: 100, date: '2026-01-05' }),
    tx({ symbol: 'AAPL', type: 'buy', quantity: 1, price: 110, date: '2026-01-06' }),
  ];

  it('steps the flow on the day of a contribution', () => {
    const s = buildSeries(txs, prices, { AAPL: 'USD' }, fxUsdOnly, day('2026-01-05'), day('2026-01-07'));
    expect(s.map((p) => p.value)).toEqual([100, 220, 240]);
    expect(s.map((p) => p.flow)).toEqual([100, 210, 210]);
  });

  it('excludes contributions from the period gain', () => {
    const s = buildSeries(txs, prices, { AAPL: 'USD' }, fxUsdOnly, day('2026-01-05'), day('2026-01-07'));
    const { gain } = periodChange(s);
    expect(gain).toBeCloseTo(240 - 100 - 110, 6);
  });

  it('starts from an empty baseline when the range begins before the first trade', () => {
    const s = buildSeries(txs, prices, { AAPL: 'USD' }, fxUsdOnly, day('2026-01-01'), day('2026-01-07'));
    expect(s[0]).toMatchObject({ value: 0, flow: 0 });
    const { gain, pct } = periodChange(s);
    expect(gain).toBeCloseTo(30, 6);
    expect(pct).toBeCloseTo((30 / 210) * 100, 6);
  });

  it('reports change up to a scrubbed index', () => {
    const s = buildSeries(txs, prices, { AAPL: 'USD' }, fxUsdOnly, day('2026-01-05'), day('2026-01-07'));
    expect(periodChange(s, 1).gain).toBeCloseTo(220 - 100 - 110, 6);
  });

  it('returns no points when there are no transactions', () => {
    expect(buildSeries([], prices, {}, fxUsdOnly, day('2026-01-05'), day('2026-01-07'))).toEqual([]);
  });
});
