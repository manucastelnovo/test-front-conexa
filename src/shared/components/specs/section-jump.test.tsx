import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => import('@/test-utils/mockNavigation'));
import { SECTION_IDS } from '@/shared/constants/sections';
import { renderHome, resetHome } from '@/test-utils/renderHome';

type Entry = Pick<IntersectionObserverEntry, 'target' | 'isIntersecting'>;
type Callback = (entries: Entry[]) => void;
type SectionKey = keyof typeof SECTION_IDS;

/** jsdom has no IntersectionObserver: this double lets each test say which section is on screen. */
let notify: Callback = () => {};

class FakeIntersectionObserver {
  constructor(callback: Callback) {
    notify = callback;
  }
  observe = vi.fn();
  disconnect = vi.fn();
  unobserve = vi.fn();
  takeRecords = () => [];
}

const anchor = (key: SectionKey) => document.getElementById(SECTION_IDS[key]) as HTMLElement;

/** The user scrolls until `key` crosses the middle of the viewport (null: a gap between sections). */
function scrollTo(key: SectionKey | null) {
  act(() =>
    notify(
      (Object.keys(SECTION_IDS) as SectionKey[]).map((other) => ({
        target: anchor(other),
        isIntersecting: other === key,
      })),
    ),
  );
}

let reducedMotion = false;
const scrollIntoView = vi.fn();
const jumpButton = () => screen.getByRole('button', { name: /^Go to/ });

beforeEach(() => {
  resetHome();
  reducedMotion = false;
  vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({ matches: query.includes('reduce') && reducedMotion, media: query })),
  );
  Element.prototype.scrollIntoView = scrollIntoView;
});

afterEach(() => {
  vi.unstubAllGlobals();
  scrollIntoView.mockReset();
});

describe('Mobile section jump (beyond the brief)', () => {
  it('cycles Character #2 → Episodes → Character #1, scrolling there and focusing the section title', async () => {
    await renderHome('c1=1&c2=2', { jump: true });
    const stops = [
      { name: 'Go to Character #2', target: 'second', heading: 'Character #2' },
      { name: 'Go to Episodes', target: 'episodes', heading: 'Episodes' },
      { name: 'Go to Character #1', target: 'first', heading: 'Character #1' },
    ] as const;

    for (const [index, stop] of stops.entries()) {
      expect(jumpButton()).toHaveAccessibleName(stop.name);
      await userEvent.click(jumpButton());

      expect(scrollIntoView).toHaveBeenCalledTimes(index + 1);
      expect(scrollIntoView.mock.contexts[index]).toBe(anchor(stop.target));
      expect(scrollIntoView).toHaveBeenLastCalledWith({ behavior: 'smooth', block: 'start' });
      expect(screen.getByRole('heading', { level: 2, name: stop.heading })).toHaveFocus();

      scrollTo(stop.target);
      // Between two sections nothing crosses the middle: the button keeps its target.
      scrollTo(null);
    }
    expect(jumpButton()).toHaveAccessibleName('Go to Character #2');
  });

  it('jumps without animation when the user prefers reduced motion', async () => {
    reducedMotion = true;
    await renderHome('c1=1&c2=2', { jump: true });

    await userEvent.click(jumpButton());

    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto', block: 'start' });
    expect(screen.getByRole('heading', { level: 2, name: 'Character #2' })).toHaveFocus();
  });
});
