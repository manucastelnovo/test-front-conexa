import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FavoriteButton } from './FavoriteButton';

describe('FavoriteButton', () => {
  it('calls onToggle when clicked', async () => {
    const onToggle = vi.fn();
    render(<FavoriteButton characterName="Rick Sanchez" isFavorite={false} onToggle={onToggle} />);

    await userEvent.click(screen.getByRole('button', { name: 'Add Rick Sanchez to favorites' }));

    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('reflects a non-favorite with aria-pressed=false and an "Add" name', () => {
    render(<FavoriteButton characterName="Rick Sanchez" isFavorite={false} onToggle={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Add Rick Sanchez to favorites' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('reflects a favorite with aria-pressed=true and a "Remove" name', () => {
    render(<FavoriteButton characterName="Rick Sanchez" isFavorite onToggle={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Remove Rick Sanchez from favorites' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
