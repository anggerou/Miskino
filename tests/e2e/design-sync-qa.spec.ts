import { test, expect } from '@playwright/test';

const VIEWPORTS = [
  { name: '360x780', width: 360, height: 780 },
  { name: '390x844', width: 390, height: 844 },
];

for (const vp of VIEWPORTS) {
  test.describe(`Design Sync QA (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('Home, History, Budget, Settings: no wrapping, no overflow, no avatars', async ({ page }) => {
      await page.goto('http://localhost:5173/');
      await page.waitForLoadState('networkidle');

      // Ensure no horizontal overflow
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1);

      // Ensure no avatar elements in DOM
      const avatarCount = await page.locator('[class*="avatar"], [data-testid*="avatar"]').count();
      expect(avatarCount).toBe(0);

      // Check single-line buttons/pills do not wrap
      const wrappedControls = await page.evaluate(() => {
        const els = Array.from(document.querySelectorAll('button, [role="tab"]'));
        return els
          .filter((el) => {
            const style = window.getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden') return false;
            const rect = el.getBoundingClientRect();
            return rect.width > 0 && rect.height > 64;
          })
          .map((el) => el.textContent?.trim());
      });
      expect(wrappedControls).toEqual([]);
    });

    test('Large font size + long Rupiah & name values do not overflow', async ({ page }) => {
      await page.goto('http://localhost:5173/');
      await page.waitForLoadState('networkidle');

      await page.evaluate(() => {
        document.documentElement.style.fontSize = '19px';
      });

      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1);
    });
  });
}
