import { currencyForSymbol, displayTicker } from '@/lib/currency';
import { parseLocalDate } from '@/lib/format';
import type { Transaction, TransactionType } from '@/types/domain';

const monthFmt = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });

export function groupByMonth(txs: Transaction[]): { key: string; label: string; items: Transaction[] }[] {
  const sorted = [...txs].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const groups: { key: string; label: string; items: Transaction[] }[] = [];
  for (const t of sorted) {
    const key = t.date.slice(0, 7);
    let g = groups[groups.length - 1];
    if (!g || g.key !== key) {
      g = { key, label: monthFmt.format(parseLocalDate(`${key}-01`)), items: [] };
      groups.push(g);
    }
    g.items.push(t);
  }
  return groups;
}

export function filterTransactions(txs: Transaction[], f: { type?: TransactionType | 'all'; query?: string }): Transaction[] {
  const q = f.query?.trim().toLowerCase();
  return txs.filter((t) => {
    if (f.type && f.type !== 'all' && t.type !== f.type) return false;
    if (!q) return true;
    const ticker = displayTicker(t.symbol).ticker.toLowerCase();
    return ticker.includes(q) || t.symbol.toLowerCase().includes(q) || (t.notes ?? '').toLowerCase().includes(q);
  });
}

const cell = (v: string | number | undefined) => {
  const s = v === undefined ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function transactionsCsv(txs: Transaction[], portfolioNames: Record<string, string>): string {
  const head = 'Date,Portfolio,Symbol,Type,Quantity,Price,Currency,Fees,Notes';
  const rows = [...txs]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((t) =>
      [t.date, portfolioNames[t.portfolioId] ?? '', t.symbol, t.type, t.quantity, t.price, currencyForSymbol(t.symbol), t.fees ?? 0, t.notes].map(cell).join(','),
    );
  return [head, ...rows].join('\n') + '\n';
}
