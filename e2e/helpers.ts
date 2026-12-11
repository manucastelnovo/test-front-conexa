import { expect, type Page } from '@playwright/test';

export const RICK = 'Rick Sanchez';
export const SUMMER = 'Summer Smith';

/** "Character #1" also matches "Character #1 - Only Episodes" as a substring, so match exactly. */
export function characterSection(page: Page, slot: 1 | 2) {
  return page.getByRole('region', { name: `Character #${slot}`, exact: true });
}

export function characterCard(page: Page, slot: 1 | 2, name: string) {
  return characterSection(page, slot).getByRole('button', { name, exact: true });
}

export function episodeRegions(page: Page) {
  return {
    onlyFirst: page.getByRole('region', { name: 'Character #1 - Only Episodes' }),
    shared: page.getByRole('region', { name: 'Character #1 & Character #2 - Shared Episodes' }),
    onlySecond: page.getByRole('region', { name: 'Character #2 - Only Episodes' }),
  };
}

/** Selects a card and waits for the URL to carry the selection (the server re-renders from it). */
export async function selectCharacter(page: Page, slot: 1 | 2, name: string, id: number) {
  await characterCard(page, slot, name).click();
  await expect(page).toHaveURL(new RegExp(`[?&]c${slot}=${id}(&|$)`));
  await expect(characterCard(page, slot, name)).toHaveAttribute('aria-pressed', 'true');
}

/** Rick (#1) + Summer (#2): 9 only-Rick, 42 shared, 0 only-Summer (static API data). */
export async function expectRickAndSummerEpisodes(page: Page) {
  const { onlyFirst, shared, onlySecond } = episodeRegions(page);
  await expect(onlyFirst.getByRole('listitem')).toHaveCount(9);
  await expect(shared.getByRole('listitem')).toHaveCount(42);
  await expect(onlySecond.getByRole('listitem')).toHaveCount(0);
  await expect(onlySecond.getByText(`No episodes with only ${SUMMER}.`)).toBeVisible();
}
