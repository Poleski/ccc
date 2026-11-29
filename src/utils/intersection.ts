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
    results.push({
      id,
      name: person.name,
      profilePath,
      rolesByMedia: {
        [keys[0]]: person.rolesByMedia[keys[0]] ?? [],
        [keys[1]]: secondPerson.rolesByMedia[keys[1]] ?? [],
      },
    });
  });

  return results.sort((a, b) => a.name.localeCompare(b.name));
}
