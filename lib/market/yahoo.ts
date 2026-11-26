import { currencyForSymbol } from '@/lib/currency';
import type { MarketState, PricePoint, Quote, Range } from '@/types/domain';

const BASE = 'https://query1.finance.yahoo.com';

type Json = Record<string, unknown>;
interface Session {
  start: number;
  end: number;
}
type TradingPeriod = { pre?: Session; regular?: Session; post?: Session } | undefined;

export function marketStateAt(period: TradingPeriod, nowSec: number): MarketState {
  if (!period) return 'closed';
  const within = (s?: Session) => !!s && nowSec >= s.start && nowSec < s.end;
  if (within(period.regular)) return 'open';
  if (within(period.pre)) return 'pre';
  if (within(period.post)) return 'post';
  return 'closed';
}

const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);

/** Parse a v8 chart response into a quote and its close series. Null when the response has no usable price. */
export function parseChart(json: unknown, nowSec = Date.now() / 1000): { quote: Quote; points: PricePoint[] } | null {
  const result = (json as { chart?: { result?: Json[] } })?.chart?.result?.[0];
  if (!result) return null;
  const meta = (result.meta ?? {}) as Json;
  const rawPrice = num(meta.regularMarketPrice);
  if (rawPrice === undefined) return null;

  const rawCurrency = typeof meta.currency === 'string' ? meta.currency : undefined;
  const scale = rawCurrency === 'GBp' || rawCurrency === 'GBX' ? 0.01 : 1;
  const symbol = String(meta.symbol ?? '');
  const currency = currencyForSymbol(symbol, rawCurrency);
  const s = (v: number | undefined) => (v === undefined ? undefined : v * scale);

  const price = rawPrice * scale;
  const prevRaw = num(meta.chartPreviousClose) ?? num(meta.previousClose);
  const changePct = num(meta.regularMarketChangePercent);
  const previousClose = prevRaw !== undefined ? prevRaw * scale : changePct !== undefined ? price / (1 + changePct / 100) : price;

  const ts = (result.timestamp as number[] | undefined) ?? [];
  const closes = ((result.indicators as { quote?: { close?: (number | null)[] }[] })?.quote?.[0]?.close ?? []) as (number | null)[];
  const points: PricePoint[] = [];
  for (let i = 0; i < ts.length; i++) {
    const c = closes[i];
    if (typeof c === 'number' && Number.isFinite(c)) points.push({ t: ts[i] * 1000, v: c * scale });
  }

  const quote: Quote = {
    symbol,
    name: String(meta.longName ?? meta.shortName ?? symbol),
    price,
    previousClose,
    currency,
    exchange: typeof meta.fullExchangeName === 'string' ? meta.fullExchangeName : undefined,
    marketState: marketStateAt(meta.currentTradingPeriod as TradingPeriod, nowSec),
    asOf: new Date((num(meta.regularMarketTime) ?? nowSec) * 1000).toISOString(),
    dayHigh: s(num(meta.regularMarketDayHigh)),
    dayLow: s(num(meta.regularMarketDayLow)),
    high52: s(num(meta.fiftyTwoWeekHigh)),
    low52: s(num(meta.fiftyTwoWeekLow)),
    volume: num(meta.regularMarketVolume),
    marketCap: num(meta.marketCap),
    peRatio: num(meta.trailingPE),
    dividendYield: num(meta.dividendYield),
  };
  return { quote, points };
}

const FIVE_YEARS = 5 * 365 * 86_400_000;

export function rangeToYahoo(range: Range, firstTradeMs?: number): { range: string; interval: string } {
  switch (range) {
    case '1d':
      return { range: '1d', interval: '5m' };
    case '1w':
      return { range: '5d', interval: '30m' };
    case '1m':
      return { range: '1mo', interval: '1d' };
    case '6m':
      return { range: '6mo', interval: '1d' };
    case 'ytd':
      return { range: 'ytd', interval: '1d' };
    case '1y':
      return { range: '1y', interval: '1d' };
    case 'all':
      return firstTradeMs !== undefined && Date.now() - firstTradeMs < FIVE_YEARS
        ? { range: '5y', interval: '1d' }
        : { range: 'max', interval: '1wk' };
  }
}

export type FetchJson = (url: string) => Promise<unknown>;

export const fetchYahoo: FetchJson = async (url) => {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, next: { revalidate: 30 } });
  if (!res.ok) throw new Error(`Yahoo ${res.status}`);
  return res.json();
};

export function chartUrl(symbol: string, range: string, interval: string) {
  return `${BASE}/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=${interval}&includePrePost=false`;
}

/** History for a range. 1D with no intraday points (weekend, holiday) falls back to the last two daily closes. */
export async function loadHistory(
  symbol: string,
  range: Range,
  fetchJson: FetchJson = fetchYahoo,
  firstTradeMs?: number,
): Promise<{ points: PricePoint[]; quote: Quote | null }> {
  const y = rangeToYahoo(range, firstTradeMs);
  const parsed = parseChart(await fetchJson(chartUrl(symbol, y.range, y.interval)));
  if (range === '1d' && (!parsed || parsed.points.length === 0)) {
    const daily = parseChart(await fetchJson(chartUrl(symbol, '5d', '1d')));
    return { points: daily?.points.slice(-2) ?? [], quote: daily?.quote ?? parsed?.quote ?? null };
  }
  return { points: parsed?.points ?? [], quote: parsed?.quote ?? null };
}

/** Run async work with a concurrency limit, preserving order. */
export async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx]);
    }
  });
  await Promise.all(workers);
  return out;
}
