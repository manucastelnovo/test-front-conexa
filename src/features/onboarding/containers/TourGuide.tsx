'use client';

import { useEffect, useRef } from 'react';
import { useSelectedCharacters } from '@/features/selection';
import { SECTION_IDS } from '@/shared/constants/sections';
import { isForward, tourStep, type TourStep } from '../domain/tourStep';
import { useOnboardingStore, useTourActive } from '../store/useOnboardingStore';

/** Stacked layout: the same breakpoint under which the section jump button shows. */
const NARROW_VIEWPORT = '(max-width: 1023px)';

/** Brings a section to the top without moving focus (the user just clicked a card). */
function scrollToSection(id: string): void {
  const target = document.getElementById(id);
  if (!target) return;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
}

/**
 * First-visit tour, client container with no UI of its own (the hint lives on the cards). It
 * follows the optimistic selection, so it reacts on the click: after Character #1 it brings
 * Character #2 into view on stacked layouts, and after both it scrolls to the episodes; the tour
 * ends for good once the URL commits the pair. Deselecting only moves the hint back. Arriving with a full pair (a shared
 * link) ends the tour silently.
 */
export function TourGuide() {
  const active = useTourActive();
  const complete = useOnboardingStore((state) => state.complete);
  const { selection, isChangingPair } = useSelectedCharacters();
  const step = tourStep(selection);
  // The step seen last while the tour was active: null until the first observation.
  const seen = useRef<TourStep | null>(null);

  // Scrolls react to the click (the optimistic selection), so the page moves right away.
  useEffect(() => {
    if (!active) return;
    const previous = seen.current;
    seen.current = step;
    if (previous === null || !isForward(previous, step)) return;

    if (step === 'done') {
      scrollToSection(SECTION_IDS.episodes);
    } else if (window.matchMedia(NARROW_VIEWPORT).matches) {
      scrollToSection(SECTION_IDS.second);
    }
  }, [active, step]);

  // Ending the tour waits for the URL to commit the full pair: if that navigation fails or is
  // dropped, the selection falls back and the hint comes back instead of being lost for good.
  // A shared link that already has both characters lands here directly, with no scroll.
  useEffect(() => {
    if (active && step === 'done' && !isChangingPair) complete();
  }, [active, step, isChangingPair, complete]);

  return null;
}
