import type { Metadata } from 'next';
import { StockScreen } from '@/features/stock/stock-screen';
import { displayTicker } from '@/lib/currency';

export async function generateMetadata({ params }: { params: Promise<{ symbol: string }> }): Promise<Metadata> {
  const { symbol } = await params;
  return { title: displayTicker(decodeURIComponent(symbol)).ticker };
}

export default async function Page({ params }: { params: Promise<{ symbol: string }> }) {
  const { symbol } = await params;
  return <StockScreen symbol={decodeURIComponent(symbol).toUpperCase()} />;
}
