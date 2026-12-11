import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => import('@/test/mockNavigation'));
import { push, resetNavigationMock, setSearchParams } from '@/test/mockNavigation';
import { SwapSelectionButton } from './SwapSelectionButton';

beforeEach(() => resetNavigationMock());

describe('SwapSelectionButton', () => {
  it('is disabled until both characters are selected', () => {
    setSearchParams('c1=1');
    render(<SwapSelectionButton />);

    expect(screen.getByRole('button', { name: 'Swap Character #1 and Character #2' })).toBeDisabled();
  });

  it('swaps both characters in the URL when clicked', async () => {
    setSearchParams('c1=1&c2=3');
    render(<SwapSelectionButton />);

    await userEvent.click(screen.getByRole('button', { name: 'Swap Character #1 and Character #2' }));

    expect(push).toHaveBeenCalledWith('/?c1=3&c2=1&p1=1&p2=1', { scroll: false });
  });
});
