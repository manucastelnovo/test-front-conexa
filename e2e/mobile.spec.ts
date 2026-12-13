import { expect, test } from '@playwright/test';
import { RICK, SUMMER, characterSection, expectRickAndSummerEpisodes, selectCharacter } from './support/helpers';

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

    await selectCharacter(page, 1, RICK, 1);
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

test.describe('Section jump button', () => {
  test('cycles through Character #2, Episodes and back to Character #1 on phones', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'Mobile-only shortcut');
    await page.goto('/?c1=1&c2=3');
    await expectRickAndSummerEpisodes(page);
    const heading = (name: string) => page.getByRole('heading', { name, exact: true, level: 2 });

    // At the top the user is on (or above) Character #1: the next stop is Character #2.
    const toSecond = page.getByRole('button', { name: 'Go to Character #2' });
    await expect(toSecond).toBeVisible();
    await expect(toSecond).toContainText('Character #2');
    await toSecond.click();
    await expect(heading('Character #2')).toBeInViewport();
    await expect(heading('Character #2')).toBeFocused();

    const toEpisodes = page.getByRole('button', { name: 'Go to Episodes' });
    await expect(toEpisodes).toContainText('Episodes');
    await toEpisodes.click();
    await expect(heading('Episodes')).toBeInViewport();
    await expect(heading('Episodes')).toBeFocused();

    // From the last section it leads back up.
    const toFirst = page.getByRole('button', { name: 'Go to Character #1' });
    await expect(toFirst).toContainText('Character #1');
    await toFirst.click();
    await expect(heading('Character #1')).toBeInViewport();
    await expect(heading('Character #1')).toBeFocused();
    await expect(page.getByRole('button', { name: 'Go to Character #2' })).toBeVisible();
  });

  test('is not shown on desktop', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Desktop-only check');
    await page.goto('/?c1=1&c2=3');
    await expectRickAndSummerEpisodes(page);

    await expect(page.getByRole('button', { name: /^Go to/ })).toBeHidden();
  });
});
