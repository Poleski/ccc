# Specification

## Product summary

The application lets a user compare two media titles and see people who contributed to both.

The two inputs may each contain a movie or TV series. After both are selected, the CTA starts a comparison. Results are deduplicated by the person's TMDB ID and show the roles through which each person appears in the selected titles.

## User stories

1. As a visitor, I can type a title in a search field and see movie and TV suggestions.
2. As a visitor, I can distinguish movie suggestions from TV suggestions.
3. As a visitor, I can choose one suggestion in each field.
4. As a visitor, I can change or clear either selection.
5. As a visitor, I can compare the two selected titles.
6. As a visitor, I can see who is in both and whether they were an actor or creator.
7. As a visitor, I can understand empty, loading, and error states.

## Functional requirements

### FR-1: Title search

- Each search field accepts free text.
- Search starts after at least 2 characters are entered.
- Search requests are debounced by 300 ms.
- TMDB multi-search is used to return movie and TV titles.
- Person results are not displayed.
- Suggestions include title, media type, and year.
- A suggestion uses the TMDB poster image when available.
- Missing posters use a placeholder.
- The application closes stale suggestions when the field is cleared.
- A response for an older query must not replace results for the current query.

### FR-2: Media selection

- Selecting a suggestion stores TMDB ID and media type.
- Selecting in one field does not affect the other.
- A new search can replace or clear the current selection.
- The selected title remains visible while the field is reopened or edited.
- The CTA is disabled until both selections are present.
- Selecting the same title twice is valid and returns that title's full normalized person set.

### FR-3: Comparison

- The CTA is labeled "Find people in common".
- A comparison must:
  1. Fetch all required credits for both selected titles.
  2. Normalize the credits into people keyed by TMDB person ID.
  3. Intersect the normalized people sets.
  4. Deduplicate and aggregate roles.
  5. Sort alphabetically by display name.
- Movie credits come from the movie credits endpoint.
- TV credits come from the TV aggregate credits endpoint.
- Comparison requests for the two titles run in parallel.

### FR-4: Person matching

- Match using TMDB person ID.
- The same person with slightly different name formatting is still one result.
- Person records may include:
  - `id`
  - `name`
  - `profilePath`
  - `rolesByMedia`
- Results include character names for cast members.
- Character entries may include the first TV episode as `[SxxExx]`.
- Creator, Director, and Writer roles remain separate credit labels.
- Character is assigned from movie cast credit or TV aggregate-credit role data.
- Creator is assigned for TV `created_by` entries.
- Director and Writer are assigned for movie crew entries with matching jobs or departments.
- A person can have multiple roles.

### FR-5: Results

- Each result card shows:
  - Profile image or placeholder
  - Person name
  - Roles for each selected title
- Optional TMDB profile link may be included.
- The result count is shown.
- Empty intersections show a clear, non-error message.
- Results are not persisted.

## UI behavior

### Layout

- Header contains a concise product title and optional short explanation.
- Main content contains two side-by-side media selectors.
- CTA appears below both selectors.
- Results section appears below the CTA.
- On viewports below 768 px, selectors stack vertically.

### States

| State | Behavior |
|---|---|
| Idle | Placeholder text, CTA disabled |
| Searching | Search list shows a compact loading indicator |
| Search empty | "No movies or TV series found" |
| Selected | Selection summary is visible |
| Comparing | CTA shows "Finding people..." and is disabled |
| Empty result | Show "No shared actors or creators were found" |
| Success | Show count and result cards |
| Search error | Show retry action where applicable |
| Comparison error | Show "Could not load credits" and allow retry |

### Keyboard behavior

- Tab reaches both search fields and CTA.
- Arrow keys move through suggestions.
- Enter selects the currently highlighted suggestion.
- Escape closes the suggestion list.
- Selection is announced to assistive technology.
- Loading, success, and error messages are announced appropriately.

### Accessibility

- Use semantic labels and `aria-autocomplete="list"`.
- Use `aria-controls`, `aria-expanded`, and active-descendant state or equivalent listbox interaction.
- Keep visible focus indicators.
- Do not communicate media type or result status with color alone.
- Use alt text for meaningful posters and profile images.
- Decorative placeholders require empty alt text.

## API and data design

### API provider

Use TMDB API v3 or the officially supported current API endpoint pattern.

### Required endpoints

- `GET /3/search/multi`
- `GET /3/movie/{movie_id}`
- `GET /3/movie/{movie_id}/credits`
- `GET /3/tv/{tv_id}`
- `GET /3/tv/{tv_id}/aggregate_credits`

### Environment configuration

- `VITE_TMDB_API_KEY`
- Optional `VITE_TMDB_API_BASE_URL`
- TMDB API key is never committed to source control.
- API requests should set an application timeout and parse API error responses.

### Normalization rules

```text
selectedMedia {
  id: number
  mediaType: "movie" | "tv"
  title: string
  year: string | null
  posterPath: string | null
}

person {
  id: number
  name: string
  profilePath: string | null
  rolesByMedia: Map<mediaKey, Role[]>
}

role {
  "Actor" | "Director" | "Writer" | "Creator"
}
```

## Error and edge-case behavior

- Missing query: do not call API.
- Empty search: show no stale suggestions.
- API 401/403: show configuration/authentication error.
- API 429: show "Please wait and try again."
- Network failure: show retryable network error.
- Missing selected media details: comparison is blocked with a clear message.
- Missing poster or profile image: use placeholder.
- Missing year: show "Year unavailable."
- Duplicate cast entries: deduplicate person IDs.
- A person in two roles: show unique role labels.
- One or both endpoints fail: show a comparison error and do not show partial results.
- Search result changes during an in-flight request: ignore stale response.

## Nonfunctional requirements

- Initial view load should be fast and avoid a full-server dependency.
- API calls are debounced or limited to reduce TMDB quota usage.
- UI remains responsive during loading.
- Layout works across modern desktop and mobile browsers.
- Application does not persist personal data.
- Application uses no database or account system.
- Code is modular and testable.
- API key restrictions and TMDB attribution requirements are documented.

## Acceptance criteria

- The app shows two independent movie/TV autocomplete fields.
- Selecting an item from one field does not alter the other.
- CTA is disabled until both fields are selected.
- A movie/movie comparison works.
- A TV/TV comparison works.
- A movie/TV comparison works.
- Shared cast members appear exactly once.
- Shared creators/directors/writers appear when covered by the normalized rules.
- The same person does not appear duplicated by name or credit entry.
- Empty intersections show an intentional empty state.
- API, network, stale-search, missing-image, and keyboard cases are handled.
- Production build and focused tests pass.
