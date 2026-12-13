import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => import('@/test-utils/mockNavigation'));
import { push } from '@/test-utils/mockNavigation';
import { FavoritesPanel, useFavoritesStore } from '@/features/favorites';
import { resetCharacterCache } from '@/features/favorites/store/favoriteCharacterCache';
import type { Character } from '@/shared/types';
import { createFakeRepository } from '@/test-utils/fakeRepository';
import { rick } from '@/test-utils/fixtures/characters';
import { renderHome, resetHome } from '@/test-utils/renderHome';

const STORAGE_KEY = 'rm-favorites-v1';

const favoritesRegion = () => within(screen.getByRole('region', { name: 'Favorites' }));
const firstColumn = () => within(screen.getByRole('region', { name: 'Character #1' }));
const favoritesList = () => within(screen.getByRole('list', { name: 'Favorite characters' }));
const listedNames = () =>
  favoritesList()
    .getAllByRole('listitem')
    .map((item) => within(item).getByText(/\w/, { selector: 'span' }).textContent);

/** The deck starts closed: open it to reach the full, interactive list. */
async function openDeck() {
  await userEvent.click(await favoritesRegion().findByRole('button', { name: /^Show favorites:/ }));
}

beforeEach(() => resetHome());

describe('Favorites (beyond the brief)', () => {
  it('the star adds and removes a favorite without selecting the character', async () => {
    await renderHome();

    await userEvent.click(await firstColumn().findByRole('button', { name: 'Add Rick Sanchez to favorites' }));

    const star = firstColumn().getByRole('button', { name: 'Remove Rick Sanchez from favorites' });
    expect(star).toHaveAttribute('aria-pressed', 'true');
    expect(favoritesRegion().getByRole('button', { name: /^Show favorites:/ })).toHaveAccessibleName(
      /Rick Sanchez/,
    );
    expect(firstColumn().getByRole('button', { name: 'Rick Sanchez' })).toHaveAttribute('aria-pressed', 'false');
    expect(push).not.toHaveBeenCalled();

    await userEvent.click(star);

    expect(favoritesRegion().getByText('No favorites yet.')).toBeInTheDocument();
  });

  it('keeps the favorites after a reload', async () => {
    const first = await renderHome();
    await userEvent.click(await firstColumn().findByRole('button', { name: 'Add Rick Sanchez to favorites' }));
    await userEvent.click(firstColumn().getByRole('button', { name: 'Add Summer Smith to favorites' }));
    first.unmount();

    // Reload: memory is gone (store and resolved details), only localStorage is left.
    const saved = localStorage.getItem(STORAGE_KEY) ?? '';
    useFavoritesStore.setState({ characterIds: [] });
    localStorage.setItem(STORAGE_KEY, saved);
    resetCharacterCache();
    await act(() => useFavoritesStore.persist.rehydrate());
    await renderHome();

    expect(await firstColumn().findByRole('button', { name: 'Remove Rick Sanchez from favorites' })).toBeInTheDocument();
    await openDeck();
    expect(listedNames()).toEqual(['Summer Smith', 'Rick Sanchez']);
  });

  it('lists the newest first, and a favorite can be used as Character #1 or #2', async () => {
    useFavoritesStore.setState({ characterIds: [3, 1] });
    await renderHome('c1=1');

    await openDeck();
    expect(listedNames()).toEqual(['Rick Sanchez', 'Summer Smith']);

    const rickAs = (slot: 1 | 2) =>
      favoritesList().getByRole('button', { name: `Use Rick Sanchez as Character #${slot}` });
    const summerAs = (slot: 1 | 2) =>
      favoritesList().getByRole('button', { name: `Use Summer Smith as Character #${slot}` });
    // Only the slot holding the character is pressed; the other side is blocked.
    expect(rickAs(1)).toHaveAttribute('aria-pressed', 'true');
    expect(rickAs(2)).toBeDisabled();
    expect(summerAs(1)).toHaveAttribute('aria-pressed', 'false');
    expect(summerAs(2)).toHaveAttribute('aria-pressed', 'false');

    await userEvent.click(summerAs(2));
    expect(push).toHaveBeenLastCalledWith('/?c1=1&c2=3', { scroll: false });
    // Picking keeps the list open, so several changes can be made in a row.
    expect(screen.getByRole('list', { name: 'Favorite characters' })).toBeVisible();

    await userEvent.click(rickAs(1));
    expect(push).toHaveBeenLastCalledWith('/', { scroll: false });

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('list', { name: 'Favorite characters' })).not.toBeInTheDocument();
    expect(favoritesRegion().getByRole('button', { name: /^Show favorites:/ })).toHaveFocus();
  });

  it('removes a favorite from the deck', async () => {
    useFavoritesStore.setState({ characterIds: [1] });
    await renderHome();

    await openDeck();
    await userEvent.click(favoritesList().getByRole('button', { name: 'Remove Rick Sanchez from favorites' }));

    expect(favoritesRegion().getByText('No favorites yet.')).toBeInTheDocument();
    expect(firstColumn().getByRole('button', { name: 'Add Rick Sanchez to favorites' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('shows a load failure with a Retry that tries again', async () => {
    useFavoritesStore.setState({ characterIds: [1] });
    const getCharactersByIds = vi
      .fn<(ids: number[]) => Promise<Character[]>>()
      .mockRejectedValueOnce(new Error('API 500'))
      .mockResolvedValueOnce([rick]);
    await renderHome('', { repository: createFakeRepository({ getCharactersByIds }) });

    expect(await favoritesRegion().findByRole('alert')).toHaveTextContent('Could not load your favorites.');
    await userEvent.click(favoritesRegion().getByRole('button', { name: 'Retry' }));

    expect(await favoritesRegion().findByRole('button', { name: /^Show favorites:\s*Rick Sanchez/ })).toBeInTheDocument();
  });

  it('renders nothing from localStorage before hydration, only a placeholder', () => {
    useFavoritesStore.setState({ characterIds: [1] });

    const html = renderToString(<FavoritesPanel repository={createFakeRepository()} />);

    expect(html).toContain('Favorites');
    expect(html).toContain('Loading favorites');
    expect(html).not.toContain('Rick Sanchez');
    expect(html).not.toContain('No favorites yet');
  });
});
