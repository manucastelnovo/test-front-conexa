'use client';

import { useRouter } from 'next/navigation';
import { useSelectedCharacters } from '@/features/selection';
import type { EpisodesView } from '../loaders/loadEpisodesView';
import { EpisodesSection } from '../components/EpisodesSection';
import { EpisodesSectionSkeleton } from '../components/EpisodesSectionSkeleton';

interface EpisodesPanelProps {
  view: EpisodesView;
}

/**
 * Thin client boundary: a Retry that re-runs the server render, and a way to clear a
 * selection the API does not know (retrying that one would fail the same way).
 * While another pair is on its way, `view` belongs to the old one: the loading state (same
 * footprint as the Suspense fallback the new pair streams in) replaces it at once.
 */
export function EpisodesPanel({ view }: EpisodesPanelProps) {
  const router = useRouter();
  const { clear, isChangingPair } = useSelectedCharacters();
  if (isChangingPair) return <EpisodesSectionSkeleton />;
  return (
    <EpisodesSection
      view={view}
      onRetry={() => router.refresh()}
      onClear={(slots) => clear(...slots)}
    />
  );
}
