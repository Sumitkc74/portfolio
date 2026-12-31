const { test, expect } = require('@playwright/test');

// Portfolio Quest coverage. Each test starts from a clean save unless
// it seeds localStorage itself (persistence / recovery cases).

async function openGame(page, seed) {
  await page.addInitScript((s) => {
    const key = 'questSeed:' + JSON.stringify(s || {});
    if (window.name === key) return; // reload: keep progress made in-test
    window.name = key;
    try {
      if (!s || !s.keep) {
        ['portfolioQuestV6', 'portfolioQuestBonus', 'portfolioQuestMfa', 'portfolioQuestPuzzle',
         'portfolioQuestV6Reward', 'portfolioQuestChest', 'portfolioQuestFirstProjectPayoff']
          .forEach((k) => localStorage.removeItem(k));
      }
      localStorage.setItem('portfolioQuestHowTo', '1');
      if (s && s.night) localStorage.setItem('portfolioQuestNight', '1');
      if (s && s.save !== undefined) localStorage.setItem('portfolioQuestV6', s.save);
      if (s && s.sound !== undefined) localStorage.setItem('portfolioQuestSound', s.sound);
    } catch (e) { /* storage unavailable case seeds separately */ }
  }, seed || {});
  await page.goto('/game.html');
  await expect(page.locator('#loadScreen')).toBeHidden();
  await page.waitForFunction(() => !!window.PortfolioQuest);
}

test('game initializes: 15 quest places, MFA bonus, HUD shortcuts', async ({ page }) => {
  await openGame(page);
  const counts = await page.evaluate(() => ({
    places: window.PortfolioQuest.places.length,
    order: window.PortfolioQuest.questOrder.length,
    mfa: window.PortfolioQuest.mfa.id,
  }));
  expect(counts).toEqual({ places: 15, order: 15, mfa: 'mfa' });
  await expect(page.locator('#resumeLink')).toHaveAttribute('href', 'Sumit_KC_Resume.pdf');
  await expect(page.locator('#contactLink')).toHaveAttribute('href', 'index.html#contact');
  await expect(page.locator('#loadRetry')).toHaveAttribute('href', 'game.html');
  // Sound is muted by default.
  await expect(page.locator('#soundToggle')).toHaveText('Sound');
  expect(await page.evaluate(() => window.PortfolioQuest.soundOn())).toBe(false);
});

test('keyboard movement moves the player and collision blocks buildings', async ({ page }) => {
  await openGame(page);
  await page.locator('#gameCanvas').focus();
  const before = await page.evaluate(() => window.PortfolioQuest.player());
  await page.keyboard.down('ArrowRight');
  // Hold the key until the player has actually covered the distance
  // instead of assuming a fixed wall-clock window: frame dt is capped
  // in game.js, so a slow/throttled rAF (WebKit CI) moves the player
  // less per real second. Same +10px assertion, no timing assumption.
  try {
    await expect.poll(
      async () => (await page.evaluate(() => window.PortfolioQuest.player())).x,
      { timeout: 10000 },
    ).toBeGreaterThan(before.x + 10);
  } finally {
    await page.keyboard.up('ArrowRight');
  }
  // City University footprint is solid; open road is not.
  const blocked = await page.evaluate(() => ({
    building: window.PortfolioQuest.isBlocked(17, 11),
    road: window.PortfolioQuest.isBlocked(22, 13),
    collideBuilding: window.PortfolioQuest.collides(17 * 16 + 8, 11 * 16 + 8),
  }));
  expect(blocked.building).toBe(true);
  expect(blocked.road).toBe(false);
  expect(blocked.collideBuilding).toBe(true);
});

test('window blur clears stuck movement keys', async ({ page }) => {
  await openGame(page);
  await page.locator('#gameCanvas').focus();
  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(150);
  expect(await page.evaluate(() => window.PortfolioQuest.keysDown())).toContain('left');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  expect(await page.evaluate(() => window.PortfolioQuest.keysDown())).toEqual([]);
  await page.keyboard.up('ArrowLeft');
});

test('short tour: 5 stops, skip and end work, free exploration after', async ({ page }) => {
  await openGame(page);
  expect(await page.evaluate(() => window.PortfolioQuest.tourStops()))
    .toEqual(['devshop', 'drive', 'care', 'aank', 'post']);
  await page.locator('#tourBtn').click();
  await expect(page.locator('#tourBar')).toBeVisible();
  await expect(page.locator('#tourBarText')).toContainText('1/5');
  await page.locator('#tourSkip').click();
  await expect(page.locator('#tourBarText')).toContainText('2/5');
  await expect(page.locator('#tourBarText')).toContainText('Learn to Drive');
  await page.locator('#tourEnd').click();
  await expect(page.locator('#tourBar')).toBeHidden();
  expect(await page.evaluate(() => window.PortfolioQuest.tourStep())).toBe(-1);
  // Completing by skipping every stop also ends cleanly.
  await page.locator('#tourBtn').click();
  for (let i = 0; i < 5; i++) await page.locator('#tourSkip').click();
  await expect(page.locator('#tourBar')).toBeHidden();
});

