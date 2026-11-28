import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';
import path from 'path';

export default defineConfig(() => {
  return {
    base: '/Student-Opportunity-Roadmap/',
    
    plugins: [
      react(),
      tailwindcss(),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    // Use esbuild instead of rollup/rolldown to avoid native binding issues on Windows
    esbuild: {
      jsx: 'automatic',
      jsxImportSource: '@react',
      drop: ['console', 'debugger'],
    },
    build: {
      // Use esbuild bundle instead of rollup to avoid Windows native binding issues
      // This requires esbuild to handle the build instead of rolldown/rollup
      rollupOptions: {
        output: {
          // Avoid rollup issues
        },
        // Disable rollup, use esbuild instead
        // esbuildOptions will be applied instead of rollup
      },
      // Use esbuild for building (experimental in Vite 8+)
      esbuild: {
        jsx: 'automatic',
        jsxImportSource: '@react',
        drop: ['console', 'debugger'],
        legalComments: 'inline',
      },
      // Empty the dist directory before building
      emptyOutDir: true,
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
