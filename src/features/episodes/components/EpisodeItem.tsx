import type { Episode } from '@/shared/types';
import styles from './EpisodeItem.module.css';

interface EpisodeItemProps {
  episode: Episode;
}

/** One row: `S01E01 - Pilot - December 2, 2013`. */
export function EpisodeItem({ episode }: EpisodeItemProps) {
  return (
    <li className={styles.root}>
      <span className={styles.code}>{episode.code}</span>
      {' - '}
      <span className={styles.name}>{episode.name}</span>
      {' - '}
      <span className={styles.date}>{episode.airDate}</span>
    </li>
  );
}
