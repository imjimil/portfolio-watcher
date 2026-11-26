'use client';

import { DownloadSimple, MagnifyingGlass, PencilSimple, Plus, Trash } from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { TransactionGlyph, transactionAmount, transactionTitle, TransactionRow } from '@/components/finance/transaction-row';
import { PageHeader } from '@/components/shell/page-header';
import { PageTransition } from '@/components/shell/page-transition';
import { useShell } from '@/components/shell/shell-context';
import { Button, IconButton } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { ResponsiveSheet } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { SwipeRow } from '@/components/ui/swipe-row';
import { downloadText } from '@/features/holdings/sort';
import { currencyForSymbol } from '@/lib/currency';
import { formatDateShort, formatMoney, formatQuantity } from '@/lib/format';
import { useDeleteTransactions, usePortfolios, useScopedTransactions } from '@/lib/query/hooks';
import { useScope } from '@/lib/scope';
import type { Transaction, TransactionType } from '@/types/domain';
import { filterTransactions, groupByMonth, transactionsCsv } from './logic';

const TYPES: { value: TransactionType | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'buy', label: 'Buys' },
  { value: 'sell', label: 'Sells' },
  { value: 'dividend', label: 'Dividends' },
];

export function ActivityScreen() {
  const { data: txs } = useScopedTransactions();
  const portfolios = usePortfolios();
  const { scope } = useScope();
  const { openTransaction } = useShell();
  const del = useDeleteTransactions();
  const [type, setType] = useState<TransactionType | 'all'>('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirm, setConfirm] = useState(false);

  const names = useMemo(() => Object.fromEntries((portfolios.data ?? []).map((p) => [p.id, p.name])), [portfolios.data]);
  const showPortfolio = scope === 'all' && (portfolios.data?.length ?? 0) > 1;
  const filtered = useMemo(() => filterTransactions(txs ?? [], { type, query }), [txs, type, query]);
  const groups = useMemo(() => groupByMonth(filtered), [filtered]);
  const byId = useMemo(() => new Map((txs ?? []).map((t) => [t.id, t])), [txs]);

  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const allVisibleSelected = filtered.length > 0 && filtered.every((t) => selected.has(t.id));
  const deleteSelected = () => {
    const list = [...selected].map((id) => byId.get(id)).filter(Boolean) as Transaction[];
    del.mutate(list);
    setSelected(new Set());
    setConfirm(false);
  };

  const header = (
    <PageHeader
      title="Activity"
      sub={txs ? `${txs.length} ${txs.length === 1 ? 'transaction' : 'transactions'}` : undefined}
      actions={
        <>
          {txs && txs.length > 0 && (
            <IconButton label="Export transactions as CSV" tone="filled" onClick={() => downloadText(transactionsCsv(filtered, names), `transactions-${new Date().toISOString().slice(0, 10)}.csv`)}>
              <DownloadSimple size={20} />
            </IconButton>
          )}
          <Button size="sm" variant="primary" onClick={() => openTransaction()}>
            <Plus size={16} weight="bold" /> Add
          </Button>
        </>
      }
    />
  );

  if (txs && txs.length === 0) {
    return (
      <>
        {header}
        <EmptyState title="No transactions yet" body="Every buy, sell, and dividend you log shows up here, newest first." actions={<Button variant="primary" onClick={() => openTransaction()}>Add a transaction</Button>} />
      </>
    );
  }

  return (
    <PageTransition>
      {header}
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center">
        <label className="relative block md:w-72">
          <span className="sr-only">Search transactions</span>
          <MagnifyingGlass size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ticker or note…"
            spellCheck={false}
            autoComplete="off"
            className="h-11 w-full rounded-control border border-transparent bg-surface pl-10 pr-3.5 type-body text-ink outline-none placeholder:text-ink-3 focus:border-accent"
          />
        </label>
        <div className="scrollbar-hide -mx-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:px-0">
          {TYPES.map((t) => (
            <Chip key={t.value} selected={type === t.value} onClick={() => setType(t.value)}>
              {t.label}
            </Chip>
          ))}
        </div>
        {selected.size > 0 && (
          <div className="hidden items-center gap-2 md:ml-auto md:flex">
            <span className="type-meta text-ink-2">{selected.size} selected</span>
            <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>Clear</Button>
            <Button size="sm" variant="danger" onClick={() => setConfirm(true)}>
              <Trash size={16} /> Delete
            </Button>
          </div>
        )}
      </div>

      {!txs ? (
        <Skeleton className="h-96 w-full rounded-group" />
      ) : groups.length === 0 ? (
        <p className="type-body rounded-group bg-surface p-6 text-ink-3">No transactions match. Try another search or type.</p>
      ) : (
        <>
          {/* Phones: month groups with sticky headers; swipe a row to delete */}
          <div className="md:hidden">
            {groups.map((g) => (
              <section key={g.key} aria-label={g.label} className="mb-5 [content-visibility:auto] [contain-intrinsic-size:auto_480px]">
                <h2 className="type-label sticky top-14 z-10 -mx-5 bg-canvas/92 px-5 py-2 text-ink-3 backdrop-blur">{g.label}</h2>
                <ul className="overflow-hidden rounded-group bg-surface">
                  {g.items.map((t) => (
                    <SwipeRow key={t.id} actions={[{ label: 'Delete', icon: <Trash />, tone: 'danger', onAction: () => del.mutate([t]) }]}>
                      <ul>
                        <TransactionRow t={t} onClick={() => openTransaction({ editing: t })} portfolioName={showPortfolio ? names[t.portfolioId] : undefined} />
                      </ul>
                    </SwipeRow>
                  ))}
                </ul>
              </section>
            ))}
            <p className="type-meta text-ink-3">Tap a transaction to edit it. Swipe left to delete.</p>
          </div>

          {/* Tablet and desktop */}
          <div className="hidden overflow-hidden rounded-group bg-surface md:block">
            <table className="w-full border-collapse">
              <thead className="sticky top-0 z-10 bg-surface">
                <tr className="border-b border-line text-left">
                  <th className="w-12 pl-4">
                    <input
                      type="checkbox"
                      aria-label="Select all shown"
                      className="size-4 accent-[var(--color-accent)]"
                      checked={allVisibleSelected}
                      onChange={() => setSelected(allVisibleSelected ? new Set() : new Set(filtered.map((t) => t.id)))}
                    />
                  </th>
                  <th scope="col" className="type-label px-3 py-3 text-ink-3">Transaction</th>
                  <th scope="col" className="type-label px-3 py-3 text-ink-3">Date</th>
                  {showPortfolio && <th scope="col" className="type-label px-3 py-3 text-ink-3">Portfolio</th>}
                  <th scope="col" className="type-label px-3 py-3 text-right text-ink-3">Shares</th>
                  <th scope="col" className="type-label px-3 py-3 text-right text-ink-3">Price</th>
                  <th scope="col" className="type-label px-3 py-3 text-right text-ink-3">Amount</th>
                  <th className="w-14"><span className="sr-only">Edit</span></th>
                </tr>
              </thead>
              {groups.map((g) => (
                <tbody key={g.key} className="[content-visibility:auto]">
                  <tr>
                    <th colSpan={showPortfolio ? 8 : 7} scope="rowgroup" className="type-label bg-canvas/50 px-4 py-2 text-left text-ink-3">
                      {g.label}
                    </th>
                  </tr>
                  {g.items.map((t) => {
                    const c = currencyForSymbol(t.symbol);
                    return (
                      <tr key={t.id} className="border-b border-line last:border-b-0 [@media(hover:hover)]:hover:bg-accent-soft/50">
                        <td className="pl-4">
                          <input type="checkbox" aria-label={`Select ${transactionTitle(t)}`} className="size-4 accent-[var(--color-accent)]" checked={selected.has(t.id)} onChange={() => toggle(t.id)} />
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-3">
                            <TransactionGlyph type={t.type} />
                            <div className="min-w-0">
                              <div className="type-ui-strong text-ink">{transactionTitle(t)}</div>
                              {t.notes && <div className="type-meta max-w-[32ch] truncate text-ink-3">{t.notes}</div>}
                            </div>
                          </div>
                        </td>
                        <td className="type-meta whitespace-nowrap px-3 text-ink-2">{formatDateShort(t.date)}</td>
                        {showPortfolio && <td className="type-meta px-3 text-ink-2">{names[t.portfolioId]}</td>}
                        <td className="type-ui num px-3 text-right text-ink">{t.type === 'dividend' ? '—' : formatQuantity(t.quantity)}</td>
                        <td className="type-ui num px-3 text-right text-ink">{t.type === 'dividend' ? '—' : formatMoney(t.price, c)}</td>
                        <td className="type-ui-strong num px-3 text-right text-ink">
                          {formatMoney(transactionAmount(t), c)} <span className="type-label text-ink-3">{c}</span>
                        </td>
                        <td className="pr-3 text-right">
                          <IconButton label={`Edit ${transactionTitle(t)}`} size="sm" onClick={() => openTransaction({ editing: t })}>
                            <PencilSimple size={16} />
                          </IconButton>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              ))}
            </table>
          </div>
        </>
      )}

      <ResponsiveSheet
        open={confirm}
        onOpenChange={setConfirm}
        title={`Delete ${selected.size} ${selected.size === 1 ? 'transaction' : 'transactions'}?`}
        description="Holdings and returns are recalculated without them. You can undo right after."
        size="sm"
        footer={
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => setConfirm(false)}>Cancel</Button>
            <Button variant="danger" className="flex-1" onClick={deleteSelected}>
              Delete {selected.size}
            </Button>
          </div>
        }
      >
        <div />
      </ResponsiveSheet>
    </PageTransition>
  );
}
