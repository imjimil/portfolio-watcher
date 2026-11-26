'use client';

import { CaretDown, CaretUp, DownloadSimple, Plus } from '@phosphor-icons/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { AllocationBar } from '@/components/charts/allocation-bar';
import { IndexedLines } from '@/components/charts/indexed-lines';
import { HoldingRow, LogoWithTransition, stockHref } from '@/components/finance/holding-row';
import { Delta, SplitMoney } from '@/components/finance/money';
import { Ticker } from '@/components/finance/ticker';
import { PageHeader } from '@/components/shell/page-header';
import { PageTransition } from '@/components/shell/page-transition';
import { useShell } from '@/components/shell/shell-context';
import { Button, IconButton } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ListGroup, SectionHeader } from '@/components/ui/list';
import { Segmented } from '@/components/ui/segmented';
import { useIsDesktop } from '@/components/ui/use-media';
import { CompanyLogo } from '@/components/finance/company-logo';
import { Skeleton } from '@/components/ui/skeleton';
import { periodChange } from '@/lib/calc/series';
import { cn } from '@/lib/cn';
import { displayTicker } from '@/lib/currency';
import { formatMoney, formatPercent, formatQuantity } from '@/lib/format';
import { useHistories, usePortfolioSeries, usePortfolioView } from '@/lib/query/hooks';
import { useScope } from '@/lib/scope';
import { shortName } from '@/lib/summary';
import type { Range } from '@/types/domain';
import { downloadText, holdingsCsv, sortHoldings, type HoldingSort } from './sort';

const SORTS: { value: HoldingSort; label: string }[] = [
  { value: 'value', label: 'Value' },
  { value: 'today', label: 'Today' },
  { value: 'return', label: 'Return' },
  { value: 'name', label: 'Name' },
];

const COMPARE_RANGES: { value: Range; label: string }[] = [
  { value: '1m', label: '1M' },
  { value: '6m', label: '6M' },
  { value: 'ytd', label: 'YTD' },
  { value: '1y', label: '1Y' },
];

const BENCHMARKS = [
  { symbol: '^GSPC', label: 'S&P 500' },
  { symbol: '^GSPTSE', label: 'S&P/TSX Composite' },
];

function Figure({ label, children, sub }: { label: string; children: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="type-label text-ink-3">{label}</dt>
      <dd className="type-ui-strong num mt-1 truncate text-[1.0625rem] text-ink">{children}</dd>
      {sub && <dd className="type-meta num mt-0.5">{sub}</dd>}
    </div>
  );
}

function Compare() {
  const [range, setRange] = useState<Range>('6m');
  const { points, status } = usePortfolioSeries(range);
  const bench = useHistories(
    BENCHMARKS.map((b) => b.symbol),
    range,
  );
  const series = useMemo(() => {
    if (points.length < 2) return [];
    const mine = points.map((p, i) => ({ t: p.t, v: 100 * (1 + periodChange(points, i).pct / 100) }));
    return [
      { key: 'mine', label: 'Your portfolio', points: mine },
      ...BENCHMARKS.map((b) => ({ key: b.symbol, label: b.label, points: (bench.data[b.symbol] ?? []).filter((p) => p.t >= points[0].t) })),
    ];
  }, [points, bench.data]);

  return (
    <div className="rounded-group bg-surface p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="type-meta text-ink-3">Return over the period, all starting at 100.</p>
        <Segmented label="Comparison period" size="sm" value={range} onChange={setRange} options={COMPARE_RANGES} />
      </div>
      {status === 'loading' || bench.isLoading || series.length === 0 ? (
        <Skeleton className="h-[180px] w-full" />
      ) : (
        <IndexedLines series={series} ariaLabel="Your portfolio compared with the S&P 500 and the TSX" />
      )}
    </div>
  );
}

type Col = { key: HoldingSort | 'shares' | 'price' | 'weight'; label: string; sort?: HoldingSort; align?: 'right' };

