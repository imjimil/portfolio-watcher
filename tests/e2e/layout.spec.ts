import { test, expect } from '@playwright/test';

// Nothing may push the page wider than the phone (a wide page makes mobile browsers zoom out).
for (const path of ['/', '/login', '/dashboard', '/stock/AAPL', '/stock/SHOP.TO', '/holdings', '/watchlist', '/market', '/activity', '/settings']) {
  test(`no horizontal overflow on ${path}`, async ({ page }) => {
    await page.goto('/demo');
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    const { vw, sw } = await page.evaluate(() => ({ vw: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth }));
    expect(sw).toBeLessThanOrEqual(vw);
  });
}
