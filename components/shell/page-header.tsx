'use client';

import { ArrowLeft } from '@phosphor-icons/react';
import Link from 'next/link';
import { cn } from '@/lib/cn';

export function PageHeader({
  title,
  actions,
  back,
  sub,
  className,
}: {
  title: React.ReactNode;
  actions?: React.ReactNode;
  back?: { href: string; label: string };
  sub?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mb-6 pt-2 md:pt-8', className)}>
      {back && (
        <Link
          href={back.href}
          transitionTypes={['nav-back']}
          className="pressable -ml-2 mb-2 inline-flex h-10 items-center gap-1.5 rounded-full px-2 type-ui text-ink-2"
        >
          <ArrowLeft size={18} aria-hidden />
          {back.label}
        </Link>
      )}
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="type-title">{title}</h1>
          {sub && <div className="type-meta mt-1 text-ink-3">{sub}</div>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}
