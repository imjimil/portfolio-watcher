'use client';

import Link from 'next/link';
import { cn } from '@/lib/cn';

export function ListGroup({ children, className, label }: { children: React.ReactNode; className?: string; label?: string }) {
  return (
    <ul aria-label={label} className={cn('overflow-hidden rounded-group bg-surface', className)}>
      {children}
    </ul>
  );
}

export interface ListRowProps {
  leading?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  trailing?: React.ReactNode;
  trailingSub?: React.ReactNode;
  href?: string;
  onClick?: () => void;
  className?: string;
}

export function ListRow({ leading, title, subtitle, trailing, trailingSub, href, onClick, className }: ListRowProps) {
  const inner = (
    <>
      {leading && <div className="shrink-0">{leading}</div>}
      <div className="min-w-0 flex-1">
        <div className="type-ui-strong truncate text-ink">{title}</div>
        {subtitle && <div className="type-meta truncate text-ink-3">{subtitle}</div>}
      </div>
      {(trailing || trailingSub) && (
        <div className="num shrink-0 text-right">
          {trailing && <div className="type-ui text-ink">{trailing}</div>}
          {trailingSub && <div className="type-meta">{trailingSub}</div>}
        </div>
      )}
    </>
  );
  const rowClass = cn(
    'flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left',
    (href || onClick) && 'pressable [@media(hover:hover)]:hover:bg-accent-soft/60 focus-visible:bg-accent-soft',
    className,
  );
  return (
    <li className="relative border-b border-line last:border-b-0">
      {href ? (
        <Link href={href} className={rowClass} transitionTypes={['nav-forward']}>
          {inner}
        </Link>
      ) : onClick ? (
        <button type="button" onClick={onClick} className={rowClass}>
          {inner}
        </button>
      ) : (
        <div className={rowClass}>{inner}</div>
      )}
    </li>
  );
}

export function SectionHeader({ title, action, className }: { title: string; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn('mb-3 mt-8 flex items-baseline justify-between gap-4', className)}>
      <h2 className="type-section">{title}</h2>
      {action}
    </div>
  );
}
