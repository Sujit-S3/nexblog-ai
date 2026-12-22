import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';

// https://vitejs.dev/config/
export default defineConfig({
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        secure: false,
      },
    },
  },
  plugins: [react()],
  build: {
    // No manualChunks: hand-splitting the React ecosystem (react, scheduler,
    // react-router/@remix-run, react-redux/use-sync-external-store) across
    // vendor chunks created circular chunk imports that crashed at module
    // evaluation in production ("Cannot read properties of undefined
    // (reading 'useSyncExternalStore')"), rendering a blank page. It also
    // pulled the lazy Spline chunk into the entry graph. Rollup's default
    // splitting keeps lazy routes (incl. Spline) lazy without cycles.
    chunkSizeWarningLimit: 1000,
  },
});
