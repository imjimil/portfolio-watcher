import { describe, it, expect } from 'vitest';
import { createSupabaseSource } from '@/lib/data/supabase-source';

function fakeClient(rows: Record<string, unknown>[]) {
  const query = () => {
    let from = 0;
    let to = Infinity;
    const q = {
      select: () => q,
      eq: () => q,
      order: () => q,
      range: (a: number, b: number) => {
        from = a;
        to = b;
        return q;
      },
      then: (resolve: (v: unknown) => void) => resolve({ data: rows.slice(from, Math.min(to + 1, from + 1000)), error: null }),
    };
    return q;
  };
  return { auth: { getUser: async () => ({ data: { user: { id: 'u1' } }, error: null }) }, from: () => query() } as never;
}

describe('supabase source', () => {
  it('pages through more than 1,000 transactions', async () => {
    const rows = Array.from({ length: 2345 }, (_, i) => ({ id: `t${i}`, portfolio_id: 'p', symbol: 'A', type: 'buy', quantity: 1, price: 1, date: '2026-01-01', fees: 0 }));
    const src = createSupabaseSource(fakeClient(rows));
    expect((await src.listTransactions()).length).toBe(2345);
  });
});
