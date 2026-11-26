'use client';

import { ViewTransition } from 'react';

const map = { 'nav-forward': 'nav-forward', 'nav-back': 'nav-back', default: 'none' } as const;

/** Directional slide only for typed (list → detail, back) navigations; tab switches stay instant. */
export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter={map} exit={map} default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
