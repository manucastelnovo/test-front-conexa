import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => import('@/test-utils/mockNavigation'));
import {
  loadMatchupMetadata,
  matchupImagePath,
} from '@/features/episodes/loaders/loadMatchupPreview';
import { createFakeRepository } from '@/test-utils/fakeRepository';
import { renderHome, resetHome } from '@/test-utils/renderHome';

const episodes = () => within(screen.getByRole('region', { name: 'Episodes' }));

beforeEach(() => resetHome());
afterEach(() => vi.unstubAllGlobals());

describe('Sharing a matchup (beyond the brief)', () => {
  it('offers Copy link only once both characters are loaded', async () => {
    const { unmount } = await renderHome('c1=1');
    expect(screen.queryByRole('button', { name: 'Copy link' })).not.toBeInTheDocument();
    unmount();

    await renderHome('c1=1&c2=2');
    expect(episodes().getByRole('button', { name: 'Copy link' })).toBeInTheDocument();
  });

  it('copies the current URL and announces it', async () => {
    const user = userEvent.setup();
    // userEvent installs its own clipboard double on setup: spy on it afterwards.
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    await renderHome('c1=1&c2=2');

    await user.click(episodes().getByRole('button', { name: 'Copy link' }));

    expect(writeText).toHaveBeenCalledWith(window.location.href);
    expect(episodes().getByRole('button', { name: 'Link copied' })).toBeInTheDocument();
    expect(episodes().getByRole('status')).toHaveTextContent('Link copied to the clipboard');
  });

  it.each([
    ['the clipboard rejects the copy', () => vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'))],
    ['there is no clipboard (insecure context)', () => vi.stubGlobal('navigator', { ...navigator, clipboard: undefined })],
  ])('says "Copy failed" when %s', async (_case, breakClipboard) => {
    const user = userEvent.setup();
    breakClipboard();
    await renderHome('c1=1&c2=2');

    await user.click(episodes().getByRole('button', { name: 'Copy link' }));

    expect(episodes().getByRole('button', { name: 'Copy failed' })).toBeInTheDocument();
    expect(episodes().getByRole('status')).toHaveTextContent('Copy it from the address bar');
  });

  it('names the pair in the link preview and points to its own image', async () => {
    const metadata = await loadMatchupMetadata(createFakeRepository(), 1, 47);

    expect(metadata.title).toBe('Rick Sanchez vs Birdperson · Multiverse Match');
    expect(metadata.description).toBe('0 shared episodes, 3 only with Rick Sanchez, 1 only with Birdperson.');
    expect(metadata.openGraph?.images).toEqual([
      expect.objectContaining({ url: '/og?c1=1&c2=47', width: 1200, height: 630 }),
    ]);
    expect(metadata.twitter).toMatchObject({ card: 'summary_large_image' });
    // Without a pair, the image is the generic branded card.
    expect(matchupImagePath(1, null)).toBe('/og');
  });

  it.each([
    ['#2 is missing', 1, null],
    ['both sides are the same character', 1, 1],
    ['a character does not exist', 1, 9999],
  ])('falls back to the generic preview card when %s', async (_case, c1, c2) => {
    // No metadata of its own: the layout's defaults, with the generic card, apply.
    await expect(loadMatchupMetadata(createFakeRepository(), c1, c2)).resolves.toEqual({});
  });

  it('falls back to the generic preview card when the API fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const repository = createFakeRepository({ getCharactersByIds: () => Promise.reject(new Error('API 500')) });

    await expect(loadMatchupMetadata(repository, 1, 2)).resolves.toEqual({});
  });
});
