import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseYahooCsv } from '@/features/import/parse';

const csv = readFileSync('tests/fixtures/yahoo-portfolio.csv', 'utf8');

describe('parseYahooCsv', () => {
  it('reads valid trades from a Yahoo Finance export', () => {
    const { transactions } = parseYahooCsv(csv);
    expect(transactions.map((t) => t.symbol)).toEqual(['SHOP.TO', 'SOFI', 'RY.TO']);
    expect(transactions[0]).toEqual({ symbol: 'SHOP.TO', type: 'buy', quantity: 10, price: 98.4, date: '2023-03-14', fees: 4.95, notes: 'First buy, small' });
  });

  it('skips cash rows silently and explains every other skipped row', () => {
    const { errors } = parseYahooCsv(csv);
    expect(errors).toEqual([
      { row: 5, symbol: 'MSFT', message: 'No trade date.' },
      { row: 6, symbol: 'AAPL', message: 'Trade date isn’t a real date.' },
      { row: 8, symbol: 'HD', message: 'No purchase price.' },
    ]);
  });

  it('rejects a file that is not a Yahoo export', () => {
    expect(parseYahooCsv('name,email\nA,b@c.d\n').fileError).toBe('This doesn’t look like a Yahoo Finance portfolio export. It needs Symbol, Trade Date, Purchase Price and Quantity columns.');
  });
});
