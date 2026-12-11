import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => import('@/test/mockNavigation'));
import { push, resetNavigationMock, setSearchParams } from '@/test/mockNavigation';
import { useSelectedCharacters } from './useSelectedCharacters';

beforeEach(() => resetNavigationMock());

describe('useSelectedCharacters', () => {
  it('reads the validated selection from the URL', () => {
    setSearchParams('c1=1&c2=abc&p1=3');

    const { result } = renderHook(() => useSelectedCharacters());

    expect(result.current.selection).toEqual({ c1: 1, c2: null, p1: 3, p2: 1 });
  });

  it('select(1, id) writes c1 and keeps the rest of the params', () => {
    setSearchParams('c2=3&p1=2&p2=4');
    const { result } = renderHook(() => useSelectedCharacters());

    act(() => {
      result.current.select(1, 7);
    });

    expect(push).toHaveBeenCalledWith('/?c2=3&p1=2&p2=4&c1=7', { scroll: false });
  });

  it('prevents selecting the same character on both sides', () => {
    setSearchParams('c1=1');
    const { result } = renderHook(() => useSelectedCharacters());

    let accepted = true;
    act(() => {
      accepted = result.current.select(2, 1);
    });

    expect(accepted).toBe(false);
    expect(push).not.toHaveBeenCalled();
  });

  it('setPage(2, page) writes p2 without touching the selection', () => {
    setSearchParams('c1=1&c2=3&p2=1');
    const { result } = renderHook(() => useSelectedCharacters());

    act(() => result.current.setPage(2, 2));

    expect(push).toHaveBeenCalledWith('/?c1=1&c2=3&p2=2', { scroll: false });
  });

  it('clear(slot) removes only that character', () => {
    setSearchParams('c1=1&c2=3');
    const { result } = renderHook(() => useSelectedCharacters());

    act(() => result.current.clear(1));

    expect(push).toHaveBeenCalledWith('/?c2=3', { scroll: false });
  });

  it('clear(slot) keeps an empty key when nothing else is left, so the default is not re-applied', () => {
    setSearchParams('c1=1');
    const { result } = renderHook(() => useSelectedCharacters());

    act(() => result.current.clear(1));

    expect(push).toHaveBeenCalledWith('/?c1=', { scroll: false });
  });

  it('clear(1, 2) removes both characters in a single navigation', () => {
    setSearchParams('c1=1&c2=3&p1=2');
    const { result } = renderHook(() => useSelectedCharacters());

    act(() => result.current.clear(1, 2));

    expect(push).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledWith('/?p1=2', { scroll: false });
  });

  it('clear() with no slot does not navigate', () => {
    setSearchParams('c1=1');
    const { result } = renderHook(() => useSelectedCharacters());

    act(() => result.current.clear());

    expect(push).not.toHaveBeenCalled();
  });

  it.each([0, -1, 2.5, Number.NaN])('setPage ignores the invalid page %s', (page) => {
    setSearchParams('c1=1&p1=3');
    const { result } = renderHook(() => useSelectedCharacters());

    act(() => result.current.setPage(1, page));

    expect(push).not.toHaveBeenCalled();
  });
});
