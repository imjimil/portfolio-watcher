import { FUTURES, INDICES } from '@/lib/market/universe';
import type { Currency, PricePoint, Range, SearchResult } from '@/types/domain';
import { futureSymbols, indexSymbols, sectorSymbols, toGroupItems, toSectors } from './market-groups';
import type { FxResult, MarketSource, QuotesResult } from './source';

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return res.json() as Promise<T>;
}

async function quotes(symbols: string[]): Promise<QuotesResult> {
  const unique = [...new Set(symbols)];
  const out: QuotesResult = { quotes: {}, intraday: {}, errors: [] };
  for (let i = 0; i < unique.length; i += 50) {
    const chunk = unique.slice(i, i + 50);
    const r = await getJson<QuotesResult>(`/api/quotes?symbols=${encodeURIComponent(chunk.join(','))}`);
    Object.assign(out.quotes, r.quotes);
    Object.assign(out.intraday, r.intraday);
    out.errors.push(...r.errors);
  }
  return out;
}

export const apiMarket: MarketSource = {
  quotes,
  async history(symbol: string, range: Range, since?: number): Promise<PricePoint[]> {
    const q = new URLSearchParams({ symbol, range });
    if (since) q.set('since', String(since));
    const r = await getJson<{ points: PricePoint[] }>(`/api/history?${q}`);
    return r.points;
  },
  async fx(from: Currency[], to: Currency, since?: number): Promise<FxResult> {
    const list = from.filter((c) => c !== to);
    if (list.length === 0) return { current: {}, daily: {} };
    const q = new URLSearchParams({ from: list.join(','), to });
    if (since) q.set('since', String(since));
    return getJson<FxResult>(`/api/fx?${q}`);
  },
  async search(q: string): Promise<SearchResult[]> {
    if (!q.trim()) return [];
    const r = await getJson<{ quotes?: { symbol: string; shortname?: string; longname?: string; exchDisp?: string; quoteType?: string }[] }>(
      `/api/search?q=${encodeURIComponent(q)}`,
    );
    return (r.quotes ?? [])
      .filter((x) => x.symbol && ['EQUITY', 'ETF', 'MUTUALFUND', 'INDEX'].includes(x.quoteType ?? ''))
      .map((x) => ({ symbol: x.symbol, name: x.longname ?? x.shortname ?? x.symbol, exchange: x.exchDisp, type: x.quoteType }));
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
