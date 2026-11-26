'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CompanyLogo } from '@/components/finance/company-logo';
import { SymbolSearch } from '@/components/finance/symbol-search';
import { tickerSubtitle } from '@/components/finance/ticker';
import { transactionTitle } from '@/components/finance/transaction-row';
import { useShell, type TransactionRequest } from '@/components/shell/shell-context';
import { Button } from '@/components/ui/button';
import { Field, Input, MoneyInput, Textarea } from '@/components/ui/input';
import { Segmented } from '@/components/ui/segmented';
import { Select } from '@/components/ui/select';
import { ResponsiveSheet } from '@/components/ui/sheet';
import { toast } from '@/components/ui/toast';
import { valueAt } from '@/lib/calc/fx';
import { wouldGoNegative } from '@/lib/calc/ledger';
import { endOfDay } from '@/lib/calc/fx';
import { currencyForSymbol, displayTicker } from '@/lib/currency';
import { useData } from '@/lib/data/context';
import { formatDateShort, parseLocalDate, toISODate } from '@/lib/format';
import { qk } from '@/lib/query/keys';
import { useAddTransactions, useCreatePortfolio, useDeleteTransactions, usePortfolios, useTransactions, useUpdateTransaction } from '@/lib/query/hooks';
import { useScope } from '@/lib/scope';
import type { Transaction, TransactionType } from '@/types/domain';
import { describeDraft, parseNumber, validateTransaction, type DraftErrors } from './validate';

const TYPES: { value: TransactionType; label: string }[] = [
  { value: 'buy', label: 'Buy' },
  { value: 'sell', label: 'Sell' },
  { value: 'dividend', label: 'Dividend' },
];
const ACTION: Record<TransactionType, string> = { buy: 'Add buy', sell: 'Add sell', dividend: 'Add dividend' };

const todayISO = () => toISODate(new Date());

/** Add or edit a transaction (spec §7.9). Bottom sheet on phones, dialog on desktop. */
export function TransactionSheet() {
  const { transaction, lastTransaction } = useShell();
  // The last request stays mounted while the sheet animates closed; each opening gets a fresh form.
  if (!lastTransaction) return null;
  return <TransactionForm key={lastTransaction.key} req={lastTransaction.req} open={transaction !== null} />;
}

