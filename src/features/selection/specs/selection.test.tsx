import { act, renderHook, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => import('@/test-utils/mockNavigation'));
import { push, setSearchParams } from '@/test-utils/mockNavigation';
import { useSelectedCharacters } from '@/features/selection';
import { holdNavigation } from '@/test-utils/navigationGate';
import { renderHome, resetHome } from '@/test-utils/renderHome';

const column = (slot: 1 | 2) => within(screen.getByRole('region', { name: `Character #${slot}` }));
const card = (slot: 1 | 2, name: string) => column(slot).getByRole('button', { name });
const busy = (slot: 1 | 2) =>
  screen.getByRole('region', { name: `Character #${slot}` }).querySelector('[aria-busy="true"]') !== null;

beforeEach(() => resetHome());

describe('Selecting Character #1 and Character #2', () => {
  it('a bare entry opens with nothing selected', async () => {
    await renderHome();

    expect(card(1, 'Rick Sanchez')).toHaveAttribute('aria-pressed', 'false');
    expect(column(1).getByText('01 · Pick a character')).toBeInTheDocument();
    expect(column(2).getByText('02 · Pick a character')).toBeInTheDocument();
  });

  it('a click selects a character and a second click deselects it, back to a bare URL', async () => {
    const home = await renderHome('c1=1');

    await userEvent.click(card(1, 'Morty Smith'));
    expect(push).toHaveBeenLastCalledWith('/?c1=2', { scroll: false });
    await home.followNavigation();
    expect(card(1, 'Morty Smith')).toHaveAttribute('aria-pressed', 'true');
    expect(card(1, 'Rick Sanchez')).toHaveAttribute('aria-pressed', 'false');
    expect(column(1).getByText('01 · Morty Smith')).toBeInTheDocument();

    await userEvent.click(card(1, 'Morty Smith'));
    expect(push).toHaveBeenLastCalledWith('/', { scroll: false });
    await home.followNavigation();

    expect(column(1).getByText('01 · Pick a character')).toBeInTheDocument();
    expect(card(1, 'Rick Sanchez')).toHaveAttribute('aria-pressed', 'false');
  });

  it('a pick keeps the rest of the URL, and a pick on another page is named by its id', async () => {
    const home = await renderHome('c2=3&p1=2&p2=2');

    await userEvent.click(card(1, 'Character 106'));
    expect(push).toHaveBeenLastCalledWith('/?c2=3&p1=2&p2=2&c1=106', { scroll: false });
    await home.followNavigation();

    await userEvent.click(column(1).getByRole('button', { name: 'Previous' }));
    await home.followNavigation();
    expect(column(1).getByText('01 · #106 selected')).toBeInTheDocument();
  });

  it('the same character cannot be on both sides', async () => {
    await renderHome('c1=1');

    const rickAsSecond = card(2, 'Rick Sanchez');
    expect(rickAsSecond).toBeDisabled();
    expect(rickAsSecond).toHaveAccessibleDescription(/Already selected as Character #1/);
    expect(column(2).getByText('Already selected as Character #1')).toBeVisible();
    await userEvent.click(rickAsSecond);

    expect(push).not.toHaveBeenCalled();
  });

  it('the selection itself refuses a character already on the other side, behind the disabled card', () => {
    // Every control disables that pick, so no click reaches this guard: it is checked directly.
    setSearchParams('c1=1');
    const { result } = renderHook(() => useSelectedCharacters());

    let accepted = true;
    act(() => {
      accepted = result.current.select(2, 1);
    });

    expect(accepted).toBe(false);
    expect(push).not.toHaveBeenCalled();
  });

  it('a pick shows at once in both columns, without dimming either one', async () => {
    await renderHome('c2=3', { gate: true });
    holdNavigation();

    await act(() => userEvent.click(card(1, 'Morty Smith')));

    expect(card(1, 'Morty Smith')).toHaveAttribute('aria-pressed', 'true');
    expect(card(2, 'Morty Smith')).toBeDisabled();
    expect(column(2).getByText('Already selected as Character #1')).toBeInTheDocument();
    expect(busy(1)).toBe(false);
    expect(busy(2)).toBe(false);
    expect(column(1).getByRole('button', { name: 'Next' })).toBeEnabled();
  });

  it('a pick goes back to the URL selection if the navigation never lands', async () => {
    await renderHome('c1=1', { gate: true });
    const navigation = holdNavigation();

    await act(() => userEvent.click(card(1, 'Morty Smith')));
    expect(card(1, 'Morty Smith')).toHaveAttribute('aria-pressed', 'true');
    await navigation.drop();

    expect(card(1, 'Morty Smith')).toHaveAttribute('aria-pressed', 'false');
    expect(card(1, 'Rick Sanchez')).toHaveAttribute('aria-pressed', 'true');
  });

  it('quick picks in both columns add up into one URL', async () => {
    await renderHome('c1=1&c2=3', { gate: true });
    holdNavigation();

    await act(() => userEvent.click(card(1, 'Morty Smith')));
    await act(() => userEvent.click(card(2, 'Rick Sanchez')));

    expect(push).toHaveBeenLastCalledWith('/?c1=2&c2=1', { scroll: false });
  });

  it('invalid URL params fall back to a usable page instead of breaking it', async () => {
    await renderHome('c1=1&c2=abc&p1=-1&p2=2.5');

    expect(card(1, 'Rick Sanchez')).toHaveAttribute('aria-pressed', 'true');
    expect(column(1).getByText('Page 1 of 3')).toBeInTheDocument();
    expect(column(2).getByText('Page 1 of 3')).toBeInTheDocument();
    expect(column(2).getByText('02 · Pick a character')).toBeInTheDocument();
    expect(screen.getByText('Select a character in Character #2')).toBeInTheDocument();
  });
});
