import { test } from '@playwright/test';

// Screenshot harness for design review: CAPTURE="/dev/system,/dashboard" npx playwright test visual
const paths = (process.env.CAPTURE ?? '').split(',').filter(Boolean);

for (const p of paths) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`capture ${p} ${scheme}`, async ({ page, browserName }, info) => {
      void browserName;
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      if (process.env.DEMO) await page.context().addCookies([{ name: 'pw_demo', value: '1', url: info.project.use.baseURL! }]);
      await page.goto(p);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(400);
      const name = `${p.replace(/\W+/g, '_')}-${info.project.name}-${scheme}.png`;
      await page.screenshot({ path: `.superpowers/shots/${name}`, fullPage: true });
    });
  }
}
