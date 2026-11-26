'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, MoneyInput, Textarea } from '@/components/ui/input';
import { Segmented } from '@/components/ui/segmented';
import { ResponsiveSheet } from '@/components/ui/sheet';
import { toast } from '@/components/ui/toast';
import { displayTicker } from '@/lib/currency';
import { formatMoney } from '@/lib/format';
import { useAlertMutations, useWatchlist, useWatchlistMutations } from '@/lib/query/hooks';
import type { Alert, AlertType, WatchlistItem } from '@/types/domain';

export interface StockRef {
  symbol: string;
  name: string;
  price?: number;
  currency: string;
}

const parse = (s: string) => {
  const n = Number(s.replace(/[,\s$]/g, ''));
  return Number.isFinite(n) ? n : NaN;
};

function useWatchItem(symbol: string): WatchlistItem | undefined {
  return useWatchlist().data?.find((w) => w.symbol === symbol);
}

export function TargetSheet({ stock, open, onOpenChange }: { stock: StockRef; open: boolean; onOpenChange: (o: boolean) => void }) {
  const item = useWatchItem(stock.symbol);
  const { upsert } = useWatchlistMutations();
  const [value, setValue] = useState(item?.targetPrice?.toString() ?? '');
  const [error, setError] = useState<string | null>(null);
  const { ticker } = displayTicker(stock.symbol);

  const save = (target: number | undefined) => {
    upsert.mutate({
      symbol: stock.symbol,
      name: stock.name,
      addedAt: item?.addedAt ?? new Date().toISOString(),
      priceWhenAdded: item?.priceWhenAdded ?? stock.price,
      category: item?.category,
      notes: item?.notes,
      targetPrice: target,
    });
    toast(target === undefined ? `Removed the target for ${ticker}` : `Target for ${ticker} set to ${formatMoney(target, stock.currency)}`);
    onOpenChange(false);
  };

  return (
    <ResponsiveSheet
      open={open}
      onOpenChange={(o) => {
        if (o) setValue(item?.targetPrice?.toString() ?? '');
        setError(null);
        onOpenChange(o);
      }}
      title={`Target for ${ticker}`}
      description={stock.price ? `Now ${formatMoney(stock.price, stock.currency)}` : undefined}
      size="sm"
      footer={
        <div className="flex gap-2">
          {item?.targetPrice !== undefined && (
            <Button variant="ghost" onClick={() => save(undefined)}>
              Remove target
            </Button>
          )}
          <Button
            variant="primary"
            className="flex-1"
            onClick={() => {
              const n = parse(value);
              if (!(n > 0)) return setError('Enter a price above zero.');
              save(n);
            }}
          >
            Save target
          </Button>
        </div>
      }
    >
      <Field label="Target price" error={error} hint={item ? undefined : `${ticker} will be added to your watchlist.`}>
        {(p) => <MoneyInput {...p} autoFocus value={value} onChange={(e) => setValue(e.target.value)} unit={stock.currency} placeholder="0.00" />}
      </Field>
    </ResponsiveSheet>
  );
}

const ALERT_TYPES: { value: AlertType; label: string }[] = [
  { value: 'price_above', label: 'Rises above' },
  { value: 'price_below', label: 'Falls below' },
  { value: 'change_percent', label: 'Moves in a day' },
];

export function AlertSheet({
  stock,
  open,
  onOpenChange,
  editing,
}: {
  stock: StockRef;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing?: Alert;
}) {
  const { upsert } = useAlertMutations();
  const [type, setType] = useState<AlertType>(editing?.type ?? 'price_above');
  const [value, setValue] = useState(editing?.value.toString() ?? '');
  const [error, setError] = useState<string | null>(null);
  const { ticker } = displayTicker(stock.symbol);

  return (
    <ResponsiveSheet
      open={open}
      onOpenChange={(o) => {
        if (o) {
          setType(editing?.type ?? 'price_above');
          setValue(editing?.value.toString() ?? '');
        }
        setError(null);
        onOpenChange(o);
      }}
      title={editing ? `Edit alert for ${ticker}` : `Alert for ${ticker}`}
      description="Alerts show in the app when the price you set is reached."
      size="sm"
      footer={
        <Button
          variant="primary"
          block
          onClick={() => {
            const n = parse(value);
            if (!(n > 0)) return setError(type === 'change_percent' ? 'Enter a percentage above zero.' : 'Enter a price above zero.');
            upsert.mutate({ id: editing?.id, symbol: stock.symbol, type, value: n, isActive: true, triggered: false });
            toast(editing ? 'Alert updated' : `Alert added for ${ticker}`);
            onOpenChange(false);
          }}
        >
          {editing ? 'Save alert' : 'Add alert'}
        </Button>
      }
    >
      <div className="flex flex-col gap-5 pt-1">
        <Segmented label="When the price" stretch value={type} onChange={setType} options={ALERT_TYPES} />
        <Field label={type === 'change_percent' ? 'Daily move of at least' : 'Price'} error={error}>
          {(p) => (
            <MoneyInput {...p} value={value} onChange={(e) => setValue(e.target.value)} unit={type === 'change_percent' ? '%' : stock.currency} placeholder="0.00" />
          )}
        </Field>
      </div>
    </ResponsiveSheet>
  );
}

export function NoteSheet({ stock, open, onOpenChange }: { stock: StockRef; open: boolean; onOpenChange: (o: boolean) => void }) {
  const item = useWatchItem(stock.symbol);
  const { upsert } = useWatchlistMutations();
  const [text, setText] = useState(item?.notes ?? '');
  const { ticker } = displayTicker(stock.symbol);
  return (
    <ResponsiveSheet
      open={open}
      onOpenChange={(o) => {
        if (o) setText(item?.notes ?? '');
        onOpenChange(o);
      }}
      title={`Note on ${ticker}`}
      size="sm"
      footer={
        <Button
          variant="primary"
          block
          onClick={() => {
            upsert.mutate({
              symbol: stock.symbol,
              name: stock.name,
              addedAt: item?.addedAt ?? new Date().toISOString(),
              priceWhenAdded: item?.priceWhenAdded ?? stock.price,
              targetPrice: item?.targetPrice,
              category: item?.category,
              notes: text.trim() || undefined,
            });
            toast('Note saved');
            onOpenChange(false);
          }}
        >
          Save note
        </Button>
      }
    >
      <Field label="Note" hint={item ? undefined : `${ticker} will be added to your watchlist so the note has a home.`}>
        {(p) => <Textarea {...p} autoFocus rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder="Why you're watching, what would change your mind…" />}
      </Field>
    </ResponsiveSheet>
  );
}
