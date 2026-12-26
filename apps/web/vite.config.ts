import { gamePwa } from '@luismlorenzana/uma-kit/pwa'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'
// @ts-expect-error -- plain JavaScript, shared with the size check
import { chunkModules } from '../../scripts/chunk-modules.mjs'

export default defineConfig({
  plugins: [react(), VitePWA(gamePwa({ name: 'Uma Farm', short: 'Uma Farm', description: 'A lamplit city that knows everybody', night: '#fbf0da' })), chunkModules()],
  // The size check reads the manifest to find the first load (scripts/check-size.mjs).
  // The one big chunk is the street in 3D, which is read ahead of her first fight.
  build: { target: 'es2022', manifest: true, chunkSizeWarningLimit: 900 },
  server: { port: 5194, strictPort: true, proxy: { '/api': 'http://127.0.0.1:8101' } },
  test: {
    environment: 'jsdom', testTimeout: 30_000,
    // The Uma packages load as this app's own code does. Left to Node, they'd get another build of react-router than the app.
    server: { deps: { inline: [/@luismlorenzana\//] } },
  },
})
