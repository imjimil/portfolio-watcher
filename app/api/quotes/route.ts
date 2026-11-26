import { NextRequest, NextResponse } from 'next/server';
import { chartUrl, fetchYahoo, mapLimit, parseChart } from '@/lib/market/yahoo';
import type { PricePoint, Quote } from '@/types/domain';

const MAX = 50;
const SYMBOL = /^[A-Za-z0-9.^=\-]{1,20}$/;

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get('symbols') ?? '';
  const symbols = [...new Set(raw.split(',').map((s) => s.trim()).filter(Boolean))];
  if (symbols.length === 0) return NextResponse.json({ quotes: {}, intraday: {}, errors: [] });
  if (symbols.length > MAX) return NextResponse.json({ error: `At most ${MAX} symbols per request` }, { status: 400 });
  if (symbols.some((s) => !SYMBOL.test(s))) return NextResponse.json({ error: 'Invalid symbol' }, { status: 400 });

  const quotes: Record<string, Quote> = {};
  const intraday: Record<string, PricePoint[]> = {};
  const errors: string[] = [];

  await mapLimit(symbols, 6, async (symbol) => {
    try {
      const parsed = parseChart(await fetchYahoo(chartUrl(symbol, '1d', '5m')));
      if (!parsed) {
        errors.push(symbol);
        return;
      }
      quotes[symbol] = { ...parsed.quote, symbol };
      intraday[symbol] = parsed.points;
    } catch {
      errors.push(symbol);
    }
  });

  return NextResponse.json(
    { quotes, intraday, errors },
    { headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' } },
  );
}
