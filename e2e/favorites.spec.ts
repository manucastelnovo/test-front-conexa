import { expect, test } from '@playwright/test';
import { SUMMER, characterSection, selectCharacter, RICK } from './helpers';

// The favorites list has no place in the UI until the navigation menu lands; until then
// this covers the part that is still visible: the star on each card and its persistence.
test.describe('Favorites', () => {
  test('persists a favorite across reloads', async ({ page }) => {
    await page.goto('/');
    await selectCharacter(page, 1, RICK, 1);

    await characterSection(page, 1)
      .getByRole('button', { name: `Add ${SUMMER} to favorites`, exact: true })
      .click();
    const removeStar = characterSection(page, 1).getByRole('button', {
      name: `Remove ${SUMMER} from favorites`,
      exact: true,
    });
    await expect(removeStar).toHaveAttribute('aria-pressed', 'true');

    await page.reload();

    await expect(removeStar).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => localStorage.getItem('rm-favorites-v1'))).toContain('3');
  });
});
