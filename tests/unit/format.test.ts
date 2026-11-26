import { describe, it, expect } from 'vitest';
import { formatMoney, formatPercent, formatQuantity, splitMoney, formatDateShort } from '@/lib/format';

describe('formatMoney', () => {
  it('uses a real minus sign and a sign when asked', () => {
    expect(formatMoney(-1234.5, 'CAD', { sign: true })).toBe('−$1,234.50');
  });
  it('adds a plus and the currency code', () => {
    expect(formatMoney(1234.5, 'USD', { sign: true, code: true })).toBe('+$1,234.50 USD');
  });
  it('formats plain amounts without sign', () => {
    expect(formatMoney(22455.73, 'CAD')).toBe('$22,455.73');
  });
  it('shows a negative amount with a minus even without sign option', () => {
    expect(formatMoney(-5, 'CAD')).toBe('−$5.00');
  });
  it('compacts large amounts', () => {
    expect(formatMoney(2_140_000_000, 'USD', { compact: true })).toBe('$2.14B');
  });
  it('never prints NaN', () => {
    expect(formatMoney(Number.NaN, 'CAD')).toBe('—');
  });
  it('uses the right symbol for other currencies', () => {
    expect(formatMoney(10, 'EUR')).toBe('€10.00');
  });
});

describe('formatPercent', () => {
  it('rounds to two decimals with a sign', () => {
    expect(formatPercent(17.654, { sign: true })).toBe('+17.65%');
  });
  it('lets the sign follow the value even when it rounds to zero', () => {
    expect(formatPercent(-0.004, { sign: true })).toBe('−0.00%');
  });
  it('uses one decimal at or above 100%', () => {
    expect(formatPercent(123.45)).toBe('123.5%');
  });
  it('never prints NaN', () => {
    expect(formatPercent(Number.POSITIVE_INFINITY)).toBe('—');
  });
});

describe('other formatters', () => {
  it('formats quantities without trailing zeros', () => {
    expect(formatQuantity(10)).toBe('10');
    expect(formatQuantity(0.5)).toBe('0.5');
    expect(formatQuantity(1234.1234)).toBe('1,234.1234');
  });
  it('splits whole and fraction for dimmed cents', () => {
    expect(splitMoney(22455.73, 'CAD')).toEqual({ whole: '$22,455', fraction: '.73' });
    expect(splitMoney(-3.5, 'USD')).toEqual({ whole: '−$3', fraction: '.50' });
  });
  it('formats a local date short', () => {
    expect(formatDateShort('2026-03-01')).toBe('Mar 1, 2026');
  });
});