function TransactionForm({ req: transaction, open }: { req: TransactionRequest; open: boolean }) {
  const { closeTransaction } = useShell();
  const editing = transaction?.editing;
  const { market, data } = useData();
  const qc = useQueryClient();
  const portfolios = usePortfolios();
  const allTx = useTransactions();
  const { scope } = useScope();
  const add = useAddTransactions();
  const update = useUpdateTransaction();
  const del = useDeleteTransactions();
  const createPortfolio = useCreatePortfolio();

  const [symbol, setSymbol] = useState(editing?.symbol ?? transaction?.symbol ?? '');
  const [name, setName] = useState('');
  const [type, setType] = useState<TransactionType>(editing?.type ?? transaction?.type ?? 'buy');
  const [qty, setQty] = useState(editing ? String(editing.quantity) : '');
  const [price, setPrice] = useState(editing ? String(editing.price) : '');
  const [date, setDate] = useState(editing?.date ?? todayISO());
  const [fees, setFees] = useState(editing?.fees ? String(editing.fees) : '');
  const [notes, setNotes] = useState(editing?.notes ?? '');
  const [showNote, setShowNote] = useState(!!editing?.notes);
  const [chosenPortfolio, setPortfolioId] = useState(editing?.portfolioId ?? (scope !== 'all' ? scope : ''));
  // With no explicit choice, use the portfolio that holds the most of this stock (so "Sell" lands where the shares are).
  const suggested = useMemo(() => {
    const qty = new Map<string, number>();
    for (const t of allTx.data ?? []) {
      if (t.symbol !== symbol || t.type === 'dividend') continue;
      qty.set(t.portfolioId, (qty.get(t.portfolioId) ?? 0) + (t.type === 'buy' ? t.quantity : -t.quantity));
    }
    const best = [...qty.entries()].filter(([, q]) => q > 0).sort((a, b) => b[1] - a[1])[0]?.[0];
    return best ?? portfolios.data?.[0]?.id ?? '';
  }, [allTx.data, symbol, portfolios.data]);
  const portfolioId = chosenPortfolio || suggested;
  const [errors, setErrors] = useState<DraftErrors>({});
  const [saving, setSaving] = useState(false);
  const priceTouched = useRef(!!editing);

  const currency = currencyForSymbol(symbol);
  const held = useMemo(() => {
    const list = (allTx.data ?? []).filter((t) => t.symbol === symbol && t.portfolioId === portfolioId && t.id !== editing?.id && t.date <= date);
    return list.reduce((q, t) => (t.type === 'buy' ? q + t.quantity : t.type === 'sell' ? q - t.quantity : q), 0);
  }, [allTx.data, symbol, portfolioId, editing?.id, date]);

  // Prefill: price from the close on the chosen date; dividend share count from what you held.
  useEffect(() => {
    if (!symbol || priceTouched.current) return;
    let cancelled = false;
    const run = async () => {
      if (type === 'dividend') return;
      if (date === todayISO()) {
        const r = await market.quotes([symbol]).catch(() => null);
        const p = r?.quotes[symbol]?.price;
        if (!cancelled && p && !priceTouched.current) setPrice(p.toFixed(2));
      } else {
        const pts = await market.history(symbol, 'all', parseLocalDate(date).getTime()).catch(() => []);
        const p = valueAt(pts, endOfDay(date)) ?? pts[0]?.v;
        if (!cancelled && p && !priceTouched.current) setPrice(p.toFixed(2));
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [symbol, date, type, market]);

  const title = editing ? 'Edit transaction' : 'Add a transaction';
  if (!symbol) {
    return (
      <ResponsiveSheet open={open} onOpenChange={(o) => !o && closeTransaction()} title={title} size="md">
        <div className="pb-2">
          <SymbolSearch onPick={(s) => { setSymbol(s.symbol); setName(s.name); }} />
        </div>
      </ResponsiveSheet>
    );
  }

  const quantity = qty === '' && type === 'dividend' && held > 0 ? held : parseNumber(qty);
  const draft = { symbol, type, quantity, price: parseNumber(price), date, fees: fees ? parseNumber(fees) : undefined };
  const sentence = describeDraft(draft, currency);
  const multiple = (portfolios.data?.length ?? 0) > 1;

  const submit = async () => {
    const e = validateTransaction(draft, Number.POSITIVE_INFINITY, todayISO());
    if (!e.quantity && draft.type !== 'dividend' && draft.quantity > 0) {
      const portfolioTx = (allTx.data ?? []).filter((t) => t.portfolioId === portfolioId);
      const clash = wouldGoNegative(portfolioTx, draft, editing?.id);
      if (clash) {
        const t = displayTicker(symbol).ticker;
        e.quantity =
          clash.date === date && draft.type === 'sell'
            ? `You hold ${clash.available} shares of ${t} on that date, so you can sell up to ${clash.available}.`
            : `That leaves too few ${t} shares for your sale on ${formatDateShort(clash.date)}.`;
      }
    }
    setErrors(e);
    if (Object.keys(e).length) {
      // Move focus to the first field that needs attention once the errors render.
      requestAnimationFrame(() => document.querySelector<HTMLElement>('#transaction-form [aria-invalid="true"]')?.focus());
      return;
    }
    setSaving(true);
    try {
      let pid = portfolioId;
      if (!pid) pid = (await createPortfolio.mutateAsync({ name: 'My portfolio' })).id;
      const payload = { portfolioId: pid, symbol, type, quantity: draft.quantity, price: draft.price, date, fees: draft.fees ?? 0, notes: notes.trim() || undefined };
      if (editing) {
        await update.mutateAsync({ ...payload, id: editing.id });
        toast('Changes saved');
      } else {
        const added = await add.mutateAsync([payload]);
        const verb = type === 'dividend' ? `dividend from ${displayTicker(symbol).ticker}` : `${type} of ${draft.quantity} ${displayTicker(symbol).ticker}`;
        toast(`Added ${verb}`, {
          action: {
            label: 'Undo',
            onClick: async () => {
              await data.deleteTransactions(added.map((t: Transaction) => t.id));
              await qc.invalidateQueries({ queryKey: qk.transactions });
            },
          },
        });
      }
      closeTransaction();
    } catch {
      /* the mutation already showed an error toast; keep the form open */
    } finally {
      setSaving(false);
    }
  };

  return (
    <ResponsiveSheet
      open={open}
      onOpenChange={(o) => !o && closeTransaction()}
      title={title}
      description={editing ? `Editing ${transactionTitle(editing)}.` : undefined}
      size="md"
      footer={
        <>
      <p className="type-sentence mb-3 min-h-6 text-ink-2" aria-live="polite">
        {sentence}
      </p>

      <div className="flex gap-2">
        {editing && (
          <Button
            variant="ghost"
            className="text-loss"
            onClick={() => {
              del.mutate([editing]);
              closeTransaction();
            }}
          >
            Delete
          </Button>
        )}
        <Button type="submit" form="transaction-form" variant="primary" size="lg" className="flex-1" loading={saving}>
          {editing ? 'Save changes' : ACTION[type]}
        </Button>
      </div>
        </>
      }
    >
    <form
      id="transaction-form"
      className="flex flex-col gap-5 pb-2"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      noValidate
    >
      {!editing && <Segmented label="Type" stretch value={type} onChange={(v) => { setType(v); if (v === 'dividend') { priceTouched.current = false; setPrice(''); } }} options={TYPES} />}

      <div className="flex items-center gap-3 rounded-control bg-surface-2 px-3 py-2.5">
        <CompanyLogo symbol={symbol} size={36} />
        <div className="min-w-0 flex-1">
          <div className="type-ui-strong text-ink">{displayTicker(symbol).ticker}</div>
          <div className="type-meta truncate text-ink-3">{tickerSubtitle(symbol, name) || currency}</div>
        </div>
        {!editing && !transaction?.symbol && (
          <Button size="sm" variant="ghost" onClick={() => { setSymbol(''); priceTouched.current = false; setPrice(''); }}>
            Change
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Shares" error={errors.quantity} hint={type === 'sell' && held > 0 ? `You hold ${held}.` : undefined}>
          {(p) => <MoneyInput {...p} value={qty} onChange={(e) => setQty(e.target.value)} placeholder={type === 'dividend' && held > 0 ? String(held) : '0'} autoFocus={!editing} />}
        </Field>
        <Field label={type === 'dividend' ? 'Paid per share' : 'Price per share'} error={errors.price}>
          {(p) => (
            <MoneyInput
              {...p}
              value={price}
              onChange={(e) => {
                priceTouched.current = true;
                setPrice(e.target.value);
              }}
              unit={currency}
              placeholder="0.00"
            />
          )}
        </Field>
        <Field label="Date" error={errors.date}>
          {(p) => <Input {...p} type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value)} className="num" />}
        </Field>
        <Field label="Fees" error={errors.fees}>
          {(p) => <MoneyInput {...p} value={fees} onChange={(e) => setFees(e.target.value)} unit={currency} placeholder="0.00" />}
        </Field>
      </div>

      {multiple && (
        <Field label="Portfolio">
          {(p) => <Select {...p} value={portfolioId} onChange={setPortfolioId} options={(portfolios.data ?? []).map((x) => ({ value: x.id, label: x.name }))} />}
        </Field>
      )}

      {showNote ? (
        <Field label="Note">{(p) => <Textarea {...p} rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Why you made this trade" />}</Field>
      ) : (
        <Button variant="link" className="self-start" onClick={() => setShowNote(true)}>
          Add a note
        </Button>
      )}

    </form>
    </ResponsiveSheet>
  );
}
