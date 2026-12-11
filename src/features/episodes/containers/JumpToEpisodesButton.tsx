'use client';

import { ArrowDown } from 'lucide-react';
import { useEffect, useState } from 'react';
import styles from './JumpToEpisodesButton.module.css';

/** Stable id of the element wrapping the episodes area (outside its keyed Suspense boundary). */
export const EPISODES_ANCHOR_ID = 'episodes';

interface JumpToEpisodesButtonProps {
  /** Id of the element to jump to. Its first `h2` (the "Episodes" title) receives focus. */
  targetId?: string;
}

/**
 * Floating shortcut for stacked (narrow) layouts, where the episodes sit below two long
 * character columns. Shown only while that area is still below the viewport; the media query
 * that limits it to narrow screens lives in CSS.
 */
export function JumpToEpisodesButton({ targetId = EPISODES_ANCHOR_ID }: JumpToEpisodesButtonProps) {
  // Hidden until the observer reports: the server HTML and the first client render match.
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const target = document.getElementById(targetId);
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry) return;
      // Below the viewport = not on screen and starting under its top edge. Once the user has
      // reached the episodes (on screen or scrolled past them), the shortcut gets out of the way.
      setVisible(!entry.isIntersecting && entry.boundingClientRect.top > 0);
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [targetId]);

  const jump = () => {
    const target = document.getElementById(targetId);
    if (!target) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    // Keyboard and screen reader users land on the section title, not back at the top.
    target.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  };

  return (
    <button
      type="button"
      className={styles.root}
      data-visible={visible}
      aria-label="Go to episodes"
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
      onClick={jump}
    >
      Episodes
      <span className={styles.icon} aria-hidden="true">
        <ArrowDown size={16} strokeWidth={1.5} />
      </span>
    </button>
  );
}
