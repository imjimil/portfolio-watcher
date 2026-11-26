/**
 * Deterministic synthetic market for demo mode. Every series is a seeded random walk that passes through a fixed
 * anchor price on REF_DATE and keeps walking forward one step per weekday, so the demo moves day to day but is
 * reproducible. Nothing here is real market data; the UI labels it "Sample portfolio".
 */
import { currencyForSymbol } from '@/lib/currency';
import { parseLocalDate, toISODate } from '@/lib/format';
import type { MarketState, PricePoint, Quote, Range } from '@/types/domain';

const ORIGIN = '2021-01-04';
const REF_DATE = '2026-11-24';

interface Spec {
  price: number;
  name: string;
  vol?: number;
  drift?: number;
}

export const SPECS: Record<string, Spec> = {
  'SHOP.TO': { price: 189.67, name: 'Shopify Inc.', vol: 0.028, drift: 0.0009 },
  'RY.TO': { price: 205.4, name: 'Royal Bank of Canada', vol: 0.01, drift: 0.0004 },
  'ENB.TO': { price: 66.1, name: 'Enbridge Inc.', vol: 0.011, drift: 0.0002 },
  MSFT: { price: 483.16, name: 'Microsoft Corporation', vol: 0.015, drift: 0.0006 },
  'HPS-A.TO': { price: 171.39, name: 'Hammond Power Solutions Inc.', vol: 0.03, drift: 0.0016 },
  'ATZ.TO': { price: 98.5, name: 'Aritzia Inc.', vol: 0.022, drift: 0.0008 },
  'AMD.NE': { price: 41.2, name: 'Advanced Micro Devices CDR', vol: 0.026, drift: 0.0006 },
  SOFI: { price: 13.07, name: 'SoFi Technologies, Inc.', vol: 0.032, drift: 0.0005 },
  COST: { price: 905.3, name: 'Costco Wholesale Corporation', vol: 0.012, drift: 0.0006 },
  NVDA: { price: 182.41, name: 'NVIDIA Corporation', vol: 0.03, drift: 0.0015 },
  HD: { price: 354.61, name: 'The Home Depot, Inc.', vol: 0.013 },
  LLY: { price: 812.0, name: 'Eli Lilly and Company', vol: 0.018, drift: 0.0008 },
  'CNQ.TO': { price: 44.8, name: 'Canadian Natural Resources Limited', vol: 0.017 },
  'TD.TO': { price: 98.1, name: 'The Toronto-Dominion Bank', vol: 0.011 },
  AAPL: { price: 268.4, name: 'Apple Inc.', vol: 0.015, drift: 0.0005 },
  JPM: { price: 298, name: 'JPMorgan Chase & Co.', vol: 0.013 },
  V: { price: 342, name: 'Visa Inc.', vol: 0.011 },
  AMZN: { price: 228, name: 'Amazon.com, Inc.', vol: 0.018 },
  UNH: { price: 330, name: 'UnitedHealth Group Incorporated', vol: 0.017 },
  JNJ: { price: 196, name: 'Johnson & Johnson', vol: 0.009 },
  ABBV: { price: 222, name: 'AbbVie Inc.', vol: 0.012 },
  CAT: { price: 520, name: 'Caterpillar Inc.', vol: 0.016 },
  GE: { price: 290, name: 'GE Aerospace', vol: 0.018 },
  'CP.TO': { price: 104, name: 'Canadian Pacific Kansas City Limited', vol: 0.012 },
  'WSP.TO': { price: 268, name: 'WSP Global Inc.', vol: 0.013 },
  XOM: { price: 118, name: 'Exxon Mobil Corporation', vol: 0.014 },
  CVX: { price: 152, name: 'Chevron Corporation', vol: 0.014 },
  '^GSPC': { price: 6720, name: 'S&P 500', vol: 0.009, drift: 0.0004 },
  '^IXIC': { price: 22800, name: 'Nasdaq Composite', vol: 0.012, drift: 0.0005 },
  '^DJI': { price: 46900, name: 'Dow Jones Industrial Average', vol: 0.008 },
  '^GSPTSE': { price: 30200, name: 'S&P/TSX Composite', vol: 0.007, drift: 0.0003 },
  '^FTSE': { price: 9600, name: 'FTSE 100', vol: 0.007 },
  '^GDAXI': { price: 23900, name: 'DAX', vol: 0.009 },
  '^FCHI': { price: 8100, name: 'CAC 40', vol: 0.009 },
  '^N225': { price: 49000, name: 'Nikkei 225', vol: 0.011 },
  '^HSI': { price: 25800, name: 'Hang Seng', vol: 0.013 },
  '^AXJO': { price: 8700, name: 'S&P/ASX 200', vol: 0.007 },
  '^NSEI': { price: 25900, name: 'Nifty 50', vol: 0.008 },
  'ES=F': { price: 6740, name: 'S&P 500 futures', vol: 0.009 },
  'NQ=F': { price: 25000, name: 'Nasdaq 100 futures', vol: 0.012 },
  'GC=F': { price: 4050, name: 'Gold', vol: 0.01 },
  'CL=F': { price: 59.8, name: 'Crude oil (WTI)', vol: 0.02 },
  'NG=F': { price: 4.4, name: 'Natural gas', vol: 0.035 },
  'CAD=X': { price: 1.402, name: 'USD/CAD', vol: 0.003, drift: 0.00004 },
  'EURUSD=X': { price: 1.158, name: 'EUR/USD', vol: 0.004 },
  'JPY=X': { price: 156.2, name: 'USD/JPY', vol: 0.005 },
  '^TNX': { price: 4.08, name: 'US 10-year yield', vol: 0.015 },
};

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gauss(r: () => number) {
  const u = Math.max(r(), 1e-12);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}

