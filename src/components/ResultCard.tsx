import { getProfileUrl } from '../services/tmdb';
import type { Media, PersonResult } from '../types';

interface Props {
  person: PersonResult;
  media: [Media, Media];
}

export function ResultCard({ person, media }: Props) {
  const profileUrl = getProfileUrl(person.profilePath);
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
        <h3>{person.name}</h3>
        {media.map((item, index) => {
          const roles = person.rolesByMedia[mediaKeys[index]] ?? [];
          return (
            <div className="role-line" key={mediaKeys[index]}>
              <span>{item.title}</span>
              <strong>
                {roles.map((credit) => {
                  if (credit.role === 'Character') {
                    return `${credit.label}${credit.episode ? ` [${credit.episode}]` : ''}`;
                  }
                  return credit.role;
                }).join(' · ')}
              </strong>
            </div>
          );
        })}
      </div>
    </article>
  );
}
