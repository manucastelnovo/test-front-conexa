import { expect, test } from '@playwright/test';
import {
  RICK,
  SUMMER,
  characterCard,
  characterSection,
  episodeRegions,
  expectRickAndSummerEpisodes,
  selectCharacter,
} from './helpers';

test.describe('Character selection', () => {
  test('starts with Rick Sanchez selected as Character #1', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveURL(/[?&]c1=1(&|$)/);
    await expect(characterCard(page, 1, RICK)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('Select a character in Character #2', { exact: true })).toBeVisible();
  });

  test('deselecting the default character leaves nothing selected', async ({ page }) => {
    await page.goto('/');
    await expect(characterCard(page, 1, RICK)).toHaveAttribute('aria-pressed', 'true');

    await characterCard(page, 1, RICK).click();

    await expect(page).not.toHaveURL(/c1=1/);
    await expect(characterCard(page, 1, RICK)).toHaveAttribute('aria-pressed', 'false');
    await page.reload();
    await expect(characterCard(page, 1, RICK)).toHaveAttribute('aria-pressed', 'false');
  });

  test('marks the selected cards as pressed and blocks them on the other side', async ({ page }) => {
    await page.goto('/?c1=');

    await selectCharacter(page, 1, RICK, 1);

    await expect(characterCard(page, 1, RICK)).toHaveAttribute('aria-pressed', 'true');
    await expect(characterCard(page, 1, SUMMER)).toHaveAttribute('aria-pressed', 'false');
    await expect(characterCard(page, 2, RICK)).toBeDisabled();
    await expect(
      characterSection(page, 2).getByText('Already selected as Character #1'),
    ).toBeVisible();
  });

  test('paginates Character #1 without touching Character #2', async ({ page }) => {
    await page.goto('/');
    const first = characterSection(page, 1);
    const second = characterSection(page, 2);

    await first.getByRole('navigation', { name: 'Character #1 pages' })
      .getByRole('button', { name: 'Next' }).click();

    await expect(page).toHaveURL(/[?&]p1=2(&|$)/);
    await expect(first.getByText('Page 2 of 42')).toBeVisible();
    await expect(first.getByRole('button', { name: RICK, exact: true })).toHaveCount(0);
    await expect(second.getByText('Page 1 of 42')).toBeVisible();
    await expect(second.getByRole('button', { name: RICK, exact: true })).toBeVisible();
  });

  test('keeps the selection and the episode lists after paginating', async ({ page }) => {
    await page.goto('/?c1=1&c2=3');
    await expectRickAndSummerEpisodes(page);

    await characterSection(page, 1).getByRole('button', { name: 'Next' }).click();

    await expect(page).toHaveURL(/[?&]p1=2(&|$)/);
    await expect(page).toHaveURL(/[?&]c1=1(&|$)/);
    await expect(page).toHaveURL(/[?&]c2=3(&|$)/);
    await expect(characterSection(page, 1).getByText('Page 2 of 42')).toBeVisible();
    await expectRickAndSummerEpisodes(page);
  });

  test('restores the previous selection with the browser Back button', async ({ page }) => {
    await page.goto('/');
    await selectCharacter(page, 2, SUMMER, 3);
    await expectRickAndSummerEpisodes(page);

    await page.goBack();

    await expect(page).not.toHaveURL(/c2=/);
    await expect(characterCard(page, 1, RICK)).toHaveAttribute('aria-pressed', 'true');
    await expect(characterCard(page, 2, SUMMER)).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByText('Select a character in Character #2', { exact: true })).toBeVisible();
    await expect(episodeRegions(page).shared).toHaveCount(0);
  });

  test('swaps Character #1 and Character #2', async ({ page }) => {
    await page.goto('/');
    const swap = page.getByRole('button', { name: 'Swap Character #1 and Character #2' });
    await expect(swap).toBeDisabled();

    await selectCharacter(page, 2, SUMMER, 3);
    await expect(swap).toBeEnabled();
    await swap.click();

    await expect(page).toHaveURL(/[?&]c1=3(&|$)/);
    await expect(page).toHaveURL(/[?&]c2=1(&|$)/);
    await expect(characterCard(page, 1, SUMMER)).toHaveAttribute('aria-pressed', 'true');
    await expect(characterCard(page, 2, RICK)).toHaveAttribute('aria-pressed', 'true');
    const { onlyFirst, onlySecond } = episodeRegions(page);
    await expect(onlyFirst.getByText(`No episodes with only ${SUMMER}.`)).toBeVisible();
    await expect(onlySecond.getByRole('listitem')).toHaveCount(9);
  });

  test('shows a recoverable empty page for an out-of-range page number', async ({ page }) => {
    await page.goto('/?p1=999');
    const first = characterSection(page, 1);

    await expect(first.getByText('No characters on this page.')).toBeVisible();
    await first.getByRole('button', { name: 'Go to first page' }).click();

    await expect(page).toHaveURL(/[?&]p1=1(&|$)/);
    await expect(first.getByText('Page 1 of 42')).toBeVisible();
    await expect(first.getByRole('button', { name: RICK, exact: true })).toBeVisible();
  });
});
