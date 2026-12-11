import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { useHydrated } from '@/shared/hooks/useHydrated';

export const FAVORITES_STORAGE_KEY = 'rm-favorites-v1';
export const FAVORITES_STORAGE_VERSION = 1;

export interface FavoritesState {
  /** Character IDs only: details are resolved through the repository, never stored here. */
  characterIds: number[];
  toggle: (id: number) => void;
  isFavorite: (id: number) => boolean;
}

export type PersistedFavorites = Pick<FavoritesState, 'characterIds'>;

function toIds(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  const ids = value.filter((id): id is number => Number.isSafeInteger(id) && id > 0);
  return [...new Set(ids)];
}

/**
 * Upgrades any older persisted schema to the current one.
 * v0 stored `{ favorites: number[] }`; v1 stores `{ characterIds: number[] }`.
 */
export function migrateFavorites(persistedState: unknown, version: number): PersistedFavorites {
  const state = typeof persistedState === 'object' && persistedState !== null ? persistedState : {};
  if (version === 0 && 'favorites' in state) return { characterIds: toIds(state.favorites) };
  if ('characterIds' in state) return { characterIds: toIds(state.characterIds) };
  return { characterIds: [] };
}

/**
 * On the server there is no localStorage, and Zustand's persist middleware would then skip
 * attaching `store.persist` entirely. A no-op storage keeps the API available during SSR.
 */
const serverStorage: StateStorage = {
  getItem: () => null,
  setItem: () => undefined,
  removeItem: () => undefined,
};

export const useFavoritesStore = create<FavoritesState>()(
  persist(
    (set, get) => ({
      characterIds: [],
      toggle: (id) =>
        set(({ characterIds }) => ({
          characterIds: characterIds.includes(id)
            ? characterIds.filter((favoriteId) => favoriteId !== id)
            : [...characterIds, id],
        })),
      isFavorite: (id) => get().characterIds.includes(id),
    }),
    {
      name: FAVORITES_STORAGE_KEY,
      version: FAVORITES_STORAGE_VERSION,
      storage: createJSONStorage<PersistedFavorites>(() =>
        typeof window === 'undefined' ? serverStorage : window.localStorage,
      ),
      partialize: ({ characterIds }): PersistedFavorites => ({ characterIds }),
      migrate: migrateFavorites,
      // Rehydrated after mount by `useFavoritesHydrated`, so SSR and the first client render match.
      skipHydration: true,
    },
  ),
);

/** True once the favorites were read from localStorage (always false on the server). */
export function useFavoritesHydrated(): boolean {
  return useHydrated(useFavoritesStore.persist);
}
