import { displayTicker } from '@/lib/currency';
import { formatMoney, formatQuantity } from '@/lib/format';
import type { TransactionType } from '@/types/domain';

export interface Draft {
  symbol: string;
  type: TransactionType;
  quantity: number;
  price: number;
  date: string;
  fees?: number;
}

export type DraftErrors = Partial<Record<'symbol' | 'quantity' | 'price' | 'date' | 'fees', string>>;

export function validateTransaction(d: Draft, heldQty: number, today: string): DraftErrors {
  const e: DraftErrors = {};
  if (!d.symbol) e.symbol = 'Choose a stock.';
  if (!(d.quantity > 0)) e.quantity = 'Enter how many shares.';
  else if (d.type === 'sell' && d.quantity > heldQty + 1e-9) {
    const t = displayTicker(d.symbol).ticker;
    e.quantity = heldQty > 0 ? `You hold ${formatQuantity(heldQty)} shares of ${t}, so you can sell up to ${formatQuantity(heldQty)}.` : `You don't hold any ${t} in this portfolio to sell.`;
  }
  if (!(d.price > 0)) e.price = d.type === 'dividend' ? 'Enter the amount paid per share.' : 'Enter a price above zero.';
  if (!d.date) e.date = 'Pick a date.';
  else if (d.date > today) e.date = 'Pick a date on or before today.';
  if (d.fees !== undefined && (!Number.isFinite(d.fees) || d.fees < 0)) e.fees = 'Fees can’t be negative.';
  return e;
}

export function describeDraft(d: Draft, currency: string): string {
  if (!(d.quantity > 0) || !(d.price > 0)) return '';
  const t = displayTicker(d.symbol).ticker;
  const fees = d.fees && d.fees > 0 ? d.fees : 0;
  if (d.type === 'dividend') {
    return `Dividend of ${formatMoney(d.price, currency)} a share on ${formatQuantity(d.quantity)} shares = ${formatMoney(d.price * d.quantity, currency)} ${currency}.`;
  }
  const gross = d.quantity * d.price;
  const total = d.type === 'buy' ? gross + fees : gross - fees;
  const verb = d.type === 'buy' ? 'Buying' : 'Selling';
  const feeText = fees ? ` ${d.type === 'buy' ? 'plus' : 'less'} ${formatMoney(fees, currency)} in fees` : '';
  return `${verb} ${formatQuantity(d.quantity)} ${t} at ${formatMoney(d.price, currency)}${feeText} = ${formatMoney(total, currency)} ${currency}.`;
}

export const parseNumber = (s: string) => {
  const cleaned = s.replace(/[,\s$]/g, '');
  if (cleaned === '') return Number.NaN;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : Number.NaN;
};
