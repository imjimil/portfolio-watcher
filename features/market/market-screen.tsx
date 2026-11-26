'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
import { Sparkline } from '@/components/charts/sparkline';
import { stockHref } from '@/components/finance/holding-row';
import { Delta } from '@/components/finance/money';
import { PageHeader } from '@/components/shell/page-header';
import { PageTransition } from '@/components/shell/page-transition';
import { ListGroup, SectionHeader } from '@/components/ui/list';
import { Segmented } from '@/components/ui/segmented';
import { Skeleton } from '@/components/ui/skeleton';
import { displayTicker } from '@/lib/currency';
import { useData } from '@/lib/data/context';
import { formatNumber } from '@/lib/format';
import { qk } from '@/lib/query/keys';
import type { MarketGroupItem } from '@/types/domain';
import { isMarketOpen, marketStatus } from './status';

const REGIONS = [
  { value: 'Americas', label: 'Americas' },
  { value: 'Europe', label: 'Europe' },
  { value: 'Asia-Pacific', label: 'Asia-Pacific' },
] as const;

function subscribeMinute(cb: () => void) {
  const id = setInterval(cb, 30_000);
  return () => clearInterval(id);
}
const minuteSnapshot = () => Math.floor(Date.now() / 60_000);

const live = () => (typeof document !== 'undefined' && document.visibilityState === 'visible' && isMarketOpen() ? 60_000 : false);

function useMarketData() {
  const { market } = useData();
  const indices = useQuery({ queryKey: qk.market('indices'), queryFn: () => market.indices(), staleTime: 60_000, refetchInterval: live });
  const futures = useQuery({ queryKey: qk.market('futures'), queryFn: () => market.futures(), staleTime: 60_000, refetchInterval: live });
  const sectors = useQuery({ queryKey: qk.market('sectors'), queryFn: () => market.sectors(), staleTime: 60_000, refetchInterval: live });
  return { indices, futures, sectors };
}

function ItemRow({ item }: { item: MarketGroupItem }) {
  return (
    <li className="flex min-h-16 items-center gap-3 border-b border-line px-4 py-3 last:border-b-0">
      <div className="min-w-0 flex-1">
        <div className="type-ui-strong text-ink">{item.label}</div>
        <div className="type-meta truncate text-ink-3">{displayTicker(item.symbol).ticker.replace(/^\^/, '')}</div>
      </div>
      <Sparkline points={item.sparkline} baseline={item.previousClose} width={56} height={26} className="shrink-0 lg:hidden xl:block" />
      <div className="num w-24 shrink-0 text-right">
        <div className="type-ui text-ink">{formatNumber(item.price, item.price < 10 ? 3 : 2)}</div>
        <div className="type-meta">
          <Delta pct={item.changePercent} />
        </div>
      </div>
    </li>
  );
}

function RowsSkeleton({ n }: { n: number }) {
  return (
    <div className="space-y-px overflow-hidden rounded-group bg-surface">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="flex h-16 items-center gap-3 px-4">
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-3 w-12" />
          </div>
          <Skeleton className="h-6 w-16" />
          <Skeleton className="h-8 w-20" />
        </div>
      ))}
    </div>
  );
}

export function MarketScreen() {
  const minute = useSyncExternalStore(subscribeMinute, minuteSnapshot, () => null);
  const { indices, futures, sectors } = useMarketData();
  const [region, setRegion] = useState<(typeof REGIONS)[number]['value']>('Americas');

  const groups = (futures.data ?? []).reduce<Record<string, MarketGroupItem[]>>((acc, f) => {
    (acc[f.group] ??= []).push(f);
    return acc;
  }, {});

  return (
    <PageTransition>
      <PageHeader title="Market" />
      <p className="type-sentence -mt-2 mb-2 min-h-6 text-ink-2">{minute === null ? '' : marketStatus(new Date(minute * 60_000))}</p>

      <div className="grid gap-x-8 lg:grid-cols-3">
        <section aria-label="Indices">
          <SectionHeader
            title="Indices"
            action={
              <span className="lg:hidden">
                <Segmented label="Region" size="sm" value={region} onChange={setRegion} options={[...REGIONS]} />
              </span>
            }
          />
          {indices.data ? (
            <>
              <div className="lg:hidden">
                <ListGroup label={`${region} indices`}>
                  {indices.data.filter((i) => i.group === region).map((i) => <ItemRow key={i.symbol} item={i} />)}
                </ListGroup>
              </div>
              <div className="hidden space-y-4 lg:block">
                {REGIONS.map((r) => (
                  <div key={r.value}>
                    <h3 className="type-label mb-2 text-ink-3">{r.label}</h3>
                    <ListGroup label={`${r.label} indices`}>
                      {indices.data.filter((i) => i.group === r.value).map((i) => <ItemRow key={i.symbol} item={i} />)}
                    </ListGroup>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <RowsSkeleton n={4} />
          )}
        </section>

        <section aria-label="Futures, currencies and rates">
          <SectionHeader title="Futures and FX" />
          {futures.data ? (
            <div className="space-y-4">
              {Object.entries(groups).map(([g, items]) => (
                <div key={g}>
                  <h3 className="type-label mb-2 text-ink-3">{g}</h3>
                  <ListGroup label={g}>
                    {items.map((i) => <ItemRow key={i.symbol} item={i} />)}
                  </ListGroup>
                </div>
              ))}
            </div>
          ) : (
            <RowsSkeleton n={5} />
          )}
        </section>

        <section aria-label="Sectors">
          <SectionHeader title="Sectors" />
          {sectors.data ? (
            <ul className="overflow-hidden rounded-group bg-surface">
              {sectors.data.map((s) => (
                <li key={s.name} className="border-b border-line px-4 py-3.5 last:border-b-0">
                  <div className="flex items-baseline justify-between">
                    <span className="type-ui-strong text-ink">{s.name}</span>
                    <span className="type-ui">
                      <Delta pct={s.changePercent} />
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {s.stocks.slice(0, 4).map((st) => (
                      <Link
                        key={st.symbol}
                        href={stockHref(st.symbol)}
                        transitionTypes={['nav-forward']}
                        className="pressable type-meta inline-flex h-8 items-center gap-1.5 rounded-full bg-surface-2 px-3 text-ink [@media(hover:hover)]:hover:bg-accent-soft"
                      >
                        <span className="font-semibold">{displayTicker(st.symbol).ticker}</span>
                        <Delta pct={st.changePercent} className="text-[0.8125rem]" />
                      </Link>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <RowsSkeleton n={6} />
          )}
        </section>
      </div>
      {(indices.isError || futures.isError || sectors.isError) && (
        <p className="type-meta mt-4 text-ink-3" role="status">
          Some market data couldn’t load. It will retry on its own.
        </p>
      )}
    </PageTransition>
  );
}
