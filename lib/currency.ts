export type Exchange = 'TSX' | 'TSXV' | 'NEO' | 'CSE';

const CA_SUFFIX: Record<string, Exchange> = { TO: 'TSX', V: 'TSXV', NE: 'NEO', CN: 'CSE' };

/** Turn a Yahoo symbol into the ticker people recognise plus its Canadian exchange, if any. */
export function displayTicker(symbol: string): { ticker: string; exchange?: Exchange } {
  const m = /^([^.^]+)\.([A-Z]+)$/.exec(symbol);
  if (m && CA_SUFFIX[m[2]]) {
    return { ticker: m[1].replace(/-/g, '.'), exchange: CA_SUFFIX[m[2]] };
  }
  return { ticker: symbol };
}

/** Listing currency. Yahoo's own `meta.currency` wins when known; pence (GBp) normalises to GBP. */
export function currencyForSymbol(symbol: string, hinted?: string | null): string {
  if (hinted) return hinted === 'GBp' || hinted === 'GBX' ? 'GBP' : hinted.toUpperCase();
  const m = /\.([A-Z]+)$/.exec(symbol);
  if (m && CA_SUFFIX[m[1]]) return 'CAD';
  return 'USD';
}

export function defaultBaseCurrency(locale: string): 'CAD' | 'USD' {
  return /-CA$/i.test(locale) ? 'CAD' : 'USD';
}

export const BASE_CURRENCIES = ['CAD', 'USD'] as const;
