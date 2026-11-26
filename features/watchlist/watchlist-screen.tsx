'use client';

import { Bell, ChartLine, DotsThree, NotePencil, Plus, SortAscending, Target, Trash, X } from '@phosphor-icons/react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { IndexedLines } from '@/components/charts/indexed-lines';
import { Sparkline } from '@/components/charts/sparkline';
import { CompanyLogo } from '@/components/finance/company-logo';
import { stockHref } from '@/components/finance/holding-row';
import { Delta } from '@/components/finance/money';
import { Ticker } from '@/components/finance/ticker';
import { PageHeader } from '@/components/shell/page-header';
import { PageTransition } from '@/components/shell/page-transition';
import { useShell } from '@/components/shell/shell-context';
import { Button, IconButton } from '@/components/ui/button';
import { Chip, Tag } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { Menu } from '@/components/ui/menu';
import { ResponsiveSheet } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { SwipeRow } from '@/components/ui/swipe-row';
import { cn } from '@/lib/cn';
import { currencyForSymbol, displayTicker } from '@/lib/currency';
import { formatMoney, formatPercent } from '@/lib/format';
import { useAlerts, useHistories, useQuotes, useWatchlist, useWatchlistMutations } from '@/lib/query/hooks';
import type { Quote, WatchlistItem } from '@/types/domain';
import { distanceToTarget, targetProgress, watchSentence } from './logic';
import { AlertSheet, NoteSheet, TargetSheet, type StockRef } from './sheets';

type Sort = 'added' | 'change' | 'name' | 'target';
const SORT_LABEL: Record<Sort, string> = { added: 'Recently added', change: 'Biggest move today', name: 'Name', target: 'Closest to target' };

interface Row {
  item: WatchlistItem;
  quote?: Quote;
  changePct: number;
  distancePct?: number;
}

function TargetBar({ row }: { row: Row }) {
  const { item, quote } = row;
  if (item.targetPrice === undefined || !quote) return null;
  const p = targetProgress(quote.price, item.targetPrice, item.priceWhenAdded);
  const d = distanceToTarget(quote.price, item.targetPrice);
  return (
    <div className="flex items-center gap-3">
      <span className="h-1 flex-1 overflow-hidden rounded-full bg-surface-2" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p * 100)} aria-label="Progress to target">
        <span className="block h-full rounded-full bg-accent" style={{ width: `${p * 100}%` }} />
      </span>
      <span className="type-meta num shrink-0 text-ink-3">
        {Math.abs(d) < 0.05 ? 'At target' : `${formatPercent(Math.abs(d))} to ${formatMoney(item.targetPrice, quote.currency)}`}
      </span>
    </div>
  );
}

function Compare({ symbols, open, onOpenChange }: { symbols: string[]; open: boolean; onOpenChange: (o: boolean) => void }) {
  const hist = useHistories(open ? symbols : [], '6m');
  return (
    <ResponsiveSheet open={open} onOpenChange={onOpenChange} title="Compare" description="Return over the past 6 months, all starting at 100." size="lg">
      {hist.isLoading ? (
        <Skeleton className="h-52 w-full" />
      ) : (
        <IndexedLines ariaLabel="Watchlist comparison" series={symbols.map((s) => ({ key: s, label: displayTicker(s).ticker, points: hist.data[s] ?? [] }))} />
      )}
    </ResponsiveSheet>
  );
}

