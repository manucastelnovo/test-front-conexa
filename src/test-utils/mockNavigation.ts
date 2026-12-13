import { vi } from 'vitest';

/**
 * Test double for `next/navigation` (jsdom has no Next router).
 *
 * Usage in a test file:
 *
 *   vi.mock('next/navigation', () => import('@/test-utils/mockNavigation'));
 *   import { push, refresh, setSearchParams, resetNavigationMock } from '@/test-utils/mockNavigation';
 *
 *   beforeEach(() => resetNavigationMock());
 *   setSearchParams('c1=1&p1=2');            // URL the component reads
 *   expect(push).toHaveBeenCalledWith('/?c1=1&p1=3', { scroll: false }); // assert on what gets pushed
 *
 * The module itself exports `useRouter`, `useSearchParams` and `usePathname`,
 * so it can be returned as-is from the `vi.mock` factory.
 */

export const push = vi.fn<(href: string, options?: { scroll?: boolean }) => void>();
export const replace = vi.fn<(href: string, options?: { scroll?: boolean }) => void>();
export const refresh = vi.fn<() => void>();
export const back = vi.fn<() => void>();
export const forward = vi.fn<() => void>();
export const prefetch = vi.fn<(href: string) => void>();

let params = new URLSearchParams();
let pathname = '/';

export function setSearchParams(init: string | Record<string, string> = ''): void {
  params = new URLSearchParams(init);
}

/** The query the mocked router holds now (what a server render would read). */
export function currentSearch(): string {
  return params.toString();
}

export function setPathname(next: string): void {
  pathname = next;
}

/** Clears recorded calls and resets the URL to `/` with no params. */
export function resetNavigationMock(): void {
  for (const fn of [push, replace, refresh, back, forward, prefetch]) fn.mockReset();
  params = new URLSearchParams();
  pathname = '/';
}

const router = { push, replace, refresh, back, forward, prefetch };

export function useRouter() {
  return router;
}

export function useSearchParams(): URLSearchParams {
  return params;
}

export function usePathname(): string {
  return pathname;
}
