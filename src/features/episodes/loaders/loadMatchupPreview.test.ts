import { describe, expect, it, vi } from 'vitest';
import { createFakeRepository } from '@/test/fakeRepository';
import { birdperson, morty, rick } from '@/test/fixtures/characters';
import { loadMatchupMetadata, loadMatchupPreview, matchupImagePath } from './loadMatchupPreview';

describe('loadMatchupPreview', () => {
  it('returns both characters and the size of each list, without fetching episodes', async () => {
    const getEpisodesByIds = vi.fn();
    const repository = createFakeRepository({ getEpisodesByIds });

    await expect(loadMatchupPreview(repository, rick.id, morty.id)).resolves.toEqual({
      first: rick,
      second: morty,
      counts: { onlyA: 1, shared: 2, onlyB: 1 },
    });
    expect(getEpisodesByIds).not.toHaveBeenCalled();
  });

  it.each([
    ['#1 is missing', null, morty.id],
    ['#2 is missing', rick.id, null],
    ['both sides are the same character', rick.id, rick.id],
    ['a character does not exist', rick.id, 9999],
  ])('returns null when %s', async (_case, c1, c2) => {
    await expect(loadMatchupPreview(createFakeRepository(), c1, c2)).resolves.toBeNull();
  });

  it('returns null instead of throwing when the API fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const repository = createFakeRepository({
      getCharactersByIds: () => Promise.reject(new Error('boom')),
    });

    await expect(loadMatchupPreview(repository, rick.id, morty.id)).resolves.toBeNull();
    expect(console.error).toHaveBeenCalled();
  });
});

describe('matchupImagePath', () => {
  it('points to the pair image, or to the generic one without a pair', () => {
    expect(matchupImagePath(1, 3)).toBe('/og?c1=1&c2=3');
    expect(matchupImagePath(1, null)).toBe('/og');
  });
});

describe('loadMatchupMetadata', () => {
  it('names the pair and points the link preview to its image', async () => {
    const metadata = await loadMatchupMetadata(createFakeRepository(), rick.id, birdperson.id);

    expect(metadata.title).toBe('Rick Sanchez vs Birdperson · Multiverse Match');
    expect(metadata.description).toBe(
      '0 shared episodes, 3 only with Rick Sanchez, 1 only with Birdperson.',
    );
    expect(metadata.openGraph?.images).toEqual([
      expect.objectContaining({ url: '/og?c1=1&c2=47', width: 1200, height: 630 }),
    ]);
    expect(metadata.twitter).toMatchObject({ card: 'summary_large_image' });
  });

  it('returns nothing without a complete pair, so the default metadata applies', async () => {
    await expect(loadMatchupMetadata(createFakeRepository(), rick.id, null)).resolves.toEqual({});
  });
});
