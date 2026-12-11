import Image from 'next/image';
import { StatusBadge } from '@/shared/components';
import type { Character, Slot } from '@/shared/types';
import type { MatchupStats } from '../domain/matchupStats';
import styles from './Matchup.module.css';

interface ContenderProps {
  character: Character;
  slot: Slot;
}

function Contender({ character, slot }: ContenderProps) {
  return (
    <div className={styles.contender} data-slot={slot}>
      {/* Decorative: the name is right next to it. */}
      <Image className={styles.avatar} src={character.image} alt="" width={56} height={56} />
      <div className={styles.text}>
        <p className={styles.label}>
          <span className={styles.index}>{`0${slot} · `}</span>
          {`Character #${slot}`}
        </p>
        <p className={styles.name} title={character.name}>
          {character.name}
        </p>
        <p className={styles.meta}>
          <StatusBadge status={character.status} />
          {` - ${character.species}`}
        </p>
      </div>
    </div>
  );
}

function seasonsLabel(seasons: number[]): string {
  return seasons.length === 0 ? 'None' : seasons.join(', ');
}

interface MatchupProps {
  first: Character;
  second: Character;
  stats: MatchupStats;
}

/**
 * The two compared characters, #1 versus #2 (role colors `--po-first` / `--po-second`), on top of
 * the episode lists, with a one-line summary of what they share (`--po-shared`) under them.
 */
export function Matchup({ first, second, stats }: MatchupProps) {
  const { firstShared } = stats;

  return (
    // biome-ignore lint/a11y/useSemanticElements: <fieldset> is for form controls; this only groups two summaries.
    <div className={styles.root} role="group" aria-label="Compared characters">
      <div className={styles.duel}>
        <Contender character={first} slot={1} />
        <span className={styles.versus}>
          <span aria-hidden="true">vs</span>
          <span className="visually-hidden">versus</span>
        </span>
        <Contender character={second} slot={2} />
      </div>
      <dl className={styles.stats}>
        <div className={styles.stat}>
          <dt>Shared</dt>
          <dd>{`${stats.sharedPercent}% · ${stats.sharedCount} of ${stats.totalCount}`}</dd>
        </div>
        <div className={styles.stat} data-stat="seasons">
          <dt>Seasons together</dt>
          <dd>{seasonsLabel(stats.seasons)}</dd>
        </div>
        <div className={styles.stat}>
          <dt>First together</dt>
          <dd title={firstShared?.name}>{firstShared ? firstShared.code : 'Never'}</dd>
        </div>
      </dl>
    </div>
  );
}
