import { test, expect } from '@playwright/test';

// Every app route must load without React or runtime errors (hydration, duplicate transition names, etc.).
const ROUTES = ['/dashboard', '/holdings', '/stock/SHOP.TO', '/watchlist', '/market', '/activity', '/settings'];
const IGNORE = [/Transition was aborted because of invalid state/, /Download the React DevTools/];

for (const path of ROUTES) {
  test(`no console errors on ${path}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/demo');
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);
    expect(errors.filter((e) => !IGNORE.some((r) => r.test(e)))).toEqual([]);
  });
}
