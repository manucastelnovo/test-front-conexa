import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { birdperson, mrPoopybutthole, rick } from '@/test/fixtures/characters';
import { CharacterCard } from './CharacterCard';

describe('CharacterCard', () => {
  it('shows the name, status and species, with a decorative image', () => {
    render(<CharacterCard character={rick} selected={false} onSelect={vi.fn()} />);

    const card = screen.getByRole('button', { name: 'Rick Sanchez' });
    // The name is already the button's label: the avatar is not announced a second time.
    expect(screen.queryByRole('img', { name: 'Rick Sanchez' })).not.toBeInTheDocument();
    expect(card).toHaveAccessibleDescription('Alive - Human');
  });

  it.each([
    [rick, 'Alive'],
    [birdperson, 'Dead'],
    [mrPoopybutthole, 'unknown'],
  ] as const)('shows a status badge for %s that differs by status', (character, status) => {
    const { container } = render(
      <CharacterCard character={character} selected={false} onSelect={vi.fn()} />,
    );

    // data-status is the documented, non-visual contract of StatusBadge.
    expect(container.querySelector('[data-status]')).toHaveAttribute('data-status', status);
  });

  it('calls onSelect with the character when clicked', async () => {
    const onSelect = vi.fn();
    render(<CharacterCard character={rick} selected={false} onSelect={onSelect} />);

    await userEvent.click(screen.getByRole('button', { name: /rick sanchez/i }));

    expect(onSelect).toHaveBeenCalledWith(rick);
  });

  it('can be selected with the keyboard', async () => {
    const onSelect = vi.fn();
    render(<CharacterCard character={rick} selected={false} onSelect={onSelect} />);

    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Rick Sanchez' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');

    expect(onSelect).toHaveBeenCalledTimes(2);
  });

  it('reflects the selected state with aria-pressed', () => {
    render(<CharacterCard character={rick} selected onSelect={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Rick Sanchez' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('is disabled and explains why when the character is selected on the other side', async () => {
    const onSelect = vi.fn();
    render(
      <CharacterCard
        character={rick}
        selected={false}
        onSelect={onSelect}
        disabledReason="Already selected as Character #2"
      />,
    );

    const card = screen.getByRole('button', { name: 'Rick Sanchez' });
    expect(card).toBeDisabled();
    expect(screen.getByText('Already selected as Character #2')).toBeVisible();
    expect(card).toHaveAccessibleDescription(/already selected as character #2/i);
    await userEvent.click(card);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('renders the extra action outside the select button', () => {
    render(
      <CharacterCard
        character={rick}
        selected={false}
        onSelect={vi.fn()}
        action={<button type="button">Add Rick Sanchez to favorites</button>}
      />,
    );

    const select = screen.getByRole('button', { name: 'Rick Sanchez' });
    const action = screen.getByRole('button', { name: 'Add Rick Sanchez to favorites' });
    expect(select).not.toContainElement(action);
  });
});
