import { Skeleton } from '@/shared/components';
import { CharacterSectionFrame } from './CharacterSectionFrame';

interface CharacterSectionSkeletonProps {
  slot: 1 | 2;
}

/** Suspense fallback for one character column. */
export function CharacterSectionSkeleton({ slot }: CharacterSectionSkeletonProps) {
  return (
    <CharacterSectionFrame slot={slot} accent={slot === 1 ? 'lime' : 'coral'} meta="Loading">
      <Skeleton label={`Loading Character #${slot} list`} count={6} variant="card" />
    </CharacterSectionFrame>
  );
}
