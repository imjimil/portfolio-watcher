import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Landing } from '@/features/landing/landing';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: { absolute: 'Portfolio Watcher — your portfolio, kept in order' },
  description:
    'Track your stock portfolios from your own trades, across accounts and currencies, with a watchlist and price targets. Free.',
};

export default async function Page() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect('/dashboard');
  return <Landing />;
}
