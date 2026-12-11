'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo, useOptimistic, useTransition } from 'react';
import { slotKey, type Slot } from '@/shared/types';
import { parseSelection, type Selection } from '../domain/parseSelection';

export interface SelectedCharacters {
  selection: Selection;
  /** True while the server renders the next URL state. */
  isPending: boolean;
  /** Selects `id` on `slot`. Returns false (and does nothing) if it is already selected on the other side. */
  select: (slot: Slot, id: number) => boolean;
  /** Clears the selection of every given slot, in one navigation. */
  clear: (...slots: Slot[]) => void;
  setPage: (slot: Slot, page: number) => void;
}

/** URL-backed selection state (`c1`, `c2`, `p1`, `p2`). The URL is the single source of truth. */
export function useSelectedCharacters(): SelectedCharacters {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const committed = useMemo(
    () => parseSelection(Object.fromEntries(searchParams.entries())),
    [searchParams],
  );
  // Shows the next URL state the moment it is requested; React drops it once the
  // navigation commits (or reverts it if the navigation never lands).
  const [selection, setOptimisticSelection] = useOptimistic(committed);

  const navigate = useCallback(
    (update: (params: URLSearchParams) => void) => {
      const next = new URLSearchParams(searchParams.toString());
      update(next);
      const query = next.toString();
      startTransition(() => {
        setOptimisticSelection(parseSelection(Object.fromEntries(next.entries())));
        router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
      });
    },
    [pathname, router, searchParams, setOptimisticSelection],
  );

  const select = useCallback(
    (slot: Slot, id: number) => {
      const other = slot === 1 ? selection.c2 : selection.c1;
      if (other === id) return false;
      navigate((params) => params.set(slotKey(slot), String(id)));
      return true;
    },
    [navigate, selection.c1, selection.c2],
  );

  const clear = useCallback(
    (...slots: Slot[]) => {
      const [first] = slots;
      if (first === undefined) return;
      navigate((params) => {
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
      navigate((params) => params.set(`p${slot}`, String(page)));
    },
    [navigate],
  );

  return { selection, isPending, select, clear, setPage };
}
