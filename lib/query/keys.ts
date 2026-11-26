import type { Range } from '@/types/domain';

export const qk = {
  profile: ['profile'] as const,
  portfolios: ['portfolios'] as const,
  defaultPortfolio: ['default-portfolio'] as const,
  transactions: ['transactions'] as const,
  watchlist: ['watchlist'] as const,
  alerts: ['alerts'] as const,
  quotes: (symbols: string[]) => ['quotes', symbols.join(',')] as const,
  history: (symbol: string, range: Range, since?: number) => ['history', symbol, range, since ?? 0] as const,
  fx: (base: string, from: string[], since?: number) => ['fx', base, from.join(','), since ?? 0] as const,
  search: (q: string) => ['search', q] as const,
  market: (kind: 'indices' | 'futures' | 'sectors') => ['market', kind] as const,
};
