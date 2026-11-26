'use client';

// Legacy shim: old pages call useTheme().toggleTheme. Removed in Phase 8.
import { useThemePreference } from '@/lib/theme';

export function useTheme() {
  const { resolved, setPreference } = useThemePreference();
  const theme = resolved === 'dark' ? 'dark' : 'light';
  return { theme, toggleTheme: () => setPreference(theme === 'dark' ? 'light' : 'dark') };
}
