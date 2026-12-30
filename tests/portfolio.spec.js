const { test, expect } = require('@playwright/test');

const activeName = (page) =>
  page.locator('.carousel-slide.active .project-name').first().textContent();

test.beforeEach(async ({ page }) => {
  await page.goto('/index.html');
  await page.locator('#projectCarousel').scrollIntoViewIfNeeded();
});

test('carousel wraparound survives rapid clicking at the boundary', async ({ page }) => {
  await expect(await activeName(page)).toContain('Parallax-Eval');
  // Rapid prev clicks cross the clone boundary mid-animation.
  for (let i = 0; i < 7; i++) { await page.locator('#carouselPrev').click(); }
  await expect.poll(async () => page.locator('#carouselCounter').textContent()).toBe('3 / 3');
  // 7 steps back from slide 1 of 3 lands on slide 3 (EcoVate), never blank.
  await expect(await activeName(page)).toContain('EcoVate');
  await expect(page.locator('#carouselCounter')).toHaveText('3 / 3');
  for (let i = 0; i < 7; i++) { await page.locator('#carouselNext').click(); }
  await expect.poll(async () => page.locator('#carouselCounter').textContent()).toBe('1 / 3');
  await expect(await activeName(page)).toContain('Parallax-Eval');
});

test('carousel keyboard, tabs and focus', async ({ page }) => {
  const dots = page.locator('#carouselDots .dot');
  await expect(dots).toHaveCount(3);
  await expect(dots.nth(0)).toHaveAttribute('aria-label', /Parallax-Eval/);
  await expect(dots.nth(1)).toHaveAttribute('aria-label', /MealMate\.ai/);
  await expect(dots.nth(0)).toHaveAttribute('aria-selected', 'true');
  await dots.nth(0).focus();
  await page.keyboard.press('ArrowRight');
  await expect(dots.nth(1)).toBeFocused();
  await expect(dots.nth(1)).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('End');
  await expect(await activeName(page)).toContain('EcoVate');
  // Focus inside the outgoing slide is parked on the carousel, not lost.
  await page.locator('.carousel-slide.active summary').first().focus();
  await page.locator('#carouselNext').click();
  await page.waitForTimeout(700);
  const focusId = await page.evaluate(() => document.activeElement && document.activeElement.id);
  expect(['projectCarousel', 'carouselNext']).toContain(focusId);
});

test('walkthrough expands, including during a slide transition', async ({ page }) => {
  const flow = page.locator('.carousel-slide.active details.meal-flow').first();
  await flow.locator('summary').first().click();
  await expect(flow).toHaveJSProperty('open', true);
  await page.locator('#carouselNext').click();
  await page.waitForTimeout(120); // mid-transition
  await expect(await activeName(page)).toContain('MealMate.ai');
  await page.waitForTimeout(700);
  await expect(page.locator('#carouselCounter')).toHaveText('2 / 3');
});

test('screenshot lightbox opens and closes', async ({ page }) => {
  await page.locator('.carousel-slide.active .project-featured-media img').first().click();
  await expect(page.locator('#screenshotLightbox')).toHaveJSProperty('open', true);
  await page.keyboard.press('Escape');
  await expect(page.locator('#screenshotLightbox')).toHaveJSProperty('open', false);
});

test('robot chat loads, and a failed load offers retry', async ({ page }) => {
  await page.route('**/portfolio-chat.js*', (r) => r.abort());
  await page.locator('#pixelRobot').scrollIntoViewIfNeeded();
  await page.locator('#pixelRobot').click();
  await expect(page.locator('#robotSpeechText')).toContainText("couldn't load");
  await page.unroute('**/portfolio-chat.js*');
  await page.locator('#pixelRobot').click();
  await expect(page.locator('#portfolioChat')).toHaveJSProperty('open', true);
  await page.locator('#portfolioChatInput').fill('What projects?');
  await page.locator('#portfolioChatForm button[type=submit]').click();
  await expect(page.locator('#portfolioChatLog')).toContainText('carousel');
});

test('mobile navigation toggles', async ({ page }) => {
  test.skip(page.viewportSize().width > 720, 'mobile only');
  await page.goto('/index.html');
  await page.locator('.nav-toggle').click();
  await expect(page.locator('.nav-links')).toBeVisible();
  await page.locator('.nav-links a[href="#projects"]').click();
  await expect(page.locator('#projects')).toBeInViewport();
});

test('resume and case study links resolve', async ({ page, request }) => {
  for (const href of ['Sumit_KC_Resume.pdf', 'learn-to-drive-case-study.html',
    'carepolicyguard-case-study.html', 'parallax-eval-case-study.html']) {
    const res = await request.get('/' + href);
    expect(res.status(), href).toBe(200);
  }
  for (const href of ['learn-to-drive-case-study.html', 'carepolicyguard-case-study.html',
    'parallax-eval-case-study.html']) {
    await page.goto('/' + href);
    const cards = page.locator('.more-cs-card');
    await expect(cards).toHaveCount(2);
    await expect(page.locator('.more-case-studies .back')).toHaveAttribute('href', 'index.html#projects');
    const self = href.split('-case-study')[0];
    const hrefs = await cards.locator('.more-cs-link').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
    expect(hrefs.join(' ')).not.toContain(self + '-case-study');
  }
});

test('no horizontal overflow at common widths', async ({ page }) => {
  for (const width of [320, 390, 720, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/index.html');
    const overflow = await page.evaluate(() =>
      document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `width ${width}`).toBeLessThanOrEqual(1);
  }
});

test('reduced motion: carousel still navigates without animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/index.html');
  await page.locator('#projectCarousel').scrollIntoViewIfNeeded();
  await page.locator('#carouselPrev').click();
  await expect(await activeName(page)).toContain('EcoVate');
  await page.locator('#carouselNext').click();
  await expect(await activeName(page)).toContain('Parallax-Eval');
});

