import { describe, it, expect } from 'vitest';
import { resolveScope } from '@/lib/scope';

const portfolios = [
  { id: 'a', name: 'Long term', createdAt: '' },
  { id: 'b', name: 'TFSA', createdAt: '' },
];

describe('resolveScope', () => {
  it('keeps a known portfolio id', () => {
    expect(resolveScope('b', portfolios)).toBe('b');
  });
  it('falls back to all for an unknown or deleted portfolio', () => {
    expect(resolveScope('zzz', portfolios)).toBe('all');
  });
  it('uses all when nothing is chosen', () => {
    expect(resolveScope(null, portfolios)).toBe('all');
  });
  it('uses the only portfolio when there is exactly one', () => {
    expect(resolveScope(null, [portfolios[0]])).toBe('all');
    expect(resolveScope('a', [portfolios[0]])).toBe('a');
  });
});
