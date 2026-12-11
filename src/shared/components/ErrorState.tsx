import { RotateCcw, X } from 'lucide-react';
import styles from './ErrorState.module.css';

interface ErrorStateProps {
  message: string;
  /** Called by the action button: a retry unless `actionLabel` names another way out. */
  onRetry: () => void;
  /** Replaces the default "Retry" action, e.g. when retrying cannot help ("Clear selection"). */
  actionLabel?: string;
  /**
   * `block` (default) is a full panel. `inline` is a one-line pill for tight, fixed slots
   * (the favorites deck): same message and action, sized like the content it replaces.
   */
  variant?: 'block' | 'inline';
}

export function ErrorState({ message, onRetry, actionLabel, variant = 'block' }: ErrorStateProps) {
  const Icon = actionLabel ? X : RotateCcw;
  const inline = variant === 'inline';

  return (
    <div className={styles.root} data-variant={variant} role="alert">
      <p className={inline ? 'visually-hidden' : styles.label}>Error · Request failed</p>
      <p className={styles.message} title={inline ? message : undefined}>
        {message}
      </p>
      <button type="button" className={styles.retry} onClick={onRetry}>
        {/* Inline drops the icon: every pixel of the pill goes to the message. */}
        {inline ? null : <Icon size={16} strokeWidth={1.5} aria-hidden="true" />}
        {actionLabel ?? 'Retry'}
      </button>
    </div>
  );
}
