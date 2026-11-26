import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/demo');
  await page.goto('/watchlist');
  await expect(page.getByText(/names\. /)).toBeVisible();
});

test('remove a stock and undo it', async ({ page, isMobile }) => {
  const rows = isMobile ? page.getByRole('list', { name: 'Watchlist' }).locator(':scope > li') : page.locator('tbody tr');
  const before = await rows.count();
  if (isMobile) {
    await rows.first().getByRole('button', { name: 'Remove' }).focus();
    await rows.first().getByRole('button', { name: 'Remove' }).click();
  } else {
    await rows.first().getByRole('button', { name: /^Actions for/ }).click();
    await page.getByRole('menuitem', { name: 'Remove' }).click();
  }
  await expect(rows).toHaveCount(before - 1);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(rows).toHaveCount(before);
});

test('watch a new stock from the Watch sheet', async ({ page }) => {
  await page.getByRole('button', { name: 'Watch', exact: true }).click();
  await page.getByPlaceholder('Search by name or ticker').fill('cat');
  await page.getByRole('button', { name: /^CAT/ }).click();
  await expect(page.getByText('Watching CAT')).toBeVisible();
  await expect(page.getByRole('link', { name: /CAT/ }).first()).toBeVisible();
});
