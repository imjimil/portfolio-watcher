import { test, expect } from '@playwright/test';

test('first viewport says what it is, why, and what to do', async ({ page }) => {
  await page.goto('/');
  const vh = page.viewportSize()!.height;
  for (const loc of [page.getByRole('heading', { level: 1, name: 'Your portfolio, kept in order.' }), page.getByText(/rebuilds your holdings from your own trades/), page.getByRole('link', { name: 'Create a free account' }).first()]) {
    const box = (await loc.boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(vh);
  }
});

test('no invented claims anywhere on the page', async ({ page }) => {
  await page.goto('/');
  const text = (await page.locator('body').innerText()).toLowerCase();
  for (const bad of ['50,000', '50k', '99.9%', 'testimonial', 'trusted by', '$2.5b', 'pricing', '/month']) expect(text).not.toContain(bad);
});

test('the sample chart can be scrubbed', async ({ page }) => {
  await page.goto('/');
  const chart = page.getByRole('img', { name: /Sample portfolio value/ });
  await expect(chart).toBeVisible();
  const now = await page.locator('[data-hero-value]').first().textContent();
  await chart.focus();
  await page.keyboard.press('Home');
  await expect.poll(() => page.locator('[data-hero-value]').first().textContent()).not.toBe(now);
});

test('the sample link opens the app without an account', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Try it with sample data' }).click();
  await expect(page).toHaveURL(/\/dashboard/);
});
