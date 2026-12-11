import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => import('@/test/mockNavigation'));
import { push, resetNavigationMock, setSearchParams } from '@/test/mockNavigation';
import { createFakeRepository } from '@/test/fakeRepository';
import { useFavoritesStore } from '../store/useFavoritesStore';
import { FavoritesPanel } from './FavoritesPanel';

beforeEach(() => {
  resetNavigationMock();
  useFavoritesStore.setState({ characterIds: [] });
});

function favoriteItem(name: string): HTMLElement {
  const item = screen
    .getAllByRole('listitem')
    .find((element) => within(element).queryByText(name) !== null);
  if (!item) throw new Error(`No favorite named ${name}`);
  return item;
}

describe('FavoritesPanel', () => {
  it('shows a hint when there are no favorites', async () => {
    render(<FavoritesPanel repository={createFakeRepository()} />);

    expect(await screen.findByText('No favorites yet.')).toBeInTheDocument();
  });

  it('lists the favorite characters resolved from their stored ids', async () => {
    useFavoritesStore.setState({ characterIds: [3, 1] });
    render(<FavoritesPanel repository={createFakeRepository()} />);

    const list = await screen.findByRole('list', { name: 'Favorite characters' });
    const names = within(list)
      .getAllByRole('listitem')
      .map((item) => within(item).getByText(/smith|sanchez/i).textContent);
    expect(names).toEqual(['Summer Smith', 'Rick Sanchez']);
  });

  it('"Use as #1" pushes c1 with the favorite id', async () => {
    useFavoritesStore.setState({ characterIds: [1] });
    setSearchParams('p1=2');
    render(<FavoritesPanel repository={createFakeRepository()} />);

    await screen.findByText('Rick Sanchez');
    await userEvent.click(within(favoriteItem('Rick Sanchez')).getByRole('button', { name: 'Use as #1' }));

    expect(push).toHaveBeenCalledWith('/?p1=2&c1=1', { scroll: false });
  });

  it('"Use as #2" pushes c2 and is disabled for an already selected character', async () => {
    useFavoritesStore.setState({ characterIds: [1, 3] });
    setSearchParams('c1=1');
    render(<FavoritesPanel repository={createFakeRepository()} />);

    await screen.findByText('Summer Smith');
    expect(within(favoriteItem('Rick Sanchez')).getByRole('button', { name: 'Use as #2' })).toBeDisabled();
    await userEvent.click(within(favoriteItem('Summer Smith')).getByRole('button', { name: 'Use as #2' }));

    expect(push).toHaveBeenCalledWith('/?c1=1&c2=3', { scroll: false });
  });

  it('removes a favorite from the panel', async () => {
    useFavoritesStore.setState({ characterIds: [1] });
    render(<FavoritesPanel repository={createFakeRepository()} />);

    await userEvent.click(await screen.findByRole('button', { name: 'Remove Rick Sanchez from favorites' }));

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
    expect(html).not.toContain('Loading favorites');
  });
});
