'use client';

import { ViewTransition } from 'react';
import { ListRow } from '@/components/ui/list';
import type { HoldingView } from '@/lib/calc/holdings';
import { displayTicker } from '@/lib/currency';
import { formatMoney } from '@/lib/format';
import { CompanyLogo } from './company-logo';
import { Delta } from './money';
import { tickerSubtitle } from './ticker';

export function stockHref(symbol: string, scope?: string) {
  const base = `/stock/${encodeURIComponent(symbol)}`;
  return scope && scope !== 'all' ? `${base}?p=${scope}` : base;
}

export function LogoWithTransition({ symbol, size = 36 }: { symbol: string; size?: number }) {
  return (
    <ViewTransition name={`logo-${symbol.replace(/[^a-zA-Z0-9]/g, '_')}`} share="morph" default="none">
      <CompanyLogo symbol={symbol} size={size} />
    </ViewTransition>
  );
}

export function HoldingRow({
  h,
  base,
  metric = 'day',
  scope,
  shared = false,
}: {
  h: HoldingView;
  base: string;
  metric?: 'day' | 'total';
  scope?: string;
  /** Morph this row's logo into the stock page header. Only one list per screen may opt in (names must be unique). */
  shared?: boolean;
}) {
  return (
    <ListRow
      href={stockHref(h.symbol, scope)}
      leading={shared ? <LogoWithTransition symbol={h.symbol} /> : <CompanyLogo symbol={h.symbol} size={36} />}
      title={displayTicker(h.symbol).ticker}
      subtitle={tickerSubtitle(h.symbol, h.name)}
      trailing={h.priced ? formatMoney(h.value, base) : <span className="text-ink-3">Price unavailable</span>}
      trailingSub={h.priced ? <Delta pct={metric === 'day' ? h.dayChangePct : h.totalReturnPct} /> : undefined}
    />
  );
}
