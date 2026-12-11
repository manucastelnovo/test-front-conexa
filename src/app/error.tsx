'use client';

import { useEffect } from 'react';
import styles from './error.module.css';

/** Last-resort boundary: expected API failures are handled per section by the loaders. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className={styles.root} role="alert">
      <p className={styles.label}>Unexpected error</p>
      <h1 className={styles.title}>Something went wrong.</h1>
      <p className={styles.text}>The page could not be rendered. You can try again.</p>
      <button type="button" className={styles.button} onClick={() => retry()}>
        Try again
      </button>
    </div>
  );
}
