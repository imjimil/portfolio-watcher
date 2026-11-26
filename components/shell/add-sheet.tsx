'use client';

import { Eye, FileArrowUp, FolderSimplePlus, Receipt, type Icon } from '@phosphor-icons/react';
import { ResponsiveSheet } from '@/components/ui/sheet';
import { useShell } from './shell-context';

const OPTIONS: { kind: 'transaction' | 'watch' | 'import' | 'portfolio'; icon: Icon; title: string; body: string }[] = [
  { kind: 'transaction', icon: Receipt, title: 'Add a transaction', body: 'Log a buy, sell, or dividend.' },
  { kind: 'watch', icon: Eye, title: 'Watch a stock', body: 'Follow a price and set a target.' },
  { kind: 'import', icon: FileArrowUp, title: 'Import a CSV', body: 'Bring in trades from a Yahoo Finance export.' },
  { kind: 'portfolio', icon: FolderSimplePlus, title: 'New portfolio', body: 'Keep an account, like a TFSA, separate.' },
];

export function AddSheet() {
  const { add, closeAdd, openAdd, openTransaction } = useShell();
  return (
    <ResponsiveSheet open={add === 'menu'} onOpenChange={(o) => !o && closeAdd()} title="Add" size="sm">
      <ul className="-mx-2 flex flex-col pb-2">
        {OPTIONS.map(({ kind, icon: Icon, title, body }) => (
          <li key={kind}>
            <button
              type="button"
              onClick={() => (kind === 'transaction' ? openTransaction() : openAdd(kind))}
              className="pressable flex w-full items-center gap-4 rounded-[14px] px-2 py-3 text-left [@media(hover:hover)]:hover:bg-surface-2"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-[12px] bg-surface-2 text-ink-2">
                <Icon size={22} aria-hidden />
              </span>
              <span>
                <span className="type-ui-strong block text-ink">{title}</span>
                <span className="type-meta block text-ink-3">{body}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </ResponsiveSheet>
  );
}
