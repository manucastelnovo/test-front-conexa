import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { proxy } from './proxy';

function run(url: string) {
  return proxy(new NextRequest(new URL(url, 'http://localhost:3000')));
}

describe('proxy', () => {
  it('redirects a bare entry to Rick Sanchez as Character #1', () => {
    const response = run('/');

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('http://localhost:3000/?c1=1');
  });

  it.each(['/?c1=', '/?c2=3', '/?p1=2'])('lets %s through untouched', (url) => {
    const response = run(url);

    expect(response.headers.get('location')).toBeNull();
    expect(response.headers.get('x-middleware-next')).toBe('1');
  });

  it('never redirects another path', () => {
    expect(run('/og').headers.get('location')).toBeNull();
  });
});
