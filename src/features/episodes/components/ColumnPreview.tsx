import type { Accent } from '@/shared/types';
import styles from './EpisodesSection.module.css';

interface ColumnPreviewProps {
  title: string;
  accent: Accent;
  note: string;
}

/** Empty shell of a column, shown while waiting so the layout is already in place. */
export function ColumnPreview({ title, accent, note }: ColumnPreviewProps) {
  return (
    <div className={styles.column} data-accent={accent} data-preview="true">
      <div className={styles.columnHeader}>
        <p className={styles.count}>Pending</p>
        <p className={styles.columnTitle}>{title}</p>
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
