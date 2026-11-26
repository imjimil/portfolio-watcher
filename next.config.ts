import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  async redirects() {
    return [
      { source: '/transactions', destination: '/activity', permanent: true },
      { source: '/profile', destination: '/settings', permanent: true },
    ];
  },
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'img.logo.dev' }],
  },
};

export default nextConfig;
