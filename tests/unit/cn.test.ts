import { describe, it, expect } from 'vitest';
import { cn } from '@/lib/cn';

describe('cn', () => {
  it('keeps a type role alongside a text color', () => {
    expect(cn('type-ui text-ink', 'text-accent')).toBe('type-ui text-accent');
  });
  it('lets a later type role replace an earlier one', () => {
    expect(cn('type-ui', 'type-meta')).toBe('type-meta');
  });
});
