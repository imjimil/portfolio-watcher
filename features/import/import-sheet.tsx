'use client';

import { FileArrowUp } from '@phosphor-icons/react';
import { useState } from 'react';
import { useShell } from '@/components/shell/shell-context';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { ResponsiveSheet } from '@/components/ui/sheet';
import { toast } from '@/components/ui/toast';
import { displayTicker } from '@/lib/currency';
import { formatDateShort, formatQuantity } from '@/lib/format';
import { useAddTransactions, useCreatePortfolio, usePortfolios } from '@/lib/query/hooks';
import { useScope } from '@/lib/scope';
import { parseYahooCsv, type ParseResult } from './parse';

const NEW = '__new__';

export function ImportSheet() {
  const { add, closeAdd } = useShell();
  return (
    <ResponsiveSheet open={add === 'import'} onOpenChange={(o) => !o && closeAdd()} title="Import a CSV" description="From a Yahoo Finance portfolio export." size="lg">
      {add === 'import' && <ImportFlow onDone={closeAdd} />}
    </ResponsiveSheet>
  );
}

function ImportFlow({ onDone }: { onDone: () => void }) {
  const portfolios = usePortfolios();
  const { scope, setScope } = useScope();
  const addTx = useAddTransactions();
  const createPortfolio = useCreatePortfolio();
  const [file, setFile] = useState<{ name: string; result: ParseResult } | null>(null);
  const [target, setTarget] = useState<string>(scope !== 'all' ? scope : portfolios.data?.[0]?.id ?? NEW);
  const [newName, setNewName] = useState('');
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const read = async (f: File | undefined) => {
    if (!f) return;
    const text = await f.text();
    setFile({ name: f.name, result: parseYahooCsv(text) });
    const base = f.name.replace(/\.csv$/i, '').replace(/[_-]+/g, ' ').trim();
    setNewName(base ? base[0].toUpperCase() + base.slice(1) : 'Imported');
  };

  if (!file) {
    return (
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          void read(e.dataTransfer.files[0]);
        }}
        className={`mb-2 flex cursor-pointer flex-col items-center gap-3 rounded-group border-2 border-dashed px-6 py-10 text-center transition-colors ${dragOver ? 'border-accent bg-accent-soft' : 'border-line'}`}
      >
        <FileArrowUp size={32} className="text-ink-3" aria-hidden />
        <span className="type-ui-strong text-ink">Choose a CSV file</span>
        <span className="type-meta max-w-[40ch] text-ink-3">In Yahoo Finance, open your portfolio and choose Export. Cash rows are skipped.</span>
        <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => void read(e.target.files?.[0])} />
      </label>
    );
  }

  const { transactions, errors, fileError } = file.result;
  const symbols = new Set(transactions.map((t) => t.symbol)).size;
  const options = [...(portfolios.data ?? []).map((p) => ({ value: p.id, label: p.name })), { value: NEW, label: 'New portfolio' }];

  const run = async () => {
    setBusy(true);
    try {
      let pid = target;
      let name = portfolios.data?.find((p) => p.id === target)?.name ?? '';
      if (target === NEW) {
        const p = await createPortfolio.mutateAsync({ name: newName.trim() || 'Imported' });
        pid = p.id;
        name = p.name;
      }
      await addTx.mutateAsync(transactions.map((t) => ({ ...t, portfolioId: pid })));
      toast(`Imported ${transactions.length} ${transactions.length === 1 ? 'trade' : 'trades'} into ${name}`);
      if (target === NEW) setScope(pid);
      onDone();
    } catch {
      /* mutation toasts the error */
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-5 pb-2">
      <div className="flex items-center justify-between gap-3 rounded-control bg-surface-2 px-4 py-3">
        <span className="type-ui min-w-0 truncate text-ink">{file.name}</span>
        <Button size="sm" variant="ghost" onClick={() => setFile(null)}>
          Choose another
        </Button>
      </div>

      {fileError ? (
        <p className="type-body text-loss" role="alert">{fileError}</p>
      ) : (
        <>
          <p className="type-sentence text-ink-2">
            Found {transactions.length} {transactions.length === 1 ? 'trade' : 'trades'} in {symbols} {symbols === 1 ? 'stock' : 'stocks'}.
            {errors.length > 0 && ` ${errors.length} ${errors.length === 1 ? 'row' : 'rows'} can’t be imported.`}
          </p>

          {transactions.length > 0 && (
            <div className="max-h-56 overflow-y-auto rounded-control border border-line">
              <table className="w-full text-left">
                <thead className="sticky top-0 bg-surface">
                  <tr className="border-b border-line">
                    {['Stock', 'Date', 'Shares', 'Price'].map((h) => (
                      <th key={h} scope="col" className="type-label px-3 py-2 text-ink-3">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((t, i) => (
                    <tr key={i} className="border-b border-line last:border-b-0">
                      <td className="type-ui-strong px-3 py-2 text-ink">{displayTicker(t.symbol).ticker}</td>
                      <td className="type-meta px-3 text-ink-2">{formatDateShort(t.date)}</td>
                      <td className="type-ui num px-3 text-ink">{t.type === 'sell' ? '−' : ''}{formatQuantity(t.quantity)}</td>
                      <td className="type-ui num px-3 text-ink">{t.price.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {errors.length > 0 && (
            <ul className="type-meta space-y-1 text-ink-2">
              {errors.map((e) => (
                <li key={e.row}>
                  Row {e.row} ({e.symbol}): {e.message}
                </li>
              ))}
            </ul>
          )}

          {transactions.length > 0 && (
            <>
              <Field label="Import into">{(p) => <Select {...p} value={target} onChange={setTarget} options={options} />}</Field>
              {target === NEW && <Field label="Portfolio name">{(p) => <Input {...p} value={newName} onChange={(e) => setNewName(e.target.value)} />}</Field>}
              <Button variant="primary" size="lg" block loading={busy} onClick={run}>
                Import {transactions.length} {transactions.length === 1 ? 'trade' : 'trades'}
              </Button>
            </>
          )}
        </>
      )}
    </div>
  );
}
