import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/AeroStudy/',
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'AeroStudy — Aerospace Interview Prep',
        short_name: 'AeroStudy',
        description: 'Duolingo-style paths and Quizlet-style decks for aerospace technical interviews',
        start_url: '/AeroStudy/',
        scope: '/AeroStudy/',
        display: 'standalone',
        background_color: '#0c0c0f',
        theme_color: '#d97757',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,woff2}'] },
    }),
  ],
});
