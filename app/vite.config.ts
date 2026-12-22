import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

/** Where the server runs during development (server/, npm run dev). */
const SERVER = 'http://localhost:8787'

export default defineConfig({
  plugins: [react()],
  // Only the live site (npm run dev:live) asks for these; the sample one has everything in memory.
  server: { proxy: { '/api': SERVER, '/auth': SERVER, '/media': SERVER } },
  test: {
    environment: 'jsdom',
    // Not the clock of the server: a time shown as if the player lived in UTC then fails a test.
    env: { TZ: 'Europe/Bucharest' },
    setupFiles: ['./src/test/setup.ts'],
    // The tests wait up to five seconds for something to show; one has to outlast that to say what is missing.
    testTimeout: 15_000,
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,
  },
})
