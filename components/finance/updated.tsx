'use client';

import { ArrowClockwise } from '@phosphor-icons/react';
import { useSyncExternalStore } from 'react';
import { cn } from '@/lib/cn';

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const asOfFmt = new Intl.DateTimeFormat('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });

function ago(ms: number, now: number) {
  const s = Math.round((now - ms) / 1000);
  if (s < 45) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return rtf.format(-m, 'minute');
  return rtf.format(-Math.round(m / 60), 'hour');
}

function subscribeClock(cb: () => void) {
  const id = setInterval(cb, 30_000);
  return () => clearInterval(id);
}
const clockSnapshot = () => Math.floor(Date.now() / 30_000) * 30_000;

/** "Updated 2 minutes ago" — tap to refresh. Refreshing never replaces content with skeletons. */
export function UpdatedButton({ at, onRefresh, busy, asOf, marketOpen = true }: { at: number; onRefresh: () => void; busy?: boolean; asOf?: string; marketOpen?: boolean }) {
  const now = useSyncExternalStore(subscribeClock, clockSnapshot, () => null);
  if (!at || now === null) return null;
  return (
    <button
      type="button"
      onClick={onRefresh}
      className="pressable type-meta inline-flex h-9 items-center gap-1.5 rounded-full px-2 text-ink-3 [@media(hover:hover)]:hover:text-ink-2"
    >
      <ArrowClockwise size={14} className={cn(busy && 'animate-spin')} aria-hidden />
      {busy ? 'Updating…' : !marketOpen && asOf ? `Prices as of ${asOfFmt.format(new Date(asOf))}` : `Updated ${ago(at, now)}`}
    </button>
  );
}
