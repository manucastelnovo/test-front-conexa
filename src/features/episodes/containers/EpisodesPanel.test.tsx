import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => import('@/test/mockNavigation'));
import { push, refresh, resetNavigationMock, setSearchParams } from '@/test/mockNavigation';
import { EpisodesPanel } from './EpisodesPanel';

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
});
