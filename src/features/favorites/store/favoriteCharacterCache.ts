import type { Character } from '@/shared/types';

/**
 * In-memory cache of favorite characters' details, by id (never persisted: localStorage keeps
 * ids only). It is primed by the card a favorite is starred from, so the deck updates without
 * a request, and filled by batch requests for ids nobody has resolved yet (e.g. after reload).
 * Exposed as an external store for `useSyncExternalStore`.
 */
const characters = new Map<number, Character>();
/** Ids the API did not return: not requested again, so they never load forever. */
const unresolvable = new Set<number>();
const listeners = new Set<() => void>();
let version = 0;

function emit() {
  version += 1;
  for (const listener of listeners) listener();
}

export function rememberCharacters(list: readonly Character[]): void {
  let changed = false;
  for (const character of list) {
    if (characters.get(character.id) === character) continue;
    characters.set(character.id, character);
    unresolvable.delete(character.id);
    changed = true;
  }
  if (changed) emit();
}

export function markUnresolvable(ids: readonly number[]): void {
  const fresh = ids.filter((id) => !characters.has(id) && !unresolvable.has(id));
  if (fresh.length === 0) return;
  for (const id of fresh) unresolvable.add(id);
  emit();
}

export function getCachedCharacter(id: number): Character | undefined {
  return characters.get(id);
}

/** Ids that still need a request: neither cached nor known to be missing from the API. */
export function idsToFetch(ids: readonly number[]): number[] {
  return ids.filter((id) => !characters.has(id) && !unresolvable.has(id));
}

export function subscribeToCharacterCache(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getCharacterCacheVersion(): number {
  return version;
}

/** Tests only: start every test from an empty cache. */
export function resetCharacterCache(): void {
  characters.clear();
  unresolvable.clear();
  emit();
}
