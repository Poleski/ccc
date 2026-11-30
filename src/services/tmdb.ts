import type { Media, MediaType, PersonCredit, PersonResult } from '../types';
import breakingBadBetterCallSaulFixture from '../mocks/breaking-bad-better-call-saul.json';

const API_BASE = 'https://api.themoviedb.org/3';
const IMAGE_BASE = 'https://image.tmdb.org/t/p';

interface MultiSearchItem {
  id: number;
  media_type: 'movie' | 'tv' | 'person';
  title?: string;
  name?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path: string | null;
}

interface CastMember {
  id: number;
  name: string;
  profile_path: string | null;
  character?: string;
  order?: number;
  popularity?: number;
  roles?: Array<{ credit_id?: string; character: string }>;
}

interface CrewMember {
  id: number;
  name: string;
  profile_path: string | null;
  popularity?: number;
  job?: string;
  department?: string;
  roles?: Array<{ credit_id?: string; job: string }>;
}

interface MovieCredits {
  cast: Array<CastMember>;
  crew: Array<CrewMember>;
}

interface TvCredits {
  cast: Array<CastMember>;
  crew: Array<CrewMember>;
}

interface TvDetails {
  created_by: Array<{ id: number; name: string; profile_path: string | null }>;
  seasons?: Array<{ season_number: number }>;
}

interface TvSeason {
  episodes?: Array<{
    season_number: number;
    episode_number: number;
    cast?: Array<{ id: number }>;
    guest_stars?: Array<{ id: number }>;
  }>;
}

interface ExternalIds {
  imdb_id: string | null;
}

function useTmdbMocks(): boolean {
  return import.meta.env.DEV
    && import.meta.env.VITE_USE_TMDB_MOCKS !== 'false';
}

async function request<T>(path: string): Promise<T> {
  const headers: HeadersInit = {
    Accept: 'application/json',
  };

  let url = `${API_BASE}${path}`;
  if (__TMDB_READ_ACCESS_TOKEN__) {
    headers.Authorization = `Bearer ${__TMDB_READ_ACCESS_TOKEN__}`;
  } else if (__TMDB_API_KEY__) {
    url += `${url.includes('?') ? '&' : '?'}api_key=${encodeURIComponent(__TMDB_API_KEY__)}`;
  } else {
    throw new Error('TMDB API credentials are not configured.');
  }

  const response = await fetch(url, { headers });
  if (response.status === 401 || response.status === 403) {
    throw new Error('TMDB authentication failed. Check the API credentials.');
  }
  if (response.status === 429) {
    throw new Error('TMDB rate limit reached. Please wait and try again.');
  }
  if (!response.ok) {
    throw new Error(`TMDB request failed (${response.status}).`);
  }
  return response.json() as Promise<T>;
}

export async function searchMedia(query: string): Promise<Media[]> {
  if (useTmdbMocks()) {
    const normalized = query.trim().toLowerCase();
    const media = breakingBadBetterCallSaulFixture.media as Media[];
    return media.filter((item) => item.title.toLowerCase().includes(normalized));
  }

  const data = await request<{ results: MultiSearchItem[] }>(
    `/search/multi?query=${encodeURIComponent(query)}&include_adult=false`,
  );

  return data.results
    .filter((item): item is MultiSearchItem & { media_type: MediaType } =>
      item.media_type === 'movie' || item.media_type === 'tv',
    )
    .slice(0, 8)
    .map((item) => ({
      id: item.id,
      mediaType: item.media_type,
      title: item.media_type === 'movie' ? item.title ?? 'Untitled' : item.name ?? 'Untitled',
      year: (item.media_type === 'movie' ? item.release_date : item.first_air_date)?.slice(0, 4) ?? null,
      posterPath: item.poster_path,
    }));
}

export function getPosterUrl(path: string | null, size: 'w92' | 'w342' = 'w342'): string | null {
  return path ? `${IMAGE_BASE}/${size}${path}` : null;
}

export function getProfileUrl(path: string | null, size: 'w185' | 'w342' = 'w185'): string | null {
  return path ? `${IMAGE_BASE}/${size}${path}` : null;
}

