import { describe, expect, it } from 'vitest';
import { lawnmowerDogDto, pilotDto } from '@/services/fixtures/dtos';
import { toEpisode } from './toEpisode';

describe('toEpisode', () => {
  it('maps a raw episode DTO, including the code (S01E01) and the air date', () => {
    expect(toEpisode(pilotDto)).toEqual({
      id: 1,
      name: 'Pilot',
      code: 'S01E01',
      airDate: 'December 2, 2013',
    });
    expect(toEpisode(lawnmowerDogDto)).toMatchObject({ code: 'S01E02', airDate: 'December 9, 2013' });
  });

  it('never leaks raw API fields into the domain object', () => {
    const episode = toEpisode(pilotDto);

    expect(Object.keys(episode).sort()).toEqual(['airDate', 'code', 'id', 'name']);
    expect(episode).not.toHaveProperty('characters');
    expect(episode).not.toHaveProperty('air_date');
  });
});
