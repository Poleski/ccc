export type MediaType = 'movie' | 'tv';

export interface Media {
  id: number;
  mediaType: MediaType;
  title: string;
  year: string | null;
  posterPath: string | null;
}

export type PersonRole = 'Character' | 'Director' | 'Writer' | 'Creator';

export interface PersonCredit {
  role: PersonRole;
  label?: string;
  episode?: string;
}

export interface PersonResult {
  id: number;
  name: string;
  profilePath: string | null;
  rolesByMedia: Record<string, PersonCredit[]>;
}
