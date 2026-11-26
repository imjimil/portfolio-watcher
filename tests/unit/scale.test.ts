import { describe, it, expect } from 'vitest';
import { indexAtX, yDomain, nearestByTime } from '@/components/charts/scale';

describe('chart scale helpers', () => {
  it('maps an x position to the closest point index', () => {
    expect(indexAtX(0, 100, 11)).toBe(0);
    expect(indexAtX(100, 100, 11)).toBe(10);
    expect(indexAtX(46, 100, 11)).toBe(5);
    expect(indexAtX(-20, 100, 11)).toBe(0);
    expect(indexAtX(500, 100, 11)).toBe(10);
  });
  it('pads the y domain and includes the baseline', () => {
    const [lo, hi] = yDomain([10, 20], 5);
    expect(lo).toBeLessThan(5);
    expect(hi).toBeGreaterThan(20);
  });
  it('handles a flat series', () => {
    const [lo, hi] = yDomain([7, 7]);
    expect(hi).toBeGreaterThan(lo);
  });
  it('finds the nearest point in time', () => {
    const pts = [{ t: 10 }, { t: 20 }, { t: 30 }];
    expect(nearestByTime(pts, 24)).toBe(1);
    expect(nearestByTime(pts, 26)).toBe(2);
  });
});
