'use client';

import { ArrowLeft, Bell, DotsThree, Eye, EyeSlash, NotePencil, Target, Trash } from '@phosphor-icons/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { RangeBar } from '@/components/charts/range-bar';
import { LogoWithTransition } from '@/components/finance/holding-row';
import { LedgerLine, useRememberedRange } from '@/components/finance/ledger-line';
import { Delta, SplitMoney } from '@/components/finance/money';
import { TransactionRow } from '@/components/finance/transaction-row';
import { tickerSubtitle } from '@/components/finance/ticker';
import { PageTransition } from '@/components/shell/page-transition';
import { useShell } from '@/components/shell/shell-context';
import { Button, IconButton } from '@/components/ui/button';
import { Tag } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { ListGroup, SectionHeader } from '@/components/ui/list';
import { Menu } from '@/components/ui/menu';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toast';
import { describeAlert } from '@/lib/alerts';
import { computePortfolio } from '@/lib/calc/holdings';
import { withPreviousClose } from '@/lib/calc/series';
import { currencyForSymbol, displayTicker } from '@/lib/currency';
import { formatCompact, formatDateShort, formatMoney, formatNumber, formatPercent, formatQuantity } from '@/lib/format';
import { useAlertMutations, useAlerts, useHistories, usePortfolioView, useQuotes, useWatchlist, useWatchlistMutations } from '@/lib/query/hooks';
import { useScope } from '@/lib/scope';
import type { PricePoint } from '@/types/domain';
import { AlertSheet, NoteSheet, TargetSheet } from '@/features/watchlist/sheets';

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="type-label text-ink-3">{label}</dt>
      <dd className="type-ui num mt-1 truncate text-ink">{children}</dd>
    </div>
  );
}

