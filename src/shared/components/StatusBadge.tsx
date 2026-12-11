import type { CharacterStatus } from '@/shared/types';
import styles from './StatusBadge.module.css';

interface StatusBadgeProps {
  status: CharacterStatus;
}

/** Status shown as text plus a colored dot: the color is never the only signal. */
export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span className={styles.root} data-status={status}>
      <span className={styles.dot} aria-hidden="true" />
      {status === 'unknown' ? 'Unknown' : status}
    </span>
  );
}
