'use client';

import { useRouter } from 'next/navigation';
import type { EpisodesView } from '../loaders/loadEpisodesView';
import { EpisodesSection } from '../components/EpisodesSection';

interface EpisodesPanelProps {
  view: EpisodesView;
}

/** Thin client boundary: gives the presentational section a Retry that re-runs the server render. */
export function EpisodesPanel({ view }: EpisodesPanelProps) {
  const router = useRouter();
  return <EpisodesSection view={view} onRetry={() => router.refresh()} />;
}
