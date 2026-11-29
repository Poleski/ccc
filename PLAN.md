# React Media Cross-Reference App - Implementation Plan

## Goal

Build a client-side React application with two autocomplete search inputs. Each input can select either a movie or a TV series. After selection, the user clicks a CTA to find people shared by both titles, including actors and creators.

This plan assumes a static React app, no database, no application accounts, and a TMDB API key supplied by deployment configuration. It also assumes each person is matched by TMDB person ID, not by name.

## Architecture

- Create a Vite React application using JavaScript or TypeScript.
- Keep data access in a small API service module.
- Use React state for search drafts, selected media, loading, and result state.
- Do not persist user data or use a backend.
- Call TMDB directly from the browser for this initial implementation.
- Store the TMDB API key in an environment variable and never commit it.
- Add a backend-for-frontend proxy later if the browser's direct API-key exposure becomes unacceptable.

### Proposed modules

- `src/App.tsx`: page composition and high-level state coordination.
- `src/components/MediaSearchInput.tsx`: autocomplete search and selected-media UI.
- `src/components/ResultCard.tsx`: shared person presentation.
- `src/components/StatusMessage.tsx`: loading, empty, error, and validation states.
- `src/services/tmdb.ts`: search and detail/credits API calls.
- `src/types/media.ts`: media, credit, and person result types.
- `src/utils/intersection.ts`: person-ID intersection and role aggregation.
- `src/hooks/useDebouncedValue.ts`: optional search debounce helper.

## Data flow

1. User types at least two characters in either search input.
2. Debounce the query and call TMDB's multi-search endpoint.
3. Filter results to movie and TV types only, excluding people.
4. Render poster, title, release or first-air year, and media type.
5. On selection, store the TMDB media ID and media type in React state.
6. On CTA, verify that both inputs have selections.
7. Fetch the credits for both selections in parallel.
8. Normalize cast and creator data into person records keyed by TMDB person ID.
9. Intersect both sets and aggregate the roles credited by each media title.
10. Sort results alphabetically by name.
11. Render a result card for every matching person.

## API

Use The Movie Database (TMDB) API:

- Search: `GET /3/search/multi`
- Movie details and credits: `GET /3/movie/{movie_id}`, `GET /3/movie/{movie_id}/credits`
- TV details and aggregate credits: `GET /3/tv/{tv_id}`, `GET /3/tv/{tv_id}/aggregate_credits`

### Why TMDB

- Free API access for development and normal noncommercial use.
- Movies and TV series share one catalog and one stable person-ID namespace.
- Supports autocomplete-style search and multi-media search.
- Provides cast, crew, TV creators, images, and metadata.
- API usage requires a TMDB developer account and API key.

### Credits and role definition

- Include every person who appears in both titles' cast.
- Display the character name instead of a generic "Actor" label.
- When available for TV, append the character's first episode in `SxxExx` format.
- Include creators from each title.
- For TV: include `created_by` plus cast.
- For movies: include cast plus directors and writers as creators.
- Aggregate a role summary per person for each selected title.
- A director may also be an actor and should appear once with both roles if applicable.

## UI and states

- A centered, responsive two-column layout on desktop and stacked layout on mobile.
- One labeled autocomplete control for Media 1 and Media 2.
- Selection confirmation shows poster thumbnail, title, year, and media type.
- CTA is disabled until both selections are present.
- Show debounced loading only after a short delay to avoid flicker.
- Show no-results, API-error, network-error, and credits-error states.
- Show an explicit empty intersection state: "No shared actors or creators were found."
- Results include profile image, name, and role summary.
- Preserve keyboard navigation in autocomplete suggestions.
- Support Escape to close suggestions and Enter to select the focused suggestion.

## Implementation phases

### 1. Project setup

- Scaffold Vite React app.
- Configure TypeScript.
- Add environment-variable handling and API-key documentation.
- Add linting and test tooling.

### 2. API integration

- Implement typed TMDB request helpers.
- Implement multi-search with debouncing.
- Implement movie and TV credits normalization.
- Implement person-ID intersection.

### 3. Interface

- Build autocomplete search inputs.
- Build selected-media summary.
- Build CTA and result states.
- Make layout responsive and keyboard accessible.

### 4. Verification

- Unit-test search filtering and person intersection.
- Test cross-media combinations: movie/movie, TV/TV, and movie/TV.
- Test duplicate person records, missing profiles, missing dates, and API failures.
- Run lint and production build.

## Testing scenarios

- Search for a title with no matches.
- Select the same title in both inputs.
- Search and select both media types.
- Find no common people.
- Find a common actor.
- Find a shared actor who has multiple roles.
- Find a shared movie director or TV creator.
- API throttling or unauthorized response.
- Keyboard-only autocomplete and selection.

## Risks and mitigations

- **TMDB API rate limits:** debounce searches and limit concurrent detail requests.
- **Direct browser API-key exposure:** document key restrictions; consider a proxy if distribution risk is unacceptable.
- **Media has different credit structures:** normalize each type into the same internal person model.
- **Duplicate credit records:** deduplicate by TMDB person ID.
- **TMDB terms or coverage gaps:** display source attribution and provide links to TMDB if required.
- **Missing images:** use a local profile placeholder.
- **Autocomplete race conditions:** ignore stale debounced responses so older searches cannot overwrite newer text.

## Deliverables

- `SPEC.md`
- Vite React application
- Focused unit tests
- README setup instructions for obtaining and configuring the TMDB API key
