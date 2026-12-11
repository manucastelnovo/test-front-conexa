import { describe, expect, it, vi } from 'vitest';
import { createFakeRepository } from '@/test/fakeRepository';
import { birdperson, morty, rick } from '@/test/fixtures/characters';
import {
  anatomyPark,
  lawnmowerDog,
  mNightShaymAliens,
  pilot,
  somethingRicked,
} from '@/test/fixtures/episodes';
import { loadEpisodesView } from './loadEpisodesView';

describe('loadEpisodesView', () => {
  it("returns { status: 'missing', missing: ['c1', 'c2'] } when no character is selected", async () => {
    await expect(loadEpisodesView(createFakeRepository(), null, null)).resolves.toEqual({
      status: 'missing',
      missing: ['c1', 'c2'],
    });
  });

  it("returns missing: ['c2'] when only #1 is selected, and the other way around", async () => {
    const repository = createFakeRepository();

    await expect(loadEpisodesView(repository, rick.id, null)).resolves.toEqual({
      status: 'missing',
      missing: ['c2'],
    });
    await expect(loadEpisodesView(repository, null, morty.id)).resolves.toEqual({
      status: 'missing',
      missing: ['c1'],
    });
  });

  it('does not call the repository until both characters are selected', async () => {
    const repository = createFakeRepository();
    const getEpisodesByIds = vi.spyOn(repository, 'getEpisodesByIds');
    const getCharactersByIds = vi.spyOn(repository, 'getCharactersByIds');

    await loadEpisodesView(repository, null, null);
    await loadEpisodesView(repository, rick.id, null);
    await loadEpisodesView(repository, null, morty.id);

    expect(getEpisodesByIds).not.toHaveBeenCalled();
    expect(getCharactersByIds).not.toHaveBeenCalled();
  });

  it('resolves both characters with one getCharactersByIds call', async () => {
    const repository = createFakeRepository();
    const getCharactersByIds = vi.spyOn(repository, 'getCharactersByIds');

    await loadEpisodesView(repository, rick.id, morty.id);

    expect(getCharactersByIds).toHaveBeenCalledTimes(1);
    expect(getCharactersByIds).toHaveBeenCalledWith([rick.id, morty.id]);
  });

  it("requests the union of both characters' episodes in a single call", async () => {
    const repository = createFakeRepository();
    const getEpisodesByIds = vi.spyOn(repository, 'getEpisodesByIds');

    await loadEpisodesView(repository, rick.id, morty.id);

    expect(getEpisodesByIds).toHaveBeenCalledTimes(1);
    const [ids] = getEpisodesByIds.mock.calls[0] ?? [];
    expect([...(ids ?? [])].sort((a, b) => a - b)).toEqual([1, 2, 3, 4]);
  });

  it("returns status 'ready' with the three lists split correctly for rick + morty", async () => {
    const result = await loadEpisodesView(createFakeRepository(), rick.id, morty.id);

    expect(result).toEqual({
      status: 'ready',
      onlyA: [pilot],
      shared: [lawnmowerDog, anatomyPark],
      onlyB: [mNightShaymAliens],
      characters: [rick, morty],
    });
  });

  it('keeps Character #1 and #2 in URL order, whatever order the repository returns', async () => {
    const result = await loadEpisodesView(createFakeRepository(), morty.id, rick.id);

    expect(result).toMatchObject({
      status: 'ready',
      onlyA: [mNightShaymAliens],
      onlyB: [pilot],
      characters: [morty, rick],
    });
  });

  it('returns an empty shared list when the characters never meet (rick + birdperson)', async () => {
    const result = await loadEpisodesView(createFakeRepository(), rick.id, birdperson.id);

    expect(result).toMatchObject({
      status: 'ready',
      onlyA: [pilot, lawnmowerDog, anatomyPark],
      shared: [],
      onlyB: [somethingRicked],
    });
  });

  it("returns a retryable status 'error' (does not throw) and logs the cause when the episodes request fails", async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const repository = createFakeRepository({
      getEpisodesByIds: () => Promise.reject(new Error('boom')),
    });

    const result = await loadEpisodesView(repository, rick.id, morty.id);

    expect(result).toMatchObject({ status: 'error', retryable: true, message: expect.any(String) });
    expect(consoleError).toHaveBeenCalledWith(expect.any(String), new Error('boom'));
  });

  it("returns status 'error' (does not throw) when the characters request fails", async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const repository = createFakeRepository({
      getCharactersByIds: () => Promise.reject(new Error('boom')),
    });

    await expect(loadEpisodesView(repository, rick.id, morty.id)).resolves.toMatchObject({
      status: 'error',
      retryable: true,
    });
  });

  it("returns a non-retryable status 'error' naming #2 when Character #2 does not exist", async () => {
    const result = await loadEpisodesView(createFakeRepository(), rick.id, 9999);

    expect(result).toEqual({
      status: 'error',
      message: 'Character #2 could not be found.',
      retryable: false,
      notFound: [2],
    });
  });

  it('names Character #1 when it is the one that does not exist', async () => {
    const result = await loadEpisodesView(createFakeRepository(), 9999, morty.id);

    expect(result).toEqual({
      status: 'error',
      message: 'Character #1 could not be found.',
      retryable: false,
      notFound: [1],
    });
  });

  it('names both characters when neither exists, and never requests episodes', async () => {
    const repository = createFakeRepository();
    const getEpisodesByIds = vi.spyOn(repository, 'getEpisodesByIds');

    const result = await loadEpisodesView(repository, 9998, 9999);

    expect(result).toEqual({
      status: 'error',
      message: 'Character #1 and Character #2 could not be found.',
      retryable: false,
      notFound: [1, 2],
    });
    expect(getEpisodesByIds).not.toHaveBeenCalled();
  });

  it('drops an episode the API did not return and warns about it', async () => {
    const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const repository = createFakeRepository({
      getEpisodesByIds: async () => [pilot, lawnmowerDog, mNightShaymAliens],
    });

    const result = await loadEpisodesView(repository, rick.id, morty.id);

    expect(result).toMatchObject({
      status: 'ready',
      onlyA: [pilot],
      shared: [lawnmowerDog],
      onlyB: [mNightShaymAliens],
    });
    expect(consoleWarn).toHaveBeenCalledWith(expect.stringContaining('3'));
  });

  it('treats the same character on both sides as Character #2 missing, without any request', async () => {
    const repository = createFakeRepository();
    const getCharactersByIds = vi.spyOn(repository, 'getCharactersByIds');

    await expect(loadEpisodesView(repository, rick.id, rick.id)).resolves.toEqual({
      status: 'missing',
      missing: ['c2'],
    });
    expect(getCharactersByIds).not.toHaveBeenCalled();
  });
});
