import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/demo');
  await page.goto('/activity');
  await expect(page.getByRole('heading', { level: 1, name: 'Activity' })).toBeVisible();
});

test('filter by type and search', async ({ page }) => {
  await page.getByRole('button', { name: 'Sells', exact: true }).click();
  await expect(page.getByText(/^Sold /).filter({ visible: true }).first()).toBeVisible();
  await expect(page.getByText(/^Bought /).filter({ visible: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await page.getByPlaceholder('Search ticker or note').fill('msft');
  await expect(page.getByText(/MSFT/).filter({ visible: true }).first()).toBeVisible();
  await expect(page.getByText(/SHOP/).filter({ visible: true })).toHaveCount(0);
});

test('delete a transaction and undo it', async ({ page, isMobile }) => {
  const count = async () => Number((await page.getByText(/^\d+ transactions$/).textContent())!.split(' ')[0]);
  const before = await count();
  if (isMobile) {
    const del = page.getByRole('button', { name: 'Delete' }).first();
    await del.focus();
    await del.click();
  } else {
    await page.locator('tbody input[type=checkbox]').first().check();
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await page.getByRole('button', { name: 'Delete 1' }).click();
  }
  await expect.poll(count).toBe(before - 1);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(count).toBe(before);
});
