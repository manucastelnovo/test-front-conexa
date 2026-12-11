import { useId } from 'react';
import type { Accent, Episode } from '@/shared/types';
import { EpisodeList } from './EpisodeList';
import styles from './EpisodesSection.module.css';

interface EpisodeColumnProps {
  title: string;
  subtitle: string;
  accent: Accent;
  episodes: Episode[];
  emptyMessage: string;
}

function countLabel(count: number): string {
  return `${String(count).padStart(2, '0')} ${count === 1 ? 'episode' : 'episodes'}`;
}

/** One of the three episode lists, as its own labelled region. */
export function EpisodeColumn({ title, subtitle, accent, episodes, emptyMessage }: EpisodeColumnProps) {
  const titleId = useId();

  return (
    <section className={styles.column} aria-labelledby={titleId} data-accent={accent}>
      <header className={styles.columnHeader}>
        <p className={styles.count}>{`${countLabel(episodes.length)} · ${subtitle}`}</p>
        <h3 id={titleId} className={styles.columnTitle}>
          {title}
        </h3>
      </header>
      <EpisodeList episodes={episodes} emptyMessage={emptyMessage} />
    </section>
  );
}
