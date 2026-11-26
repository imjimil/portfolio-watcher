'use client';

import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { toast } from 'sonner';
import { rate, type FxTable } from '@/lib/calc/fx';
import { computePortfolio } from '@/lib/calc/holdings';
import { buildSeries, withPreviousClose, type SeriesPoint } from '@/lib/calc/series';
import { currencyForSymbol, defaultBaseCurrency } from '@/lib/currency';
import { useData } from '@/lib/data/context';
import { parseLocalDate } from '@/lib/format';
import { useScope } from '@/lib/scope';
import type { Alert, Currency, NewTransaction, PricePoint, Quote, Range, Transaction, WatchlistItem } from '@/types/domain';
import { qk } from './keys';

const MIN = 60_000;

/* ---------- user data ---------- */

export function useProfile() {
  const { data } = useData();
  return useQuery({ queryKey: qk.profile, queryFn: () => data.getProfile(), staleTime: 10 * MIN });
}

/** Base currency, or null while the profile loads. */
export function useBaseCurrency(): Currency | null {
  const { data } = useProfile();
  if (!data) return null;
  return data.baseCurrency ?? defaultBaseCurrency(typeof navigator !== 'undefined' ? navigator.language : 'en-US');
}

export function usePortfolios() {
  const { data } = useData();
  return useQuery({ queryKey: qk.portfolios, queryFn: () => data.listPortfolios(), staleTime: 5 * MIN });
}

export function useDefaultPortfolio() {
  const { data } = useData();
  return useQuery({ queryKey: qk.defaultPortfolio, queryFn: () => data.getDefaultPortfolioId(), staleTime: Infinity });
}

export function useTransactions() {
  const { data } = useData();
  return useQuery({ queryKey: qk.transactions, queryFn: () => data.listTransactions(), staleTime: 5 * MIN });
}

export function useScopedTransactions(): { data: Transaction[] | undefined; isLoading: boolean } {
  const { scope, ready } = useScope();
  const q = useTransactions();
  const data = useMemo(
    () => (q.data && ready ? (scope === 'all' ? q.data : q.data.filter((t) => t.portfolioId === scope)) : undefined),
    [q.data, scope, ready],
  );
  return { data, isLoading: q.isLoading || !ready };
}

export function useWatchlist() {
  const { data } = useData();
  return useQuery({ queryKey: qk.watchlist, queryFn: () => data.listWatchlist(), staleTime: 5 * MIN });
}

export function useAlerts() {
  const { data } = useData();
  return useQuery({ queryKey: qk.alerts, queryFn: () => data.listAlerts(), staleTime: 5 * MIN });
}

/* ---------- market data ---------- */

const anyOpen = (quotes?: Record<string, Quote>) =>
  !!quotes && Object.values(quotes).some((q) => q.marketState === 'open');

export function useQuotes(symbols: string[]) {
  const { market } = useData();
  const sorted = useMemo(() => [...new Set(symbols)].sort(), [symbols]);
  return useQuery({
    queryKey: qk.quotes(sorted),
    queryFn: () => market.quotes(sorted),
    enabled: sorted.length > 0,
    staleTime: (q) => (anyOpen(q.state.data?.quotes) ? 30_000 : 5 * MIN),
    refetchInterval: (q) => (anyOpen(q.state.data?.quotes) && typeof document !== 'undefined' && document.visibilityState === 'visible' ? MIN : false),
    placeholderData: (prev) => prev,
  });
}

export function useHistories(symbols: string[], range: Range, since?: number) {
  const { market } = useData();
  const results = useQueries({
    queries: symbols.map((s) => ({
      queryKey: qk.history(s, range, since),
      queryFn: () => market.history(s, range, since),
      staleTime: range === '1d' || range === '1w' ? MIN : 10 * MIN,
    })),
  });
  const isLoading = results.some((r) => r.isLoading);
  const dataKey = results.map((r) => r.dataUpdatedAt).join(',');
  const symbolKey = symbols.join(',');
  const data = useMemo(() => {
    const out: Record<string, PricePoint[]> = {};
    symbols.forEach((s, i) => {
      const d = results[i]?.data;
      if (d) out[s] = d;
    });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- results identity changes every render; dataKey tracks content
  }, [dataKey, symbolKey]);
  return { data, isLoading, isError: results.some((r) => r.isError) };
}

