import { expect, test, type Page } from '@playwright/test';
import { RICK, SUMMER, characterCard, characterSection, selectCharacter } from './support/helpers';

const MORTY = 'Morty Smith';

/** The visible label: "Click to select" with a mouse, "Tap to select" on touch screens. */
function visibleHint(page: Page, slot: 1 | 2) {
  return characterSection(page, slot).getByText(/^(Click|Tap) to select$/).filter({ visible: true });
}

const heading = (page: Page, name: string) =>
  page.getByRole('heading', { name, exact: true, level: 2 });

test.describe('First-visit tour', () => {
  test('guides the two picks and then scrolls to the episodes', async ({ page, isMobile }) => {
    await page.goto('/');

    // Step 1: the first card of Character #1 is suggested.
    await expect(visibleHint(page, 1)).toHaveCount(1);
    await expect(visibleHint(page, 2)).toHaveCount(0);
    await expect(characterCard(page, 1, RICK)).toHaveAccessibleDescription(/Suggested pick/);

    // Step 2: Rick is taken, so Character #2 suggests the next one, Morty.
    await selectCharacter(page, 1, RICK, 1);
    await expect(visibleHint(page, 1)).toHaveCount(0);
    await expect(visibleHint(page, 2)).toHaveCount(1);
    await expect(characterCard(page, 2, MORTY)).toHaveAccessibleDescription(/Suggested pick/);
    // Stacked layout: Character #2 is below the fold, so the tour brings it up.
    if (isMobile) await expect(heading(page, 'Character #2')).toBeInViewport();

    // Done: the page lands on the comparison and the tour is over for good.
    await selectCharacter(page, 2, SUMMER, 3);
    await expect(heading(page, 'Episodes')).toBeInViewport();
    await expect(visibleHint(page, 2)).toHaveCount(0);
    // Persisted before reloading, so the check below proves the stored state, not a slow hydration.
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem('rm-onboarding-v1')))
      .toContain('"completed":true');

    await page.goto('/');
    // Stored state is read after hydration, when the favorite stars turn on: check after that.
    await expect(
      characterSection(page, 1).getByRole('button', { name: `Add ${RICK} to favorites`, exact: true }),
    ).toBeEnabled();
    await expect(visibleHint(page, 1)).toHaveCount(0);
  });
});
