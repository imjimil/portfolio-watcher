import { describe, it, expect } from 'vitest';
import { currencyForSymbol, displayTicker, defaultBaseCurrency } from '@/lib/currency';

describe('displayTicker', () => {
  it('maps TSX class shares', () => {
    expect(displayTicker('HPS-A.TO')).toEqual({ ticker: 'HPS.A', exchange: 'TSX' });
  });
  it('maps NEO CDRs', () => {
    expect(displayTicker('AMD.NE')).toEqual({ ticker: 'AMD', exchange: 'NEO' });
  });
  it('maps TSX Venture', () => {
    expect(displayTicker('ABC.V')).toEqual({ ticker: 'ABC', exchange: 'TSXV' });
  });
  it('leaves US symbols alone', () => {
    expect(displayTicker('SOFI')).toEqual({ ticker: 'SOFI' });
  });
  it('keeps index symbols readable', () => {
    expect(displayTicker('^GSPC')).toEqual({ ticker: '^GSPC' });
  });
});

describe('currencyForSymbol', () => {
  it('infers CAD for Canadian listings', () => {
    expect(currencyForSymbol('SHOP.TO')).toBe('CAD');
    expect(currencyForSymbol('AMD.NE')).toBe('CAD');
  });
  it('defaults to USD', () => {
    expect(currencyForSymbol('SOFI')).toBe('USD');
  });
  it('prefers a hint and normalizes pence', () => {
    expect(currencyForSymbol('X', 'GBp')).toBe('GBP');
    expect(currencyForSymbol('SHOP.TO', 'CAD')).toBe('CAD');
  });
});

describe('defaultBaseCurrency', () => {
  it('chooses by locale', () => {
    expect(defaultBaseCurrency('en-CA')).toBe('CAD');
    expect(defaultBaseCurrency('fr-CA')).toBe('CAD');
    expect(defaultBaseCurrency('en-US')).toBe('USD');
  });
});
