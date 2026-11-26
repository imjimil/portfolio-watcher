import { describe, it, expect } from 'vitest';
import { validateTransaction, describeDraft } from '@/features/transactions/validate';

const base = { symbol: 'SHOP.TO', type: 'buy' as const, quantity: 10, price: 145.12, date: '2026-11-20' };

describe('validateTransaction', () => {
  it('accepts a sensible buy', () => {
    expect(validateTransaction(base, 0, '2026-11-25')).toEqual({});
  });
  it('requires shares', () => {
    expect(validateTransaction({ ...base, quantity: 0 }, 0, '2026-11-25').quantity).toBe('Enter how many shares.');
    expect(validateTransaction({ ...base, quantity: Number.NaN }, 0, '2026-11-25').quantity).toBe('Enter how many shares.');
  });
  it('requires a price', () => {
    expect(validateTransaction({ ...base, price: 0 }, 0, '2026-11-25').price).toBe('Enter a price above zero.');
    expect(validateTransaction({ ...base, type: 'dividend', price: 0 }, 10, '2026-11-25').price).toBe('Enter the amount paid per share.');
  });
  it('blocks selling more than you hold', () => {
    expect(validateTransaction({ ...base, type: 'sell', quantity: 15 }, 10, '2026-11-25').quantity).toBe('You hold 10 shares of SHOP, so you can sell up to 10.');
  });
  it('blocks future dates', () => {
    expect(validateTransaction({ ...base, date: '2026-12-01' }, 0, '2026-11-25').date).toBe('Pick a date on or before today.');
  });
  it('requires a stock', () => {
    expect(validateTransaction({ ...base, symbol: '' }, 0, '2026-11-25').symbol).toBe('Choose a stock.');
  });
});

describe('describeDraft', () => {
  it('reads like a sentence', () => {
    expect(describeDraft(base, 'CAD')).toBe('Buying 10 SHOP at $145.12 = $1,451.20 CAD.');
    expect(describeDraft({ ...base, type: 'sell', quantity: 2, price: 150 }, 'CAD')).toBe('Selling 2 SHOP at $150.00 = $300.00 CAD.');
    expect(describeDraft({ ...base, type: 'dividend', quantity: 60, price: 0.94 }, 'CAD')).toBe('Dividend of $0.94 a share on 60 shares = $56.40 CAD.');
  });
  it('includes fees when present', () => {
    expect(describeDraft({ ...base, fees: 4.95 }, 'CAD')).toBe('Buying 10 SHOP at $145.12 plus $4.95 in fees = $1,456.15 CAD.');
  });
  it('is empty until the numbers are usable', () => {
    expect(describeDraft({ ...base, quantity: Number.NaN }, 'CAD')).toBe('');
  });
});
