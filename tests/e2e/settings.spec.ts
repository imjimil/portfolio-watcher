import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/demo');
});

test('switching the base currency changes every total', async ({ page }) => {
  await expect(page.getByText('CAD', { exact: true }).first()).toBeVisible();
  const cad = await page.locator('[data-hero-value]').first().textContent();
  await page.goto('/settings');
  await page.getByRole('radio', { name: 'USD' }).click();
  await expect(page.getByText('Totals now in USD')).toBeVisible();
  await page.goto('/dashboard');
  await expect(page.getByText('USD', { exact: true }).first()).toBeVisible();
  await expect.poll(async () => page.locator('[data-hero-value]').first().textContent()).not.toBe(cad);
});

test('theme preference applies immediately', async ({ page }) => {
  await page.goto('/settings');
  await page.getByRole('radio', { name: 'Dark' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('radio', { name: 'Light' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('deleting a portfolio needs its name typed', async ({ page }) => {
  await page.goto('/settings');
  await page.getByRole('list', { name: 'Portfolios' }).getByRole('button', { name: 'Delete' }).last().click();
  const button = page.getByRole('button', { name: 'Delete portfolio' });
  await expect(button).toBeDisabled();
  await page.getByLabel(/Type “TFSA” to confirm/).fill('TFSA');
  await button.click();
  await expect(page.getByText('Portfolio deleted')).toBeVisible();
  await expect(page.getByRole('list', { name: 'Portfolios' }).getByText('TFSA', { exact: true })).toHaveCount(0);
});
