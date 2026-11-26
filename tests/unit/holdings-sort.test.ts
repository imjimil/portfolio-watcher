import { describe, it, expect } from 'vitest';
import { sortHoldings, holdingsCsv } from '@/features/holdings/sort';
import type { HoldingView } from '@/lib/calc/holdings';

const h = (symbol: string, p: Partial<HoldingView>): HoldingView =>
  ({ symbol, name: symbol, currency: 'CAD', quantity: 1, avgCost: 1, price: 1, previousClose: 1, value: 0, costBasis: 0, unrealized: 0, realized: 0, dividends: 0, invested: 0, totalReturn: 0, totalReturnPct: 0, dayChange: 0, dayChangePct: 0, weight: 0, firstBought: '2024-01-01', priced: true, fxFallback: false, ...p }) as HoldingView;

const list = [
  h('B', { value: 300, totalReturnPct: 5, dayChangePct: -1 }),
  h('A', { value: 100, totalReturnPct: 40, dayChangePct: 2 }),
  h('Z', { priced: false, price: null, value: 0, totalReturnPct: 0 }),
  h('C', { value: 200, totalReturnPct: -10, dayChangePct: 0.5 }),
];

describe('sortHoldings', () => {
  it('orders by total return, best first, unpriced last', () => {
    expect(sortHoldings(list, 'return').map((x) => x.symbol)).toEqual(['A', 'B', 'C', 'Z']);
  });
  it('orders by value by default', () => {
    expect(sortHoldings(list, 'value').map((x) => x.symbol)).toEqual(['B', 'C', 'A', 'Z']);
  });
  it('orders by today by size of move', () => {
    expect(sortHoldings(list, 'today').map((x) => x.symbol)).toEqual(['A', 'B', 'C', 'Z']);
  });
  it('orders by name alphabetically', () => {
    expect(sortHoldings(list, 'name').map((x) => x.symbol)).toEqual(['A', 'B', 'C', 'Z']);
  });
  it('can reverse a sort', () => {
    expect(sortHoldings(list, 'value', 'asc').map((x) => x.symbol)).toEqual(['A', 'C', 'B', 'Z']);
  });
});

describe('holdingsCsv', () => {
  it('writes a header and quotes names with commas', () => {
    const csv = holdingsCsv([h('HD', { name: 'The Home Depot, Inc.', value: 10, quantity: 2, price: 5, currency: 'USD' })], 'CAD');
    const [head, row] = csv.trim().split('\n');
    expect(head).toBe('Symbol,Name,Shares,Price,Currency,Value (CAD),Cost basis (CAD),Total return (CAD),Total return %,Weight %');
    expect(row.startsWith('HD,"The Home Depot, Inc.",2,5,USD,10.00')).toBe(true);
  });
});
