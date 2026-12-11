import { describe, expect, it } from 'vitest';
import { buildEpisode } from '@/test/fixtures/episodes';
import { matchupStats } from './matchupStats';

const episodes = (...codes: string[]) =>
  codes.map((code, index) => buildEpisode({ id: index + 1, code }));

describe('matchupStats', () => {
  it('rounds the shared share of every distinct episode to a whole percent', () => {
    const stats = matchupStats({
      onlyA: episodes('S01E01'),
      shared: episodes('S01E02', 'S01E03'),
      onlyB: [],
    });

    expect(stats).toMatchObject({ sharedCount: 2, totalCount: 3, sharedPercent: 67 });
  });

  it('lists each season with a shared episode once, in ascending order', () => {
    const stats = matchupStats({
      onlyA: episodes('S04E01'),
      shared: episodes('S03E01', 'S01E05', 'S03E02', 'S10E01'),
      onlyB: [],
    });

    expect(stats.seasons).toEqual([1, 3, 10]);
  });

  it('takes the first shared episode of the list as where they first meet', () => {
    const shared = episodes('S01E02', 'S01E03');

    expect(matchupStats({ onlyA: [], shared, onlyB: [] }).firstShared).toBe(shared[0]);
  });

  it('ignores codes without a season when counting seasons', () => {
    const stats = matchupStats({ onlyA: [], shared: episodes('Special', 'S02E01'), onlyB: [] });

    expect(stats.seasons).toEqual([2]);
    expect(stats.sharedPercent).toBe(100);
  });

  it('reports no overlap when the characters never meet', () => {
    const stats = matchupStats({ onlyA: episodes('S01E01'), shared: [], onlyB: episodes('S02E01') });

    expect(stats).toEqual({
      sharedCount: 0,
      totalCount: 2,
      sharedPercent: 0,
      seasons: [],
      firstShared: null,
    });
  });

  it('reports 0% instead of dividing by zero when there are no episodes at all', () => {
    expect(matchupStats({ onlyA: [], shared: [], onlyB: [] }).sharedPercent).toBe(0);
  });
});
