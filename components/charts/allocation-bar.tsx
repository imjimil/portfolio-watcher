import { cn } from '@/lib/cn';

export interface AllocationItem {
  key: string;
  label: string;
  weight: number;
  value: string;
}

const SLOTS = 6;
const color = (i: number, other: boolean) => (other ? 'var(--color-cat-other)' : `var(--color-cat-${(i % SLOTS) + 1})`);

/** Top six by weight in fixed categorical order, the rest folded into "Other". Never a generated hue. */
export function foldAllocation(items: AllocationItem[]): (AllocationItem & { other: boolean })[] {
  const sorted = [...items].filter((i) => i.weight > 0).sort((a, b) => b.weight - a.weight);
  const top = sorted.slice(0, SLOTS).map((i) => ({ ...i, other: false }));
  const rest = sorted.slice(SLOTS);
  if (rest.length === 0) return top;
  const weight = rest.reduce((s, i) => s + i.weight, 0);
  return [...top, { key: 'other', label: `Other (${rest.length})`, weight, value: '', other: true }];
}

/** One horizontal bar of segments with 2px surface gaps; identity is carried by the legend (labels, not color alone). */
export function AllocationBar({ items, className, legend = true }: { items: AllocationItem[]; className?: string; legend?: boolean }) {
  const folded = foldAllocation(items);
  return (
    <div className={cn('@container', className)}>
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" role="img" aria-label={`Allocation: ${folded.map((s) => `${s.label} ${s.weight.toFixed(0)}%`).join(', ')}`}>
        {folded.map((s, i) => (
          <div
            key={s.key}
            style={{ flexGrow: s.weight, flexBasis: 0, background: color(i, s.other) }}
            className="min-w-[3px]"
          />
        ))}
      </div>
      {legend && (
        <ul className="mt-4 grid grid-cols-1 gap-x-8 @[30rem]:grid-cols-2">
          {folded.map((s, i) => (
            <li key={s.key} className="flex items-center gap-3 border-b border-line py-2.5 last:border-b-0 @[30rem]:[&:nth-last-child(2):nth-child(odd)]:border-b-0">
              <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: color(i, s.other) }} />
              <span className={cn('type-ui min-w-0 flex-1 truncate', s.other ? 'text-ink-2' : 'text-ink')}>{s.label}</span>
              {s.value && <span className="type-meta num text-ink-3">{s.value}</span>}
              <span className="type-ui num w-14 text-right text-ink">{s.weight.toFixed(1)}%</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
