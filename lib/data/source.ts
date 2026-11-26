import type {
  Alert,
  Currency,
  MarketGroupItem,
  NewTransaction,
  PortfolioMeta,
  PricePoint,
  Profile,
  Quote,
  Range,
  SearchResult,
  SectorItem,
  Transaction,
  WatchlistItem,
} from '@/types/domain';

/** Everything the app reads or writes about the user. Two implementations: Supabase and the demo fixture. */
export interface DataSource {
  kind: 'supabase' | 'demo';
  getProfile(): Promise<Profile>;
  updateProfile(p: Partial<Pick<Profile, 'name' | 'baseCurrency'>>): Promise<Profile>;

  listPortfolios(): Promise<PortfolioMeta[]>;
  createPortfolio(input: { name: string; description?: string }): Promise<PortfolioMeta>;
  updatePortfolio(id: string, patch: { name?: string; description?: string }): Promise<void>;
  deletePortfolio(id: string): Promise<void>;
  getDefaultPortfolioId(): Promise<string | null>;
  setDefaultPortfolioId(id: string | null): Promise<void>;

  listTransactions(): Promise<Transaction[]>;
  addTransactions(txs: NewTransaction[]): Promise<Transaction[]>;
  updateTransaction(tx: Transaction): Promise<void>;
  deleteTransactions(ids: string[]): Promise<void>;

  listWatchlist(): Promise<WatchlistItem[]>;
  upsertWatchlist(item: WatchlistItem): Promise<void>;
  removeWatchlist(symbols: string[]): Promise<void>;

  listAlerts(): Promise<Alert[]>;
  upsertAlert(a: Omit<Alert, 'id' | 'createdAt'> & { id?: string }): Promise<Alert>;
  deleteAlert(id: string): Promise<void>;
}

export interface QuotesResult {
  quotes: Record<string, Quote>;
  intraday: Record<string, PricePoint[]>;
  errors: string[];
}

export interface FxResult {
  current: Record<Currency, number>;
  daily: Record<Currency, PricePoint[]>;
}

/** Prices and market data. Two implementations: the app's API routes and deterministic synthetic data. */
export interface MarketSource {
  quotes(symbols: string[]): Promise<QuotesResult>;
  history(symbol: string, range: Range, since?: number): Promise<PricePoint[]>;
  fx(from: Currency[], to: Currency, since?: number): Promise<FxResult>;
  search(q: string): Promise<SearchResult[]>;
  indices(): Promise<MarketGroupItem[]>;
  futures(): Promise<MarketGroupItem[]>;
  sectors(): Promise<SectorItem[]>;
}
