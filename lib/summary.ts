import type { HoldingView, Summary } from '@/lib/calc/holdings';
import { formatMoney, formatPercent, formatTime } from '@/lib/format';

const SUFFIX = /\b(inc|inc\.|incorporated|corp|corp\.|corporation|co\.|company|ltd|ltd\.|limited|plc|holdings|group|s\.a\.|n\.v\.|cdr|solutions)$/i;

/** "Hammond Power Solutions Inc." → "Hammond Power", "The Home Depot, Inc." → "Home Depot". */
export function shortName(name: string): string {
  const words = name
    .replace(/,/g, '')
    .split(/\s+/)
    .filter((w) => w && !/^the$/i.test(w));
  while (words.length > 1 && SUFFIX.test(words[words.length - 1])) words.pop();
  return words.slice(0, 2).join(' ') || name;
}

export interface SentenceInput {
  summary: Summary | null;
  holdings: HoldingView[];
  marketOpen: boolean;
  lastClose?: { weekday: string };
  empty: boolean;
  stale?: { asOf: string };
}

/** The one plain-language line at the top of Home (spec §5.6). Deterministic rules, first match wins. */
export function summarySentence({ summary, holdings, marketOpen, lastClose, empty, stale }: SentenceInput): string {
  if (empty || !summary) return "Add your first holding to see how it's doing.";
  if (stale) return `Prices are from ${formatTime(stale.asOf)}. We'll refresh when the market opens.`;

  const { dayChange, dayChangePct, base } = summary;
  const quiet = Math.abs(dayChangePct) < 0.1;
  const dir = dayChange >= 0 ? 'up' : 'down';
  if (!marketOpen) {
    const day = lastClose?.weekday ?? 'The last session';
    return quiet
      ? `Markets are closed. ${day} was a quiet day for your portfolio.`
      : `Markets are closed. You finished ${lastClose?.weekday ?? 'the last session'} ${dir} ${formatPercent(Math.abs(dayChangePct))}.`;
  }
  if (quiet) return 'A quiet day. Your portfolio moved less than 0.1%.';

  const money = formatMoney(Math.abs(dayChange), base);
  const Dir = dir === 'up' ? 'Up' : 'Down';
  const total = holdings.reduce((s, h) => s + Math.abs(h.dayChange), 0);
  const leader = [...holdings].sort((a, b) => Math.abs(b.dayChange) - Math.abs(a.dayChange))[0];
  if (leader && total > 0 && Math.abs(leader.dayChange) / total >= 0.5 && Math.sign(leader.dayChange) === Math.sign(dayChange)) {
    return `${Dir} ${money} today. ${shortName(leader.name)} did most of the work.`;
  }
  const movers = holdings.filter((h) => h.priced && h.dayChange !== 0).length;
  return `${Dir} ${money} today across ${movers} ${movers === 1 ? 'holding' : 'holdings'}.`;
}
