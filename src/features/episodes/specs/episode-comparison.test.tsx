import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => import('@/test-utils/mockNavigation'));
import { push, refresh } from '@/test-utils/mockNavigation';
import { createFakeRepository } from '@/test-utils/fakeRepository';
import { holdNavigation } from '@/test-utils/navigationGate';
import { renderHome, resetHome } from '@/test-utils/renderHome';

const ONLY_1 = 'Character #1 - Only Episodes';
const SHARED = 'Character #1 & Character #2 - Shared Episodes';
const ONLY_2 = 'Character #2 - Only Episodes';
const LOADING = 'Loading episodes';

const list = (title: string) => within(screen.getByRole('region', { name: title }));
const itemsIn = (title: string) => list(title).queryAllByRole('listitem').map((item) => item.textContent);
const column = (slot: 1 | 2) => within(screen.getByRole('region', { name: `Character #${slot}` }));

beforeEach(() => resetHome());

describe('Episode comparison: Character #1 only, shared, Character #2 only', () => {
  it('lists exactly the episodes of each section, with its count, for Rick and Morty', async () => {
    await renderHome('c1=1&c2=2');

    expect(itemsIn(ONLY_1)).toEqual(['S01E01 - Pilot - December 2, 2013']);
    expect(itemsIn(SHARED)).toEqual([
      'S01E02 - Lawnmower Dog - December 9, 2013',
      'S01E03 - Anatomy Park - December 16, 2013',
    ]);
    expect(itemsIn(ONLY_2)).toEqual(['S01E04 - M. Night Shaym-Aliens! - January 13, 2014']);
    expect(list(ONLY_1).getByText('01 episode · Rick Sanchez')).toBeInTheDocument();
    expect(list(SHARED).getByText('02 episodes · Both')).toBeInTheDocument();
    expect(list(ONLY_2).getByText('01 episode · Morty Smith')).toBeInTheDocument();
  });

  it('shows who is being compared, #1 versus #2', async () => {
    await renderHome('c1=1&c2=2');

    const matchup = screen.getByRole('group', { name: 'Compared characters' });
    expect(matchup).toHaveTextContent('01 · Character #1Rick SanchezAlive - Human');
    expect(matchup).toHaveTextContent('versus02 · Character #2Morty SmithAlive - Human');
  });

  it.each([
    ['Rick and Birdperson never meet', 'c1=1&c2=47', SHARED, 'No episodes shared by both characters.'],
    ['Summer is in every episode Morty is in', 'c1=3&c2=2', ONLY_1, 'No episodes with only Summer Smith.'],
    ['Morty is in every episode Summer is in', 'c1=2&c2=3', ONLY_2, 'No episodes with only Summer Smith.'],
  ])('shows the empty message of a section with no episodes (%s)', async (_case, search, title, message) => {
    await renderHome(search);

    expect(itemsIn(title)).toEqual([]);
    expect(list(title).getByText(message)).toBeInTheDocument();
    expect(list(title).getByText(/^00 episodes/)).toBeInTheDocument();
  });

  it('follows the URL order: swapping the characters swaps the "only" sections', async () => {
    await renderHome('c1=2&c2=1');

    expect(itemsIn(ONLY_1)).toEqual(['S01E04 - M. Night Shaym-Aliens! - January 13, 2014']);
    expect(itemsIn(ONLY_2)).toEqual(['S01E01 - Pilot - December 2, 2013']);
    expect(screen.getByRole('group', { name: 'Compared characters' })).toHaveTextContent(
      '01 · Character #1Morty Smith',
    );
  });

  it('shows the loading state instead of the old result while the pair changes, then the new one', async () => {
    const home = await renderHome('c1=1&c2=2', { gate: true });
    const navigation = holdNavigation();

    // A page change keeps the pair: the result stays.
    await act(() => userEvent.click(column(1).getByRole('button', { name: 'Next' })));
    expect(screen.queryByText(LOADING)).not.toBeInTheDocument();
    expect(itemsIn(SHARED)).toHaveLength(2);

    await act(() => userEvent.click(column(2).getByRole('button', { name: 'Summer Smith' })));
    expect(screen.getByText(LOADING)).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: SHARED })).not.toBeInTheDocument();

    await navigation.land();
    await home.serverRender();

    expect(screen.queryByText(LOADING)).not.toBeInTheDocument();
    expect(itemsIn(SHARED)).toEqual(['S01E03 - Anatomy Park - December 16, 2013']);
    expect(list(ONLY_2).getByText('01 episode · Summer Smith')).toBeInTheDocument();
  });

  it('brings the result back if the new pair never lands', async () => {
    await renderHome('c1=1&c2=2', { gate: true });
    const navigation = holdNavigation();

    await act(() => userEvent.click(column(2).getByRole('button', { name: 'Morty Smith' })));
    expect(screen.getByText(LOADING)).toBeInTheDocument();
    await navigation.drop();

    expect(screen.queryByText(LOADING)).not.toBeInTheDocument();
    expect(itemsIn(SHARED)).toHaveLength(2);
  });

  it('shows the request failure with a Retry that reloads the comparison', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await renderHome('c1=1&c2=2', {
      repository: createFakeRepository({ getEpisodesByIds: () => Promise.reject(new Error('API 500')) }),
    });

    const episodes = within(screen.getByRole('region', { name: 'Episodes' }));
    expect(episodes.getByRole('alert')).toHaveTextContent('Could not load the episodes. Please try again.');
    await userEvent.click(episodes.getByRole('button', { name: 'Retry' }));

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(push).not.toHaveBeenCalled();
  });

  it('offers "Clear selection" for a character that does not exist, which removes it from the URL', async () => {
    const home = await renderHome('c1=1&c2=9999&p2=3');

    const episodes = within(screen.getByRole('region', { name: 'Episodes' }));
    expect(episodes.getByRole('alert')).toHaveTextContent('Character #2 could not be found.');
    expect(episodes.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
    await userEvent.click(episodes.getByRole('button', { name: 'Clear selection' }));

    expect(push).toHaveBeenLastCalledWith('/?c1=1&p2=3', { scroll: false });
    expect(refresh).not.toHaveBeenCalled();
    await home.followNavigation();
    expect(screen.getByText('Select a character in Character #2')).toBeInTheDocument();
  });
});
