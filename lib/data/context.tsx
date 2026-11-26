'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createContext, useContext, useMemo, useState } from 'react';
import { apiMarket } from './api-market';
import { demoMarket } from './demo-market';
import { createDemoSource } from './demo-source';
import type { DataSource, MarketSource } from './source';
import { createSupabaseSource } from './supabase-source';

interface DataContextValue {
  data: DataSource;
  market: MarketSource;
  demo: boolean;
}

const DataContext = createContext<DataContextValue | null>(null);

function makeClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: 1, refetchOnWindowFocus: true, staleTime: 30_000 },
      mutations: { retry: 0 },
    },
  });
}

/**
 * Data sources plus their own query cache. Each mode (demo or a real account) gets a separate cache, so sample data
 * can never appear under a real account; mount with `key` so switching modes starts clean.
 */
export function DataProvider({ demo, children }: { demo: boolean; children: React.ReactNode }) {
  const [client] = useState(makeClient);
  const value = useMemo<DataContextValue>(
    () =>
      demo
        ? { data: createDemoSource(), market: demoMarket, demo: true }
        : { data: createSupabaseSource(), market: apiMarket, demo: false },
    [demo],
  );
  return (
    <QueryClientProvider client={client}>
      <DataContext.Provider value={value}>{children}</DataContext.Provider>
    </QueryClientProvider>
  );
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside <DataProvider>');
  return ctx;
}

export const DEMO_COOKIE = 'pw_demo';
