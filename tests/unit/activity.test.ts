import { describe, it, expect } from 'vitest';
import { groupByMonth, filterTransactions, transactionsCsv } from '@/features/activity/logic';
import type { Transaction } from '@/types/domain';

const t = (id: string, date: string, p: Partial<Transaction> = {}): Transaction => ({ id, portfolioId: 'p', symbol: 'SHOP.TO', type: 'buy', quantity: 1, price: 10, date, ...p });

describe('groupByMonth', () => {
  it('groups newest month first with newest items first', () => {
    const g = groupByMonth([t('a', '2026-10-03'), t('b', '2026-11-20'), t('c', '2026-11-02'), t('d', '2025-01-15')]);
    expect(g.map((x) => x.label)).toEqual(['November 2026', 'October 2026', 'January 2025']);
    expect(g[0].items.map((x) => x.id)).toEqual(['b', 'c']);
  });
  it('returns nothing for no transactions', () => {
    expect(groupByMonth([])).toEqual([]);
  });
});

describe('filterTransactions', () => {
  const list = [t('a', '2026-01-01', { symbol: 'SHOP.TO' }), t('b', '2026-01-02', { symbol: 'SOFI', type: 'sell' }), t('c', '2026-01-03', { symbol: 'RY.TO', type: 'dividend', notes: 'Quarterly payout' })];
  it('filters by type', () => {
    expect(filterTransactions(list, { type: 'sell' }).map((x) => x.id)).toEqual(['b']);
  });
  it('searches ticker and notes, ignoring case and exchange suffix', () => {
    expect(filterTransactions(list, { query: 'shop' }).map((x) => x.id)).toEqual(['a']);
    expect(filterTransactions(list, { query: 'payout' }).map((x) => x.id)).toEqual(['c']);
  });
});

describe('transactionsCsv', () => {
  it('writes one row per transaction in Yahoo-like columns', () => {
    const csv = transactionsCsv([t('a', '2026-03-01', { fees: 4.95, notes: 'First, small' })], { p: 'Long term' });
    expect(csv.split('\n')[0]).toBe('Date,Portfolio,Symbol,Type,Quantity,Price,Currency,Fees,Notes');
    expect(csv.split('\n')[1]).toBe('2026-03-01,Long term,SHOP.TO,buy,1,10,CAD,4.95,"First, small"');
  });
});
