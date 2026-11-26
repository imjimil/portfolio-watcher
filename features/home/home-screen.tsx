'use client';

import { FileArrowUp, Plus, Sparkle } from '@phosphor-icons/react';
import Link from 'next/link';
import { useMemo } from 'react';
import { AllocationBar } from '@/components/charts/allocation-bar';
import { HoldingRow } from '@/components/finance/holding-row';
import { LedgerLine, useRememberedRange } from '@/components/finance/ledger-line';
import { Delta } from '@/components/finance/money';
import { TransactionRow } from '@/components/finance/transaction-row';
import { UpdatedButton } from '@/components/finance/updated';
import { PageTransition } from '@/components/shell/page-transition';
import { useShell } from '@/components/shell/shell-context';
import { Button, buttonStyles } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ListGroup, ListRow, SectionHeader } from '@/components/ui/list';
import { Skeleton } from '@/components/ui/skeleton';
import { computePortfolio } from '@/lib/calc/holdings';
import { periodChange } from '@/lib/calc/series';
import { displayTicker } from '@/lib/currency';
import { useData } from '@/lib/data/context';
import { formatMoney, parseLocalDate } from '@/lib/format';
import { usePortfolios, usePortfolioSeries, useTransactions } from '@/lib/query/hooks';
import { useScope } from '@/lib/scope';
import { summarySentence } from '@/lib/summary';
import { transactionTitle } from '@/components/finance/transaction-row';

const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'long' });

