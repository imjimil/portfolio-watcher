'use client';

import { Menu as BaseMenu } from '@base-ui/react/menu';
import { cn } from '@/lib/cn';

export interface MenuItem {
  label: string;
  icon?: React.ReactNode;
  onSelect: () => void;
  tone?: 'default' | 'danger';
  disabled?: boolean;
}

export function Menu({
  trigger,
  items,
  align = 'end',
}: {
  /** A single element (usually an IconButton); Base UI renders the trigger through it. */
  trigger: React.ReactElement<Record<string, unknown>>;
  items: MenuItem[];
  align?: 'start' | 'end' | 'center';
}) {
  return (
    <BaseMenu.Root>
      <BaseMenu.Trigger render={trigger} />
      <BaseMenu.Portal>
        <BaseMenu.Positioner sideOffset={6} align={align} className="z-[60] outline-none">
          <BaseMenu.Popup
            className={cn(
              'min-w-52 origin-[var(--transform-origin)] rounded-[14px] bg-surface p-1 shadow-[var(--shadow-float)] outline-none',
              'transition-[opacity,transform] duration-[180ms] ease-out data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.96] data-[starting-style]:opacity-0',
            )}
          >
            {items.map((item) => (
              <BaseMenu.Item
                key={item.label}
                disabled={item.disabled}
                onClick={item.onSelect}
                className={cn(
                  'flex h-11 cursor-default items-center gap-3 rounded-[10px] px-3 type-ui outline-none select-none data-[highlighted]:bg-surface-2 data-[disabled]:opacity-45',
                  item.tone === 'danger' ? 'text-loss' : 'text-ink',
                )}
              >
                {item.icon && <span className="text-ink-3 [&>svg]:size-[18px]">{item.icon}</span>}
                {item.label}
              </BaseMenu.Item>
            ))}
          </BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    </BaseMenu.Root>
  );
}
