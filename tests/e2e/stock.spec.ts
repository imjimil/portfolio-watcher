import { test, expect } from '@playwright/test';

test('opening a holding from Home shows its stock page with position and facts', async ({ page }) => {
  await page.goto('/demo');
  await page.getByRole('list', { name: 'Largest holdings' }).getByRole('link').first().click();
  await expect(page).toHaveURL(/\/stock\//);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Your position' })).toBeVisible();
  await expect(page.getByText('52-week range')).toBeVisible();
  await expect(page.locator('[data-hero-value]').first()).toHaveText(/^\$[\d,]+\.\d{2}$/);
});

test('watching a stock and setting a target from its page', async ({ page }) => {
  await page.goto('/demo');
  await page.goto('/stock/AAPL');
  await expect(page.getByRole('heading', { level: 1, name: 'AAPL' })).toBeVisible();
  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: /target/i }).click();
  await page.getByLabel('Target price').fill('300');
  await page.getByRole('button', { name: 'Save target' }).click();
  await expect(page.getByText(/Target for AAPL set to/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'On your watchlist' })).toBeVisible();
});
