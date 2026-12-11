import type { Episode } from '@/shared/types';
import { EpisodeItem } from './EpisodeItem';
import styles from './EpisodeList.module.css';

interface EpisodeListProps {
  episodes: Episode[];
  emptyMessage: string;
}

export function EpisodeList({ episodes, emptyMessage }: EpisodeListProps) {
  if (episodes.length === 0) {
    return <p className={styles.empty}>{emptyMessage}</p>;
  }

  return (
    // Scrollable list: focusable so keyboard users can scroll it (axe scrollable-region-focusable).
    <ul className={styles.list} tabIndex={0}>
      {episodes.map((episode) => (
        <EpisodeItem key={episode.id} episode={episode} />
      ))}
    </ul>
  );
}
