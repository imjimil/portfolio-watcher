import { describe, it, expect } from 'vitest';
import { computePortfolio } from '@/lib/calc/holdings';
import { calculateHoldings } from '../fixtures/legacy-calculator';
import { fxCad, fxUsdOnly, mixed, mixedQuotes, quote, tx } from '../fixtures/portfolio';

const finite = (o: object) =>
  Object.values(o).forEach((v) => {
    if (typeof v === 'number') expect(Number.isFinite(v)).toBe(true);
  });

describe('computePortfolio', () => {
  it('matches the legacy engine for a USD-only, buys-only portfolio', () => {
    const txs = [
      tx({ symbol: 'AAPL', type: 'buy', quantity: 5, price: 150, date: '2024-01-02', fees: 1 }),
      tx({ symbol: 'AAPL', type: 'buy', quantity: 3, price: 170, date: '2024-05-02' }),
      tx({ symbol: 'MSFT', type: 'buy', quantity: 2, price: 400, date: '2024-02-02' }),
    ];
    const quotes = { AAPL: quote('AAPL', 210, 205, 'USD'), MSFT: quote('MSFT', 480, 470, 'USD') };
    const legacy = calculateHoldings(txs, { AAPL: 210, MSFT: 480 });
    const { summary, holdings } = computePortfolio(txs, quotes, fxUsdOnly);
    const legacyValue = legacy.reduce((s, h) => s + h.currentValue, 0);
    const legacyCost = legacy.reduce((s, h) => s + h.totalCost, 0);
    expect(summary.value).toBeCloseTo(legacyValue, 6);
    expect(summary.costBasis).toBeCloseTo(legacyCost, 6);
    expect(summary.unrealized).toBeCloseTo(legacyValue - legacyCost, 6);
    expect(holdings.find((h) => h.symbol === 'AAPL')!.avgCost).toBeCloseTo(legacy.find((h) => h.symbol === 'AAPL')!.averageCost, 6);
  });

  it('converts a mixed CAD/USD portfolio into the base currency', () => {
    const { summary } = computePortfolio(mixed, mixedQuotes, fxCad);
    expect(summary.base).toBe('CAD');
    expect(summary.value).toBeCloseTo(1368, 6); // 10*120 + 10*12*1.40
    expect(summary.costBasis).toBeCloseTo(1130, 6); // 1000 + 10*10*1.30
    expect(summary.unrealized).toBeCloseTo(238, 6);
  });

  it('keeps realized gains after a full sale and drops the holding', () => {
    const txs = [...mixed, tx({ symbol: 'SHOP.TO', type: 'sell', quantity: 10, price: 150, date: '2024-06-03' })];
    const { summary, holdings } = computePortfolio(txs, mixedQuotes, fxCad);
    expect(holdings.map((h) => h.symbol)).toEqual(['SOFI']);
    expect(summary.realized).toBeCloseTo(500, 6);
    expect(summary.totalReturn).toBeCloseTo(500 + (168 - 130), 6);
  });

  it('never lets quantity go negative when selling more than held', () => {
    const txs = [
      tx({ symbol: 'SHOP.TO', type: 'buy', quantity: 10, price: 100, date: '2024-03-01' }),
      tx({ symbol: 'SHOP.TO', type: 'sell', quantity: 15, price: 110, date: '2024-06-03' }),
    ];
    const { holdings, summary } = computePortfolio(txs, mixedQuotes, fxCad);
    expect(holdings).toHaveLength(0);
    expect(summary.realized).toBeCloseTo(100, 6);
  });

  it('counts dividends at the rate on their payment date', () => {
    const txs = [...mixed, tx({ symbol: 'SOFI', type: 'dividend', quantity: 10, price: 2, date: '2024-06-03' })];
    const { summary, holdings } = computePortfolio(txs, mixedQuotes, fxCad);
    expect(summary.dividends).toBeCloseTo(27, 6);
    expect(holdings.find((h) => h.symbol === 'SOFI')!.dividends).toBeCloseTo(27, 6);
    expect(summary.totalReturn).toBeCloseTo(238 + 27, 6);
    expect(summary.totalReturnPct).toBeCloseTo(((238 + 27) / 1130) * 100, 6);
  });

  it('marks a holding without a quote as unpriced and keeps every number finite', () => {
    const { summary, holdings } = computePortfolio(mixed, { 'SHOP.TO': mixedQuotes['SHOP.TO'] }, fxCad);
    const sofi = holdings.find((h) => h.symbol === 'SOFI')!;
    expect(sofi.priced).toBe(false);
    expect(sofi.price).toBeNull();
    expect(summary.unpricedCount).toBe(1);
    expect(summary.value).toBeCloseTo(1200, 6);
    holdings.forEach(finite);
    finite(summary);
  });

  it('falls back to the current FX rate when history is missing, and flags it', () => {
    const fx = { base: 'CAD', current: { USD: 1.4 }, daily: {} };
    const { summary, holdings } = computePortfolio(mixed, mixedQuotes, fx);
    expect(summary.fxFallback).toBe(true);
    expect(holdings.find((h) => h.symbol === 'SOFI')!.costBasis).toBeCloseTo(140, 6);
  });

  it('treats a holding with no FX rate at all as unpriced', () => {
    const fx = { base: 'CAD', current: {}, daily: {} };
    const { summary } = computePortfolio(mixed, mixedQuotes, fx);
    expect(summary.unpricedCount).toBe(1);
    expect(summary.value).toBeCloseTo(1200, 6);
  });

  it('computes day change and weights', () => {
    const { summary, holdings } = computePortfolio(mixed, mixedQuotes, fxCad);
    expect(summary.dayChange).toBeCloseTo(10 * 2 + 10 * 0.5 * 1.4, 6);
    const total = holdings.reduce((s, h) => s + h.weight, 0);
    expect(total).toBeCloseTo(100, 6);
  });
});