export function getImdbUrl(imdbId: string | undefined): string | null {
  return imdbId ? `https://www.imdb.com/name/${encodeURIComponent(imdbId)}/` : null;
}

export function getCharacterSearchUrl(character: string, mediaTitle: string): string {
  return `https://www.google.com/search?q=${encodeURIComponent(`${character} ${mediaTitle}`)}`;
}

export async function getPersonExternalIds(personId: number): Promise<string | undefined> {
  if (useTmdbMocks()) {
    const fixturePerson = (breakingBadBetterCallSaulFixture.results as PersonResult[])
      .find((person) => person.id === personId);
    return fixturePerson?.imdbId;
  }
  const externalIds = await request<ExternalIds>(`/person/${personId}/external_ids`);
  return externalIds.imdb_id ?? undefined;
}

function addRole(
  people: Map<number, PersonResult>,
  id: number,
  name: string,
  profilePath: string | null,
  mediaKey: string,
  credit: PersonCredit,
  prominence?: number,
) {
  const person = people.get(id) ?? {
    id,
    name,
    profilePath,
    rolesByMedia: {},
  };
  if (!person.profilePath && profilePath) person.profilePath = profilePath;
  if (prominence !== undefined) {
    person.popularity = Math.max(person.popularity ?? 0, prominence);
  }
  const roles = person.rolesByMedia[mediaKey] ?? [];
  if (credit.role === 'Character') {
    const characterIndex = roles.findIndex((existing) => existing.role === 'Character');
    if (characterIndex >= 0) {
      roles[characterIndex] = {
        ...roles[characterIndex],
        additionalRoleCount: Math.max(
          roles[characterIndex].additionalRoleCount ?? 0,
          credit.additionalRoleCount ?? 0,
        ),
      };
    } else {
      roles.push(credit);
    }
  } else if (!roles.some((existing) => existing.role === credit.role && existing.label === credit.label)) {
    roles.push(credit);
  }
  person.rolesByMedia[mediaKey] = roles;
  people.set(id, person);
}

