import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Portfolio Watcher',
    short_name: 'Portfolio',
    description: 'Your portfolio, kept in order.',
    start_url: '/dashboard',
    display: 'standalone',
    background_color: '#f4f7f2',
    theme_color: '#f4f7f2',
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  };
}
