import { expect, test } from '@playwright/test';

test.describe('Link previews', () => {
  test.skip(({ isMobile }) => isMobile, 'Server responses do not depend on the device');

  test('names the pair and points og:image to its own preview', async ({ page }) => {
    await page.goto('/?c1=1&c2=3');

    await expect(page).toHaveTitle('Rick Sanchez vs Summer Smith · Multiverse Match');
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      /\/og\?c1=1&c2=3$/,
    );
  });

  test('serves a PNG preview for a pair, and the generic one for anything else', async ({ request }) => {
    for (const query of ['c1=1&c2=3', 'c1=abc', 'c1=1&c2=99999', '']) {
      const response = await request.get(`/og?${query}`);
      expect(response.status(), query).toBe(200);
      expect(response.headers()['content-type'], query).toBe('image/png');
    }
  });
});
