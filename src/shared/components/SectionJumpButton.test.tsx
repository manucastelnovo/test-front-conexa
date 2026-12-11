import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { JUMP_SECTIONS, SECTION_IDS } from '@/shared/constants/sections';
import { SectionJumpButton } from './SectionJumpButton';

type Entry = Pick<IntersectionObserverEntry, 'target' | 'isIntersecting'>;
type Callback = (entries: Entry[]) => void;

/** jsdom has no IntersectionObserver: this double lets each test say which section is on screen. */
let notify: Callback = () => {};
const observe = vi.fn();
const disconnect = vi.fn();

class FakeIntersectionObserver {
  constructor(callback: Callback) {
    notify = callback;
  }
  observe = observe;
  disconnect = disconnect;
  unobserve = vi.fn();
  takeRecords = () => [];
}

type SectionKey = keyof typeof SECTION_IDS;
const section = (key: SectionKey) => document.getElementById(SECTION_IDS[key]) as HTMLElement;

/** Scrolls so that `key` crosses the middle of the viewport, and no other section does. */
function lookAt(key: SectionKey) {
  act(() =>
    notify(
      (Object.keys(SECTION_IDS) as SectionKey[]).map((other) => ({
        target: section(other),
        isIntersecting: other === key,
      })),
    ),
  );
}

/** Scrolls into the gap between two sections: nothing crosses the middle of the viewport. */
function lookAtGap() {
  act(() => notify((Object.keys(SECTION_IDS) as SectionKey[]).map((key) => ({ target: section(key), isIntersecting: false }))));
}

let reducedMotion = false;
const scrollIntoView = vi.fn();

function renderPage() {
  return render(
    <>
      <div id={SECTION_IDS.first}>
        <h2 tabIndex={-1}>Character #1</h2>
      </div>
      <div id={SECTION_IDS.second}>
        <h2 tabIndex={-1}>Character #2</h2>
      </div>
      <div id={SECTION_IDS.episodes}>
        <h2 tabIndex={-1}>Episodes</h2>
      </div>
      <SectionJumpButton sections={JUMP_SECTIONS} />
    </>,
  );
}

const jumpButton = () => screen.getByRole('button', { name: /^Go to/ });

beforeEach(() => {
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
  observe.mockReset();
  disconnect.mockReset();
});

describe('SectionJumpButton', () => {
  it('watches the three sections', () => {
    renderPage();

    expect(observe).toHaveBeenCalledTimes(3);
    for (const key of ['first', 'second', 'episodes'] as const) expect(observe).toHaveBeenCalledWith(section(key));
  });

  it('points to Character #2 before the user has reached any section', () => {
    renderPage();

    expect(jumpButton()).toHaveAccessibleName('Go to Character #2');
    expect(jumpButton()).toHaveTextContent('Character #2');
    expect(jumpButton()).toHaveAttribute('data-direction', 'down');
  });

  it.each([
    { current: 'first', name: 'Go to Character #2', label: 'Character #2', direction: 'down', accent: 'second', heading: 'Character #2', target: 'second' },
    { current: 'second', name: 'Go to Episodes', label: 'Episodes', direction: 'down', accent: 'shared', heading: 'Episodes', target: 'episodes' },
    { current: 'episodes', name: 'Go to Character #1', label: 'Character #1', direction: 'up', accent: 'first', heading: 'Character #1', target: 'first' },
  ] as const)(
    'while viewing $current, takes the user to $target',
    async ({ current, name, label, direction, accent, heading, target }) => {
      renderPage();
      lookAt(current);

      const button = screen.getByRole('button', { name });
      expect(button).toHaveTextContent(label);
      expect(button).toHaveAttribute('data-direction', direction);
      // The disc takes the destination's role color.
      expect(button).toHaveAttribute('data-accent', accent);

      await userEvent.click(button);

      expect(scrollIntoView).toHaveBeenCalledTimes(1);
      expect(scrollIntoView.mock.contexts[0]).toBe(section(target));
      expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
      expect(screen.getByRole('heading', { name: heading })).toHaveFocus();
    },
  );

  it('keeps its target while the user scrolls through the gap between sections', () => {
    renderPage();
    lookAt('second');

    lookAtGap();

    expect(jumpButton()).toHaveAccessibleName('Go to Episodes');
  });

  it('jumps without animation when the user prefers reduced motion', async () => {
    reducedMotion = true;
    renderPage();

    await userEvent.click(jumpButton());

    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto', block: 'start' });
  });

  it('stops observing when it unmounts', () => {
    const { unmount } = renderPage();

    unmount();

    expect(disconnect).toHaveBeenCalledTimes(1);
  });

  it('does nothing when the sections are not on the page', async () => {
    render(<SectionJumpButton sections={JUMP_SECTIONS} />);

    await userEvent.click(jumpButton());

    expect(observe).not.toHaveBeenCalled();
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('is in the server HTML but hidden and out of the tab order until hydration', () => {
    const html = renderToString(<SectionJumpButton sections={JUMP_SECTIONS} />);

    expect(html).toContain('data-visible="false"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('tabindex="-1"');
  });

  it('renders nothing without sections', () => {
    render(<SectionJumpButton sections={[]} />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
