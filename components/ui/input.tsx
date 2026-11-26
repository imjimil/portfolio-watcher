'use client';

import { forwardRef, useId } from 'react';
import { cn } from '@/lib/cn';

const control =
  'w-full rounded-control border border-transparent bg-surface-2 px-3.5 text-ink type-body placeholder:text-ink-3 outline-none transition-[border-color,background-color] duration-150 focus:border-accent focus:bg-surface aria-[invalid=true]:border-loss disabled:opacity-50';

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return <input ref={ref} className={cn(control, 'h-12', className)} {...props} />;
  },
);

export const Textarea = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...props }, ref) {
    return <textarea ref={ref} className={cn(control, 'min-h-24 py-3', className)} {...props} />;
  },
);

/** Decimal input with a trailing unit (currency code, "shares"). Keeps the numeric keypad on phones. */
export const MoneyInput = forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { unit?: string }
>(function MoneyInput({ unit, className, ...props }, ref) {
  return (
    <div className="relative">
      <input
        ref={ref}
        inputMode="decimal"
        autoComplete="off"
        className={cn(control, 'num h-12', unit && 'pr-16', className)}
        {...props}
      />
      {unit && (
        <span className="type-label pointer-events-none absolute inset-y-0 right-3.5 grid place-items-center text-ink-3">
          {unit}
        </span>
      )}
    </div>
  );
});

export function Field({
  label,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  hint?: React.ReactNode;
  error?: string | null;
  children: (props: { id: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string }) => React.ReactNode;
  className?: string;
}) {
  const id = useId();
  const descId = `${id}-desc`;
  const described = error || hint ? descId : undefined;
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="type-label text-ink-2">
        {label}
      </label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': described })}
      {(error || hint) && (
        <p id={descId} className={cn('type-meta', error ? 'text-loss' : 'text-ink-3')} role={error ? 'alert' : undefined}>
          {error || hint}
        </p>
      )}
    </div>
  );
}
