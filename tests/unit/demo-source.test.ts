import { describe, it, expect } from 'vitest';
import { createDemoSource } from '@/lib/data/demo-source';
import { computePortfolio } from '@/lib/calc/holdings';
import { demoMarket } from '@/lib/data/demo-market';

const memory = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

describe('demo data source', () => {
  it('adds and deletes a transaction', async () => {
    const src = createDemoSource(memory());
    const [added] = await src.addTransactions([{ portfolioId: 'p-long', symbol: 'shop.to', type: 'buy', quantity: 1, price: 100, date: '2026-01-05' }]);
    expect(added.symbol).toBe('SHOP.TO');
    expect((await src.listTransactions()).some((t) => t.id === added.id)).toBe(true);
    await src.deleteTransactions([added.id]);
    expect((await src.listTransactions()).some((t) => t.id === added.id)).toBe(false);
  });

  it('persists edits across instances that share storage', async () => {
    const store = memory();
    const a = createDemoSource(store);
    await a.createPortfolio({ name: 'RRSP' });
    const b = createDemoSource(store);
    expect((await b.listPortfolios()).map((p) => p.name)).toContain('RRSP');
  });

  it('produces a sensible sample portfolio with no NaN', async () => {
    const src = createDemoSource(memory());
    const txs = await src.listTransactions();
    expect(txs.some((t) => t.type === 'dividend')).toBe(true);
    const symbols = [...new Set(txs.map((t) => t.symbol))];
    const { quotes } = await demoMarket.quotes(symbols);
    const fx = await demoMarket.fx(['USD'], 'CAD');
    const { summary, holdings } = computePortfolio(txs, quotes, { base: 'CAD', ...fx });
    expect(holdings.length).toBe(9);
    expect(summary.unpricedCount).toBe(0);
    expect(summary.value).toBeGreaterThan(10000);
    expect(Number.isFinite(summary.totalReturnPct)).toBe(true);
    expect(summary.dividends).toBeGreaterThan(0);
    expect(summary.realized).not.toBe(0);
  });
});
