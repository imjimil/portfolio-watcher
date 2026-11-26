'use client';

import { cn } from '@/lib/cn';

export function Chip({
  selected,
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        'pressable inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[0.875rem] font-medium',
        selected
          ? 'border-transparent bg-ink text-canvas'
          : 'border-line bg-transparent text-ink-2 [@media(hover:hover)]:hover:bg-surface-2',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Tag({ tone = 'neutral', children, className }: { tone?: 'neutral' | 'warning' | 'accent'; children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'type-label inline-flex h-6 items-center gap-1 rounded-full px-2',
        tone === 'neutral' && 'bg-surface-2 text-ink-2',
        tone === 'warning' && 'bg-warning-soft text-warning',
        tone === 'accent' && 'bg-accent-soft text-accent',
        className,
      )}
    >
      {children}
    </span>
  );
}
