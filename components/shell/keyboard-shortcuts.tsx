'use client';

import { useEffect } from 'react';
import { useShell } from './shell-context';

/** ⌘K / Ctrl+K opens search (no animation: it's used constantly). Lives outside the lazily loaded palette. */
export function KeyboardShortcuts() {
  const { setSearchOpen } = useShell();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setSearchOpen]);
  return null;
}
