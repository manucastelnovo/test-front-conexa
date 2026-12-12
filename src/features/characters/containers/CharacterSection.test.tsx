import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => import('@/test/mockNavigation'));
import { push, refresh, resetNavigationMock, setSearchParams } from '@/test/mockNavigation';
import { useFavoritesStore } from '@/features/favorites';
import { allCharacters, morty, rick } from '@/test/fixtures/characters';
import { holdNavigation, NavigationGate } from '@/test/navigationGate';
import type { CharacterPageResult } from '../loaders/loadCharacterPage';
import { CharacterSection } from './CharacterSection';

const readyPage: CharacterPageResult = {
  status: 'ready',
  data: { items: [rick, morty], page: 1, totalPages: 3 },
};

beforeEach(() => {
  resetNavigationMock();
  useFavoritesStore.setState({ characterIds: [] });
});

describe('CharacterSection', () => {
  it.each([1, 2] as const)('renders the title "Character #%i"', (slot) => {
    render(<CharacterSection slot={slot} result={readyPage} />);

    expect(screen.getByRole('region', { name: `Character #${slot}` })).toBeInTheDocument();
  });

  it('lists a full page of 10 characters, with pagination below', () => {
    render(
      <CharacterSection
        slot={1}
        result={{ status: 'ready', data: { items: allCharacters.slice(0, 10), page: 1, totalPages: 3 } }}
      />,
    );

    const list = screen.getByRole('list', { name: 'Character #1 options' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(10);
    expect(screen.getByRole('navigation', { name: 'Character #1 pages' })).toBeInTheDocument();
    expect(screen.getByText('Page 1 of 3')).toBeInTheDocument();
  });

  it.each([
    ['', 'Pick a character'],
    ['c1=2', 'Morty Smith'],
    ['c1=42', '#42 selected'],
  ])('with "%s" the header says "%s"', (params, meta) => {
    setSearchParams(params);
    render(<CharacterSection slot={1} result={readyPage} />);

    const region = screen.getByRole('region', { name: 'Character #1' });
    expect(within(region).getByText(`01 · ${meta}`)).toBeInTheDocument();
  });

  it('renders one card per character of the current page', () => {
    render(<CharacterSection slot={1} result={readyPage} />);

    const list = screen.getByRole('list', { name: 'Character #1 options' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(within(list).getByRole('button', { name: 'Rick Sanchez' })).toBeInTheDocument();
    expect(within(list).getByRole('button', { name: 'Morty Smith' })).toBeInTheDocument();
  });

  it('selecting a card pushes c1 and keeps the other params', async () => {
    setSearchParams('c2=3&p1=1&p2=2');
    render(<CharacterSection slot={1} result={readyPage} />);

    await userEvent.click(screen.getByRole('button', { name: 'Morty Smith' }));

    expect(push).toHaveBeenCalledWith('/?c2=3&p1=1&p2=2&c1=2', { scroll: false });
  });

  it('marks the character selected in the URL and unselects it on a second click', async () => {
    setSearchParams('c1=1&c2=3');
    render(<CharacterSection slot={1} result={readyPage} />);

    const card = screen.getByRole('button', { name: 'Rick Sanchez' });
    expect(card).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(card);

    expect(push).toHaveBeenCalledWith('/?c2=3', { scroll: false });
  });

  it('disables the card selected on the other side and says why', () => {
    setSearchParams('c1=1');
    render(<CharacterSection slot={2} result={readyPage} />);

    expect(screen.getByRole('button', { name: 'Rick Sanchez' })).toBeDisabled();
    expect(screen.getByText('Already selected as Character #1')).toBeInTheDocument();
  });

  it('going to the next page pushes p1=2 without losing the selection', async () => {
    setSearchParams('c1=1&c2=3&p2=2');
    render(<CharacterSection slot={1} result={readyPage} />);

    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(push).toHaveBeenCalledWith('/?c1=1&c2=3&p2=2&p1=2', { scroll: false });
  });

  it('paginates independently: Character #2 only writes p2', async () => {
    setSearchParams('p1=3');
    render(<CharacterSection slot={2} result={readyPage} />);

    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(push).toHaveBeenCalledWith('/?p1=3&p2=2', { scroll: false });
  });

  it('shows the error and a Retry button that refreshes the route', async () => {
    render(
      <CharacterSection slot={1} result={{ status: 'error', message: 'Could not load the characters.' }} />,
    );

    const region = screen.getByRole('region', { name: 'Character #1' });
    expect(within(region).getByRole('alert')).toHaveTextContent('Could not load the characters.');
    await userEvent.click(within(region).getByRole('button', { name: 'Retry' }));

    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('shows the empty state for an empty page', () => {
    render(
      <CharacterSection slot={1} result={{ status: 'ready', data: { items: [], page: 1, totalPages: 1 } }} />,
    );

    expect(screen.getByText('No characters on this page.')).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('offers a way back to the first page when the page is out of range', async () => {
    setSearchParams('c2=3&p1=999');
    render(
      <CharacterSection
        slot={1}
        result={{ status: 'ready', data: { items: [], page: 999, totalPages: 42 } }}
      />,
    );

    expect(screen.getByText('No characters on this page.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Go to first page' }));

    expect(push).toHaveBeenCalledWith('/?c2=3&p1=1', { scroll: false });
  });

  it('toggles a character as favorite from its card without selecting it', async () => {
    render(<CharacterSection slot={1} result={readyPage} />);

    await userEvent.click(await screen.findByRole('button', { name: 'Add Rick Sanchez to favorites' }));

    expect(useFavoritesStore.getState().characterIds).toEqual([1]);
    expect(screen.getByRole('button', { name: 'Remove Rick Sanchez from favorites' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(push).not.toHaveBeenCalled();
  });

  describe('when a new page arrives', () => {
    const scrollIntoView = vi.fn();
    let reducedMotion = false;
    const nextPage: CharacterPageResult = {
      status: 'ready',
      data: { items: [morty, rick], page: 2, totalPages: 3 },
    };

    beforeEach(() => {
      reducedMotion = false;
      vi.stubGlobal(
        'matchMedia',
        vi.fn((query: string) => ({ matches: query.includes('reduce') && reducedMotion, media: query })),
      );
      Element.prototype.scrollIntoView = scrollIntoView;
    });

    afterEach(() => {
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
      scrollIntoView.mockReset();
    });

    /** Places the column top at `top` px from the viewport top (negative = scrolled past it). */
    function placeColumnTop(top: number) {
      const region = screen.getByRole('region', { name: 'Character #1' });
      region.getBoundingClientRect = () => ({ top }) as DOMRect;
      return region;
    }

    it('brings the column top back into view when it had scrolled away', () => {
      const { rerender } = render(<CharacterSection slot={1} result={readyPage} />);
      const region = placeColumnTop(-600);

      rerender(<CharacterSection slot={1} result={nextPage} />);

      expect(scrollIntoView).toHaveBeenCalledTimes(1);
      expect(scrollIntoView.mock.contexts[0]).toBe(region);
      expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    });

    it('jumps without animation when the user prefers reduced motion', () => {
      reducedMotion = true;
      const { rerender } = render(<CharacterSection slot={1} result={readyPage} />);
      placeColumnTop(-600);

      rerender(<CharacterSection slot={1} result={nextPage} />);

      expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto', block: 'start' });
    });

    it('stays put when the column top is still in view', () => {
      const { rerender } = render(<CharacterSection slot={1} result={readyPage} />);
      placeColumnTop(120);

      rerender(<CharacterSection slot={1} result={nextPage} />);

      expect(scrollIntoView).not.toHaveBeenCalled();
    });

    it('does not scroll on the first render, even with the column top out of view', () => {
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ top: -600 } as DOMRect);

      render(<CharacterSection slot={1} result={readyPage} />);

      expect(scrollIntoView).not.toHaveBeenCalled();
    });

    it('does not scroll when a new result keeps the same page', () => {
      const { rerender } = render(<CharacterSection slot={1} result={readyPage} />);
      placeColumnTop(-600);

      rerender(<CharacterSection slot={1} result={{ ...readyPage }} />);

      expect(scrollIntoView).not.toHaveBeenCalled();
    });
  });

  describe('while the navigation is in flight', () => {
    function busyIn(slot: 1 | 2): boolean {
      const region = screen.getByRole('region', { name: `Character #${slot}` });
      // aria-busy has no role query: read it from the column body.
      return region.querySelector('[aria-busy="true"]') !== null;
    }

    it('a selection shows at once and does not make the column busy', async () => {
      setSearchParams('c2=3');
      render(<CharacterSection slot={1} result={readyPage} />, { wrapper: NavigationGate });
      holdNavigation();

      await act(() => userEvent.click(screen.getByRole('button', { name: 'Morty Smith' })));

      expect(screen.getByRole('button', { name: 'Morty Smith' })).toHaveAttribute('aria-pressed', 'true');
      expect(busyIn(1)).toBe(false);
      expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
    });

    it('a page change makes the column busy until the new page arrives', async () => {
      setSearchParams('c1=1');
      render(<CharacterSection slot={1} result={readyPage} />, { wrapper: NavigationGate });
      const navigation = holdNavigation();

      await act(() => userEvent.click(screen.getByRole('button', { name: 'Next' })));

      expect(busyIn(1)).toBe(true);
      expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
      await navigation.land();
      expect(busyIn(1)).toBe(false);
    });

    it('the other column reflects the pick at once', async () => {
      render(
        <>
          <CharacterSection slot={1} result={readyPage} />
          <CharacterSection slot={2} result={readyPage} />
        </>,
        { wrapper: NavigationGate },
      );
      holdNavigation();

      const first = screen.getByRole('region', { name: 'Character #1' });
      await act(() => userEvent.click(within(first).getByRole('button', { name: 'Morty Smith' })));

      const second = screen.getByRole('region', { name: 'Character #2' });
      expect(within(second).getByRole('button', { name: 'Morty Smith' })).toBeDisabled();
      expect(within(second).getByText('Already selected as Character #1')).toBeInTheDocument();
      expect(busyIn(2)).toBe(false);
    });

    it('quick picks in both columns add up into one URL', async () => {
      setSearchParams('c1=1&c2=3');
      render(
        <>
          <CharacterSection slot={1} result={readyPage} />
          <CharacterSection slot={2} result={readyPage} />
        </>,
        { wrapper: NavigationGate },
      );
      holdNavigation();

      const first = screen.getByRole('region', { name: 'Character #1' });
      await act(() => userEvent.click(within(first).getByRole('button', { name: 'Morty Smith' })));
      const second = screen.getByRole('region', { name: 'Character #2' });
      await act(() => userEvent.click(within(second).getByRole('button', { name: 'Rick Sanchez' })));

      expect(push).toHaveBeenLastCalledWith('/?c1=2&c2=1', { scroll: false });
    });

    it('goes back to the URL selection if the navigation never lands', async () => {
      setSearchParams('c1=1');
      render(<CharacterSection slot={1} result={readyPage} />, { wrapper: NavigationGate });
      const navigation = holdNavigation();

      await act(() => userEvent.click(screen.getByRole('button', { name: 'Morty Smith' })));
      expect(screen.getByRole('button', { name: 'Morty Smith' })).toHaveAttribute('aria-pressed', 'true');
      await navigation.drop();

      expect(screen.getByRole('button', { name: 'Morty Smith' })).toHaveAttribute('aria-pressed', 'false');
      expect(screen.getByRole('button', { name: 'Rick Sanchez' })).toHaveAttribute('aria-pressed', 'true');
    });
  });
});
