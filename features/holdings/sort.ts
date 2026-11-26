import type { HoldingView } from '@/lib/calc/holdings';

export type HoldingSort = 'value' | 'today' | 'return' | 'name';

const key: Record<HoldingSort, (h: HoldingView) => number | string> = {
  value: (h) => h.value,
  today: (h) => Math.abs(h.dayChangePct),
  return: (h) => h.totalReturnPct,
  name: (h) => h.symbol,
};

/** Default direction: biggest first for numbers, A→Z for names. Unpriced holdings always sink to the bottom. */
export function sortHoldings(list: HoldingView[], by: HoldingSort, dir?: 'asc' | 'desc'): HoldingView[] {
  const d = dir ?? (by === 'name' ? 'asc' : 'desc');
  const sign = d === 'asc' ? 1 : -1;
  return [...list].sort((a, b) => {
    if (a.priced !== b.priced) return a.priced ? -1 : 1;
    const ka = key[by](a);
    const kb = key[by](b);
    const cmp = typeof ka === 'string' ? ka.localeCompare(kb as string) : (ka as number) - (kb as number);
    return cmp * sign || a.symbol.localeCompare(b.symbol);
  });
}

const cell = (v: string | number) => {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function holdingsCsv(holdings: HoldingView[], base: string): string {
  const head = ['Symbol', 'Name', 'Shares', 'Price', 'Currency', `Value (${base})`, `Cost basis (${base})`, `Total return (${base})`, 'Total return %', 'Weight %'];
  const rows = holdings.map((h) =>
    [h.symbol, h.name, h.quantity, h.price ?? '', h.currency, h.value.toFixed(2), h.costBasis.toFixed(2), h.totalReturn.toFixed(2), h.totalReturnPct.toFixed(2), h.weight.toFixed(2)]
      .map(cell)
      .join(','),
  );
  return [head.join(','), ...rows].join('\n') + '\n';
}

export function downloadText(text: string, filename: string, type = 'text/csv') {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