test('no-JS fallback keeps all carousel projects accessible', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto('/index.html');
  for (const name of ['Parallax-Eval', 'MealMate.ai', 'EcoVate']) {
    await expect(page.locator('.carousel-slide .project-name', { hasText: name }).first()).toBeVisible();
  }
  await expect(page.locator('.carousel-controls')).toBeHidden();
  await ctx.close();
});

test('fast swipe advances one slide, including at wraparound', async ({ page }) => {
  const swipe = (fromX, toX) => page.evaluate(([x1, x2]) => {
    const vp = document.querySelector('.carousel-viewport');
    const r = vp.getBoundingClientRect();
    const y = r.top + 30; // image area, not selectable text
    const opts = (x) => ({ pointerId: 7, clientX: x, clientY: y, bubbles: true, isPrimary: true });
    vp.dispatchEvent(new PointerEvent('pointerdown', opts(x1)));
    vp.dispatchEvent(new PointerEvent('pointermove', opts((x1 + x2) / 2)));
    vp.dispatchEvent(new PointerEvent('pointermove', opts(x2)));
    vp.dispatchEvent(new PointerEvent('pointerup', opts(x2)));
  }, [fromX, toX]);
  const box = await page.locator('.carousel-viewport').boundingBox();
  await swipe(box.x + box.width * 0.8, box.x + box.width * 0.2);
  await expect(page.locator('#carouselCounter')).toHaveText('2 / 3');
  await page.waitForTimeout(700);
  await swipe(box.x + box.width * 0.2, box.x + box.width * 0.8);
  await expect(page.locator('#carouselCounter')).toHaveText('1 / 3');
  await page.waitForTimeout(700);
  await swipe(box.x + box.width * 0.2, box.x + box.width * 0.8); // wrap to EcoVate
  await expect(page.locator('#carouselCounter')).toHaveText('3 / 3');
});

test('featured cards equal height collapsed, neighbour stationary expanded', async ({ page }) => {
  await page.goto('/index.html');
  const cards = page.locator('.featured-projects-grid > .project-card');
  const heights = () => cards.evaluateAll((els) => els.map((c) => Math.round(c.getBoundingClientRect().height)));
  await expect.poll(async () => { const h = await heights(); return h[0] === h[1]; }).toBe(true);
  const neighbourTop = await cards.nth(1).evaluate((c) => Math.round(c.getBoundingClientRect().top + scrollY));
  await cards.first().locator('.meal-flow > summary').click();
  await page.waitForTimeout(400);
  const h = await heights();
  expect(h[0]).toBeGreaterThan(h[1]); // expanded grows
  // Side-by-side neighbour stays put; stacked mobile neighbour
  // is pushed down by the expanded card above it, as expected.
  if (page.viewportSize().width > 720) {
    expect(await cards.nth(1).evaluate((c) => Math.round(c.getBoundingClientRect().top + scrollY))).toBe(neighbourTop);
  }
});

test('featured resize while walkthroughs open keeps neighbour height current', async ({ page }) => {
  await page.goto('/index.html');
  const cards = page.locator('.featured-projects-grid > .project-card');
  const summaries = page.locator('.featured-projects-grid .meal-flow > summary');
  await summaries.nth(0).evaluate((el) => el.click());
  await page.waitForTimeout(300);
  await page.setViewportSize({ width: 700, height: 900 });
  await page.waitForTimeout(500);
  // Neighbour min-height must match its collapsed height at new width:
  // close the open one and heights must already be equal, no jump.
  const before = await cards.nth(1).evaluate((c) => Math.round(c.getBoundingClientRect().height));
  await summaries.nth(0).evaluate((el) => el.click());
  await page.waitForTimeout(400);
  const hs = await cards.evaluateAll((els) => els.map((c) => Math.round(c.getBoundingClientRect().height)));
  expect(hs[0]).toBe(hs[1]);
  expect(Math.abs(hs[1] - before)).toBeLessThanOrEqual(2);
  // Both open, then resize, then close both: still equal.
  await summaries.nth(0).evaluate((el) => el.click()); await summaries.nth(1).evaluate((el) => el.click());
  await page.waitForTimeout(300);
  await page.setViewportSize({ width: 1100, height: 900 });
  await page.waitForTimeout(500);
  await summaries.nth(0).evaluate((el) => el.click()); await summaries.nth(1).evaluate((el) => el.click());
  await page.waitForTimeout(400);
  const hs2 = await cards.evaluateAll((els) => els.map((c) => Math.round(c.getBoundingClientRect().height)));
  expect(hs2[0]).toBe(hs2[1]);
});

test('robot prompt, availability text, case-study selector and order', async ({ page }) => {
  await page.goto('/index.html');
  await expect(page.locator('[data-availability]')).toHaveText(/Available/);
  await page.locator('#pixelRobot').focus();
  await expect(page.locator('.robot-prompt')).toHaveCSS('opacity', '1');
  await page.goto('/learn-to-drive-case-study.html');
  await expect(page.locator('.cs-selector a')).toHaveCount(2);
  const order = await page.evaluate(() => {
    const y = (sel) => document.querySelector(sel).getBoundingClientRect().top + scrollY;
    return [y('h1'), y('.meta'), y('.exec-summary'), y('.cs-actions'), y('.hero-img')];
  });
  expect(order).toEqual([...order].sort((a, b) => a - b));
});
