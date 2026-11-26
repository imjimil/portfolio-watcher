import { FUTURES, INDICES } from '@/lib/market/universe';
import type { Currency, PricePoint, Range, SearchResult } from '@/types/domain';
import { futureSymbols, indexSymbols, sectorSymbols, toGroupItems, toSectors } from './market-groups';
import type { FxResult, MarketSource, QuotesResult } from './source';
import { demoFxDaily, demoHistory, demoQuote, SPECS } from './synthetic';

/** Value of one unit of `c` in USD, as a daily series. */
function toUsd(c: Currency): PricePoint[] | null {
  if (c === 'USD') return null;
  if (c === 'CAD') return demoFxDaily('CAD=X').map((p) => ({ t: p.t, v: 1 / p.v }));
  if (c === 'EUR') return demoFxDaily('EURUSD=X');
  return null;
}

function cross(from: Currency, to: Currency): PricePoint[] {
  const a = toUsd(from);
  const b = toUsd(to);
  const ref = a ?? b;
  if (!ref) return [];
  return ref.map((p, i) => ({ t: p.t, v: (a ? a[i].v : 1) / (b ? b[i].v : 1) }));
}

const quotes = async (symbols: string[]): Promise<QuotesResult> => {
  const out: QuotesResult = { quotes: {}, intraday: {}, errors: [] };
  for (const s of new Set(symbols)) {
    const r = demoQuote(s);
    out.quotes[s] = r.quote;
    out.intraday[s] = r.intraday;
  }
  return out;
};

export const demoMarket: MarketSource = {
  quotes,
  async history(symbol: string, range: Range, since?: number) {
    return demoHistory(symbol, range, since);
  },
  async fx(from: Currency[], to: Currency): Promise<FxResult> {
    const out: FxResult = { current: {}, daily: {} };
    for (const c of new Set(from)) {
      if (c === to) continue;
      const series = cross(c, to);
      if (!series.length) continue;
      out.daily[c] = series;
      out.current[c] = series[series.length - 1].v;
    }
    return out;
  },
  async search(q: string): Promise<SearchResult[]> {
    const needle = q.trim().toLowerCase();
    if (!needle) return [];
    return Object.entries(SPECS)
      .filter(([s, spec]) => !s.startsWith('^') && !s.includes('=') && (s.toLowerCase().includes(needle) || spec.name.toLowerCase().includes(needle)))
      .slice(0, 12)
      .map(([symbol, spec]) => ({ symbol, name: spec.name, exchange: /\.(TO|NE|V)$/.test(symbol) ? 'Toronto' : 'NASDAQ', type: 'EQUITY' }));
  },
  async indices() {
    return toGroupItems(INDICES, await quotes(indexSymbols));
  },
  async futures() {
    return toGroupItems(FUTURES, await quotes(futureSymbols));
  },
  async sectors() {
    return toSectors(await quotes(sectorSymbols));
  },
};
