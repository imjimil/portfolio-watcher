import { displayTicker } from '@/lib/currency';
import { formatPercent } from '@/lib/format';

/** 0..1 progress from the price when added toward the target, in either direction. */
export function targetProgress(price: number, target: number, start?: number): number {
  const from = start ?? price;
  if (Math.abs(target - from) < 1e-9) return Math.abs(price - target) / Math.max(target, 1e-9) < 0.0005 ? 1 : 0;
  const p = (price - from) / (target - from);
  return Math.max(0, Math.min(1, p));
}

/** Signed distance from price to target as % of price (positive: target is above). */
export function distanceToTarget(price: number, target: number): number {
  return ((target - price) / price) * 100;
}

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];

export function watchSentence(items: { symbol: string; changePct: number; distancePct?: number }[]): string {
  if (items.length === 0) return 'Watch a stock to follow its price and set a target.';
  const parts = [`${items.length} ${items.length === 1 ? 'name' : 'names'}.`];
  const near = items.filter((i) => i.distancePct !== undefined && Math.abs(i.distancePct) <= 3).length;
  if (near > 0) parts.push(`${WORDS[near] ?? near} ${near === 1 ? 'is' : 'are'} within 3% of your target.`);
  const mover = [...items].sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct))[0];
  parts.push(`Biggest move today: ${displayTicker(mover.symbol).ticker} ${formatPercent(mover.changePct, { sign: true })}.`);
  return parts.join(' ');
}
