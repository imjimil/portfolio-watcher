'use client';

import { motion, useReducedMotion } from 'motion/react';
import { useId } from 'react';
import { cn } from '@/lib/cn';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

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
  const id = useId();
  const reduce = useReducedMotion();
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
              'relative rounded-full px-3 font-sans font-medium outline-none transition-colors duration-150',
              size === 'md' ? 'h-9 text-[0.875rem]' : 'h-8 text-[0.8125rem]',
              stretch && 'flex-1',
              active ? 'text-ink' : 'text-ink-3 [@media(hover:hover)]:hover:text-ink-2',
              'focus-visible:outline-2 focus-visible:outline-accent',
            )}
          >
            {active && (
              <motion.span
                layoutId={`seg-${id}`}
                className="absolute inset-0 rounded-full bg-surface shadow-[0_1px_2px_oklch(0.25_0.02_165/0.08)]"
                transition={reduce ? { duration: 0 } : { type: 'spring', bounce: 0, duration: 0.3 }}
              />
            )}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
