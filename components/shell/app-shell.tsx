'use client';

import Link from 'next/link';
import { Banner } from '@/components/ui/banner';
import { useData } from '@/lib/data/context';
import { AlertWatcher } from '@/features/watchlist/alert-watcher';
import { KeyboardShortcuts } from './keyboard-shortcuts';
import { LazyOverlays } from './lazy-overlays';
import { Rail } from './rail';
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
      <a
        href="#main"
        className="sr-only z-[70] rounded-control bg-accent px-4 py-2 font-semibold text-on-accent focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to content
      </a>
      <div className="flex min-h-dvh">
        <Rail />
        <div className="min-w-0 flex-1">
          <TopBar />
          <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1180px] outline-none px-5 pb-[calc(96px+env(safe-area-inset-bottom))] md:px-8 md:pb-16 lg:px-10">
            <div className="pt-2 md:pt-6">
              <DemoNotice />
            </div>
            {children}
          </main>
        </div>
      </div>
      <TabBar />
      <LazyOverlays />
      <KeyboardShortcuts />
      <AlertWatcher />
      {sheets}
    </ShellProvider>
  );
}
