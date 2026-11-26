import type { Metadata, Viewport } from 'next';
import { Literata, Radio_Canada } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/providers';
import { themeBootScript } from '@/lib/theme';

const literata = Literata({
  subsets: ['latin'],
  axes: ['opsz'],
  variable: '--font-literata',
  display: 'swap',
});

const radioCanada = Radio_Canada({
  subsets: ['latin'],
  axes: ['wdth'],
  variable: '--font-radio-canada',
  display: 'swap',
});

export const metadata: Metadata = {
  title: { default: 'Portfolio Watcher', template: '%s · Portfolio Watcher' },
  description:
    'Track your stock portfolios from your own transactions, across currencies, with a watchlist and price targets.',
  applicationName: 'Portfolio Watcher',
  appleWebApp: { capable: true, title: 'Portfolio Watcher', statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f4f7f2' },
    { media: '(prefers-color-scheme: dark)', color: '#111815' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${literata.variable} ${radioCanada.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
        <link rel="preconnect" href="https://img.logo.dev" crossOrigin="" />
      </head>
      <body className="bg-canvas text-ink font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
