import { notFound } from 'next/navigation';
import { SystemShowcase } from './showcase';

export const metadata = { title: 'Design system' };

export default function Page() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <SystemShowcase />;
}
