import { expect, test, type Page } from '@playwright/test';
import { SUMMER, characterCard, characterSection, RICK } from './support/helpers';

/** Favorites rail between the page header and the character columns (all viewports). */
async function openFavorites(page: Page) {
  const favorites = page.getByRole('region', { name: 'Favorites', exact: true });
  await expect(favorites).toBeVisible();
  return favorites;
}

test.describe('Favorites', () => {
  test('starts empty', async ({ page }) => {
    await page.goto('/');

    const favorites = await openFavorites(page);

    await expect(favorites.getByText('No favorites yet.')).toBeVisible();
  });

  test('adding the first favorite does not shift the layout', async ({ page }) => {
    await page.goto('/');
    const favorites = await openFavorites(page);
    await expect(favorites.getByText('No favorites yet.')).toBeVisible();
    // Measure the loaded column, not the streamed-in skeleton it replaces.
    await expect(characterCard(page, 1, RICK)).toBeVisible();
    const label = favorites.getByRole('heading', { name: 'Favorites' });
    const columns = characterSection(page, 1);
    const before = { label: await label.boundingBox(), columns: await columns.boundingBox() };

    await columns.getByRole('button', { name: `Add ${RICK} to favorites`, exact: true }).click();
    await expect(favorites.getByRole('button', { name: /^Show favorites:/ })).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));

    expect(await label.boundingBox()).toEqual(before.label);
    expect(await columns.boundingBox()).toEqual(before.columns);
  });

  test('persists a favorite across reloads and uses it as Character #2', async ({ page }) => {
    await page.goto('/?c1=1');
    await expect(characterCard(page, 1, RICK)).toHaveAttribute('aria-pressed', 'true');

    const star = characterSection(page, 1).getByRole('button', {
      name: `Add ${SUMMER} to favorites`,
      exact: true,
    });
    await star.click();
    await expect(
      characterSection(page, 1).getByRole('button', {
        name: `Remove ${SUMMER} from favorites`,
        exact: true,
      }),
    ).toHaveAttribute('aria-pressed', 'true');

    await page.reload();

    const favorites = await openFavorites(page);
    const deck = favorites.getByRole('button', { name: new RegExp(`^Show favorites: ${SUMMER}`) });
    await deck.click();
    await expect(deck).toHaveAttribute('aria-expanded', 'true');
    const item = favorites
      .getByRole('list', { name: 'Favorite characters' })
      .getByRole('listitem')
      .filter({ hasText: SUMMER });
    await expect(item).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('rm-favorites-v1'))).toContain('3');

    await item.getByRole('button', { name: `Use ${SUMMER} as Character #2` }).click();
    // Picking keeps the list open, so several changes can be made in a row.
    await expect(deck).toHaveAttribute('aria-expanded', 'true');
    await expect(item.getByRole('button', { name: `Use ${SUMMER} as Character #2` })).toHaveAttribute('aria-pressed', 'true');

    await expect(page).toHaveURL(/[?&]c2=3(&|$)/);
    await expect(characterCard(page, 2, SUMMER)).toHaveAttribute('aria-pressed', 'true');
    await expect(
      page.getByRole('region', { name: 'Character #1 & Character #2 - Shared Episodes' })
        .getByRole('listitem'),
    ).toHaveCount(42);
  });
});
