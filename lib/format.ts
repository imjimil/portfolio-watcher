/**
 * Number and money formatting for the whole app (spec §5.2).
 * Minus is U+2212, deltas carry a sign, percentages use 2 decimals below 100% and 1 at or above.
 */

const LOCALE = 'en-US';
const MINUS = '−';
const EMPTY = '—';

const moneyCache = new Map<string, Intl.NumberFormat>();
function moneyFormatter(currency: string, compact: boolean): Intl.NumberFormat {
  const key = `${currency}|${compact}`;
  let f = moneyCache.get(key);
  if (!f) {
    f = new Intl.NumberFormat(LOCALE, {
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol',
      ...(compact
        ? { notation: 'compact', maximumFractionDigits: 2 }
        : { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    });
    moneyCache.set(key, f);
  }
  return f;
}

export interface MoneyOptions {
  /** Always show + or − */
  sign?: boolean;
  compact?: boolean;
  /** Append the ISO code, e.g. "$1,234.50 USD" */
  code?: boolean;
}

export function formatMoney(amount: number, currency: string, opts: MoneyOptions = {}): string {
  if (!Number.isFinite(amount)) return EMPTY;
  const body = moneyFormatter(currency, !!opts.compact).format(Math.abs(amount));
  const negative = amount < 0 && body.replace(/[^1-9]/g, '') !== '';
  const prefix = negative ? MINUS : opts.sign ? '+' : '';
  return `${prefix}${body}${opts.code ? ` ${currency}` : ''}`;
}

export function splitMoney(amount: number, currency: string): { whole: string; fraction: string } {
  const s = formatMoney(amount, currency);
  const i = s.lastIndexOf('.');
  return i === -1 ? { whole: s, fraction: '' } : { whole: s.slice(0, i), fraction: s.slice(i) };
}

const pctCache = new Map<number, Intl.NumberFormat>();
function pctFormatter(digits: number) {
  let f = pctCache.get(digits);
  if (!f) {
    f = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: digits, maximumFractionDigits: digits });
    pctCache.set(digits, f);
  }
  return f;
}

export function formatPercent(pct: number, opts: { sign?: boolean } = {}): string {
  if (!Number.isFinite(pct)) return EMPTY;
  const abs = Math.abs(pct);
  const digits = abs >= 100 ? 1 : 2;
  const prefix = pct < 0 ? MINUS : opts.sign ? '+' : '';
  return `${prefix}${pctFormatter(digits).format(abs)}%`;
}

const qtyFormatter = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 6 });
export function formatQuantity(q: number): string {
  if (!Number.isFinite(q)) return EMPTY;
  return qtyFormatter.format(q).replace('-', MINUS);
}

export function formatNumber(n: number, digits = 2): string {
  if (!Number.isFinite(n)) return EMPTY;
  const s = pctFormatter(digits).format(Math.abs(n));
  return n < 0 ? `${MINUS}${s}` : s;
}

export function formatCompact(n: number): string {
  if (!Number.isFinite(n)) return EMPTY;
  return new Intl.NumberFormat(LOCALE, { notation: 'compact', maximumFractionDigits: 2 }).format(n);
}

/** Parse a YYYY-MM-DD string as a local calendar date (avoids the UTC shift of `new Date(str)`). */
export function parseLocalDate(date: string): Date {
  const [y, m, d] = date.slice(0, 10).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const shortDate = new Intl.DateTimeFormat(LOCALE, { month: 'short', day: 'numeric', year: 'numeric' });
export function formatDateShort(date: string): string {
  return shortDate.format(parseLocalDate(date));
}

const timeFmt = new Intl.DateTimeFormat(LOCALE, { hour: 'numeric', minute: '2-digit' });
export function formatTime(iso: string | number | Date): string {
  return timeFmt.format(new Date(iso));
}
