import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Pagination } from './Pagination';

function renderPagination(page: number, totalPages = 42) {
  const onPageChange = vi.fn();
  render(
    <Pagination label="Character #1 pages" page={page} totalPages={totalPages} onPageChange={onPageChange} />,
  );
  return onPageChange;
}

describe('Pagination', () => {
  it('shows the current page and the total', () => {
    renderPagination(2);

    expect(screen.getByText('Page 2 of 42')).toBeInTheDocument();
  });

  it('calls onPageChange with the next and previous page', async () => {
    const onPageChange = renderPagination(2);

    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.click(screen.getByRole('button', { name: 'Previous' }));

    expect(onPageChange).toHaveBeenNthCalledWith(1, 3);
    expect(onPageChange).toHaveBeenNthCalledWith(2, 1);
  });

  it('disables Previous on the first page', () => {
    renderPagination(1);

    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
  });

  it('disables Next on the last page', () => {
    renderPagination(42);

    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Previous' })).toBeEnabled();
  });
});
