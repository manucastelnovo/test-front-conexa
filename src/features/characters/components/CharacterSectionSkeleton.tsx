import { Skeleton } from '@/shared/components';
import { CharacterSectionFrame } from './CharacterSectionFrame';
import styles from './CharacterSectionSkeleton.module.css';

interface CharacterSectionSkeletonProps {
  slot: 1 | 2;
}

/**
 * Suspense fallback for one character column. It reserves the loaded column's exact footprint
 * (scrolling list + pagination row), so the list streaming in never pushes the page down.
 */
export function CharacterSectionSkeleton({ slot }: CharacterSectionSkeletonProps) {
  return (
    <CharacterSectionFrame slot={slot} accent={slot === 1 ? 'first' : 'second'} meta="Loading">
      <div className={styles.body}>
        <div className={styles.list}>
          <Skeleton label={`Loading Character #${slot} list`} count={12} variant="card" />
        </div>
        <div className={styles.pagination} aria-hidden="true" />
      </div>
    </CharacterSectionFrame>
  );
}
