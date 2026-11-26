import { parseLocalDate } from '@/lib/format';
import type { Currency, Transaction } from '@/types/domain';
import { rate, type FxTable } from './fx';

const EPS = 1e-9;

export interface PositionState {
  symbol: string;
  currency: Currency;
  quantity: number;
  costNative: number;
  costBase: number;
  realized: number;
  dividends: number;
  invested: number;
  firstBought: string | null;
  fxFallback: boolean;
  fxMissing: boolean;
}

const SAME_DAY_ORDER = { buy: 0, dividend: 1, sell: 2 } as const;

/** Chronological; on the same date buys come before sells so a same-day round trip never sells from zero. */
export function sortTransactions(txs: Transaction[]): Transaction[] {
  return txs
    .map((t, i) => ({ t, i }))
    .sort(
      (a, b) =>
        parseLocalDate(a.t.date).getTime() - parseLocalDate(b.t.date).getTime() ||
        SAME_DAY_ORDER[a.t.type] - SAME_DAY_ORDER[b.t.type] ||
        a.i - b.i,
    )
    .map((x) => x.t);
}

/**
 * Replays one symbol's history with a draft added (or replacing `editingId`) and reports the first sell that would
 * need more shares than are held at that point. Catches backdated sells and edits that undercut later sales.
 */
export function wouldGoNegative(
  txs: Transaction[],
  draft: Pick<Transaction, 'symbol' | 'type' | 'quantity' | 'date'>,
  editingId?: string,
): { date: string; available: number } | null {
  const mine = txs.filter((t) => t.symbol === draft.symbol && t.id !== editingId);
  const all = sortTransactions([...mine, { ...draft, id: '__draft__', portfolioId: '', price: 0 }]);
  let qty = 0;
  for (const t of all) {
    if (t.type === 'buy') qty += t.quantity;
    else if (t.type === 'sell') {
      if (t.quantity > qty + 1e-9) return { date: t.date, available: Math.max(0, qty) };
      qty -= t.quantity;
    }
  }
  return null;
}

export function emptyPosition(symbol: string, currency: Currency): PositionState {
  return {
    symbol,
    currency,
    quantity: 0,
    costNative: 0,
    costBase: 0,
    realized: 0,
    dividends: 0,
    invested: 0,
    firstBought: null,
    fxFallback: false,
    fxMissing: false,
  };
}

/**
 * Apply one transaction with the average-cost method (same method as the legacy engine).
 * Returns the external cash flow in base currency: +cost for a buy, −proceeds for a sell, −amount for a dividend.
 */
export function applyTransaction(pos: PositionState, t: Transaction, fx: FxTable): { flow: number; inflow: number } {
  const r = rate(fx, pos.currency, t.date);
  if (!r) {
    pos.fxMissing = true;
  } else if (r.fallback) {
    pos.fxFallback = true;
  }
  const fx1 = r?.rate ?? 0;
  const fees = t.fees ?? 0;

  if (t.type === 'buy') {
    const native = t.quantity * t.price + fees;
    pos.quantity += t.quantity;
    pos.costNative += native;
    pos.costBase += native * fx1;
    pos.invested += native * fx1;
    pos.firstBought ??= t.date;
    return { flow: native * fx1, inflow: native * fx1 };
  }

  if (t.type === 'sell') {
    const q = Math.min(t.quantity, pos.quantity);
    if (q <= EPS) return { flow: 0, inflow: 0 };
    const avgNative = pos.costNative / pos.quantity;
    const avgBase = pos.costBase / pos.quantity;
    const proceedsBase = (q * t.price - fees) * fx1;
    pos.realized += proceedsBase - q * avgBase;
    pos.costNative -= q * avgNative;
    pos.costBase -= q * avgBase;
    pos.quantity -= q;
    if (pos.quantity <= EPS) {
      pos.quantity = 0;
      pos.costNative = 0;
      pos.costBase = 0;
    }
    return { flow: -proceedsBase, inflow: 0 };
  }

  const amount = (t.quantity || 1) * t.price * fx1;
  pos.dividends += amount;
  return { flow: -amount, inflow: 0 };
}
