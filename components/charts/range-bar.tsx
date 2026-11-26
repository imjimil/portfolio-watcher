import { cn } from '@/lib/cn';

/** Hairline track from low to high with a dot for the current value and ticks for targets or alerts. */
export function RangeBar({
  low,
  high,
  value,
  marks = [],
  lowLabel,
  highLabel,
  className,
}: {
  low: number;
  high: number;
  value: number;
  marks?: { value: number; label: string }[];
  lowLabel?: string;
  highLabel?: string;
  className?: string;
}) {
  const lo = Math.min(low, value, ...marks.map((m) => m.value));
  const hi = Math.max(high, value, ...marks.map((m) => m.value));
  const pos = (v: number) => (hi - lo < 1e-9 ? 50 : ((v - lo) / (hi - lo)) * 100);
  return (
    <div className={cn('w-full', className)}>
      <div className="relative h-5">
        <div className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-line" />
        {marks.map((m) => (
          <div key={m.label} title={m.label} className="absolute top-1/2 h-3.5 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink-3" style={{ left: `${pos(m.value)}%` }} />
        ))}
        <div className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-accent shadow-[0_0_0_1px_var(--color-accent)]" style={{ left: `${pos(value)}%` }} />
      </div>
      {(lowLabel || highLabel) && (
        <div className="type-meta num mt-1 flex justify-between text-ink-3">
          <span>{lowLabel}</span>
          <span>{highLabel}</span>
        </div>
      )}
    </div>
  );
}
