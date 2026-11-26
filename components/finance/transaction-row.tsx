'use client';

import { Coins, Minus, Plus } from '@phosphor-icons/react';
import { ListRow } from '@/components/ui/list';
import { currencyForSymbol, displayTicker } from '@/lib/currency';
import { formatDateShort, formatMoney, formatQuantity } from '@/lib/format';
import type { Transaction } from '@/types/domain';

const ICON = { buy: Plus, sell: Minus, dividend: Coins };
const VERB = { buy: 'Bought', sell: 'Sold', dividend: 'Dividend from' };

export function transactionTitle(t: Transaction) {
  const { ticker } = displayTicker(t.symbol);
  return t.type === 'dividend' ? `${VERB.dividend} ${ticker}` : `${VERB[t.type]} ${formatQuantity(t.quantity)} ${ticker}`;
}

export function transactionAmount(t: Transaction) {
  const qty = t.type === 'dividend' ? t.quantity || 1 : t.quantity;
  return qty * t.price;
}

export function TransactionGlyph({ type }: { type: Transaction['type'] }) {
  const Icon = ICON[type];
  return (
    <span className="grid size-9 place-items-center rounded-full bg-surface-2 text-ink-2" aria-hidden>
      <Icon size={16} weight="bold" />
    </span>
  );
}

export function TransactionRow({ t, onClick, portfolioName }: { t: Transaction; onClick?: () => void; portfolioName?: string }) {
  const currency = currencyForSymbol(t.symbol);
  const unit = t.type === 'dividend' ? '' : ` at ${formatMoney(t.price, currency)}`;
  return (
    <ListRow
      onClick={onClick}
      leading={<TransactionGlyph type={t.type} />}
      title={transactionTitle(t)}
      subtitle={[formatDateShort(t.date) + unit, portfolioName].filter(Boolean).join(', ')}
      trailing={formatMoney(transactionAmount(t), currency)}
      trailingSub={<span className="text-ink-3">{currency}</span>}
    />
  );
}
