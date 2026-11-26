'use client';

import { Dialog } from '@base-ui/react/dialog';
import { MagnifyingGlass } from '@phosphor-icons/react';
import { useQuery } from '@tanstack/react-query';
import { Command } from 'cmdk';
import { useRouter } from 'next/navigation';
import { useDeferredValue, useEffect, useState } from 'react';
import { CompanyLogo } from '@/components/finance/company-logo';
import { displayTicker } from '@/lib/currency';
import { useData } from '@/lib/data/context';
import { qk } from '@/lib/query/keys';
import { usePortfolioView, useWatchlist } from '@/lib/query/hooks';
import { useShell } from './shell-context';

const itemClass =
  'flex min-h-14 cursor-default items-center gap-3 rounded-[12px] px-3 py-2 outline-none select-none data-[selected=true]:bg-surface-2';

function Row({ symbol, name, meta }: { symbol: string; name: string; meta?: string }) {
  const t = displayTicker(symbol);
  return (
    <>
      <CompanyLogo symbol={symbol} size={32} />
      <span className="min-w-0 flex-1">
        <span className="type-ui-strong block text-ink">{t.ticker}</span>
        <span className="type-meta block truncate text-ink-3">
          {name}
          {t.exchange ? `, ${t.exchange}` : ''}
        </span>
      </span>
      {meta && <span className="type-meta shrink-0 text-ink-3">{meta}</span>}
    </>
  );
}

/** ⌘K / search: your holdings and watchlist first, then market search. Opens instantly (no animation). */
export function SearchPalette() {
  const { searchOpen, setSearchOpen } = useShell();
  const router = useRouter();
  const { market } = useData();
  const [q, setQ] = useState('');
  const deferred = useDeferredValue(q.trim());
  const view = usePortfolioView();
  const watch = useWatchlist();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setSearchOpen]);

  const results = useQuery({
    queryKey: qk.search(deferred.toLowerCase()),
    queryFn: () => market.search(deferred),
    enabled: deferred.length >= 1,
    staleTime: 5 * 60_000,
  });

  const go = (symbol: string) => {
    setSearchOpen(false);
    setQ('');
    router.push(`/stock/${encodeURIComponent(symbol)}`, { transitionTypes: ['nav-forward'] } as never);
  };

  const held = new Set(view.holdings.map((h) => h.symbol));
  const watched = (watch.data ?? []).filter((w) => !held.has(w.symbol));
  const known = new Set([...held, ...watched.map((w) => w.symbol)]);
  const remote = (results.data ?? []).filter((r) => !known.has(r.symbol));

  return (
    <Dialog.Root open={searchOpen} onOpenChange={setSearchOpen}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-overlay" />
        <Dialog.Popup className="fixed inset-0 z-50 flex flex-col bg-surface outline-none md:inset-auto md:left-1/2 md:top-[12vh] md:max-h-[70vh] md:w-[600px] md:-translate-x-1/2 md:rounded-[20px] md:shadow-[var(--shadow-float)]">
          <Dialog.Title className="sr-only">Search stocks</Dialog.Title>
          <Command shouldFilter label="Search stocks" className="flex min-h-0 flex-1 flex-col">
            <div className="flex items-center gap-3 border-b border-line px-4 pt-[env(safe-area-inset-top)]">
              <MagnifyingGlass size={20} className="text-ink-3" aria-hidden />
              <Command.Input
                value={q}
                onValueChange={setQ}
                autoFocus
                placeholder="Search by name or ticker"
                className="h-14 flex-1 bg-transparent type-body text-ink outline-none placeholder:text-ink-3"
              />
              <Dialog.Close className="type-ui h-10 rounded-full px-2 text-accent md:hidden">Cancel</Dialog.Close>
              <kbd className="type-label hidden rounded-md border border-line px-1.5 py-0.5 text-ink-3 md:inline">esc</kbd>
            </div>
            <Command.List className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
              <Command.Empty className="type-body px-3 py-6 text-ink-3">
                {results.isFetching ? 'Searching…' : deferred ? `No matches for “${deferred}”.` : 'Type a company name or ticker.'}
              </Command.Empty>
              {view.holdings.length > 0 && (
                <Command.Group heading="Your holdings" className="[&_[cmdk-group-heading]]:type-label [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-ink-3">
                  {view.holdings.map((h) => (
                    <Command.Item key={h.symbol} value={`${h.symbol} ${h.name}`} onSelect={() => go(h.symbol)} className={itemClass}>
                      <Row symbol={h.symbol} name={h.name} />
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
              {watched.length > 0 && (
                <Command.Group heading="Watchlist" className="[&_[cmdk-group-heading]]:type-label [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-ink-3">
                  {watched.map((w) => (
                    <Command.Item key={w.symbol} value={`${w.symbol} ${w.name}`} onSelect={() => go(w.symbol)} className={itemClass}>
                      <Row symbol={w.symbol} name={w.name} />
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
              {remote.length > 0 && (
                <Command.Group heading="Market" forceMount className="[&_[cmdk-group-heading]]:type-label [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-ink-3">
                  {remote.map((r) => (
                    <Command.Item key={r.symbol} value={`${r.symbol} ${r.name} ${deferred}`} onSelect={() => go(r.symbol)} className={itemClass}>
                      <Row symbol={r.symbol} name={r.name} meta={r.type === 'ETF' ? 'ETF' : undefined} />
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
            </Command.List>
          </Command>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
