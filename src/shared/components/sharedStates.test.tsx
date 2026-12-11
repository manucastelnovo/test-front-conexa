import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EmptyState, ErrorState, StatusBadge } from '.';

describe('ErrorState', () => {
  it('shows the message and calls onRetry when Retry is clicked', async () => {
    const onRetry = vi.fn();
    render(<ErrorState message="Could not load the characters." onRetry={onRetry} />);

    expect(screen.getByRole('alert')).toHaveTextContent('Could not load the characters.');
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('names its action with actionLabel when retrying is not the way out', async () => {
    const onRetry = vi.fn();
    render(
      <ErrorState message="Character #1 could not be found." actionLabel="Clear selection" onRetry={onRetry} />,
    );

    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear selection' }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('inline keeps the full message available and still retries', async () => {
    const onRetry = vi.fn();
    render(<ErrorState message="Could not load your favorites." onRetry={onRetry} variant="inline" />);

    expect(screen.getByRole('alert')).toHaveTextContent('Could not load your favorites.');
    expect(screen.getByTitle('Could not load your favorites.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('EmptyState', () => {
  it('renders the message it receives', () => {
    render(<EmptyState message="Select a character in Character #2" />);

    expect(screen.getByRole('status')).toHaveTextContent('Select a character in Character #2');
  });
});

describe('StatusBadge', () => {
  it.each([
    ['Alive', 'Alive'],
    ['Dead', 'Dead'],
    ['unknown', 'Unknown'],
  ] as const)('exposes the %s status as text and data-status', (status, text) => {
    render(<StatusBadge status={status} />);

    const badge = screen.getByText(text);
    expect(badge).toHaveAttribute('data-status', status);
  });
});