export function HoldingsScreen() {
  const router = useRouter();
  const { scope } = useScope();
  const { openTransaction } = useShell();
  const view = usePortfolioView();
  const desktop = useIsDesktop();
  const [sort, setSort] = useState<HoldingSort>('value');
  const [dir, setDir] = useState<'asc' | 'desc' | undefined>(undefined);
  const { status, summary, holdings, base } = view;
  const sorted = useMemo(() => sortHoldings(holdings, sort, dir), [holdings, sort, dir]);

  const header = (
    <PageHeader
      title="Holdings"
      sub={status === 'ready' ? `${holdings.length} ${holdings.length === 1 ? 'position' : 'positions'}` : undefined}
      actions={
        status === 'ready' && base ? (
          <IconButton label="Export holdings as CSV" tone="filled" onClick={() => downloadText(holdingsCsv(sorted, base), `holdings-${new Date().toISOString().slice(0, 10)}.csv`)}>
            <DownloadSimple size={20} />
          </IconButton>
        ) : undefined
      }
    />
  );

  if (status === 'empty') {
    return (
      <>
        {header}
        <EmptyState
          title="No holdings yet"
          body="Log a buy and it shows up here with its value, return, and share of your portfolio."
          actions={
            <Button variant="primary" onClick={() => openTransaction()}>
              <Plus size={16} weight="bold" /> Add a transaction
            </Button>
          }
        />
      </>
    );
  }

  if (status === 'error') {
    return (
      <>
        {header}
        <EmptyState
          title="Couldn’t load your prices"
          body="The price service didn’t answer. Your transactions are safe. Try again in a moment."
          actions={<Button variant="primary" onClick={view.refetch}>Try again</Button>}
        />
      </>
    );
  }

  const ready = status === 'ready' && summary && base;
  const top = sorted.filter((h) => h.priced).sort((a, b) => b.weight - a.weight);
  const top3 = top.slice(0, 3).reduce((s, h) => s + h.weight, 0);

  const cols: Col[] = [
    { key: 'name', label: 'Holding', sort: 'name' },
    { key: 'shares', label: 'Shares', align: 'right' },
    { key: 'price', label: 'Price', align: 'right' },
    { key: 'value', label: `Value (${base ?? ''})`, sort: 'value', align: 'right' },
    { key: 'today', label: 'Today', sort: 'today', align: 'right' },
    { key: 'return', label: 'Total return', sort: 'return', align: 'right' },
    { key: 'weight', label: 'Weight' },
  ];
  const clickSort = (s: HoldingSort) => {
    if (s === sort) setDir((d) => ((d ?? (s === 'name' ? 'asc' : 'desc')) === 'asc' ? 'desc' : 'asc'));
    else {
      setSort(s);
      setDir(undefined);
    }
  };
  const effectiveDir = dir ?? (sort === 'name' ? 'asc' : 'desc');

  return (
    <PageTransition>
      {header}

      {ready ? (
        <dl className="grid grid-cols-2 gap-x-6 gap-y-5 rounded-group bg-surface p-5 md:grid-cols-5">
          <Figure label={`Market value (${base})`}>
            <SplitMoney amount={summary.value} currency={base} />
          </Figure>
          <Figure label="Cost basis">{formatMoney(summary.costBasis, base)}</Figure>
          <Figure label="Unrealized" sub={<Delta pct={summary.costBasis ? (summary.unrealized / summary.costBasis) * 100 : 0} />}>
            <Delta amount={summary.unrealized} currency={base} />
          </Figure>
          <Figure label="Realized and dividends" sub={<span className="text-ink-3">{formatMoney(summary.dividends, base)} in dividends</span>}>
            <Delta amount={summary.realized + summary.dividends} currency={base} />
          </Figure>
          <Figure label="Today" sub={<Delta pct={summary.dayChangePct} />}>
            <Delta amount={summary.dayChange} currency={base} />
          </Figure>
        </dl>
      ) : (
        <Skeleton className="h-28 w-full rounded-group" />
      )}
      {ready && summary.unpricedCount > 0 && (
        <p className="type-meta mt-3 text-ink-3">
          {summary.unpricedCount} {summary.unpricedCount === 1 ? 'holding has' : 'holdings have'} no current price and {summary.unpricedCount === 1 ? 'isn’t' : 'aren’t'} counted in these totals.
        </p>
      )}

      <div className="grid gap-x-10 lg:grid-cols-2">
        <div>
          <SectionHeader title="How it's spread" />
          {ready ? (
            <div className="rounded-group bg-surface p-5">
              {top[0] && (
                <p className="type-sentence mb-4 text-ink-2">
                  Your largest holding, {shortName(top[0].name)}, is {formatPercent(top[0].weight)} of the portfolio.
                  {top.length > 3 && ` Your top three are ${formatPercent(top3)}.`}
                </p>
              )}
              <AllocationBar items={top.map((h) => ({ key: h.symbol, label: displayTicker(h.symbol).ticker, weight: h.weight, value: formatMoney(h.value, base) }))} />
            </div>
          ) : (
            <Skeleton className="h-56 w-full rounded-group" />
          )}
        </div>
        <div>
          <SectionHeader title="Compared with the market" />
          <Compare />
        </div>
      </div>

      <SectionHeader
        title="Positions"
        action={
          <div className="md:hidden">
            <Segmented label="Sort by" size="sm" value={sort} onChange={(v) => { setSort(v); setDir(undefined); }} options={SORTS} />
          </div>
        }
      />

      {!ready ? (
        <Skeleton className="h-80 w-full rounded-group" />
      ) : (
        <>
          <div className="md:hidden">
            <ListGroup label="Positions">
              {sorted.map((h) => (
                <HoldingRow key={h.symbol} h={h} base={base} scope={scope} metric={sort === 'return' ? 'total' : 'day'} shared={!desktop} />
              ))}
            </ListGroup>
          </div>

          <div className="hidden overflow-hidden rounded-group bg-surface md:block">
            <table className="w-full border-collapse">
              <thead className="sticky top-0 z-10 bg-surface">
                <tr className="border-b border-line">
                  {cols.map((c) => (
                    <th
                      key={c.key}
                      scope="col"
                      aria-sort={c.sort === sort ? (effectiveDir === 'asc' ? 'ascending' : 'descending') : undefined}
                      className={cn('type-label px-4 py-3 text-ink-3', c.align === 'right' ? 'text-right' : 'text-left')}
                    >
                      {c.sort ? (
                        <button type="button" onClick={() => clickSort(c.sort!)} className={cn('inline-flex items-center gap-1 rounded hover:text-ink', c.sort === sort && 'text-ink')}>
                          {c.label}
                          <span aria-hidden className={cn(c.sort !== sort && 'invisible')}>{effectiveDir === 'asc' ? <CaretUp size={12} weight="bold" /> : <CaretDown size={12} weight="bold" />}</span>
                        </button>
                      ) : (
                        c.label
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sorted.map((h) => (
                  <tr
                    key={h.symbol}
                    onClick={(e) => {
                      if ((e.target as Element).closest('a')) return;
                      router.push(stockHref(h.symbol, scope));
                    }}
                    className="cursor-pointer border-b border-line last:border-b-0 [@media(hover:hover)]:hover:bg-accent-soft/60"
                  >
                    <td className="px-4 py-3">
                      <Link href={stockHref(h.symbol, scope)} transitionTypes={['nav-forward']} className="flex items-center gap-3 rounded-md">
                        {desktop ? <LogoWithTransition symbol={h.symbol} size={32} /> : <CompanyLogo symbol={h.symbol} size={32} />}
                        <Ticker symbol={h.symbol} name={h.name} />
                      </Link>
                    </td>
                    <td className="type-ui num px-4 text-right text-ink">{formatQuantity(h.quantity)}</td>
                    <td className="type-ui num px-4 text-right text-ink">
                      {h.price !== null ? formatMoney(h.price, h.currency) : '—'}
                      <span className="type-label ml-1 text-ink-3">{h.currency}</span>
                    </td>
                    <td className="type-ui-strong num px-4 text-right text-ink">{h.priced ? formatMoney(h.value, base) : <span className="type-meta text-ink-3">Price unavailable</span>}</td>
                    <td className="type-ui px-4 text-right">{h.priced && <Delta pct={h.dayChangePct} />}</td>
                    <td className="type-ui px-4 text-right">
                      <Delta pct={h.totalReturnPct} />
                    </td>
                    <td className="px-4">
                      <div className="flex items-center gap-2">
                        <span className="h-1.5 w-16 overflow-hidden rounded-full bg-surface-2">
                          <span className="block h-full rounded-full bg-accent/70" style={{ width: `${Math.min(100, h.weight * 2)}%` }} />
                        </span>
                        <span className="type-meta num text-ink-2">{formatPercent(h.weight)}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </PageTransition>
  );
}
