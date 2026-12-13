import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => import('@testing/mockNavigation'));
import { SECTION_IDS } from '@/shared/constants/sections';
import { holdNavigation } from '@testing/navigationGate';
import { renderHome, resetHome, startTour } from '@testing/renderHome';

const HINT = 'Click to select';
const SUGGESTED = /Suggested pick to start the comparison/;

const column = (slot: 1 | 2) => within(screen.getByRole('region', { name: `Character #${slot}` }));
const card = (slot: 1 | 2, name: string) => column(slot).getByRole('button', { name });
const anchor = (key: keyof typeof SECTION_IDS) => document.getElementById(SECTION_IDS[key]);
const hintCount = (slot: 1 | 2) => column(slot).queryAllByText(HINT).length;

let narrow = false;
let reducedMotion = false;
const scrollIntoView = vi.fn();

/** The user clicks a card while its navigation is still on its way, then it lands. */
async function pick(home: Awaited<ReturnType<typeof renderHome>>, slot: 1 | 2, name: string) {
  const navigation = holdNavigation();
  await act(() => userEvent.click(card(slot, name)));
  return {
    /** What happened on the click itself, before the server answered. */
    scrolledOnClick: scrollIntoView.mock.calls.length,
    land: async () => {
      await navigation.land();
      await home.serverRender();
    },
  };
}

beforeEach(() => {
  resetHome();
  startTour();
  narrow = false;
  reducedMotion = false;
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: query.includes('reduce') ? reducedMotion : query.includes('max-width') && narrow,
      media: query,
    })),
  );
  Element.prototype.scrollIntoView = scrollIntoView;
});

afterEach(() => {
  vi.unstubAllGlobals();
  scrollIntoView.mockReset();
});

describe('First-visit tour (beyond the brief)', () => {
  it('suggests Rick Sanchez in Character #1 on a first visit, and only there', async () => {
    await renderHome('', { gate: true });

    expect(await column(1).findByText(HINT)).toBeInTheDocument();
    expect(hintCount(1)).toBe(1);
    expect(hintCount(2)).toBe(0);
    expect(card(1, 'Rick Sanchez')).toHaveAccessibleDescription(SUGGESTED);
    // The button keeps its name: the hint is a description, not part of it.
    expect(card(1, 'Rick Sanchez')).toHaveAccessibleName('Rick Sanchez');
    expect(card(1, 'Morty Smith')).not.toHaveAccessibleDescription(SUGGESTED);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('moves the hint to the first card Character #2 can take, then scrolls to the episodes and ends', async () => {
    const home = await renderHome('', { gate: true });
    await column(1).findByText(HINT);

    const first = await pick(home, 1, 'Rick Sanchez');
    // Wide layout: both columns are side by side, so picking #1 does not scroll.
    expect(first.scrolledOnClick).toBe(0);
    expect(hintCount(1)).toBe(0);
    // Rick is Character #1 now, so the first card #2 can take is Morty.
    expect(card(2, 'Morty Smith')).toHaveAccessibleDescription(SUGGESTED);
    expect(hintCount(2)).toBe(1);
    await first.land();
    expect(card(2, 'Morty Smith')).toHaveAccessibleDescription(SUGGESTED);

    const second = await pick(home, 2, 'Morty Smith');
    // Scrolled on the click itself, without waiting for the server.
    expect(second.scrolledOnClick).toBe(1);
    expect(scrollIntoView.mock.contexts[0]).toBe(anchor('episodes'));
    expect(scrollIntoView).toHaveBeenLastCalledWith({ behavior: 'smooth', block: 'start' });
    // Focus stays on the card the user just picked.
    expect(card(2, 'Morty Smith')).toHaveFocus();
    await second.land();

    expect(hintCount(1)).toBe(0);
    expect(hintCount(2)).toBe(0);
    expect(localStorage.getItem('rm-onboarding-v1')).toContain('"completed":true');

    // Going back to an empty slot does not bring the tour back.
    const cleared = await pick(home, 2, 'Morty Smith');
    await cleared.land();
    expect(hintCount(2)).toBe(0);
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it('keeps the tour if picking Character #2 never lands (the navigation fails)', async () => {
    const home = await renderHome('', { gate: true });
    await column(1).findByText(HINT);
    await (await pick(home, 1, 'Rick Sanchez')).land();

    const navigation = holdNavigation();
    await act(() => userEvent.click(card(2, 'Morty Smith')));
    // Pending: the page already moved, but the tour is not over until the URL commits.
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('rm-onboarding-v1') ?? '').not.toContain('"completed":true');

    await navigation.drop();

    // The selection falls back, and so does the hint: the user can still finish the tour.
    expect(card(2, 'Morty Smith')).toHaveAttribute('aria-pressed', 'false');
    expect(card(2, 'Morty Smith')).toHaveAccessibleDescription(SUGGESTED);
    expect(hintCount(2)).toBe(1);
    expect(localStorage.getItem('rm-onboarding-v1') ?? '').not.toContain('"completed":true');
  });

  it('moves the hint back without scrolling when Character #1 is deselected', async () => {
    narrow = true;
    const home = await renderHome('', { gate: true });
    await column(1).findByText(HINT);

    await (await pick(home, 1, 'Rick Sanchez')).land();
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    await (await pick(home, 1, 'Rick Sanchez')).land();

    expect(card(1, 'Rick Sanchez')).toHaveAccessibleDescription(SUGGESTED);
    expect(hintCount(2)).toBe(0);
    // Only the pick scrolled (to Character #2); going back a step never does.
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it('on a stacked layout, brings Character #2 into view after picking Character #1', async () => {
    narrow = true;
    const home = await renderHome('', { gate: true });
    await column(1).findByText(HINT);

    const first = await pick(home, 1, 'Rick Sanchez');

    expect(first.scrolledOnClick).toBe(1);
    expect(scrollIntoView.mock.contexts[0]).toBe(anchor('second'));
    expect(card(1, 'Rick Sanchez')).toHaveFocus();
    await first.land();

    await pick(home, 2, 'Morty Smith');
    expect(scrollIntoView).toHaveBeenCalledTimes(2);
    expect(scrollIntoView.mock.contexts[1]).toBe(anchor('episodes'));
  });

  it('scrolls without animation when the user prefers reduced motion', async () => {
    reducedMotion = true;
    const home = await renderHome('c1=1', { gate: true });
    await column(2).findByText(HINT);

    await pick(home, 2, 'Morty Smith');

    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto', block: 'start' });
  });

  it('arriving with a full pair (a shared link) never shows the hint or scrolls, and ends the tour', async () => {
    await renderHome('c1=1&c2=2', { gate: true });

    expect(await screen.findByRole('region', { name: /Shared Episodes/ })).toBeInTheDocument();
    expect(hintCount(1)).toBe(0);
    expect(hintCount(2)).toBe(0);
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(localStorage.getItem('rm-onboarding-v1')).toContain('"completed":true');
  });

  it('shows no hint once the tour was completed on an earlier visit', async () => {
    resetHome();
    await renderHome();

    expect(screen.getAllByRole('button', { name: 'Rick Sanchez' })).toHaveLength(2);
    expect(screen.queryByText(HINT)).not.toBeInTheDocument();
  });
});
