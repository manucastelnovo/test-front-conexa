import { expect, test } from '@playwright/test';
import {
  RICK,
  SUMMER,
  episodeRegions,
  expectRickAndSummerEpisodes,
  selectCharacter,
} from './helpers';

test.describe('Episode comparison', () => {
  test('hides every episode list until both characters are selected', async ({ page }) => {
    await page.goto('/?c1=');

    await expect(
      page.getByText('Select a character in Character #1 and Character #2'),
    ).toBeVisible();
    const { onlyFirst, shared, onlySecond } = episodeRegions(page);
    await expect(onlyFirst).toHaveCount(0);
    await expect(shared).toHaveCount(0);
    await expect(onlySecond).toHaveCount(0);
  });

  test('keeps the lists hidden when only Character #1 is selected', async ({ page }) => {
    await page.goto('/?c1=');

    await selectCharacter(page, 1, RICK, 1);

    await expect(page.getByText('Select a character in Character #2', { exact: true })).toBeVisible();
    await expect(episodeRegions(page).shared).toHaveCount(0);
  });

  test('shows 9 / 42 / 0 episodes for Rick and Summer, with the empty message', async ({ page }) => {
    await page.goto('/?c1=');

    await selectCharacter(page, 1, RICK, 1);
    await selectCharacter(page, 2, SUMMER, 3);

    await expectRickAndSummerEpisodes(page);
    const { onlyFirst } = episodeRegions(page);
    await expect(onlyFirst.getByText(`09 episodes · ${RICK}`)).toBeVisible();
    await expect(onlyFirst.getByRole('listitem').first()).toHaveText(
      'S01E01 - Pilot - December 2, 2013',
    );
  });

  test('renders the three lists straight from a shared URL, with no clicks', async ({ page }) => {
    await page.goto('/?c1=1&c2=3');

    await expectRickAndSummerEpisodes(page);
    // 42 shared out of 51 distinct episodes.
    await expect(page.getByRole('group', { name: 'Compared characters' })).toContainText(
      '82% · 42 of 51',
    );
    await expect(page.getByRole('button', { name: 'Copy link' })).toBeVisible();
  });
});
