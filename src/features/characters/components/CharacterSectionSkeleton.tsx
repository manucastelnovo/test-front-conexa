import { CHARACTERS_PAGE_SIZE } from '@/services';
import { Skeleton } from '@/shared/components';
import type { Slot } from '@/shared/types';
import { CharacterSectionFrame } from './CharacterSectionFrame';
import styles from './CharacterSectionSkeleton.module.css';

interface CharacterSectionSkeletonProps {
  slot: Slot;
}

/**
 * Suspense fallback for one character column. It reserves the loaded column's exact footprint
 * (a full page of cards + pagination row), so the list streaming in never pushes the page down.
 */
export function CharacterSectionSkeleton({ slot }: CharacterSectionSkeletonProps) {
  return (
    <CharacterSectionFrame slot={slot} meta="Loading">
      <div className={styles.body}>
        <Skeleton label={`Loading Character #${slot} list`} count={CHARACTERS_PAGE_SIZE} variant="card" />
        <div className={styles.pagination} aria-hidden="true" />
      </div>
    </CharacterSectionFrame>
  );
}
