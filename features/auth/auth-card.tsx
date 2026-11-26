import Link from 'next/link';

export function AuthCard({ title, lede, children, footer }: { title: string; lede?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="w-full max-w-[400px]">
      <h1 className="type-title">{title}</h1>
      {lede && <p className="type-sentence mt-2 text-ink-2">{lede}</p>}
      <div className="mt-8">{children}</div>
      {footer && <div className="type-body mt-8 text-ink-2">{footer}</div>}
    </div>
  );
}

export function AuthLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="font-semibold text-accent underline-offset-4 hover:underline">
      {children}
    </Link>
  );
}

export function clearDemoCookie() {
  document.cookie = 'pw_demo=; Max-Age=0; path=/';
}
