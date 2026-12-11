/** Side of the comparison: Character #1 or Character #2. */
export type Slot = 1 | 2;

/** URL key that holds the character selected on a slot. */
export type SlotKey = 'c1' | 'c2';

/** Role color of a UI element (`--po-first` / `--po-shared` / `--po-second`, see `data-accent`). */
export type Accent = 'first' | 'shared' | 'second';

/** The accents a single side can take: `shared` belongs to both. */
export type SlotAccent = Exclude<Accent, 'shared'>;

export function slotAccent(slot: Slot): SlotAccent {
  return slot === 1 ? 'first' : 'second';
}

export function slotKey(slot: Slot): SlotKey {
  return slot === 1 ? 'c1' : 'c2';
}
