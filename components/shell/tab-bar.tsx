'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { cn } from '@/lib/cn';
import { isActive, NAV } from './nav-items';

/** Phone navigation. Tab switches are instant by design (no animation on a tens-of-times-a-day action). */
export function TabBar() {
  const pathname = usePathname();
  const params = useSearchParams();
  const p = params.get('p');
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-canvas/88 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl backdrop-saturate-150 md:hidden"
    >
      <ul className="mx-auto flex max-w-[560px]">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href} className="flex-1">
              <Link
                href={p ? `${href}?p=${p}` : href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-[60px] flex-col items-center justify-center gap-1 text-[0.75rem] font-medium leading-none',
                  active ? 'text-ink' : 'text-ink-3',
                )}
              >
                <Icon size={24} weight={active ? 'fill' : 'regular'} aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
