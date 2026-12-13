import { describe, expect, it } from 'vitest';
import { buildCharacterDto, rickDto } from '@/services/fixtures/dtos';
import { toCharacter } from './toCharacter';

describe('toCharacter', () => {
  it('maps a raw character DTO to the domain Character', () => {
    expect(toCharacter(rickDto)).toEqual({
      id: 1,
      name: 'Rick Sanchez',
      status: 'Alive',
      species: 'Human',
      image: 'https://rickandmortyapi.com/api/character/avatar/1.jpeg',
      episodeIds: [1, 2, 28],
    });
  });

  it('extracts episode ids from the episode URLs (.../episode/28 → 28)', () => {
    const dto = buildCharacterDto({
      episode: [
        'https://rickandmortyapi.com/api/episode/28',
        'https://rickandmortyapi.com/api/episode/51',
      ],
    });

    expect(toCharacter(dto).episodeIds).toEqual([28, 51]);
  });

  it('keeps status "unknown" as a valid status (not empty, not undefined)', () => {
    expect(toCharacter(buildCharacterDto({ status: 'unknown' })).status).toBe('unknown');
  });

  it('maps "Dead" as a valid status', () => {
    expect(toCharacter(buildCharacterDto({ status: 'Dead' })).status).toBe('Dead');
  });

  it('treats an unexpected status value as "unknown"', () => {
    expect(toCharacter(buildCharacterDto({ status: 'Zombie' })).status).toBe('unknown');
  });

  it('skips episode URLs that do not end in a numeric id', () => {
    const dto = buildCharacterDto({
      episode: ['https://rickandmortyapi.com/api/episode/3', 'not-a-url', ''],
    });

    expect(toCharacter(dto).episodeIds).toEqual([3]);
  });

  it('never leaks raw API fields into the domain object', () => {
    const character = toCharacter(rickDto);

    expect(Object.keys(character).sort()).toEqual(
      ['episodeIds', 'id', 'image', 'name', 'species', 'status'].sort(),
    );
  });
});
