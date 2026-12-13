/** Where the first-visit tour stands: pick Character #1, then Character #2, then it is over. */
export type TourStep = 'first' | 'second' | 'done';

/** The part of the selection the tour follows. */
export interface TourSelection {
  c1: number | null;
  c2: number | null;
}

const STEP_ORDER: Record<TourStep, number> = { first: 0, second: 1, done: 2 };

/** The tour step a selection is at: the first empty slot, or `done` once both are picked. */
export function tourStep({ c1, c2 }: TourSelection): TourStep {
  if (c1 === null) return 'first';
  if (c2 === null) return 'second';
  return 'done';
}

/** True when `to` comes after `from` (a pick), false when it is the same or earlier (a deselect). */
export function isForward(from: TourStep, to: TourStep): boolean {
  return STEP_ORDER[to] > STEP_ORDER[from];
}

/**
 * The card a column suggests: the first one on the page that can be picked, that is, not the
 * character already selected on the other side. `null` when the page has none.
 */
export function hintTargetId(pageIds: readonly number[], otherSelectedId: number | null): number | null {
  return pageIds.find((id) => id !== otherSelectedId) ?? null;
}
