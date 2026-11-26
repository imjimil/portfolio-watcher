'use client';

import { animate, motion, useMotionValue, useReducedMotion } from 'motion/react';
import { useRef } from 'react';
import { cn } from '@/lib/cn';

export interface SwipeAction {
  label: string;
  icon: React.ReactNode;
  onAction: () => void;
  tone?: 'default' | 'danger';
}

const ACTION_W = 76;

/**
 * Row that slides left to reveal actions (phones). The row tracks the finger 1:1; on release a spring seeded with the
 * finger's velocity settles it open or closed (distance > 40% or a fast flick). Actions stay reachable by keyboard:
 * focusing one opens the row.
 */
export function SwipeRow({ actions, children, className }: { actions: SwipeAction[]; children: React.ReactNode; className?: string }) {
  const x = useMotionValue(0);
  const reduce = useReducedMotion();
  const width = actions.length * ACTION_W;
  const dragged = useRef(false);

  const settle = (to: number, velocity = 0) =>
    animate(x, to, reduce ? { duration: 0 } : { type: 'spring', bounce: to === 0 ? 0 : 0.15, duration: 0.4, velocity });

  return (
    <li className={cn('relative overflow-hidden border-b border-line last:border-b-0', className)}>
      <div className="absolute inset-y-0 right-0 flex" style={{ width }}>
        {actions.map((a) => (
          <button
            key={a.label}
            type="button"
            onFocus={() => settle(-width)}
            onBlur={(e) => !e.currentTarget.parentElement?.contains(e.relatedTarget as Node) && settle(0)}
            onClick={() => {
              settle(0);
              a.onAction();
            }}
            className={cn(
              'flex h-full flex-col items-center justify-center gap-1 text-[0.75rem] font-medium',
              a.tone === 'danger' ? 'bg-loss text-on-accent' : 'bg-surface-2 text-ink',
            )}
            style={{ width: ACTION_W }}
          >
            <span aria-hidden className="[&>svg]:size-5">{a.icon}</span>
            {a.label}
          </button>
        ))}
      </div>
      <motion.div
        drag="x"
        dragDirectionLock
        dragConstraints={{ left: -width, right: 0 }}
        dragElastic={0.2}
        dragMomentum={false}
        style={{ x, touchAction: 'pan-y' }}
        onDragStart={() => (dragged.current = true)}
        onDragEnd={(_, info) => {
          const open = info.offset.x < -width * 0.4 || info.velocity.x < -500;
          const close = info.velocity.x > 500;
          settle(open && !close ? -width : 0, info.velocity.x);
          setTimeout(() => (dragged.current = false), 0);
        }}
        onClickCapture={(e) => {
          if (dragged.current || x.get() < -4) {
            e.preventDefault();
            e.stopPropagation();
            settle(0);
          }
        }}
        className="relative bg-surface"
      >
        {children}
      </motion.div>
    </li>
  );
}
