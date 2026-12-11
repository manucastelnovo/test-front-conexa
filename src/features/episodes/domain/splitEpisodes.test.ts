import { describe, expect, it } from 'vitest';
import { splitEpisodes } from './splitEpisodes';

describe('splitEpisodes', () => {
  it('splits partial overlap into onlyA, shared and onlyB', () => {
    expect(splitEpisodes([1, 2, 3], [2, 3, 4])).toEqual({
      onlyA: [1],
      shared: [2, 3],
      onlyB: [4],
    });
  });

  it('returns everything as shared when both characters have the same episodes', () => {
    expect(splitEpisodes([5, 6, 7], [7, 6, 5])).toEqual({
      onlyA: [],
      shared: [5, 6, 7],
      onlyB: [],
    });
  });

  it('returns empty shared when the characters never meet', () => {
    expect(splitEpisodes([1, 2], [3, 4])).toEqual({
      onlyA: [1, 2],
      shared: [],
      onlyB: [3, 4],
    });
  });

  it('handles an empty list on one side', () => {
    expect(splitEpisodes([], [3, 4])).toEqual({ onlyA: [], shared: [], onlyB: [3, 4] });
    expect(splitEpisodes([1, 2], [])).toEqual({ onlyA: [1, 2], shared: [], onlyB: [] });
  });

  it('handles both lists empty', () => {
    expect(splitEpisodes([], [])).toEqual({ onlyA: [], shared: [], onlyB: [] });
  });

  it('returns all episodes as shared and none as "only" when the same character is on both sides', () => {
    const episodes = [1, 2, 3];

    expect(splitEpisodes(episodes, episodes)).toEqual({
      onlyA: [],
      shared: [1, 2, 3],
      onlyB: [],
    });
  });

  it('ignores duplicated ids in the input', () => {
    expect(splitEpisodes([1, 1, 2, 2], [2, 2, 3, 3])).toEqual({
      onlyA: [1],
      shared: [2],
      onlyB: [3],
    });
  });

  it('keeps the results sorted by episode id (stable output for the UI)', () => {
    expect(splitEpisodes([30, 4, 10, 2], [10, 51, 2, 7])).toEqual({
      onlyA: [4, 30],
      shared: [2, 10],
      onlyB: [7, 51],
    });
  });
});
