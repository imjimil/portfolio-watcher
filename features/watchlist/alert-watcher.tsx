'use client';

import { useEffect, useMemo, useRef } from 'react';
import { toast } from '@/components/ui/toast';
import { describeAlert, evaluateAlerts } from '@/lib/alerts';
import { currencyForSymbol, displayTicker } from '@/lib/currency';
import { formatMoney } from '@/lib/format';
import { useAlertMutations, useAlerts, useQuotes } from '@/lib/query/hooks';

/** Checks active alerts whenever prices refresh; a met alert is marked once and announced with a toast. */
export function AlertWatcher() {
  const alerts = useAlerts();
  const symbols = useMemo(() => [...new Set((alerts.data ?? []).filter((a) => a.isActive && !a.triggered).map((a) => a.symbol))], [alerts.data]);
  const quotes = useQuotes(symbols);
  const { upsert } = useAlertMutations();
  const announced = useRef(new Set<string>());

  useEffect(() => {
    if (!alerts.data || !quotes.data) return;
    const { triggered } = evaluateAlerts(alerts.data, quotes.data.quotes);
    for (const a of triggered) {
      if (announced.current.has(a.id)) continue;
      announced.current.add(a.id);
      upsert.mutate({ ...a, triggered: true });
      const c = quotes.data.quotes[a.symbol]?.currency ?? currencyForSymbol(a.symbol);
      toast(`${displayTicker(a.symbol).ticker} alert met: ${describeAlert(a, (n) => formatMoney(n, c)).toLowerCase()}`, { duration: 8000 });
    }
  }, [alerts.data, quotes.data, upsert]);

  return null;
}