export async function normalizeMediaCredits(media: Media): Promise<Map<number, PersonResult>> {
  const people = new Map<number, PersonResult>();
  const mediaKey = `${media.mediaType}:${media.id}`;

  if (useTmdbMocks()) {
    const fixtureMedia = breakingBadBetterCallSaulFixture.media as Media[];
    const isCachedMedia = fixtureMedia.some(
      (fixtureItem) => fixtureItem.id === media.id && fixtureItem.mediaType === media.mediaType,
    );
    if (!isCachedMedia) {
      throw new Error('This local development fixture only supports Breaking Bad and Better Call Saul.');
    }

    const mediaKey = `tv:${media.id}`;
    const fixturePeople = breakingBadBetterCallSaulFixture.results as PersonResult[];
    return new Map(
      fixturePeople
        .filter((person) => person.rolesByMedia[mediaKey])
        .map((person) => [
          person.id,
          {
            id: person.id,
            name: person.name,
            profilePath: person.profilePath,
            imdbId: person.imdbId,
            popularity: person.popularity,
            castOrderByMedia: person.castOrderByMedia,
            rolesByMedia: {
              [mediaKey]: person.rolesByMedia[mediaKey],
            },
          },
        ]),
    );
  }

  if (media.mediaType === 'movie') {
    const credits = await request<MovieCredits>(`/movie/${media.id}/credits`);
    credits.cast.forEach((person) => {
      addRole(people, person.id, person.name, person.profile_path, mediaKey, {
        role: 'Character',
        label: person.character?.trim() || 'Unknown character',
      }, person.popularity);
      const normalized = people.get(person.id);
      if (normalized) {
        normalized.castOrderByMedia = {
          ...(normalized.castOrderByMedia ?? {}),
          [mediaKey]: person.order ?? Number.MAX_SAFE_INTEGER,
        };
      }
    });
    credits.crew.forEach((person) => {
      const job = person.job?.toLowerCase() ?? '';
      const department = person.department?.toLowerCase() ?? '';
      if (job === 'director' || department === 'directing') {
        addRole(people, person.id, person.name, person.profile_path, mediaKey, { role: 'Director' }, person.popularity);
      }
      if (job.includes('writer') || department === 'writing') {
        addRole(people, person.id, person.name, person.profile_path, mediaKey, { role: 'Writer' }, person.popularity);
      }
    });
  } else {
    const [credits, details] = await Promise.all([
      request<TvCredits>(`/tv/${media.id}/aggregate_credits`),
      request<TvDetails>(`/tv/${media.id}`),
    ]);
    credits.cast.forEach((person) => {
      const characters = person.roles?.map((role) => role.character?.trim())
        .filter((character): character is string => Boolean(character)) ?? [];
      const prominence = person.popularity ?? 0;
      if (characters.length === 0) {
        addRole(people, person.id, person.name, person.profile_path, mediaKey, {
          role: 'Character',
          label: 'Unknown character',
        }, prominence);
      } else {
        addRole(people, person.id, person.name, person.profile_path, mediaKey, {
          role: 'Character',
          label: characters[0],
          additionalRoleCount: Math.max(characters.length - 1, 0),
        }, prominence);
      }
      const normalized = people.get(person.id);
      if (normalized) {
        normalized.castOrderByMedia = {
          ...(normalized.castOrderByMedia ?? {}),
          [mediaKey]: person.order ?? Number.MAX_SAFE_INTEGER,
        };
      }
    });
    credits.crew.forEach((person) => {
      const jobs = (person.roles ?? []).map((role) => role.job).join(' ').toLowerCase();
      const job = person.job?.toLowerCase() ?? '';
      const department = person.department?.toLowerCase() ?? '';
      if (job === 'director' || jobs.includes('director') || department === 'directing') {
        addRole(people, person.id, person.name, person.profile_path, mediaKey, { role: 'Director' }, person.popularity);
      }
      if (job.includes('writer') || jobs.includes('writer') || department === 'writing') {
        addRole(people, person.id, person.name, person.profile_path, mediaKey, { role: 'Writer' }, person.popularity);
      }
    });
    details.created_by.forEach((person) => {
      addRole(people, person.id, person.name, person.profile_path, mediaKey, { role: 'Creator' });
    });
  }

  return people;
}

export async function getFirstTvEpisodeAppearances(
  tvId: number,
  personIds: number[],
): Promise<Map<number, string>> {
  if (useTmdbMocks()) {
    const mediaKey = `tv:${tvId}`;
    const fixturePeople = breakingBadBetterCallSaulFixture.results as PersonResult[];
    const episodes = new Map<number, string>();
    fixturePeople.forEach((person) => {
      if (!personIds.includes(person.id)) return;
      const characterCredit = person.rolesByMedia[mediaKey]?.find(
        (credit) => credit.role === 'Character',
      );
      if (characterCredit?.episode) episodes.set(person.id, characterCredit.episode);
    });
    return episodes;
  }

  if (personIds.length === 0) return new Map();

  const ids = new Set(personIds);
  const details = await request<TvDetails>(`/tv/${tvId}`);
  const seasonNumbers = (details.seasons ?? [])
    .map((season) => season.season_number)
    .filter((seasonNumber) => Number.isInteger(seasonNumber));

  const seasons = await Promise.all(
    seasonNumbers.map((seasonNumber) =>
      request<TvSeason>(`/tv/${tvId}/season/${seasonNumber}`),
    ),
  );

  const found = new Map<number, string>();
  const episodes = seasons
    .flatMap((season) => season.episodes ?? [])
    .sort((a, b) =>
      a.season_number - b.season_number || a.episode_number - b.episode_number,
    );

  episodes.forEach((episode) => {
    if (episode.season_number === undefined || episode.episode_number === undefined) return;
    const appearingIds = [
      ...(episode.cast ?? []).map((person) => person.id),
      ...(episode.guest_stars ?? []).map((person) => person.id),
    ];
    appearingIds.forEach((personId) => {
      if (!ids.has(personId) || found.has(personId)) return;
      found.set(
        personId,
        `S${String(episode.season_number).padStart(2, '0')}E${String(episode.episode_number).padStart(2, '0')}`,
      );
    });
  });

  return found;
}
