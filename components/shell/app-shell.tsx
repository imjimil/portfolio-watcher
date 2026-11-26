'use client';

import Link from 'next/link';
import { Suspense } from 'react';
import { Banner } from '@/components/ui/banner';
import { useData } from '@/lib/data/context';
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
        <Suspense>
          <Rail />
        </Suspense>
        <div className="min-w-0 flex-1">
          <Suspense>
            <TopBar />
          </Suspense>
          <main className="mx-auto w-full max-w-[1180px] px-5 pb-[calc(96px+env(safe-area-inset-bottom))] md:px-8 md:pb-16 lg:px-10">
            <div className="pt-2 md:pt-6">
              <DemoNotice />
            </div>
            {children}
          </main>
        </div>
      </div>
      <Suspense>
        <TabBar />
        <SearchPalette />
        <AddSheet />
        {sheets}
      </Suspense>
    </ShellProvider>
  );
}
