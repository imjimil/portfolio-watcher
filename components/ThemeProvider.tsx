'use client';

// Legacy shim: old pages call useTheme().toggleTheme. Removed in Phase 8.
import { useTheme as useNextTheme } from 'next-themes';

export function useTheme() {
  const { resolvedTheme, setTheme } = useNextTheme();
  const theme = resolvedTheme === 'dark' ? 'dark' : 'light';
  return { theme, toggleTheme: () => setTheme(theme === 'dark' ? 'light' : 'dark') };
}
