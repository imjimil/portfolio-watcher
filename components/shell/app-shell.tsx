'use client';

import Link from 'next/link';
import { Banner } from '@/components/ui/banner';
import { useData } from '@/lib/data/context';
import { AlertWatcher } from '@/features/watchlist/alert-watcher';
import { WatchSheet } from '@/features/watchlist/watch-sheet';
import { TransactionSheet } from '@/features/transactions/transaction-sheet';
import { ImportSheet } from '@/features/import/import-sheet';
import { CreatePortfolioSheet } from '@/features/portfolios/create-sheet';
import { AddSheet } from './add-sheet';
import { Rail } from './rail';
import { SearchPalette } from './search-palette';
import { ShellProvider } from './shell-context';
import { TabBar } from './tab-bar';
import { TopBar } from './top-bar';

function DemoNotice() {
  const { demo } = useData();
  if (!demo) return null;
  return (
    <Banner
      tone="accent"
      className="mb-4 rounded-group"
      action={
        <Link href="/demo/exit?to=signup" className="type-ui shrink-0 text-accent underline-offset-4 hover:underline">
          Sign up
        </Link>
      }
    >
      You&apos;re exploring a sample portfolio.<span className="hidden sm:inline"> Changes stay in this browser tab.</span>
    </Banner>
  );
}

export function AppShell({ children, sheets }: { children: React.ReactNode; sheets?: React.ReactNode }) {
  return (
    <ShellProvider>
      <div className="flex min-h-dvh">
        <Rail />
        <div className="min-w-0 flex-1">
          <TopBar />
          <main className="mx-auto w-full max-w-[1180px] px-5 pb-[calc(96px+env(safe-area-inset-bottom))] md:px-8 md:pb-16 lg:px-10">
            <div className="pt-2 md:pt-6">
              <DemoNotice />
            </div>
            {children}
          </main>
        </div>
      </div>
      <TabBar />
      <SearchPalette />
      <AddSheet />
      <WatchSheet />
      <TransactionSheet />
      <ImportSheet />
      <CreatePortfolioSheet />
      <AlertWatcher />
      {sheets}
    </ShellProvider>
  );
}
