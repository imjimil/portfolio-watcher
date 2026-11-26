import { describe, it, expect } from 'vitest';
import { foldAllocation } from '@/components/charts/allocation-bar';

const item = (key: string, weight: number) => ({ key, label: key, weight, value: '' });

describe('foldAllocation', () => {
  it('keeps the top six in weight order and folds the rest into Other', () => {
    const r = foldAllocation(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((k, i) => item(k, 30 - i * 3)));
    expect(r.map((x) => x.key)).toEqual(['a', 'b', 'c', 'd', 'e', 'f', 'other']);
    expect(r[6].label).toBe('Other (2)');
    expect(r[6].weight).toBeCloseTo(12 + 9, 6);
  });
  it('drops zero weights and needs no Other for six or fewer', () => {
    const r = foldAllocation([item('a', 60), item('b', 40), item('z', 0)]);
    expect(r.map((x) => x.key)).toEqual(['a', 'b']);
  });
});
