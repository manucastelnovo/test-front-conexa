'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useTransition } from 'react';
import { slotKey, type Slot } from '@/shared/types';
import { parseSelection, type Selection } from '../domain/parseSelection';
import { beginNavigation, getPendingSearch, settleNavigation, usePendingSearch } from '../store/pendingNavigation';

export interface SelectedCharacters {
  /** The selection being shown: the requested one while a navigation is in flight, else the URL's. */
  selection: Selection;
  /** True while a page change requested here renders on the server (selections never set it). */
  isPaging: boolean;
  /** True while a navigation to a different pair of characters is in flight, from any container. */
  isChangingPair: boolean;
  /** Selects `id` on `slot`. Returns false (and does nothing) if it is already selected on the other side. */
  select: (slot: Slot, id: number) => boolean;
  /** Clears the selection of every given slot, in one navigation. */
  clear: (...slots: Slot[]) => void;
  setPage: (slot: Slot, page: number) => void;
}

function parseSearch(search: string): Selection {
  return parseSelection(Object.fromEntries(new URLSearchParams(search).entries()));
}

/**
 * URL-backed selection state (`c1`, `c2`, `p1`, `p2`). The URL is the single source of truth; the
 * navigation in flight is shared through `pendingNavigation`, so every container shows it at once.
 */
export function useSelectedCharacters(): SelectedCharacters {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isSelecting, startSelecting] = useTransition();
  const [isPaging, startPaging] = useTransition();
  const ownNavigation = useRef<number | null>(null);

  const committedSearch = searchParams.toString();
  const pendingSearch = usePendingSearch();
  const committed = useMemo(() => parseSearch(committedSearch), [committedSearch]);
  const selection = useMemo(
    () => (pendingSearch === null ? committed : parseSearch(pendingSearch)),
    [committed, pendingSearch],
  );
  const isChangingPair = selection.c1 !== committed.c1 || selection.c2 !== committed.c2;

  // The requested state lives exactly as long as the navigation that asked for it: it ends when
  // the URL commits, and also when the navigation is dropped (superseded, failed, back/forward).
  useEffect(() => {
    if (isSelecting || isPaging || ownNavigation.current === null) return;
    settleNavigation(ownNavigation.current);
    ownNavigation.current = null;
  });
  useEffect(
    () => () => {
      if (ownNavigation.current !== null) settleNavigation(ownNavigation.current);
    },
    [],
  );

  const navigate = useCallback(
    (start: typeof startSelecting, update: (params: URLSearchParams) => void) => {
      // Built on top of the navigation in flight, so quick clicks in both columns add up.
      const next = new URLSearchParams(getPendingSearch() ?? searchParams.toString());
      update(next);
      const query = next.toString();
      ownNavigation.current = beginNavigation(query);
      start(() => {
        router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
      });
    },
    [pathname, router, searchParams],
  );

  const select = useCallback(
    (slot: Slot, id: number) => {
      const other = slot === 1 ? selection.c2 : selection.c1;
      if (other === id) return false;
      navigate(startSelecting, (params) => params.set(slotKey(slot), String(id)));
      return true;
    },
    [navigate, selection.c1, selection.c2],
  );

  const clear = useCallback(
    (...slots: Slot[]) => {
      const [first] = slots;
      if (first === undefined) return;
      navigate(startSelecting, (params) => {
        for (const slot of slots) params.delete(slotKey(slot));
        // A bare `/` would select the default character again: keep an empty key instead.
        if (params.size === 0) params.set(slotKey(first), '');
      });
    },
    [navigate],
  );

  const setPage = useCallback(
    (slot: Slot, page: number) => {
      if (!Number.isInteger(page) || page < 1) return;
      navigate(startPaging, (params) => params.set(`p${slot}`, String(page)));
    },
    [navigate],
  );

  return { selection, isPaging, isChangingPair, select, clear, setPage };
}
