import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/demo');
});

test('import a Yahoo CSV into a new portfolio', async ({ page, isMobile }) => {
  await page.getByRole('button', { name: 'Add', exact: true }).filter({ visible: true }).first().click();
  await page.getByRole('button', { name: /Import a CSV/ }).click();
  await page.locator('input[type=file]').setInputFiles('tests/fixtures/yahoo-portfolio.csv');
  await expect(page.getByText('Found 3 trades in 3 stocks. 3 rows can’t be imported.')).toBeVisible();
  await expect(page.getByText('Row 5 (MSFT): No trade date.')).toBeVisible();
  if (isMobile) await page.getByLabel('Import into').selectOption({ label: 'New portfolio' });
  else {
    await page.getByLabel('Import into').click();
    await page.getByRole('option', { name: 'New portfolio' }).click();
  }
  await page.getByLabel('Portfolio name').fill('Yahoo import');
  await page.getByRole('button', { name: 'Import 3 trades' }).click();
  await expect(page.getByText('Imported 3 trades into Yahoo import')).toBeVisible();
  await expect(page).toHaveURL(/\?p=/);
});

test('create a portfolio from the portfolio switcher', async ({ page }) => {
  await page.getByRole('button', { name: /All portfolios/ }).filter({ visible: true }).first().click();
  await page.getByRole('menuitem', { name: 'New portfolio' }).click();
  await page.getByLabel('Name').fill('RRSP');
  await page.getByRole('button', { name: 'Create portfolio' }).click();
  await expect(page.getByText('Created RRSP')).toBeVisible();
  await expect(page.getByRole('button', { name: /RRSP/ }).filter({ visible: true }).first()).toBeVisible();
});
