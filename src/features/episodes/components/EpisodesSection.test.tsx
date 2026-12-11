import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createFakeRepository } from '@/test/fakeRepository';
import { birdperson, morty, rick } from '@/test/fixtures/characters';
import { pilot } from '@/test/fixtures/episodes';
import { loadEpisodesView, type EpisodesView } from '../loaders/loadEpisodesView';
import { EpisodeItem } from './EpisodeItem';
import { EpisodesSection } from './EpisodesSection';

const ONLY_1 = 'Character #1 - Only Episodes';
const SHARED = 'Character #1 & Character #2 - Shared Episodes';
const ONLY_2 = 'Character #2 - Only Episodes';

async function viewFor(c1: number | null, c2: number | null): Promise<EpisodesView> {
  return loadEpisodesView(createFakeRepository(), c1, c2);
}

function itemsIn(title: string): string[] {
  const region = screen.getByRole('region', { name: title });
  return within(region)
    .queryAllByRole('listitem')
    .map((item) => item.textContent ?? '');
}

describe('EpisodesSection', () => {
  it('shows no episode list and says which character is missing', async () => {
    render(<EpisodesSection view={await viewFor(rick.id, null)} onRetry={vi.fn()} onClear={vi.fn()} />);

    expect(screen.getByText('Select a character in Character #2')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /only episodes|shared episodes/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  });

  it('asks for both characters when none is selected', async () => {
    render(<EpisodesSection view={await viewFor(null, null)} onRetry={vi.fn()} onClear={vi.fn()} />);

    expect(screen.getByText('Select a character in Character #1 and Character #2')).toBeInTheDocument();
  });

  it('shows the three sections with their exact titles when both are selected', async () => {
    render(<EpisodesSection view={await viewFor(rick.id, morty.id)} onRetry={vi.fn()} onClear={vi.fn()} />);

    expect(screen.getByRole('region', { name: ONLY_1 })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: SHARED })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: ONLY_2 })).toBeInTheDocument();
  });

  it('shows who is being compared, #1 versus #2, above the lists', async () => {
    render(<EpisodesSection view={await viewFor(rick.id, morty.id)} onRetry={vi.fn()} onClear={vi.fn()} />);

    const matchup = screen.getByRole('group', { name: 'Compared characters' });
    expect(matchup).toHaveTextContent(`01 · Character #1${rick.name}`);
    expect(matchup).toHaveTextContent(`versus02 · Character #2${morty.name}`);
  });

  it('sums up what the pair shares under the matchup', async () => {
    render(<EpisodesSection view={await viewFor(rick.id, morty.id)} onRetry={vi.fn()} onClear={vi.fn()} />);

    const matchup = screen.getByRole('group', { name: 'Compared characters' });
    expect(within(matchup).getAllByRole('definition')).toHaveLength(3);
    expect(matchup).toHaveTextContent('Shared50% · 2 of 4');
    expect(matchup).toHaveTextContent('Seasons together1');
    expect(matchup).toHaveTextContent('First togetherS01E02');
  });

  it('says the pair never meets when they share no episode', async () => {
    render(<EpisodesSection view={await viewFor(rick.id, birdperson.id)} onRetry={vi.fn()} onClear={vi.fn()} />);

    const matchup = screen.getByRole('group', { name: 'Compared characters' });
    expect(matchup).toHaveTextContent('Shared0% · 0 of 4');
    expect(matchup).toHaveTextContent('Seasons togetherNone');
    expect(matchup).toHaveTextContent('First togetherNever');
  });

  it('offers to copy the link only once both characters are loaded', async () => {
    const { unmount } = render(
      <EpisodesSection view={await viewFor(rick.id, null)} onRetry={vi.fn()} onClear={vi.fn()} />,
    );
    expect(screen.queryByRole('button', { name: 'Copy link' })).not.toBeInTheDocument();
    unmount();

    render(<EpisodesSection view={await viewFor(rick.id, morty.id)} onRetry={vi.fn()} onClear={vi.fn()} />);
    const episodes = screen.getByRole('region', { name: 'Episodes' });
    expect(within(episodes).getByRole('button', { name: 'Copy link' })).toBeInTheDocument();
  });

  it('"Character #1 - Only Episodes" shows exactly episode 1', async () => {
    render(<EpisodesSection view={await viewFor(rick.id, morty.id)} onRetry={vi.fn()} onClear={vi.fn()} />);

    expect(itemsIn(ONLY_1)).toEqual(['S01E01 - Pilot - December 2, 2013']);
  });

  it('"Shared Episodes" shows exactly episodes 2 and 3', async () => {
    render(<EpisodesSection view={await viewFor(rick.id, morty.id)} onRetry={vi.fn()} onClear={vi.fn()} />);

    const shared = screen.getByRole('region', { name: SHARED });
    expect(within(shared).getAllByRole('listitem')).toHaveLength(2);
    expect(within(shared).getByText('S01E02')).toBeInTheDocument();
    expect(within(shared).getByText('S01E03')).toBeInTheDocument();
  });

  it('"Character #2 - Only Episodes" shows exactly episode 4', async () => {
    render(<EpisodesSection view={await viewFor(rick.id, morty.id)} onRetry={vi.fn()} onClear={vi.fn()} />);

    expect(itemsIn(ONLY_2)).toEqual(['S01E04 - M. Night Shaym-Aliens! - January 13, 2014']);
  });

  it('shows the episode count of each section', async () => {
    render(<EpisodesSection view={await viewFor(rick.id, morty.id)} onRetry={vi.fn()} onClear={vi.fn()} />);

    const shared = screen.getByRole('region', { name: SHARED });
    expect(within(shared).getByText(/02 episodes/i)).toBeInTheDocument();
  });

  it('shows a per-section empty state when a list is empty', async () => {
    render(<EpisodesSection view={await viewFor(rick.id, birdperson.id)} onRetry={vi.fn()} onClear={vi.fn()} />);

    const shared = screen.getByRole('region', { name: SHARED });
    expect(within(shared).queryByRole('listitem')).not.toBeInTheDocument();
    expect(within(shared).getByText(/no episodes/i)).toBeInTheDocument();
    expect(itemsIn(ONLY_1)).toHaveLength(3);
    expect(itemsIn(ONLY_2)).toHaveLength(1);
  });

  it('shows the error and calls onRetry from the Retry button', async () => {
    const onRetry = vi.fn();
    render(
      <EpisodesSection
        view={{ status: 'error', message: 'Could not load the episodes.', retryable: true }}
        onRetry={onRetry}
        onClear={vi.fn()}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Could not load the episodes.');
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('offers "Clear selection" instead of Retry when a selected character does not exist', async () => {
    const onRetry = vi.fn();
    const onClear = vi.fn();
    render(
      <EpisodesSection view={await viewFor(rick.id, 9999)} onRetry={onRetry} onClear={onClear} />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Character #2 could not be found.');
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear selection' }));

    expect(onClear).toHaveBeenCalledWith([2]);
    expect(onRetry).not.toHaveBeenCalled();
  });
});

describe('EpisodeItem', () => {
  it('shows the code, name and air date', () => {
    render(
      <ul>
        <EpisodeItem episode={pilot} />
      </ul>,
    );

    expect(screen.getByRole('listitem')).toHaveTextContent('S01E01 - Pilot - December 2, 2013');
  });
});
