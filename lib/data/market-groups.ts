import { FUTURES, INDICES, SECTORS } from '@/lib/market/universe';
import type { MarketGroupItem, SectorItem } from '@/types/domain';
import type { QuotesResult } from './source';

/** Shared by the API and demo market sources: turn quote batches into Market screen rows. */
export function toGroupItems(list: { symbol: string; label: string; group: string }[], r: QuotesResult): MarketGroupItem[] {
  return list.flatMap((item) => {
    const q = r.quotes[item.symbol];
    if (!q) return [];
    const change = q.price - q.previousClose;
    return [
      {
        symbol: item.symbol,
        label: item.label,
        group: item.group,
        price: q.price,
        change,
        changePercent: q.previousClose ? (change / q.previousClose) * 100 : 0,
        currency: q.currency,
        previousClose: q.previousClose,
        sparkline: r.intraday[item.symbol] ?? [],
      },
    ];
  });
}

export function toSectors(r: QuotesResult): SectorItem[] {
  return SECTORS.map((s) => {
    const stocks = s.tickers.flatMap((t) => {
      const q = r.quotes[t];
      if (!q) return [];
      return [{ symbol: t, name: q.name, price: q.price, changePercent: q.previousClose ? ((q.price - q.previousClose) / q.previousClose) * 100 : 0 }];
    });
    const avg = stocks.length ? stocks.reduce((a, b) => a + b.changePercent, 0) / stocks.length : 0;
    return { name: s.name, etf: '', changePercent: avg, stocks: stocks.sort((a, b) => b.changePercent - a.changePercent) };
  });
}

export const indexSymbols = INDICES.map((i) => i.symbol);
export const futureSymbols = FUTURES.map((f) => f.symbol);
export const sectorSymbols = SECTORS.flatMap((s) => s.tickers);
