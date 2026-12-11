import { Skeleton } from '@/shared/components';
import { EpisodesFrame } from './EpisodesFrame';

/** Suspense fallback for the episodes area. */
export function EpisodesSectionSkeleton() {
  return (
    <EpisodesFrame meta="Comparison · Loading">
      <Skeleton label="Loading episodes" count={6} variant="row" />
    </EpisodesFrame>
  );
}
