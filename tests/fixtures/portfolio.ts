import type { FxTable } from '@/lib/calc/fx';
import type { Quote, Transaction } from '@/types/domain';

export const day = (iso: string) => new Date(`${iso}T16:00:00`).getTime();

let n = 0;
export function tx(p: Partial<Transaction> & Pick<Transaction, 'symbol' | 'type' | 'quantity' | 'price' | 'date'>): Transaction {
  n += 1;
  return { id: `t${n}`, portfolioId: 'p1', fees: 0, ...p };
}

export function quote(symbol: string, price: number, previousClose: number, currency: string, name = symbol): Quote {
  return { symbol, name, price, previousClose, currency, marketState: 'open', asOf: '2026-11-25T15:00:00Z' };
}

/** USD→CAD was 1.30 on 2024-03-01, 1.35 on 2024-06-03, and is 1.40 now. */
export const fxCad: FxTable = {
  base: 'CAD',
  current: { USD: 1.4 },
  daily: {
    USD: [
      { t: day('2024-03-01'), v: 1.3 },
      { t: day('2024-06-03'), v: 1.35 },
      { t: day('2026-11-24'), v: 1.4 },
    ],
  },
};

export const fxUsdOnly: FxTable = { base: 'USD', current: {}, daily: {} };

export const mixed: Transaction[] = [
  tx({ symbol: 'SHOP.TO', type: 'buy', quantity: 10, price: 100, date: '2024-03-01' }),
  tx({ symbol: 'SOFI', type: 'buy', quantity: 10, price: 10, date: '2024-03-01' }),
];

export const mixedQuotes = {
  'SHOP.TO': quote('SHOP.TO', 120, 118, 'CAD', 'Shopify Inc.'),
  SOFI: quote('SOFI', 12, 11.5, 'USD', 'SoFi Technologies, Inc.'),
};
