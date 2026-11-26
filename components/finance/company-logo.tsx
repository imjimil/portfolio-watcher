'use client';

import { useState } from 'react';
import { cn } from '@/lib/cn';
import { displayTicker } from '@/lib/currency';

const TOKEN = process.env.NEXT_PUBLIC_LOGO_DEV_API_KEY;

/** Company logo from logo.dev when a token is configured, otherwise (or on error) a calm monogram tile. */
export function CompanyLogo({ symbol, size = 36, className }: { symbol: string; size?: number; className?: string }) {
  const [failed, setFailed] = useState(false);
  const { ticker } = displayTicker(symbol);
  const isMarket = symbol.startsWith('^') || symbol.includes('=');
  const src =
    TOKEN && !isMarket && !failed
      ? `https://img.logo.dev/ticker/${encodeURIComponent(symbol.split('.')[0].toUpperCase())}?token=${TOKEN}&size=${size * 2}&format=png&retina=true`
      : null;
  return (
    <span
      style={{ width: size, height: size }}
      className={cn('relative grid shrink-0 place-items-center overflow-hidden rounded-logo bg-surface-2', className)}
      aria-hidden
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" width={size} height={size} className="size-full object-cover" loading="lazy" onError={() => setFailed(true)} />
      ) : (
        <span className="font-sans text-[0.8125rem] font-bold text-ink-2">{ticker.replace('^', '').slice(0, 1)}</span>
      )}
    </span>
  );
}
