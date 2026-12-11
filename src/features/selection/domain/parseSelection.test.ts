import { describe, expect, it } from 'vitest';
import { parseSelection } from './parseSelection';

describe('parseSelection', () => {
  it('reads c1, c2, p1 and p2 from the search params', () => {
    expect(parseSelection({ c1: '1', c2: '3', p1: '2', p2: '42' })).toEqual({
      c1: 1,
      c2: 3,
      p1: 2,
      p2: 42,
    });
  });

  it('returns no selection and page 1 when the params are empty', () => {
    expect(parseSelection({})).toEqual({ c1: null, c2: null, p1: 1, p2: 1 });
  });

  it.each(['abc', '-3', '0', '1.5', '', '2abc'])(
    'ignores the invalid character id %j instead of crashing',
    (value) => {
      expect(parseSelection({ c1: value, c2: value })).toMatchObject({ c1: null, c2: null });
    },
  );

  it.each(['abc', '-1', '0', '2.5'])('falls back to page 1 when the page is %j', (value) => {
    expect(parseSelection({ p1: value, p2: value })).toMatchObject({ p1: 1, p2: 1 });
  });

  it('falls back to page 1 when p1/p2 is missing', () => {
    expect(parseSelection({ c1: '1' })).toMatchObject({ p1: 1, p2: 1 });
  });

  it('uses the first value when a param is repeated', () => {
    expect(parseSelection({ c1: ['4', '9'], p1: ['3', '7'] })).toMatchObject({ c1: 4, p1: 3 });
  });

  it('drops c2 when the same character is selected on both sides', () => {
    expect(parseSelection({ c1: '5', c2: '5' })).toMatchObject({ c1: 5, c2: null });
  });

  it('ignores an id too large to be represented exactly', () => {
    expect(parseSelection({ c1: '9007199254740993', p1: '99999999999999999999' })).toMatchObject({
      c1: null,
      p1: 1,
    });
  });
});