test('all 15 places plus bonuses are reachable and listed grouped', async ({ page }) => {
  await openGame(page);
  expect(await page.evaluate(() => window.PortfolioQuest.unreachable())).toEqual([]);
  await page.locator('#placesToggle').click();
  await expect(page.locator('#placesToggle')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.places-group')).toHaveCount(5);
  await expect(page.locator('.place-btn')).toHaveCount(17); // 15 + Workshop + MFA
  await expect(page.locator('.place-btn[data-place="mfa"]')).toContainText('Multi-Factor Auth');
});

test('project dialog: screenshot, case study, demo and GitHub links', async ({ page }) => {
  await openGame(page);
  await page.locator('#placesToggle').click();
  await page.locator('.place-btn[data-place="drive"]').click();
  await expect(page.locator('#dialogTitle')).toContainText('Learn to Drive');
  await expect(page.locator('.dialog-shot')).toHaveAttribute('src', /learn-to-drive-home/);
  const hrefs = await page.locator('#dialogActions a').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
  expect(hrefs).toContain('learn-to-drive-case-study.html');
  expect(hrefs).toContain('https://learn-to-drive.sumitkc74.com.np');
  expect(hrefs).toContain('https://github.com/Sumitkc74/learn_to_drive');
  await expect(page.locator('#dialogBody')).toContainText('1,170');
  await page.keyboard.press('Escape');
  // Care: external result disclosed, demo present.
  await page.locator('.place-btn[data-place="care"]').click();
  await expect(page.locator('#dialogBody')).toContainText('59');
  const careHrefs = await page.locator('#dialogActions a').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
  expect(careHrefs).toContain('carepolicyguard-case-study.html');
  expect(careHrefs).toContain('https://carepolicyguard.sumitkc74.com.np');
  await page.locator('#dialogActions button', { hasText: 'See details' }).click();
  await expect(page.locator('#dialogBody')).toContainText('33 of 78');
});

test('dialog arrows scroll text instead of moving the player', async ({ page }) => {
  await openGame(page);
  await page.locator('#placesToggle').click();
  await page.locator('.place-btn[data-place="care"]').click();
  await page.locator('#dialogActions button', { hasText: 'See details' }).click();
  const pos = await page.evaluate(() => window.PortfolioQuest.player());
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  const scrolled = await page.evaluate(() => document.getElementById('dialogBody').scrollTop);
  expect(scrolled).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.PortfolioQuest.player())).toEqual(pos);
});

test('help dialog: Enter activates the focused button', async ({ page }) => {
  await openGame(page);
  await page.locator('#howtoBtn').click();
  await expect(page.locator('#howto')).toBeVisible();
  await expect(page.locator('#howtoStart')).toBeFocused();
  await page.locator('#howtoTour').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#howto')).toBeHidden();
  await expect(page.locator('#tourBar')).toBeVisible(); // tour started, not just dismissed
});

test('quest toggle aria-expanded and reset needs confirmation', async ({ page }) => {
  await openGame(page, { save: JSON.stringify({ v: 7, visited: ['house', 'drive'] }) });
  await expect(page.locator('#visitedCounter')).toHaveText('2/15');
  const expanded = await page.locator('#questToggle').getAttribute('aria-expanded');
  await page.locator('#questToggle').click();
  await expect(page.locator('#questToggle')).not.toHaveAttribute('aria-expanded', expanded);
  if (await page.locator('#questToggle').getAttribute('aria-expanded') !== 'true') {
    await page.locator('#questToggle').click();
  }
  await expect(page.locator('#questPanel')).toBeVisible();
  await page.locator('#resetBtn').click();
  await expect(page.locator('#resetBtn')).toHaveText('Confirm reset?');
  await expect(page.locator('#visitedCounter')).toHaveText('2/15'); // not yet reset
  await page.locator('#resetBtn').click();
  await expect(page.locator('#visitedCounter')).toHaveText('0/15');
});

test('progress persists after refresh; legacy and corrupt saves handled', async ({ page }) => {
  await openGame(page);
  await page.locator('#placesToggle').click();
  await page.locator('.place-btn[data-place="house"]').click();
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(page.locator('#loadScreen')).toBeHidden();
  await expect(page.locator('#visitedCounter')).toHaveText('1/15');
  // Legacy plain-array save migrates; unknown ids dropped.
  await openGame(page, { save: JSON.stringify(['house', 'bogus-id', 42]) });
  await expect(page.locator('#visitedCounter')).toHaveText('1/15');
  // Corrupt save does not break the game.
  await openGame(page, { save: '{not json' });
  await expect(page.locator('#visitedCounter')).toHaveText('0/15');
});

test('treasure and reward trigger after all 15 visited', async ({ page }) => {
  const all = ['house', 'mealmate', 'parallax', 'care', 'drive', 'ecovate', 'linguo', 'spam',
    'bs', 'aank', 'ms', 'ta', 'certs', 'skills', 'post'];
  await openGame(page, { save: JSON.stringify({ v: 7, visited: all.slice(0, 14) }) });
  await page.locator('#placesToggle').click();
  await page.locator('.place-btn[data-place="post"]').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#dialogTitle')).toContainText('Portfolio Master');
});