export function useFx(currencies: Currency[], base: Currency | null, since?: number) {
  const { market } = useData();
  const from = useMemo(() => [...new Set(currencies)].filter((c) => c !== base).sort(), [currencies, base]);
  const sinceYear = since ? new Date(since).getFullYear() : 0;
  const q = useQuery({
    queryKey: qk.fx(base ?? '', from, sinceYear),
    queryFn: () => market.fx(from, base!, since),
    enabled: !!base && from.length > 0,
    staleTime: 15 * MIN,
  });
  const table = useMemo<FxTable | null>(() => {
    if (!base) return null;
    if (from.length === 0) return { base, current: {}, daily: {} };
    return q.data ? { base, ...q.data } : null;
  }, [base, from.length, q.data]);
  return { data: table, isLoading: !!base && from.length > 0 && q.isLoading, isError: q.isError && !q.data, refetch: q.refetch };
}

/* ---------- derived portfolio views ---------- */

export type ViewStatus = 'loading' | 'ready' | 'empty' | 'error';

function firstTradeMs(txs: Transaction[] | undefined) {
  if (!txs || txs.length === 0) return undefined;
  return Math.min(...txs.map((t) => parseLocalDate(t.date).getTime()));
}

/** Everything Home and Holdings need for the current scope: holdings, totals, freshness. */
export function usePortfolioView() {
  const base = useBaseCurrency();
  const portfolios = usePortfolios();
  const { data: txs, isLoading: txLoading } = useScopedTransactions();
  const symbols = useMemo(() => [...new Set((txs ?? []).map((t) => t.symbol))], [txs]);
  const quotes = useQuotes(symbols);
  const currencies = useMemo(
    () => symbols.map((s) => currencyForSymbol(s, quotes.data?.quotes[s]?.currency)),
    [symbols, quotes.data],
  );
  const since = useMemo(() => firstTradeMs(txs), [txs]);
  const fx = useFx(currencies, base, since);

  const computed = useMemo(() => {
    if (!txs || !fx.data || (symbols.length > 0 && !quotes.data)) return null;
    return computePortfolio(txs, quotes.data?.quotes ?? {}, fx.data);
  }, [txs, fx.data, quotes.data, symbols.length]);

  const list = quotes.data ? Object.values(quotes.data.quotes) : [];
  const asOf = list.length ? list.reduce((a, q) => (q.asOf > a ? q.asOf : a), list[0].asOf) : undefined;
  const marketOpen = list.some((q) => q.marketState === 'open');

  let status: ViewStatus = 'loading';
  if (portfolios.isError || (quotes.isError && !quotes.data) || fx.isError) status = 'error';
  else if (!txLoading && txs && txs.length === 0) status = 'empty';
  else if (computed && base) status = 'ready';

  return {
    status,
    base,
    holdings: computed?.holdings ?? [],
    summary: computed?.summary ?? null,
    quotes: quotes.data?.quotes ?? {},
    intraday: quotes.data?.intraday ?? {},
    fx: fx.data,
    asOf,
    marketOpen,
    lastUpdated: quotes.dataUpdatedAt,
    isFetching: quotes.isFetching,
    refetch: () => {
      void quotes.refetch();
      void fx.refetch?.();
    },
    transactions: txs ?? [],
  };
}

const DAY = 86_400_000;

export function rangeStart(range: Range, now: number, firstTrade?: number): number {
  switch (range) {
    case '1d':
    case '1w':
      return 0; // decided by the data (session open / five sessions back)
    case '1m':
      return now - 31 * DAY;
    case '6m':
      return now - 183 * DAY;
    case '1y':
      return now - 366 * DAY;
    case 'ytd':
      return new Date(new Date(now).getFullYear(), 0, 1).getTime();
    case 'all':
      return firstTrade ?? now - 366 * DAY;
  }
}

