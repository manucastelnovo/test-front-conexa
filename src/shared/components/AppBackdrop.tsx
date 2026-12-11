import styles from './AppBackdrop.module.css';

/**
 * Decorative shapes peeking out from behind the app frame (Pastel Ops: large pastel blobs and a
 * black wavy line). Purely visual: hidden from assistive tech and on small screens.
 */
export function AppBackdrop() {
  return (
    <div className={styles.root} aria-hidden="true">
      <svg className={styles.clover} viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="27" r="25" />
        <circle cx="73" cy="50" r="25" />
        <circle cx="50" cy="73" r="25" />
        <circle cx="27" cy="50" r="25" />
      </svg>
      <span className={styles.lilac} />
      <span className={styles.coral} />
      <span className={styles.lime} />
      <svg className={styles.squiggle} viewBox="0 0 120 40" fill="none" aria-hidden="true">
        <path d="M2 20c10 0 10-14 20-14s10 28 20 28 10-28 20-28 10 28 20 28 10-28 20-28 8 10 16 10" />
      </svg>
    </div>
  );
}
