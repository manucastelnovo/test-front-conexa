import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Character } from '@/shared/types';
import { createFakeRepository } from '@/test/fakeRepository';
import { rememberCharacters, resetCharacterCache } from '../store/favoriteCharacterCache';
import { rick, summer } from '@/test/fixtures/characters';
import { useFavoriteCharacters } from './useFavoriteCharacters';

beforeEach(() => {
  resetCharacterCache();
});

describe('useFavoriteCharacters', () => {
  it('returns ready with no request when there are no favorites', () => {
    const getCharactersByIds = vi.fn();
    const repository = createFakeRepository({ getCharactersByIds });

    const { result } = renderHook(() => useFavoriteCharacters([], repository));

    expect(result.current).toMatchObject({ status: 'ready', characters: [] });
    expect(getCharactersByIds).not.toHaveBeenCalled();
  });

  it('resolves the ids in one batch request, in the order of the ids', async () => {
    const repository = createFakeRepository();
    const spy = vi.spyOn(repository, 'getCharactersByIds');

    const { result } = renderHook(() => useFavoriteCharacters([3, 1], repository));

    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.characters).toEqual([summer, rick]);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith([3, 1]);
  });

  it('returns error when the repository fails, and retry requests again', async () => {
    const getCharactersByIds = vi
      .fn<(ids: number[]) => Promise<Character[]>>()
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValueOnce([rick]);
    const repository = createFakeRepository({ getCharactersByIds });

    const { result } = renderHook(() => useFavoriteCharacters([1], repository));

    await waitFor(() => expect(result.current.status).toBe('error'));
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.characters).toEqual([rick]);
  });

  it('ignores a stale response that arrives after the ids changed', async () => {
    let resolveFirst: (value: Character[]) => void = () => {};
    const getCharactersByIds = vi.fn((ids: number[]) =>
      ids[0] === 1
        ? new Promise<Character[]>((resolve) => {
            resolveFirst = resolve;
          })
        : Promise.resolve([summer]),
    );
    const repository = createFakeRepository({ getCharactersByIds });

    const { result, rerender } = renderHook(({ ids }) => useFavoriteCharacters(ids, repository), {
      initialProps: { ids: [1] },
    });
    rerender({ ids: [3] });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    await act(async () => resolveFirst([rick]));

    expect(result.current.characters).toEqual([summer]);
  });

  it('uses characters already known (e.g. the starred card) without any request', () => {
    rememberCharacters([rick]);
    const getCharactersByIds = vi.fn();
    const repository = createFakeRepository({ getCharactersByIds });

    const { result } = renderHook(() => useFavoriteCharacters([1], repository));

    expect(result.current).toMatchObject({ status: 'ready', characters: [rick] });
    expect(getCharactersByIds).not.toHaveBeenCalled();
  });

  it('requests only the ids that are not cached, keeping the known ones on screen', async () => {
    rememberCharacters([rick]);
    const repository = createFakeRepository();
    const spy = vi.spyOn(repository, 'getCharactersByIds');

    const { result } = renderHook(() => useFavoriteCharacters([1, 3], repository));

    expect(result.current).toMatchObject({ status: 'loading', characters: [rick] });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.characters).toEqual([rick, summer]);
    expect(spy).toHaveBeenCalledExactlyOnceWith([3]);
  });

  it('settles when the API does not return an id, without requesting it again', async () => {
    const getCharactersByIds = vi.fn(() => Promise.resolve<Character[]>([]));
    const repository = createFakeRepository({ getCharactersByIds });

    const { result, rerender } = renderHook(() => useFavoriteCharacters([999], repository));

    await waitFor(() => expect(result.current).toMatchObject({ status: 'ready', characters: [] }));
    rerender();
    expect(getCharactersByIds).toHaveBeenCalledTimes(1);
  });
});
