import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => import('@/test-utils/mockNavigation'));
import { push, refresh } from '@/test-utils/mockNavigation';
import { createFakeRepository } from '@/test-utils/fakeRepository';
import { holdNavigation } from '@/test-utils/navigationGate';
import { renderHome, resetHome } from '@/test-utils/renderHome';

const column = (slot: 1 | 2) => screen.getByRole('region', { name: `Character #${slot}` });
const cardsIn = (slot: 1 | 2) =>
  within(within(column(slot)).getByRole('list', { name: `Character #${slot} options` })).getAllByRole(
    'button',
    { name: /^(?!Add|Remove)/ },
  );
const cardNames = (slot: 1 | 2) => cardsIn(slot).map((card) => card.textContent);
const busy = (slot: 1 | 2) => column(slot).querySelector('[aria-busy="true"]') !== null;

beforeEach(() => resetHome());

describe('Paginated character list: Character #1 and Character #2', () => {
  it('shows each column with 10 cards and its page count, Previous disabled on the first page', async () => {
    await renderHome('c1=1');

    for (const slot of [1, 2] as const) {
      const region = within(column(slot));
      expect(cardsIn(slot)).toHaveLength(10);
      expect(region.getByText('Page 1 of 3')).toBeInTheDocument();
      expect(region.getByRole('button', { name: 'Previous' })).toBeDisabled();
      expect(region.getByRole('button', { name: 'Next' })).toBeEnabled();
    }
  });

  it('Next and Previous change only their own column and keep the selection', async () => {
    const home = await renderHome('c1=1&c2=3');
    const firstPage = cardNames(1);

    await userEvent.click(within(column(2)).getByRole('button', { name: 'Next' }));
    expect(push).toHaveBeenLastCalledWith('/?c1=1&c2=3&p2=2', { scroll: false });
    await home.followNavigation();

    expect(within(column(2)).getByText('Page 2 of 3')).toBeInTheDocument();
    expect(cardNames(2)[0]).toBe('Character 106');
    expect(cardNames(1)).toEqual(firstPage);
    expect(within(column(1)).getByRole('button', { name: 'Rick Sanchez' })).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(within(column(2)).getByRole('button', { name: 'Previous' }));
    expect(push).toHaveBeenLastCalledWith('/?c1=1&c2=3&p2=1', { scroll: false });
    await home.followNavigation();

    expect(cardNames(2)).toEqual(firstPage);
    expect(within(column(2)).getByRole('button', { name: 'Summer Smith' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('disables Next on the last page, which holds the remaining cards', async () => {
    await renderHome('p1=3');

    const region = within(column(1));
    expect(cardsIn(1)).toHaveLength(5);
    expect(region.getByText('Page 3 of 3')).toBeInTheDocument();
    expect(region.getByRole('button', { name: 'Next' })).toBeDisabled();
    expect(region.getByRole('button', { name: 'Previous' })).toBeEnabled();
  });

  it('shows the empty state and a way back to the first page for an out-of-range page', async () => {
    await renderHome('c2=3&p1=999');

    const region = within(column(1));
    expect(region.getByText('No characters on this page.')).toBeInTheDocument();
    expect(region.queryByRole('list')).not.toBeInTheDocument();
    expect(region.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();

    await userEvent.click(region.getByRole('button', { name: 'Go to first page' }));

    expect(push).toHaveBeenCalledWith('/?c2=3&p1=1', { scroll: false });
  });

  it('shows the API error with a Retry that reloads the page data', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await renderHome('', {
      repository: createFakeRepository({ getCharacters: () => Promise.reject(new Error('API 500')) }),
    });

    const region = within(column(1));
    expect(region.getByRole('alert')).toHaveTextContent('Could not load the characters. Please try again.');
    await userEvent.click(region.getByRole('button', { name: 'Retry' }));

    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('marks only the paging column busy until the new page arrives', async () => {
    const home = await renderHome('c1=1', { gate: true });
    const navigation = holdNavigation();

    await act(() => userEvent.click(within(column(1)).getByRole('button', { name: 'Next' })));

    expect(busy(1)).toBe(true);
    expect(busy(2)).toBe(false);
    expect(within(column(1)).getByRole('button', { name: 'Next' })).toBeDisabled();
    await navigation.land();
    await home.serverRender();
    expect(busy(1)).toBe(false);
    expect(within(column(1)).getByText('Page 2 of 3')).toBeInTheDocument();
  });

  describe('after a page change', () => {
    let reducedMotion = false;
    const scrollIntoView = vi.fn();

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
      scrollIntoView.mockReset();
    });

    /** Where the top of the column sits relative to the viewport (negative = scrolled away). */
    function placeColumnTop(slot: 1 | 2, top: number) {
      vi.spyOn(column(slot), 'getBoundingClientRect').mockReturnValue(new DOMRect(0, top, 400, 1200));
    }

    async function goToNextPage(home: Awaited<ReturnType<typeof renderHome>>) {
      await userEvent.click(within(column(1)).getByRole('button', { name: 'Next' }));
      await home.followNavigation();
    }

    it('brings the column top back into view when it had scrolled away, and not on first render', async () => {
      const home = await renderHome('c1=1');
      expect(scrollIntoView).not.toHaveBeenCalled();
      placeColumnTop(1, -600);

      await goToNextPage(home);

      expect(scrollIntoView).toHaveBeenCalledTimes(1);
      expect(scrollIntoView.mock.contexts[0]).toBe(column(1));
      expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    });

    it('jumps without animation when the user prefers reduced motion', async () => {
      reducedMotion = true;
      const home = await renderHome('c1=1');
      placeColumnTop(1, -600);

      await goToNextPage(home);

      expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto', block: 'start' });
    });

    it('stays put when the column top is still in view', async () => {
      const home = await renderHome('c1=1');
      placeColumnTop(1, 120);

      await goToNextPage(home);

      expect(within(column(1)).getByText('Page 2 of 3')).toBeInTheDocument();
      expect(scrollIntoView).not.toHaveBeenCalled();
    });
  });
});
