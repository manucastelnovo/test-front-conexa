import { act } from '@testing-library/react';
import { Suspense, use, useEffect, useState, type ReactNode } from 'react';
import { push, setSearchParams } from './mockNavigation';

/**
 * Keeps `router.push` transitions pending, like a real Next navigation waiting for the server
 * (the mock `push` returns at once, so a transition would end before anything could be seen).
 *
 *   render(ui, { wrapper: NavigationGate });
 *   const navigation = holdNavigation();
 *   await act(() => userEvent.click(...));   // the transition stays pending
 *   await navigation.land();                 // the URL becomes the pushed one, the transition ends
 *   await navigation.drop();                 // or: it ends without the URL changing (failed)
 *
 * Call it after `resetNavigationMock()`, which clears the `push` implementation it installs.
 * Wrap the interaction in an async `act`: a transition that suspends inside userEvent's own
 * (synchronous) act is never retried, so it would stay pending forever.
 */
let suspendGate: ((promise: Promise<void>) => void) | null = null;

function Suspender({ promise }: { promise: Promise<void> }) {
  use(promise);
  return null;
}

export function NavigationGate({ children }: { children: ReactNode }) {
  const [promise, setPromise] = useState<Promise<void> | null>(null);
  useEffect(() => {
    suspendGate = setPromise;
    return () => {
      suspendGate = null;
    };
  }, []);
  return (
    <>
      {children}
      <Suspense fallback={null}>{promise ? <Suspender promise={promise} /> : null}</Suspense>
    </>
  );
}

export function holdNavigation() {
  let resolve: () => void = () => {};
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  let lastHref: string | null = null;
  push.mockImplementation((href) => {
    lastHref = href;
    // Called inside the navigation's transition: suspending it keeps the transition pending.
    suspendGate?.(promise);
  });

  async function end(urlChanges: boolean) {
    if (urlChanges && lastHref !== null) setSearchParams(lastHref.split('?')[1] ?? '');
    await act(async () => {
      resolve();
      await promise;
    });
  }

  return { land: () => end(true), drop: () => end(false) };
}
