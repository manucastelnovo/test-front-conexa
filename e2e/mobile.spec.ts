import { expect, test } from '@playwright/test';
import { SUMMER, characterSection, expectRickAndSummerEpisodes, selectCharacter } from './helpers';

test.describe('Mobile layout', () => {
  test.skip(({ isMobile }) => !isMobile, 'Mobile-only layout checks');

  test('stacks the sections and runs the same selection flow', async ({ page }) => {
    await page.goto('/');
    const first = characterSection(page, 1);
    const second = characterSection(page, 2);
    // boundingBox() does not auto-wait: let the streamed sections paint before measuring.
    await expect(first).toBeVisible();
    await expect(second).toBeVisible();

    const firstBox = await first.boundingBox();
    const secondBox = await second.boundingBox();
    expect(firstBox && secondBox && secondBox.y >= firstBox.y + firstBox.height).toBe(true);

    await expect(page).toHaveURL(/[?&]c1=1(&|$)/);
    await selectCharacter(page, 2, SUMMER, 3);

    await expectRickAndSummerEpisodes(page);
  });

  test('does not overflow the viewport horizontally', async ({ page }) => {
    await page.goto('/?c1=1&c2=3');
    await expectRickAndSummerEpisodes(page);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
