import { describe, it, expect } from 'vitest';
import { targetProgress, watchSentence } from '@/features/watchlist/logic';

describe('targetProgress', () => {
  it('measures progress from the price when added toward an upside target', () => {
    expect(targetProgress(150, 200, 100)).toBeCloseTo(0.5, 6);
  });
  it('works for a downside target', () => {
    expect(targetProgress(90, 80, 100)).toBeCloseTo(0.5, 6);
  });
  it('clamps between 0 and 1', () => {
    expect(targetProgress(210, 200, 100)).toBe(1);
    expect(targetProgress(90, 200, 100)).toBe(0);
  });
  it('starts at 0 when the starting price is unknown and the target is not reached', () => {
    expect(targetProgress(150, 200)).toBe(0);
  });
  it('is complete when the target equals the start and price is there', () => {
    expect(targetProgress(100, 100, 100)).toBe(1);
  });
});

describe('watchSentence', () => {
  it('summarises count, near-target names and the biggest move', () => {
    expect(
      watchSentence([
        { symbol: 'HD', changePct: 0.98, distancePct: 12 },
        { symbol: 'NVDA', changePct: -0.4, distancePct: 2.1 },
        { symbol: 'TD.TO', changePct: 0.2, distancePct: -1.5 },
      ]),
    ).toBe('3 names. Two are within 3% of your target. Biggest move today: HD +0.98%.');
  });
  it('handles a single name with no targets', () => {
    expect(watchSentence([{ symbol: 'AAPL', changePct: -1.2 }])).toBe('1 name. Biggest move today: AAPL −1.20%.');
  });
  it('invites a first name when empty', () => {
    expect(watchSentence([])).toBe('Watch a stock to follow its price and set a target.');
  });
});
