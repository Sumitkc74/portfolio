const { test, expect } = require('@playwright/test');
// Axe runs in CI where @axe-core/playwright is installed (workflow step);
// locally without it the test skips instead of failing the suite.
let AxeBuilder = null;
try { AxeBuilder = require('@axe-core/playwright').default; } catch {}
test('axe: no serious/critical violations on homepage', async ({ page }) => {
  test.skip(!AxeBuilder, '@axe-core/playwright not installed');
  await page.goto('/index.html');
  const results = await new AxeBuilder({ page }).analyze();
  const bad = results.violations.filter(v => ['serious', 'critical'].includes(v.impact));
  expect(bad.map(v => v.id)).toEqual([]);
});
