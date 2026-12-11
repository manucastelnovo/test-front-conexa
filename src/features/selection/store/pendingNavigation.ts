import { useSyncExternalStore } from 'react';

/**
 * The query a selection or page navigation is heading to, while it is in flight. Not a second
 * source of truth: the URL still is. This only lets every client container (both columns, the
 * episodes panel, the favorites deck) show the requested state before the server answers, the
 * way `useOptimistic` does for a single component. Never persisted, never holds server data.
 */
interface PendingNavigation {
  id: number;
  search: string;
}

let pending: PendingNavigation | null = null;
let lastId = 0;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Records the query a navigation is heading to; it replaces any older one. Returns its id. */
export function beginNavigation(search: string): number {
  lastId += 1;
  pending = { id: lastId, search };
  emit();
  return lastId;
}

/** Ends navigation `id`. A newer navigation is left alone: it settles on its own. */
export function settleNavigation(id: number): void {
  if (pending?.id !== id) return;
  pending = null;
  emit();
}

/** Query of the navigation in flight, read at call time (event handlers). */
export function getPendingSearch(): string | null {
  return pending?.search ?? null;
}

/** Query of the navigation in flight, or null. Always null on the server. */
export function usePendingSearch(): string | null {
  return useSyncExternalStore(subscribe, getPendingSearch, () => null);
}
