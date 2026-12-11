import { describe, expect, it } from 'vitest';
import { defaultSelectionHref } from './defaultSelection';

describe('defaultSelectionHref', () => {
  it('selects Rick Sanchez as Character #1 on a bare entry', () => {
    expect(defaultSelectionHref({})).toBe('/?c1=1');
  });

  it('keeps any URL that already carries state', () => {
    expect(defaultSelectionHref({ c2: '3' })).toBeNull();
    expect(defaultSelectionHref({ p1: '2' })).toBeNull();
  });

  it('keeps a URL whose selection was cleared on purpose', () => {
    expect(defaultSelectionHref({ c1: '' })).toBeNull();
  });
});
