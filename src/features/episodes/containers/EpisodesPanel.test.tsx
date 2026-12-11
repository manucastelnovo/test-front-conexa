import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => import('@/test/mockNavigation'));
import { push, refresh, resetNavigationMock, setSearchParams } from '@/test/mockNavigation';
import { useSelectedCharacters } from '@/features/selection';
import { createFakeRepository } from '@/test/fakeRepository';
import { morty, rick, summer } from '@/test/fixtures/characters';
import { holdNavigation, NavigationGate } from '@/test/navigationGate';
import { loadEpisodesView } from '../loaders/loadEpisodesView';
import { EpisodesPanel } from './EpisodesPanel';

/** Stands in for a character column: any container can start the navigation. */
function Picker() {
  const { select, clear, setPage } = useSelectedCharacters();
  return (
    <>
      <button type="button" onClick={() => select(2, summer.id)}>
        Pick Summer as #2
      </button>
      <button type="button" onClick={() => select(2, morty.id)}>
        Pick Morty as #2
      </button>
      <button type="button" onClick={() => clear(2)}>
        Clear #2
      </button>
      <button type="button" onClick={() => setPage(1, 2)}>
        Next page #1
      </button>
    </>
  );
}

const LOADING = 'Loading episodes';

beforeEach(() => resetNavigationMock());

describe('EpisodesPanel', () => {
  it('Retry re-runs the server render for a failed request', async () => {
    render(
      <EpisodesPanel view={{ status: 'error', message: 'Could not load the episodes.', retryable: true }} />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(push).not.toHaveBeenCalled();
  });

  it('"Clear selection" removes the unknown character from the URL instead of retrying', async () => {
    setSearchParams('c1=1&c2=99999&p2=3');
    render(
      <EpisodesPanel
        view={{
          status: 'error',
          message: 'Character #2 could not be found.',
          retryable: false,
          notFound: [2],
        }}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Clear selection' }));

    expect(push).toHaveBeenCalledWith('/?c1=1&p2=3', { scroll: false });
    expect(refresh).not.toHaveBeenCalled();
  });

  describe('while another pair is on its way', () => {
    async function renderRickVsMorty() {
      setSearchParams(`c1=${rick.id}&c2=${morty.id}`);
      const view = await loadEpisodesView(createFakeRepository(), rick.id, morty.id);
      render(
        <>
          <Picker />
          <EpisodesPanel view={view} />
        </>,
        { wrapper: NavigationGate },
      );
      expect(screen.queryByText(LOADING)).not.toBeInTheDocument();
    }

    it('shows the loading state instead of the old result, until the new view arrives', async () => {
      await renderRickVsMorty();
      const navigation = holdNavigation();

      await act(() => userEvent.click(screen.getByRole('button', { name: 'Pick Summer as #2' })));

      expect(screen.getByText(LOADING)).toBeInTheDocument();
      await navigation.land();
      // The URL now names the pair this panel shows (in the app, the new pair's own panel).
      expect(screen.queryByText(LOADING)).not.toBeInTheDocument();
    });

    it('shows the loading state when only one character will be left', async () => {
      await renderRickVsMorty();
      holdNavigation();

      await act(() => userEvent.click(screen.getByRole('button', { name: 'Clear #2' })));

      expect(screen.getByText(LOADING)).toBeInTheDocument();
    });

    it('keeps the result when the pair does not change', async () => {
      await renderRickVsMorty();
      holdNavigation();

      await act(() => userEvent.click(screen.getByRole('button', { name: 'Next page #1' })));
      expect(screen.queryByText(LOADING)).not.toBeInTheDocument();
      await act(() => userEvent.click(screen.getByRole('button', { name: 'Pick Morty as #2' })));

      expect(screen.queryByText(LOADING)).not.toBeInTheDocument();
    });

    it('brings the result back if the navigation never lands', async () => {
      await renderRickVsMorty();
      const navigation = holdNavigation();

      await act(() => userEvent.click(screen.getByRole('button', { name: 'Pick Summer as #2' })));
      expect(screen.getByText(LOADING)).toBeInTheDocument();
      await navigation.drop();

      expect(screen.queryByText(LOADING)).not.toBeInTheDocument();
    });
  });
});
