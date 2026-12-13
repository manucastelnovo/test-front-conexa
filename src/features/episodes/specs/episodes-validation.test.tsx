import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => import('@/test-utils/mockNavigation'));
import { push } from '@/test-utils/mockNavigation';
import { createFakeRepository } from '@/test-utils/fakeRepository';
import { renderHome, resetHome } from '@/test-utils/renderHome';

const EPISODE_LISTS = /only episodes|shared episodes/i;

/** A fake repository whose episode and character lookups can be watched. */
function watchedRepository() {
  const repository = createFakeRepository();
  return {
    repository,
    getEpisodesByIds: vi.spyOn(repository, 'getEpisodesByIds'),
    getCharactersByIds: vi.spyOn(repository, 'getCharactersByIds'),
  };
}

const episodes = () => within(screen.getByRole('region', { name: 'Episodes' }));

beforeEach(() => resetHome());

describe('Validation: episodes are shown only with Character #1 and Character #2 selected', () => {
  it('with nothing selected, asks for both characters and requests no episodes', async () => {
    const { repository, getEpisodesByIds, getCharactersByIds } = watchedRepository();

    await renderHome('', { repository });

    expect(episodes().getByRole('status')).toHaveTextContent('0 of 2 selected');
    expect(episodes().getByText('Select a character in Character #1 and Character #2')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: EPISODE_LISTS })).not.toBeInTheDocument();
    expect(getEpisodesByIds).not.toHaveBeenCalled();
    expect(getCharactersByIds).not.toHaveBeenCalled();
  });

  it.each([
    ['c1=1', 'Character #2'],
    ['c2=2', 'Character #1'],
  ])('with only "%s", says that %s is missing and requests no episodes', async (search, missing) => {
    const { repository, getEpisodesByIds } = watchedRepository();

    await renderHome(search, { repository });

    expect(episodes().getByRole('status')).toHaveTextContent('1 of 2 selected');
    expect(episodes().getByText(`Select a character in ${missing}`)).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: EPISODE_LISTS })).not.toBeInTheDocument();
    expect(episodes().queryByRole('listitem')).not.toBeInTheDocument();
    expect(getEpisodesByIds).not.toHaveBeenCalled();
  });

  it('treats the same character on both sides as Character #2 missing', async () => {
    const { repository, getEpisodesByIds, getCharactersByIds } = watchedRepository();

    await renderHome('c1=1&c2=1', { repository });

    expect(episodes().getByText('Select a character in Character #2')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: EPISODE_LISTS })).not.toBeInTheDocument();
    expect(getEpisodesByIds).not.toHaveBeenCalled();
    expect(getCharactersByIds).not.toHaveBeenCalled();
  });

  it('shows the episode lists as soon as the missing character is picked', async () => {
    const { repository, getEpisodesByIds } = watchedRepository();
    const home = await renderHome('c1=1', { repository });

    await userEvent.click(
      within(screen.getByRole('region', { name: 'Character #2' })).getByRole('button', { name: 'Morty Smith' }),
    );
    expect(push).toHaveBeenLastCalledWith('/?c1=1&c2=2', { scroll: false });
    await home.followNavigation();

    expect(screen.getAllByRole('region', { name: EPISODE_LISTS })).toHaveLength(3);
    expect(getEpisodesByIds).toHaveBeenCalledTimes(1);
  });
});
