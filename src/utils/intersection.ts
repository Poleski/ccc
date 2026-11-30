import type { Media, PersonResult } from '../types';

export function intersectPeople(
  first: Map<number, PersonResult>,
  second: Map<number, PersonResult>,
  media: [Media, Media],
): PersonResult[] {
  const keys = media.map((item) => `${item.mediaType}:${item.id}`);
  const results: PersonResult[] = [];

  first.forEach((person, id) => {
    const secondPerson = second.get(id);
    if (!secondPerson) return;

    const profilePath = person.profilePath || secondPerson.profilePath;
    const popularity = Math.max(person.popularity ?? 0, secondPerson.popularity ?? 0);
    const castOrderByMedia = {
      ...(person.castOrderByMedia ?? {}),
      ...(secondPerson.castOrderByMedia ?? {}),
    };
    const result: PersonResult = {
      id,
      name: person.name,
      profilePath,
      rolesByMedia: {
        [keys[0]]: person.rolesByMedia[keys[0]] ?? [],
        [keys[1]]: secondPerson.rolesByMedia[keys[1]] ?? [],
      },
    };
    if (popularity > 0) result.popularity = popularity;
    if (Object.keys(castOrderByMedia).length > 0) result.castOrderByMedia = castOrderByMedia;
    results.push(result);
  });

  return results.sort((a, b) => a.name.localeCompare(b.name));
}

export function sortCastResults(people: PersonResult[]): PersonResult[] {
  return [...people].sort((a, b) => {
    const aOrders = Object.values(a.castOrderByMedia ?? {});
    const bOrders = Object.values(b.castOrderByMedia ?? {});
    const aOrder = aOrders.length > 0 ? Math.min(...aOrders) : Number.MAX_SAFE_INTEGER;
    const bOrder = bOrders.length > 0 ? Math.min(...bOrders) : Number.MAX_SAFE_INTEGER;
    if (aOrder !== bOrder) return aOrder - bOrder;
    if ((b.popularity ?? 0) !== (a.popularity ?? 0)) {
      return (b.popularity ?? 0) - (a.popularity ?? 0);
    }
    return a.name.localeCompare(b.name);
  });
}

export function sortCrewResults(people: PersonResult[]): PersonResult[] {
  const prominence = (person: PersonResult) => {
    const roles = Object.values(person.rolesByMedia).flat();
    if (roles.some((credit) => credit.role === 'Director')) return 3;
    if (roles.some((credit) => credit.role === 'Creator')) return 2;
    if (roles.some((credit) => credit.role === 'Writer')) return 1;
    return 0;
  };

  return [...people].sort((a, b) => {
    const aProminence = prominence(a);
    const bProminence = prominence(b);
    if (aProminence !== bProminence) return bProminence - aProminence;
    if ((b.popularity ?? 0) !== (a.popularity ?? 0)) {
      return (b.popularity ?? 0) - (a.popularity ?? 0);
    }
    return a.name.localeCompare(b.name);
  });
}
