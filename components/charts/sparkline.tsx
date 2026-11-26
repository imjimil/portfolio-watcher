import { line as d3line } from 'd3-shape';
import type { PricePoint } from '@/types/domain';
import { yDomain } from './scale';

/** Quiet trend line: ink, not red/green. Direction is carried by the figure beside it. */
export function Sparkline({
  points,
  baseline,
  width = 72,
  height = 28,
  className,
}: {
  points: PricePoint[];
  baseline?: number;
  width?: number;
  height?: number;
  className?: string;
}) {
  if (points.length < 2) return <span style={{ width, height }} className={className} aria-hidden />;
  const [lo, hi] = yDomain(
    points.map((p) => p.v),
    baseline,
  );
  const x = (i: number) => (i / (points.length - 1)) * width;
  const y = (v: number) => 2 + (1 - (v - lo) / (hi - lo)) * (height - 4);
  const d = d3line<PricePoint>()
    .x((_, i) => x(i))
    .y((p) => y(p.v))(points);
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={className} aria-hidden>
      {baseline !== undefined && (
        <line x1={0} x2={width} y1={y(baseline)} y2={y(baseline)} stroke="var(--color-ink-3)" strokeOpacity={0.5} strokeDasharray="1.5 3" strokeWidth={1} />
      )}
      <path d={d ?? ''} fill="none" stroke="var(--color-ink-2)" strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
