/** Index of the point nearest to x on a chart `width` wide with `count` evenly spaced points. */
export function indexAtX(x: number, width: number, count: number): number {
  if (count <= 1 || width <= 0) return 0;
  const i = Math.round((x / width) * (count - 1));
  return Math.max(0, Math.min(count - 1, i));
}

/** y extent with 8% headroom, always including the baseline when given; never zero-height. */
export function yDomain(values: number[], baseline?: number): [number, number] {
  let lo = Math.min(...values, baseline ?? Infinity);
  let hi = Math.max(...values, baseline ?? -Infinity);
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [0, 1];
  if (hi - lo < 1e-9) {
    const pad = Math.abs(hi) * 0.01 || 1;
    return [lo - pad, hi + pad];
  }
  const pad = (hi - lo) * 0.08;
  lo -= pad;
  hi += pad;
  return [lo, hi];
}

export function nearestByTime(points: { t: number }[], t: number): number {
  let best = 0;
  let dist = Infinity;
  points.forEach((p, i) => {
    const d = Math.abs(p.t - t);
    if (d < dist) {
      dist = d;
      best = i;
    }
  });
  return best;
}
