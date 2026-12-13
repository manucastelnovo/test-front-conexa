import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import {
  buildCharacterDto,
  buildPageDto,
  lawnmowerDogDto,
  mortyDto,
  pilotDto,
  rickDto,
} from '@/services/fixtures/dtos';
import { createRickAndMortyRepository, ONE_DAY } from './rickAndMortyRepository';

const API = 'https://rickandmortyapi.com/api';

/** One full API page: 20 characters with consecutive ids, starting at `firstId`. */
function apiPageOfCharacters(firstId: number, size = 20) {
  return Array.from({ length: size }, (_, index) =>
    buildCharacterDto({ id: firstId + index, name: `Character ${firstId + index}` }),
  );
}

function ids(result: { items: { id: number }[] }): number[] {
  return result.items.map((character) => character.id);
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('rickAndMortyRepository', () => {
  let fetchMock: Mock<typeof fetch>;
  // No backoff in tests: the retry path runs without real waits.
  const repository = createRickAndMortyRepository({ retryDelayMs: 0 });

  beforeEach(() => {
    fetchMock = vi.fn<typeof fetch>();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function requestedUrl(call = 0): string {
    return String(fetchMock.mock.calls[call]?.[0]);
  }

  it('maps app page 1 to the first half of API page 1 and returns domain characters', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(buildPageDto([rickDto, mortyDto], 42, 826)));

    const result = await repository.getCharacters(1);

    expect(requestedUrl()).toBe(`${API}/character?page=1`);
    expect(result.page).toBe(1);
    expect(result.items.map((c) => c.name)).toEqual(['Rick Sanchez', 'Morty Smith']);
    expect(result.items[0]).toEqual({
      id: 1,
      name: 'Rick Sanchez',
      status: 'Alive',
      species: 'Human',
      image: `${API}/character/avatar/1.jpeg`,
      episodeIds: [1, 2, 28],
    });
  });

  it('counts pages of 10 from the total number of characters, not from the API pages', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(buildPageDto(apiPageOfCharacters(1), 42, 826)));

    const result = await repository.getCharacters(1);

    expect(result.totalPages).toBe(83);
  });

  it.each([
    [1, 1, 1],
    [2, 1, 11],
    [3, 2, 21],
    [4, 2, 31],
  ])('shows app page %i as 10 characters of API page %i, starting at #%i', async (page, apiPage, firstId) => {
    const apiFirstId = (apiPage - 1) * 20 + 1;
    fetchMock.mockResolvedValueOnce(jsonResponse(buildPageDto(apiPageOfCharacters(apiFirstId))));

    const result = await repository.getCharacters(page);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(requestedUrl()).toBe(`${API}/character?page=${apiPage}`);
    expect(result.page).toBe(page);
    expect(ids(result)).toEqual(Array.from({ length: 10 }, (_, index) => firstId + index));
  });

  it('returns the partial last page (826 characters: page 83 holds the last 6)', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(buildPageDto(apiPageOfCharacters(821, 6), 42, 826)));

    const result = await repository.getCharacters(83);

    expect(requestedUrl()).toBe(`${API}/character?page=42`);
    expect(result).toMatchObject({ page: 83, totalPages: 83 });
    expect(ids(result)).toEqual([821, 822, 823, 824, 825, 826]);
  });

  it('returns an empty page, without another request, for the missing half of the last API page', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(buildPageDto(apiPageOfCharacters(821, 6), 42, 826)));

    const result = await repository.getCharacters(84);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(requestedUrl()).toBe(`${API}/character?page=42`);
    expect(result).toEqual({ items: [], page: 84, totalPages: 83 });
  });

  it('fetches several characters in one request: /character/1,3', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse([rickDto, mortyDto]));

    const result = await repository.getCharactersByIds([1, 3]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(requestedUrl()).toBe(`${API}/character/1,3`);
    expect(result.map((c) => c.id)).toEqual([1, 2]);
  });

  it('fetches several episodes in one request: /episode/1,2,3', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse([pilotDto, lawnmowerDogDto]));

    const result = await repository.getEpisodesByIds([1, 2, 3]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(requestedUrl()).toBe(`${API}/episode/1,2,3`);
    expect(result.map((e) => e.code)).toEqual(['S01E01', 'S01E02']);
  });

  it('handles the single-item case for characters (the API returns an object, not an array)', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(rickDto));

    const result = await repository.getCharactersByIds([1]);

    expect(requestedUrl()).toBe(`${API}/character/1`);
    expect(result).toHaveLength(1);
    expect(result[0]?.name).toBe('Rick Sanchez');
  });

  it('handles the single-item case for episodes (the API returns an object, not an array)', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(pilotDto));

    const result = await repository.getEpisodesByIds([1]);

    expect(requestedUrl()).toBe(`${API}/episode/1`);
    expect(result).toEqual([
      { id: 1, name: 'Pilot', code: 'S01E01', airDate: 'December 2, 2013' },
    ]);
  });

  it('does not call the API when the id list is empty', async () => {
    await expect(repository.getCharactersByIds([])).resolves.toEqual([]);
    await expect(repository.getEpisodesByIds([])).resolves.toEqual([]);

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('deduplicates ids before building the batch request', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse([pilotDto, lawnmowerDogDto]));

    await repository.getEpisodesByIds([2, 1, 2]);

    expect(requestedUrl()).toBe(`${API}/episode/2,1`);
  });

  it('throws a descriptive error when a 500 persists after the retry', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ error: 'Internal error' }, 500));

    await expect(repository.getCharacters(99)).rejects.toThrow(
      'Rick & Morty API 500: /character?page=50',
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('retries once after a 429 and returns the data when the second attempt succeeds', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ error: 'Too many requests' }, 429))
      .mockResolvedValueOnce(jsonResponse([rickDto, mortyDto]));

    const result = await repository.getCharactersByIds([1, 2]);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(requestedUrl(1)).toBe(`${API}/character/1,2`);
    expect(result.map((c) => c.name)).toEqual(['Rick Sanchez', 'Morty Smith']);
  });

  it('gives up after one retry when the API keeps answering 429', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ error: 'Too many requests' }, 429));

    await expect(repository.getEpisodesByIds([1, 2])).rejects.toThrow(
      'Rick & Morty API 429: /episode/1,2',
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('waits the backoff before retrying', async () => {
    vi.useFakeTimers();
    try {
      fetchMock
        .mockResolvedValueOnce(jsonResponse({ error: 'Bad gateway' }, 502))
        .mockResolvedValueOnce(jsonResponse(pilotDto));
      const pending = createRickAndMortyRepository({ retryDelayMs: 300 }).getEpisodesByIds([1]);

      await vi.advanceTimersByTimeAsync(299);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);

      await expect(pending).resolves.toHaveLength(1);
      expect(fetchMock).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not retry a network failure: the rejection reaches the caller', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));

    await expect(repository.getCharactersByIds([1])).rejects.toThrow('fetch failed');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['characters', () => repository.getCharactersByIds([9999]), '/character/9999'],
    ['episodes', () => repository.getEpisodesByIds([9999]), '/episode/9999'],
  ])('throws a descriptive error on a 404 for %s', async (_, call, path) => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: 'There is nothing here' }, 404));

    await expect(call()).rejects.toThrow(`Rick & Morty API 404: ${path}`);
  });

  it('returns an empty page with the real total when the page is out of range (404)', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ error: 'There is nothing here' }, 404))
      .mockResolvedValueOnce(jsonResponse(buildPageDto([rickDto], 42, 826)));

    const result = await repository.getCharacters(999);

    expect(requestedUrl(0)).toBe(`${API}/character?page=500`);
    expect(requestedUrl(1)).toBe(`${API}/character?page=1`);
    expect(result).toEqual({ items: [], page: 999, totalPages: 83 });
  });

  it.each([1, 2])('still throws when app page %i (API page 1) is not found', async (page) => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: 'There is nothing here' }, 404));

    await expect(repository.getCharacters(page)).rejects.toThrow(
      'Rick & Morty API 404: /character?page=1',
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('sets an explicit cache policy (next: { revalidate }) on every call', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(buildPageDto([rickDto])))
      .mockResolvedValueOnce(jsonResponse([rickDto, mortyDto]))
      .mockResolvedValueOnce(jsonResponse([pilotDto, lawnmowerDogDto]));

    await repository.getCharacters(1);
    await repository.getCharactersByIds([1, 2]);
    await repository.getEpisodesByIds([1, 2]);

    expect(fetchMock).toHaveBeenCalledTimes(3);
    for (const [, init] of fetchMock.mock.calls) {
      expect(init).toMatchObject({ next: { revalidate: ONE_DAY } });
    }
    expect(ONE_DAY).toBe(60 * 60 * 24);
  });
});
