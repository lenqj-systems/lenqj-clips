import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { hoverNeedsAPointer } from './scripts/hoverNeedsAPointer.ts'

/** Where the server runs during development (server/, npm run dev). */
const SERVER = 'http://localhost:8787'

export default defineConfig({
  plugins: [react()],
  css: { postcss: { plugins: [hoverNeedsAPointer()] } },
  // A font is always a file of its own: the server lets a page load fonts from the site and not from inside a style.
  build: { assetsInlineLimit: (file) => (file.endsWith('.woff2') ? false : undefined) },
  // Only the live site (npm run dev:live) asks for these; the sample one has everything in memory.
  server: { proxy: { '/api': SERVER, '/auth': SERVER, '/media': SERVER } },
  test: {
    environment: 'jsdom',
    // Not the clock of the server: a time shown as if the player lived in UTC then fails a test.
    env: { TZ: 'Europe/Bucharest' },
    setupFiles: ['./src/test/setup.ts'],
    // The tests leave styles out, but for the ones read as text (design/scale.test.ts).
    css: { include: [/\.css\?raw$/] },
    // The tests wait up to five seconds for something to show; one has to outlast that to say what is missing.
    testTimeout: 15_000,
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,
  },
})
