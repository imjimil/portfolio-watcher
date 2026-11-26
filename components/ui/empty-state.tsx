import { cn } from '@/lib/cn';

export function EmptyState({
  title,
  body,
  actions,
  icon,
  className,
}: {
  title: string;
  body?: React.ReactNode;
  actions?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-start gap-3 rounded-group bg-surface p-6', className)}>
      {icon && <div className="text-ink-3">{icon}</div>}
      <h2 className="type-section">{title}</h2>
      {body && <p className="type-body max-w-[52ch] text-ink-2">{body}</p>}
      {actions && <div className="mt-1 flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
