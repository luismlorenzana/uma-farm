import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { loadEnv, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

const buildId = (process.env.VITE_APP_BUILD_ID ?? process.env.GITHUB_SHA ?? 'local').slice(0, 12)

/** Writes which source modules each chunk renders to dist/.vite/chunks.json (never deployed or precached), so the size
 * check can refuse a lazy module in the initial JS (scripts/check-size.mjs, copied from uma-rpg). */
function chunkModules(): Plugin {
  let root = ''
  return {
    name: 'farm-chunk-modules',
    apply: 'build',
    configResolved(config) { root = config.root },
    writeBundle(options, bundle) {
      const chunks: Record<string, string[]> = {}
      for (const output of Object.values(bundle)) {
        if (output.type !== 'chunk') continue
        chunks[output.fileName] = Object.entries(output.modules).filter(([id, m]) => m.renderedLength > 0 && !id.startsWith('\0'))
          .map(([id]) => relative(root, id.split('?')[0]!).split(sep).join('/'))
      }
      const dir = join(options.dir ?? join(root, 'dist'), '.vite')
      mkdirSync(dir, { recursive: true })
      writeFileSync(join(dir, 'chunks.json'), `${JSON.stringify(chunks, null, 1)}\n`)
    },
  }
}

export default defineConfig(({ mode }) => {
  const privateRelease = mode === 'development' && existsSync(resolve(process.cwd(),
    process.env.UMA_PLATFORM_GAME_RELEASES ?? '../../../uma-platform/content/authoring/game-releases', 'uma-farm/lanternwell/release.json'))
  // A production build without the Firebase web config would run signed out and every API call would get a 401.
  // Fail the build instead (apps/web/.env.production is committed).
  if (mode === 'production') {
    const env = loadEnv(mode, process.cwd(), 'VITE_')
    const missing = ['VITE_FIREBASE_API_KEY', 'VITE_FIREBASE_AUTH_DOMAIN', 'VITE_FIREBASE_PROJECT_ID'].filter((k) => !env[k])
    if (missing.length > 0) throw new Error(`Production build is missing ${missing.join(', ')} (apps/web/.env.production)`)
  }
  return {
    define: { __APP_BUILD_ID__: JSON.stringify(buildId) },
    plugins: [
      react(),
      tailwindcss(),
      chunkModules(),
      VitePWA({
        // The kit's update prompt (Update ready · Restart) decides when a new build takes over.
        registerType: 'prompt',
        injectRegister: null,
        // The icons are committed PNGs in public/icons. iOS keeps the icon it saw at Add to Home Screen.
        includeAssets: ['icons/uma-farm-v2-64.png', 'icons/uma-farm-v2-touch-180.png'],
        includeManifestIcons: false,
        manifest: {
          name: 'Uma Farm',
          short_name: 'Uma Farm',
          description: 'Personal Uma farm',
          display: 'standalone',
          // The game is laid out sideways; held upright, it shows the "Turn your phone sideways" card (src/app/Upright.tsx).
          orientation: 'landscape',
          start_url: '/',
          background_color: '#0f1620',
          theme_color: '#0f1620',
          icons: [
            { src: '/icons/uma-farm-v2-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icons/uma-farm-v2-512.png', sizes: '512x512', type: 'image/png' },
            { src: '/icons/uma-farm-v2-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
          // Large install icons and the optional 3D renderer load on demand.
          globIgnores: ['**/node_modules/**/*', 'icons/*512.png', 'assets/field-pond-renderer-*.js'],
          // "Work done" notifications (copied from uma-rpg): the handlers live in public/push-sw.js.
          importScripts: ['push-sw.js', 'content-cache-sw.js'],
          maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
          navigateFallback: '/index.html',
          // /__/ is Firebase Hosting's reserved space (the redirect sign-in handler): never answer it with the app shell.
          navigateFallbackDenylist: [/^\/api\//, /^\/__\//],
          runtimeCaching: [
            {
              // Maps, scene paintings and room models remain available on cached visits.
              urlPattern: ({ url, sameOrigin }) => sameOrigin && /^\/assets\/[\w-]+\.(?:jpe?g|webp|glb)$/.test(url.pathname),
              handler: 'CacheFirst',
              options: { cacheName: 'farm-scene-art', expiration: { maxEntries: 70, maxAgeSeconds: 30 * 86400 } },
            },
            {
              urlPattern: ({ url, sameOrigin }) => sameOrigin && /^\/assets\/field-pond-renderer-[\w-]+\.js$/.test(url.pathname),
              handler: 'CacheFirst',
              options: { cacheName: 'farm-look-renderer', expiration: { maxEntries: 2 } },
            },
            {
              // Keep release manifests available for offline startup. The content client owns verified immutable files.
              urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/api/master/manifests/'),
              handler: 'CacheFirst',
              options: { cacheName: 'farm-master-files', expiration: { maxEntries: 8 } },
            },
            {
              // The channel pointer moves with each release: the network first, the last one offline.
              urlPattern: ({ url }) => url.pathname.startsWith('/api/master/channels/'),
              handler: 'NetworkFirst',
              options: { cacheName: 'farm-master-channel', networkTimeoutSeconds: 4 },
            },
          ],
        },
      }),
    ],
    resolve: {
      // uma-kit's peers resolve to this app's copies (also when the kit is linked from uma-platform).
      dedupe: ['react', 'react-dom', 'react-router', 'motion', 'three'],
    },
    server: {
      port: 5194,
      strictPort: true,
      host: privateRelease ? '127.0.0.1' : true,
      proxy: { '/api': { target: process.env.API_PROXY_TARGET ?? 'http://127.0.0.1:8101', changeOrigin: true } },
    },
    preview: { port: 5194 },
    build: {
      target: 'es2022',
      manifest: true,
      rollupOptions: { output: { manualChunks: { 'field-pond-renderer': ['three', '@luismlorenzana/uma-stage/look'] } } },
    },
    // uma-kit is transformed with the app, so its links share the app's router (the bar test renders them). The story pack
    // is the stand-in: no test reads farm-api; the loader's own tests stub this.
    test: { environment: 'jsdom', maxWorkers: 2, env: { VITE_FARM_STORY: 'stand-in' }, server: { deps: { inline: [/@luismlorenzana\/uma-(?:kit|engine|life)/] } } },
  }
})
