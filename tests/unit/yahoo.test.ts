import { describe, it, expect, vi } from 'vitest';
import { parseChart, rangeToYahoo, loadHistory, marketStateAt } from '@/lib/market/yahoo';
import tsx1d from '../fixtures/yahoo-chart-tsx-1d.json';
import intraday from '../fixtures/yahoo-chart-intraday.json';
import fx from '../fixtures/yahoo-chart-fx.json';

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

describe('parseChart', () => {
  it('reads a TSX quote with its currency and prior close', () => {
    const r = parseChart(tsx1d)!;
    const meta = tsx1d.chart.result[0].meta;
    expect(r.quote.currency).toBe('CAD');
    expect(r.quote.price).toBe(meta.regularMarketPrice);
    expect(r.quote.previousClose).toBe(meta.chartPreviousClose);
    expect(r.quote.name).toBe('Shopify Inc.');
    expect(r.quote.exchange).toBe('Toronto');
  });

  it('returns null when the price is missing instead of a zero quote', () => {
    const j = clone(tsx1d);
    delete (j.chart.result[0].meta as Record<string, unknown>).regularMarketPrice;
    expect(parseChart(j)).toBeNull();
  });

  it('drops null closes from the points', () => {
    const r = parseChart(intraday)!;
    expect(r.points.every((p) => Number.isFinite(p.v))).toBe(true);
    expect(r.points.length).toBeGreaterThan(0);
  });

  it('parses an FX pair', () => {
    expect(parseChart(fx)!.quote.price).toBeGreaterThan(1);
  });

  it('converts pence quotes to pounds', () => {
    const j = clone(tsx1d);
    const m = j.chart.result[0].meta as Record<string, unknown>;
    m.currency = 'GBp';
    m.regularMarketPrice = 250;
    m.chartPreviousClose = 240;
    const r = parseChart(j)!;
    expect(r.quote.currency).toBe('GBP');
    expect(r.quote.price).toBe(2.5);
    expect(r.quote.previousClose).toBe(2.4);
  });
});

describe('rangeToYahoo', () => {
  it('maps app ranges to Yahoo range and interval', () => {
    expect(rangeToYahoo('1d')).toEqual({ range: '1d', interval: '5m' });
    expect(rangeToYahoo('1w')).toEqual({ range: '5d', interval: '30m' });
    expect(rangeToYahoo('1m')).toEqual({ range: '1mo', interval: '1d' });
    expect(rangeToYahoo('all')).toEqual({ range: 'max', interval: '1wk' });
  });
});

describe('loadHistory', () => {
  it('falls back to the last two daily closes when 1D has no intraday points', async () => {
    const empty = clone(intraday);
    empty.chart.result[0].timestamp = [];
    empty.chart.result[0].indicators.quote[0].close = [];
    const daily = clone(tsx1d);
    daily.chart.result[0].timestamp = [1, 2, 3];
    daily.chart.result[0].indicators.quote[0].close = [10, 11, 12];
    const fetchJson = vi.fn().mockResolvedValueOnce(empty).mockResolvedValueOnce(daily);
    const r = await loadHistory('AAPL', '1d', fetchJson);
    expect(fetchJson).toHaveBeenCalledTimes(2);
    expect(r.points.map((p) => p.v)).toEqual([11, 12]);
  });
});

describe('marketStateAt', () => {
  const period = { pre: { start: 100, end: 200 }, regular: { start: 200, end: 300 }, post: { start: 300, end: 400 } };
  it('classifies the session', () => {
    expect(marketStateAt(period, 250)).toBe('open');
    expect(marketStateAt(period, 150)).toBe('pre');
    expect(marketStateAt(period, 350)).toBe('post');
    expect(marketStateAt(period, 500)).toBe('closed');
    expect(marketStateAt(undefined, 500)).toBe('closed');
  });
});
