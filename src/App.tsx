import { useEffect, useRef, useState } from 'react';
import { MediaSearchInput } from './components/MediaSearchInput';
import { ResultCard } from './components/ResultCard';
import {
  getFirstTvEpisodeAppearances,
  getPersonExternalIds,
  normalizeMediaCredits,
} from './services/tmdb';
import type { Media, PersonResult } from './types';
import { intersectPeople, sortCastResults, sortCrewResults } from './utils/intersection';
import './App.css';

export default function App() {
  const [first, setFirst] = useState<Media | null>(null);
  const [second, setSecond] = useState<Media | null>(null);
  const [results, setResults] = useState<PersonResult[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const resultsRef = useRef<HTMLElement>(null);
  const [shouldScrollToResults, setShouldScrollToResults] = useState(false);

  useEffect(() => {
    if (!shouldScrollToResults || loading) return;
    if (results !== null || error) {
      let secondFrame = 0;
      const firstFrame = window.requestAnimationFrame(() => {
        secondFrame = window.requestAnimationFrame(() => {
          resultsRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
          setShouldScrollToResults(false);
        });
      });
      return () => {
        window.cancelAnimationFrame(firstFrame);
        window.cancelAnimationFrame(secondFrame);
      };
    }
  }, [error, loading, results, shouldScrollToResults]);

  async function compare(event?: React.MouseEvent<HTMLButtonElement>) {
    event?.preventDefault();
    event?.currentTarget.blur();
    if (!first || !second) return;
    setLoading(true);
    setError('');
    setResults(null);
    setShouldScrollToResults(true);

    try {
      const [firstPeople, secondPeople] = await Promise.all([
        normalizeMediaCredits(first),
        normalizeMediaCredits(second),
      ]);
      const sharedPeople = intersectPeople(firstPeople, secondPeople, [first, second]);

      await Promise.all([first, second].map(async (media) => {
        if (media.mediaType !== 'tv') return;
        const mediaKey = `tv:${media.id}`;
        const episodes = await getFirstTvEpisodeAppearances(
          media.id,
          sharedPeople.map((person) => person.id),
        );
        sharedPeople.forEach((person) => {
          const credits = person.rolesByMedia[mediaKey] ?? [];
          person.rolesByMedia[mediaKey] = credits.map((credit) =>
            credit.role === 'Character'
              ? { ...credit, episode: episodes.get(person.id) }
              : credit,
          );
        });
      }));
      await Promise.all(sharedPeople.map(async (person) => {
        person.imdbId = await getPersonExternalIds(person.id);
      }));
      setResults(sharedPeople);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load credits.');
    } finally {
      setLoading(false);
    }
  }

  function clearResultOnSelectionChange(setter: (media: Media | null) => void, media: Media | null) {
    setter(media);
    setResults(null);
    setError('');
    setShouldScrollToResults(false);
  }

  const castResults = sortCastResults(results?.filter((person) =>
    Object.values(person.rolesByMedia).some((credits) =>
      credits.some((credit) => credit.role === 'Character'),
    ),
  ) ?? []);

  const crewResults = sortCrewResults(results?.filter((person) =>
    Object.values(person.rolesByMedia).some((credits) =>
      credits.some((credit) => credit.role !== 'Character'),
    ),
  ) ?? []);

  return (
    <main className="page-shell">
      <header className="hero">
        <p className="eyebrow">Movie & TV connection finder</p>
        <h1>Find who connects your two favorites.</h1>
        <p>Choose a movie or TV series in each search, then uncover every shared actor and creator.</p>
      </header>

      <section className="finder" aria-label="Media comparison">
        <div className="search-grid">
          <MediaSearchInput
            label="First title"
            placeholder="Search a movie or TV series"
            selected={first}
            onSelect={(media) => clearResultOnSelectionChange(setFirst, media)}
          />
          <MediaSearchInput
            label="Second title"
            placeholder="Search a movie or TV series"
            selected={second}
            onSelect={(media) => clearResultOnSelectionChange(setSecond, media)}
          />
        </div>

        <button
          className="compare-button"
          type="button"
          disabled={!first || !second || loading}
          onClick={compare}
        >
          {loading ? 'Finding people...' : 'Find people in common'}
        </button>
      </section>

      <section
        ref={resultsRef}
        className="results"
        aria-live="polite"
        aria-busy={loading}
      >
        {error && (
          <div className="status-message error-message">
            <strong>Could not load credits</strong>
            <span>{error}</span>
            <button type="button" onClick={compare}>Try again</button>
          </div>
        )}
        {!error && results !== null && results.length === 0 && (
          <div className="status-message">
            <strong>No shared actors or creators were found.</strong>
          </div>
        )}
        {!error && results !== null && results.length > 0 && first && second && (
          <>
            <details className="result-accordion" open>
              <summary>
                <span>Cast</span>
                <strong>{castResults.length}</strong>
              </summary>
              {castResults.length > 0 ? (
                <div className="person-grid">
                  {castResults.map((person) => (
                    <ResultCard
                      key={`cast-${person.id}`}
                      person={person}
                      media={[first, second]}
                      section="cast"
                    />
                  ))}
                </div>
              ) : (
                <div className="accordion-empty">No shared cast members found.</div>
              )}
            </details>
            <details className="result-accordion">
              <summary>
                <span>Crew</span>
                <strong>{crewResults.length}</strong>
              </summary>
              {crewResults.length > 0 ? (
                <div className="person-grid">
                  {crewResults.map((person) => (
                    <ResultCard
                      key={`crew-${person.id}`}
                      person={person}
                      media={[first, second]}
                      section="crew"
                    />
                  ))}
                </div>
              ) : (
                <div className="accordion-empty">No shared crew members found.</div>
              )}
            </details>
          </>
        )}
      </section>
    </main>
  );
}
