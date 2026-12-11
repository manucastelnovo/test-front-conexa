import { useId } from 'react';
import { EmptyState, ErrorState } from '@/shared/components';
import type { Episode } from '@/shared/types';
import type { EpisodesView, MissingSlot } from '../loaders/loadEpisodesView';
import { EpisodeList } from './EpisodeList';
import { EpisodesFrame } from './EpisodesFrame';
import styles from './EpisodesSection.module.css';

interface EpisodesSectionProps {
  view: EpisodesView;
  onRetry: () => void;
}

const SLOT_LABEL: Record<MissingSlot, string> = { c1: 'Character #1', c2: 'Character #2' };

function missingMessage(missing: MissingSlot[]): string {
  return `Select a character in ${missing.map((slot) => SLOT_LABEL[slot]).join(' and ')}`;
}

function countLabel(count: number): string {
  return `${String(count).padStart(2, '0')} ${count === 1 ? 'episode' : 'episodes'}`;
}

type ColumnAccent = 'lime' | 'lilac' | 'coral';

interface EpisodeColumnProps {
  title: string;
  subtitle: string;
  accent: ColumnAccent;
  episodes: Episode[];
  emptyMessage: string;
}

function EpisodeColumn({ title, subtitle, accent, episodes, emptyMessage }: EpisodeColumnProps) {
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

/** Presentational: renders the server-decided episodes state machine. */
export function EpisodesSection({ view, onRetry }: EpisodesSectionProps) {
  if (view.status === 'missing') {
    return (
      <EpisodesFrame meta="Comparison · Waiting for selection">
        <EmptyState
          label={`${2 - view.missing.length} of 2 selected`}
          message={missingMessage(view.missing)}
          hint="The episode lists appear once Character #1 and Character #2 are both selected."
        />
      </EpisodesFrame>
    );
  }

  if (view.status === 'error') {
    return (
      <EpisodesFrame meta="Comparison · Error">
        <ErrorState message={view.message} onRetry={onRetry} />
      </EpisodesFrame>
    );
  }

  const [first, second] = view.characters;

  return (
    <EpisodesFrame meta={`Comparison · ${first.name} vs ${second.name}`}>
      <div className={styles.columns}>
        <EpisodeColumn
          title="Character #1 - Only Episodes"
          subtitle={first.name}
          accent="lime"
          episodes={view.onlyA}
          emptyMessage={`No episodes with only ${first.name}.`}
        />
        <EpisodeColumn
          title="Character #1 & Character #2 - Shared Episodes"
          subtitle="Both"
          accent="lilac"
          episodes={view.shared}
          emptyMessage="No episodes shared by both characters."
        />
        <EpisodeColumn
          title="Character #2 - Only Episodes"
          subtitle={second.name}
          accent="coral"
          episodes={view.onlyB}
          emptyMessage={`No episodes with only ${second.name}.`}
        />
      </div>
    </EpisodesFrame>
  );
}
