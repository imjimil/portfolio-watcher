'use client';

import Link from 'next/link';
import { Suspense, useMemo } from 'react';
import { RangeBar } from '@/components/charts/range-bar';
import { HoldingRow } from '@/components/finance/holding-row';
import { LedgerLine, useRememberedRange } from '@/components/finance/ledger-line';
import { Delta } from '@/components/finance/money';
import { Wordmark } from '@/components/shell/rail';
import { ListGroup } from '@/components/ui/list';
import { Skeleton } from '@/components/ui/skeleton';
import { periodChange } from '@/lib/calc/series';
import { displayTicker } from '@/lib/currency';
import { DataProvider } from '@/lib/data/context';
import { formatMoney, formatPercent } from '@/lib/format';
import { usePortfolioSeries, useQuotes, useWatchlist } from '@/lib/query/hooks';
import { summarySentence } from '@/lib/summary';

const cta =
  'pressable inline-flex h-12 items-center justify-center rounded-control px-5 text-base font-semibold outline-offset-4';

function SampleLedger() {
  const [range, setRange] = useRememberedRange('pw-landing-range', '6m');
  const { status, points, view } = usePortfolioSeries(range);
  const chart = useMemo(() => points.map((p) => ({ t: p.t, v: p.value })), [points]);
  const delta = points.length > 1 ? (() => { const c = periodChange(points); return { amount: c.gain, pct: c.pct }; })() : null;
  const ready = status === 'ready' && view.summary;
  return (
    <LedgerLine
      ariaSubject="Sample portfolio value"
      sentence={ready ? summarySentence({ summary: view.summary!, holdings: view.holdings, marketOpen: view.marketOpen, empty: false, lastClose: { weekday: 'Friday' } }) : ''}
      amount={ready ? view.summary!.value : null}
      currency={view.base}
      delta={delta}
      range={range}
      onRangeChange={setRange}
      points={chart}
      chartLoading={!ready || chart.length < 2}
      baseline={chart[0]?.v}
      deltaAt={(i) => {
        const c = periodChange(points, i);
        return { amount: c.gain, pct: c.pct };
      }}
      chartHeight={180}
    />
  );
}

function HoldingsExcerpt() {
  const { view } = usePortfolioSeries('1d');
  if (view.status !== 'ready' || !view.base) return <Skeleton className="h-72 w-full rounded-group" />;
  const usd = view.fx?.current.USD;
  return (
    <div>
      <ListGroup label="Sample holdings">
        {view.holdings.slice(0, 4).map((h) => (
          <HoldingRow key={h.symbol} h={h} base={view.base!} metric="total" />
        ))}
      </ListGroup>
      {usd && <p className="type-meta mt-3 px-1 text-ink-3">US holdings converted at {usd.toFixed(4)} USD/CAD. Each one keeps its own currency.</p>}
    </div>
  );
}

function WatchExcerpt() {
  const watch = useWatchlist();
  const targets = (watch.data ?? []).filter((w) => w.targetPrice !== undefined).slice(0, 2);
  const quotes = useQuotes(targets.map((t) => t.symbol));
  if (!quotes.data) return <Skeleton className="h-40 w-full rounded-group" />;
  return (
    <ul className="overflow-hidden rounded-group bg-surface">
      {targets.map((w) => {
        const q = quotes.data.quotes[w.symbol];
        if (!q) return null;
        const change = ((q.price - q.previousClose) / q.previousClose) * 100;
        const away = ((w.targetPrice! - q.price) / q.price) * 100;
        return (
          <li key={w.symbol} className="border-b border-line px-4 py-4 last:border-b-0">
            <div className="flex items-baseline justify-between">
              <span className="type-ui-strong text-ink">{displayTicker(w.symbol).ticker}</span>
              <span className="type-ui num text-ink">
                {formatMoney(q.price, q.currency)} <Delta pct={change} className="ml-1" />
              </span>
            </div>
            <RangeBar className="mt-2" low={Math.min(w.priceWhenAdded ?? q.price, q.price)} high={Math.max(w.targetPrice!, q.price)} value={q.price} marks={[{ value: w.targetPrice!, label: 'Target' }]} />
            <p className="type-meta mt-1 text-ink-3">
              {formatPercent(Math.abs(away))} to your target of {formatMoney(w.targetPrice!, q.currency)}.
            </p>
          </li>
        );
      })}
    </ul>
  );
}

