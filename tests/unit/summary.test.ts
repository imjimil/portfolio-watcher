import { describe, it, expect } from 'vitest';
import { summarySentence, shortName } from '@/lib/summary';
import type { HoldingView, Summary } from '@/lib/calc/holdings';

const summary = (p: Partial<Summary>): Summary => ({
  base: 'CAD', value: 22455.73, costBasis: 0, invested: 0, unrealized: 0, realized: 0, dividends: 0,
  totalReturn: 0, totalReturnPct: 0, dayChange: 0, dayChangePct: 0, holdingsCount: 3, unpricedCount: 0, fxFallback: false, ...p,
});
const h = (symbol: string, name: string, dayChange: number) => ({ symbol, name, dayChange, priced: true }) as HoldingView;

describe('summarySentence', () => {
  it('invites a first holding when empty', () => {
    expect(summarySentence({ summary: null, holdings: [], marketOpen: false, empty: true })).toBe("Add your first holding to see how it's doing.");
  });
  it('mentions stale prices', () => {
    expect(summarySentence({ summary: summary({}), holdings: [], marketOpen: false, empty: false, stale: { asOf: '2026-11-25T21:00:00Z' } }))
      .toMatch(/^Prices are from \d{1,2}:\d{2} (AM|PM)\. We'll refresh when the market opens\.$/);
  });
  it('calls a tiny move a quiet day', () => {
    expect(summarySentence({ summary: summary({ dayChange: 5, dayChangePct: 0.02 }), holdings: [], marketOpen: true, empty: false }))
      .toBe('A quiet day. Your portfolio moved less than 0.1%.');
  });
  it('describes a closed market with the last session', () => {
    expect(summarySentence({ summary: summary({ dayChange: 180, dayChangePct: 0.8 }), holdings: [], marketOpen: false, lastClose: { weekday: 'Friday' }, empty: false }))
      .toBe('Markets are closed. You finished Friday up 0.80%.');
  });
  it('credits a dominant holding', () => {
    const holdings = [h('HPS-A.TO', 'Hammond Power Solutions Inc.', 300), h('SHOP.TO', 'Shopify Inc.', 80), h('RY.TO', 'Royal Bank of Canada', 32.18)];
    expect(summarySentence({ summary: summary({ dayChange: 412.18, dayChangePct: 1.87 }), holdings, marketOpen: true, empty: false }))
      .toBe('Up $412.18 today. Hammond Power did most of the work.');
  });
  it('spreads the credit when no holding dominates', () => {
    const holdings = [h('A', 'Alpha Corp', -100), h('B', 'Beta Inc.', -90), h('C', 'Gamma Ltd', -60)];
    expect(summarySentence({ summary: summary({ dayChange: -250, dayChangePct: -1.1 }), holdings, marketOpen: true, empty: false }))
      .toBe('Down $250.00 today across 3 holdings.');
  });
});

describe('shortName', () => {
  it('keeps the first two words without corporate suffixes', () => {
    expect(shortName('Hammond Power Solutions Inc.')).toBe('Hammond Power');
    expect(shortName('Shopify Inc.')).toBe('Shopify');
    expect(shortName('The Home Depot, Inc.')).toBe('Home Depot');
    expect(shortName('Microsoft Corporation')).toBe('Microsoft');
    expect(shortName('SOFI')).toBe('SOFI');
  });
});