export function HomeScreen() {
  const [range, setRange] = useRememberedRange('pw-home-range', '1m');
  const { status, points, view } = usePortfolioSeries(range);
  const { scope } = useScope();
  const { openTransaction, openAdd } = useShell();
  const { demo } = useData();
  const portfolios = usePortfolios();
  const { summary, holdings, base } = view;

  const chartPoints = useMemo(() => points.map((p) => ({ t: p.t, v: p.value })), [points]);
  const delta = useMemo(() => {
    if (points.length >= 2) {
      const c = periodChange(points);
      return { amount: c.gain, pct: c.pct };
    }
    if (summary && range === '1d') return { amount: summary.dayChange, pct: summary.dayChangePct };
    if (summary && range === 'all') return { amount: summary.totalReturn, pct: summary.totalReturnPct };
    return null;
  }, [points, summary, range]);

  const markers = useMemo(() => {
    if (points.length < 2) return [];
    const from = points[0].t;
    const ms = view.transactions
      .filter((t) => t.type !== 'dividend')
      .map((t) => ({ t: parseLocalDate(t.date).getTime() + 16 * 3_600_000, label: `${transactionTitle(t)} at ${t.price}` }))
      .filter((m) => m.t >= from);
    return ms.length <= 24 ? ms : [];
  }, [points, view.transactions]);

  const sentence =
    status === 'ready' && summary
      ? summarySentence({
          summary,
          holdings,
          marketOpen: view.marketOpen,
          lastClose: view.asOf ? { weekday: weekday.format(new Date(view.asOf)) } : undefined,
          empty: false,
        })
      : '';

  if (status === 'empty') {
    return (
      <div className="pt-4 md:pt-10">
        <h1 className="type-title mb-2">Welcome to Portfolio Watcher</h1>
        <p className="type-sentence mb-6 max-w-[48ch] text-ink-2">Add your first holding to see how it&apos;s doing.</p>
        <div className="grid gap-3 md:grid-cols-3">
          <EmptyState
            icon={<Plus size={24} />}
            title="Add a transaction"
            body="Log a buy you've already made. Prices and returns fill in on their own."
            actions={<Button variant="primary" onClick={() => openTransaction()}>Add a transaction</Button>}
          />
          <EmptyState
            icon={<FileArrowUp size={24} />}
            title="Import a CSV"
            body="Bring in your history from a Yahoo Finance portfolio export."
            actions={<Button onClick={() => openAdd('import')}>Import a CSV</Button>}
          />
          {!demo && (
            <EmptyState
              icon={<Sparkle size={24} />}
              title="Look around first"
              body="Explore a sample portfolio with real-looking data. Nothing is saved."
              actions={<Link href="/demo" className={buttonStyles({ variant: 'secondary' })}>Explore a sample</Link>}
            />
          )}
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="pt-4 md:pt-10">
        <EmptyState
          title="Couldn’t load your prices"
          body="The price service didn’t answer. Your transactions are safe. Try again in a moment."
          actions={<Button variant="primary" onClick={view.refetch}>Try again</Button>}
        />
      </div>
    );
  }

  const ready = status === 'ready' && summary && base;
  const movers = [...holdings].filter((h) => h.priced).sort((a, b) => Math.abs(b.dayChangePct) - Math.abs(a.dayChangePct)).slice(0, 3);
  const recent = [...view.transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const showPortfolios = scope === 'all' && (portfolios.data?.length ?? 0) > 1;

  return (
    <PageTransition>
    <div className="grid gap-x-10 pt-3 md:pt-8 lg:grid-cols-[minmax(0,1fr)_340px]">
      <h1 className="sr-only">Home</h1>
      <div className="min-w-0">
        <LedgerLine
          ariaSubject="Portfolio value"
          sentence={sentence}
          amount={ready ? summary.value : null}
          currency={base}
          delta={delta}
          range={range}
          onRangeChange={setRange}
          points={chartPoints}
          chartLoading={status === 'loading' || (status === 'ready' && chartPoints.length < 2)}
          baseline={chartPoints[0]?.v || undefined}
          markers={markers}
          deltaAt={(i) => {
            const c = periodChange(points, i);
            return { amount: c.gain, pct: c.pct };
          }}
          footnote={view.lastUpdated ? <UpdatedButton at={view.lastUpdated} onRefresh={view.refetch} busy={view.isFetching} asOf={view.asOf} marketOpen={view.marketOpen} /> : null}
        />
        {ready && (summary.unpricedCount > 0 || summary.fxFallback) && (
          <p className="type-meta mt-3 text-ink-3">
            {summary.unpricedCount > 0 && `${summary.unpricedCount} ${summary.unpricedCount === 1 ? 'holding has' : 'holdings have'} no current price and ${summary.unpricedCount === 1 ? "isn't" : "aren't"} counted. `}
            {summary.fxFallback && 'Some costs use today’s exchange rate because the historical rate was unavailable.'}
          </p>
        )}

        <SectionHeader
          title="Holdings"
          action={<Link href={scope !== 'all' ? `/holdings?p=${scope}` : '/holdings'} className="type-ui text-accent">See all {holdings.length || ''}</Link>}
        />
        {ready ? (
          <ListGroup label="Largest holdings">
            {holdings.slice(0, 5).map((h) => (
              <HoldingRow key={h.symbol} h={h} base={base} scope={scope} shared />
            ))}
          </ListGroup>
        ) : (
          <RowsSkeleton rows={5} />
        )}

        <SectionHeader title="Recent activity" action={<Link href="/activity" className="type-ui text-accent">See all</Link>} />
        {ready ? (
          <ListGroup label="Recent activity">
            {recent.map((t) => (
              <TransactionRow key={t.id} t={t} onClick={() => openTransaction({ editing: t })} />
            ))}
          </ListGroup>
        ) : (
          <RowsSkeleton rows={3} />
        )}
      </div>

      <aside className="min-w-0 lg:pt-1">
        <SectionHeader title="Today" className="lg:mt-0" />
        {ready ? (
          <ListGroup label="Today's biggest moves">
            {movers.map((h) => (
              <HoldingRow key={h.symbol} h={h} base={base} scope={scope} />
            ))}
          </ListGroup>
        ) : (
          <RowsSkeleton rows={3} />
        )}

        <SectionHeader title="How it's spread" />
        {ready ? (
          <div className="rounded-group bg-surface p-4">
            <AllocationBar items={holdings.filter((h) => h.priced).map((h) => ({ key: h.symbol, label: displayTicker(h.symbol).ticker, weight: h.weight, value: formatMoney(h.value, base, { compact: h.value >= 100_000 }) }))} />
          </div>
        ) : (
          <Skeleton className="h-40 w-full rounded-group" />
        )}

        {showPortfolios && ready && (
          <>
            <SectionHeader title="Your portfolios" />
            <PortfolioList base={base} view={view} />
          </>
        )}
      </aside>
    </div>
    </PageTransition>
  );
}

function PortfolioList({ base, view }: { base: string; view: ReturnType<typeof usePortfolioSeries>['view'] }) {
  const { setScope } = useScope();
  const portfolios = usePortfolios();
  const allTx = useTransactions();
  return (
    <ListGroup label="Portfolios">
      {(portfolios.data ?? []).map((p) => {
        const txs = (allTx.data ?? []).filter((t) => t.portfolioId === p.id);
        const r = view.fx ? computePortfolio(txs, view.quotes, view.fx).summary : null;
        return (
          <ListRow
            key={p.id}
            onClick={() => setScope(p.id)}
            title={p.name}
            subtitle={r ? `${r.holdingsCount} ${r.holdingsCount === 1 ? 'holding' : 'holdings'}` : undefined}
            trailing={r ? formatMoney(r.value, base) : ''}
            trailingSub={r ? <Delta pct={r.totalReturnPct} /> : undefined}
          />
        );
      })}
    </ListGroup>
  );
}

function RowsSkeleton({ rows }: { rows: number }) {
  return (
    <div className="rounded-group bg-surface">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex h-16 items-center gap-3 border-b border-line px-4 last:border-b-0">
          <Skeleton className="size-9 rounded-logo" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-16" />
            <Skeleton className="h-3 w-28" />
          </div>
          <Skeleton className="h-3.5 w-20" />
        </div>
      ))}
    </div>
  );
}

