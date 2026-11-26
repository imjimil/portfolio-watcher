import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';

const PUBLIC = ['/', '/login', '/signup'];
const APP = ['/dashboard', '/holdings', '/stock/SHOP.TO', '/watchlist', '/market', '/activity', '/settings'];

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`${scheme} theme`, () => {
    test.use({ colorScheme: scheme });
    for (const path of [...PUBLIC, ...APP]) {
      test(`no axe violations on ${path}`, async ({ page }) => {
        if (APP.includes(path)) await page.goto('/demo');
        await page.goto(path);
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(600);
        const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
        expect(summary).toEqual([]);
      });
    }
  });
}
