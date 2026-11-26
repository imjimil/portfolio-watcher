import { PageHeader } from '@/components/shell/page-header';

export default async function Page({ params }: { params: Promise<{ symbol: string }> }) {
  const { symbol } = await params;
  return <PageHeader title={decodeURIComponent(symbol)} back={{ href: '/holdings', label: 'Holdings' }} />;
}
