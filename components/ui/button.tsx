'use client';

import { cva, type VariantProps } from 'class-variance-authority';
import { forwardRef } from 'react';
import { cn } from '@/lib/cn';

export const buttonStyles = cva(
  'pressable inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-control font-sans font-semibold disabled:pointer-events-none disabled:opacity-45',
  {
    variants: {
      variant: {
        primary: 'bg-accent text-on-accent [@media(hover:hover)]:hover:bg-[color-mix(in_oklch,var(--color-accent)_88%,var(--color-ink))]',
        secondary: 'bg-surface-2 text-ink [@media(hover:hover)]:hover:bg-[color-mix(in_oklch,var(--color-surface-2)_80%,var(--color-ink-3))]',
        ghost: 'bg-transparent text-ink-2 [@media(hover:hover)]:hover:bg-surface-2 [@media(hover:hover)]:hover:text-ink',
        danger: 'bg-loss text-on-accent [@media(hover:hover)]:hover:bg-[color-mix(in_oklch,var(--color-loss)_88%,var(--color-ink))]',
        link: 'h-auto bg-transparent p-0 font-medium text-accent underline-offset-4 [@media(hover:hover)]:hover:underline',
      },
      size: {
        sm: 'h-9 px-3 text-[0.875rem]',
        md: 'h-11 px-4 text-[0.9375rem]',
        lg: 'h-12 px-5 text-base',
      },
      block: { true: 'w-full' },
    },
    defaultVariants: { variant: 'secondary', size: 'md' },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonStyles> {
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, block, loading, disabled, children, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(buttonStyles({ variant, size, block }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && (
        <span
          aria-hidden
          className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent opacity-70"
        />
      )}
      {children}
    </button>
  );
});

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  size?: 'sm' | 'md';
  tone?: 'plain' | 'filled';
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, size = 'md', tone = 'plain', className, children, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'pressable relative inline-grid shrink-0 place-items-center rounded-full text-ink-2 disabled:opacity-45',
        'before:absolute before:-inset-1 before:content-[""]',
        size === 'md' ? 'size-10' : 'size-8',
        tone === 'filled' ? 'bg-surface-2 text-ink' : '[@media(hover:hover)]:hover:bg-surface-2 [@media(hover:hover)]:hover:text-ink',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
});
