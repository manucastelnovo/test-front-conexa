import type { Accent } from '@/shared/types';
import styles from './EpisodesSection.module.css';

interface ColumnPreviewProps {
  accent: Accent;
  note: string;
}

/**
 * Empty shell of a column, shown while waiting so the layout is already in place. Decorative
 * only: no title, the waiting status above already says what is missing.
 */
export function ColumnPreview({ accent, note }: ColumnPreviewProps) {
  return (
    <div className={styles.column} data-accent={accent} data-preview="true">
      <div className={styles.columnHeader}>
        <p className={styles.count}>Pending</p>
      </div>
      <div className={styles.preview}>
        <span className={styles.previewLine} />
        <span className={styles.previewLine} />
        <span className={styles.previewLine} />
        <span className={styles.previewLine} />
        <p className={styles.previewNote}>{note}</p>
      </div>
    </div>
  );
}