test('reduced motion and night mode still load and navigate', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openGame(page, { night: true });
  await expect(page.locator('body')).toHaveClass(/night/);
  await page.locator('#gameCanvas').focus();
  const before = await page.evaluate(() => window.PortfolioQuest.player());
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(350);
  await page.keyboard.up('KeyD');
  expect((await page.evaluate(() => window.PortfolioQuest.player())).x).toBeGreaterThan(before.x);
});

test('mobile joystick touch moves the player', async ({ page }) => {
  test.skip(page.viewportSize().width > 720, 'mobile only');
  await openGame(page);
  const before = await page.evaluate(() => window.PortfolioQuest.player());
  await page.touchscreen.tap(80, 700);
  // Drag right in the joystick corner via dispatched pointer events.
  await page.evaluate(() => {
    const c = document.getElementById('gameCanvas');
    const opts = (x, y) => ({ pointerId: 9, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, isPrimary: true });
    c.dispatchEvent(new PointerEvent('pointerdown', opts(80, 700)));
    c.dispatchEvent(new PointerEvent('pointermove', opts(120, 700)));
  });
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const c = document.getElementById('gameCanvas');
    c.dispatchEvent(new PointerEvent('pointerup', { pointerId: 9, pointerType: 'touch', clientX: 120, clientY: 700, bubbles: true }));
  });
  expect((await page.evaluate(() => window.PortfolioQuest.player())).x).toBeGreaterThan(before.x);
});

test('recovery when localStorage is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    const orig = Storage.prototype.getItem;
    Storage.prototype.getItem = function () { throw new Error('blocked'); };
    Storage.prototype.setItem = function () { throw new Error('blocked'); };
    window.__origGet = orig;
  });
  await page.goto('/game.html');
  await expect(page.locator('#loadScreen')).toBeHidden();
  await page.waitForFunction(() => !!window.PortfolioQuest);
  await expect(page.locator('#visitedCounter')).toHaveText('0/15');
});

test('treasure chest opens at its spot after all 15 visited', async ({ page }) => {
  const all = ['house', 'mealmate', 'parallax', 'care', 'drive', 'ecovate', 'linguo', 'spam',
    'bs', 'aank', 'ms', 'ta', 'certs', 'skills', 'post'];
  await openGame(page, { save: JSON.stringify({ v: 7, visited: all }) });
  const chest = await page.evaluate(() => window.PortfolioQuest.chest());
  expect(chest.spot).not.toBeNull();
  expect(chest.opened).toBe(false);
  await page.evaluate((spot) => window.PortfolioQuest.teleport(spot.x, spot.y), chest.spot);
  await page.locator('#gameCanvas').focus();
  await page.keyboard.press('Space');
  await expect(page.locator('#dialogTitle')).toContainText('Hidden Treasure');
  expect(await page.evaluate(() => window.PortfolioQuest.chest().opened)).toBe(true);
  expect(await page.evaluate(() => localStorage.getItem('portfolioQuestChest'))).toBe('1');
});

test('audio unavailable: sound toggle and interactions do not break game', async ({ page }) => {
  await page.addInitScript(() => {
    window.AudioContext = function () { throw new Error('no audio'); };
    window.webkitAudioContext = undefined;
  });
  await openGame(page, { sound: '1' });
  await page.locator('#soundToggle').click(); // off
  await page.locator('#soundToggle').click(); // on: unlock throws internally, must be caught
  await page.locator('#placesToggle').click();
  await page.locator('.place-btn[data-place="house"]').click();
  await expect(page.locator('#dialogTitle')).toContainText('About Sumit');
  await page.keyboard.press('Escape');
  await expect(page.locator('#visitedCounter')).toHaveText('1/15');
});

test('split modules load; zoom controls and keyboard zoom work', async ({ page }) => {
  await openGame(page);
  const mods = await page.evaluate(() => ({
    camera: typeof window.QuestCamera.create,
    renderer: typeof window.QuestRenderer.create,
    input: typeof window.QuestInput.create,
  }));
  expect(mods).toEqual({ camera: 'function', renderer: 'function', input: 'function' });
  const before = await page.locator('#zoomLabel').textContent();
  await page.locator('#zoomIn').click();
  await expect(page.locator('#zoomLabel')).not.toHaveText(before);
  await page.locator('#zoomLabel').click();
  await expect(page.locator('#zoomLabel')).toHaveText('100%');
  await page.locator('#gameCanvas').focus();
  await page.keyboard.press('+');
  await expect(page.locator('#zoomLabel')).toHaveText('125%');
  await page.keyboard.press('0');
  await expect(page.locator('#zoomLabel')).toHaveText('100%');
  await page.locator('#centerBtn').click(); // recentre must not break the frame loop
  await expect(page.locator('#loadScreen')).toBeHidden();
});
