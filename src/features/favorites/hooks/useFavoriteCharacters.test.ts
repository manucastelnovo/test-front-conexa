import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Character } from '@/shared/types';
import { createFakeRepository } from '@/test/fakeRepository';
import { rick, summer } from '@/test/fixtures/characters';
import { useFavoriteCharacters } from './useFavoriteCharacters';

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
});
