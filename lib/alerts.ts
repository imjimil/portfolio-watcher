import type { Alert, Quote } from '@/types/domain';

/** Active, not-yet-triggered alerts whose condition the latest quote meets. */
export function evaluateAlerts(alerts: Alert[], quotes: Record<string, Quote>): { triggered: Alert[] } {
  const triggered = alerts.filter((a) => {
    if (!a.isActive || a.triggered) return false;
    const q = quotes[a.symbol];
    if (!q || !Number.isFinite(q.price)) return false;
    switch (a.type) {
      case 'price_above':
        return q.price >= a.value;
      case 'price_below':
        return q.price <= a.value;
      case 'change_percent':
        return q.previousClose > 0 && Math.abs(((q.price - q.previousClose) / q.previousClose) * 100) >= Math.abs(a.value);
    }
  });
  return { triggered };
}

export function describeAlert(a: Pick<Alert, 'type' | 'value'>, formatPrice: (n: number) => string): string {
  if (a.type === 'price_above') return `Above ${formatPrice(a.value)}`;
  if (a.type === 'price_below') return `Below ${formatPrice(a.value)}`;
  return `Moves ${a.value}% in a day`;
}
