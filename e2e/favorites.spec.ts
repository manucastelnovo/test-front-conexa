import { expect, test, type Page } from '@playwright/test';
import { SUMMER, characterCard, characterSection, selectCharacter, RICK } from './helpers';

/** On mobile the favorites live in a drawer behind the "Favorites" toggle of the top bar. */
async function openFavorites(page: Page, isMobile: boolean) {
  const sidebar = page.getByRole('complementary', { name: 'Sidebar' });
  if (isMobile) {
    const toggle = sidebar.getByRole('button', { name: 'Favorites', exact: true });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  }
  const favorites = sidebar.getByRole('region', { name: 'Favorites' });
  await expect(favorites).toBeVisible();
  return favorites;
}

test.describe('Favorites', () => {
  test('starts empty', async ({ page, isMobile }) => {
    await page.goto('/');

    const favorites = await openFavorites(page, isMobile);

    await expect(favorites.getByText('No favorites yet.')).toBeVisible();
  });

  test('persists a favorite across reloads and uses it as Character #2', async ({
    page,
    isMobile,
  }) => {
    await page.goto('/');
    await selectCharacter(page, 1, RICK, 1);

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

    const favorites = await openFavorites(page, isMobile);
    const item = favorites
      .getByRole('list', { name: 'Favorite characters' })
      .getByRole('listitem')
      .filter({ hasText: SUMMER });
    await expect(item).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('rm-favorites-v1'))).toContain('3');

    await item.getByRole('button', { name: 'Use as #2' }).click();

    await expect(page).toHaveURL(/[?&]c2=3(&|$)/);
    await expect(characterCard(page, 2, SUMMER)).toHaveAttribute('aria-pressed', 'true');
    await expect(
      page.getByRole('region', { name: 'Character #1 & Character #2 - Shared Episodes' })
        .getByRole('listitem'),
    ).toHaveCount(42);
  });
});
