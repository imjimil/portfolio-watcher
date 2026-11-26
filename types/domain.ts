/** Domain types for the redesigned app (spec §8–9). Legacy page types stay in types/index.ts until Phase 8. */

export type Currency = string;
export type Range = '1d' | '1w' | '1m' | '6m' | 'ytd' | '1y' | 'all';
export type TransactionType = 'buy' | 'sell' | 'dividend';

export interface Transaction {
  id: string;
  portfolioId: string;
  symbol: string;
  type: TransactionType;
  /** Shares (buy/sell) or share count the dividend was paid on (1 when only a total was recorded) */
  quantity: number;
  /** Per-share price in the listing currency (dividend: per-share amount, or the total when quantity is 1) */
  price: number;
  /** YYYY-MM-DD, local calendar date */
  date: string;
  fees?: number;
  notes?: string;
}

export type NewTransaction = Omit<Transaction, 'id'>;

export interface PortfolioMeta {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
}

export interface Profile {
  id: string;
  email: string;
  name: string;
  baseCurrency: Currency | null;
  createdAt: string;
}

export type MarketState = 'open' | 'closed' | 'pre' | 'post';

export interface Quote {
  symbol: string;
  name: string;
  price: number;
  previousClose: number;
  currency: Currency;
  exchange?: string;
  marketState: MarketState;
  /** ISO timestamp of the last trade */
  asOf: string;
  dayHigh?: number;
  dayLow?: number;
  high52?: number;
  low52?: number;
  volume?: number;
  marketCap?: number;
  peRatio?: number;
  dividendYield?: number;
}

export interface PricePoint {
  /** epoch ms */
  t: number;
  v: number;
}

export interface WatchlistItem {
  symbol: string;
  name: string;
  targetPrice?: number;
  notes?: string;
  category?: string;
  addedAt: string;
  priceWhenAdded?: number;
}

export type AlertType = 'price_above' | 'price_below' | 'change_percent';

export interface Alert {
  id: string;
  symbol: string;
  type: AlertType;
  value: number;
  isActive: boolean;
  triggered: boolean;
  createdAt: string;
}

export interface SearchResult {
  symbol: string;
  name: string;
  exchange?: string;
  type?: string;
}

export interface MarketGroupItem {
  symbol: string;
  label: string;
  group: string;
  price: number;
  change: number;
  changePercent: number;
  currency?: Currency;
  sparkline: PricePoint[];
  previousClose?: number;
}

export interface SectorItem {
  name: string;
  etf: string;
  changePercent: number;
  stocks: { symbol: string; name: string; price: number; changePercent: number }[];
}
