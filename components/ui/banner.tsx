import { cn } from '@/lib/cn';

export function Banner({
  tone = 'neutral',
  children,
  action,
  className,
}: {
  tone?: 'neutral' | 'warning' | 'accent';
  children: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role="status"
      className={cn(
        'flex items-center gap-3 rounded-control px-4 py-3 type-meta',
        tone === 'neutral' && 'bg-surface-2 text-ink-2',
        tone === 'warning' && 'bg-warning-soft text-ink',
        tone === 'accent' && 'bg-accent-soft text-ink',
        className,
      )}
    >
      <div className="min-w-0 flex-1">{children}</div>
      {action}
    </div>
  );
}
