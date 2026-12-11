import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  FAVORITES_STORAGE_KEY,
  migrateFavorites,
  useFavoritesStore,
} from './useFavoritesStore';

beforeEach(() => {
  useFavoritesStore.setState({ characterIds: [] });
  localStorage.clear();
});

describe('useFavoritesStore', () => {
  it('toggle adds an id that is not a favorite yet', () => {
    useFavoritesStore.getState().toggle(1);

    expect(useFavoritesStore.getState().characterIds).toEqual([1]);
  });

  it('toggle removes an id that is already a favorite', () => {
    useFavoritesStore.setState({ characterIds: [1, 3] });

    useFavoritesStore.getState().toggle(1);

    expect(useFavoritesStore.getState().characterIds).toEqual([3]);
  });

  it('persists only the ids to localStorage under rm-favorites-v1', () => {
    useFavoritesStore.getState().toggle(47);

    const stored: unknown = JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? 'null');
    expect(stored).toEqual({ state: { characterIds: [47] }, version: 1 });
  });

  it('rehydrates the persisted ids', async () => {
    localStorage.setItem(
      FAVORITES_STORAGE_KEY,
      JSON.stringify({ state: { characterIds: [2, 3] }, version: 1 }),
    );

    await useFavoritesStore.persist.rehydrate();

    expect(useFavoritesStore.getState().characterIds).toEqual([2, 3]);
  });

  it('migrates an older persisted schema on rehydration', async () => {
    localStorage.setItem(
      FAVORITES_STORAGE_KEY,
      JSON.stringify({ state: { favorites: [4, 4, 7] }, version: 0 }),
    );

    await useFavoritesStore.persist.rehydrate();

    expect(useFavoritesStore.getState().characterIds).toEqual([4, 7]);
  });
});

describe('migrateFavorites', () => {
  it('turns the v0 schema into the current one and drops invalid ids', () => {
    expect(migrateFavorites({ favorites: [1, 'x', -2, 1, 5] }, 0)).toEqual({ characterIds: [1, 5] });
  });

  it('falls back to no favorites for an unknown shape', () => {
    expect(migrateFavorites('garbage', 0)).toEqual({ characterIds: [] });
  });
});

describe('useFavoritesStore on the server (no window)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('keeps the persist API and works without touching localStorage', async () => {
    localStorage.setItem(
      FAVORITES_STORAGE_KEY,
      JSON.stringify({ state: { characterIds: [2, 3] }, version: 1 }),
    );
    vi.stubGlobal('window', undefined);
    vi.resetModules();
    const server = await import('./useFavoritesStore');

    await server.useFavoritesStore.persist.rehydrate();
    server.useFavoritesStore.getState().toggle(9);

    // The server store never reads the browser's favorites nor writes them.
    expect(server.useFavoritesStore.getState().characterIds).toEqual([9]);
    expect(JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) ?? 'null')).toEqual({
      state: { characterIds: [2, 3] },
      version: 1,
    });
  });
});
