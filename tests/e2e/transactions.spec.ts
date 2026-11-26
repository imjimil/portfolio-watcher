import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/demo');
});

test('add a buy from the Add menu and see it in Activity', async ({ page }) => {
  await page.getByRole('button', { name: 'Add', exact: true }).filter({ visible: true }).first().click();
  await page.getByRole('button', { name: /Add a transaction/ }).click();
  await page.getByPlaceholder('Search by name or ticker').fill('cat');
  await page.getByRole('button', { name: /^CAT/ }).click();
  await page.getByLabel('Shares').fill('3');
  await expect(page.getByLabel('Price per share')).not.toHaveValue('');
  await expect(page.getByText(/^Buying 3 CAT at \$[\d,.]+ = \$[\d,.]+ USD\.$/)).toBeVisible();
  await page.getByRole('button', { name: 'Add buy' }).click();
  await expect(page.getByText('Added buy of 3 CAT')).toBeVisible();
  await page.goto('/activity');
  await expect(page.getByText('Bought 3 CAT').filter({ visible: true }).first()).toBeVisible();
});

test('selling more than you hold is blocked with a clear reason', async ({ page }) => {
  await page.goto('/stock/SOFI');
  await page.getByRole('button', { name: 'Sell', exact: true }).filter({ visible: true }).first().click();
  await page.getByLabel('Shares').fill('5000');
  await page.getByRole('button', { name: 'Add sell' }).click();
  await expect(page.getByText(/You hold 80 shares of SOFI on that date, so you can sell up to 80\./)).toBeVisible();
});

test('edit a transaction from Activity', async ({ page, isMobile }) => {
  await page.goto('/activity');
  await page.getByRole('button', { name: 'Sells', exact: true }).click();
  if (isMobile) await page.getByText(/^Sold 40 SOFI/).filter({ visible: true }).first().click();
  else await page.getByRole('button', { name: /^Edit Sold 40 SOFI/ }).click();
  await expect(page.getByRole('heading', { name: 'Edit transaction' })).toBeVisible();
  await page.getByLabel('Shares').fill('30');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Sold 30 SOFI').filter({ visible: true }).first()).toBeVisible();
});
