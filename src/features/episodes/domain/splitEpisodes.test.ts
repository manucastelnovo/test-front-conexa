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

  describe('properties over generated inputs', () => {
    /** Small deterministic PRNG (mulberry32): same seed, same inputs, so a failure always reproduces. */
    function seededRandom(seed: number): () => number {
      let state = seed;
      return () => {
        state = (state + 0x6d2b79f5) | 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    /** Up to 30 ids in 1..40, duplicates allowed, unsorted: like a messy API response. */
    function randomIds(random: () => number): number[] {
      const length = Math.floor(random() * 31);
      return Array.from({ length }, () => 1 + Math.floor(random() * 40));
    }

    const sorted = (ids: Iterable<number>) => [...ids].sort((a, b) => a - b);
    const cases = Array.from({ length: 200 }, (_, index) => {
      const random = seededRandom(index + 1);
      return [randomIds(random), randomIds(random)] as const;
    });

    it('the three lists together are exactly A ∪ B', () => {
      for (const [a, b] of cases) {
        const { onlyA, shared, onlyB } = splitEpisodes(a, b);
        expect(sorted([...onlyA, ...shared, ...onlyB])).toEqual(sorted(new Set([...a, ...b])));
      }
    });

    it('the lists are disjoint, free of duplicates and sorted', () => {
      for (const [a, b] of cases) {
        const lists = Object.values(splitEpisodes(a, b));
        const all = lists.flat();
        expect(new Set(all).size).toBe(all.length);
        for (const list of lists) expect(list).toEqual(sorted(list));
      }
    });

    it('each list holds what its name says', () => {
      for (const [a, b] of cases) {
        const { onlyA, shared, onlyB } = splitEpisodes(a, b);
        expect(onlyA.every((id) => a.includes(id) && !b.includes(id))).toBe(true);
        expect(shared.every((id) => a.includes(id) && b.includes(id))).toBe(true);
        expect(onlyB.every((id) => b.includes(id) && !a.includes(id))).toBe(true);
      }
    });

    it('swapping the characters swaps onlyA and onlyB and keeps shared', () => {
      for (const [a, b] of cases) {
        const forward = splitEpisodes(a, b);
        expect(splitEpisodes(b, a)).toEqual({
          onlyA: forward.onlyB,
          shared: forward.shared,
          onlyB: forward.onlyA,
        });
      }
    });
  });
});
