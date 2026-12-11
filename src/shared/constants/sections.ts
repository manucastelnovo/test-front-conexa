/**
 * Stable anchors of the three page sections. They live on wrappers in `app/page.tsx`, outside
 * the Suspense boundaries, so a new selection never remounts them.
 */
export const SECTION_IDS = {
  first: 'character-1',
  second: 'character-2',
  episodes: 'episodes',
} as const;

/** A section the floating jump button can take the user to. */
export interface JumpSection {
  /** Id of the wrapper to scroll to. Its first `h2` receives focus. */
  id: string;
  /** Visible text of the button while this section is the next one. */
  label: string;
  /** Accessible name of the button while this section is the next one. */
  ariaLabel: string;
}

/** Page order of the sections the jump button cycles through (the last one leads back up). */
export const JUMP_SECTIONS: readonly JumpSection[] = [
  { id: SECTION_IDS.first, label: 'Character #1', ariaLabel: 'Go to Character #1' },
  { id: SECTION_IDS.second, label: 'Character #2', ariaLabel: 'Go to Character #2' },
  { id: SECTION_IDS.episodes, label: 'Episodes', ariaLabel: 'Go to episodes' },
];
