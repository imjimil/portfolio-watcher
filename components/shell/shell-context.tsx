'use client';

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { Transaction, TransactionType } from '@/types/domain';

export type AddKind = 'menu' | 'watch' | 'import' | 'portfolio';

export interface TransactionRequest {
  symbol?: string;
  type?: TransactionType;
  editing?: Transaction;
}

interface ShellState {
  searchOpen: boolean;
  setSearchOpen: (o: boolean) => void;
  add: AddKind | null;
  openAdd: (kind?: AddKind) => void;
  closeAdd: () => void;
  /** The open request, or null when closed */
  transaction: TransactionRequest | null;
  /** Last request (kept while the sheet animates closed) and a key that changes per opening */
  lastTransaction: { req: TransactionRequest; key: number } | null;
  openTransaction: (req?: TransactionRequest) => void;
  closeTransaction: () => void;
}

const ShellContext = createContext<ShellState | null>(null);

export function ShellProvider({ children }: { children: React.ReactNode }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [add, setAdd] = useState<AddKind | null>(null);
  const [transaction, setTransaction] = useState<TransactionRequest | null>(null);
  const [lastTransaction, setLast] = useState<{ req: TransactionRequest; key: number } | null>(null);

  const openAdd = useCallback((kind: AddKind = 'menu') => setAdd(kind), []);
  const closeAdd = useCallback(() => setAdd(null), []);
  const openTransaction = useCallback((req: TransactionRequest = {}) => {
    setAdd(null);
    setTransaction(req);
    setLast((l) => ({ req, key: (l?.key ?? 0) + 1 }));
  }, []);
  const closeTransaction = useCallback(() => setTransaction(null), []);

  const value = useMemo(
    () => ({ searchOpen, setSearchOpen, add, openAdd, closeAdd, transaction, lastTransaction, openTransaction, closeTransaction }),
    [searchOpen, add, openAdd, closeAdd, transaction, lastTransaction, openTransaction, closeTransaction],
  );
  return <ShellContext.Provider value={value}>{children}</ShellContext.Provider>;
}

export function useShell() {
  const ctx = useContext(ShellContext);
  if (!ctx) throw new Error('useShell must be used inside <ShellProvider>');
  return ctx;
}
