import { describe, it, expect } from 'vitest';
import { marketStatus } from '@/features/market/status';

// Times are UTC; Toronto/New York are UTC-5 in late November.
describe('marketStatus', () => {
  it('reports open markets and time to close', () => {
    expect(marketStatus(new Date('2026-11-25T16:00:00Z'))).toBe('TSX and NYSE are open. They close in 5 h.');
    expect(marketStatus(new Date('2026-11-25T20:15:00Z'))).toBe('TSX and NYSE are open. They close in 45 m.');
  });
  it('reports the next open before the bell', () => {
    expect(marketStatus(new Date('2026-11-25T13:00:00Z'))).toBe('Markets open at 9:30 AM ET, in 1 h 30 m.');
  });
  it('reports the next weekday on weekends and after the close', () => {
    expect(marketStatus(new Date('2026-11-28T15:00:00Z'))).toBe('Markets are closed. They open Monday at 9:30 AM ET.');
    expect(marketStatus(new Date('2026-11-27T22:00:00Z'))).toBe('Markets are closed. They open Monday at 9:30 AM ET.');
    expect(marketStatus(new Date('2026-11-25T22:00:00Z'))).toBe('Markets are closed. They open tomorrow at 9:30 AM ET.');
  });
});
