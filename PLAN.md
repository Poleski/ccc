## Update plan

### Feature 1
Results should be grouped in two separate, collapsable container (accordions), stacked vertically. Top one should be labeled "Cast", should be opened by default and it should contain all the actors. The bottom one should be labeled "Crew" and should hold all the other creators, starting with. If someone is both in cast and crew, they should be presented in both, with corresponding labels.

### Feature 2
Results should be sorted by credit prominence - default result order from the API is fine, but if possible, the most popular result should be on top. Check what are the possible ways we can achieve this and ask before making any changes.

### Feature 3
Clicking the cast/crew name should open their IMDB page. Let me know before implementing it if it's not doable through the api.

### Feature 4
Clicking the character name from either media they are in should open a google search page with query equal to this string literal: `${character} ${media}`, where "character" is the full name of the character from given media and "media" is the full title of the movie or show.