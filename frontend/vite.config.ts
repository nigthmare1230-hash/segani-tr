import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backendUrl = env.VITE_API_URL ?? 'http://localhost:3000'

  return {
    plugins: [
      vue(),

      VitePWA({
        // 'autoUpdate' descarga el nuevo SW en segundo plano y lo activa
        // la próxima vez que el usuario abra la app — sin interrumpir la sesión actual.
        registerType: 'autoUpdate',
        injectRegister: 'auto',

        // Manifest de la PWA — lo que el celular usa para instalarla
        manifest: {
          name: 'SEGANI-TR — UATF',
          short_name: 'SEGANI-TR',
          description: 'Sistema de Avisos Institucionales en Tiempo Real — Carrera de Ingeniería de la Información, UATF',
          theme_color: '#1a3a5c',
          background_color: '#1a3a5c',
          display: 'standalone',         // Se ve como app nativa, sin barra del navegador
          orientation: 'portrait',
          scope: '/',
          start_url: '/feed',            // Al abrir la app va directo al feed
          lang: 'es-BO',
          icons: [
            { src: '/icons/icon-72x72.png',   sizes: '72x72',   type: 'image/png' },
            { src: '/icons/icon-96x96.png',   sizes: '96x96',   type: 'image/png' },
            { src: '/icons/icon-128x128.png', sizes: '128x128', type: 'image/png' },
            { src: '/icons/icon-144x144.png', sizes: '144x144', type: 'image/png' },
            { src: '/icons/icon-152x152.png', sizes: '152x152', type: 'image/png' },
            { src: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icons/icon-384x384.png', sizes: '384x384', type: 'image/png' },
            { src: '/icons/icon-512x512.png', sizes: '512x512', type: 'image/png' },
            // Maskable: versión con padding para íconos adaptativos de Android
            {
              src: '/icons/icon-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },

        // Workbox: estrategia de caché para funcionamiento offline
        workbox: {
          // Precachea el shell de la app (HTML, CSS, JS) al instalar el SW
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],

          // Estrategias de caché por tipo de recurso
          runtimeCaching: [
            {
              // API de avisos: Network First con fallback a caché
              // El estudiante ve los últimos avisos aunque no tenga internet
              urlPattern: /^\/api\/avisos/,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'api-avisos',
                networkTimeoutSeconds: 5,
                expiration: {
                  maxEntries: 100,
                  maxAgeSeconds: 60 * 60 * 24, // 24 horas
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              // Calendario: Network First, caché de 7 días (cambia poco)
              urlPattern: /^\/api\/calendario/,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'api-calendario',
                networkTimeoutSeconds: 5,
                expiration: {
                  maxEntries: 50,
                  maxAgeSeconds: 60 * 60 * 24 * 7,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              // Archivos adjuntos (uploads): Cache First — no cambian una vez subidos
              urlPattern: /^\/uploads\//,
              handler: 'CacheFirst',
              options: {
                cacheName: 'uploads',
                expiration: {
                  maxEntries: 60,
                  maxAgeSeconds: 60 * 60 * 24 * 30, // 30 días
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
          ],
        },

        // Opciones de desarrollo — activa el SW también en `npm run dev`
        // para poder probar la PWA localmente
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
    ],

    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },

    server: {
      port: 5173,
      host: true,
      strictPort: true,
      proxy: {
        '/api': { target: backendUrl, changeOrigin: true, secure: false },
        '/avisos': { target: backendUrl, changeOrigin: true, secure: false, ws: true },
        '/uploads': { target: backendUrl, changeOrigin: true, secure: false },
      },
    },
  }
})