export function specFor(symbol: string): Spec {
  const known = SPECS[symbol];
  if (known) return known;
  const h = hash(symbol);
  return { price: 20 + (h % 28000) / 100, name: symbol, vol: 0.018 };
}

const isWeekday = (d: Date) => d.getDay() !== 0 && d.getDay() !== 6;

/** Market clock in Toronto time (no holiday calendar). */
function torontoParts(now: Date) {
  const f = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Toronto',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    weekday: 'short',
  });
  const p = Object.fromEntries(f.formatToParts(now).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, minutes: (Number(p.hour) % 24) * 60 + Number(p.minute), weekday: p.weekday };
}

const OPEN = 9 * 60 + 30;
const CLOSE = 16 * 60;

export function demoMarketState(now = new Date()): MarketState {
  const t = torontoParts(now);
  if (t.weekday === 'Sat' || t.weekday === 'Sun') return 'closed';
  if (t.minutes >= OPEN && t.minutes < CLOSE) return 'open';
  if (t.minutes >= 4 * 60 && t.minutes < OPEN) return 'pre';
  if (t.minutes >= CLOSE && t.minutes < 20 * 60) return 'post';
  return 'closed';
}

/** The trading session the demo is "in": today once the market has opened, else the previous weekday. */
export function sessionDate(now = new Date()): string {
  const t = torontoParts(now);
  const d = parseLocalDate(t.date);
  if (!(t.weekday !== 'Sat' && t.weekday !== 'Sun' && t.minutes >= OPEN)) {
    do d.setDate(d.getDate() - 1);
    while (!isWeekday(d));
  }
  return toISODate(d);
}

const closeTime = (date: string) => parseLocalDate(date).getTime() + 16 * 3_600_000;
const cache = new Map<string, { dates: string[]; values: number[] }>();

