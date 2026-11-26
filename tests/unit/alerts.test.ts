import { describe, it, expect } from 'vitest';
import { evaluateAlerts } from '@/lib/alerts';
import type { Alert, Quote } from '@/types/domain';

const alert = (p: Partial<Alert>): Alert => ({ id: 'a', symbol: 'X', type: 'price_above', value: 100, isActive: true, triggered: false, createdAt: '', ...p });
const quote = (price: number, previousClose = price): Quote => ({ symbol: 'X', name: 'X', price, previousClose, currency: 'USD', marketState: 'open', asOf: '' });

describe('evaluateAlerts', () => {
  it('triggers an above alert once the price crosses', () => {
    expect(evaluateAlerts([alert({})], { X: quote(101) }).triggered).toHaveLength(1);
    expect(evaluateAlerts([alert({})], { X: quote(99) }).triggered).toHaveLength(0);
  });
  it('triggers a below alert', () => {
    expect(evaluateAlerts([alert({ type: 'price_below', value: 50 })], { X: quote(49.5) }).triggered).toHaveLength(1);
  });
  it('ignores inactive or already-triggered alerts', () => {
    expect(evaluateAlerts([alert({ isActive: false })], { X: quote(200) }).triggered).toHaveLength(0);
    expect(evaluateAlerts([alert({ triggered: true })], { X: quote(200) }).triggered).toHaveLength(0);
  });
  it('compares change percent by its absolute size', () => {
    expect(evaluateAlerts([alert({ type: 'change_percent', value: 5 })], { X: quote(94.8, 100) }).triggered).toHaveLength(1);
    expect(evaluateAlerts([alert({ type: 'change_percent', value: 5 })], { X: quote(103, 100) }).triggered).toHaveLength(0);
  });
  it('skips symbols without a quote', () => {
    expect(evaluateAlerts([alert({})], {}).triggered).toHaveLength(0);
  });
});
