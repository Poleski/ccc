import type { Media, MediaType, PersonCredit, PersonResult } from '../types';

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
  roles?: Array<{ credit_id?: string; character: string }>;
}

interface CrewMember {
  id: number;
  name: string;
  profile_path: string | null;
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

function addRole(
  people: Map<number, PersonResult>,
  id: number,
  name: string,
  profilePath: string | null,
  mediaKey: string,
  credit: PersonCredit,
) {
  const person = people.get(id) ?? {
    id,
    name,
    profilePath,
    rolesByMedia: {},
  };
  if (!person.profilePath && profilePath) person.profilePath = profilePath;
  const roles = person.rolesByMedia[mediaKey] ?? [];
  if (!roles.some((existing) => existing.role === credit.role && existing.label === credit.label)) {
    roles.push(credit);
  }
  person.rolesByMedia[mediaKey] = roles;
  people.set(id, person);
}

export async function normalizeMediaCredits(media: Media): Promise<Map<number, PersonResult>> {
  const people = new Map<number, PersonResult>();
  const mediaKey = `${media.mediaType}:${media.id}`;

  if (media.mediaType === 'movie') {
    const credits = await request<MovieCredits>(`/movie/${media.id}/credits`);
    credits.cast.forEach((person) => {
      addRole(people, person.id, person.name, person.profile_path, mediaKey, {
        role: 'Character',
        label: person.character?.trim() || 'Unknown character',
      });
    });
    credits.crew.forEach((person) => {
      const job = person.job?.toLowerCase() ?? '';
      const department = person.department?.toLowerCase() ?? '';
      if (job === 'director' || department === 'directing') {
        addRole(people, person.id, person.name, person.profile_path, mediaKey, { role: 'Director' });
      }
      if (job.includes('writer') || department === 'writing') {
        addRole(people, person.id, person.name, person.profile_path, mediaKey, { role: 'Writer' });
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
      if (characters.length === 0) {
        addRole(people, person.id, person.name, person.profile_path, mediaKey, {
          role: 'Character',
          label: 'Unknown character',
        });
      } else {
        characters.forEach((character) => {
          addRole(people, person.id, person.name, person.profile_path, mediaKey, {
            role: 'Character',
            label: character,
          });
        });
      }
    });
    credits.crew.forEach((person) => {
      const jobs = (person.roles ?? []).map((role) => role.job).join(' ').toLowerCase();
      const job = person.job?.toLowerCase() ?? '';
      const department = person.department?.toLowerCase() ?? '';
      if (job === 'director' || jobs.includes('director') || department === 'directing') {
        addRole(people, person.id, person.name, person.profile_path, mediaKey, { role: 'Director' });
      }
      if (job.includes('writer') || jobs.includes('writer') || department === 'writing') {
        addRole(people, person.id, person.name, person.profile_path, mediaKey, { role: 'Writer' });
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
