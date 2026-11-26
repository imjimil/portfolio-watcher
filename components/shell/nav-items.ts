import { Eye, Globe, House, Receipt, Wallet, type Icon } from '@phosphor-icons/react';

export interface NavItem {
  href: string;
  label: string;
  icon: Icon;
}

export const NAV: NavItem[] = [
  { href: '/dashboard', label: 'Home', icon: House },
  { href: '/holdings', label: 'Holdings', icon: Wallet },
  { href: '/watchlist', label: 'Watchlist', icon: Eye },
  { href: '/market', label: 'Market', icon: Globe },
  { href: '/activity', label: 'Activity', icon: Receipt },
];

export function isActive(pathname: string, href: string) {
  if (pathname === href || pathname.startsWith(`${href}/`)) return true;
  return href === '/holdings' && pathname.startsWith('/stock/');
}
