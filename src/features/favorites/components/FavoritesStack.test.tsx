import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { birdperson, morty, rick, summer } from '@/test/fixtures/characters';
import type { Character } from '@/shared/types';
import { FavoritesStack } from './FavoritesStack';

/**
 * Tone of each back layer, from the middle one (depth 1) to the last one (depth 2).
 * The layers are decorative (aria-hidden) and jsdom applies no CSS, so their tone has no
 * user-observable form here: the data attributes the stylesheet keys on are the contract.
 */
function backLayerTones(characters: Character[]) {
  const { container } = render(
    <FavoritesStack
      characters={characters}
      selectedIds={{ c1: null, c2: null }}
      onUse={vi.fn()}
      onRemove={vi.fn()}
    />,
  );
  return [1, 2].map(
    (depth) => container.querySelector<HTMLElement>(`[data-depth='${depth}'][data-tone]`)?.dataset.tone,
  );
}

describe('FavoritesStack', () => {
  // Newest first, as the panel passes them.
  it('shows yellow in the middle and mint at the back with three favorites', () => {
    expect(backLayerTones([summer, morty, rick])).toEqual(['yellow', 'mint']);
  });

  it('swaps the back tones when the fourth favorite pushes yellow to the back', () => {
    expect(backLayerTones([birdperson, summer, morty, rick])).toEqual(['mint', 'yellow']);
  });

  describe('popover', () => {
    function renderStack() {
      const onUse = vi.fn();
      render(
        <div>
          <p>Outside</p>
          <FavoritesStack
            characters={[rick, morty]}
            selectedIds={{ c1: null, c2: null }}
            onUse={onUse}
            onRemove={vi.fn()}
          />
        </div>,
      );
      return { onUse, deck: screen.getByRole('button', { name: /^Show favorites:/ }) };
    }

    const list = () => screen.queryByRole('list', { name: 'Favorite characters' });

    it('opens from the deck and closes on a click outside', async () => {
      const { deck } = renderStack();

      await userEvent.click(deck);
      expect(deck).toHaveAttribute('aria-expanded', 'true');
      expect(list()).toBeVisible();

      await userEvent.click(screen.getByText('Outside'));
      expect(deck).toHaveAttribute('aria-expanded', 'false');
      expect(list()).not.toBeInTheDocument();
    });

    it('stays open while picking a slot, so several changes can be made in a row', async () => {
      const { deck, onUse } = renderStack();

      await userEvent.click(deck);
      await userEvent.click(screen.getByRole('button', { name: 'Use Rick Sanchez as Character #1' }));

      expect(onUse).toHaveBeenCalledWith(1, rick);
      expect(list()).toBeVisible();
    });

    it('ignores keys other than Escape', async () => {
      const { deck } = renderStack();

      await userEvent.click(deck);
      await userEvent.keyboard('{ArrowDown}');
      await userEvent.keyboard('a');

      expect(list()).toBeVisible();
    });

    it('closes from the deck itself', async () => {
      const { deck } = renderStack();

      await userEvent.click(deck);
      await userEvent.click(deck);

      expect(deck).toHaveAttribute('aria-expanded', 'false');
    });
  });
});
