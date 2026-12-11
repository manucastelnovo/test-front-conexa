import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { JumpToEpisodesButton } from './JumpToEpisodesButton';

type Callback = (entries: Array<Pick<IntersectionObserverEntry, 'isIntersecting' | 'boundingClientRect'>>) => void;

/** jsdom has no IntersectionObserver: this double lets each test say where the episodes are. */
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

/** Moves the episodes area relative to the viewport, as scrolling would. */
function episodesAre(position: 'below' | 'onScreen' | 'above') {
  act(() =>
    notify([
      {
        isIntersecting: position === 'onScreen',
        boundingClientRect: { top: position === 'below' ? 900 : position === 'above' ? -900 : 100 } as DOMRect,
      },
    ]),
  );
}

let reducedMotion = false;
const scrollIntoView = vi.fn();

function renderWithEpisodes() {
  render(
    <>
      <div id="episodes">
        <section>
          <h2 tabIndex={-1}>Episodes</h2>
        </section>
      </div>
      <JumpToEpisodesButton />
    </>,
  );
}

const jumpButton = () => screen.queryByRole('button', { name: 'Go to episodes' });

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

describe('JumpToEpisodesButton', () => {
  it('stays hidden until it knows where the episodes are', () => {
    renderWithEpisodes();

    expect(jumpButton()).not.toBeInTheDocument();
    expect(observe).toHaveBeenCalledWith(document.getElementById('episodes'));
  });

  it('shows while the episodes are below the viewport', () => {
    renderWithEpisodes();

    episodesAre('below');

    expect(jumpButton()).toBeInTheDocument();
  });

  it.each(['onScreen', 'above'] as const)('hides once the episodes are %s', (position) => {
    renderWithEpisodes();
    episodesAre('below');

    episodesAre(position);

    expect(jumpButton()).not.toBeInTheDocument();
  });

  it('scrolls smoothly to the episodes and moves focus to their title', async () => {
    renderWithEpisodes();
    episodesAre('below');

    await userEvent.click(jumpButton() as HTMLElement);

    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    expect(screen.getByRole('heading', { name: 'Episodes' })).toHaveFocus();
  });

  it('jumps without animation when the user prefers reduced motion', async () => {
    reducedMotion = true;
    renderWithEpisodes();
    episodesAre('below');

    await userEvent.click(jumpButton() as HTMLElement);

    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto', block: 'start' });
  });

  it('stops observing when it unmounts', () => {
    render(
      <>
        <div id="episodes" />
        <JumpToEpisodesButton />
      </>,
    ).unmount();

    expect(disconnect).toHaveBeenCalledTimes(1);
  });

  it('does nothing when there is no episodes area on the page', () => {
    render(<JumpToEpisodesButton />);

    expect(observe).not.toHaveBeenCalled();
    expect(jumpButton()).not.toBeInTheDocument();
  });
});
