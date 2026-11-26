import { describe, it, expect } from 'vitest';
import { safeNext } from '@/lib/safe-next';

describe('safeNext', () => {
  it('keeps same-site paths', () => {
    expect(safeNext('/reset-password')).toBe('/reset-password');
    expect(safeNext('/stock/SHOP.TO?p=1')).toBe('/stock/SHOP.TO?p=1');
  });
  it('rejects anything that could leave the site', () => {
    expect(safeNext('https://evil.example')).toBe('/dashboard');
    expect(safeNext('//evil.example')).toBe('/dashboard');
    expect(safeNext('/\\evil.example')).toBe('/dashboard');
    expect(safeNext('javascript:alert(1)')).toBe('/dashboard');
  });
  it('falls back when missing', () => {
    expect(safeNext(null)).toBe('/dashboard');
  });
});
