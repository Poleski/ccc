# Media Crossmatch

A client-only React app for finding actors and creators shared by two movies or TV series. Made as a Vibecoding excercise in 2 hours. Live version available here:
https://ccc.poleski.pl

## Authors

- Author: MAI Code 2 Flash through Copilot
- Complainer: Maciej Poleski

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```
3. Create a TMDB account and obtain API credentials:
   - Sign up at [The Movie Database](https://www.themoviedb.org/signup).
   - Open your account **Settings**, select **API**, and request an API key for developer use.
   - Copy the **API Read Access Token** and **API Key** shown in the TMDB API settings.
4. Add your credentials to `.env`:
   ```dotenv
   API_READ_ACCESS_TOKEN="your-read-access-token"
   API_KEY="your-api-key"
   VITE_USE_TMDB_MOCKS="true"
   ```
   Do not commit `.env` or real credentials to a public repository.
5. Start development:
   ```bash
   npm run dev
   ```
6. Verify production:
   ```bash
   npm run build
   npm test
   ```

## Development mock data

Local development uses cached results for **Breaking Bad** and **Better Call Saul** by default. This limits TMDB API calls while developing and testing the interface.

To re-enable live TMDB calls locally:

1. Set `VITE_USE_TMDB_MOCKS="false"` in `.env`.
2. Restart the Vite development server.

Production builds use the live TMDB API.
