import { describe, expect, it } from 'vitest';
import type { Media, PersonResult } from '../types';
import { intersectPeople, sortCastResults, sortCrewResults } from './intersection';
import { getCharacterSearchUrl } from '../services/tmdb';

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

describe('character search links', () => {
  it('uses the full character and media title as an encoded Google query', () => {
    const url = getCharacterSearchUrl('Saul Goodman', 'Better Call Saul');

    expect(url).toBe(
      'https://www.google.com/search?q=Saul%20Goodman%20Better%20Call%20Saul',
    );
  });

  it('encodes punctuation in character and media names', () => {
    const url = getCharacterSearchUrl("Huckleberry 'Huck' Finn", 'The Adventures of Huck & Finn');

    expect(url).toContain('q=');
    expect(decodeURIComponent(url.split('q=')[1]))
      .toBe("Huckleberry 'Huck' Finn The Adventures of Huck & Finn");
  });
});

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

  describe('credit prominence sorting', () => {
    it('sorts cast by minimum cast order across both media', () => {
      const people: PersonResult[] = [
        { id: 1, name: 'Late', profilePath: null, popularity: 10, castOrderByMedia: { 'tv:1': 20 }, rolesByMedia: {} },
        { id: 2, name: 'Leading', profilePath: null, popularity: 1, castOrderByMedia: { 'tv:1': 2 }, rolesByMedia: {} },
        { id: 3, name: 'Middle', profilePath: null, popularity: 5, castOrderByMedia: { 'tv:1': 10 }, rolesByMedia: {} },
      ];

      expect(sortCastResults(people).map((person) => person.name))
        .toEqual(['Leading', 'Middle', 'Late']);
    });

    it('uses popularity after equal cast order', () => {
      const people: PersonResult[] = [
        { id: 1, name: 'Less Popular', profilePath: null, popularity: 2, castOrderByMedia: { 'tv:1': 5 }, rolesByMedia: {} },
        { id: 2, name: 'More Popular', profilePath: null, popularity: 8, castOrderByMedia: { 'tv:1': 5 }, rolesByMedia: {} },
      ];

      expect(sortCastResults(people).map((person) => person.name))
        .toEqual(['More Popular', 'Less Popular']);
    });

    it('ranks crew directors before creators and writers', () => {
      const people: PersonResult[] = [
        { id: 1, name: 'Writer', profilePath: null, popularity: 10, rolesByMedia: { 'tv:1': [{ role: 'Writer' }] } },
        { id: 2, name: 'Creator', profilePath: null, popularity: 5, rolesByMedia: { 'tv:1': [{ role: 'Creator' }] } },
        { id: 3, name: 'Director', profilePath: null, popularity: 1, rolesByMedia: { 'tv:1': [{ role: 'Director' }] } },
      ];

      expect(sortCrewResults(people).map((person) => person.name))
        .toEqual(['Director', 'Creator', 'Writer']);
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