export function StockScreen({ symbol }: { symbol: string }) {
  const router = useRouter();
  const { scope } = useScope();
  const { openTransaction } = useShell();
  const [range, setRange] = useRememberedRange('pw-stock-range', '1m');
  const [sheet, setSheet] = useState<'target' | 'alert' | 'note' | null>(null);

  const quotes = useQuotes([symbol]);
  const q = quotes.data?.quotes[symbol];
  const intraday = quotes.data?.intraday[symbol];
  const hist = useHistories([symbol], range);
  const view = usePortfolioView();
  const watch = useWatchlist();
  const alerts = useAlerts();
  const watchMut = useWatchlistMutations();
  const alertMut = useAlertMutations();

  const { ticker, exchange } = displayTicker(symbol);
  const currency = q?.currency ?? currencyForSymbol(symbol);
  const watchItem = watch.data?.find((w) => w.symbol === symbol);
  const symbolAlerts = (alerts.data ?? []).filter((a) => a.symbol === symbol);
  const txs = useMemo(() => view.transactions.filter((t) => t.symbol === symbol), [view.transactions, symbol]);
  const holding = view.holdings.find((h) => h.symbol === symbol);
  const position = useMemo(() => {
    if (!view.fx || txs.length === 0) return null;
    const quoteMap = q ? { [symbol]: q } : {};
    return computePortfolio(txs, quoteMap, view.fx).summary;
  }, [view.fx, txs, q, symbol]);
  const name = q?.name ?? holding?.name ?? watchItem?.name ?? symbol;
  const stock = { symbol, name, price: q?.price, currency };

  const points = useMemo<PricePoint[]>(() => {
    if (!q) return [];
    if (range === '1d') {
      // Prefer the quote's intraday ticks; when the market is closed fall back to the last two daily closes.
      const pts = intraday && intraday.length > 1 ? intraday : hist.data[symbol] ?? [];
      return withPreviousClose(pts, q.previousClose);
    }
    const pts = [...(hist.data[symbol] ?? [])];
    if (pts.length && pts[pts.length - 1].t < quotes.dataUpdatedAt - 60_000) pts.push({ t: quotes.dataUpdatedAt, v: q.price });
    return pts;
  }, [q, range, intraday, hist.data, symbol, quotes.dataUpdatedAt]);

  const change = (i: number) => {
    const start = points[0]?.v ?? 0;
    const amount = (points[i]?.v ?? 0) - start;
    return { amount, pct: start ? (amount / start) * 100 : 0 };
  };
  const delta = points.length >= 2 ? change(points.length - 1) : null;
  const day = q ? { amount: q.price - q.previousClose, pct: q.previousClose ? ((q.price - q.previousClose) / q.previousClose) * 100 : 0 } : null;
  const sentence =
    q && day
      ? Math.abs(day.pct) < 0.05
        ? `Flat today at ${formatMoney(q.price, currency)} a share.`
        : `${day.amount >= 0 ? 'Up' : 'Down'} ${formatPercent(Math.abs(day.pct))} today, ${formatMoney(Math.abs(day.amount), currency)} a share.`
      : '';

  const toggleWatch = () => {
    if (watchItem) watchMut.remove.mutate([watchItem]);
    else {
      watchMut.upsert.mutate({ symbol, name, addedAt: new Date().toISOString(), priceWhenAdded: q?.price });
      toast(`Watching ${ticker}`);
    }
  };

  const back = scope !== 'all' ? `/holdings?p=${scope}` : '/holdings';
  const notFound = quotes.isSuccess && !q;

  return (
    <PageTransition>
      <div className="pb-24 pt-2 md:pb-0 md:pt-6">
        <div className="mb-5 flex items-center justify-between">
          <Link
            href={back}
            transitionTypes={['nav-back']}
            onClick={(e) => {
              if (window.history.length > 1) {
                e.preventDefault();
                router.back();
              }
            }}
            className="pressable -ml-2 inline-flex h-10 items-center rounded-full px-2 type-ui text-ink-2"
          >
            <ArrowLeft size={18} className="mr-1.5" aria-hidden />
            Back
          </Link>
          <div className="flex items-center gap-1">
            <IconButton label={watchItem ? `Stop watching ${ticker}` : `Watch ${ticker}`} onClick={toggleWatch} aria-pressed={!!watchItem}>
              {watchItem ? <Eye size={22} weight="fill" className="text-accent" /> : <Eye size={22} />}
            </IconButton>
            <Menu
              trigger={
                <IconButton label="More actions">
                  <DotsThree size={22} weight="bold" />
                </IconButton>
              }
              items={[
                { label: watchItem?.targetPrice ? 'Change target' : 'Set a target', icon: <Target />, onSelect: () => setSheet('target') },
                { label: 'Add an alert', icon: <Bell />, onSelect: () => setSheet('alert') },
                { label: watchItem?.notes ? 'Edit note' : 'Add a note', icon: <NotePencil />, onSelect: () => setSheet('note') },
                ...(watchItem ? [{ label: 'Stop watching', icon: <EyeSlash />, onSelect: toggleWatch }] : []),
              ]}
            />
          </div>
        </div>

        <div className="mb-5 flex items-center gap-3">
          <LogoWithTransition symbol={symbol} size={44} />
          <div className="min-w-0">
            <h1 className="type-title leading-none">{ticker}</h1>
            <p className="type-meta mt-1 truncate text-ink-3">{tickerSubtitle(symbol, name) || exchange}</p>
          </div>
          <div className="ml-auto hidden gap-2 md:flex">
            <Button variant="primary" onClick={() => openTransaction({ symbol, type: 'buy' })}>Buy</Button>
            {holding && <Button onClick={() => openTransaction({ symbol, type: 'sell' })}>Sell</Button>}
          </div>
        </div>

        {notFound ? (
          <EmptyState title={`We couldn't find a price for ${ticker}`} body="The symbol may be delisted or not covered by our price source. Your transactions are safe and still counted at cost." />
        ) : (
          <div className="grid gap-x-10 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0">
              <LedgerLine
                ariaSubject={`${ticker} price`}
                sentence={sentence}
                amount={q?.price ?? null}
                currency={q ? currency : null}
                delta={range === '1d' ? day : delta}
                range={range}
                onRangeChange={setRange}
                points={points}
                chartLoading={!q || hist.isLoading}
                baseline={points[0]?.v}
                deltaAt={change}
                chartHeight={220}
              />

              {position && (holding || position.realized !== 0 || position.dividends !== 0) && (
                <>
                  <SectionHeader title="Your position" />
                  <dl className="grid grid-cols-2 gap-x-6 gap-y-5 rounded-group bg-surface p-5 sm:grid-cols-3">
                    {holding && (
                      <>
                        <Fact label="Shares">{formatQuantity(holding.quantity)}</Fact>
                        <Fact label={`Average cost (${currency})`}>{formatMoney(holding.avgCost, currency)}</Fact>
                        <Fact label={`Value (${view.base})`}>
                          <SplitMoney amount={holding.value} currency={view.base ?? currency} />
                        </Fact>
                        <Fact label="Unrealized">
                          <Delta amount={holding.unrealized} currency={view.base ?? currency} />
                        </Fact>
                      </>
                    )}
                    <Fact label="Realized">
                      <Delta amount={position.realized} currency={view.base ?? currency} />
                    </Fact>
                    <Fact label="Dividends">{formatMoney(position.dividends, view.base ?? currency)}</Fact>
                    <Fact label="Total return">
                      <Delta amount={position.totalReturn} pct={position.totalReturnPct} currency={view.base ?? currency} />
                    </Fact>
                    {holding?.firstBought && <Fact label="First bought">{formatDateShort(holding.firstBought)}</Fact>}
                    {holding && <Fact label="Weight">{formatPercent(holding.weight)}</Fact>}
                  </dl>
                </>
              )}

              {txs.length > 0 && (
                <>
                  <SectionHeader title={`Transactions (${txs.length})`} />
                  <ListGroup label={`${ticker} transactions`}>
                    {[...txs]
                      .sort((a, b) => b.date.localeCompare(a.date))
                      .map((t) => (
                        <TransactionRow key={t.id} t={t} onClick={() => openTransaction({ editing: t })} />
                      ))}
                  </ListGroup>
                </>
              )}
            </div>

            <aside className="min-w-0">
              <SectionHeader title="Key facts" className="lg:mt-0" />
              <div className="rounded-group bg-surface p-5">
                {q ? (
                  <dl className="grid grid-cols-2 gap-x-6 gap-y-5">
                    {q.low52 !== undefined && q.high52 !== undefined && (
                      <div className="col-span-2">
                        <dt className="type-label text-ink-3">52-week range</dt>
                        <dd className="mt-2">
                          <RangeBar low={q.low52} high={q.high52} value={q.price} lowLabel={formatNumber(q.low52)} highLabel={formatNumber(q.high52)} />
                        </dd>
                      </div>
                    )}
                    {q.dayLow !== undefined && q.dayHigh !== undefined && (
                      <Fact label="Day range">
                        {formatNumber(q.dayLow)}–{formatNumber(q.dayHigh)}
                      </Fact>
                    )}
                    <Fact label="Previous close">{formatMoney(q.previousClose, currency)}</Fact>
                    {q.volume !== undefined && <Fact label="Volume">{formatCompact(q.volume)}</Fact>}
                    {q.marketCap !== undefined && <Fact label="Market cap">{formatCompact(q.marketCap)}</Fact>}
                    {q.peRatio !== undefined && <Fact label="P/E">{formatNumber(q.peRatio)}</Fact>}
                    {q.dividendYield !== undefined && <Fact label="Dividend yield">{formatPercent(q.dividendYield)}</Fact>}
                    {q.exchange && <Fact label="Exchange">{q.exchange}</Fact>}
                    <Fact label="Currency">{currency}</Fact>
                  </dl>
                ) : (
                  <div className="space-y-3">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                )}
              </div>

              {(watchItem || symbolAlerts.length > 0) && (
                <>
                  <SectionHeader title="On your watchlist" />
                  <div className="space-y-5 rounded-group bg-surface p-5">
                    {watchItem?.targetPrice !== undefined && q ? (
                      <div>
                        <div className="flex items-baseline justify-between">
                          <span className="type-label text-ink-3">Target</span>
                          <span className="type-ui num text-ink">{formatMoney(watchItem.targetPrice, currency)}</span>
                        </div>
                        <RangeBar
                          className="mt-2"
                          low={Math.min(watchItem.priceWhenAdded ?? q.price, q.price, watchItem.targetPrice)}
                          high={Math.max(watchItem.priceWhenAdded ?? q.price, q.price, watchItem.targetPrice)}
                          value={q.price}
                          marks={[{ value: watchItem.targetPrice, label: 'Target' }]}
                        />
                        <p className="type-meta mt-1 text-ink-3">
                          {Math.abs(watchItem.targetPrice - q.price) / q.price < 0.0005
                            ? 'At your target.'
                            : `${formatPercent(Math.abs(((watchItem.targetPrice - q.price) / q.price) * 100))} to go.`}
                        </p>
                      </div>
                    ) : watchItem ? (
                      <Button variant="link" onClick={() => setSheet('target')}>
                        Set a target price
                      </Button>
                    ) : null}
                    {symbolAlerts.length > 0 && (
                      <ul className="space-y-2">
                        {symbolAlerts.map((a) => (
                          <li key={a.id} className="flex items-center gap-2">
                            <Bell size={16} className="text-ink-3" aria-hidden />
                            <span className="type-ui flex-1 text-ink">{describeAlert(a, (n) => formatMoney(n, currency))}</span>
                            {a.triggered && <Tag tone="warning">Met</Tag>}
                            <IconButton label="Delete alert" size="sm" onClick={() => alertMut.remove.mutate(a.id)}>
                              <Trash size={16} />
                            </IconButton>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </>
              )}

              {(watchItem?.notes || txs.some((t) => t.notes)) && (
                <>
                  <SectionHeader title="Notes" action={watchItem ? <Button variant="link" onClick={() => setSheet('note')}>Edit</Button> : undefined} />
                  <div className="space-y-3 rounded-group bg-surface p-5">
                    {watchItem?.notes && <p className="type-body whitespace-pre-line text-ink">{watchItem.notes}</p>}
                    {txs
                      .filter((t) => t.notes)
                      .map((t) => (
                        <p key={t.id} className="type-meta text-ink-2">
                          <span className="text-ink-3">{formatDateShort(t.date)}: </span>
                          {t.notes}
                        </p>
                      ))}
                  </div>
                </>
              )}
            </aside>
          </div>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-[calc(61px+env(safe-area-inset-bottom))] z-30 flex gap-2 border-t border-line bg-canvas/92 px-5 py-3 backdrop-blur-xl md:hidden">
        <Button variant="primary" size="lg" className="flex-1" onClick={() => openTransaction({ symbol, type: 'buy' })}>
          Buy
        </Button>
        {holding && (
          <Button size="lg" className="flex-1" onClick={() => openTransaction({ symbol, type: 'sell' })}>
            Sell
          </Button>
        )}
      </div>

      <TargetSheet stock={stock} open={sheet === 'target'} onOpenChange={(o) => setSheet(o ? 'target' : null)} />
      <AlertSheet stock={stock} open={sheet === 'alert'} onOpenChange={(o) => setSheet(o ? 'alert' : null)} />
      <NoteSheet stock={stock} open={sheet === 'note'} onOpenChange={(o) => setSheet(o ? 'note' : null)} />
    </PageTransition>
  );
}
