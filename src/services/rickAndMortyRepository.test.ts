import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import {
  buildPageDto,
  lawnmowerDogDto,
  mortyDto,
  pilotDto,
  rickDto,
} from '@/test/fixtures/dtos';
import { createRickAndMortyRepository, ONE_DAY } from './rickAndMortyRepository';

const API = 'https://rickandmortyapi.com/api';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('rickAndMortyRepository', () => {
  let fetchMock: Mock<typeof fetch>;
  const repository = createRickAndMortyRepository();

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

  it('requests /character?page=N and returns a domain Paginated<Character>', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(buildPageDto([rickDto, mortyDto], 42)));

    const result = await repository.getCharacters(3);

    expect(requestedUrl()).toBe(`${API}/character?page=3`);
    expect(result.page).toBe(3);
    expect(result.totalPages).toBe(42);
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

  it('throws a descriptive error on a non-OK response (500)', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: 'Internal error' }, 500));

    await expect(repository.getCharacters(99)).rejects.toThrow(
      'Rick & Morty API 500: /character?page=99',
    );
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
      .mockResolvedValueOnce(jsonResponse(buildPageDto([rickDto], 42)));

    const result = await repository.getCharacters(999);

    expect(requestedUrl(0)).toBe(`${API}/character?page=999`);
    expect(requestedUrl(1)).toBe(`${API}/character?page=1`);
    expect(result).toEqual({ items: [], page: 999, totalPages: 42 });
  });

  it('still throws when the first page itself is not found', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: 'There is nothing here' }, 404));

    await expect(repository.getCharacters(1)).rejects.toThrow(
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
