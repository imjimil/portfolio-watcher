'use client';

import { MagnifyingGlass, Plus } from '@phosphor-icons/react';
import Link from 'next/link';
import { IconButton } from '@/components/ui/button';
import { useProfile } from '@/lib/query/hooks';
import { ScopeSwitcher } from './scope-switcher';
import { useShell } from './shell-context';

export function Avatar({ size = 32 }: { size?: number }) {
  const { data } = useProfile();
  const initial = (data?.name || data?.email || '·').trim()[0]?.toUpperCase();
  return (
    <span
      aria-hidden
      style={{ width: size, height: size }}
      className="grid place-items-center rounded-full bg-surface-2 font-serif text-[0.9375rem] font-medium text-ink-2"
    >
      {initial}
    </span>
  );
}

/** Phone header: portfolio scope on the left, search, add and account on the right. */
export function TopBar() {
  const { setSearchOpen, openAdd } = useShell();
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-1 bg-canvas/88 px-3 pt-[env(safe-area-inset-top)] backdrop-blur-xl md:hidden">
      <div className="min-w-0 flex-1 pl-1">
        <ScopeSwitcher />
      </div>
      <IconButton label="Search" onClick={() => setSearchOpen(true)}>
        <MagnifyingGlass size={22} />
      </IconButton>
      <IconButton label="Add" onClick={() => openAdd()}>
        <Plus size={22} />
      </IconButton>
      <Link href="/settings" aria-label="Settings and account" className="pressable grid size-10 place-items-center rounded-full">
        <Avatar />
      </Link>
    </header>
  );
}
