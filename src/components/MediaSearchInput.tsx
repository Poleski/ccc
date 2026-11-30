import { useEffect, useId, useRef, useState } from 'react';
import { getPosterUrl, searchMedia } from '../services/tmdb';
import type { Media } from '../types';

interface Props {
  label: string;
  placeholder: string;
  selected: Media | null;
  onSelect: (media: Media | null) => void;
}

export function MediaSearchInput({ label, placeholder, selected, onSelect }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Media[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const listId = useId();
  const requestId = useRef(0);

  useEffect(() => {
    if (selected) {
      setResults([]);
      setError('');
      setLoading(false);
      setOpen(false);
      setActiveIndex(-1);
      return;
    }

    if (!query.trim() || query.trim().length < 2) {
      setResults([]);
      setError('');
      setLoading(false);
      setOpen(false);
      return;
    }

    setLoading(true);
    setOpen(true);
    const currentRequest = ++requestId.current;
    const timeout = window.setTimeout(async () => {
      try {
        const matches = await searchMedia(query.trim());
        if (currentRequest === requestId.current) {
          setResults(matches);
          setError('');
          setActiveIndex(-1);
        }
      } catch (caught) {
        if (currentRequest === requestId.current) {
          setResults([]);
          setError(caught instanceof Error ? caught.message : 'Search could not be completed.');
        }
      } finally {
        if (currentRequest === requestId.current) setLoading(false);
      }
    }, 300);

    return () => window.clearTimeout(timeout);
  }, [query, selected]);

  function choose(media: Media) {
    onSelect(media);
    setQuery(media.title);
    setOpen(false);
    setResults([]);
  }

  function clearSelection() {
    onSelect(null);
    setQuery('');
    setResults([]);
    setOpen(false);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') {
      setOpen(false);
      setActiveIndex(-1);
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => Math.min(index + 1, results.length - 1));
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
    }
    if (event.key === 'Enter' && open && activeIndex >= 0 && results[activeIndex]) {
      event.preventDefault();
      choose(results[activeIndex]);
    }
  }

  const posterUrl = selected ? getPosterUrl(selected.posterPath, 'w92') : null;

  return (
    <div className="search-card">
      <label htmlFor={listId}>{label}</label>
      <div className="search-control">
        {selected && posterUrl && (
          <img className="selected-thumb" src={posterUrl} alt="" />
        )}
        <input
          id={listId}
          type="text"
          value={query}
          placeholder={placeholder}
          autoComplete="off"
          role="combobox"
          aria-autocomplete="list"
          aria-controls={`${listId}-list`}
          aria-expanded={open}
          aria-activedescendant={
            open && activeIndex >= 0 ? `${listId}-option-${activeIndex}` : undefined
          }
          onChange={(event) => {
            setQuery(event.target.value);
            if (selected) onSelect(null);
          }}
          onFocus={() => {
            if (results.length || loading || error) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
        />
        {selected && (
          <button className="clear-button" type="button" onClick={clearSelection} aria-label={`Clear ${label}`}>
            x
          </button>
        )}
      </div>

      {selected && (
        <div className="selection-note" aria-live="polite">
          <strong>{selected.title}</strong>
          <span>{selected.mediaType === 'movie' ? 'Movie' : 'TV Series'}{selected.year ? ` · ${selected.year}` : ''}</span>
        </div>
      )}

      {open && (
        <div className="suggestions" id={`${listId}-list`} role="listbox">
          {loading && <div className="suggestion-status">Searching...</div>}
          {!loading && error && <div className="suggestion-status suggestion-error">{error}</div>}
          {!loading && !error && results.length === 0 && (
            <div className="suggestion-status">No movies or TV series found</div>
          )}
          {!loading && !error && results.map((media, index) => {
            const poster = getPosterUrl(media.posterPath, 'w92');
            return (
              <button
                id={`${listId}-option-${index}`}
                key={`${media.mediaType}-${media.id}`}
                type="button"
                role="option"
                aria-selected={activeIndex === index}
                className={`suggestion${activeIndex === index ? ' active' : ''}`}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(media)}
              >
                {poster ? (
                  <img src={poster} alt="" />
                ) : (
                  <span className="poster-placeholder" aria-hidden="true">No image</span>
                )}
                <span className="suggestion-copy">
                  <strong>{media.title}</strong>
                  <span>{media.mediaType === 'movie' ? 'Movie' : 'TV Series'}{media.year ? ` · ${media.year}` : ''}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
