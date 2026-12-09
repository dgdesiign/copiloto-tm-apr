import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'templates/*.pdf'],
      manifest: {
        name: 'Copiloto TM - Análise Preliminar de Risco',
        short_name: 'Copiloto TM',
        description: 'Planejamento e revisão de APR para manutenção (DC-82 / DC-85 / DC-83)',
        theme_color: '#0f172a',
        background_color: '#020617',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          {
            src: 'icon.svg',
            sizes: '192x192 512x512',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,pdf,woff2}']
      }
    })
  ],
  worker: {
    format: 'es'
  }
});