/** Daily closes from ORIGIN through `until` (inclusive), anchored at REF_DATE. */
function daily(symbol: string, until: string) {
  const key = `${symbol}|${until}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const spec = specFor(symbol);
  const r = rng(hash(symbol));
  const dates: string[] = [];
  const logs: number[] = [];
  const d = parseLocalDate(ORIGIN);
  const end = parseLocalDate(until).getTime();
  let x = 0;
  let refIndex = -1;
  while (d.getTime() <= end) {
    if (isWeekday(d)) {
      x += (spec.drift ?? 0.0003) + (spec.vol ?? 0.015) * gauss(r);
      const iso = toISODate(d);
      dates.push(iso);
      logs.push(x);
      if (iso === REF_DATE) refIndex = logs.length - 1;
    }
    d.setDate(d.getDate() + 1);
  }
  const ref = refIndex >= 0 ? logs[refIndex] : logs[logs.length - 1];
  const values = logs.map((l) => Math.round(spec.price * Math.exp(l - ref) * 10000) / 10000);
  const out = { dates, values };
  cache.set(key, out);
  return out;
}

function intradayFor(symbol: string, date: string, prev: number, close: number, untilMinutes = CLOSE): PricePoint[] {
  const r = rng(hash(`${symbol}|${date}`));
  const steps = 78;
  const vol = (specFor(symbol).vol ?? 0.015) / Math.sqrt(steps);
  const w: number[] = [0];
  for (let i = 1; i <= steps; i++) w.push(w[i - 1] + vol * gauss(r));
  const base = parseLocalDate(date).getTime();
  const pts: PricePoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const minutes = OPEN + i * 5;
    if (minutes > untilMinutes) break;
    const frac = i / steps;
    const bridge = w[i] - frac * w[steps];
    const v = prev * Math.exp(Math.log(close / prev) * frac + bridge);
    pts.push({ t: base + minutes * 60_000, v: Math.round(v * 10000) / 10000 });
  }
  return pts;
}

export function demoQuote(symbol: string, now = new Date()): { quote: Quote; intraday: PricePoint[] } {
  const session = sessionDate(now);
  const { dates, values } = daily(symbol, session);
  const i = dates.length - 1;
  const close = values[i];
  const prev = values[Math.max(0, i - 1)];
  const state = demoMarketState(now);
  const t = torontoParts(now);
  const live = state === 'open' && t.date === session;
  const intraday = intradayFor(symbol, session, prev, close, live ? t.minutes : CLOSE);
  const price = live ? intraday[intraday.length - 1]?.v ?? prev : close;
  const spec = specFor(symbol);
  const lookback = values.slice(-252);
  return {
    quote: {
      symbol,
      name: spec.name,
      price,
      previousClose: prev,
      currency: currencyForSymbol(symbol),
      exchange: /\.(TO|V|NE)$/.test(symbol) ? 'Toronto' : symbol.startsWith('^') || symbol.includes('=') ? undefined : 'NASDAQ',
      marketState: state,
      asOf: new Date(live ? now : closeTime(session)).toISOString(),
      dayHigh: Math.max(...intraday.map((p) => p.v), price),
      dayLow: Math.min(...intraday.map((p) => p.v), price),
      high52: Math.max(...lookback),
      low52: Math.min(...lookback),
      volume: 400_000 + (hash(`${symbol}${session}`) % 9_000_000),
    },
    intraday,
  };
}

/** Close on or before a date. Used to price the demo's own transactions consistently with its charts. */
export function demoCloseOn(symbol: string, date: string): number {
  const { dates, values } = daily(symbol, date);
  return values[dates.length - 1];
}

const DAY = 86_400_000;

export function demoHistory(symbol: string, range: Range, since?: number, now = new Date()): PricePoint[] {
  const session = sessionDate(now);
  if (range === '1d') return demoQuote(symbol, now).intraday;
  const { dates, values } = daily(symbol, session);
  if (range === '1w') {
    const out: PricePoint[] = [];
    for (let k = Math.max(1, dates.length - 5); k < dates.length; k++) {
      intradayFor(symbol, dates[k], values[k - 1], values[k]).forEach((p, j) => j % 6 === 0 && out.push(p));
    }
    const q = demoQuote(symbol, now);
    out.push(...q.intraday.filter((_, j) => j % 6 === 0));
    return out;
  }
  const end = closeTime(session);
  const start =
    range === '1m'
      ? end - 31 * DAY
      : range === '6m'
        ? end - 183 * DAY
        : range === '1y'
          ? end - 366 * DAY
          : range === 'ytd'
            ? new Date(parseLocalDate(session).getFullYear(), 0, 1).getTime()
            : (since ?? parseLocalDate(ORIGIN).getTime()) - 7 * DAY;
  const pts: PricePoint[] = [];
  dates.forEach((d, k) => {
    const t = closeTime(d);
    if (t >= start) pts.push({ t, v: values[k] });
  });
  if (range === 'all' && pts.length > 400) return pts.filter((_, k) => k % 5 === 0 || k === pts.length - 1);
  return pts;
}

export function demoFxDaily(pair: string, now = new Date()): PricePoint[] {
  const session = sessionDate(now);
  const { dates, values } = daily(pair, session);
  return dates.map((d, k) => ({ t: closeTime(d), v: values[k] }));
}
