import { repository } from '@/services';
import { loadMatchupMetadata, loadMatchupPreview } from '../loaders/loadMatchupPreview';

/**
 * Server entry points for link previews, bound to the production repository (like
 * `EpisodesColumn`), so `app/` only passes the selection.
 */
export function getMatchupMetadata(c1: number | null, c2: number | null) {
  return loadMatchupMetadata(repository, c1, c2);
}

export function getMatchupPreview(c1: number | null, c2: number | null) {
  return loadMatchupPreview(repository, c1, c2);
}
