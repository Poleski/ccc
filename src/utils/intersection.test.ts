import { describe, expect, it } from 'vitest';
import type { Media, PersonResult } from '../types';
import { intersectPeople } from './intersection';

const firstMedia: Media = {
  id: 1,
  mediaType: 'movie',
  title: 'First Movie',
  year: '2020',
  posterPath: null,
};

const secondMedia: Media = {
  id: 2,
  mediaType: 'tv',
  title: 'Second Series',
  year: '2021',
  posterPath: null,
};

const firstPerson: PersonResult = {
  id: 10,
  name: 'Alex Actor',
  profilePath: '/alex.jpg',
  rolesByMedia: {
    'movie:1': [
      { role: 'Character', label: 'Captain Example' },
      { role: 'Director' },
    ],
  },
};

describe('intersectPeople', () => {
  it('returns shared people once and preserves both media role sets', () => {
    const first = new Map<number, PersonResult>([[10, firstPerson]]);
    const second = new Map<number, PersonResult>([[10, {
      id: 10,
      name: 'Alex Actor',
      profilePath: null,
      rolesByMedia: { 'tv:2': [
        { role: 'Character', label: 'Alex Example', episode: 'S01E10' },
        { role: 'Creator' },
      ] },
    }]]);

    const result = intersectPeople(first, second, [firstMedia, secondMedia]);

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      id: 10,
      name: 'Alex Actor',
      profilePath: '/alex.jpg',
      rolesByMedia: {
        'movie:1': [
          { role: 'Character', label: 'Captain Example' },
          { role: 'Director' },
        ],
        'tv:2': [
          { role: 'Character', label: 'Alex Example', episode: 'S01E10' },
          { role: 'Creator' },
        ],
      },
    });
  });

  it('excludes people who are absent from either media', () => {
    const first = new Map<number, PersonResult>([
      [10, firstPerson],
      [11, { ...firstPerson, id: 11, name: 'First Only' }],
    ]);
    const second = new Map<number, PersonResult>([
      [10, { ...firstPerson, id: 10, rolesByMedia: { 'tv:2': [{ role: 'Character', label: 'Alex Example' }] } }],
      [12, { ...firstPerson, id: 12, name: 'Second Only' }],
    ]);

    const result = intersectPeople(first, second, [firstMedia, secondMedia]);

    expect(result.map((person) => person.name)).toEqual(['Alex Actor']);
  });

  it('sorts matching people alphabetically', () => {
    const first = new Map<number, PersonResult>([
      [10, { ...firstPerson, id: 10, name: 'Zoe' }],
      [11, { ...firstPerson, id: 11, name: 'Alice' }],
    ]);
    const second = new Map<number, PersonResult>([
      [10, { ...firstPerson, id: 10, name: 'Zoe', rolesByMedia: { 'tv:2': [{ role: 'Character', label: 'Zoe' }] } }],
      [11, { ...firstPerson, id: 11, name: 'Alice', rolesByMedia: { 'tv:2': [{ role: 'Creator' }] } }],
    ]);

    const result = intersectPeople(first, second, [firstMedia, secondMedia]);

    expect(result.map((person) => person.name)).toEqual(['Alice', 'Zoe']);
  });
});
