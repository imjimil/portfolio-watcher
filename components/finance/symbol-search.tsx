'use client';

import { MagnifyingGlass } from '@phosphor-icons/react';
import { useQuery } from '@tanstack/react-query';
import { useDeferredValue, useState } from 'react';
import { displayTicker } from '@/lib/currency';
import { useData } from '@/lib/data/context';
import { qk } from '@/lib/query/keys';
import { usePortfolioView, useWatchlist } from '@/lib/query/hooks';
import { CompanyLogo } from './company-logo';
import { tickerSubtitle } from './ticker';

/** Search box + results list for picking a symbol inside a sheet. Your holdings and watchlist come first. */
export function SymbolSearch({ onPick, exclude = [], autoFocus = true }: { onPick: (s: { symbol: string; name: string }) => void; exclude?: string[]; autoFocus?: boolean }) {
  const { market } = useData();
  const [q, setQ] = useState('');
  const term = useDeferredValue(q.trim());
  const view = usePortfolioView();
  const watch = useWatchlist();
  const results = useQuery({ queryKey: qk.search(term.toLowerCase()), queryFn: () => market.search(term), enabled: term.length > 0, staleTime: 300_000 });

  const skip = new Set(exclude);
  const own = [...view.holdings.map((h) => ({ symbol: h.symbol, name: h.name })), ...(watch.data ?? []).map((w) => ({ symbol: w.symbol, name: w.name }))]
    .filter((x, i, arr) => arr.findIndex((y) => y.symbol === x.symbol) === i)
    .filter((x) => !skip.has(x.symbol))
    .filter((x) => !term || `${x.symbol} ${x.name}`.toLowerCase().includes(term.toLowerCase()));
  const ownSet = new Set(own.map((o) => o.symbol));
  const remote = (results.data ?? []).filter((r) => !ownSet.has(r.symbol) && !skip.has(r.symbol));
  const list = term ? [...own, ...remote] : own.slice(0, 8);

  return (
    <div>
      <label className="relative block">
        <span className="sr-only">Search by name or ticker</span>
        <MagnifyingGlass size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden />
        <input
          autoFocus={autoFocus}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name or ticker…"
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="characters"
          className="h-12 w-full rounded-control border border-transparent bg-surface-2 pl-10 pr-3.5 type-body text-ink outline-none placeholder:text-ink-3 focus:border-accent focus:bg-surface"
        />
      </label>
      <ul className="-mx-2 mt-2 min-h-40" aria-live="polite">
        {!term && own.length > 0 && <li className="type-label px-3 pb-1 pt-2 text-ink-3">Yours</li>}
        {list.map((r) => (
          <li key={r.symbol}>
            <button
              type="button"
              onClick={() => onPick({ symbol: r.symbol, name: r.name })}
              className="pressable flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 text-left [@media(hover:hover)]:hover:bg-surface-2"
            >
              <CompanyLogo symbol={r.symbol} size={32} />
              <span className="min-w-0">
                <span className="type-ui-strong block text-ink">{displayTicker(r.symbol).ticker}</span>
                <span className="type-meta block truncate text-ink-3">{tickerSubtitle(r.symbol, r.name) || r.name}</span>
              </span>
            </button>
          </li>
        ))}
        {term && !results.isFetching && list.length === 0 && <li className="type-body px-3 py-4 text-ink-3">No matches for “{term}”.</li>}
        {term && results.isFetching && list.length === 0 && <li className="type-body px-3 py-4 text-ink-3">Searching…</li>}
      </ul>
    </div>
  );
}
