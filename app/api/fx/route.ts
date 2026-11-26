import { NextRequest, NextResponse } from 'next/server';
import { chartUrl, fetchYahoo, mapLimit, parseChart } from '@/lib/market/yahoo';
import type { PricePoint } from '@/types/domain';

const CODE = /^[A-Z]{3}$/;
const YEAR = 365 * 86_400_000;

function historyRange(sinceMs?: number): string {
  if (!sinceMs) return '1y';
  const years = (Date.now() - sinceMs) / YEAR;
  if (years <= 1) return '1y';
  if (years <= 2) return '2y';
  if (years <= 5) return '5y';
  if (years <= 10) return '10y';
  return 'max';
}

/** Rates converting 1 unit of each `from` currency into `to`: current plus daily history. */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const to = (p.get('to') ?? '').toUpperCase();
  const from = [...new Set((p.get('from') ?? '').toUpperCase().split(',').filter(Boolean))].filter((c) => c !== to);
  const since = p.get('since') ? Number(p.get('since')) : undefined;
  if (!CODE.test(to) || from.some((c) => !CODE.test(c)) || from.length > 10) {
    return NextResponse.json({ error: 'Invalid currency' }, { status: 400 });
  }

  const current: Record<string, number> = {};
  const daily: Record<string, PricePoint[]> = {};
  const range = historyRange(since);
  await mapLimit(from, 4, async (c) => {
    try {
      const parsed = parseChart(await fetchYahoo(chartUrl(`${c}${to}=X`, range, '1d')));
      if (!parsed) return;
      current[c] = parsed.quote.price;
      daily[c] = parsed.points;
    } catch {
      /* missing pair: caller treats as unconvertible */
    }
  });

  return NextResponse.json(
    { base: to, current, daily },
    { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=900' } },
  );
}
