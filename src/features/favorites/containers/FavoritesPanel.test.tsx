import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => import('@/test/mockNavigation'));
import { push, resetNavigationMock, setSearchParams } from '@/test/mockNavigation';
import { createFakeRepository } from '@/test/fakeRepository';
import { resetCharacterCache } from '../store/favoriteCharacterCache';
import { useFavoritesStore } from '../store/useFavoritesStore';
import { FavoritesPanel } from './FavoritesPanel';

beforeEach(() => {
  resetNavigationMock();
  resetCharacterCache();
  useFavoritesStore.setState({ characterIds: [] });
});

function favoriteItem(name: string): HTMLElement {
  const item = screen
    .getAllByRole('listitem')
    .find((element) => within(element).queryByText(name) !== null);
  if (!item) throw new Error(`No favorite named ${name}`);
  return item;
}

/** The deck is closed by default: open it to reach the full, interactive list. */
async function openDeck() {
  await userEvent.click(await screen.findByRole('button', { name: /^Show favorites:/ }));
}

describe('FavoritesPanel', () => {
  it('shows a hint when there are no favorites', async () => {
    render(<FavoritesPanel repository={createFakeRepository()} />);

    expect(await screen.findByText('No favorites yet.')).toBeInTheDocument();
  });

  it('lists the favorite characters newest first once the deck is opened', async () => {
    useFavoritesStore.setState({ characterIds: [3, 1] });
    render(<FavoritesPanel repository={createFakeRepository()} />);

    await openDeck();

    const list = screen.getByRole('list', { name: 'Favorite characters' });
    const names = within(list)
      .getAllByRole('listitem')
      .map((item) => within(item).getByText(/smith|sanchez/i).textContent);
    expect(names).toEqual(['Rick Sanchez', 'Summer Smith']);
  });

  it('stacks at most three layers with the newest favorite on top and counts the rest', async () => {
    useFavoritesStore.setState({ characterIds: [1, 2, 3, 47, 244] });
    render(<FavoritesPanel repository={createFakeRepository()} />);

    const deck = await screen.findByRole('button', { name: /^Show favorites:/ });

    // Five favorites: the newest is the visible card, two more are layers, "+2" counts the rest.
    expect(deck).toHaveAccessibleName(/Mr\. Poopybutthole/);
    expect(deck).toHaveTextContent('+2');
    expect(deck).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('list', { name: 'Favorite characters' })).not.toBeInTheDocument();
  });

  it('closes the deck with Escape', async () => {
    useFavoritesStore.setState({ characterIds: [1] });
    render(<FavoritesPanel repository={createFakeRepository()} />);

    await openDeck();
    expect(screen.getByRole('list', { name: 'Favorite characters' })).toBeVisible();
    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('list', { name: 'Favorite characters' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Show favorites:/ })).toHaveFocus();
  });

  it('"Use as Character #1" pushes c1 with the favorite id', async () => {
    useFavoritesStore.setState({ characterIds: [1] });
    setSearchParams('p1=2');
    render(<FavoritesPanel repository={createFakeRepository()} />);

    await openDeck();
    await userEvent.click(within(favoriteItem('Rick Sanchez')).getByRole('button', { name: 'Use Rick Sanchez as Character #1' }));

    expect(push).toHaveBeenCalledWith('/?p1=2&c1=1', { scroll: false });
    expect(screen.getByRole('list', { name: 'Favorite characters' })).toBeVisible();
  });

  it('"Use as Character #2" pushes c2 and is disabled for an already selected character', async () => {
    useFavoritesStore.setState({ characterIds: [1, 3] });
    setSearchParams('c1=1');
    render(<FavoritesPanel repository={createFakeRepository()} />);

    await openDeck();
    expect(within(favoriteItem('Rick Sanchez')).getByRole('button', { name: 'Use Rick Sanchez as Character #2' })).toBeDisabled();
    await userEvent.click(within(favoriteItem('Summer Smith')).getByRole('button', { name: 'Use Summer Smith as Character #2' }));

    expect(push).toHaveBeenCalledWith('/?c1=1&c2=3', { scroll: false });
  });

  it('marks only the slot that holds the character as pressed', async () => {
    useFavoritesStore.setState({ characterIds: [1, 3] });
    setSearchParams('c1=1');
    render(<FavoritesPanel repository={createFakeRepository()} />);

    await openDeck();
    const rick = within(favoriteItem('Rick Sanchez'));
    const summer = within(favoriteItem('Summer Smith'));
    expect(rick.getByRole('button', { name: 'Use Rick Sanchez as Character #1' })).toHaveAttribute('aria-pressed', 'true');
    expect(rick.getByRole('button', { name: 'Use Rick Sanchez as Character #2' })).toHaveAttribute('aria-pressed', 'false');
    expect(summer.getByRole('button', { name: 'Use Summer Smith as Character #1' })).toHaveAttribute('aria-pressed', 'false');
    expect(summer.getByRole('button', { name: 'Use Summer Smith as Character #2' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('clicking the pressed slot clears that selection', async () => {
    useFavoritesStore.setState({ characterIds: [1] });
    setSearchParams('c1=1&c2=3');
    render(<FavoritesPanel repository={createFakeRepository()} />);

    await openDeck();
    await userEvent.click(within(favoriteItem('Rick Sanchez')).getByRole('button', { name: 'Use Rick Sanchez as Character #1' }));

    expect(push).toHaveBeenCalledWith('/?c2=3', { scroll: false });
  });

  it('removes a favorite from the panel', async () => {
    useFavoritesStore.setState({ characterIds: [1] });
    render(<FavoritesPanel repository={createFakeRepository()} />);

    await openDeck();
    await userEvent.click(screen.getByRole('button', { name: 'Remove Rick Sanchez from favorites' }));

    expect(useFavoritesStore.getState().characterIds).toEqual([]);
    expect(await screen.findByText('No favorites yet.')).toBeInTheDocument();
  });

  it('shows an error with Retry when the favorites cannot be loaded', async () => {
    useFavoritesStore.setState({ characterIds: [1] });
    const repository = createFakeRepository({
      getCharactersByIds: () => Promise.reject(new Error('boom')),
    });
    render(<FavoritesPanel repository={repository} />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load your favorites.');
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });

  it('renders nothing from localStorage before hydration (server HTML)', () => {
    useFavoritesStore.setState({ characterIds: [1] });

    const html = renderToString(<FavoritesPanel repository={createFakeRepository()} />);

    expect(html).toContain('Favorites');
    expect(html).not.toContain('Rick Sanchez');
    expect(html).not.toContain('No favorites yet');
    // The slot is reserved with a skeleton, so hydrating does not shift the layout.
    expect(html).toContain('Loading favorites');
  });
});
