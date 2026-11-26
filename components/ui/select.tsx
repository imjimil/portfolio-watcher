'use client';

import { Select as BaseSelect } from '@base-ui/react/select';
import { CaretUpDown, Check } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/cn';
import { useIsDesktop } from './use-media';

export interface SelectOption {
  value: string;
  label: string;
}

export function Select({
  value,
  onChange,
  options,
  id,
  className,
  ...aria
}: {
  value: string;
  onChange: (v: string) => void;
  options: SelectOption[];
  id?: string;
  className?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
}) {
  const desktop = useIsDesktop();
  if (!desktop) {
    // Phones get the OS picker: thumb-friendly, and it never fights a bottom sheet for pointer events.
    return (
      <div className={cn('relative', className)}>
        <select
          id={id}
          {...aria}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-12 w-full appearance-none rounded-control border border-transparent bg-surface-2 px-3.5 pr-10 type-body text-ink outline-none focus:border-accent"
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <CaretUpDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden />
      </div>
    );
  }
  return (
    <BaseSelect.Root items={options} value={value} onValueChange={(v) => v != null && onChange(String(v))}>
      <BaseSelect.Trigger
        id={id}
        {...aria}
        className={cn(
          'pressable flex h-12 w-full items-center justify-between gap-2 rounded-control border border-transparent bg-surface-2 px-3.5 text-left type-body text-ink outline-none focus-visible:border-accent',
          className,
        )}
      >
        <BaseSelect.Value />
        <BaseSelect.Icon className="text-ink-3">
          <CaretUpDown size={16} />
        </BaseSelect.Icon>
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner sideOffset={6} className="z-[60] outline-none" alignItemWithTrigger={false}>
          <BaseSelect.Popup
            className={cn(
              'max-h-[min(60vh,var(--available-height))] min-w-[var(--anchor-width)] origin-[var(--transform-origin)] overflow-y-auto rounded-[14px] bg-surface p-1 shadow-[var(--shadow-float)] outline-none',
              'transition-[opacity,transform] duration-[180ms] ease-out data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.96] data-[starting-style]:opacity-0',
            )}
          >
            <BaseSelect.List>
              {options.map((o) => (
                <BaseSelect.Item
                  key={o.value}
                  value={o.value}
                  className="flex h-11 cursor-default items-center gap-2 rounded-[10px] px-3 type-ui text-ink outline-none select-none data-[highlighted]:bg-surface-2"
                >
                  <BaseSelect.ItemText className="flex-1">{o.label}</BaseSelect.ItemText>
                  <BaseSelect.ItemIndicator className="text-accent">
                    <Check size={16} weight="bold" />
                  </BaseSelect.ItemIndicator>
                </BaseSelect.Item>
              ))}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );
}
