'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from 'react';

export type ThemePreference = 'system' | 'light' | 'dark';
type Resolved = 'light' | 'dark';

const KEY = 'theme';
const QUERY = '(prefers-color-scheme: dark)';

/** Runs before paint (inlined by the root layout) so the first frame already has the right theme. */
export const themeBootScript = `(function(){try{var p=localStorage.getItem('${KEY}');var d=p==='dark'||((p===null||p==='system')&&matchMedia('${QUERY}').matches);var r=document.documentElement;r.dataset.theme=d?'dark':'light';r.classList.toggle('dark',d);r.style.colorScheme=d?'dark':'light'}catch(e){}})()`;

function apply(resolved: Resolved) {
  const root = document.documentElement;
  root.dataset.theme = resolved;
  root.classList.toggle('dark', resolved === 'dark');
  root.style.colorScheme = resolved;
}

const listeners = new Set<() => void>();
function emit() {
  listeners.forEach((l) => l());
}
function readPref(): ThemePreference {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'light' || v === 'dark' ? v : 'system';
  } catch {
    return 'system';
  }
}
function subscribe(cb: () => void) {
  listeners.add(cb);
  const mql = window.matchMedia(QUERY);
  mql.addEventListener('change', cb);
  window.addEventListener('storage', cb);
  return () => {
    listeners.delete(cb);
    mql.removeEventListener('change', cb);
    window.removeEventListener('storage', cb);
  };
}
function snapshot(): string {
  const pref = readPref();
  const dark = pref === 'dark' || (pref === 'system' && window.matchMedia(QUERY).matches);
  return `${pref}|${dark ? 'dark' : 'light'}`;
}

interface ThemeContextValue {
  /** null until mounted on the client; render theme-dependent UI only when non-null */
  preference: ThemePreference | null;
  resolved: Resolved | null;
  setPreference: (p: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue>({ preference: null, resolved: null, setPreference: () => {} });

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const snap = useSyncExternalStore(subscribe, snapshot, () => '');
  const [pref, resolved] = snap ? (snap.split('|') as [ThemePreference, Resolved]) : [null, null];

  useEffect(() => {
    if (resolved) apply(resolved);
  }, [resolved]);

  const setPreference = useCallback((p: ThemePreference) => {
    try {
      if (p === 'system') localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, p);
    } catch {
      /* storage unavailable: still apply for this session */
    }
    emit();
  }, []);

  const value = useMemo(() => ({ preference: pref, resolved, setPreference }), [pref, resolved, setPreference]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useThemePreference = () => useContext(ThemeContext);
