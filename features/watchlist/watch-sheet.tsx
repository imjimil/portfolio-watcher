'use client';

import { SymbolSearch } from '@/components/finance/symbol-search';
import { useShell } from '@/components/shell/shell-context';
import { ResponsiveSheet } from '@/components/ui/sheet';
import { toast } from '@/components/ui/toast';
import { displayTicker } from '@/lib/currency';
import { useData } from '@/lib/data/context';
import { useWatchlist, useWatchlistMutations } from '@/lib/query/hooks';

export function WatchSheet() {
  const { add, closeAdd } = useShell();
  const { market } = useData();
  const watch = useWatchlist();
  const { upsert } = useWatchlistMutations();
  return (
    <ResponsiveSheet open={add === 'watch'} onOpenChange={(o) => !o && closeAdd()} title="Watch a stock" size="md">
      <SymbolSearch
        exclude={(watch.data ?? []).map((w) => w.symbol)}
        onPick={async ({ symbol, name }) => {
          closeAdd();
          const q = await market.quotes([symbol]).catch(() => null);
          upsert.mutate({ symbol, name: q?.quotes[symbol]?.name ?? name, addedAt: new Date().toISOString(), priceWhenAdded: q?.quotes[symbol]?.price });
          toast(`Watching ${displayTicker(symbol).ticker}`);
        }}
      />
    </ResponsiveSheet>
  );
}
