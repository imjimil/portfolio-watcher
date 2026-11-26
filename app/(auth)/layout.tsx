import Link from 'next/link';
import { Wordmark } from '@/components/shell/rail';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))] md:px-10">
      <header className="flex h-12 items-center">
        <Link href="/" aria-label="Portfolio Watcher home" className="rounded-md">
          <Wordmark />
        </Link>
      </header>
      <main className="flex flex-1 items-start justify-center pt-10 md:items-center md:pt-0">{children}</main>
    </div>
  );
}
