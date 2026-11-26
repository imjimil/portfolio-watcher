import { NextRequest, NextResponse } from 'next/server';
import { loadHistory } from '@/lib/market/yahoo';
import type { Range } from '@/types/domain';

const RANGES: Range[] = ['1d', '1w', '1m', '6m', 'ytd', '1y', 'all'];

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const symbol = p.get('symbol');
  const range = (p.get('range') ?? '1m') as Range;
  const since = p.get('since') ? Number(p.get('since')) : undefined;
  if (!symbol || !/^[A-Za-z0-9.^=\-]{1,20}$/.test(symbol)) return NextResponse.json({ error: 'Invalid symbol' }, { status: 400 });
  if (!RANGES.includes(range)) return NextResponse.json({ error: 'Invalid range' }, { status: 400 });

  try {
    const { points, quote } = await loadHistory(symbol, range, undefined, since);
    const maxAge = range === '1d' || range === '1w' ? 60 : 600;
    return NextResponse.json(
      { symbol, currency: quote?.currency ?? null, points },
      { headers: { 'Cache-Control': `public, s-maxage=${maxAge}, stale-while-revalidate=${maxAge * 2}` } },
    );
  } catch {
    return NextResponse.json({ error: 'Could not load price history' }, { status: 502 });
  }
}
