const { test, expect } = require('@playwright/test');
// Axe runs in CI where @axe-core/playwright is installed (workflow step);
// locally without it the test skips instead of failing the suite.
let AxeBuilder = null;
try { AxeBuilder = require('@axe-core/playwright').default; } catch {}
test('axe: no serious/critical violations on homepage', async ({ page }) => {
  test.skip(!AxeBuilder, '@axe-core/playwright not installed');
  // Hero/scroll elements fade in from opacity 0 (fadeUp). Axe sampled
  // mid-animation blends text toward the cream background and reports
  // false color-contrast failures; the settled palette passes. Audit the
  // settled page: reduced motion collapses the fades, then wait out any
  // remaining finite animations before analyzing.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/index.html');
  await page.waitForFunction(() =>
    document.getAnimations().every((a) =>
      a.playState !== 'running' ||
      (a.effect && a.effect.getTiming().iterations === Infinity)));
  const results = await new AxeBuilder({ page }).analyze();
  const bad = results.violations.filter(v => ['serious', 'critical'].includes(v.impact));
  expect(
    bad.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`),
  ).toEqual([]);
});
