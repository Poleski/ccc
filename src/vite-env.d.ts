/// <reference types="vite/client" />

declare const __TMDB_READ_ACCESS_TOKEN__: string;
declare const __TMDB_API_KEY__: string;

interface ImportMetaEnv {
  readonly VITE_USE_TMDB_MOCKS?: string;
}
