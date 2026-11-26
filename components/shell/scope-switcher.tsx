'use client';

import { Menu as BaseMenu } from '@base-ui/react/menu';
import { CaretDown, Check, Plus } from '@phosphor-icons/react';
import { usePortfolios } from '@/lib/query/hooks';
import { useScope } from '@/lib/scope';
import { cn } from '@/lib/cn';
import { useShell } from './shell-context';

export function ScopeSwitcher({ variant = 'bar' }: { variant?: 'bar' | 'rail' }) {
  const { data: portfolios } = usePortfolios();
  const { scope, setScope } = useScope();
  const { openAdd } = useShell();
  const current = scope === 'all' ? 'All portfolios' : portfolios?.find((p) => p.id === scope)?.name ?? 'All portfolios';
  const multiple = (portfolios?.length ?? 0) > 1;

  const itemClass =
    'flex h-11 cursor-default items-center gap-3 rounded-[10px] px-3 type-ui text-ink outline-none select-none data-[highlighted]:bg-surface-2';

  return (
    <BaseMenu.Root>
      <BaseMenu.Trigger
        className={cn(
          'pressable flex min-w-0 items-center gap-1.5 rounded-control text-left outline-none',
          variant === 'bar' ? 'h-10 px-1 type-ui-strong text-ink' : 'w-full bg-surface px-3 py-2.5',
        )}
      >
        {variant === 'rail' ? (
          <span className="min-w-0 flex-1">
            <span className="type-label block text-ink-3">Viewing</span>
            <span className="type-ui-strong block truncate text-ink">{current}</span>
          </span>
        ) : (
          <span className="truncate">{current}</span>
        )}
        <CaretDown size={14} weight="bold" className="shrink-0 text-ink-3" aria-hidden />
      </BaseMenu.Trigger>
      <BaseMenu.Portal>
        <BaseMenu.Positioner sideOffset={6} align="start" className="z-[60] outline-none">
          <BaseMenu.Popup className="min-w-60 origin-[var(--transform-origin)] rounded-[14px] bg-surface p-1 shadow-[var(--shadow-float)] outline-none transition-[opacity,transform] duration-[180ms] ease-out data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.96] data-[starting-style]:opacity-0">
            {multiple && (
              <BaseMenu.Item className={itemClass} onClick={() => setScope('all')}>
                <span className="flex-1">All portfolios</span>
                {scope === 'all' && <Check size={16} weight="bold" className="text-accent" />}
              </BaseMenu.Item>
            )}
            {(portfolios ?? []).map((p) => (
              <BaseMenu.Item key={p.id} className={itemClass} onClick={() => setScope(p.id)}>
                <span className="flex-1 truncate">{p.name}</span>
                {(scope === p.id || (!multiple && scope === 'all')) && <Check size={16} weight="bold" className="text-accent" />}
              </BaseMenu.Item>
            ))}
            <BaseMenu.Separator className="mx-2 my-1 h-px bg-line" />
            <BaseMenu.Item className={cn(itemClass, 'text-ink-2')} onClick={() => openAdd('portfolio')}>
              <Plus size={16} className="text-ink-3" />
              New portfolio
            </BaseMenu.Item>
          </BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    </BaseMenu.Root>
  );
}
