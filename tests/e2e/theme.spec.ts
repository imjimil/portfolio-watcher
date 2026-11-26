import { test, expect } from '@playwright/test';

test.describe('theme', () => {
  test.use({ colorScheme: 'dark' });
  test('dark OS preference is applied before first paint', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'commit' });
    await page.waitForSelector('html[data-theme]', { state: 'attached' });
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('dark');
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bg).not.toBe('rgb(255, 255, 255)');
  });
});
