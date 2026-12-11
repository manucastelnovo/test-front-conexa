import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { birdperson, morty, rick, summer } from '@/test/fixtures/characters';
import type { Character } from '@/shared/types';
import { FavoritesStack } from './FavoritesStack';

/** Tone of each back layer, from the middle one (depth 1) to the last one (depth 2). */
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
});
