'use client';

import { cn } from '@/lib/cn';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

/** Radio-style segmented control. Switches instantly: it's used many times a day, so it doesn't perform. */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  size = 'md',
  label,
  className,
  stretch,
}: {
  value: T;
  options: SegmentedOption<T>[];
  onChange: (v: T) => void;
  size?: 'sm' | 'md';
  label: string;
  className?: string;
  stretch?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn('inline-flex items-center gap-0.5 rounded-full bg-surface-2 p-1', stretch && 'flex w-full', className)}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'rounded-full px-3 font-sans font-medium outline-none transition-[background-color,color,box-shadow] duration-150 ease-out',
              size === 'md' ? 'h-9 text-[0.875rem]' : 'h-8 text-[0.8125rem]',
              stretch && 'flex-1',
              active
                ? 'bg-surface text-ink shadow-[0_1px_2px_oklch(0.25_0.02_165/0.08)]'
                : 'text-ink-3 [@media(hover:hover)]:hover:text-ink-2',
              'focus-visible:outline-2 focus-visible:outline-accent',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
