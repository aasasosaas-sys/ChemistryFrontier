import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// Vite設定: ブラウザ版。将来PWA化する際は vite-plugin-pwa を追加予定 (DECISIONS.md D-008)
export default defineConfig({
  // GitHub Pages ではリポジトリ名のサブパス配信になるため、ビルド時に VITE_BASE で指定する (例: /ChemistryFrontier/)
  base: process.env.VITE_BASE ?? '/',
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { port: 5183, strictPort: true },
  preview: { port: 4183, strictPort: true },
  build: {
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        // Vite 8 (Rolldown) では manualChunks は関数で指定する
        manualChunks(id: string) {
          if (id.includes('node_modules/three/')) return 'three';
          if (id.includes('@react-three') || id.includes('three-stdlib') || id.includes('troika')) return 'r3f';
          if (id.includes('node_modules/react')) return 'react';
          return undefined;
        },
      },
    },
  },
});
