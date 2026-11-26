'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo } from 'react';
import { useData } from '@/lib/data/context';
import { qk } from '@/lib/query/keys';
import type { PortfolioMeta } from '@/types/domain';

export type Scope = 'all' | string;

/** A chosen portfolio id that still exists, otherwise "all". */
export function resolveScope(id: string | null | undefined, portfolios: Pick<PortfolioMeta, 'id'>[]): Scope {
  if (!id || id === 'all') return 'all';
  return portfolios.some((p) => p.id === id) ? id : 'all';
}

/**
 * Portfolio scope for every screen. Lives in the URL (?p=) so views can be bookmarked; the last choice is also
 * stored as the user's default and used when the URL has none.
 */
export function useScope(): { scope: Scope; setScope: (s: Scope) => void; ready: boolean } {
  const { data } = useData();
  const qc = useQueryClient();
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const portfoliosQ = useQuery({ queryKey: qk.portfolios, queryFn: () => data.listPortfolios(), staleTime: 300_000 });
  const storedQ = useQuery({ queryKey: qk.defaultPortfolio, queryFn: () => data.getDefaultPortfolioId(), staleTime: Infinity });
  const portfolios = useMemo(() => portfoliosQ.data ?? [], [portfoliosQ.data]);
  const stored = storedQ.data;
  const fromUrl = params.get('p');

  const scope = useMemo(() => resolveScope(fromUrl ?? stored, portfolios), [fromUrl, stored, portfolios]);

  const setScope = useCallback(
    (s: Scope) => {
      const next = new URLSearchParams(params.toString());
      if (s === 'all') next.delete('p');
      else next.set('p', s);
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      qc.setQueryData(qk.defaultPortfolio, s === 'all' ? null : s);
      void data.setDefaultPortfolioId(s === 'all' ? null : s).catch(() => {});
    },
    [params, pathname, router, qc, data],
  );

  return { scope, setScope, ready: portfoliosQ.isSuccess && (fromUrl !== null || storedQ.isSuccess) };
}
