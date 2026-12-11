'use client';

import { useRouter } from 'next/navigation';
import { useSelectedCharacters } from '@/features/selection';
import type { EpisodesView } from '../loaders/loadEpisodesView';
import { EpisodesSection } from '../components/EpisodesSection';

interface EpisodesPanelProps {
  view: EpisodesView;
}

/**
 * Thin client boundary: a Retry that re-runs the server render, and a way to clear a
 * selection the API does not know (retrying that one would fail the same way).
 */
export function EpisodesPanel({ view }: EpisodesPanelProps) {
  const router = useRouter();
  const { clear } = useSelectedCharacters();
  return (
    <EpisodesSection
      view={view}
      onRetry={() => router.refresh()}
      onClear={(slots) => clear(...slots)}
    />
  );
}
