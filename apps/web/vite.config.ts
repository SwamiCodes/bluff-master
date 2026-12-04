import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      manifest: {
        name: 'Bluff Master — Free Online Bluff Card Game',
        short_name: 'Bluff Master',
        description:
          'Play classic Bluff online with friends in private 2–8 player rooms or offline vs smart CPU opponents. 100% free, no login required.',
        theme_color: '#0b1412',
        background_color: '#0b1412',
        display: 'standalone',
        orientation: 'any',
        start_url: '/home',
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: '/icons/icon-192.svg',
            sizes: '192x192',
            type: 'image/svg+xml',
            purpose: 'any',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,json,ico,png,woff2}'],
        globIgnores: ['og-preview.png'],
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [
          /^\/socket\.io/,
          /^\/api/,
          /^\/health/,
          /^\/ready/,
          /^\/robots\.txt/,
          /^\/sitemap\.xml/,
          /^\/rules/,
        ],
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  server: {
    port: 5173,
    strictPort: false,
  },
  build: {
    target: 'es2022',
    sourcemap: true,
  },
});
