'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { useShell } from './shell-context';

// Overlays load on first use: none of their code (cmdk, Vaul, dialogs, CSV parsing) is in a page's first load.
const SearchPalette = dynamic(() => import('./search-palette').then((m) => m.SearchPalette), { ssr: false });
const AddSheet = dynamic(() => import('./add-sheet').then((m) => m.AddSheet), { ssr: false });
const WatchSheet = dynamic(() => import('@/features/watchlist/watch-sheet').then((m) => m.WatchSheet), { ssr: false });
const TransactionSheet = dynamic(() => import('@/features/transactions/transaction-sheet').then((m) => m.TransactionSheet), { ssr: false });
const ImportSheet = dynamic(() => import('@/features/import/import-sheet').then((m) => m.ImportSheet), { ssr: false });
const CreatePortfolioSheet = dynamic(() => import('@/features/portfolios/create-sheet').then((m) => m.CreatePortfolioSheet), { ssr: false });

/** Remember that something has been opened at least once (keeps it mounted so its exit animation can run). */
function useOnce(flag: boolean) {
  const [seen, setSeen] = useState(false);
  if (flag && !seen) setSeen(true);
  return seen || flag;
}

export function LazyOverlays() {
  const { searchOpen, add, lastTransaction } = useShell();
  const search = useOnce(searchOpen);
  const menu = useOnce(add === 'menu');
  const watch = useOnce(add === 'watch');
  const imp = useOnce(add === 'import');
  const portfolio = useOnce(add === 'portfolio');
  return (
    <>
      {search && <SearchPalette />}
      {menu && <AddSheet />}
      {watch && <WatchSheet />}
      {lastTransaction && <TransactionSheet />}
      {imp && <ImportSheet />}
      {portfolio && <CreatePortfolioSheet />}
    </>
  );
}

