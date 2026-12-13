import { describe, expect, it } from 'vitest';
import { hintTargetId, isForward, tourStep } from './tourStep';

describe('tourStep', () => {
  it('asks for Character #1 first, then Character #2, then is done', () => {
    expect(tourStep({ c1: null, c2: null })).toBe('first');
    expect(tourStep({ c1: null, c2: 3 })).toBe('first');
    expect(tourStep({ c1: 1, c2: null })).toBe('second');
    expect(tourStep({ c1: 1, c2: 3 })).toBe('done');
  });
});

describe('isForward', () => {
  it('is true only for a later step', () => {
    expect(isForward('first', 'second')).toBe(true);
    expect(isForward('first', 'done')).toBe(true);
    expect(isForward('second', 'done')).toBe(true);
    expect(isForward('second', 'first')).toBe(false);
    expect(isForward('done', 'second')).toBe(false);
    expect(isForward('second', 'second')).toBe(false);
  });
});

describe('hintTargetId', () => {
  it('suggests the first card of the page', () => {
    expect(hintTargetId([1, 2, 3], null)).toBe(1);
  });

  it('skips the character already selected on the other side', () => {
    expect(hintTargetId([1, 2, 3], 1)).toBe(2);
    expect(hintTargetId([1, 2, 3], 2)).toBe(1);
  });

  it('suggests nothing when no card can be picked', () => {
    expect(hintTargetId([], null)).toBeNull();
    expect(hintTargetId([4], 4)).toBeNull();
  });
});
