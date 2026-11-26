'use client';

import { MagnifyingGlass, Plus } from '@phosphor-icons/react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { cn } from '@/lib/cn';
import { useProfile } from '@/lib/query/hooks';
import { isActive, NAV } from './nav-items';
import { ScopeSwitcher } from './scope-switcher';
import { useShell } from './shell-context';
import { Avatar } from './top-bar';

export function Wordmark({ className }: { className?: string }) {
  return (
    <span translate="no" className={cn('font-serif text-[1.25rem] font-medium tracking-[-0.01em] text-ink [font-variation-settings:"opsz"_24]', className)}>
      Portfolio Watcher
    </span>
  );
}

/** Tablet icon rail (768–1023) and desktop sidebar (≥1024). */
export function Rail() {
  const pathname = usePathname();
  const params = useSearchParams();
  const p = params.get('p');
  const { setSearchOpen, openAdd } = useShell();
  const { data: profile } = useProfile();

  return (
    <aside className="sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-rail md:flex md:w-[72px] lg:w-[232px]">
      <div className="flex h-16 items-center justify-center px-5 lg:justify-start">
        <Link href={p ? `/dashboard?p=${p}` : '/dashboard'} className="outline-none" aria-label="Portfolio Watcher home">
          <Wordmark className="hidden lg:inline" />
          <svg viewBox="0 0 64 64" className="size-8 lg:hidden" aria-hidden>
            <path d="M24 9h16l8 17-16 30-16-30z" fill="var(--color-accent)" />
            <path d="M32 33.5V53" stroke="var(--color-canvas)" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="32" cy="30" r="3.6" fill="var(--color-canvas)" />
          </svg>
        </Link>
      </div>

      <div className="hidden px-3 pb-4 lg:block">
        <ScopeSwitcher variant="rail" />
      </div>

      <nav aria-label="Primary" className="flex-1 px-3">
        <ul className="flex flex-col gap-0.5">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <li key={href}>
                <Link
                  href={p ? `${href}?p=${p}` : href}
                  aria-current={active ? 'page' : undefined}
                  title={label}
                  className={cn(
                    'flex h-11 items-center justify-center gap-3 rounded-[10px] px-3 font-medium lg:justify-start',
                    active ? 'bg-surface text-ink' : 'text-ink-2 [@media(hover:hover)]:hover:bg-surface/60 [@media(hover:hover)]:hover:text-ink',
                  )}
                >
                  <Icon size={22} weight={active ? 'fill' : 'regular'} aria-hidden />
                  <span className="hidden text-[0.9375rem] lg:inline">{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="flex flex-col gap-2 p-3">
        <button
          type="button"
          onClick={() => openAdd()}
          className="pressable flex h-11 items-center justify-center gap-2 rounded-[10px] bg-accent font-semibold text-on-accent lg:justify-start lg:px-3"
          title="Add"
        >
          <Plus size={18} weight="bold" aria-hidden />
          <span className="hidden text-[0.9375rem] lg:inline">Add</span>
        </button>
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="pressable flex h-11 items-center justify-center gap-2 rounded-[10px] border border-line text-ink-3 lg:justify-between lg:px-3"
          title="Search"
        >
          <span className="flex items-center gap-2">
            <MagnifyingGlass size={18} aria-hidden />
            <span className="hidden text-[0.875rem] lg:inline">Search</span>
          </span>
          <kbd className="hidden font-sans text-[0.8125rem] lg:inline">⌘K</kbd>
        </button>
        <Link
          href="/settings"
          className={cn(
            'flex h-12 items-center justify-center gap-3 rounded-[10px] px-2 lg:justify-start',
            pathname.startsWith('/settings') ? 'bg-surface' : '[@media(hover:hover)]:hover:bg-surface/60',
          )}
          title="Settings"
        >
          <Avatar />
          <span className="hidden min-w-0 lg:block">
            <span className="type-ui block truncate text-ink">{profile?.name ?? 'Settings'}</span>
            <span className="type-meta block truncate text-ink-3">Settings</span>
          </span>
        </Link>
      </div>
    </aside>
  );
}
