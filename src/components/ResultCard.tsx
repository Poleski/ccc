import {
  getCharacterSearchUrl,
  getImdbUrl,
  getProfileUrl,
} from '../services/tmdb';
import type { Media, PersonResult } from '../types';

interface Props {
  person: PersonResult;
  media: [Media, Media];
  section: 'cast' | 'crew';
}

export function ResultCard({ person, media, section }: Props) {
  const profileUrl = getProfileUrl(person.profilePath);
  const imdbUrl = getImdbUrl(person.imdbId);
  const mediaKeys = media.map((item) => `${item.mediaType}:${item.id}`);

  return (
    <article className="person-card">
      {profileUrl ? (
        <img src={profileUrl} alt={`${person.name} profile`} />
      ) : (
        <div className="profile-placeholder" aria-hidden="true">
          {person.name.slice(0, 1).toUpperCase()}
        </div>
      )}
      <div className="person-info">
        <h3>
          {imdbUrl ? (
            <a
              href={imdbUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${person.name} on IMDb`}
            >
              {person.name}
            </a>
          ) : person.name}
        </h3>
        {media.map((item, index) => {
          const roles = (person.rolesByMedia[mediaKeys[index]] ?? []).filter((credit) =>
            section === 'cast'
              ? credit.role === 'Character'
              : credit.role !== 'Character',
          );
          if (roles.length === 0) return null;
          const visibleRoles = section === 'cast' ? roles.slice(0, 1) : roles;
          return (
            <div className="role-line" key={mediaKeys[index]}>
              <span>{item.title}</span>
              <strong>
                {visibleRoles.map((credit, roleIndex) => {
                  if (credit.role === 'Character') {
                    return (
                      <span className="character-credit" key={`character-${credit.label}-${roleIndex}`}>
                        {roleIndex > 0 && ' · '}
                        <a
                          className="character-link"
                          href={getCharacterSearchUrl(credit.label ?? 'Unknown character', item.title)}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Search Google for ${credit.label} ${item.title}`}
                        >
                          {credit.label}
                        </a>
                        {credit.episode ? ` [${credit.episode}]` : ''}
                        {credit.additionalRoleCount
                          ? ` +${credit.additionalRoleCount}`
                          : ''}
                      </span>
                    );
                  }
                  return (
                    <span key={`crew-${credit.role}-${roleIndex}`}>
                      {roleIndex > 0 && ' · '}
                      {credit.role}
                    </span>
                  );
                })}
              </strong>
            </div>
          );
        })}
      </div>
    </article>
  );
}
