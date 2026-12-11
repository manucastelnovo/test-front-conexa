import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { morty, rick, summer } from '@/test/fixtures/characters';
import type { Character } from '@/shared/types';
import { FavoritesStack } from './FavoritesStack';

const noSelection = { c1: null, c2: null };

function renderStack(characters: Character[]) {
  return render(
    <FavoritesStack
      characters={characters}
      selectedIds={noSelection}
      onUse={vi.fn()}
      onRemove={vi.fn()}
    />,
  );
}

/** [name, depth, tone, entering] of every card in the deck, top first. */
function deckCards(container: HTMLElement) {
  return [...container.querySelectorAll<HTMLElement>('[data-depth]')]
    .map((card) => [
      card.textContent?.match(/Rick Sanchez|Morty Smith|Summer Smith/)?.[0],
      card.dataset.depth,
      card.dataset.tone,
      card.dataset.entering !== undefined,
    ])
    .sort((a, b) => Number(a[1]) - Number(b[1]));
}

describe('FavoritesStack', () => {
  it('deals a new favorite on top in the next tone while older cards keep theirs', () => {
    // Newest first, as the panel passes them: Rick was added first, then Morty.
    const { container, rerender } = renderStack([morty, rick]);

    rerender(
      <FavoritesStack
        characters={[summer, morty, rick]}
        selectedIds={noSelection}
        onUse={vi.fn()}
        onRemove={vi.fn()}
      />,
    );

    expect(deckCards(container)).toEqual([
      ['Summer Smith', '0', 'mint', true],
      ['Morty Smith', '1', 'lilac', false],
      ['Rick Sanchez', '2', 'paper', false],
    ]);
  });

  it('does not replay the entrance when a favorite is removed', () => {
    const { container, rerender } = renderStack([summer, morty, rick]);

    rerender(
      <FavoritesStack
        characters={[morty, rick]}
        selectedIds={noSelection}
        onUse={vi.fn()}
        onRemove={vi.fn()}
      />,
    );

    expect(deckCards(container)).toEqual([
      ['Morty Smith', '0', 'lilac', false],
      ['Rick Sanchez', '1', 'paper', false],
    ]);
  });
});