export function WatchlistScreen() {
  const watch = useWatchlist();
  const alerts = useAlerts();
  const { remove } = useWatchlistMutations();
  const { openAdd } = useShell();
  const symbols = useMemo(() => (watch.data ?? []).map((w) => w.symbol), [watch.data]);
  const quotes = useQuotes(symbols);
  const [category, setCategory] = useState<string>('all');
  const [sort, setSort] = useState<Sort>('added');
  const [sheet, setSheet] = useState<{ kind: 'target' | 'alert' | 'note'; stock: StockRef } | null>(null);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [comparing, setComparing] = useState(false);

  const rows: Row[] = useMemo(
    () =>
      (watch.data ?? []).map((item) => {
        const quote = quotes.data?.quotes[item.symbol];
        const changePct = quote && quote.previousClose ? ((quote.price - quote.previousClose) / quote.previousClose) * 100 : 0;
        return { item, quote, changePct, distancePct: quote && item.targetPrice !== undefined ? distanceToTarget(quote.price, item.targetPrice) : undefined };
      }),
    [watch.data, quotes.data],
  );
  const categories = [...new Set(rows.map((r) => r.item.category).filter(Boolean))] as string[];
  const visible = rows
    .filter((r) => category === 'all' || r.item.category === category)
    .sort((a, b) => {
      if (sort === 'change') return Math.abs(b.changePct) - Math.abs(a.changePct);
      if (sort === 'name') return a.item.symbol.localeCompare(b.item.symbol);
      if (sort === 'target') return Math.abs(a.distancePct ?? Infinity) - Math.abs(b.distancePct ?? Infinity);
      return b.item.addedAt.localeCompare(a.item.addedAt);
    });

  const refOf = (r: Row): StockRef => ({ symbol: r.item.symbol, name: r.item.name, price: r.quote?.price, currency: r.quote?.currency ?? currencyForSymbol(r.item.symbol) });
  const metAlert = (symbol: string) => (alerts.data ?? []).some((a) => a.symbol === symbol && a.triggered);
  const toggle = (s: string) => setSelected((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : cur.length >= 4 ? cur : [...cur, s]));

  const header = (
    <PageHeader
      title="Watchlist"
      sub={watch.data ? undefined : ' '}
      actions={
        <>
          {rows.length > 1 && (
            <Button size="sm" variant={selecting ? 'secondary' : 'ghost'} onClick={() => { setSelecting((v) => !v); setSelected([]); }}>
              {selecting ? 'Cancel' : 'Compare'}
            </Button>
          )}
          <Button size="sm" variant="primary" onClick={() => openAdd('watch')}>
            <Plus size={16} weight="bold" /> Watch
          </Button>
        </>
      }
    />
  );

  if (watch.data && watch.data.length === 0) {
    return (
      <>
        {header}
        <EmptyState title="Nothing on your watchlist yet" body="Watch a stock to follow its price, set a target, and get an alert in the app when it moves." actions={<Button variant="primary" onClick={() => openAdd('watch')}>Watch a stock</Button>} />
      </>
    );
  }

  const actionsFor = (r: Row) => [
    { label: 'Target', icon: <Target />, onAction: () => setSheet({ kind: 'target', stock: refOf(r) }) },
    { label: 'Alert', icon: <Bell />, onAction: () => setSheet({ kind: 'alert', stock: refOf(r) }) },
    { label: 'Remove', icon: <Trash />, tone: 'danger' as const, onAction: () => remove.mutate([r.item]) },
  ];

  return (
    <PageTransition>
      {header}
      <p className="type-sentence -mt-2 mb-5 text-ink-2">
        {quotes.data ? watchSentence(rows.map((r) => ({ symbol: r.item.symbol, changePct: r.changePct, distancePct: r.distancePct }))) : ' '}
      </p>

      <div className="mb-4 flex items-center gap-2">
        <div className="scrollbar-hide -mx-5 flex flex-1 gap-2 overflow-x-auto px-5 md:mx-0 md:px-0">
          <Chip selected={category === 'all'} onClick={() => setCategory('all')}>All</Chip>
          {categories.map((c) => (
            <Chip key={c} selected={category === c} onClick={() => setCategory(c)}>{c}</Chip>
          ))}
        </div>
        <Menu
          trigger={<IconButton label={`Sort: ${SORT_LABEL[sort]}`} tone="filled"><SortAscending size={20} /></IconButton>}
          items={(Object.keys(SORT_LABEL) as Sort[]).map((s) => ({ label: SORT_LABEL[s], onSelect: () => setSort(s) }))}
        />
      </div>

      {selecting && (
        <div className="mb-3 flex items-center justify-between rounded-control bg-accent-soft px-4 py-2.5">
          <span className="type-meta text-ink">{selected.length < 2 ? 'Pick 2 to 4 stocks to compare.' : `${selected.length} selected.`}</span>
          <Button size="sm" variant="primary" disabled={selected.length < 2} onClick={() => setComparing(true)}>
            <ChartLine size={16} /> Compare
          </Button>
        </div>
      )}

      {!watch.data ? (
        <Skeleton className="h-72 w-full rounded-group" />
      ) : (
        <>
          {/* Phones: swipe left for actions */}
          <ul aria-label="Watchlist" className="overflow-hidden rounded-group bg-surface md:hidden">
            {visible.map((r) => {
              const content = (
                <div className="flex min-h-16 items-center gap-3 px-4 py-3">
                  {selecting ? (
                    <span className={cn('grid size-6 shrink-0 place-items-center rounded-full border-2', selected.includes(r.item.symbol) ? 'border-accent bg-accent text-on-accent' : 'border-line')} aria-hidden>
                      {selected.includes(r.item.symbol) && <span className="size-2 rounded-full bg-on-accent" />}
                    </span>
                  ) : (
                    <CompanyLogo symbol={r.item.symbol} size={36} />
                  )}
                  <Ticker symbol={r.item.symbol} name={r.item.name} className="flex-1" />
                  {r.quote && <Sparkline points={quotes.data?.intraday[r.item.symbol] ?? []} baseline={r.quote.previousClose} width={56} height={26} className="shrink-0" />}
                  <div className="num w-[5.5rem] shrink-0 text-right">
                    <div className="type-ui text-ink">{r.quote ? formatMoney(r.quote.price, r.quote.currency) : '—'}</div>
                    <div className="type-meta">{r.quote ? <Delta pct={r.changePct} /> : <span className="text-ink-3">No price</span>}</div>
                  </div>
                </div>
              );
              return (
                <SwipeRow key={r.item.symbol} actions={actionsFor(r)}>
                  {selecting ? (
                    <button type="button" className="block w-full text-left" aria-pressed={selected.includes(r.item.symbol)} onClick={() => toggle(r.item.symbol)}>
                      {content}
                    </button>
                  ) : (
                    <Link href={stockHref(r.item.symbol)} transitionTypes={['nav-forward']} className="block">
                      {content}
                      {(r.item.targetPrice !== undefined || metAlert(r.item.symbol)) && (
                        <div className="-mt-1 flex items-center gap-2 px-4 pb-3 pl-[64px]">
                          <div className="flex-1"><TargetBar row={r} /></div>
                          {metAlert(r.item.symbol) && <Tag tone="warning">Alert met</Tag>}
                        </div>
                      )}
                    </Link>
                  )}
                </SwipeRow>
              );
            })}
          </ul>

          {/* Tablet and desktop */}
          <div className="hidden overflow-hidden rounded-group bg-surface md:block">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-line text-left">
                  {selecting && <th className="w-12" />}
                  <th scope="col" className="type-label px-4 py-3 text-ink-3">Stock</th>
                  <th scope="col" className="type-label px-4 py-3 text-ink-3">Today</th>
                  <th scope="col" className="type-label px-4 py-3 text-right text-ink-3">Price</th>
                  <th scope="col" className="type-label px-4 py-3 text-right text-ink-3">Change</th>
                  <th scope="col" className="type-label w-[28%] px-4 py-3 text-ink-3">Target</th>
                  <th className="w-14"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => (
                  <tr key={r.item.symbol} className="border-b border-line last:border-b-0 [@media(hover:hover)]:hover:bg-accent-soft/50">
                    {selecting && (
                      <td className="pl-4">
                        <input type="checkbox" className="size-4 accent-[var(--color-accent)]" checked={selected.includes(r.item.symbol)} onChange={() => toggle(r.item.symbol)} aria-label={`Compare ${r.item.symbol}`} />
                      </td>
                    )}
                    <td className="px-4 py-3">
                      <Link href={stockHref(r.item.symbol)} transitionTypes={['nav-forward']} className="flex items-center gap-3 rounded-md">
                        <CompanyLogo symbol={r.item.symbol} size={32} />
                        <Ticker symbol={r.item.symbol} name={r.item.name} />
                        {metAlert(r.item.symbol) && <Tag tone="warning">Alert met</Tag>}
                      </Link>
                    </td>
                    <td className="px-4">{r.quote && <Sparkline points={quotes.data?.intraday[r.item.symbol] ?? []} baseline={r.quote.previousClose} width={96} height={28} />}</td>
                    <td className="type-ui num px-4 text-right text-ink">
                      {r.quote ? formatMoney(r.quote.price, r.quote.currency) : '—'}
                      {r.quote && <span className="type-label ml-1 text-ink-3">{r.quote.currency}</span>}
                    </td>
                    <td className="type-ui px-4 text-right">{r.quote && <Delta pct={r.changePct} />}</td>
                    <td className="px-4">
                      {r.item.targetPrice !== undefined ? (
                        <TargetBar row={r} />
                      ) : (
                        <button type="button" className="type-meta text-ink-3 hover:text-accent" onClick={() => setSheet({ kind: 'target', stock: refOf(r) })}>
                          Set a target
                        </button>
                      )}
                    </td>
                    <td className="pr-3 text-right">
                      <Menu
                        trigger={<IconButton label={`Actions for ${r.item.symbol}`} size="sm"><DotsThree size={20} weight="bold" /></IconButton>}
                        items={[
                          { label: r.item.targetPrice ? 'Change target' : 'Set a target', icon: <Target />, onSelect: () => setSheet({ kind: 'target', stock: refOf(r) }) },
                          { label: 'Add an alert', icon: <Bell />, onSelect: () => setSheet({ kind: 'alert', stock: refOf(r) }) },
                          { label: r.item.notes ? 'Edit note' : 'Add a note', icon: <NotePencil />, onSelect: () => setSheet({ kind: 'note', stock: refOf(r) }) },
                          { label: 'Remove', icon: <X />, tone: 'danger', onSelect: () => remove.mutate([r.item]) },
                        ]}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="type-meta mt-3 text-ink-3 md:hidden">Swipe a row left for target, alert, and remove.</p>
        </>
      )}

      {sheet && (
        <>
          <TargetSheet stock={sheet.stock} open={sheet.kind === 'target'} onOpenChange={(o) => !o && setSheet(null)} />
          <AlertSheet stock={sheet.stock} open={sheet.kind === 'alert'} onOpenChange={(o) => !o && setSheet(null)} />
          <NoteSheet stock={sheet.stock} open={sheet.kind === 'note'} onOpenChange={(o) => !o && setSheet(null)} />
        </>
      )}
      <Compare symbols={selected} open={comparing} onOpenChange={setComparing} />
    </PageTransition>
  );
}