/** Value-over-time for the ledger line chart. Ends exactly at the live value shown in the hero. */
export function usePortfolioSeries(range: Range) {
  const view = usePortfolioView();
  const txs = view.transactions;
  const symbols = useMemo(() => [...new Set(txs.map((t) => t.symbol))], [txs]);
  const since = useMemo(() => firstTradeMs(txs), [txs]);
  const hist = useHistories(symbols, range, range === 'all' ? since : undefined);

  const points = useMemo<SeriesPoint[]>(() => {
    if (view.status !== 'ready' || !view.fx || hist.isLoading) return [];
    // "Now" is when the quotes were fetched, so the chart ends exactly at the hero value.
    const now = view.lastUpdated;
    const prices: Record<string, PricePoint[]> = {};
    const currencies: Record<string, Currency> = {};
    let earliest = Infinity;
    for (const s of symbols) {
      const q = view.quotes[s];
      currencies[s] = currencyForSymbol(s, q?.currency);
      const pts = [...(hist.data[s] ?? [])];
      if (q && (pts.length === 0 || pts[pts.length - 1].t < now - MIN)) pts.push({ t: now, v: q.price });
      if (pts.length) earliest = Math.min(earliest, pts[0].t);
      prices[s] = pts;
    }
    let from = rangeStart(range, now, since);
    if (range === '1d') {
      // Intraday: start at each holding's previous close. Closed market: history is already the last two closes.
      for (const s of symbols) {
        const q = view.quotes[s];
        if (q) prices[s] = withPreviousClose(hist.data[s] ?? [], q.previousClose).concat(prices[s].slice((hist.data[s] ?? []).length));
      }
      const firsts = symbols.map((s) => prices[s]?.[0]?.t).filter((t): t is number => t !== undefined);
      from = firsts.length ? Math.min(...firsts) : now - 1;
    } else if (range === '1w') {
      from = Number.isFinite(earliest) ? earliest : now - 7 * DAY;
    }
    return buildSeries(txs, prices, currencies, view.fx, from, now + 1);
  }, [view.status, view.fx, view.quotes, view.lastUpdated, hist.isLoading, hist.data, symbols, txs, range, since]);

  return { status: view.status === 'ready' && hist.isLoading ? 'loading' : view.status, points, view };
}

/* ---------- mutations ---------- */

function useInvalidate() {
  const qc = useQueryClient();
  return (...keys: readonly (readonly unknown[])[]) => Promise.all(keys.map((k) => qc.invalidateQueries({ queryKey: k })));
}

const errorToast = (verb: string) => (e: unknown) =>
  toast.error(`Couldn't ${verb}. ${e instanceof Error ? e.message : 'Try again.'}`);

export function useAddTransactions() {
  const { data } = useData();
  const qc = useQueryClient();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (txs: NewTransaction[]) => data.addTransactions(txs),
    onMutate: async (txs) => {
      await qc.cancelQueries({ queryKey: qk.transactions });
      const prev = qc.getQueryData<Transaction[]>(qk.transactions);
      const temp = txs.map((t, i) => ({ ...t, symbol: t.symbol.toUpperCase(), id: `temp-${Date.now()}-${i}` }));
      qc.setQueryData<Transaction[]>(qk.transactions, (old) => [...(old ?? []), ...temp]);
      return { prev };
    },
    onError: (e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(qk.transactions, ctx.prev);
      errorToast('save that transaction')(e);
    },
    onSettled: () => invalidate(qk.transactions),
  });
}

export function useUpdateTransaction() {
  const { data } = useData();
  const qc = useQueryClient();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (t: Transaction) => data.updateTransaction(t),
    onMutate: async (t) => {
      await qc.cancelQueries({ queryKey: qk.transactions });
      const prev = qc.getQueryData<Transaction[]>(qk.transactions);
      qc.setQueryData<Transaction[]>(qk.transactions, (old) => (old ?? []).map((x) => (x.id === t.id ? t : x)));
      return { prev };
    },
    onError: (e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(qk.transactions, ctx.prev);
      errorToast('save your changes')(e);
    },
    onSettled: () => invalidate(qk.transactions),
  });
}

const describeTx = (t: Pick<Transaction, 'type' | 'quantity' | 'symbol'>) =>
  t.type === 'dividend' ? `dividend from ${t.symbol}` : `${t.type} of ${t.quantity} ${t.symbol}`;

/** Optimistic delete with a 5-second Undo that re-adds the removed rows. */
export function useDeleteTransactions() {
  const { data } = useData();
  const qc = useQueryClient();
  const invalidate = useInvalidate();
  const add = useAddTransactions();
  return useMutation({
    mutationFn: (txs: Transaction[]) => data.deleteTransactions(txs.map((t) => t.id)),
    onMutate: async (txs) => {
      await qc.cancelQueries({ queryKey: qk.transactions });
      const prev = qc.getQueryData<Transaction[]>(qk.transactions);
      const ids = new Set(txs.map((t) => t.id));
      qc.setQueryData<Transaction[]>(qk.transactions, (old) => (old ?? []).filter((t) => !ids.has(t.id)));
      return { prev };
    },
    onSuccess: (_r, txs) => {
      const label = txs.length === 1 ? `Deleted ${describeTx(txs[0])}` : `Deleted ${txs.length} transactions`;
      toast(label, {
        action: { label: 'Undo', onClick: () => add.mutate(txs.map((t) => ({ portfolioId: t.portfolioId, symbol: t.symbol, type: t.type, quantity: t.quantity, price: t.price, date: t.date, fees: t.fees, notes: t.notes }))) },
      });
    },
    onError: (e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(qk.transactions, ctx.prev);
      errorToast('delete that')(e);
    },
    onSettled: () => invalidate(qk.transactions),
  });
}

