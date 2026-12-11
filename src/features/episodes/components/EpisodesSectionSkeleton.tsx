import { Skeleton } from '@/shared/components';
import { EpisodesFrame } from './EpisodesFrame';
import styles from './EpisodesSection.module.css';

/** Suspense fallback for the episodes area: same lead row and columns as the loaded view. */
export function EpisodesSectionSkeleton() {
  return (
    <EpisodesFrame meta="Comparison · Loading">
      <div className={styles.ready}>
        <span className={styles.leadPlaceholder} aria-hidden="true" />
        <Skeleton label="Loading episodes" count={3} variant="column" />
      </div>
    </EpisodesFrame>
  );
}
