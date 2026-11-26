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
  transaction: TransactionRequest | null;
  openTransaction: (req?: TransactionRequest) => void;
  closeTransaction: () => void;
}

const ShellContext = createContext<ShellState | null>(null);

export function ShellProvider({ children }: { children: React.ReactNode }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [add, setAdd] = useState<AddKind | null>(null);
  const [transaction, setTransaction] = useState<TransactionRequest | null>(null);

  const openAdd = useCallback((kind: AddKind = 'menu') => setAdd(kind), []);
  const closeAdd = useCallback(() => setAdd(null), []);
  const openTransaction = useCallback((req: TransactionRequest = {}) => {
    setAdd(null);
    setTransaction(req);
  }, []);
  const closeTransaction = useCallback(() => setTransaction(null), []);

  const value = useMemo(
    () => ({ searchOpen, setSearchOpen, add, openAdd, closeAdd, transaction, openTransaction, closeTransaction }),
    [searchOpen, add, openAdd, closeAdd, transaction, openTransaction, closeTransaction],
  );
  return <ShellContext.Provider value={value}>{children}</ShellContext.Provider>;
}

export function useShell() {
  const ctx = useContext(ShellContext);
  if (!ctx) throw new Error('useShell must be used inside <ShellProvider>');
  return ctx;
}
