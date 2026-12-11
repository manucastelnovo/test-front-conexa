import { repository } from '@/services/repository';
import { loadEpisodesView } from '../loaders/loadEpisodesView';
import { EpisodesPanel } from './EpisodesPanel';

interface EpisodesColumnProps {
  c1: number | null;
  c2: number | null;
}

/** Server container: gating and the three lists are decided here, before any HTML is sent. */
export async function EpisodesColumn({ c1, c2 }: EpisodesColumnProps) {
  const view = await loadEpisodesView(repository, c1, c2);
  return <EpisodesPanel view={view} />;
}