export function useCreatePortfolio() {
  const { data } = useData();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (input: { name: string; description?: string }) => data.createPortfolio(input),
    onError: errorToast('create that portfolio'),
    onSettled: () => invalidate(qk.portfolios),
  });
}

export function useUpdatePortfolio() {
  const { data } = useData();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, ...patch }: { id: string; name?: string; description?: string }) => data.updatePortfolio(id, patch),
    onError: errorToast('rename that portfolio'),
    onSettled: () => invalidate(qk.portfolios),
  });
}

export function useDeletePortfolio() {
  const { data } = useData();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: string) => data.deletePortfolio(id),
    onSuccess: () => toast('Portfolio deleted'),
    onError: errorToast('delete that portfolio'),
    onSettled: () => invalidate(qk.portfolios, qk.transactions, qk.defaultPortfolio),
  });
}

export function useWatchlistMutations() {
  const { data } = useData();
  const qc = useQueryClient();
  const invalidate = useInvalidate();
  const upsert = useMutation({
    mutationFn: (item: WatchlistItem) => data.upsertWatchlist(item),
    onMutate: async (item) => {
      await qc.cancelQueries({ queryKey: qk.watchlist });
      const prev = qc.getQueryData<WatchlistItem[]>(qk.watchlist);
      qc.setQueryData<WatchlistItem[]>(qk.watchlist, (old) => {
        const list = old ?? [];
        return list.some((w) => w.symbol === item.symbol) ? list.map((w) => (w.symbol === item.symbol ? item : w)) : [item, ...list];
      });
      return { prev };
    },
    onError: (e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(qk.watchlist, ctx.prev);
      errorToast('update your watchlist')(e);
    },
    onSettled: () => invalidate(qk.watchlist),
  });
  const remove = useMutation({
    mutationFn: (items: WatchlistItem[]) => data.removeWatchlist(items.map((i) => i.symbol)),
    onMutate: async (items) => {
      await qc.cancelQueries({ queryKey: qk.watchlist });
      const prev = qc.getQueryData<WatchlistItem[]>(qk.watchlist);
      const set = new Set(items.map((i) => i.symbol));
      qc.setQueryData<WatchlistItem[]>(qk.watchlist, (old) => (old ?? []).filter((w) => !set.has(w.symbol)));
      return { prev };
    },
    onSuccess: (_r, items) => {
      toast(items.length === 1 ? `Removed ${items[0].symbol} from your watchlist` : `Removed ${items.length} stocks`, {
        action: { label: 'Undo', onClick: () => items.forEach((i) => upsert.mutate(i)) },
      });
    },
    onError: (e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(qk.watchlist, ctx.prev);
      errorToast('update your watchlist')(e);
    },
    onSettled: () => invalidate(qk.watchlist),
  });
  return { upsert, remove };
}

export function useAlertMutations() {
  const { data } = useData();
  const invalidate = useInvalidate();
  const upsert = useMutation({
    mutationFn: (a: Omit<Alert, 'id' | 'createdAt'> & { id?: string }) => data.upsertAlert(a),
    onError: errorToast('save that alert'),
    onSettled: () => invalidate(qk.alerts),
  });
  const remove = useMutation({
    mutationFn: (id: string) => data.deleteAlert(id),
    onError: errorToast('delete that alert'),
    onSettled: () => invalidate(qk.alerts),
  });
  return { upsert, remove };
}

export function useUpdateProfile() {
  const { data } = useData();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: { name?: string; baseCurrency?: Currency }) => data.updateProfile(p),
    onSuccess: (profile) => qc.setQueryData(qk.profile, profile),
    onError: errorToast('save your settings'),
  });
}

/** Current price of one symbol converted to base currency, for one-off displays. */
export function convert(amount: number, from: Currency, fx: FxTable | null): number | null {
  if (!fx) return null;
  const r = rate(fx, from);
  return r ? amount * r.rate : null;
}
