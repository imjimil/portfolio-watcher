import { currencyForSymbol } from '@/lib/currency';
import type { Currency, Quote, Transaction } from '@/types/domain';
import { rate, type FxTable } from './fx';
import { applyTransaction, emptyPosition, sortTransactions, type PositionState } from './ledger';

export interface HoldingView {
  symbol: string;
  name: string;
  currency: Currency;
  quantity: number;
  /** Average cost per share in the listing currency */
  avgCost: number;
  /** Listing-currency price, null when no quote */
  price: number | null;
  previousClose: number | null;
  /** Base-currency figures */
  value: number;
  costBasis: number;
  unrealized: number;
  realized: number;
  dividends: number;
  invested: number;
  totalReturn: number;
  totalReturnPct: number;
  dayChange: number;
  dayChangePct: number;
  /** % of the priced portfolio value */
  weight: number;
  firstBought: string;
  priced: boolean;
  fxFallback: boolean;
}

export interface Summary {
  base: Currency;
  value: number;
  costBasis: number;
  invested: number;
  unrealized: number;
  realized: number;
  dividends: number;
  totalReturn: number;
  totalReturnPct: number;
  dayChange: number;
  dayChangePct: number;
  holdingsCount: number;
  unpricedCount: number;
  fxFallback: boolean;
}

const pct = (num: number, den: number) => (den > 0 && Number.isFinite(num) ? (num / den) * 100 : 0);

export function positionsFrom(txs: Transaction[], quotes: Record<string, Quote>, fx: FxTable): Map<string, PositionState> {
  const positions = new Map<string, PositionState>();
  for (const t of sortTransactions(txs)) {
    let pos = positions.get(t.symbol);
    if (!pos) {
      pos = emptyPosition(t.symbol, currencyForSymbol(t.symbol, quotes[t.symbol]?.currency));
      positions.set(t.symbol, pos);
    }
    applyTransaction(pos, t, fx);
  }
  return positions;
}

export function computePortfolio(
  txs: Transaction[],
  quotes: Record<string, Quote>,
  fx: FxTable,
  names: Record<string, string> = {},
): { holdings: HoldingView[]; summary: Summary } {
  const positions = positionsFrom(txs, quotes, fx);
  const holdings: HoldingView[] = [];
  let realized = 0;
  let dividends = 0;
  let invested = 0;
  let fxFallback = false;

  for (const pos of positions.values()) {
    realized += pos.realized;
    dividends += pos.dividends;
    invested += pos.invested;
    fxFallback ||= pos.fxFallback;
    if (pos.quantity <= 0) continue;

    const q = quotes[pos.symbol];
    const cur = rate(fx, pos.currency);
    const priced = !!q && Number.isFinite(q.price) && q.price > 0 && !!cur && !pos.fxMissing;
    const r = cur?.rate ?? 0;
    const value = priced ? pos.quantity * q!.price * r : 0;
    const unrealized = priced ? value - pos.costBase : 0;
    const prev = q?.previousClose;
    const dayChange = priced && prev ? pos.quantity * (q!.price - prev) * r : 0;
    const totalReturn = unrealized + pos.realized + pos.dividends;

    holdings.push({
      symbol: pos.symbol,
      name: names[pos.symbol] ?? q?.name ?? pos.symbol,
      currency: pos.currency,
      quantity: pos.quantity,
      avgCost: pos.costNative / pos.quantity,
      price: q && Number.isFinite(q.price) ? q.price : null,
      previousClose: prev ?? null,
      value,
      costBasis: pos.costBase,
      unrealized,
      realized: pos.realized,
      dividends: pos.dividends,
      invested: pos.invested,
      totalReturn,
      totalReturnPct: pct(totalReturn, pos.invested),
      dayChange,
      dayChangePct: pct(dayChange, value - dayChange),
      weight: 0,
      firstBought: pos.firstBought ?? '',
      priced,
      fxFallback: pos.fxFallback || (cur?.fallback ?? false),
    });
  }

  const pricedHoldings = holdings.filter((h) => h.priced);
  const value = pricedHoldings.reduce((s, h) => s + h.value, 0);
  const costBasis = pricedHoldings.reduce((s, h) => s + h.costBasis, 0);
  const unrealized = pricedHoldings.reduce((s, h) => s + h.unrealized, 0);
  const dayChange = pricedHoldings.reduce((s, h) => s + h.dayChange, 0);
  for (const h of holdings) h.weight = h.priced ? pct(h.value, value) : 0;
  holdings.sort((a, b) => b.value - a.value || a.symbol.localeCompare(b.symbol));

  const totalReturn = unrealized + realized + dividends;
  return {
    holdings,
    summary: {
      base: fx.base,
      value,
      costBasis,
      invested,
      unrealized,
      realized,
      dividends,
      totalReturn,
      totalReturnPct: pct(totalReturn, invested),
      dayChange,
      dayChangePct: pct(dayChange, value - dayChange),
      holdingsCount: holdings.length,
      unpricedCount: holdings.length - pricedHoldings.length,
      fxFallback: fxFallback || holdings.some((h) => h.fxFallback),
    },
  };
}
