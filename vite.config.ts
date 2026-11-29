import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react()],
    define: {
      __TMDB_READ_ACCESS_TOKEN__: JSON.stringify(env.API_READ_ACCESS_TOKEN),
      __TMDB_API_KEY__: JSON.stringify(env.API_KEY),
    },
  };
});
