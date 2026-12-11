'use client';

import { Check, Link2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import styles from './CopyLinkButton.module.css';

type CopyState = 'idle' | 'copied' | 'failed';

const LABEL: Record<CopyState, string> = {
  idle: 'Copy link',
  copied: 'Link copied',
  failed: 'Copy failed',
};

/** What assistive tech hears after a click (the idle state announces nothing). */
const ANNOUNCEMENT: Record<CopyState, string> = {
  idle: '',
  copied: 'Link copied to the clipboard',
  failed: 'Could not copy the link. Copy it from the address bar.',
};

const ICON = { idle: Link2, copied: Check, failed: X } as const;

interface CopyLinkButtonProps {
  /** How long the feedback stays before the button goes back to "Copy link". */
  resetAfterMs?: number;
}

/**
 * Copies the current URL, which holds the whole selection (`?c1&c2&p1&p2`), so a comparison
 * can be shared as is. Fixed width: the feedback swaps the label without moving anything.
 */
export function CopyLinkButton({ resetAfterMs = 2000 }: CopyLinkButtonProps) {
  const [state, setState] = useState<CopyState>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    let next: CopyState = 'copied';
    try {
      // `navigator.clipboard` is missing outside secure contexts: treated as a failure too.
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      next = 'failed';
    }
    setState(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState('idle'), resetAfterMs);
  };

  const Icon = ICON[state];

  return (
    <>
      <button type="button" className={styles.root} data-state={state} onClick={copy}>
        <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
        {LABEL[state]}
      </button>
      <span className="visually-hidden" role="status" aria-live="polite">
        {ANNOUNCEMENT[state]}
      </span>
    </>
  );
}
