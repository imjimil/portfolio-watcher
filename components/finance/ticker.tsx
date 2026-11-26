import { cn } from '@/lib/cn';
import { displayTicker } from '@/lib/currency';
import { shortName } from '@/lib/summary';

export function tickerSubtitle(symbol: string, name?: string) {
  const { exchange } = displayTicker(symbol);
  const n = name && name !== symbol ? shortName(name) : '';
  return [n, exchange].filter(Boolean).join(', ');
}

export function Ticker({ symbol, name, className }: { symbol: string; name?: string; className?: string }) {
  const { ticker } = displayTicker(symbol);
  return (
    <span className={cn('min-w-0', className)}>
      <span className="type-ui-strong block truncate text-ink" translate="no">{ticker}</span>
      <span className="type-meta block truncate text-ink-3">{tickerSubtitle(symbol, name)}</span>
    </span>
  );
}
