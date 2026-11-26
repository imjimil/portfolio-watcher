'use client';

import NumberFlow from '@number-flow/react';
import { cn } from '@/lib/cn';
import { formatMoney, formatPercent, splitMoney, type MoneyOptions } from '@/lib/format';

/** Static money text for lists and tables (tabular numerals, U+2212 minus). */
export function Money({ amount, currency, className, ...opts }: { amount: number; currency: string; className?: string } & MoneyOptions) {
  return <span className={cn('num', className)}>{formatMoney(amount, currency, opts)}</span>;
}

/** Money with the cents dimmed, without animation (used where the number never changes in place). */
export function SplitMoney({ amount, currency, className }: { amount: number; currency: string; className?: string }) {
  const { whole, fraction } = splitMoney(amount, currency);
  return (
    <span className={cn('num', className)}>
      {whole}
      <span className="text-ink-3">{fraction}</span>
    </span>
  );
}

/**
 * The hero figure. Digits roll when the value changes (never on first paint); cents are dimmed via shadow parts.
 * NumberFlow honours prefers-reduced-motion by swapping without spinning.
 */
export function HeroAmount({ amount, currency, className }: { amount: number; currency: string; className?: string }) {
  return (
    <>
      <span className="sr-only" data-hero-value>
        {formatMoney(amount, currency)}
      </span>
      <NumberFlow
      aria-hidden
      value={amount}
      locales="en-US"
      format={{ style: 'currency', currency, currencyDisplay: 'narrowSymbol', minimumFractionDigits: 2, maximumFractionDigits: 2 }}
      transformTiming={{ duration: 550, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }}
      spinTiming={{ duration: 550, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }}
      opacityTiming={{ duration: 300, easing: 'ease-out' }}
      className={cn('hero-amount type-hero', className)}
      />
    </>
  );
}

/** Signed, colored change. Color is never the only cue: the sign always shows. */
export function Delta({
  amount,
  pct,
  currency,
  className,
  muted,
}: {
  amount?: number;
  pct?: number;
  currency?: string;
  className?: string;
  /** Use ink instead of gain/loss color (e.g. inside a colored container) */
  muted?: boolean;
}) {
  const v = amount ?? pct ?? 0;
  const tone = muted ? 'text-ink-2' : v > 0 ? 'text-gain' : v < 0 ? 'text-loss' : 'text-ink-3';
  return (
    <span className={cn('num whitespace-nowrap', tone, className)}>
      {amount !== undefined && currency && formatMoney(amount, currency, { sign: true })}
      {amount !== undefined && pct !== undefined && ' '}
      {pct !== undefined && (amount !== undefined ? `(${formatPercent(Math.abs(pct))})` : formatPercent(pct, { sign: true }))}
    </span>
  );
}
