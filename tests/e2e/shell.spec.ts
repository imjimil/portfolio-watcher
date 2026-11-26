import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/demo');
  await expect(page).toHaveURL(/\/dashboard/);
});

test('primary navigation reaches every destination', async ({ page, isMobile }) => {
  const nav = page.getByRole('navigation', { name: 'Primary' }).filter({ visible: true });
  for (const [label, path, title] of [
    ['Holdings', '/holdings', 'Holdings'],
    ['Watchlist', '/watchlist', 'Watchlist'],
    ['Market', '/market', 'Market'],
    ['Activity', '/activity', 'Activity'],
    ['Home', '/dashboard', null],
  ] as const) {
    await nav.getByRole('link', { name: label }).click();
    await expect(page).toHaveURL(new RegExp(path));
    if (title) await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
  }
  expect(isMobile === undefined || typeof isMobile === 'boolean').toBe(true);
});

test('search opens from the keyboard or the search button', async ({ page, isMobile }) => {
  await page.waitForLoadState('networkidle');
  if (isMobile) await page.getByRole('button', { name: 'Search' }).first().click();
  else await page.keyboard.press('ControlOrMeta+k');
  await expect(page.getByPlaceholder('Search by name or ticker')).toBeVisible();
  await page.getByPlaceholder('Search by name or ticker').fill('shop');
  await expect(page.getByRole('option', { name: /SHOP/ }).first()).toBeVisible();
});

test('demo mode is clearly labelled', async ({ page }) => {
  await expect(page.getByText(/exploring a sample portfolio/)).toBeVisible();
});
