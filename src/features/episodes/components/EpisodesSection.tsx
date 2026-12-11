import { CopyLinkButton, EmptyState, ErrorState } from '@/shared/components';
import type { Accent, Character, Slot, SlotKey } from '@/shared/types';
import { matchupStats } from '../domain/matchupStats';
import type { EpisodesView } from '../loaders/loadEpisodesView';
import { ColumnPreview } from './ColumnPreview';
import { EpisodeColumn } from './EpisodeColumn';
import { EpisodesFrame } from './EpisodesFrame';
import { Matchup } from './Matchup';
import styles from './EpisodesSection.module.css';

interface EpisodesSectionProps {
  view: EpisodesView;
  onRetry: () => void;
  /** Way out of a selection the API does not know: clears those slots. */
  onClear: (slots: Slot[]) => void;
}

type ColumnKey = 'onlyA' | 'shared' | 'onlyB';

/** The three lists, in display order. The waiting preview and the loaded view share it. */
const COLUMNS: ReadonlyArray<{ key: ColumnKey; title: string; accent: Accent }> = [
  { key: 'onlyA', title: 'Character #1 - Only Episodes', accent: 'first' },
  { key: 'shared', title: 'Character #1 & Character #2 - Shared Episodes', accent: 'shared' },
  { key: 'onlyB', title: 'Character #2 - Only Episodes', accent: 'second' },
];

const SLOT_LABEL: Record<SlotKey, string> = { c1: 'Character #1', c2: 'Character #2' };

function missingMessage(missing: SlotKey[]): string {
  return `Select a character in ${missing.map((slot) => SLOT_LABEL[slot]).join(' and ')}`;
}

function waitingNote(slot: SlotKey, missing: SlotKey[]): string {
  return missing.includes(slot) ? `Waiting for ${SLOT_LABEL[slot]}` : `${SLOT_LABEL[slot]} ready`;
}

function previewNote(key: ColumnKey, missing: SlotKey[]): string {
  if (key === 'onlyA') return waitingNote('c1', missing);
  if (key === 'onlyB') return waitingNote('c2', missing);
  return missing.length === 2 ? 'Waiting for both' : waitingNote(missing[0], missing);
}

function columnCopy(key: ColumnKey, first: Character, second: Character) {
  if (key === 'onlyA') {
    return { subtitle: first.name, emptyMessage: `No episodes with only ${first.name}.` };
  }
  if (key === 'onlyB') {
    return { subtitle: second.name, emptyMessage: `No episodes with only ${second.name}.` };
  }
  return { subtitle: 'Both', emptyMessage: 'No episodes shared by both characters.' };
}

/** Presentational: renders the server-decided episodes state machine. */
export function EpisodesSection({ view, onRetry, onClear }: EpisodesSectionProps) {
  if (view.status === 'missing') {
    return (
      <EpisodesFrame meta="Comparison · Waiting for selection">
        <div className={styles.waiting}>
          <EmptyState
            label={`${2 - view.missing.length} of 2 selected`}
            message={missingMessage(view.missing)}
            hint="The episode lists appear once Character #1 and Character #2 are both selected."
          />
          {/* Visual preview only: the status above already says what is missing. */}
          <div className={styles.columns} aria-hidden="true">
            {COLUMNS.map(({ key, accent }) => (
              <ColumnPreview key={key} accent={accent} note={previewNote(key, view.missing)} />
            ))}
          </div>
        </div>
      </EpisodesFrame>
    );
  }

  if (view.status === 'error') {
    return (
      <EpisodesFrame meta="Comparison · Error">
        {view.retryable ? (
          <ErrorState message={view.message} onRetry={onRetry} />
        ) : (
          <ErrorState
            message={view.message}
            actionLabel="Clear selection"
            onRetry={() => onClear(view.notFound)}
          />
        )}
      </EpisodesFrame>
    );
  }

  const [first, second] = view.characters;

  return (
    <EpisodesFrame
      meta={`Comparison · ${first.name} vs ${second.name}`}
      action={<CopyLinkButton />}
    >
      {/* Same slot as the waiting status: who is being compared, right above the lists. */}
      <div className={styles.ready}>
        <Matchup first={first} second={second} stats={matchupStats(view)} />
        <div className={styles.columns}>
          {COLUMNS.map(({ key, title, accent }) => (
            <EpisodeColumn
              key={key}
              title={title}
              accent={accent}
              episodes={view[key]}
              {...columnCopy(key, first, second)}
            />
          ))}
        </div>
      </div>
    </EpisodesFrame>
  );
}
