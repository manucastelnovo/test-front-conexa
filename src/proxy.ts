import { NextResponse, type NextRequest } from 'next/server';
// The domain module, not the feature's index: the index also exports a client hook, and the
// proxy bundle must stay free of client-only code. This file is pure and server-safe.
import { defaultSelectionHref } from '@/features/selection/domain/defaultSelection';

/**
 * A bare `/` goes to `/?c1=1` (Rick Sanchez) before anything renders, so the page is rendered
 * once, already with the default selection. Any param at all (even an empty `?c1=`) passes
 * through untouched: clearing every selection never brings Rick back.
 */
export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  if (pathname !== '/') return NextResponse.next();

  const href = defaultSelectionHref(Object.fromEntries(searchParams), pathname);
  return href ? NextResponse.redirect(new URL(href, request.url)) : NextResponse.next();
}

export const config = {
  matcher: '/',
};
