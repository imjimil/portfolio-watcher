import { parseLocalDate, toISODate } from '@/lib/format';
import type { Alert, PortfolioMeta, Profile, Transaction, WatchlistItem } from '@/types/domain';
import { demoCloseOn, sessionDate } from './synthetic';

export interface DemoState {
  profile: Profile;
  portfolios: PortfolioMeta[];
  defaultPortfolioId: string | null;
  transactions: Transaction[];
  watchlist: WatchlistItem[];
  alerts: Alert[];
}

type Trade = [portfolio: string, symbol: string, type: 'buy' | 'sell', qty: number, date: string];

const TRADES: Trade[] = [
  ['p-long', 'RY.TO', 'buy', 15, '2022-06-20'],
  ['p-long', 'ENB.TO', 'buy', 60, '2022-09-12'],
  ['p-long', 'MSFT', 'buy', 6, '2023-01-09'],
  ['p-long', 'SHOP.TO', 'buy', 10, '2023-03-14'],
  ['p-tfsa', 'COST', 'buy', 2, '2023-05-01'],
  ['p-long', 'RY.TO', 'buy', 5, '2023-10-30'],
  ['p-long', 'HPS-A.TO', 'buy', 30, '2023-11-15'],
  ['p-tfsa', 'SOFI', 'buy', 120, '2024-01-16'],
  ['p-tfsa', 'ATZ.TO', 'buy', 40, '2024-02-05'],
  ['p-tfsa', 'AMD.NE', 'buy', 50, '2024-04-22'],
  ['p-long', 'SHOP.TO', 'buy', 4, '2024-08-06'],
  ['p-long', 'MSFT', 'buy', 2, '2025-04-08'],
  ['p-long', 'HPS-A.TO', 'sell', 12, '2025-06-10'],
  ['p-tfsa', 'SOFI', 'sell', 40, '2025-09-15'],
];

/** Quarterly dividends per share, paid on the 15th of these months while the position is held. */
const DIVIDENDS: { portfolio: string; symbol: string; months: number[]; perShare: (year: number) => number }[] = [
  { portfolio: 'p-long', symbol: 'RY.TO', months: [1, 4, 7, 10], perShare: (y) => 1.28 + (y - 2022) * 0.07 },
  { portfolio: 'p-long', symbol: 'ENB.TO', months: [2, 5, 8, 11], perShare: (y) => 0.86 + (y - 2022) * 0.03 },
  { portfolio: 'p-long', symbol: 'MSFT', months: [2, 5, 8, 11], perShare: (y) => 0.68 + (y - 2023) * 0.08 },
];

const round2 = (n: number) => Math.round(n * 100) / 100;

export function buildDemoState(now = new Date()): DemoState {
  const today = sessionDate(now);
  let id = 0;
  const next = () => `demo-${++id}`;
  const transactions: Transaction[] = TRADES.map(([portfolioId, symbol, type, quantity, date]) => ({
    id: next(),
    portfolioId,
    symbol,
    type,
    quantity,
    price: round2(demoCloseOn(symbol, date)),
    date,
    fees: type === 'buy' ? 4.95 : 4.95,
  }));

  for (const d of DIVIDENDS) {
    const buys = transactions.filter((t) => t.symbol === d.symbol && t.type === 'buy');
    const first = parseLocalDate(buys[0].date);
    const cursor = new Date(first.getFullYear(), first.getMonth() + 1, 15);
    while (toISODate(cursor) <= today) {
      if (d.months.includes(cursor.getMonth() + 1)) {
        const date = toISODate(cursor);
        const held = transactions
          .filter((t) => t.symbol === d.symbol && t.date <= date && t.type !== 'dividend')
          .reduce((q, t) => q + (t.type === 'buy' ? t.quantity : -t.quantity), 0);
        if (held > 0) {
          transactions.push({
            id: next(),
            portfolioId: d.portfolio,
            symbol: d.symbol,
            type: 'dividend',
            quantity: held,
            price: round2(d.perShare(cursor.getFullYear())),
            date,
          });
        }
      }
      cursor.setMonth(cursor.getMonth() + 1);
    }
  }
  transactions.sort((a, b) => a.date.localeCompare(b.date));

  const watchAdded = '2025-10-01T14:00:00.000Z';
  return {
    profile: { id: 'demo', email: 'sample@portfoliowatcher.app', name: 'Sample investor', baseCurrency: 'CAD', createdAt: '2022-06-01T00:00:00.000Z' },
    portfolios: [
      { id: 'p-long', name: 'Long term', description: 'Core holdings', createdAt: '2022-06-01T00:00:00.000Z' },
      { id: 'p-tfsa', name: 'TFSA', description: 'Tax-free savings account', createdAt: '2023-04-20T00:00:00.000Z' },
    ],
    defaultPortfolioId: null,
    transactions,
    watchlist: [
      { symbol: 'NVDA', name: 'NVIDIA Corporation', targetPrice: 190, category: 'Ideas', addedAt: watchAdded, priceWhenAdded: round2(demoCloseOn('NVDA', '2025-10-01')) },
      { symbol: 'HD', name: 'The Home Depot, Inc.', targetPrice: 400, category: 'Ideas', addedAt: watchAdded, priceWhenAdded: round2(demoCloseOn('HD', '2025-10-01')) },
      { symbol: 'LLY', name: 'Eli Lilly and Company', category: 'Ideas', addedAt: watchAdded },
      { symbol: 'TD.TO', name: 'The Toronto-Dominion Bank', targetPrice: 90, category: 'Dividends', addedAt: watchAdded, priceWhenAdded: round2(demoCloseOn('TD.TO', '2025-10-01')) },
      { symbol: 'CNQ.TO', name: 'Canadian Natural Resources Limited', category: 'Dividends', addedAt: watchAdded, notes: 'Watch the payout after Q4 results.' },
      { symbol: 'AAPL', name: 'Apple Inc.', category: 'Ideas', addedAt: watchAdded },
    ],
    alerts: [
      { id: 'a-1', symbol: 'NVDA', type: 'price_above', value: 210, isActive: true, triggered: false, createdAt: watchAdded },
      { id: 'a-2', symbol: 'TD.TO', type: 'price_below', value: 85, isActive: true, triggered: false, createdAt: watchAdded },
    ],
  };
}