const CSV_ROWS = [
  ['SHOP', 'Mar 14, 2023', '10', '98.40'],
  ['RY', 'Jun 20, 2022', '15', '121.50'],
  ['SOFI', 'Jan 16, 2024', '120', '7.25'],
];

function Feature({ title, body, children, flip }: { title: string; body: React.ReactNode; children: React.ReactNode; flip?: boolean }) {
  return (
    <section className="grid items-center gap-8 py-14 md:grid-cols-2 md:gap-14 md:py-20">
      <div className={flip ? 'md:order-2' : undefined}>
        <h2 className="type-title max-w-[18ch]">{title}</h2>
        <div className="type-sentence mt-4 max-w-[46ch] text-ink-2">{body}</div>
      </div>
      <div className={flip ? 'md:order-1' : undefined}>{children}</div>
    </section>
  );
}

export function Landing() {
  return (
    <DataProvider demo>
      <div className="bg-canvas">
        <div className="bg-field text-on-field">
          <header className="mx-auto flex h-16 max-w-[1180px] items-center justify-between px-5 pt-[env(safe-area-inset-top)] md:px-10">
            <Wordmark className="whitespace-nowrap text-on-field" />
            <nav className="flex items-center gap-1 sm:gap-3" aria-label="Account">
              <Link href="/login" className="type-ui whitespace-nowrap rounded-control px-3 py-2 text-on-field-2 hover:text-on-field">
                Sign in
              </Link>
              <Link href="/signup" className="type-ui whitespace-nowrap rounded-control bg-on-field px-3.5 py-2 font-semibold text-field">
                <span className="sm:hidden">Sign up</span>
                <span className="hidden sm:inline">Create an account</span>
              </Link>
            </nav>
          </header>

          <section className="mx-auto grid max-w-[1180px] items-center gap-10 px-5 pb-16 pt-10 md:px-10 md:pb-24 md:pt-16 lg:grid-cols-[1fr_520px] lg:gap-16">
            <div className="reveal">
              <h1 className="font-serif text-[2.75rem] leading-[1.05] font-[440] tracking-[-0.02em] [font-variation-settings:'opsz'_72] md:text-[4rem]">
                Your portfolio, kept in order.
              </h1>
              <p className="type-sentence mt-5 max-w-[42ch] text-on-field-2 md:text-[1.25rem] md:leading-8">
                Portfolio Watcher rebuilds your holdings from your own trades, prices them through the day, and tells you plainly how
                you&apos;re doing, across every account and currency.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/signup" className={`${cta} bg-on-field text-field`}>
                  Create a free account
                </Link>
                <Link href="/demo" className={`${cta} border border-on-field/35 text-on-field hover:bg-on-field/10`}>
                  Try it with sample data
                </Link>
              </div>
              <p className="type-meta mt-4 text-on-field-2">No card, no trial clock. The sample needs no account at all.</p>
            </div>

            <div className="reveal">
              <div className="rounded-[28px] bg-canvas p-5 text-ink shadow-[0_30px_80px_-30px_oklch(0.15_0.05_262/0.6)] md:p-7">
                <div className="mb-3 flex items-center justify-between">
                  <span className="type-label rounded-full bg-accent-soft px-2.5 py-1 text-accent">Sample portfolio</span>
                  <span className="type-meta text-ink-3">Drag across the chart</span>
                </div>
                <Suspense fallback={<Skeleton className="h-[360px] w-full" />}>
                  <SampleLedger />
                </Suspense>
              </div>
            </div>
          </section>
        </div>

        <main className="mx-auto max-w-[1180px] px-5 md:px-10">
          <Suspense fallback={null}>
            <Feature
              title="Every account, one honest number"
              body={
                <>
                  <p>Keep a TFSA, an RRSP and a taxable account apart, then see them together. Canadian and US holdings each stay in their own currency, and totals convert at the rate on each trade date.</p>
                  <p className="mt-3">Returns count price gains, sales and dividends, so the number matches what actually happened to your money.</p>
                </>
              }
            >
              <HoldingsExcerpt />
            </Feature>

            <Feature
              flip
              title="Bring your history with you"
              body="Export your portfolio from Yahoo Finance and import the file. You’ll see exactly what will come in, and why any row can’t, before anything is saved."
            >
              <div className="overflow-hidden rounded-group bg-surface">
                <p className="type-sentence border-b border-line px-4 py-3 text-ink-2">Found 3 trades in 3 stocks.</p>
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-line">
                      {['Stock', 'Date', 'Shares', 'Price'].map((h) => (
                        <th key={h} scope="col" className="type-label px-4 py-2 text-ink-3">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {CSV_ROWS.map((r) => (
                      <tr key={r[0]} className="border-b border-line last:border-b-0">
                        <td className="type-ui-strong px-4 py-2.5 text-ink">{r[0]}</td>
                        <td className="type-meta px-4 text-ink-2">{r[1]}</td>
                        <td className="type-ui num px-4 text-ink">{r[2]}</td>
                        <td className="type-ui num px-4 text-ink">{r[3]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Feature>

            <Feature
              title="Watch with a target in mind"
              body="Add the stocks you’re considering, set the price that would make you act, and see how far away it is. Alerts show up in the app when a price crosses the line."
            >
              <WatchExcerpt />
            </Feature>

            <section className="border-t border-line py-14 md:py-20">
              <h2 className="type-title max-w-[22ch]">Made for the phone in your pocket</h2>
              <p className="type-sentence mt-4 max-w-[52ch] text-ink-2">Install it like an app and it opens straight to your portfolio, full screen, in light or dark.</p>
              <ul className="mt-6 grid gap-3 md:grid-cols-3">
                {[
                  ['On iPhone', 'Open it in Safari, tap Share, then Add to Home Screen.'],
                  ['On Android', 'Open it in Chrome, tap the menu, then Install app.'],
                  ['On a computer', 'Use it in any browser. Press ⌘K or Ctrl+K to find a stock.'],
                ].map(([t, d]) => (
                  <li key={t} className="rounded-group bg-surface p-5">
                    <p className="type-ui-strong text-ink">{t}</p>
                    <p className="type-meta mt-1 text-ink-2">{d}</p>
                  </li>
                ))}
              </ul>
            </section>

            <section className="mb-16 rounded-[28px] bg-field px-6 py-12 text-center text-on-field md:py-16">
              <h2 className="font-serif text-[2rem] leading-tight font-[460] [font-variation-settings:'opsz'_48] md:text-[2.5rem]">Start with one holding.</h2>
              <p className="type-sentence mx-auto mt-3 max-w-[40ch] text-on-field-2">It takes about a minute, and your numbers fill in on their own.</p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Link href="/signup" className={`${cta} bg-on-field text-field`}>
                  Create a free account
                </Link>
                <Link href="/demo" className={`${cta} border border-on-field/35 text-on-field hover:bg-on-field/10`}>
                  Try the sample first
                </Link>
              </div>
            </section>
          </Suspense>
        </main>

        <footer className="border-t border-line">
          <div className="mx-auto flex max-w-[1180px] flex-col gap-3 px-5 py-8 md:flex-row md:items-center md:justify-between md:px-10">
            <Wordmark className="text-[1.0625rem]" />
            <p className="type-meta max-w-[60ch] text-ink-3">
              Prices come from Yahoo Finance and can be delayed. Portfolio Watcher shows your own records and isn&apos;t investment advice.
            </p>
          </div>
        </footer>
      </div>
    </DataProvider>
  );
}
