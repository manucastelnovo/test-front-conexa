import styles from './FlightDivider.module.css';

/** Decorative divider that fades out to the right, with a small ship flying along it. */
export function FlightDivider() {
  return <span className={styles.root} aria-hidden="true" />;
}
