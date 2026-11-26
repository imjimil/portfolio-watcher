'use client';

import { createContext, useContext, useMemo } from 'react';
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

export function DataProvider({ demo, children }: { demo: boolean; children: React.ReactNode }) {
  const value = useMemo<DataContextValue>(
    () =>
      demo
        ? { data: createDemoSource(), market: demoMarket, demo: true }
        : { data: createSupabaseSource(), market: apiMarket, demo: false },
    [demo],
  );
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside <DataProvider>');
  return ctx;
}

export const DEMO_COOKIE = 'pw_demo';
