'use client';

import { useEffect, useSyncExternalStore } from 'react';

/** The part of Zustand's `persist` API this hook needs (see `zustand/middleware` types). */
export interface HydratablePersistApi {
  rehydrate: () => Promise<void> | void;
  hasHydrated: () => boolean;
  onFinishHydration: (listener: () => void) => () => void;
}

const serverSnapshot = () => false;

/**
 * SSR hydration guard for stores created with `skipHydration: true`.
 * Triggers `rehydrate()` after mount and returns true once it finished.
 * Server render and the first client render both see `false`, so their HTML matches.
 */
export function useHydrated(persistApi: HydratablePersistApi): boolean {
  const hydrated = useSyncExternalStore(
    persistApi.onFinishHydration,
    persistApi.hasHydrated,
    serverSnapshot,
  );

  useEffect(() => {
    if (!persistApi.hasHydrated()) void persistApi.rehydrate();
  }, [persistApi]);

  return hydrated;
}
