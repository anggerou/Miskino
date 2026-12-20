import { test, expect } from '@playwright/test';

test.describe('Experimental New-Tab Navigation (390x844)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('tapping bottom tab opens a new page with the right route when flag is on', async ({ page, context }) => {
    await page.goto('http://localhost:5173/');
    await page.evaluate(() => localStorage.setItem('miskino.flag.NEW_TAB_NAVIGATION', 'true'));
    await page.reload();

    const [newPage] = await Promise.all([
      context.waitForEvent('page'),
      page.getByRole('link', { name: /History/i }).click(),
    ]);
    await newPage.waitForLoadState('networkidle');
    expect(newPage.url()).toContain('/history');
    expect(await newPage.title()).toContain('History');
    await newPage.close();
  });

  test('with flag off, bottom tab navigates in the same tab', async ({ page }) => {
    await page.goto('http://localhost:5173/');
    await page.evaluate(() => localStorage.setItem('miskino.flag.NEW_TAB_NAVIGATION', 'false'));
    await page.reload();

    await page.getByRole('link', { name: /Budget/i }).click();
    await expect(page).toHaveURL(/\/budget/);
  });

  test('deep link loads directly and sets document.title', async ({ page }) => {
    await page.goto('http://localhost:5173/budget');
    await page.waitForLoadState('networkidle');
    expect(await page.title()).toContain('Budget');
  });

  test('standalone PWA mode falls back to same-tab navigation even when flag is on', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window.navigator, 'standalone', { value: true });
    });
    await page.goto('http://localhost:5173/');
    await page.evaluate(() => localStorage.setItem('miskino.flag.NEW_TAB_NAVIGATION', 'true'));
    await page.reload();

    await page.getByRole('link', { name: /History/i }).click();
    await expect(page).toHaveURL(/\/history/);
  });
});
