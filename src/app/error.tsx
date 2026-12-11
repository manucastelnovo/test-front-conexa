'use client';

import { useEffect } from 'react';
import styles from './error.module.css';

interface ErrorPageProps {
  /** Whatever was thrown: Server Component errors arrive as an `Error` with a `digest`, client throws as-is. */
  error: unknown;
  retry: () => void;
}

/** Server-side log id, so a user report can be matched to the logs. */
function digestOf(error: unknown): string | undefined {
  if (!(error instanceof Error) || !('digest' in error)) return undefined;
  return typeof error.digest === 'string' ? error.digest : undefined;
}

/** Last-resort boundary: expected API failures are handled per section by the loaders. */
export default function ErrorPage({ error, retry }: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = digestOf(error);

  return (
    <div className={styles.root} role="alert">
      <p className={styles.label}>Unexpected error</p>
      <h1 className={styles.title}>Something went wrong.</h1>
      <p className={styles.text}>The page could not be rendered. You can try again.</p>
      {digest ? <p className={styles.label}>{`Reference · ${digest}`}</p> : null}
      <button type="button" className={styles.button} onClick={() => retry()}>
        Try again
      </button>
    </div>
  );
}
