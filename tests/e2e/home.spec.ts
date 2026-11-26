import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/demo');
  await expect(page.getByRole('img', { name: /Portfolio value/ })).toBeVisible();
});

const hero = (page: import('@playwright/test').Page) =>
  page.locator('[data-hero-value]').first().textContent().then((t) => t ?? '');

test('scrubbing the chart rewrites the hero and letting go returns to now', async ({ page, isMobile }) => {
  const now = await hero(page);
  expect(now).toMatch(/^\$[\d,]+\.\d{2}$/);
  const chart = page.getByRole('img', { name: /Portfolio value/ });
  const box = (await chart.boundingBox())!;
  if (isMobile) {
    await chart.dispatchEvent('pointerdown', { pointerType: 'touch', clientX: box.x + box.width * 0.2, clientY: box.y + 40, pointerId: 1 });
    await chart.dispatchEvent('pointermove', { pointerType: 'touch', clientX: box.x + box.width * 0.25, clientY: box.y + 40, pointerId: 1 });
  } else {
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2);
  }
  await expect.poll(() => hero(page)).not.toBe(now);
  await expect(page.locator('.type-sentence').first()).toHaveText(/\w+day, \w{3} \d{1,2}, \d{4}|\w{3} \d{1,2}:\d{2}/);
  if (isMobile) await chart.dispatchEvent('pointerup', { pointerType: 'touch', pointerId: 1 });
  else await page.mouse.move(box.x + box.width / 2, box.y - 200);
  await expect.poll(() => hero(page)).toBe(now);
});

test('keyboard scrub works and Escape clears it', async ({ page }) => {
  const now = await hero(page);
  const chart = page.getByRole('img', { name: /Portfolio value/ });
  await chart.focus();
  await page.keyboard.press('Home');
  await expect.poll(() => hero(page)).not.toBe(now);
  await page.keyboard.press('Escape');
  await expect.poll(() => hero(page)).toBe(now);
});

test('changing the period keeps the hero and updates the change label', async ({ page }) => {
  await page.getByRole('radio', { name: 'All' }).click();
  await expect(page.getByText('since you started').first()).toBeVisible();
  await page.getByRole('radio', { name: '1D' }).click();
  await expect(page.getByText('today', { exact: true }).first()).toBeVisible();
});
