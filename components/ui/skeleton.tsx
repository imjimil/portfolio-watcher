import { cn } from '@/lib/cn';

/** Static tone block; breathes gently only if loading takes longer than a second. */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cn('block rounded-md bg-surface-2 animate-[breathe_1.6s_ease-in-out_1s_infinite]', className)} />;
}
